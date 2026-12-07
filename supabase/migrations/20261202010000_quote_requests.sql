-- 442 PRINT: 견적 요청(대량·맞춤 주문) 접수 저장 + 견적서와 연결
-- 개발용(442print-dev)에서 먼저 실행해 확인한 뒤, 운영용(442print-prod)에도 같은 파일을 실행합니다.

create table if not exists public.quote_requests (
  id             bigint generated always as identity primary key,
  kind           text not null check (kind in ('product', 'custom')),
  status         text not null default 'new' check (status in ('new', 'working', 'quoted', 'closed')),
  customer_name  text not null check (char_length(customer_name) between 1 and 60),
  company        text not null default '' check (char_length(company) <= 80),
  phone          text not null check (char_length(phone) between 5 and 30),
  email          text not null default '' check (char_length(email) <= 120),
  message        text not null default '' check (char_length(message) <= 2000),
  wants_deposit  boolean not null default false,
  consent        boolean not null check (consent),
  product_slug   text check (product_slug is null or char_length(product_slug) <= 40),
  product_name   text check (product_name is null or char_length(product_name) <= 60),
  qty            integer check (qty is null or qty > 0),
  selections     jsonb not null default '{}'::jsonb check (jsonb_typeof(selections) in ('array', 'object') and pg_column_size(selections) <= 8000),
  price_snapshot jsonb check (price_snapshot is null or pg_column_size(price_snapshot) <= 2000),
  detail         jsonb not null default '{}'::jsonb check (jsonb_typeof(detail) = 'object' and pg_column_size(detail) <= 8000),
  admin_memo     text check (admin_memo is null or char_length(admin_memo) <= 2000),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists quote_requests_created_at_idx on public.quote_requests (created_at desc);
create index if not exists quote_requests_status_idx on public.quote_requests (status);

drop trigger if exists quote_requests_set_updated_at on public.quote_requests;
create trigger quote_requests_set_updated_at before update on public.quote_requests
  for each row execute function private.set_updated_at();

-- 견적서와 요청 연결(요청 하나에 견적서를 여러 번 만들며 조정 가능)
alter table public.quotes add column if not exists request_id bigint references public.quote_requests (id) on delete set null;
create index if not exists quotes_request_id_idx on public.quotes (request_id);

-- 권한: 손님(비로그인 포함)은 "접수"만 가능하고 읽을 수 없음. 읽기·수정·삭제는 관리자만.
revoke all on public.quote_requests from anon, authenticated;
grant insert on public.quote_requests to anon, authenticated;
grant select, update, delete on public.quote_requests to authenticated;

alter table public.quote_requests enable row level security;

drop policy if exists quote_requests_insert_public on public.quote_requests;
create policy quote_requests_insert_public on public.quote_requests
  for insert to anon, authenticated
  with check (status = 'new' and admin_memo is null and consent);

drop policy if exists quote_requests_select_admin on public.quote_requests;
create policy quote_requests_select_admin on public.quote_requests
  for select to authenticated
  using (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));

drop policy if exists quote_requests_update_admin on public.quote_requests;
create policy quote_requests_update_admin on public.quote_requests
  for update to authenticated
  using (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())))
  with check (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));

drop policy if exists quote_requests_delete_admin on public.quote_requests;
create policy quote_requests_delete_admin on public.quote_requests
  for delete to authenticated
  using (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));
