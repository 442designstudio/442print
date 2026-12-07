-- 442 PRINT 2단계: 상품·가격 저장, 관리자 목록, 견적서 저장
-- 개발용(442print-dev)에서 먼저 실행해 확인한 뒤, 운영용(442print-prod)에도 같은 파일을 실행합니다.

create schema if not exists private;

-- 1) 상품(옵션·수량은 한 덩어리로 저장해 한 번에 안전하게 수정)
create table if not exists public.products (
  slug        text primary key check (slug ~ '^[a-z0-9][a-z0-9-]{0,39}$'),
  name        text not null check (char_length(name) between 1 and 60),
  unit        text not null check (char_length(unit) between 1 and 10),
  tagline     text not null default '' check (char_length(tagline) <= 120),
  base        numeric(12,2) not null check (base >= 0),
  setup       integer not null default 0 check (setup >= 0),
  qtys        jsonb not null check (jsonb_typeof(qtys) = 'array' and jsonb_array_length(qtys) between 1 and 20),
  groups      jsonb not null default '[]'::jsonb check (jsonb_typeof(groups) = 'array' and jsonb_array_length(groups) <= 12),
  sort_order  integer not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- 2) 관리자 목록(여기에 들어 있는 로그인 계정만 관리자)
create table if not exists public.admin_users (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- 3) 저장된 견적서
create table if not exists public.quotes (
  id          bigint generated always as identity primary key,
  customer    text not null default '',
  meta        jsonb not null default '{}'::jsonb,
  items       jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array'),
  supply      bigint not null default 0,
  vat         bigint not null default 0,
  total       bigint not null default 0,
  created_by  uuid default auth.uid() references auth.users (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists quotes_created_at_idx on public.quotes (created_at desc);
create index if not exists quotes_created_by_idx on public.quotes (created_by);

-- 4) 수정 시각 자동 기록
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists products_set_updated_at on public.products;
create trigger products_set_updated_at before update on public.products
  for each row execute function private.set_updated_at();

drop trigger if exists quotes_set_updated_at on public.quotes;
create trigger quotes_set_updated_at before update on public.quotes
  for each row execute function private.set_updated_at();

-- 5) 접근 권한: 기본 권한을 모두 걷어내고 필요한 것만 다시 허용
revoke all on public.products    from anon, authenticated;
revoke all on public.admin_users from anon, authenticated;
revoke all on public.quotes      from anon, authenticated;

grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;
grant select on public.admin_users to authenticated;
grant select, insert, update, delete on public.quotes to authenticated;

-- 6) 행 단위 보안(RLS)
alter table public.products    enable row level security;
alter table public.admin_users enable row level security;
alter table public.quotes      enable row level security;

-- 관리자 목록: 로그인한 본인 줄만 읽을 수 있고, 추가·삭제는 API로 불가(대시보드 SQL로만)
drop policy if exists admin_users_select_own on public.admin_users;
create policy admin_users_select_own on public.admin_users
  for select to authenticated
  using ((select auth.uid()) = user_id);

-- 상품: 손님(비로그인 포함)은 "공개 중" 상품만 읽기, 관리자는 전부 읽기·수정
drop policy if exists products_select_public on public.products;
create policy products_select_public on public.products
  for select to anon, authenticated
  using (is_active);

drop policy if exists products_select_admin on public.products;
create policy products_select_admin on public.products
  for select to authenticated
  using (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));

drop policy if exists products_insert_admin on public.products;
create policy products_insert_admin on public.products
  for insert to authenticated
  with check (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));

drop policy if exists products_update_admin on public.products;
create policy products_update_admin on public.products
  for update to authenticated
  using (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())))
  with check (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));

drop policy if exists products_delete_admin on public.products;
create policy products_delete_admin on public.products
  for delete to authenticated
  using (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));

-- 견적서: 관리자만 모든 작업 가능
drop policy if exists quotes_admin_all on public.quotes;
create policy quotes_admin_all on public.quotes
  for all to authenticated
  using (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())))
  with check (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));
