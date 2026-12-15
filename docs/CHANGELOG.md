## v0.9.19 — 숫자 입력 콤마 · 푸터 442ds.com 링크 (토스 테스트 결제 시험 통과)
- **숫자 입력칸에 세 자리마다 콤마 표시**(`components/NumInput.js`, `lib/numFormat.js`): 적는 동안 1,234,567 처럼 보이고, 저장·계산에는 콤마 없는 숫자를 그대로 씀(**DB·SQL·서버 변경 없음**). 커서가 중간에 있어도 튀지 않고, 글자·기호는 무시, 붙여넣기("5,000,000원")도 숫자만 남김.
  - 관리자 **견적서**: 배송비, 수량, 단가(소수·마이너스 허용, 할인 줄)
  - 관리자 **상품·가격**: 기본 단가, 초기비용, 수량 구간의 수량, 옵션 추가금(소수·마이너스 허용)
  - 손님 **맞춤 주문**: 수량(자유 입력 칸 — 숫자만 적으면 콤마, "500장"처럼 글자가 섞이면 적은 그대로)
  - 일부러 뺀 칸: 크기(mm), 단가율, 계약금 비율(%), 표시 순서(금액·수량이 아님). 화면에 보이는 금액·수량은 이미 콤마가 있었음(`won()`·`toLocaleString`).
- **푸터**: "442 Design Studio (442디자인스튜디오)" 옆에 `442ds.com` 링크(새 창). 주소는 `lib/site.js` 의 `studioUrl`·`studioHost`.
- 검증: 빌드 성공, 콤마 함수 단위 시험 통과, Chromium 에서 입력 시험 24개 통과(타이핑·가운데 삽입 때 커서 위치·지우기·붙여넣기·소수·마이너스·자유 입력). 시험용 임시 페이지는 지우고 ZIP 에 넣지 않음. **미검증**: 관리자 로그인 상태의 견적서·상품 화면 실제 클릭, 폰 실화면.
- 사용자 시험 기록: v0.9.18 으로 토스 **테스트 결제**(링크 만들기 → 33,000원 → 결제 → 결제 내역 "결제 완료")를 끝까지 확인함(2026-12-15).
## v0.9.18 — 사용 설명서 Cloudflare 기준 수정 · Netlify 잔재 파일 정리
- **docs/USER_GUIDE.md**: 운영 배포를 Cloudflare Pages + GitHub `main` 자동 배포 기준으로 다시 씀(11번 전체: 구조 표, `git add/commit/push origin main`, 환경 변수는 Cloudflare 화면에서 바꾸고 Retry deployment, 롤백, 새 폴더는 `git clone`). 로컬 주소 3000→8788(`npm run dev` 실제 주소), 알림·주문 조회에 대한 옛 문구 정정, 8-3 의 SQL 실행 시점 정정.
- **README.md, .env.example, docs/CLOUDFLARE_PAGES_MIGRATION.md**: Netlify 안내를 Cloudflare 기준으로 정정(전환 완료 표시).
- **파일 정리(삭제)**: `.netlify/`(151개, Netlify 빌드 결과·연결 정보), `netlify.toml`, `docs/DEPLOY_NETLIFY.md`. `.gitignore` 에 `.netlify` 추가. 코드·DB 변경 없음. 삭제는 `git rm` 으로 적용.
- 검증: 삭제 뒤 `npm run build` 성공(빌드가 삭제한 파일에 의존하지 않음), 남은 문서에서 Netlify 를 현재 방식처럼 안내하는 문장 없음(옛 사이트·롤백 언급만).

## v0.9.17 — Cloudflare 운영 전환 기록 · 작업지시서 인쇄 폭 안전장치
- **운영 전환**: `print.442ds.com` 이 Cloudflare Pages(`442print`)로 연결됨(Active·SSL). 카페24 `print` CNAME → `442print.pages.dev`. `cloudflare-pages` 를 `main` 으로 합치고(PR #1) Production branch 를 `main` 으로 바꿔 `main` 하나로 자동 배포. 운영 시험(접수·파일 올리기·내려받기·조회) 사용자 확인 통과.
- **작업지시서 인쇄**(`app/globals.css`, 인쇄 규칙만): `html/body` 폭 고정, `.wo` 의 최대 폭 해제와 오른쪽 1.5mm 여유, 표·상자 글자 줄바꿈 허용. 화면 모양은 그대로. 잘림 원인은 AI 환경에서 재현되지 않아 안전장치로 적용 — 실제 운영에서 100% 배율 확인 필요.
- 검증: 운영과 같은 방식으로 빌드해 가짜 Supabase 로 관리자 작업지시서 화면을 띄우고 Chromium 으로 A4·Letter·창 폭 500/789/1280 에서 PDF 출력 → 이전·이후 모두 잘림 없음, 이후 오른쪽 여유 약 5px 확보, 인쇄 때 폭을 넘는 요소 0개, 화면(비인쇄) 규칙은 바뀌지 않음. **미검증**: 사용자 PC 의 실제 인쇄 창(Pretendard·Poppins 실제 글꼴 포함).
## v0.9.16 — 작업지시서 · 봇 차단(Turnstile) · 접수 서버 경유
- **작업지시서**: 관리자 → 견적 요청 → 요청을 열고 **[작업지시서]** → `/admin/workorder/?id=요청번호`. 주문번호·접수일·고객·연락처·주문 내용(상품·옵션·치수·디자인 또는 맞춤 규격·납기)·견적 당시 금액·요청사항·첨부 파일 목록·작업 점검표(파일 확인→교정→인쇄→후가공→검수→발송)·관리자 메모를 A4 한 장에 정리. [인쇄 / PDF 로 저장] 버튼(인쇄 때는 흰 종이·검은 글씨, 사이트 메뉴·버튼은 숨김)
- **견적 접수가 서버를 거침**: 새 `functions/api/order-submit.js` 가 값 점검(DB 제약과 같은 규칙) → 봇 확인 → 저장 → 주문번호 생성(이제 서버가 만듦)까지 처리. 손님이 status·admin_memo·id·order_no 를 보내도 무시. `lib/requests.js` 가 이 서버를 부름(브라우저가 DB 에 직접 저장하지 않음)
- **봇 차단 = Cloudflare Turnstile(무료)**: `TURNSTILE_SECRET_KEY`(서버 비밀) 가 있으면 확인 통과 토큰 없이는 저장하지 않음(확인 서비스 장애 시 안전하게 거절 503). 없으면 봇 차단 없이 저장(키를 넣기 전 상태). 화면은 `NEXT_PUBLIC_TURNSTILE_SITE_KEY`(빌드 때 박힘)가 있을 때만 확인 칸을 보이고, 확인이 끝나야 접수 버튼이 켜짐. 두 키는 **함께** 넣어야 함
- `supabase/after_cutover/20261211000000_lock_public_request_insert.sql`: 손님의 DB 직접 저장 권한을 없애 봇 차단을 우회하지 못하게 하는 SQL. **Cloudflare 전환이 끝난 뒤에만 실행**(옛 Netlify 코드의 접수가 멈추므로 migrations 폴더에 두지 않음, 롤백 SQL 포함)
- **운영 DB(442print-prod)에 `20261210000000_order_files.sql` 적용 완료(2026-12-10, 사용자 승인)**: 주문번호 칸·파일 표·비공개 저장 공간 확인, 기존 운영 코드의 접수 방식에는 영향 없음(추가 칸·새 표뿐)
- 새 파일: `functions/api/order-submit.js`, `components/TurnstileBox.js`, `components/admin/WorkOrder.js`, `app/admin/workorder/page.js`. 수정: `lib/requests.js`, `lib/endpoints.js`, `QuoteRequest`, `CustomForm`, `RequestsAdmin`(작업지시서 버튼·파일명 표시), `globals.css`(인쇄 스타일), `scripts/test-functions.mjs`
- 검증: 자동 시험 132개 통과(접수 값 점검 9종·손님이 보낸 status 등 무시·봇 차단 켜짐/꺼짐·틀린/없는/너무 긴 토큰·확인 서비스 장애·IP 전달·비밀 키 누락), Chromium 에서 가짜 Turnstile 로 정상 토큰은 접수·틀린 토큰은 차단·스크립트가 막히면 버튼이 계속 잠김 확인, 작업지시서를 가짜 데이터로 화면/PDF 로 출력해 확인. **미검증**: 진짜 Turnstile 위젯(키 필요), 진짜 Supabase 에서 접수 저장, 관리자 로그인 상태의 작업지시서 화면, 폰 실화면
## v0.9.15 — 파일 올리기 · 주문번호 · 주문 조회
- **손님**: 견적 요청(상품 견적·맞춤 주문)에서 파일을 여러 개 골라 접수와 함께 올림(형식 PDF·AI·EPS·PSD·INDD·JPG·PNG·TIF·SVG·ZIP·HWP·DOC·PPT·XLS 등, 파일당 50MB, 주문당 10개·200MB). 접수하면 **주문번호(10자리, 예 AB2CD-EF3GH)** 가 나옴. 새 화면 **/order/ (주문 조회·파일 올리기)**: 주문번호 + 접수 때 적은 연락처로 진행 상태·올린 파일 확인, 파일 추가 업로드. 파일이 실패해도 접수는 유지되고 조회 화면에서 다시 올릴 수 있음. 푸터·메뉴에 "주문 조회" 링크
- **관리자**: 견적 요청 화면에 주문번호와 **첨부 파일 목록(내려받기·삭제)**, 요청을 지울 때 파일도 같이 삭제, 화면을 열 때 **보관 기간(접수 후 90일)이 지난 파일·올리다 만 파일(1일 지남) 자동 정리**
- **서버(Pages Functions)**: `functions/api/order.js`(손님: lookup·sign·complete, 주문번호+연락처 일치 필수, 틀리면 어느 쪽이 틀렸는지 알리지 않음, 90일 지난 주문은 업로드 거절), `functions/api/order-admin.js`(관리자: url·delete·purge·cleanup, 로그인 관리자만). 파일은 서버가 만든 1회용 업로드 주소로 브라우저가 저장 공간에 직접 올림(서버를 거치지 않음). 저장 경로는 `요청번호/랜덤ID.확장자`(원래 이름은 표에만)
- **DB**: `supabase/migrations/20261210000000_order_files.sql` — quote_requests.order_no(형식 제한·유일), request_files 표(관리자 읽기만, 쓰기는 서버 전용 키), 비공개 저장 공간 order-files(50MB). **개발 DB(442print-dev)에 적용·권한 확인 완료, 운영 DB(442print-prod)는 v0.9.16 에서 적용 완료(2026-12-10)**
- 새 파일: `lib/orderFilesShared.js`(규칙), `lib/orderFiles.js`, `components/FilePicker.js`·`OrderDone.js`·`OrderLookup.js`, `app/order/page.js`, `functions/_lib/auth.js`. 수정: `Estimator`·`QuoteRequest`·`CustomForm`(파일 칸), `lib/requests.js`(주문번호 생성·`submitWithFiles`), `RequestsAdmin`, `SiteChrome`, `globals.css`, `scripts/test-functions.mjs`
- 검증: 자동 시험 110개 통과(주문 조회 권한·형식·크기·개수·합계·90일·다른 주문 파일 id 차단·관리자 권한·정리·삭제·비밀 키 누락), 개발 DB 에서 SQL 권한 시험(비로그인은 주문·파일 읽기·쓰기 불가, 형식 틀린 주문번호·중복 차단, 일반 로그인 사용자는 파일 표 0건), Chromium 에서 가짜 서버로 접수+파일 업로드→주문 조회→파일 추가→맞춤 주문 화면까지 확인. **미검증: 진짜 Supabase 저장 공간(1회용 업로드 주소·목록 조회·삭제 API 실제 동작), 관리자 화면의 내려받기·삭제 실제 클릭, 폰 실화면**
## v0.9.14 — 관리자 화면에서 크기 기본값(mm) 수정
- 관리자 → 상품·가격 관리: 옵션 묶음에 **"이 묶음을 '크기'로 사용"** 체크 → 선택지마다 mm 칸(명함·전단·스티커·책자 가로·세로, 패키지 장·폭·고·마개·날개). 범위 점검 후 저장하면 손님 화면의 크기 기본값(소·중·대, A5 등)이 바뀜. 값은 `products.groups` 의 선택지 `dims` 에 저장(**DB 변경·SQL 없음**). 크기 묶음은 상품당 하나
- 손님 화면은 DB 의 `dims` 를 우선 쓰고, 없으면 코드 기본값(`lib/sizeSpec.js`)을 씀. 크기 묶음 key 가 `size` 가 아니어도 동작(`sizeGroupOf`)
- 상품 목록의 **[기본 상품 N개 불러오기]** 버튼: DB 에 없는 기본 5개 상품(코드 기본값과 같은 내용, 크기 묶음에는 mm 포함)을 눌렀을 때만 추가. 명함은 크기 묶음이 없어 90×50 고정(관리자에서 "크기" 묶음을 추가하면 가능)
- 저장 안내 문구 수정("손님이 화면을 새로 열면 바로 반영")
- 검증: 관리자 화면을 Chromium 에서 가짜 Supabase 로 시험(기본 상품 불러오기 INSERT 내용, 크기 묶음 켜기·기본값 채움, 범위 오류 안내, 저장 UPDATE 내용), 손님 화면에서 DB 의 mm 가 닫힘 줄·입력칸·옵션 전환·직접 수정(맞춤 크기)·초기화에 반영되는지 확인, 자동 시험 75개 재통과. 미검증: 진짜 Supabase 에서의 저장(관리자 권한·RLS), 폰 실화면
## v0.9.13 — Cloudflare Pages 이전(코드 변환, 로컬 검증까지)
- **사이트를 정적 내보내기(`output: 'export'`) + Pages Functions 구조로 변환.** OpenNext/Workers 설정(`open-next.config.ts`, `wrangler.jsonc`, `@opennextjs/cloudflare`)을 제거. 서버 API 4개를 `functions/api/` 로 이식(`app/api/` 삭제): pay-info, pay-confirm, notify, kakao/callback. 로직·보안 규칙은 그대로, 바뀐 것은 입출력(`NextResponse`→`Response`, `process.env`→`context.env`, `Buffer`→`btoa`, 워커에서 지원 안 되는 `fetch cache` 옵션 제거)
- **기존 폴더에 덮어쓸 때 반드시 삭제할 것**: `app/api` 폴더 전체(남아 있으면 빌드 오류), `open-next.config.ts`, `wrangler.jsonc`, `public/_headers`(이제 빌드가 만듦), 그리고 `npm install` 다시 실행(package-lock.json 변경)
- 새 파일: `lib/runtimeEnv.js`(서버 환경 변수 보관), `lib/endpoints.js`(외부 서비스 주소, 시험용 덮어쓰기 포함), `functions/_lib/http.js`, `components/CatalogProvider.js`·`ProductTiles.js`·`ProductView.js`·`PayShell.js`, `public/_redirects`·`_routes.json`, `scripts/pages-postbuild.mjs`(out/_headers)·`pages-dev.mjs`·`test-functions.mjs`
- 상품 목록은 화면이 열릴 때 브라우저가 Supabase 공개 목록을 읽음(실패·6초 지연·빈 목록이면 기본 목록). 상품·결제 화면(`/p/..`, `/pay/..`)은 틀 화면 + `_redirects` 연결, 화면이 주소에서 상품·토큰을 읽음. 상품·결제 이동 링크는 일반 링크(`<a>`)
- `npm run dev` = 사이트를 만들어 `wrangler pages dev`(http://localhost:8788)로 켬(`.env.local`→`.dev.vars` 자동 복사), `npm run share` 도 이에 맞춰 수정, `npm run test:functions` 자동 시험 추가, `npm run pages:deploy`(사용자 승인 후)
- 검증(로컬 Pages 환경 wrangler 4 + 가짜 서버): 자동 시험 75개 통과(경로·결제 검증·알림·카카오·비밀 키 누락), Chromium 에서 홈·상품·새 상품·새로고침·없는 상품·결제 화면·성공/실패 화면 확인. **미검증: 실제 Cloudflare 배포·미리보기, 진짜 토스·Resend·카카오·Supabase 연결, 관리자 로그인 흐름**
- 기록 보충: 이 ZIP 의 코드에는 이전에 만든 문자 연결(전화·문자 버튼, 폰 하단 고정 바)과 품목별 크기 칸(소·중·대 기본값, 접고 펴기, 그림, 패키지 완성 상자)이 이미 들어 있음(이 기록에는 없었음)

## v0.9.12 (2026-12-09)
- 최신 `dev_442print.zip`을 기준으로 Cloudflare Pages 이전 가능 구조를 분석.
- 카페24 네임서버를 유지하면서 `print.442ds.com`만 CNAME 연결하는 방식과, 현재 Next.js 15 + OpenNext가 Pages와 다른 Workers 배포 구조임을 구분해 기록.
- 동적 상품/결제 경로와 4개 서버 API, 결제·관리자·알림·Kakao OAuth 보안 요구사항을 Pages 이식 문서 및 Master Prompt에 반영.
- Pages 코드 변환·preview·실제 배포·DNS 변경은 아직 실행하지 않음. 운영 사이트와 DNS 보호.

# 변경 기록
## v0.9.11
- 통신판매업 신고번호(제 2022-서울동대문-1034 호)를 lib/site.js 의 mailOrderNo 에 입력: 푸터와 이용약관(회사 정보)에 자동 표시됨. 사용 설명서 3번 문구 정정
## v0.9.10
- 사용 설명서(docs/USER_GUIDE.md)에 11번 "운영 사이트에 반영하기(배포)" 추가: 폴더 저장만으로는 배포되지 않고 Netlify CLI 명령을 직접 실행해야 한다는 설명, prod 폴더 덮어쓰기 순서, .netlify 폴더 보존, 폴더를 옮겼을 때 link, 환경 변수 변경 후 재배포, 되돌리기. 0번·9번·10번의 오래된 안내(Vercel·터널 중심) 정정. 코드·DB 변경 없음
## v0.9.9
- 검색 노출 차단을 Netlify 설정(netlify.toml)이 아니라 Next.js 쪽(next.config.mjs 응답 헤더 + app/layout.js robots 메타)으로 옮김: 운영 사이트 응답에서 X-Robots-Tag 가 확인되지 않아서(curl). 환경 변수 ALLOW_INDEXING=true 를 넣고 다시 배포하면 해제
- netlify.toml 은 Node 버전만 남김
## v0.9.8
- Netlify 배포 준비: netlify.toml(Node 20, 공개 전까지 검색 노출 막는 noindex 헤더), docs/DEPLOY_NETLIFY.md(순서·환경 변수·카페24 CNAME 안내). .env.example 문구의 Vercel → Netlify. 코드 변경 없음
## v0.9.7
- 견적 화면에서 "디자인도 맡기고 싶어요"를 고르면 합계 이름이 "합계 (인쇄 비용)"으로 바뀌고, 합계 아래에 "디자인 비용은 포함되어 있지 않으며 별도, 시작 전에 안내" 안내 상자와 디자인 비용 안내 링크를 표시(금액 계산은 그대로, 사용자 결정 A안)
## v0.9.6
- 화면에 보이던 "임시" 문구 정리: 관리자 상품 화면의 "지금 가격은 모두 임시값입니다" 삭제, 견적 화면 안내문(임시 단가·다음 단계 문구)을 "안내 금액 / 파일은 담당자가 전달 방법 안내"로, 디자인 페이지 "임시 금액"을 "기본 안내 금액"으로 바꾸고 확정되지 않은 할인 이벤트 문장과 "(운영 방침에 따라 수정)" 삭제
- 코드 안 주석(lib/products.js, lib/site.js)의 "임시"는 화면에 나오지 않아 그대로 둠. 실제 가격표는 아직 없음
## v0.9.5
- 관리자 화면(AdminGate)이 "확인 중입니다…"에서 멈추던 경우 대비: 로그인 정보 읽기 실패 시 로그인 화면으로, 10초 넘게 응답이 없으면 안내와 [다시 시도]·[저장된 로그인 정보 지우고 다시 시작] 버튼 표시. 원인(다른 탭의 잠금·저장된 로그인 정보·서버 재시작 등)은 사용자 PC 콘솔 확인 대기
## v0.9.4
- 통신판매업 신고번호가 비어 있으면 푸터·이용약관에서 해당 항목을 아예 표시하지 않음("(입력 예정)" 문구 제거)
- 배포 전 점검표 추가(MASTER_PROMPT 6번-H). v0.9.3 ZIP 에서 빠졌던 .env.example 복원(비밀 값 없음)
## v0.9.3
- `npm run share` 추가(scripts/share.mjs): 사이트를 켜고 cloudflared 임시 https 주소를 만들어 화면에 보여 줌. 새 패키지 설치 없음(npx 로 cloudflared 를 내려받음). 코드·DB 변경 없음
## v0.9.2
- 이용약관(/terms/), 환불·취소 규정(/refund/), 개인정보처리방침(/privacy/) 페이지 추가(초안, 법률 검토 전). 문구는 lib/legal.js 한 곳에서 고침
- 환불 기준: 제작 시작 전 전액 환불 / 시작 후 환불 불가. 인쇄물 불량·오배송은 수령 후 3일 이내 접수(법령상 권리는 제한하지 않는다고 명시)
- 개인정보처리방침: 수집 항목·목적·보유 기간, 처리 위탁(토스페이먼츠·Supabase·Resend·카카오), 국외 이전(Resend 미국 등), 법정 보관 기간, 권리 행사, 보호책임자(대표자·hi@442ds.com), 구제기관
- 푸터와 전체 메뉴에 약관 3종 링크. 푸터 통신판매업 번호가 비어 있으면 "(입력 예정)"으로 표시
- 견적 요청·맞춤 주문의 개인정보 동의 칸 안내 문구 확대(수집 항목·목적·보유·해외 발송) + [전문 보기] 링크
- 계약금 결제 화면: 환불 규정 요약·링크 표시, 동의 체크를 해야 결제 버튼이 켜짐
- 새 파일: lib/legal.js, components/LegalDoc.js, app/terms|refund|privacy/page.js. DB 변경 없음
- 문법 검사(esbuild)만 통과, 화면 실행은 사용자 PC 시험 필요
## v0.9.1
- 관리자 메뉴 순서를 사장님 지정대로 변경: 상품·가격 관리 → 결제 내역 → 견적 요청 → 견적서 만들기 → 관리자 관리 → 알림
- 홈 화면에 추가(앱처럼 쓰기) 안내: 화면 아래에 작은 카드로 안내. 기기에 따라 안드로이드는 [설치] 버튼, 아이폰은 "공유 → 홈 화면에 추가" 글, 카카오톡·인스타 등 앱 안 브라우저는 "기본 브라우저로 열기" 안내(카카오톡은 [브라우저로 열기] 버튼), 컴퓨터는 안 띄움
- 관리자 화면(/admin)은 하루에 한 번(닫거나 20초 뒤 접히면 그날은 끝), 고객 화면은 3번째 방문부터 소극적으로(닫으면 30일 쉼, 두 번 닫으면 더 안 띄움, 견적 입력·맞춤 주문·결제 화면에서는 안 띄움). 방문 횟수·닫은 기록은 그 기기 안에만 저장
- 고객용·관리자용 앱 설정 파일을 따로 만듦: 고객 앱은 "/" 에서, 관리자 앱은 "/admin/" 에서 시작하고 아이콘 색이 다름(고객 검정, 관리자 남색). public/manifest.webmanifest, public/admin.webmanifest, public/icons/*, 아이폰용 아이콘·앱 이름 설정(app/layout.js, app/admin/layout.js)
- 최소 서비스 워커 public/sw.js 추가(안드로이드 설치 버튼 조건). 화면·데이터를 저장하지 않고, 인터넷이 끊겼을 때 안내 문구만 보여 줌
- 고객용 설명 페이지 /install/ (기기별 홈 화면 추가 방법), 푸터·전체 메뉴에 링크. 관리자 알림 화면에 "관리자 화면을 앱처럼 쓰기" 칸
- 관리자 링크(상단 ADMIN, 전체 메뉴)는 화면 이동 방식에서 일반 링크로 바꿈(관리자 앱 설치 신호를 정확히 받기 위함)
- 새 파일: components/InstallPrompt.js, lib/install.js, app/install/page.js, public/sw.js 외. DB 변경 없음
- 제작 환경에서 실제 폰으로 설치해 보지 못함(기기 판별·표시 시점 규칙은 모의 시험, 모든 화면 파일은 문법 검사만 통과) → 사용자 폰 시험 필요
## v0.9.0
- 관리자 알림 추가: 새 견적 요청 / 계약금 결제 완료 / 결제 실패·확인 필요 / 새 관리자 등록 신청이 생기면 이메일(Resend)과 카카오톡 "나에게 보내기"로 알림. 두 채널 모두 선택 사항(설정 없으면 기록만 남김)
- 같은 일에는 한 번만 알림(알림 내역 표의 event_key 중복 방지). 실패하면 기록되고 [밀린 알림 확인·다시 보내기]로 재시도(최근 3일, 최대 5번)
- 관리자 화면 /admin/notifications/ (연결 상태, 카카오톡 연결 버튼, 테스트 알림, 최근 50건 내역). 관리자 메뉴에 "알림" 추가
- 서버: app/api/notify/route.js, app/api/kakao/callback/route.js, lib/notify.js. 접수(lib/requests.js)·관리자 신청(AdminGate)·결제 승인(app/api/pay-confirm)이 알림을 호출
- DB: 표 notification_log, kakao_tokens, kakao_oauth_states (supabase/migrations/20261204000000_notifications.sql — 개발용 적용·권한 확인 완료, 운영용 미적용)
- 새 환경 변수: RESEND_API_KEY, NOTIFY_EMAIL_TO, NOTIFY_EMAIL_FROM, KAKAO_REST_API_KEY, KAKAO_CLIENT_SECRET, NEXT_PUBLIC_SITE_URL (.env.example 참고)
- 제작 환경에서 npm install·빌드가 불가해 서버 알림 로직은 모의 시험(가짜 DB·가짜 외부 서버)으로만 확인했고, 화면과 실제 메일·카카오 발송은 사용자 PC 시험 필요
## v0.8.0
- 관리자 메뉴 순서를 일하는 흐름대로 통일: 상품·가격 관리 → 견적 요청 → 견적서 만들기 → 결제 내역 → 관리자 관리 (lib/adminMenu.js 한 곳에서 관리, 상단 메뉴와 관리자 홈 카드가 같이 따름)
- 관리자 로그인 화면에 [관리자 등록] 추가: 가입 후 로그인하면 자동으로 "승인 대기"가 되고, 기존 관리자가 새 화면 /admin/admins/ 에서 승인·거절·해제. 승인 전에는 아무 데이터도 볼 수 없음
- 계약금 결제 연결(토스페이먼츠, 테스트 키 단계): 견적서 저장 후 [계약금 결제 링크 만들기] → 손님이 /pay/토큰/ 에서 카드·계좌이체 결제 → 서버(/api/pay-confirm)가 DB 금액과 대조해 승인·기록. 결제 내역 화면 /admin/payments/ 추가
- DB: 표 admin_requests, quote_payments, 함수 6개(request_admin_access, decide_admin_request, list_admins, remove_admin, create_deposit_payment, cancel_payment_link). supabase/migrations/20261203000000_admin_requests_deposit_payments.sql (개발용 DB 적용·권한 시험 완료, 운영용 미적용)
- 새 환경 변수: NEXT_PUBLIC_TOSS_CLIENT_KEY, TOSS_SECRET_KEY, SUPABASE_SERVICE_ROLE_KEY (.env.example 참고, 뒤 두 개는 비밀 키)

## v0.7.0
- 견적 요청 접수: 5개 상품 견적 화면의 주문하기 버튼 아래 "대량 주문·견적 문의" 양식(계약금 30% 희망 표시), 맞춤 주문 양식도 DB 에 접수 저장 (표 quote_requests, 개발용 DB 적용 완료)
- 관리자: 견적 요청 화면(/admin/requests/), 요청 → 견적서 자동 채움(/admin/quote/?request=번호), 견적서 ↔ 요청 연결·상태 자동 갱신, 견적서에 계약금·잔금 표시(기본 30%)
- 상단 메뉴(ADMIN)·모바일 메뉴·푸터에 관리자 링크
- 파일: components/QuoteRequest.js, components/admin/RequestsAdmin.js, lib/requests.js, supabase/migrations/20261202010000_quote_requests.sql 외

## v0.6.1
- 푸터(맨 아래 회사 정보 줄)에 "관리자" 링크 추가 (/admin/ 으로 이동, 로그인해야 사용 가능)

## v0.6.0
- 관리자 페이지 추가: /admin/ (로그인), /admin/products/ (상품·가격 관리), /admin/quote/ (견적서 자동 채움·저장·불러오기)
- Supabase 연동: 표 products·admin_users·quotes, 권한·RLS(supabase/migrations, seed_products.sql), lib/supabase.js, lib/catalog.js, lib/quote.js
- 손님 화면(첫 화면·품목 화면·메뉴)이 DB 의 상품을 30초 간격으로 가져옴(실패·빈 DB 면 lib/products.js 기본 목록)
- next.config.mjs 에서 정적 내보내기 제거, package.json 에 @supabase/supabase-js 2.78.0 추가, .env.example 추가
- 견적서 줄이 사이트 견적과 같은 공급가액으로 자동 채워짐(초기비용은 별도 줄)

## v0.5.6
- (코드 변경 없음) 마스터 프롬프트에 공개 방식(Netlify 미사용, cloudflared 터널)·도메인/메일 계획·계정 준비·결제 절차·로그인 방침 정리, 다음 할 일 갱신. README·USER_GUIDE 의 공개 안내를 터널 방식으로 정정

## v0.5.5
- 운영자용 사용 설명서 docs/USER_GUIDE.md 추가, README 에 안내 연결

## v0.5.4
- 전화번호 010-7557-3017 추가(lib/site.js phone2, 푸터, 서랍 메뉴, 관리자 견적서 기본값)

## v0.5.3
- 사진 8장 반영: 품목 6장(첫 화면 타일 + 각 품목·맞춤 주문 화면 상단 배너), 첫 화면 큰 배너(hero), 디자인 의뢰 화면 상단(design)
- lib/works.js 추가, 스타일 .banner 추가

## v0.5.2
- next.config.mjs 추가(정적 내보내기), README 에 공개 방법, .gitignore 에 out

## v0.5.1
- 대표자명·사업자등록번호 반영(lib/site.js), 통신판매업 신고번호는 미입력 상태 표시

## v0.5
- 로고 적용(public/logo.png, 파비콘 app/icon.png), 푸터·서랍 메뉴에 회사 연락처, 관리자 견적서 기본 상호·연락처 반영

## v0.4
- 모바일 우측 상단 줄 세 개 메뉴(서랍) + 하단 고정 메뉴 추가 (components/SiteChrome.js)

## v0.3.2
- 임시 그림(.svg) 제거, 사진 없을 때는 어두운 기본 타일, 사진은 jpg/jpeg/png/webp 모두 인식

## v0.3.1
- 견적 화면에서 품목 간 이동 버튼 추가, 첫 화면 "품목 보기" 버튼, 임시 그림 6장(public/works/*.svg), 실제 .jpg 우선 표시

## v0.3
- 회사 사이트 스타일(검정 배경, 파랑 그라데이션 제목, 이미지 타일)로 전체 디자인 변경, 임시 이름 442 PRINT, lib/site.js 추가

## v0.2
- 모바일 잘림 방어 수정, 전체 디자인 개편(Pretendard, 카드/칩 스타일)
- 품목 견적에 보유 파일 선택 / 디자인 의뢰 선택 추가, /design 디자인 비용 안내, /custom 맞춤 주문, /admin/quote 관리자 견적서 자동 완성
## v0.1.1
- 보안 패치: Next.js 14.2.15 → ^14.2.35 (package.json)

## v0.1 (처음 만듦)
- 프로젝트 전체 생성. 5개 품목(명함·전단·스티커·책자·패키지) 견적 화면 구현. 가격은 모두 임시값.
