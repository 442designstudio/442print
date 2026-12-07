-- 442 PRINT v0.8.0: (1) 관리자 등록 신청·승인  (2) 계약금 결제(토스페이먼츠) 저장
-- 개발용(442print-dev)에서 먼저 실행해 확인한 뒤, 운영용(442print-prod)에도 같은 파일을 실행합니다.
-- 앞선 두 마이그레이션(20261202000000, 20261202010000)이 먼저 적용되어 있어야 합니다.

-- ============================================================
-- 1) 관리자 등록 신청
--    누구나 가입은 할 수 있지만, 기존 관리자가 승인해야만 admin_users 에 들어갑니다.
-- ============================================================
create table if not exists public.admin_requests (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  email      text not null default '' check (char_length(email) <= 200),
  name       text not null default '' check (char_length(name) <= 60),
  status     text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  decided_by uuid references auth.users (id) on delete set null
);
create index if not exists admin_requests_status_idx on public.admin_requests (status);
create index if not exists admin_requests_decided_by_idx on public.admin_requests (decided_by);

revoke all on public.admin_requests from anon, authenticated;
grant select on public.admin_requests to authenticated;
alter table public.admin_requests enable row level security;

-- 읽기: 본인 신청 또는 관리자. 쓰기는 아래 함수로만 가능(직접 insert/update/delete 불가).
drop policy if exists admin_requests_select on public.admin_requests;
create policy admin_requests_select on public.admin_requests
  for select to authenticated
  using (
    (select auth.uid()) = user_id
    or exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()))
  );

-- 로그인한 본인이 관리자 등록을 신청합니다(이미 있으면 그대로 둠). 현재 상태를 돌려줍니다.
create or replace function public.request_admin_access()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  v_status text;
begin
  if uid is null then raise exception 'login required' using errcode = '42501'; end if;
  if exists (select 1 from public.admin_users au where au.user_id = uid) then return 'approved'; end if;
  insert into public.admin_requests (user_id, email, name)
  values (
    uid,
    left(coalesce(auth.jwt() ->> 'email', ''), 200),
    left(coalesce(auth.jwt() -> 'user_metadata' ->> 'name', ''), 60)
  )
  on conflict (user_id) do nothing;
  select r.status into v_status from public.admin_requests r where r.user_id = uid;
  return v_status;
end;
$$;

-- 기존 관리자가 신청을 승인/거절합니다.
create or replace function public.decide_admin_request(p_user uuid, p_approve boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null or not exists (select 1 from public.admin_users au where au.user_id = uid) then
    raise exception 'admin only' using errcode = '42501';
  end if;
  perform 1 from public.admin_requests r where r.user_id = p_user and r.status = 'pending' for update;
  if not found then raise exception 'no pending request'; end if;
  if p_approve then
    insert into public.admin_users (user_id) values (p_user) on conflict do nothing;
  end if;
  update public.admin_requests
     set status = case when p_approve then 'approved' else 'rejected' end,
         decided_at = now(),
         decided_by = uid
   where user_id = p_user;
end;
$$;

-- 관리자 목록(이메일 포함). 관리자만 볼 수 있습니다.
create or replace function public.list_admins()
returns table (user_id uuid, email text, created_at timestamptz)
language plpgsql
security definer
stable
set search_path = ''
as $$
begin
  if not exists (select 1 from public.admin_users au where au.user_id = auth.uid()) then
    raise exception 'admin only' using errcode = '42501';
  end if;
  return query
    select a.user_id, coalesce(u.email, '')::text, a.created_at
      from public.admin_users a
      left join auth.users u on u.id = a.user_id
     order by a.created_at;
end;
$$;

-- 관리자 해제(또는 거절 기록 삭제). 본인은 해제할 수 없어 관리자가 0명이 되는 일이 없습니다.
create or replace function public.remove_admin(p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null or not exists (select 1 from public.admin_users au where au.user_id = uid) then
    raise exception 'admin only' using errcode = '42501';
  end if;
  if p_user = uid then raise exception 'cannot remove yourself'; end if;
  delete from public.admin_users where user_id = p_user;
  delete from public.admin_requests where user_id = p_user;
end;
$$;

-- ============================================================
-- 2) 계약금 결제(견적서 한 건에 대한 결제 링크와 결과)
--    손님은 이 표에 직접 접근하지 않습니다. 결제 화면은 서버(Next.js API)가 서버 전용 키로 읽고 씁니다.
-- ============================================================
create table if not exists public.quote_payments (
  id             bigint generated always as identity primary key,
  token          uuid not null unique default gen_random_uuid(),
  quote_id       bigint not null references public.quotes (id) on delete restrict,
  kind           text not null default 'deposit' check (kind in ('deposit')),
  order_id       text not null unique default ('P' || to_char(now() at time zone 'Asia/Seoul', 'YYMMDD') || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)),
  order_name     text not null check (char_length(order_name) between 1 and 100),
  customer_name  text not null default '' check (char_length(customer_name) <= 100),
  customer_email text not null default '' check (char_length(customer_email) <= 120),
  rate           numeric(5,2) not null check (rate > 0 and rate <= 100),
  quote_total    bigint not null check (quote_total > 0),
  amount         bigint not null check (amount >= 100 and amount <= quote_total),
  status         text not null default 'ready' check (status in ('ready', 'paid', 'failed', 'canceled')),
  payment_key    text,
  method         text,
  receipt_url    text,
  fail_message   text,
  approved_at    timestamptz,
  created_by     uuid default auth.uid() references auth.users (id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists quote_payments_quote_id_idx on public.quote_payments (quote_id);
create index if not exists quote_payments_created_by_idx on public.quote_payments (created_by);
create index if not exists quote_payments_created_at_idx on public.quote_payments (created_at desc);
-- 같은 견적서의 계약금은 한 번만 결제 완료될 수 있습니다.
create unique index if not exists quote_payments_one_paid_per_quote on public.quote_payments (quote_id) where status = 'paid';

drop trigger if exists quote_payments_set_updated_at on public.quote_payments;
create trigger quote_payments_set_updated_at before update on public.quote_payments
  for each row execute function private.set_updated_at();

revoke all on public.quote_payments from anon, authenticated;
grant select on public.quote_payments to authenticated;
alter table public.quote_payments enable row level security;

drop policy if exists quote_payments_select_admin on public.quote_payments;
create policy quote_payments_select_admin on public.quote_payments
  for select to authenticated
  using (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));

-- 저장된 견적서 기준으로 계약금 결제 링크를 만듭니다. 금액은 DB 가 직접 계산합니다(10원 단위 반올림).
-- 같은 견적서의 이전 미결제 링크는 자동으로 취소됩니다. 이미 결제 완료된 견적서는 만들 수 없습니다.
create or replace function public.create_deposit_payment(p_quote_id bigint)
returns public.quote_payments
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  q public.quotes%rowtype;
  v_rate numeric;
  v_amount bigint;
  v_n int;
  v_item text;
  v_email text := '';
  r public.quote_payments;
begin
  if uid is null or not exists (select 1 from public.admin_users au where au.user_id = uid) then
    raise exception 'admin only' using errcode = '42501';
  end if;
  select * into q from public.quotes where id = p_quote_id for update;
  if not found then raise exception 'quote not found'; end if;
  if exists (select 1 from public.quote_payments p where p.quote_id = q.id and p.status = 'paid') then
    raise exception 'already paid';
  end if;
  v_rate := case when (q.meta ->> 'deposit') ~ '^[0-9]{1,3}(\.[0-9]+)?$' then (q.meta ->> 'deposit')::numeric else 0 end;
  if v_rate <= 0 or v_rate > 100 then raise exception 'deposit rate must be between 0 and 100'; end if;
  if q.total <= 0 then raise exception 'quote total must be positive'; end if;
  v_amount := (round(q.total * v_rate / 100 / 10) * 10)::bigint;
  if v_amount < 100 then raise exception 'deposit amount too small'; end if;

  v_n := jsonb_array_length(q.items);
  v_item := coalesce(nullif(q.items -> 0 ->> 'name', ''), '인쇄 주문');
  if q.request_id is not null then
    select coalesce(rq.email, '') into v_email from public.quote_requests rq where rq.id = q.request_id;
  end if;

  update public.quote_payments set status = 'canceled' where quote_id = q.id and status in ('ready', 'failed');

  insert into public.quote_payments (quote_id, order_name, customer_name, customer_email, rate, quote_total, amount)
  values (
    q.id,
    left(v_item || case when v_n > 1 then ' 외 ' || (v_n - 1) || '건' else '' end || ' 계약금', 100),
    left(coalesce(q.customer, ''), 100),
    coalesce(v_email, ''),
    v_rate, q.total, v_amount
  )
  returning * into r;
  return r;
end;
$$;

-- 아직 결제되지 않은 링크를 취소합니다.
create or replace function public.cancel_payment_link(p_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.admin_users au where au.user_id = auth.uid()) then
    raise exception 'admin only' using errcode = '42501';
  end if;
  update public.quote_payments set status = 'canceled' where id = p_id and status in ('ready', 'failed');
  if not found then raise exception 'link not cancelable'; end if;
end;
$$;

-- 함수 실행 권한: 로그인한 사용자만(함수 안에서 다시 관리자 여부를 확인함)
revoke all on function public.request_admin_access() from public, anon;
revoke all on function public.decide_admin_request(uuid, boolean) from public, anon;
revoke all on function public.list_admins() from public, anon;
revoke all on function public.remove_admin(uuid) from public, anon;
revoke all on function public.create_deposit_payment(bigint) from public, anon;
revoke all on function public.cancel_payment_link(bigint) from public, anon;
grant execute on function public.request_admin_access() to authenticated;
grant execute on function public.decide_admin_request(uuid, boolean) to authenticated;
grant execute on function public.list_admins() to authenticated;
grant execute on function public.remove_admin(uuid) to authenticated;
grant execute on function public.create_deposit_payment(bigint) to authenticated;
grant execute on function public.cancel_payment_link(bigint) to authenticated;
