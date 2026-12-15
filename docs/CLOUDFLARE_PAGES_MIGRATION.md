# Cloudflare Pages 배포 안내 (v0.9.13)

이 코드는 **Cloudflare Pages(무료)** 용입니다. 사이트는 정적 파일(`out/`)로 만들어지고, 서버가 필요한 부분 4가지는 `functions/api/` (Pages Functions)가 맡습니다.
**전환 완료(2026-12-11)**: print.442ds.com 은 이제 Cloudflare Pages(`442print`)에서 서비스됩니다(Active·SSL, 브랜치 `main` 자동 배포). 아래 내용은 전환 때의 순서 기록이며, 평소 올리는 방법은 docs/USER_GUIDE.md 의 11번을 보세요.
**주의: 이 코드를 Netlify 에 다시 배포하지 마세요.** Netlify 에는 서버 함수 설정이 없어서 결제·알림이 동작하지 않습니다. 옛 Netlify 사이트는 롤백 대비로만 남겨 두고, 종료는 안정화 후 사용자 승인으로 합니다.

## 배포 전 필수: DB 마이그레이션 (v0.9.15)
`supabase/migrations/20261210000000_order_files.sql` 이 운영 DB 에 적용되어 있어야 합니다(주문번호 칸·파일 표·저장 공간). 적용 전에 이 코드를 올리면 견적 요청 접수가 실패합니다. 새 환경 변수는 없습니다(기존 `SUPABASE_SERVICE_ROLE_KEY` 사용). 서버 함수는 `/api/order`, `/api/order-admin`(v0.9.15), `/api/order-submit`(v0.9.16)이 추가되어 총 7개입니다. **운영 DB 에는 2026-12-10 에 적용 완료.**

## 구조
| 기존(Next 서버) | Pages 방식 |
|---|---|
| `app/api/pay-info/[token]/route.js` | `functions/api/pay-info/[token].js` |
| `app/api/pay-confirm/route.js` | `functions/api/pay-confirm.js` |
| `app/api/notify/route.js` | `functions/api/notify.js` |
| `app/api/kakao/callback/route.js` | `functions/api/kakao/callback.js` |
| (신규 v0.9.15) 파일·주문 조회 | `functions/api/order.js`, `functions/api/order-admin.js` |
| (신규 v0.9.16) 견적 접수 + 봇 차단 | `functions/api/order-submit.js` |
| 서버에서 상품 목록 조회 | 화면이 열릴 때 브라우저가 Supabase 공개 목록을 읽음(실패·지연 6초·빈 목록이면 `lib/products.js` 기본 목록) — `components/CatalogProvider.js`, `lib/catalog.js` |
| `/p/[slug]`, `/pay/[token]`(+success, fail) | 틀 화면 하나(`/p/_/`, `/pay/_/…`)를 `public/_redirects` 가 연결하고, 화면이 주소창에서 상품·토큰을 읽음 |
| `next.config.mjs` 의 검색 차단 헤더 | `scripts/pages-postbuild.mjs` 가 `out/_headers` 생성 (`ALLOW_INDEXING=true` 면 차단하지 않음) |
| 비밀 키(process.env) | Functions 의 `context.env` (`lib/runtimeEnv.js` 를 거쳐 읽음) |

- `public/_routes.json` 은 **/api/\* 만 Functions 로 보냅니다.** 화면(정적 파일)은 Functions 요청 수에 들어가지 않습니다.
- 상품·결제 화면은 링크를 `<a>` 로 열어 새로고침·직접 접속과 같은 방식으로 항상 열립니다. 존재하지 않는 상품 주소는 "상품을 찾을 수 없습니다" 화면(상태 코드는 200)이 나옵니다.
- 결제 보안(토스 서버 승인·DB 금액 대조·주문번호·중복 방지·멱등키·결과 기록·비밀 키 서버 전용), 관리자 권한 확인, 카카오 state 1회용 검증, 알림 중복 방지·재시도는 **기존 로직 그대로**이며 서버 함수 안에만 있습니다.

## 환경 변수 (이름만 적습니다. 값은 어디에도 올리지 마세요)
Cloudflare Pages 프로젝트 → Settings → Variables and Secrets 에서 **Production 과 Preview 둘 다** 넣습니다.

| 이름 | 어디서 쓰나 | 종류 |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | 화면(빌드 때 박힘) + 함수 | 공개 가능 |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | 화면(빌드 때 박힘) | 공개 가능 |
| `NEXT_PUBLIC_TOSS_CLIENT_KEY` | 화면(빌드 때 박힘) | 공개 가능 |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | 화면(빌드 때 박힘, 봇 차단 칸) | 공개 가능. `TURNSTILE_SECRET_KEY` 와 함께 |
| `TURNSTILE_SECRET_KEY` | 함수(`order-submit`) | **비밀**. 있으면 봇 확인 필수 |
| `NEXT_PUBLIC_SITE_URL` | 화면 + 함수(메일 링크·카카오 연결 주소) | 공개 가능. 운영은 `https://print.442ds.com` |
| `ALLOW_INDEXING` | 빌드 때만 | 정식 공개 때만 `true` |
| `SUPABASE_SERVICE_ROLE_KEY` | 함수 | **비밀(Secret/암호화)** |
| `TOSS_SECRET_KEY` | 함수 | **비밀** |
| `KAKAO_REST_API_KEY` | 함수 | 비밀 취급 |
| `KAKAO_CLIENT_SECRET` | 함수 | **비밀** |
| `RESEND_API_KEY` | 함수 | **비밀** |
| `NOTIFY_EMAIL_FROM`, `NOTIFY_EMAIL_TO` | 함수 | 일반 |

- `NEXT_PUBLIC_*` 는 **빌드할 때** 화면 코드에 들어갑니다. 값을 바꾸면 다시 빌드·배포해야 합니다.
- 함수는 `NEXT_PUBLIC_SUPABASE_URL` 을 그대로 읽습니다(필요하면 `SUPABASE_URL` 로 따로 줄 수도 있음).
- `TOSS_API_BASE`, `RESEND_API_BASE`, `KAKAO_API_BASE`, `KAKAO_AUTH_BASE`, `TURNSTILE_API_BASE` 는 **자동 시험 전용**입니다. 운영에는 넣지 마세요.

## 내 PC 에서 켜 보기
`npm install` 한 번 → `.env.local`(기존과 같음) 준비 → `npm run dev` : 사이트를 만든 뒤 `http://localhost:8788` 에서 엽니다(서버 함수 포함). `.env.local` 을 복사해 `.dev.vars` 를 자동으로 만듭니다(둘 다 GitHub·ZIP 에 올라가지 않음). 화면 코드를 고치면 Ctrl + C 로 끄고 다시 실행하세요.
`npm run test:functions` : 가짜 Supabase·토스·Resend·카카오 서버를 붙여 경로·결제 검증·알림·카카오 연결을 자동 시험합니다(먼저 `npm run build`).

## Cloudflare Pages 에 올리기 (사용자 승인 후 — 아직 하지 않음)
공식 문서 확인일 2026-12-10 기준입니다(출처: developers.cloudflare.com/pages 의 custom-domains, redirects, platform/limits, functions/get-started).

**배포 방법은 Git 연결(권장) 또는 PC 에서 `wrangler`** 둘 중 하나여야 합니다. **대시보드에서 폴더를 끌어다 놓는 “Direct Upload” 는 서버 함수(Functions)를 지원하지 않아서** 이 사이트(결제·알림·접수·파일 기능이 모두 서버 함수)에는 쓸 수 없습니다.
- **방법 A. Git 연결(권장)**: 대시보드 → Workers & Pages → Create → Pages → Connect to Git → 이 저장소 선택. 빌드 설정: Framework preset `None`, Build command `npm run build`, Build output directory `out`, 환경 변수 `NODE_VERSION=22`(시험한 버전)도 추가. 아래 환경 변수를 Production·Preview 둘 다 입력. 저장 후 Settings → Functions → Compatibility date 를 오늘 날짜 근처(예: 2026-12-01)로 직접 지정(Production·Preview 각각).
- **방법 B. PC 에서 올리기**: 대시보드에서 빈 Pages 프로젝트 `print-shop` 을 만든 뒤 PC 에서 `npx wrangler login` → `npm run pages:deploy` (이 방식은 서버 함수까지 함께 올라갑니다).

**순서**
1. 먼저 `*.pages.dev` 미리보기 주소에서 아래 “미리보기 점검표”를 통과시킵니다.
2. Supabase(운영) Authentication → URL Configuration 의 Site URL·Redirect URL 에 새 주소를 추가합니다(관리자 로그인).
3. 카카오 개발자 콘솔 Redirect URI 에 `https://<주소>/api/kakao/callback/` (끝 슬래시 포함)를 추가하고, 토스 승인 설정이 필요하면 새 주소를 허용합니다. 미리보기 주소에서 시험할 때만 임시로 추가하세요.
4. **도메인 연결(사용자 승인 후)** — `print.442ds.com` 은 하위 도메인(subdomain)이라 **카페24 네임서버를 그대로 두고 CNAME 한 줄만**으로 연결할 수 있습니다(공식 문서: 하위 도메인은 Cloudflare 존이 아니어도 되고, 최상위 도메인(`442ds.com`)만 네임서버 이전이 필요). 순서가 중요합니다:
   1. (하루 전) 카페24 DNS 에서 `print` CNAME 의 TTL 을 가장 짧게(예: 300초) 바꿔 둡니다.
   2. **먼저** Pages 프로젝트 → Custom domains → Set up a custom domain 에 `print.442ds.com` 을 추가합니다. (DNS 만 먼저 바꾸고 Pages 에 도메인을 추가하지 않으면 접속할 때 **522 오류**가 납니다. 추가 직후에는 “Pending” 이고, 그 동안 기존 Netlify 가 계속 서비스됩니다.)
   3. 카페24 DNS 에서 `print` 의 CNAME 값을 `<프로젝트>.pages.dev` 로 바꿉니다(레코드는 이것 하나만 변경). 몇 분~수십 분 뒤 Pages 화면의 상태가 Active 가 되고 HTTPS 인증서가 자동 발급됩니다(그 사이 잠깐 접속이 불안정할 수 있어 한가한 시간대에 진행).
   4. 접속·결제·알림을 확인합니다. 문제가 있으면 **롤백**: 카페24 DNS 의 `print` CNAME 을 이전 Netlify 값(`print442.netlify.app`)으로 되돌립니다. Netlify 사이트는 확인이 끝나고 사용자가 승인할 때까지 지우지 않습니다.
   5. 인증서가 계속 발급되지 않으면 `442ds.com` 에 CAA 레코드가 있는지(특정 인증기관만 허용하는 설정) 카페24 DNS 에서 확인합니다.

## 미리보기 점검표 (실제 Cloudflare 에서 사용자와 함께 확인)
- [ ] 홈·상품 상세(/p/flyer/ 등)·맞춤 주문·약관 열림, 새로고침·직접 주소 접속 정상, 사진·가격 표시
- [ ] 관리자 로그인·상품 수정이 홈 화면에 반영(상품 목록은 화면이 열릴 때 읽음)
- [ ] 견적 요청 접수 → 알림(이메일·카카오톡) 도착
- [ ] 결제 링크 → 토스 **테스트** 결제 → 성공 화면, 관리자 결제 목록 paid, 알림 1회
- [ ] 카카오 연결(관리자 알림 설정 화면) 성공

## 무료 한도 (공식 문서 확인일: 2026-12-09, 변경될 수 있음)
정적 파일 요청은 무료·무제한, Functions 는 하루 100,000 요청(Workers 무료 한도와 공유)이며 `_routes.json` 으로 /api/* 만 Functions 를 거치게 했습니다. 무료 Functions 는 요청당 CPU 시간 10ms 제한이 있습니다(DB·외부 서비스 호출 대기 시간은 CPU 시간이 아님). 한도를 넘으면 그날 Functions 요청이 실패하므로(정적 화면은 열림) 운영 중 대시보드 사용량을 확인하세요. 최신 수치는 공식 문서(developers.cloudflare.com/pages/functions/pricing)에서 다시 확인하세요.

## 이번 재확인에서 알게 된 점 (2026-12-10)
- Cloudflare 공식 문서는 Pages 첫 화면에서 “새 프로젝트는 Workers 로 시작하라(Workers 가 주력 플랫폼이며 Pages 의 대부분 기능을 지원)”고 안내합니다. Pages 는 지금도 사용·지원되며(무료, 문서 갱신 2026-08) 이번 이전은 사용자 결정대로 Pages 로 확정했지만, 장기적으로는 Workers 정적 자산 방식으로 옮길 가능성이 있다는 점을 알아 두세요.
- 확인된 한도(무료): 빌드 월 500회·20분, 사이트 파일 20,000개(현재 116개·3.3MB), 파일 하나 25MiB, `_redirects` 동적 규칙 100개(현재 4개), `_headers` 100줄(현재 2줄). `_redirects` 의 200 연결(“proxying”)은 같은 사이트 안 주소에서만 지원되고 자리표시자(`:token`)를 쓸 수 있으며 **파일이 있어도 규칙이 먼저 적용**됩니다(우리 규칙은 이에 맞게 작성). 규칙은 위에서부터 첫 번째 일치 하나만 적용됩니다.
- 이 사이트는 서버 함수가 필수이므로 Direct Upload(끌어놓기)는 쓸 수 없습니다(위 참고).

## 알려진 차이·주의
- 이전에는 서버가 화면을 만들며 상품을 미리 읽었지만, 지금은 화면이 열린 직후 읽습니다. 읽는 동안 "불러오는 중…"이 잠깐 보입니다(잘못된 가격이 잠깐 보이지 않게 일부러 그렇게 했습니다).
- 상품 상세의 탭 제목은 상품 이름이 아니라 "견적 · 442 PRINT" 로 고정입니다(검색 노출 전이라 우선순위 낮음).
- `next dev` 는 더 이상 쓰지 않습니다(동적 주소가 500 오류). `npm run dev` 가 Pages 와 같은 방식으로 켭니다.
