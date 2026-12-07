# Netlify 배포 안내 (v0.9.8) — Windows PowerShell 기준

npm 명령은 `npm.cmd`, `npx.cmd` 로 입력합니다. 모든 명령은 프로젝트 폴더(package.json 이 있는 곳)에서 실행합니다.
비밀 키(Supabase secret, 토스 시크릿, Resend, 카카오 시크릿)는 채팅·ZIP 에 올리지 말고 Netlify 화면에만 입력합니다.

## 1. 로그인과 사이트 만들기 (한 번만)
```
npx.cmd netlify-cli login
npx.cmd netlify-cli sites:create --name print442
```
- login: 브라우저가 열리면 Google 로 로그인하고 허용합니다.
- 사이트 이름 print442 가 이미 쓰이고 있으면 다른 이름으로 바꿉니다. 만들어지면 주소가 https://(이름).netlify.app 입니다.
- 이 명령이 폴더에 `.netlify` 폴더를 만듭니다. ZIP 에는 넣지 않습니다.

## 2. 환경 변수 입력 (첫 배포에는 아래 3개만)
Netlify 화면: Site configuration → Environment variables → Add a variable. 이름과 값을 그대로 입력합니다.

| 이름 | 값 |
|---|---|
| NEXT_PUBLIC_SUPABASE_URL | https://gwbztckvlpmflwjcgblo.supabase.co |
| NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY | sb_publishable_Nll0eUtfdybxBYLetehYkw_P9ASzgIj |
| NEXT_PUBLIC_SITE_URL | https://print.442ds.com |

위 세 값은 공개용입니다. 결제·알림용 비밀 키(SUPABASE_SERVICE_ROLE_KEY, TOSS_SECRET_KEY, NEXT_PUBLIC_TOSS_CLIENT_KEY, RESEND_API_KEY, NOTIFY_EMAIL_TO/FROM, KAKAO_*)는 나중에 같은 화면에서 추가합니다. 비워 두어도 상품 보기·견적 요청은 동작하고, 접수 알림과 결제만 꺼져 있습니다.

## 3. 배포
```
npx.cmd netlify-cli deploy --build --prod
```
- 처음에는 Next.js 용 도구를 자동으로 설치하느라 몇 분 걸립니다.
- 끝나면 https://(이름).netlify.app 주소가 나옵니다. 폰과 PC 에서 홈·상품·견적 요청·약관 3종을 열어 보세요.
- 오류가 나면 터미널 글을 그대로 AI 에게 전달하세요.
- 코드를 바꾼 뒤 다시 올릴 때도 같은 명령을 씁니다.

## 4. print.442ds.com 연결
1. Netlify: Domain management → Add a domain → `print.442ds.com` 입력. DNS 를 Netlify 로 옮기라는 안내가 나오면 **옮기지 않고** 외부 DNS(External DNS)를 선택합니다.
2. 카페24 DNS 관리에서 레코드 하나 추가: 유형 CNAME, 호스트(이름) `print`, 값 `(이름).netlify.app`. 다른 레코드와 **네임서버는 건드리지 않습니다**.
3. Netlify 에서 DNS 확인(Verify)을 누릅니다. 반영에 몇 분~몇 시간. 끝나면 HTTPS 인증서가 자동으로 붙습니다.

## 5. Supabase 운영 프로젝트 설정
Supabase(442print-prod) → Authentication → URL Configuration
- Site URL: https://print.442ds.com
- Redirect URLs 에 https://print.442ds.com/** 와 시험용 https://(이름).netlify.app/** 추가

## 6. 관리자 등록
https://print.442ds.com/admin/ 에서 사장님 이메일로 가입 → 가입한 이메일을 AI 에게 알려 주면 첫 관리자로 등록합니다(첫 관리자는 DB 에서 직접 넣어야 합니다).

## 7. 정식 공개할 때
- Netlify 환경 변수에 `ALLOW_INDEXING` = `true` 를 추가하고 다시 배포하면 검색 노출 차단이 풀립니다(그 전까지는 모든 페이지에 noindex).
- 실제 가격·사진·신고번호·토스 라이브 키·Resend 도메인 인증·카카오 리디렉션 주소는 MASTER_PROMPT.md 6번-H 점검표 참고.
