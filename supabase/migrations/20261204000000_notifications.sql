-- 442 PRINT v0.9.0: 관리자 알림(이메일 + 카카오톡 "나에게 보내기")
-- 개발용(442print-dev)에서 먼저 실행해 확인한 뒤, 운영용(442print-prod)에도 같은 파일을 실행합니다.
-- 앞선 마이그레이션 3개(20261202000000, 20261202010000, 20261203000000)가 먼저 적용되어 있어야 합니다.
-- 세 표 모두 손님·로그인 사용자가 직접 쓸 수 없고, 쓰기는 서버(API)가 서버 전용 키로만 합니다.

-- ============================================================
-- 1) 알림 내역: 어떤 일이 있어 어떤 알림을 보냈는지 기록 (같은 일에 알림이 두 번 가지 않게 막는 장부 역할도 함)
-- ============================================================
create table if not exists public.notification_log (
  id           bigint generated always as identity primary key,
  event_key    text not null unique check (char_length(event_key) between 1 and 120),
  event_type   text not null check (event_type in ('request', 'payment_paid', 'payment_failed', 'admin_request', 'test')),
  title        text not null default '' check (char_length(title) <= 200),
  body         text not null default '' check (char_length(body) <= 2000),
  detail       text not null default '' check (char_length(detail) <= 3000),
  link_path    text not null default '' check (char_length(link_path) <= 200),
  status       text not null default 'sending' check (status in ('sending', 'sent', 'partial', 'failed', 'off')),
  email_status text not null default 'pending' check (email_status in ('pending', 'sent', 'failed', 'off')),
  kakao_status text not null default 'pending' check (kakao_status in ('pending', 'sent', 'failed', 'off')),
  error        text check (error is null or char_length(error) <= 600),
  attempts     integer not null default 0,
  created_at   timestamptz not null default now(),
  sent_at      timestamptz
);
create index if not exists notification_log_created_at_idx on public.notification_log (created_at desc);
create index if not exists notification_log_status_idx on public.notification_log (status) where status <> 'sent';

revoke all on public.notification_log from anon, authenticated;
grant select on public.notification_log to authenticated;
alter table public.notification_log enable row level security;

drop policy if exists notification_log_select_admin on public.notification_log;
create policy notification_log_select_admin on public.notification_log
  for select to authenticated
  using (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));

-- ============================================================
-- 2) 카카오톡 연결 정보(비밀 토큰). 서버 전용 키로만 읽고 씁니다. 손님·관리자 화면에서는 읽을 수 없습니다.
-- ============================================================
create table if not exists public.kakao_tokens (
  id                 smallint primary key check (id = 1),
  access_token       text not null,
  refresh_token      text not null,
  access_expires_at  timestamptz not null,
  refresh_expires_at timestamptz,
  updated_at         timestamptz not null default now()
);
revoke all on public.kakao_tokens from anon, authenticated;
alter table public.kakao_tokens enable row level security;

drop trigger if exists kakao_tokens_set_updated_at on public.kakao_tokens;
create trigger kakao_tokens_set_updated_at before update on public.kakao_tokens
  for each row execute function private.set_updated_at();

-- ============================================================
-- 3) 카카오 연결 중 한 번만 쓰는 확인 값(10분 안에만 유효). 서버 전용.
-- ============================================================
create table if not exists public.kakao_oauth_states (
  state        text primary key check (char_length(state) between 16 and 100),
  redirect_uri text not null check (char_length(redirect_uri) <= 300),
  created_at   timestamptz not null default now()
);
create index if not exists kakao_oauth_states_created_at_idx on public.kakao_oauth_states (created_at);
revoke all on public.kakao_oauth_states from anon, authenticated;
alter table public.kakao_oauth_states enable row level security;
