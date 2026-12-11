-- ⚠ 지금 실행하지 마세요. Cloudflare Pages 로 print.442ds.com 을 옮긴 "다음"에 실행합니다(그래서 migrations 폴더가 아니라 이 폴더에 둡니다).
--
-- 목적: 손님(비로그인)이 DB 에 견적 요청을 직접 저장하는 권한을 없애, 접수가 반드시 서버 함수(/api/order-submit)를 거치게 합니다.
--       그래야 봇 차단(Cloudflare Turnstile)을 우회할 수 없습니다.
-- 실행 조건(모두 만족할 때만):
--   1) 운영 사이트가 Cloudflare Pages 코드(v0.9.16 이상)로 동작하고, 견적 접수가 새 방식으로 저장되는 것을 확인했다.
--   2) TURNSTILE_SECRET_KEY·NEXT_PUBLIC_TURNSTILE_SITE_KEY 를 Pages 에 넣고 배포했다.
-- 주의: 옛 Netlify 코드(브라우저가 DB 에 바로 저장)는 이 SQL 을 실행하면 견적 접수가 멈춥니다. 롤백(Netlify 로 되돌릴 때)은 아래 \"되돌리기\"를 실행하세요.
-- 개발용(442print-dev)에서 먼저 실행해 확인한 뒤 운영용(442print-prod)에 실행합니다.

revoke insert on public.quote_requests from anon, authenticated;
drop policy if exists quote_requests_insert_public on public.quote_requests;

-- 되돌리기(필요할 때만):
--   grant insert on public.quote_requests to anon, authenticated;
--   create policy quote_requests_insert_public on public.quote_requests
--     for insert to anon, authenticated
--     with check (status = 'new' and admin_memo is null and consent);
