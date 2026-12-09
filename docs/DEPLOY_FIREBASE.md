# Firebase App Hosting 배포 안내 (v0.9.13)
Netlify 무료 플랜의 "Powered by Netlify" 뱃지를 없애려고 호스팅을 옮깁니다. 주소(print.442ds.com)는 그대로라서 Supabase·토스·카카오에 등록한 주소는 바꾸지 않습니다. 카페24 **네임서버는 건드리지 않고**, DNS 의 `print` 레코드만 바꿉니다.
비밀 키(Supabase secret, 토스 시크릿, Resend, 카카오 시크릿)는 채팅·ZIP·GitHub·노션에 올리지 말고 Firebase 화면에만 입력합니다.

## 0. 먼저 알아 둘 것
- 사용량이 무료 한도를 넘으면 요금이 나올 수 있습니다(Blaze 종량제, 카드 등록 필수). 소규모 사이트는 대부분 한도 안이지만 **0원 보장은 아닙니다**.
- `apphosting.yaml` 의 `maxInstances: 3` 이 서버 수 상한이라 비용 폭주를 막아 줍니다. 예산 알림은 **알려 줄 뿐 자동으로 막지는 않습니다**.
- 이전이 끝나고 확인될 때까지 Netlify 사이트는 **지우지 않습니다**(문제가 생기면 DNS 만 되돌려 복구).

## 1. Firebase 프로젝트와 결제 설정 (사용자)
1. https://console.firebase.google.com 에서 프로젝트 만들기(이름 예: `442print`). Google Analytics 는 꺼도 됩니다.
2. App Hosting 을 쓰려고 하면 Blaze(종량제) 업그레이드를 요구합니다. 카드를 등록하고 진행합니다.
3. Google Cloud 콘솔의 결제(Billing) → 예산 및 알림에서 월 예산(예: 1만 원 안팎)과 알림 메일을 설정합니다.

## 2. GitHub 저장소 확인 (사용자)
- 저장소 맨 위(루트)에 `package.json` 과 `apphosting.yaml` 이 보여야 합니다. 폴더 한 겹 안에 들어가 있으면 3번의 "루트 디렉터리"에 그 폴더 이름을 입력합니다.
- 저장소에 `node_modules`, `.next`, `.env` 계열 파일, `.netlify` 폴더가 **없어야** 합니다. 있으면 GitHub 웹에서 지웁니다.
- 배포용 브랜치는 `main` 입니다.

## 3. 백엔드 만들기 (사용자)
Firebase 콘솔 → Hosting & Serverless → App Hosting → Get started.
1. 지역(region): 한국 사용자와 가까운 아시아 지역 중 선택 가능한 곳을 고릅니다.
2. GitHub 연결 → 저장소 선택. 루트 디렉터리는 `/`(package.json 이 있는 곳). 라이브 브랜치 `main`. 자동 롤아웃은 켠 상태로 둡니다.
3. 백엔드 이름 입력(예: `print442`), 런타임은 기본으로 미리 선택된 최신 Node.js 를 씁니다. 새 Firebase 웹 앱 만들기를 선택하고 Finish and deploy.
4. 만들면 무료 주소 `백엔드이름--프로젝트ID.…hosted.app` 이 생깁니다. 첫 롤아웃은 환경 변수가 없어 일부 기능이 꺼진 채로 올라갑니다(정상).

## 4. 환경 변수 입력 (사용자)
Firebase 콘솔 → App Hosting → 백엔드 → Settings → Environment → 추가. 이름과 값을 그대로 입력합니다.
`NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` 는 `apphosting.yaml` 에 이미 있으므로 **입력하지 않아도 됩니다.** 나머지는 Netlify 화면(Site configuration → Environment variables)에 입력해 둔 값을 그대로 옮깁니다.

| 이름 | 비고 |
|---|---|
| SUPABASE_SERVICE_ROLE_KEY | 비밀 키 |
| TOSS_SECRET_KEY | 비밀 키(심사 전까지 test_sk_) |
| NEXT_PUBLIC_TOSS_CLIENT_KEY | 심사 전까지 test_ck_ |
| RESEND_API_KEY | 비밀 키 |
| NOTIFY_EMAIL_TO / NOTIFY_EMAIL_FROM | 접수 알림 메일 |
| KAKAO_REST_API_KEY / KAKAO_CLIENT_SECRET | 카카오 로그인 |
| ALLOW_INDEXING | 정식 공개 때만 `true` |

변경 후에는 새 롤아웃이 돌아야 반영됩니다(콘솔에서 새 롤아웃을 만들거나 GitHub 에 다시 올림).

## 5. 임시 주소(hosted.app)에서 먼저 확인 (사용자)
폰과 PC 에서 홈·상품·견적 요청·약관 3종·결제(테스트 키)를 열어 봅니다. 이 단계에서는 카카오 로그인이 안 될 수 있습니다(등록된 주소가 print.442ds.com 뿐이라서). 정상입니다. 안 되는 것이 있으면 콘솔의 빌드·실행 로그 글을 AI 에게 전달하세요.

## 6. 도메인 연결 (사용자)
1. 백엔드 → Settings → Domains → Add custom domain → `print.442ds.com` 입력.
2. 콘솔이 보여 주는 레코드(종류·이름·값)를 **그대로** 카페24 DNS 관리에 입력합니다. 이 레코드는 화면에 나오는 값이 기준입니다.
3. 카페24 DNS 에 이미 있는 **`print` 의 CNAME(Netlify 를 가리키는 것)은 지우거나 콘솔이 보여 준 값으로 교체**합니다. 다른 곳을 가리키는 `print` 레코드가 남아 있으면 인증서가 발급되지 않습니다.
4. 반영에 몇 분~몇 시간. 끝나면 https://print.442ds.com 이 Firebase 로 열립니다. **네임서버와 `print` 외의 레코드(메인 홈페이지·메일)는 건드리지 않습니다.**
5. 연결 확인 뒤 카카오 로그인, 결제(테스트), 접수 알림 메일을 한 번씩 시험합니다.

## 7. Netlify 정리 (사용자)
Firebase 로 한 주 정도 문제없이 열리면 Netlify 사이트를 중지하거나 삭제합니다. 그 전에는 지우지 않습니다. 정리 뒤 prod 폴더의 `.netlify` 폴더와 `netlify.toml` 은 더 이상 쓰지 않습니다(AI 에게 정리를 요청하세요).

## 8. 앞으로 새 버전 올리기
docs/USER_GUIDE.md 11번(11-F)을 따릅니다. GitHub `main` 에 올리면 자동으로 배포됩니다.

## 9. 문제가 생기면 (복구)
- 도메인 연결 직후 문제: 카페24 DNS 의 `print` CNAME 을 다시 Netlify 값(`print442.netlify.app`)으로 돌리면 이전 상태로 돌아갑니다(Netlify 사이트가 살아 있는 동안).
- 잘못된 버전을 올렸을 때: GitHub 에 백업해 둔 이전 폴더 내용을 다시 올리면 새 롤아웃이 돌아 이전 상태가 됩니다. 콘솔에서 이전 롤아웃으로 되돌리는 기능이 있는지는 화면에서 확인하세요.
- DB(Supabase) 변경은 배포를 되돌려도 되돌아가지 않습니다.
