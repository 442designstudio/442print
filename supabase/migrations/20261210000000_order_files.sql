-- 442 PRINT: 주문번호 + 첨부 파일(v0.9.15)
-- 개발용(442print-dev)에서 먼저 실행해 확인한 뒤, 사용자 확인을 받고 운영용(442print-prod)에도 같은 파일을 실행합니다.
-- 하는 일: ① 견적 요청에 주문번호(order_no) 칸 추가 ② 첨부 파일 목록 표(request_files) ③ 비공개 저장 공간(order-files, 파일당 50MB)
-- 파일은 서버 함수(functions/api/order.js)가 만든 1회용 업로드 주소로만 올라가고, 손님(비로그인)은 저장 공간·표에 직접 접근할 수 없습니다.

-- ① 주문번호: 손님 화면이 만든 10자리(혼동되는 I·O·0·1 제외)를 접수 때 같이 저장
alter table public.quote_requests add column if not exists order_no text;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'quote_requests_order_no_format') then
    alter table public.quote_requests
      add constraint quote_requests_order_no_format check (order_no is null or order_no ~ '^[A-HJ-NP-Z2-9]{10}$');
  end if;
end $$;
create unique index if not exists quote_requests_order_no_key on public.quote_requests (order_no) where order_no is not null;

-- ② 첨부 파일 목록(원래 파일 이름은 여기에만 저장하고, 저장 공간의 경로에는 쓰지 않음)
create table if not exists public.request_files (
  id          uuid primary key default gen_random_uuid(),
  request_id  bigint not null references public.quote_requests (id) on delete cascade,
  path        text not null unique check (char_length(path) <= 200),
  name        text not null check (char_length(name) between 1 and 200),
  ext         text not null check (char_length(ext) between 1 and 10),
  size        bigint not null check (size > 0 and size <= 52428800),
  status      text not null default 'pending' check (status in ('pending', 'ready', 'deleted')),
  created_at  timestamptz not null default now(),
  uploaded_at timestamptz,
  expires_at  timestamptz not null,
  deleted_at  timestamptz
);
create index if not exists request_files_request_id_idx on public.request_files (request_id);
create index if not exists request_files_expires_idx on public.request_files (expires_at) where status <> 'deleted';

-- 권한: 읽기는 관리자(로그인)만. 쓰기는 서버 전용 키(service_role)만 → 손님·비로그인은 접근 불가
revoke all on public.request_files from anon, authenticated;
grant select on public.request_files to authenticated;
alter table public.request_files enable row level security;
drop policy if exists request_files_select_admin on public.request_files;
create policy request_files_select_admin on public.request_files
  for select to authenticated
  using (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));

-- ③ 비공개 저장 공간(파일당 50MB). storage.objects 에 손님용 정책을 만들지 않으므로, 1회용 업로드 주소 없이는 올리거나 읽을 수 없습니다.
insert into storage.buckets (id, name, public, file_size_limit)
values ('order-files', 'order-files', false, 52428800)
on conflict (id) do update set public = false, file_size_limit = 52428800;
