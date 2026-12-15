# 마스터 프롬프트 (v0.9.19)
> 이 문서를 AI에게 전체 zip과 함께 주면 바로 이어서 개발할 수 있습니다. 작업이 끝날 때마다 이 문서를 갱신하고 버전을 올립니다.

## 1. 프로젝트
인쇄 쇼핑몰 웹사이트. 소비자가 모바일에서 쉽게 접속해 품목·옵션을 고르면 가격이 바로 나오고, 파일을 올려 주문·결제까지 하는 사이트.
- 판매 품목: 명함, 전단, 스티커, 책자, 패키지
- 참고 사이트(필요한 기능만 선택 반영): cnrkorea.com(첫인상·문의 양식), nanumprinting.co.kr / nanumpackage.co.kr(자동 견적·장바구니·결제·주문조회), pageforbiz.com/print/s/book-m6(모바일 견적 화면)
- 일부러 뺀 것: 전용계좌 선입금, 기관 주문, 방문상담, 디자인 단가표, 소셜 로그인

## 2. 사용자와의 약속 (반드시 지킬 것)
- 사용자는 비전공자입니다. 항상 한국어 존댓말, 전문용어 없이 쉽게 설명합니다.
- **작업 한 번이 끝날 때마다 3가지를 만들어 드립니다**: (1) 전체 zip (최상위 폴더 print-shop/), (2) 변경분 zip (바뀐 파일만, 프로젝트 루트 기준 경로 유지, 기존 폴더에 덮어쓰기 가능), (3) 갱신한 MASTER_PROMPT.md
- 갱신할 때: 버전 올리기, 4번(현재 상태)·5번(다음 할 일)·docs/CHANGELOG.md·docs/ROADMAP.md 체크 표시 수정. 변경분 zip에는 위 문서 변경도 포함합니다.
- 확정되지 않은 것은 추측하지 말고 사용자에게 한 번에 하나씩 묻습니다.
- **GitHub**: AI 는 GitHub 플러그인으로 직접 올리거나 수정하지 않습니다. 사용자가 ZIP 을 풀어 GitHub 웹에서 직접 올리며(node_modules·.next·.env 계열은 제외), AI 는 그 방법을 안내합니다.
- **Supabase**: 개발용(442print-dev)에서 먼저 만들고 시험한 뒤, 사용자 확인을 받고 운영용(442print-prod)에 같은 SQL 을 적용합니다. 운영에 임의로 적용하지 않습니다.

## 3. 기술과 구조
Next.js 14(App Router, 자바스크립트), 일반 CSS(app/globals.css), Supabase(상품·가격·관리자·견적서 저장; @supabase/supabase-js 2.78.0 고정). 예정: 파일·주문 저장, 토스페이먼츠(결제), Vercel(공개). v0.6 부터 정적 내보내기(output export)를 제거했습니다(서버 방식).
```
app/layout.js, app/page.js, app/globals.css   공통 틀(상단 메뉴: 품목·맞춤 주문·디자인 의뢰), 첫 화면, 스타일
app/p/[slug]/page.js                            품목별 견적 화면
app/design/page.js                              디자인 의뢰 안내와 디자인 비용표(임시 금액)
app/custom/page.js                              맞춤형 인쇄 주문(견적 요청) 화면
app/admin/layout.js                             관리자 공통(검색 노출 차단)
app/admin/page.js                               관리자 홈(로그인 후 메뉴)
app/admin/products/page.js                      상품·가격 관리 화면 (components/admin/ProductsAdmin.js)
app/admin/quote/page.js                         견적서 만들기·저장 화면 (components/admin/QuoteAdmin.js)
app/admin/requests/page.js                      견적 요청 목록·상세 (components/admin/RequestsAdmin.js)
app/admin/payments/page.js                      결제 내역 (components/admin/PaymentsAdmin.js)
app/admin/admins/page.js                        관리자 관리: 등록 신청 승인·거절·해제 (components/admin/AdminsAdmin.js)
components/InstallPrompt.js                     화면 아래 "홈 화면에 추가" 안내 카드(루트 레이아웃에 1개, 서비스 워커 등록 포함). /admin 이면 관리자 규칙(하루 1회), 아니면 고객 규칙(3번째 방문부터, 닫으면 30일 쉼, 2회 닫으면 끝, /p/ /custom /pay 제외)
lib/install.js                                  기기 판별(detectEnv), 안내 시점 규칙, 방문 횟수·닫은 기록(localStorage), 안드로이드 설치 신호(beforeinstallprompt) 저장·promptInstall, 카카오톡 외부 브라우저 열기 주소
app/install/page.js                             고객용 "홈 화면에 추가하는 법" 설명(푸터·전체 메뉴 링크)
public/manifest.webmanifest, public/admin.webmanifest, public/sw.js, public/icons/   고객용·관리자용 앱 설정(start_url / 과 /admin/, scope 분리, 아이콘 색 검정·남색), 최소 서비스 워커(네비게이션만 처리·캐시 없음·오프라인 안내 문구), 아이콘(logo.png 로 생성)
app/admin/notifications/page.js                  관리자 알림 화면 (components/admin/NotificationsAdmin.js): 이메일·카카오톡 연결 상태, 카카오 연결 버튼, 테스트, 밀린 알림 재전송, 최근 50건 내역
app/api/notify/route.js                         알림 서버. type: requests(누구나·접수 직후) / admin_requests(로그인 사용자) / status·kakao_connect·test·sweep·retry(관리자만)
app/api/kakao/callback/route.js                 카카오 로그인 후 돌아오는 주소(1회용 state 확인, 토큰 저장)
lib/notify.js                                   알림 핵심(서버 전용): 이벤트 내용, 이메일(Resend)·카카오톡(나에게 보내기) 발송, 중복 방지·재시도, 놓친 알림 찾기
supabase/migrations/20261204000000_notifications.sql   표 notification_log(알림 내역·중복 방지 장부), kakao_tokens(비밀 토큰, 서버 전용), kakao_oauth_states(연결용 1회 확인 값)
lib/adminMenu.js                                관리자 메뉴 순서·설명(상단 메뉴와 관리자 홈이 같이 사용). 순서를 바꾸려면 여기만 고침. 순서(사용자 지정): 상품·가격 관리 → 결제 내역 → 견적 요청 → 견적서 만들기 → 관리자 관리 → 알림
components/NumInput.js, lib/numFormat.js    숫자 입력칸(세 자리마다 콤마 표시, 저장값은 콤마 없음). 새 금액·수량 입력칸은 <input> 대신 이것을 쓸 것
components/admin/DepositPanel.js                견적서 화면 안의 계약금 결제 링크 만들기 칸
lib/legal.js                                    약관 3종(이용약관 TERMS·환불·취소 규정 REFUND·개인정보처리방침 PRIVACY)의 문구와 공통 값(시행일 effective, 불량 접수 기한 defectDays=3, 견적 보관 기간 quoteKeep, 호스팅 업체 hosting) + 결제 화면용 환불 요약 REFUND_SUMMARY. 문구를 고칠 때는 이 파일만 고침
components/LegalDoc.js                          약관 문서 그리기(제목·표·목록), app/terms/·app/refund/·app/privacy/ 가 사용. 푸터·전체 메뉴·결제 화면·견적/맞춤 주문 동의 칸에서 링크
lib/payments.js                                 결제 상태 이름, 링크 주소·복사 도우미(관리자 화면용)
app/pay/[token]/page.js, success/, fail/        손님용 계약금 결제 화면(components/PayClient.js, 토스 결제창 호출)
app/api/pay-info/[token]/route.js               결제 화면에 보일 정보 조회(서버 전용 키 사용, 비밀 정보 제외)
app/api/pay-confirm/route.js                    토스 결제 승인(금액을 DB 값과 대조, 결과 기록)
lib/supabaseServer.js                           서버 전용 Supabase 연결(SUPABASE_SERVICE_ROLE_KEY)
supabase/migrations/20261203000000_admin_requests_deposit_payments.sql   admin_requests, quote_payments 표와 함수 6개
components/QuoteRequest.js                      상품 견적 화면 "주문하기" 버튼 아래 대량 주문·견적 요청 양식(계약금 30% 희망 선택 포함)
components/CustomForm.js                        맞춤 주문 양식(이제 DB 에 접수 저장, 실패 시 복사용 글 표시)
lib/requests.js                                 견적 요청 접수(submitRequest), 계약금 계산(depositOf, 기본 30%), 개인정보 안내 문구
supabase/migrations/20261202010000_quote_requests.sql   표 quote_requests(손님은 접수만 가능, 관리자만 읽기·수정·삭제), quotes.request_id 연결
components/admin/AdminGate.js                   관리자 로그인·관리자 확인 문지기(Supabase Auth, admin_users 목록)
lib/supabase.js                                 브라우저용 Supabase 연결(공개용 키만)
lib/catalog.js                                  손님 화면용 상품 목록 가져오기(DB → 실패·빈 DB 면 lib/products.js 기본 목록), 30초 갱신
lib/quote.js                                    견적서 줄 만들기·합계 계산(사이트 견적 공급가액과 일치)
supabase/migrations/20261202000000_admin_products_quotes.sql   표 3개(products, admin_users, quotes)·권한·RLS
supabase/seed_products.sql                      처음 시작용 상품 5종(임시 가격)
.env.example                                    .env.local 만드는 견본(공개용 주소·키만)
components/SiteChrome.js                        상단 로고·메뉴, 모바일 우측 상단 줄 세 개(전체 메뉴 서랍), 모바일 하단 메뉴(홈·품목·맞춤주문·디자인·메뉴)
components/Estimator.js                         옵션 선택, 로고 파일 선택/디자인 의뢰 선택, 가격 표시
components/CustomForm.js                        맞춤 주문 입력 양식
lib/site.js                                     사이트 이름(임시)·회사 정보(주소, 연락처)
lib/works.js                                    public/works 사진 찾기(없으면 undefined)
lib/products.js                                 가격 계산식(calcPrice)·원화 표시(won)와 "기본(예비) 상품 목록". 가격 수정은 이제 관리자 화면에서 하며, 이 목록은 DB 연결 실패·빈 DB 일 때만 쓰임
docs/ROADMAP.md, docs/CHANGELOG.md              진행표, 변경 기록
```
디자인 방향(v0.5.3): 회사 사이트 442ds.com 스타일. 검정 배경, 연한 파랑→연보라 그라데이션 제목, 얇은 테두리의 각진 버튼, 영문 Poppins + 한글 Pretendard, 이미지 중심 타일 배열. 견적서(.sheet)는 인쇄를 위해 흰 바탕 유지. 모바일 우선.

## 브랜드 (v0.5.2)
- 회사는 442 Design Studio(442ds.com): 브랜딩·아트 디렉션·디자인이 주력이고 수익은 주로 인쇄에서 남. 쇼핑몰도 "디자인이 좋은 인쇄"를 내세움.
- 사이트 이름은 **미확정**, 임시로 `442 PRINT` 사용(후보: 442프린트, 442프레스, 442잉크, 442인쇄소). 이름은 lib/site.js 와 app/layout.js 의 로고 글자에서 바꿈.
- 작업물 사진(v0.5.3 적용 완료): public/works 에 namecard·flyer·sticker·booklet·package·custom(품목 6장, 첫 화면 타일 + 각 품목/맞춤 주문 화면 상단 배너), hero(첫 화면 타일 위 큰 배너), design(디자인 의뢰 화면 상단) .jpg 가 들어 있음. 현재 사진은 사용자가 준 임시 연출 사진이며 사진 속 글자(ATELIER, SPECTRUM 등)와 우하단 작은 별 로고는 실제 작업물 사진으로 바꾸기 전까지 그대로 둠. 이전 기록: 임의 그림(.svg)은 사용자가 "너무 귀엽다"고 해서 삭제함(public/works/*.svg 가 남아 있으면 지워도 됨). 사진이 없으면 어두운 기본 타일, public/works/<namecard|flyer|sticker|booklet|package|custom>.jpg(jpeg, png, webp 가능)를 넣으면 자동으로 표시됨. 사용자는 회사 작업물 실사 사진 사용 예정. 회사 로고는 public/logo.png(연한 파랑, 투명 배경), 파비콘은 app/icon.png.

## 4. 현재 상태 (v0.9.19)
- **v0.9.19 (2026-12-15)**: ① 사용자가 v0.9.18 로 **토스 테스트 결제를 끝까지 시험해 통과**(결제 링크 → 계약금 33,000원(합계 110,000원의 30%, 잔금 77,000원) → 결제 → 관리자 결제 내역 "결제 완료"). ② **숫자 입력칸 콤마**: `components/NumInput.js`(+`lib/numFormat.js`)가 적는 동안 세 자리마다 콤마를 보여 주고, 부모 상태에는 콤마 없는 숫자 글자를 넘김(`onChange` 는 기존처럼 `e.target.value`; `decimal`·`negative`·`loose` 옵션). 적용: 견적서 배송비·수량·단가, 상품·가격 기본 단가·초기비용·수량 구간·옵션 추가금, 맞춤 주문 수량(loose: 글자 섞이면 그대로). 일부러 제외: 크기 mm, 단가율, 계약금 %, 표시 순서. ③ **푸터**: "442 Design Studio (442디자인스튜디오)" 옆 `442ds.com` 링크(`lib/site.js` studioUrl·studioHost, `app/layout.js`). DB·서버 변경 없음. 검증: 빌드 성공, Chromium 입력 시험 24개 통과(임시 시험 페이지는 삭제). 미검증: 관리자 로그인 상태 실화면, 폰.
- **v0.9.18 (2026-12-11)**: 코드 변경 없음(문서·파일 정리만). ① `docs/USER_GUIDE.md` 를 **Cloudflare Pages + GitHub `main` 자동 배포 기준**으로 수정(머리말, 11번 배포 전체를 PowerShell `git add/commit/push origin main` 순서로 교체, 로컬 주소 3000→8788, 9번 키 위치, 알림·주문 조회 설명 정정, 8-3 SQL 실행 시점). `README.md`·`.env.example`·`docs/CLOUDFLARE_PAGES_MIGRATION.md` 의 Netlify 안내도 정정. ② **파일 정리**: GitHub 에 잘못 올라가 있던 `.netlify/`(Netlify 빌드·연결 폴더, 151개 파일), `netlify.toml`, `docs/DEPLOY_NETLIFY.md` 를 삭제하고 `.gitignore` 에 `.netlify` 를 추가. **삭제는 ZIP 으로 전달할 수 없어** 사용자가 PowerShell `git rm -r .netlify netlify.toml docs/DEPLOY_NETLIFY.md` 로 적용한다(변경분 ZIP 은 덮어쓸 파일만 담음). 옛 Netlify 사이트(롤백용)는 그대로 두며 종료는 안정화 후 별도 승인. ③ 토스 테스트 키(`NEXT_PUBLIC_TOSS_CLIENT_KEY`, `TOSS_SECRET_KEY`)는 사용자가 Cloudflare Production 에 넣고 재배포 중(결제 시험은 아직 안 함, 개별 연동 키 사용, 결제위젯 키 금지).
- **v0.9.17 (2026-12-11)**: ① **Cloudflare 운영 전환 완료**: `print.442ds.com` 이 Cloudflare Pages(프로젝트 `442print`, GitHub `442designstudio/442print` 연결)에서 Active·SSL 활성. 카페24 DNS 의 `print` CNAME 을 `442print.pages.dev` 로 바꿈(네임서버·메일 등은 그대로). 브랜치는 `cloudflare-pages` 를 **`main` 으로 합쳐(PR #1, 충돌 없음) `main` 하나로 관리**하고, Pages 의 Production branch 도 `main`. **GitHub `main` 에 올리면 자동 배포**(사용자가 GitHub 웹에서 올림, AI 는 GitHub 에 직접 올리지 않음). ② **운영 시험 통과(사용자 확인)**: 접수·파일 올리기·관리자 파일 내려받기·주문 조회·관리자 로그인·견적 요청 목록 정상(운영 DB 에 주문번호·파일 저장 확인). ③ **작업지시서 PDF 오른쪽 잘림 대응**(`app/globals.css` 인쇄 규칙만 수정, 화면 모양 불변): 인쇄 때 `html/body` 폭 고정, `.wo` 폭 제한 해제 + 오른쪽 1.5mm 여유, 표·상자 글자 줄바꿈 허용. **원인은 AI 쪽 Chrome(헤드리스)에서 재현되지 않아 단정하지 못함**(A4·Letter·창 폭 500/789/1280 모두 잘림 없음). 안전장치로 넣은 것이므로 **[사용자] 운영에서 100% 배율로 PDF 저장해 확인 필요**, 그래도 잘리면 인쇄 창의 용지 크기·여백·배율 설정과 잘린 PDF 캡처를 받아 원인을 다시 찾는다. ④ 남은 정리: 같은 저장소에 연결된 **옛 Workers 프로젝트(Workers Builds: 442print)가 빌드 실패 표시**(사이트에는 영향 없음, 삭제는 `print.442ds.com` 이 Pages 쪽에만 붙어 있는지 확인 뒤 사용자 승인으로).
- **v0.9.16 (2026-12-10)**: ① **운영 DB(442print-prod, ref gwbztckvlpmflwjcgblo)에 `20261210000000_order_files.sql` 적용 완료**(사용자 승인, 개발 DB 와 같은 4개 이전 마이그레이션 상태 확인 후 적용, 주문번호 칸·request_files·비공개 order-files 버킷·권한 확인, 기존 운영 코드 접수에는 영향 없음). 개발 DB(442print-dev, ref gpiffcqxhgklamprnpwb)는 v0.9.15 에서 적용. ② **작업지시서**(`components/admin/WorkOrder.js`, `/admin/workorder/?id=`, A4 인쇄·PDF 저장, 요청 화면의 [작업지시서] 버튼). ③ **봇 차단 = Cloudflare Turnstile(무료)** + **접수가 서버 경유**: `functions/api/order-submit.js`(값 점검·Turnstile 확인·서버가 주문번호 생성·service role 로 저장, 클라이언트가 보낸 status/admin_memo/id/order_no 무시), `lib/requests.js` 가 이 서버를 호출, `components/TurnstileBox.js`(사이트 키가 있을 때만 표시, 토큰 1회용이라 접수마다 재발급). `TURNSTILE_SECRET_KEY` 없으면 봇 차단 꺼짐(저장은 됨), 있으면 토큰 필수·확인 서비스 장애 시 503. 환경 변수: `NEXT_PUBLIC_TURNSTILE_SITE_KEY`(빌드), `TURNSTILE_SECRET_KEY`(Secret) — **두 키를 함께 넣을 것**(비밀 키만 넣으면 모든 접수 거절). ④ `supabase/after_cutover/20261211000000_lock_public_request_insert.sql`: 손님의 DB 직접 insert 권한 제거 — **Cloudflare 전환이 끝난 뒤에만, 개발 DB → 운영 DB 순으로 실행**(옛 Netlify 접수가 멈춤, 롤백 SQL 포함). 이 SQL 을 실행하기 전에는 봇이 서버를 거치지 않고 DB 로 직접 저장하는 길이 남아 있어 봇 차단이 불완전하다. **검증**: 자동 시험 132개(`npm run test:functions`), Chromium 에서 가짜 Turnstile(정상/틀린 토큰/스크립트 차단), 작업지시서 화면·PDF 출력. **미검증**: 진짜 Turnstile 위젯·키, 진짜 Supabase 에서 접수 저장, 로그인한 관리자 화면의 작업지시서, 폰 실화면. 이후 단계는 5번 참고.
- **v0.9.15 (2026-12-10)**: **파일 올리기 + 주문번호 + 주문 조회** 완성(사용자 결정: 파일당 50MB, 접수 후 90일 보관, 주문번호+연락처 조회). 손님이 견적 요청(상품·맞춤)에 파일(주문당 10개·200MB, 형식 허용 목록은 `lib/orderFilesShared.js`)을 함께 올리고 주문번호(10자리, I·O 제외)를 받음. 주문번호는 **손님 화면이 만들어 접수 때 같이 저장**(`lib/requests.js` `submitWithFiles`). 새 화면 `/order/`(`OrderLookup`). 서버 `functions/api/order.js`(lookup·sign·complete: 주문번호+연락처 일치 필수·틀리면 같은 메시지·90일 지난 주문 업로드 410·형식·크기·개수·합계 점검·1회용 업로드 주소 발급·complete 에서 저장 공간 실존·크기 확인) 와 `functions/api/order-admin.js`(url·delete·purge·cleanup, 로그인 관리자만). 저장 공간 접근 권한을 손님·브라우저에 주지 않고(storage.objects 정책 없음) 모든 접근을 서버 함수가 서비스 키로 수행, 파일 본문은 브라우저→저장 공간 직접 전송. 경로 `요청번호/랜덤ID.확장자`. 관리자 `RequestsAdmin`: 주문번호·파일 목록·내려받기·삭제·요청 삭제 시 `purge`·화면 열 때 `cleanup`(**자동 삭제는 관리자가 이 화면을 열 때만 동작, 정기 실행 아님**). DB `supabase/migrations/20261210000000_order_files.sql`: **개발 DB(442print-dev, ref gpiffcqxhgklamprnpwb) 적용·권한 SQL 시험 완료, 운영 DB(442print-prod)도 2026-12-10 사용자 승인으로 적용 완료**. **검증**: 자동 시험 110개(`npm run test:functions`), 개발 DB SQL 권한 시험, Chromium 에서 가짜 서버로 접수+업로드·조회·추가 업로드. **미검증**: 진짜 Supabase 저장 공간 API(1회용 업로드 주소·목록·삭제)·관리자 내려받기/삭제 실클릭·폰 실화면 → 사용자 PC 에서 `npm run dev`(개발 DB 키)로 확인 필요. **알려진 한계**: 봇이 접수를 반복해 저장 공간(무료 1GB)을 채울 수 있음(Turnstile 등 도입 필요, 실제 주문 전 Pro 권장), 90일 정리는 관리자 화면 의존, 파일 이름 검색·압축 다운로드 없음, 손님이 파일 삭제·교체 불가(문의로 처리).
- **v0.9.14 (2026-12-10)**: **관리자 화면에서 품목별 크기 기본값(mm) 수정** 완성(보류 해제). `components/admin/ProductsAdmin.js`: 옵션 묶음의 "이 묶음을 '크기'로 사용" 체크 → 선택지별 mm 입력(`lib/sizeSpec.js` 의 `adminFields`, 범위 점검, 상품당 크기 묶음 하나), 저장은 `products.groups[].choices[].dims`(숫자만, `lib/catalog.js` `normalizeProduct` 가 보존) — **DB 변경 없음**. 손님 화면: `resolveSize(spec, sel, over, product)` 가 DB `dims` 를 우선, 없으면 코드 기본값(`PKG`·`ISO`·스티커 숫자·명함 90×50) 사용, `sizeGroupOf(product)` 로 크기 묶음 key 가 달라도 동작(크기 옵션 변경 시 직접 입력값 초기화). 상품 목록 **[기본 상품 N개 불러오기]**(DB 에 없는 기본 상품을 눌렀을 때만 INSERT, 같은 값 + 크기 mm). 크기 칸 구조는 v0.9.14 이전부터: 5개 품목 접고 펴는 크기 칸·그림(명함·전단·스티커·책자 표지 펼침·패키지 완성 상자+전개도)·맞춤 크기 표시, 문자 연결(전화·문자 버튼, 폰 하단 바, 사양이 채워진 문자 본문 — `lib/contact.js`, `ContactPanel`, `ContactBar`). **검증**: 관리자 화면을 Chromium 에서 가짜 Supabase 클라이언트로 시험(기본 상품 불러오기·크기 묶음 켜기/기본값 채움/범위 오류/저장 payload), 손님 화면에서 DB mm 반영·옵션 전환·맞춤 크기·초기화, 자동 시험 75개 재통과. **미검증**: 진짜 Supabase 저장(관리자 권한·RLS), 폰 실화면, 문자 본문 채우기(아이폰·안드로이드). **미확정(사장님 확인, 임의로 확정 금지)**: 모든 기본 mm·입력 범위(명함 90×50, 전단·책자 A5 148×210/B5 182×257/A4 210×297, 패키지 소 80×50×100·중 120×80×150·대 200×120×250 — 임시값), 책자 책등 두께(쪽수÷2×0.1mm 대략값, 관리자 화면에서는 수정 불가), 맞춤 크기 가격 처리(지금은 견적서에서 조정 안내), 패키지 박스 모양별 그림(지금은 꽂아 닫는 단상자 하나), 하단 바에 쓸 번호(지금 `phone`).
- **v0.9.13 (2026-12-09)**: **Cloudflare Pages 이전 코드 변환 + 로컬 검증 완료**(세부는 아래 9번). 정적 내보내기 + `functions/api/` 4개. **실제 Cloudflare 배포·운영 전환은 아직 하지 않음(사용자 승인 필요).** 3번의 "Next.js 14·서버 방식" 설명과 4~6번의 Netlify·Vercel·cloudflared 기록은 과거 기록이며 9번이 우선한다.
- **v0.9.11 (2026-12-07)**: **통신판매업 신고번호 입력 완료** — `제 2022-서울동대문-1034 호` 를 lib/site.js mailOrderNo 에 넣음(푸터·이용약관 회사 정보에 "통신판매업 신고번호 …"로 표시, app/layout.js·lib/legal.js 는 수정 없음). 사용자가 사장님께 확인받아 전달함. **남은 확인**: 신고할 때 적은 인터넷 주소(스마트스토어 등)와 print.442ds.com 이 다르므로 변경신고가 필요한지 신고 기관(정부24·관할 구청)에 확인(단정하지 말 것). 배포하려면 USER_GUIDE.md 11번 순서로 prod 폴더에 덮어쓰고 배포 명령 실행.
- **v0.9.10 (2026-12-07)**: 코드·DB 변경 없음. docs/USER_GUIDE.md 11번에 배포 매뉴얼 추가(폴더 저장만으로는 배포되지 않음, Git 연결 없음 → `npx.cmd netlify-cli deploy --build --prod` 를 prod 폴더 `C:\Users\qkffkf\Desktop\442print\prod_442print` 에서 직접 실행, `.netlify` 폴더 보존, `.env.local` 은 prod 폴더에 두지 않음, 폴더를 옮기면 `netlify-cli link --name print442`). 사용자는 전체 ZIP 을 받으면 print-shop 폴더 안 내용을 prod 폴더에 덮어쓴 뒤 배포하는 방식. **기존 홈페이지(442ds.com) 호스팅은 2026-12-07 에 결제되어 만료되지 않음**(2026-12-25 만료 알림 불필요). **통신판매업 신고번호는 사용자가 사장님께 물어볼 예정**(받으면 AI 가 lib/site.js 의 mailOrderNo 입력).
- **운영 관리자 등록 완료(2026-12-07)**: 운영 Supabase(442print-prod)에서 print.442ds@gmail.com 이 가입·관리자 신청 → AI 가 SQL 로 admin_users 등록·admin_requests 승인(가입자 1명뿐임을 확인 후). Supabase URL Configuration(Site URL https://print.442ds.com, Redirect https://print.442ds.com/**) 저장 확인. v0.9.9 재배포 완료 로그 확인(noindex 헤더는 curl -I 로 아직 미확인). 남은 것: 관리자 로그인 확인, 견적 요청 시험(시험 데이터 삭제는 AI), 6번-H 나머지(가격표·사진·신고번호·토스·Resend·카카오), 기존 홈페이지 호스팅은 2026-12-07 결제 완료(만료 없음).
- **v0.9.9 / 운영 연결 완료**: https://print.442ds.com 이 열림(카페24 DNS 별칭 print→print442.netlify.app, Netlify HTTPS 정상, 외부 접속 확인, 200). Netlify 프로젝트 print442, 운영 폴더 prod_442print(.env.local 없음, 개발 폴더 dev_442print 와 분리). curl 로 X-Robots-Tag 가 안 보여 noindex 를 Next 쪽으로 이동 → **다시 배포 후 curl -I 로 x-robots-tag 확인 필요**. 정식 공개 때 환경 변수 ALLOW_INDEXING=true. 기존 홈페이지(442ds.com 워드프레스 호스팅)는 **2026-12-25 만료 예정이었으나 2026-12-07 에 결제되어 유지됨**. 남은 것: Supabase 운영 URL Configuration(Site URL·Redirect URL 에 https://print.442ds.com), 관리자 첫 등록(사용자가 가입 이메일을 알려 주면 AI 가 admin_users 에 insert), 견적 요청 시험, 6번-H 나머지.
- **v0.9.8 배포 결정**: 호스팅 = **Netlify 무료**(공식: 무료 요금제 상업 이용 제한 없음, 월 300 크레딧 하드 한도·초과 시 그 달 정지·초과 요금 없음, 필요하면 Personal 월 9달러). 사용자가 Google 로그인으로 Netlify 계정 생성함. DNS 는 **카페24 네임서버**(nslookup 으로 확인, Cloudflare 아님) → 카페24 DNS 에 `print` CNAME 한 줄만 추가, 네임서버·다른 레코드 변경 금지(기존 홈페이지·메일 영향). 사용자가 사장님에게 카페24 계정을 받아 직접 DNS 작업. Git 없이 Netlify CLI(`npx.cmd netlify-cli deploy --build --prod`)로 배포. 순서·환경 변수는 docs/DEPLOY_NETLIFY.md. 운영 Supabase 공개용 값(URL·publishable key)은 그 문서에 있음. 첫 배포는 환경 변수 3개만(결제·알림 비밀 키는 나중). 공개 전까지 noindex 유지(v0.9.9부터 next.config.mjs·layout.js, 해제는 ALLOW_INDEXING=true). **제작 환경에서 실제 배포·빌드는 시험하지 못함 → 사용자 PC 실행 결과 필요.**
- **운영 DB(442print-prod, ref gwbztckvlpmflwjcgblo) 마이그레이션 4개 적용 완료**(admin_products_quotes, quote_requests, admin_requests_deposit_payments, notifications). 개발 DB 와 비교해 표 9개·RLS 켜짐·정책 14개·함수 7개가 같음을 확인. **products 는 0행(시드 미적용, 실제 가격표 전까지 넣지 않음), admin_users 는 비어 있음(운영 사이트가 열린 뒤 사장님 계정으로 관리자 등록·승인 필요).** 코드 변경 없음.
- **v0.9.7**: 디자인 비용은 합계에 넣지 않는 것이 원래 설계(calcPrice 에 디자인 항목 없음, /design/ 은 "~부터" 안내 가격표). 사용자 결정 = **A안**: 합계는 그대로 두고 "디자인 비용 별도"를 표시(components/Estimator.js). 나중에 합계에 디자인 비용을 넣으려면(B안) 상품별 디자인 금액 확정 + DB 항목·관리자 입력 추가(migration) 필요, 사용자와 먼저 확정.
- **v0.9.6**: 사용자 요구 = 화면에 "임시"라는 말이 보이면 안 됨. 관리자 상품 화면·견적 화면 안내문·디자인 페이지의 "임시" 문구를 정리(견적 화면은 "파일은 이 화면에서 저장되지 않으며 담당자가 전달 방법 안내"로 사실에 맞게 바꿈, 디자인 페이지의 미확정 할인 이벤트 문장 삭제). **남은 개발 중 문구: 견적 화면 비활성 버튼 "주문하기 (결제는 다음 단계에서 연결)"**(사용자 확정 대기). 가격 자체는 여전히 실제 가격표 전까지 임시값이므로 공개 전에 반드시 교체.
- **v0.9.5**: /admin/ 이 "확인 중입니다…"에서 멈춤(사용자 PC, 개발 DB 는 ACTIVE_HEALTHY 로 정상 확인). 제작 환경에서 재현 못 함 → AdminGate 에 멈춤 대비(실패 시 로그인 화면, 10초 후 안내·복구 버튼) 추가. 여전히 멈추면 사용자에게 브라우저 F12 콘솔의 빨간 오류와 Network 탭의 실패 요청을 받아서 원인 확정.
- **v0.9.4**: 사용자 결정 = print.442ds.com 도메인이 열리면 **바로 배포**(PC 임시 주소·별도 호스팅 비교는 하지 않음, 호스팅 선택은 그 시점에 6번-H 로 확정). 통신판매업 신고번호는 **일단 비워 둠**(푸터·약관에 표시 안 함). 사용자가 "배포 전에 뭐가 필요해?"라고 물으면 **6번-H 점검표**를 그대로 안내할 것.
- **v0.9.3 (임시 공유 명령)**: `npm run share`(scripts/share.mjs) = next dev 실행 → 준비되면 `npx --yes cloudflared tunnel --url http://localhost:포트` 로 임시 https 주소를 만들어 화면에 출력(6번-A 방식의 자동화). 제작 환경은 네트워크가 막혀 **문법 검사만 했고 실제 주소 생성은 시험 못 함 → 사용자 PC 시험 필요**. /admin/ 은 로그인이 필요하지만 주소를 아는 사람은 화면에 접근 가능.
- **v0.9.2 (약관 3종 연결, DB 변경 없음)**: 사용자 결정 = 계약금 환불 **제작 시작 전 전액 환불, 시작 후 환불 불가**, 인쇄물 불량·오배송 접수 **수령 후 3일**, 개인정보 보호책임자 = 대표자(성정아)·hi@442ds.com(다른 사람으로 바꾸려면 lib/legal.js PRIVACY 9번). 사용자 사업 현황 = **통신판매업 신고는 이미 되어 있고 스마트스토어도 운영 중**(신고번호는 아직 못 받음 → lib/site.js mailOrderNo 비어 있음, 푸터에 "(입력 예정)" 표시).
  1. 새 페이지 /terms/(이용약관 13조), /refund/(환불·취소 규정), /privacy/(개인정보처리방침 11항목, 수집·위탁·국외 이전(Resend 미국, Supabase 미국 본사·서울 서버)·보관(법정 5/5/3년)·보호책임자·구제기관). 푸터 링크 줄(통신판매업 번호 줄과 분리), 전체 메뉴 서랍 INFO 에 링크.
  2. 견적 요청·맞춤 주문 동의 칸: 수집 항목·목적·보유·해외 발송 안내(lib/requests.js PRIVACY_TEXT)로 확대하고 [전문 보기](/privacy/) 링크 추가. 동의 체크 필수는 기존과 동일.
  3. 계약금 결제 화면: 환불 규정 요약 3줄 + 주문제작 안내 + 규정 링크 3개 + **동의 체크(체크해야 [카드로 결제]·[계좌이체로 결제] 켜짐)**. 체크는 AI 제안(임의 추가): 주문제작 상품은 소비자에게 사전 동의를 받아야 청약철회를 제한할 수 있다는 취지의 법 규정이 있어 동의 확인을 넣음(바꾸려면 components/PayClient.js 의 agree). **동의 기록은 DB 에 저장하지 않음**(필요하면 migration 추가 → 사용자와 확정).
  4. 확정이 필요한 초안 값(사용자 결정 대기): ① 견적 상담만 하고 거래가 없을 때 개인정보 보관 1년(LEGAL.quoteKeep) ② 디자인 의뢰의 디자인 작업도 "제작 시작"에 포함(시작 후 환불 불가) ③ 잔금·그 밖에 결제한 금액도 같은 기준 ④ 불량 처리 방식 = 재제작 또는 환불(회사 귀책 시, 비용은 회사 부담) ⑤ 시행일 2026년 12월 3일(공개일로 변경) ⑥ 호스팅 업체가 정해지면 LEGAL.hosting 입력(개인정보처리방침 위탁·국외 이전 표에 자동 추가). 불량 접수 3일은 법정 권리(계약 내용과 다르게 이행된 경우 공급받은 날부터 3개월·안 날부터 30일)를 줄일 수 없어 규정에 "법령상 권리는 제한하지 않는다"를 명시함.
  5. **법률 검토를 거친 문서가 아닌 초안**. 공개·가맹점 심사 제출 전에 전문가(변호사·토스 심사 담당) 확인 권장. 토스가 요구하는 약관 항목이 따로 있으면 그에 맞춰 보완.
  6. 검증: esbuild 문법 검사(변경 파일 11개 통과), 약관 데이터 구조·표 열 수 검사 통과. **제작 환경에서 npm install·빌드·화면 실행 불가 → 사용자 PC 에서 /terms/ /refund/ /privacy/ 표시, 결제 화면 체크 동작, 모바일 표 가로 스크롤 확인 필요.**
- **v0.9.1 (홈 화면에 추가 안내)**: 사용자 결정 = 화면 아래 작은 안내 카드(사용자가 보여 준 SETICOS 사이트의 카드 형태 참고), 관리자 화면은 하루 한 번, 고객 화면은 소극적으로(3번째 방문부터는 AI 제안값 — 바꿔도 됨). 기기별 안내(안드로이드 [설치] 버튼 / 아이폰 공유 안내 / 앱 안 브라우저는 기본 브라우저로 열기 / 컴퓨터는 안 띄움).
  1. 앱 설정 파일을 고객용·관리자용으로 분리: Next metadata 의 manifest 를 app/layout.js(고객, scope /)와 app/admin/layout.js(관리자, scope /admin/, 남색 아이콘)에서 각각 지정. 정적 파일은 public/ 에 둠(trailingSlash 설정과 라우팅 문제를 피하려고).
  2. 안드로이드 설치 버튼은 beforeinstallprompt 신호가 와야 보이며, 그 신호는 *처음 열린 페이지*의 설정 파일 기준이라 관리자↔고객 화면을 화면 이동만으로 넘어가면 어긋날 수 있음 → lib/install.js 의 initialPath 로 맞는 경우에만 버튼 표시, 관리자 링크(상단 ADMIN, 전체 메뉴)는 일반 <a> 링크로 바꿔 전체 새로고침이 되게 함. 크롬 설치 신호 조건에 fetch 처리가 있는 서비스 워커가 필요해 public/sw.js(네비게이션만 처리, 캐시 없음)를 추가함(공식 안내 기준, 바뀔 수 있음).
  3. 카카오톡 등 앱 안 브라우저: 홈 화면 추가 불가 → "기본 브라우저로 열기" 안내. 카카오톡은 kakaotalk://web/openExternal?url= 버튼을 넣었으나 **실제 동작은 폰에서 확인 안 됨**(안 되면 버튼을 빼고 글 안내만 남길 것).
  4. 제작 환경에서 폰·빌드 시험 불가: 기기 판별(아이폰 사파리·크롬·카카오톡·인스타, 안드로이드 크롬·카카오톡 웹뷰, PC, 아이패드)과 표시 시점 규칙은 모의 시험 통과, 모든 JS 파일 esbuild 문법 검사 통과. **실제 설치·표시는 사용자 폰 시험 필요(5번 1-2).**
  5. 웹 알림(폰 푸시)은 아직 없음. 고정 https 주소(print.442ds.com 등)가 정해진 뒤 검토(알림 허용은 주소마다 따로 저장, 아이폰은 홈 화면 앱에서만 동작). web-push 패키지·VAPID 키·구독 저장 표가 필요.
- **v0.9.0 (관리자 알림)** (아래 유지)
- **v0.9.0 (관리자 알림)**: 사용자 결정 = 알림은 **모든 일**(새 견적 요청, 계약금 결제 완료, 결제 실패·확인 필요, 새 관리자 등록 신청)에 보내고, 카카오톡은 **무료 위주**.
  1. 채널: ① 이메일(Resend 무료, 하루 100통·월 3,000통) ② 카카오톡 "나에게 보내기"(talk/memo/default/send, 무료, **연결한 한 사람의 나와의 채팅으로만** 감). 알림톡·친구에게 보내기는 유료/심사가 필요해 뺐음. 둘 다 환경 변수가 없으면 해당 채널은 꺼짐(사이트 동작에는 영향 없음, 기록만 status=off).
  2. 방식: 손님 접수(lib/requests.js submitRequest)·관리자 신청(AdminGate)이 성공하면 브라우저가 /api/notify/ 를 부름 → 서버가 "최근 7일 안에 아직 알림 기록이 없는 건"을 찾아 보냄(호출자가 id 를 넘기지 않으므로 남용해도 실제 새 건이 있을 때만 1회 발송). 결제 완료·실패는 /api/pay-confirm 서버가 직접 호출(dispatchQuiet, 최대 4초만 기다림). 중복 방지는 notification_log.event_key(unique): request:ID, pay_paid:ID, pay_failed:ID:결제키끝10자리, admin_req:사용자ID.
  3. 실패·놓친 알림: 기록에 남고 관리자 알림 화면의 [밀린 알림 확인·다시 보내기]가 최근 3일·최대 5번 재시도(이미 성공한 채널은 다시 안 보냄). 자동 반복 실행(크론)은 아직 없음(Vercel 무료 크론은 하루 1회 수준이라 필요하면 사용자와 확정).
  4. 카카오 연결: 관리자 알림 화면 [카카오톡 연결] → 카카오 로그인(scope=talk_message) → /api/kakao/callback/ 이 토큰을 kakao_tokens 에 저장(서버 전용 표). 액세스 토큰은 만료 5분 전 자동 갱신하며 리프레시 토큰이 새로 오면 교체. **리다이렉트 URI 는 카카오 개발자 사이트에 화면에 표시된 주소와 끝의 `/` 까지 똑같이 등록**해야 함(next.config trailingSlash). 카카오톡 문구에는 이름·상품·수량만, 연락처·요청 내용은 이메일에만 넣음(개인정보).
  5. 개발용 DB(442print-dev)에 20261204000000_notifications.sql 적용 완료, 권한 확인(손님·비로그인은 세 표 모두 접근 불가, 로그인 관리자는 notification_log 읽기만, 서버 전용 키만 쓰기). **운영용(442print-prod)에는 아직 미적용**(마이그레이션이 이제 4개: 20261202000000, 20261202010000, 20261203000000, 20261204000000).
  6. 제작 환경에서 npm install·빌드가 불가해 **화면·서버 코드는 문법 검사와 가짜 DB·가짜 외부 서버 모의 시험(중복 방지, 채널 꺼짐, 이메일 후 재시도, 카카오 만료 토큰 갱신 후 발송, 성공 채널 중복 발송 없음)만 했고 실제 Resend·카카오 발송은 시험하지 못함** → 사용자 PC 시험 필요(5번).
  7. 아직 없는 것: 손님에게 가는 안내(결제 완료 메일·문자), 알림 켜기/끄기 세부 설정(현재는 환경 변수로만), 알림 자동 재시도 크론, 카카오 여러 명 수신.
- (v0.8.0 내용 아래 유지)
- **v0.6.0 (2단계 일부: 관리자 페이지)**: Supabase 개발용 DB 에 표 3개(상품 products / 관리자 목록 admin_users / 견적서 quotes)를 만들고 권한·RLS 적용 완료(개발용에만. 운영용은 시험 후). 개발용에서 비로그인·비관리자의 수정 시도가 막히는 것을 SQL 로 확인함. 손님 화면은 DB 상품을 30초 간격으로 가져옴. 관리자: 로그인(이메일·비밀번호) → 상품·가격 관리(추가·수정·공개/숨김·삭제, 옵션 묶음·수량·추가금, 저장 전 가격 미리보기) → 견적서(상품·옵션·수량 선택 시 현재 가격으로 줄 자동 채움, 저장·불러오기·삭제, 인쇄/PDF). **제작 환경에서 npm install·빌드가 불가능해 화면 동작은 아직 실제로 실행해 보지 못함 → 사용자 PC 에서 시험 필요(5번 참고).**
- 견적서 VAT: 견적서는 공급가액의 10% 를 1원 단위로 반올림, 사이트 견적 화면은 10원 단위로 반올림해 일부 조합에서 부가세가 최대 5원 차이남(공급가액은 항상 일치). 결제 연결 전에 어느 쪽으로 통일할지 사용자와 확정할 것(임의 변경 금지).
- 관리자 편집 화면을 2단계에 포함하기로 사용자가 결정함(v0.6.0).
- **v0.7.0 (견적 요청 ↔ 견적서 연결)**: 개발용 DB 에 quote_requests 표를 추가하고 권한·RLS 를 SQL 로 시험(손님: 접수만 가능·읽기 불가·동의 없으면 접수 불가·상태 조작 불가 / 관리자: 읽기·수정·견적서 연결 가능). 손님 화면: 5개 상품 견적 화면의 "주문하기" 버튼 아래에 **대량 주문·견적 문의** 양식(이름·업체·연락처·이메일·요청사항, 계약금 30% 선결제 방식 희망 체크와 예상 계약금·잔금 표시, 개인정보 동의, 숨은 칸 스팸 방지). 맞춤 주문 양식도 같은 접수 저장으로 변경. 관리자: 상단/메뉴/푸터에 ADMIN 링크, "견적 요청" 화면(상태별 목록, 요청 상세, 상태·내부 메모, 연결된 견적서 목록) → [견적서 만들기](/admin/quote/?request=번호)로 요청 내용을 채워 가격 조정·저장하면 요청이 "견적 발송" 상태로 바뀜. 견적서에 계약금 비율(기본 30%, 0이면 숨김)과 계약금·잔금 표시 추가.
- **v0.8.0 (계약금 결제 연결·관리자 등록·메뉴 순서)**:
  1. 관리자 메뉴 순서를 일하는 흐름대로 통일: 상품·가격 관리 → 견적 요청 → 견적서 만들기 → 결제 내역 → 관리자 관리(lib/adminMenu.js).
  2. 관리자 로그인 화면에 [관리자 등록] 추가. 가입(이름·이메일·비밀번호 8자 이상, Supabase signUp) 후 로그인하면 RPC request_admin_access 로 자동 신청 → "승인 대기" 화면. 기존 관리자가 /admin/admins/ 에서 승인(decide_admin_request)·거절·해제(remove_admin). 메뉴에 대기 건수 표시. 본인은 해제 불가(관리자 0명 방지). **Supabase "새 가입 허용"이 켜져 있어야 동작**(6-C 의 "끄기 권장"과 달라짐: 계정은 누구나 만들 수 있지만 승인 전엔 RLS 로 아무것도 못 봄). 가입 확인 메일은 Supabase 기본 발송 한도가 낮으므로 신청이 잦으면 별도 메일 발송 설정 필요.
  3. 계약금 결제(토스페이먼츠 결제창 v2, 카드·계좌이체, **테스트 키 단계**): 견적서 저장 → [계약금 결제 링크 만들기](RPC create_deposit_payment, 금액은 DB 가 부가세 포함 합계×비율 을 10원 단위 반올림으로 계산, 이전 미결제 링크 자동 취소, 결제 완료된 견적서는 차단) → 링크(/pay/토큰/)를 관리자가 손님에게 직접 전달 → 손님 결제 → 서버 /api/pay-confirm 이 DB 금액과 대조해 토스 승인 API 호출·결과 기록. 표 quote_payments 는 손님·관리자 모두 직접 쓰기 불가(관리자는 읽기만, 쓰기는 RPC·서버).
  4. 개발용 DB(442print-dev)에 SQL 적용 완료, SQL 로 권한 시험 완료(손님·비관리자 차단, 승인·해제, 반올림 33,020원 등). **운영용(442print-prod)에는 아직 미적용**(사용자 확인 후, 같은 마이그레이션 3개 순서대로). 화면(웹)·서버 코드는 제작 환경에서 npm install·빌드가 불가해 문법 검사만 했고 **실제로 실행해 보지 못함** → 사용자 PC 시험 필요(5번).
  5. 결제는 아직 미완: 결제 후 손님에게 가는 자동 안내(메일·문자) 없음(관리자 알림은 v0.9.0 에 추가), 환불·취소 화면 없음(토스 상점관리자에서 처리), 잔금 결제 없음, 이용약관·환불 규정 안내 문구 없음, 토스 가맹점 심사 전(테스트 키만 사용), 결제 완료 시 견적 요청 상태는 바뀌지 않음(상태 추가 여부는 사용자와 확정). 파일 첨부는 파일 이름만 접수(업로드 미구현, Supabase Storage 로 다음 단계에서).
  6. 견적서 VAT 반올림 불일치(위 항목)는 계약금 결제 금액에는 영향 없음(결제는 관리자가 저장한 견적서 합계 기준). 사이트 견적 화면과 견적서 숫자를 통일하는 결정은 여전히 대기.
- (해결됨 v0.9.0) 새 요청·결제 알림은 이제 있음. 환경 변수를 넣어야 켜짐.
- 스팸·개인정보: 접수는 로그인 없이 가능하므로 공개 전에 스팸 방지(Cloudflare Turnstile 등)와 개인정보처리방침 페이지(5단계)가 필요. 지금 안내 문구는 임시.
- v0.6.1: 푸터에 "관리자" 링크 추가. 개발용 관리자 계정(hi@442ds.com, 개발용 임시 비밀번호는 채팅으로만 전달)을 개발용 Supabase 에 만들고 admin_users 에 등록 완료. 사용자 PC 첫 실행 시 `npm install` 을 하지 않으면 /admin/ 에서 "Can't resolve '@supabase/supabase-js'" 오류가 남(손님 화면은 정상) → 폴더에서 npm install(PowerShell 에서 스크립트 오류 시 npm.cmd install) 후 서버 재시작.
- 완료: 모바일 화면 잘림 방어(글자 줄바꿈, 가로 넘침 방지)와 디자인 개편, 품목 견적, 파일 선택 화면(PDF/AI/EPS/PSD/PNG/JPG, 50MB 검사), 디자인 의뢰 선택, 디자인 비용 안내 페이지, 맞춤 주문 양식, 관리자 견적서 자동 완성·인쇄(PDF 저장).
- **아직 연결 안 된 것**: 파일은 화면에서 선택만 되고 서버에 저장되지 않음. 맞춤 주문은 저장 대신 내용 복사 방식(견적서로 자동 가져오기도 아직 없음). 주문·장바구니·결제 미연결. 디자인 비용표(app/design/page.js)는 아직 코드 수정 방식. 가격·디자인 비용·상호 정보는 모두 임시. (관리자 로그인 v0.6.0, 견적 요청 접수·견적서 연결 v0.7.0 추가됨)
- 사용자는 v0.1.1까지 설치 성공. 모바일에서 잘린다는 보고가 있어 v0.2에서 방어 수정함 → 다음 작업자는 사용자에게 어느 화면에서 어떻게 잘리는지 캡처를 요청해 확인할 것.
- v0.3.1: 품목 견적 화면 위쪽에 품목 이동 버튼 추가(전에는 다른 품목으로 이동 불가), 첫 화면 버튼을 "품목 보기"(타일로 이동)로 변경, 견적 상태가 품목마다 따로 유지되도록 key 지정.
- v0.4: 모바일(폭 640px 미만)에서 상단 메뉴 글자는 숨기고 줄 세 개 버튼+하단 고정 메뉴 사용. 데스크톱은 기존 상단 메뉴. 하단 메뉴 높이만큼 body 아래 여백 확보, 아이폰 하단 안전 영역 처리, 인쇄 시 숨김. 회사 연락처·주소는 lib/site.js 한 곳에서 관리(푸터·서랍 메뉴·관리자 견적서 기본값에 사용). 전화번호는 사용자가 준 자료에 010-7557-3017 과 010-7577-3017 이 엇갈려 적혀 있어 확인 전까지 둘 다 쓰지 않고 010-4094-1258 만 사용 중.
- v0.5.6: 코드 변경 없음, 운영 결정·준비 현황을 6번에 정리하고 5번(다음 할 일)을 갱신. Netlify 는 쓰지 않기로 함(아래 6번-A).
- v0.5.5: 운영자용 사용 설명서 docs/USER_GUIDE.md 추가(로고·회사 정보·상품·가격·사진 수정 방법, 배포 순서). 사용자는 화면에서 가격·상품을 바꾸는 관리자 페이지가 필요하다고 함 → 현재는 코드 파일 수정 방식이라 불가, Supabase 연결 때 만들어야 함. 로드맵상 "가격표 수정"은 4단계인데 2단계로 당길지 사용자 결정 대기(임의 변경 금지). 기능을 바꿀 때마다 USER_GUIDE.md 도 함께 갱신할 것.
- v0.5.4: 사용자가 010-7557-3017 을 확정해 lib/site.js 의 phone2 로 추가(푸터·서랍 메뉴·관리자 견적서 기본 연락처에 010-4094-1258 과 함께 표시). 010-7577-3017 은 오타로 보고 쓰지 않음. 맞춤 주문의 "견적 요청 내용 확인" 버튼은 어디로도 전송하지 않고 입력 내용을 화면에 보여 주고 복사하게 할 뿐임(2단계에서 저장·이메일 알림 연결 예정). 연락 수단 연결 방식(이메일/카카오톡)은 사용자와 확정 필요.
- v0.5.3: 사진 8장 반영(위 '작업물 사진' 참고). 사진은 1200~1376px, 130~160KB 로 줄여 넣음. 같은 이름 파일을 public/works 에 덮어쓰면 교체됨. 제작 환경에서 설치가 막혀 `npm run build` 는 실행하지 못했으므로 사용자 PC 에서 확인 필요.
- v0.5.2: 미리보기 공개용 설정 추가(next.config.mjs: output export, trailingSlash). `npm run build` 후 생기는 out 폴더를 Netlify 에 끌어다 놓아 공개(GitHub 없이). 서버 기능(Supabase 연동 서버 코드, 결제 승인 처리 등)을 추가하는 2단계부터는 이 설정을 제거/변경하고 GitHub 연결 배포 등으로 바꿔야 함. 이 방식은 제작 환경에서 빌드 검증을 하지 못했음.
- v0.5.1: 대표자명·사업자등록번호를 lib/site.js 에 입력(푸터·관리자 견적서 기본값에 표시). 통신판매업 신고번호는 사용자가 모름 → lib/site.js 의 mailOrderNo 가 비어 있고 푸터에 "신고 후 입력 예정"으로 표시됨. 결제를 실제로 열기 전에 사용자가 신고 필요 여부를 확인하고 번호를 받으면 입력할 것(신고 면제 대상일 수도 있으니 단정하지 말 것).
- v0.5: 로고 이미지 적용(헤더), 푸터에 주소·이메일·전화·팩스·인스타그램 표시. 통신판매업 신고번호만 미입력.
- 사용자에게 `npm audit fix --force` 실행을 안내하지 말 것.

## 5. 다음 할 일 (v0.9.4 기준, 위에서부터)
0-1. **[사용자, v0.9.19]** ZIP 적용 후 확인: 관리자 견적서·상품 화면의 수량·금액 칸에 콤마가 붙는지(중간에 숫자를 끼워 넣어도 커서가 튀지 않는지), 맞춤 주문 수량 칸, 화면 맨 아래 442ds.com 링크. 이어서 **테스트 결제 시험으로 생긴 "테스트" 접수·파일·결제 링크는 목록을 보여 주고 사용자 확인을 받은 뒤 삭제**(AI 가 먼저 약속함). 다음 개발 후보(사용자에게 우선순위를 물을 것): 손님에게 가는 결제 완료 안내(메일·문자), 잔금 결제, 환불·취소 화면, 실제 가격표 반영. 사용자 준비: 토스 가맹점 심사 신청(사장님 명의 필요) → 라이브 키.
0. **[사용자]** `npm run share` 시험: 주소가 출력되는지, 폰에서 열리는지. 안 되면 터미널 글을 AI 에게 전달.
1. **[사용자]** 전체 ZIP 을 풀어 `npm install` → `.env.local` 에 개발용 값(+ 아래 결제 시험 값) → `npm run dev`. 시험: ① 관리자 화면 메뉴 순서(상품·가격 관리 → 견적 요청 → 견적서 만들기 → 결제 내역 → 관리자 관리) ② 로그아웃 후 /admin/ 의 [관리자 등록]으로 시험용 계정 가입(다른 이메일 필요) → 로그인 → "승인 대기" → 기존 관리자로 /admin/admins/ 에서 승인 → 시험 계정 [다시 확인] ③ 견적서 저장 → [계약금 결제 링크 만들기] → 링크를 시크릿 창에서 열어 테스트 결제 → /admin/payments/ 에서 "결제 완료" 확인 → 결제된 견적서에서 새 링크가 막히는지. 문제는 화면 캡처와 터미널 글을 AI 에게 전달.
1-0. **[사용자] 약관 시험(v0.9.2)**: ZIP 적용 후 `npm run dev` → /terms/ /refund/ /privacy/ 표시(특히 폰에서 표) → 푸터·전체 메뉴 링크 → 견적 요청 동의 칸의 [전문 보기] → 결제 화면에서 동의 체크 전에는 결제 버튼이 꺼져 있고 체크하면 켜지는지(테스트 결제). 문구에 고칠 곳이 있으면 알려 주기.
1-0-1. **[사용자] 통신판매업 변경신고 확인**(번호 입력은 v0.9.11 에 완료): 신고할 때 적은 인터넷 주소(스마트스토어 주소 등)와 다른 주소(print.442ds.com)로 판매하게 되면 **변경신고가 필요한지** 신고 기관(정부24·관할 구청)에 확인(단정하지 말 것).
1-1. **[사용자] 알림 시험(v0.9.0)**: 먼저 개발용 DB 는 이미 적용됨. `.env.local` 에 알림 값 추가(docs/USER_GUIDE.md 9번 "알림 설정"): 이메일 = RESEND_API_KEY·NOTIFY_EMAIL_TO(처음엔 Resend 가입 메일), 카카오톡 = 카카오 개발자 앱 REST API 키(KAKAO_REST_API_KEY) + 리다이렉트 URI·talk_message 동의항목 설정. `npm run dev` 재시작 → /admin/notifications/ 에서 상태 확인 → [카카오톡 연결] → [테스트 알림 보내기] → 상품 견적 화면에서 시험 견적 요청 접수(알림 오는지) → 결제 시험(완료 알림) → 시험용 [관리자 등록] 신청(신청 알림). 문제는 화면 캡처와 터미널 글을 AI 에게 전달.
1-2. **[사용자] 홈 화면 추가 시험(v0.9.1)**: 임시 https 주소(cloudflared)로 폰에서 열어 확인. ① 안드로이드 Chrome: /admin/ 로 직접 들어가 안내 카드·[설치] → 남색 "442 관리자" 아이콘이 생기고 /admin/ 에서 열리는지 → 고객 쪽(첫 화면)은 3번째 방문에서야 카드가 뜨므로 시험하려면 브라우저 사이트 데이터를 지우거나 주소창에서 새 시크릿 창으로 3번 열기(또는 개발자 도구에서 localStorage 의 p442.install.c 수정) ② 아이폰 Safari: /admin/ 에서 카드 → 공유 → 홈 화면에 추가 → 남색 아이콘·앱 이름 "442 관리자"·/admin/ 시작 ③ 카카오톡에서 링크를 열었을 때 카드 문구와 [브라우저로 열기] 동작 ④ /install/ 설명 페이지 ⑤ 컴퓨터에서 카드가 안 뜨는지. 문제는 화면 캡처로 전달.
2. **[사용자]** 결제 시험 준비: 토스페이먼츠 개발자센터 가입 → "API 개별 연동 키"의 테스트 클라이언트 키(test_ck_)·시크릿 키(test_sk_) 확인 → `.env.local` 의 NEXT_PUBLIC_TOSS_CLIENT_KEY, TOSS_SECRET_KEY 에 입력. Supabase 대시보드(442print-dev) → 프로젝트 설정 → API 키의 secret 키(sb_secret_…, 또는 service_role)를 SUPABASE_SERVICE_ROLE_KEY 에 입력. **비밀 키는 채팅·ZIP·GitHub 에 올리지 않음.** 가입 허용(Authentication → Sign In / Providers → Allow new users to sign up)을 **켜야** [관리자 등록]이 동작함.
3. **[사용자]** (v0.9.18 갱신) 운영 배포는 GitHub `main` 에 push 하면 Cloudflare Pages 가 자동 배포함(docs/USER_GUIDE.md 11번, 폴더 `C:\Users\qkffkf\Desktop\442print\prod_442print`). 올릴 때 `.env*`·node_modules·.next 는 제외. AI 는 GitHub 에 직접 올리지 않음(사용자가 PowerShell 로 올림, 필요하면 대화에서 안내).
4. **[AI, 사용자 확인 후]** 시험이 끝나면 운영용(442print-prod)에 마이그레이션 4개(20261202000000, 20261202010000, 20261203000000, 20261204000000) 적용, 운영 관리자 계정 등록. 운영 상품 가격은 실제 가격표가 정해진 뒤 관리자 화면에서 입력(시작 상품 SQL 은 운영에 넣을지 사용자에게 먼저 물을 것). 운영 환경 변수에는 토스 **라이브** 키가 아니라 심사 완료 전까지 테스트 키.
5. **다음 개발(결제 이어서)**: (약관 3종·결제 화면 안내는 v0.9.2 에 완료) 손님에게 가는 결제 완료 안내(메일·문자, 확정 필요), 알림 자동 재시도(크론) 필요 여부, 결제 완료 시 견적 요청 상태 처리(상태 추가 여부 확정 필요), 잔금 결제, 환불·취소 화면, 결제 링크 유효기간 필요 여부(사용자와 확정). 그 외 2단계 나머지: 파일 실제 저장(Supabase Storage), 주문 저장·조회, 장바구니, 디자인 비용표 관리자 이동 여부, 스팸 방지(Turnstile).
6. 결제 실서비스 전: 6번-E 절차(가맹점 가입·심사, 구매안전서비스 이용확인증, 통신판매업 신고 필요 여부 확인, 라이브 키 전환), 부가세 반올림 방식 확정(4번), 상시 공개 방식(Vercel 등)과 도메인 확정(6번-A·B).

7. **검색 노출·SNS 홍보(공개 주소가 정해진 뒤)**: 아래 6번-F 참고. 순서는 도메인·상시 공개 → [AI] sitemap/robots/공유 미리보기 개발 → [사용자] 구글·네이버 등록 → [사용자] 인스타 프로필 링크 연결. 토스 계약 신청서에도 같은 공개 주소를 쓴다.

## 6. 확정된 운영 결정과 사용자 준비 현황 (v0.5.6)
### A. 미리보기 공개 방식
- Netlify 는 **쓰지 않음**(전체 공개가 번거로움). 사용자 PC 가 켜져 있을 때 `npx cloudflared tunnel --url http://localhost:3000` 으로 임시 주소를 만들어 지인들이 보고 피드백. (로컬 폴더 C:\Users\qkffkf\Desktop\printshop442)
- 주의: 임시 터널 주소는 실행할 때마다 바뀌고, PC 가 꺼지면 접속 불가, 주소를 아는 사람은 누구나 접속 가능(현재 /admin/quote/ 도 잠금 없음) → 피드백 받을 사람에게만 공유. 고정 주소(print.442ds.com 등)로 쓰려면 도메인 DNS 가 Cloudflare 에 있어야 하는 것이 일반적.
- 결제 심사 단계에서는 보통 접속 가능한 사이트 주소가 필요할 수 있음 → PC 터널로는 부족할 수 있으니 상시 공개 방식을 그 전에 정해야 함(토스에 확인). README·USER_GUIDE 의 Netlify 안내는 참고용으로만 남음.
- v0.6 부터 정적 내보내기를 제거했으므로 `npm run build` 의 out 폴더·Netlify 방식은 쓸 수 없음(원래 쓰지 않기로 함). 임시 공유는 `npm run dev` + cloudflared 그대로 가능. 상시 공개는 Vercel 등 서버 방식으로, 운영용 환경 변수(NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)를 운영용(442print-prod) 값으로 넣음.
### B. 도메인·메일 (442ds.com, 내일 확인)
- 사용자는 새 도메인 없이 **print.442ds.com**(선호) 또는 shop.442ds.com 하위 주소 사용을 원함. 하위 주소는 DNS 한 줄 추가이며 추가 도메인 비용 없음.
- @442ds.com 메일을 원함. 도메인이 가비아에 있는 것으로 보이나 미확인. 구분: 등록처(가비아여도 됨) vs DNS(네임서버). Cloudflare 무료 Email Routing 은 **받는 메일 전달만** 가능, 보내기는 별도 SMTP·메일 서비스(구글 워크스페이스, 네이버웍스 등, 유료·요금 확인 필요) 필요. Cloudflare 에서 쓰려면 네임서버를 Cloudflare 로 옮기는 것이 일반적이며, **옮기기 전에 가비아 DNS 의 기존 기록(홈페이지·메일)을 전부 복사해 둘 것.**
- 내일 확인(PowerShell): `nslookup -type=ns 442ds.com`(gabia 가 보이면 가비아 DNS), `nslookup -type=mx 442ds.com`(현재 메일 수신처), 현재 442ds.com 홈페이지 호스팅 위치. 결과를 AI 에게 알려 주기.
- 추천 주소: print@(고객 문의 대표), order@(주문·견적 접수 알림 수신), noreply@(자동 발송 전용), hi@(기존 스튜디오 대표 유지). 사이트의 연락 메일(lib/site.js)은 아직 hi@442ds.com.
### C. 계정 준비 (비용 0원 방향)
- 사용자 결정: **로그인용 새 구글 계정**을 만들기로 함(메일로 쓰려는 것이 아니라 GitHub·Supabase 등 가입을 한 계정으로 모으기 위함). 비용이 들지 않는 방향 선호.
- 서비스별 로그인: Supabase 는 "Continue with GitHub" 제공(구글 버튼 여부는 가입 화면에서 확인, 없으면 이메일 가입). GitHub 는 구글 로그인을 지원하지 않는 것으로 알고 있어 새 구글 계정의 메일로 가입. GitHub 는 로그인용일 뿐 개발은 계속 ZIP 방식(Git 명령 사용 안 함). 가비아·토스페이먼츠는 기존 대표자 명의 계정 유지.
- Supabase: 조직 이름 `442 Design Studio`(기존 다른 프로젝트와 조직 분리), 프로젝트 `442print-dev`, 지역 서울(있으면), 무료 요금제로 개발. 무료는 1주 무활동 시 일시 정지·활성 2개 제한. **실제 주문 받기 전 Pro(월 25달러부터, 가격 확인 필요)로 올릴 것.** 나중에 회사 메일을 조직 Owner 로 초대해 계정 한 곳에 의존하지 않게 함. DB 비밀번호는 관리 도구에 보관.
- 키 규칙: AI 에게는 프로젝트 URL 과 공개용(publishable/anon) 키만 전달. DB 비밀번호·`service_role`/secret 키는 채팅·ZIP 에 넣지 말고 `.env` 에만 두며 `.env` 는 ZIP 에서 제외.
- **v0.6.0 현황**: 조직 `442 Design Studio` 안에 서울(ap-northeast-2) 프로젝트 2개 — 개발용 `442print-dev`(ref gpiffcqxhgklamprnpwb, https://gpiffcqxhgklamprnpwb.supabase.co), 운영용 `442print-prod`(ref gwbztckvlpmflwjcgblo, https://gwbztckvlpmflwjcgblo.supabase.co, 마이그레이션 4개 적용됨·데이터 없음). 가입 때 자동 생성된 시드니 프로젝트는 사용자가 삭제함(지역은 만든 뒤 변경 불가). 무료 요금제 활성 프로젝트 2개 한도를 개발·운영이 모두 사용 중이므로 실제 주문 전 Pro 로 올릴 것(가격 확인). 브랜치 방식(유료)은 쓰지 않고 프로젝트 2개로 분리. 관리자는 admin_users 목록에 등록된 로그인 계정만이며, v0.8.0 부터는 [관리자 등록] 신청·승인 방식이라 가입 허용을 켜 두어야 함(승인 전에는 RLS 로 아무것도 못 봄. 승인은 모르는 사람에게 하지 말 것).
### D. 로그인(고객) 방침
- 소셜 로그인은 **처음에는 넣지 않음**(비회원 주문 + 이메일 인증 + 주문번호 조회로 시작). 나중에 추가한다면 1순위 카카오, 2순위 네이버(Supabase 기본 목록에 없어 커스텀 연결 필요), 3순위 구글. 사용자가 원할 때만 진행.
### E. 결제 연결 절차(토스페이먼츠 기준, 3단계)
1) 테스트 키로 결제 화면·승인 개발 → 2) 가맹점 가입·카드사 심사(일반 수수료 3.4% 안내, 실제는 계약 시 확인) → 3) 구매안전서비스 이용확인증 → 4) 통신판매업 신고 → **v0.9.2 현재 사용자가 이미 신고 완료(스마트스토어 운영 중)**, 번호를 받아 lib/site.js 의 mailOrderNo 에 입력(새 사이트 주소 변경신고 필요 여부 확인) → 5) 라이브 키 전환, 승인·취소·환불·주문 저장은 서버에서 처리.
- 준비물: 실제 가격표, ~~이용약관·개인정보처리방침·환불 규정(v0.9.2 초안 완료, 검토 필요)~~, 통신판매업 신고번호 표기, 세금계산서 발급 방식(사업자 고객이 많음) 결정.

### F. 검색 노출·SNS 홍보 (예정 — 도메인·상시 공개 이후에 진행)
- **print.442ds.com 도 따로 검색 등록할 수 있다.** 서브도메인은 442ds.com 과 별개 사이트로 취급되므로 따로 등록하는 것이 좋다. 등록해도 검색 결과 노출까지는 며칠~몇 주 걸리고 순위는 보장되지 않는다.
- **[사용자] 구글 서치콘솔**: 사이트 등록 후 소유권 확인(DNS TXT 기록 또는 HTML 태그). 도메인 속성으로 등록하면 442ds.com 전체(서브도메인 포함), URL 접두어 속성이면 print.442ds.com 만. 등록 뒤 사이트맵 제출.
- **[사용자] 네이버 서치어드바이저**: 사이트 등록, 소유확인(HTML 태그 또는 파일), 사이트맵·robots 확인, 수집 요청. 네이버 화면 구성은 바뀔 수 있으니 등록 시점에 최신 안내를 확인.
- **현재 사이트 상태**: sitemap, robots, 공유 미리보기(Open Graph) 이미지가 **아직 없음**. 관리자(/admin/)와 결제(/pay/) 화면에는 검색 제외(noindex)가 이미 적용됨.
- **[AI, 공개 주소 확정 후]** app/sitemap.js, app/robots.js(/admin/, /pay/, /api/ 는 수집 제외), metadataBase 와 페이지별 제목·설명, 카카오톡·인스타 공유 미리보기 이미지(Open Graph), 소유확인용 meta 태그 자리, 선택: 구조화 데이터(Organization·Product). 임시 터널 주소(실행할 때마다 바뀌는 주소)는 검색에 등록하지 않는다.
- **[사용자] 인스타그램 홍보**: 프로페셔널(비즈니스) 계정으로 전환하고, 프로필 링크에 print.442ds.com. 게시물은 실제 제작·인쇄 결과물 사진 위주(용지·후가공 비교, 제작 과정, 작업 사례). 사진·결과물 사실은 실제 촬영물 기준이며 AI 가 임의로 만들지 않는다.
- **[AI 가능]** 게시물 문구·해시태그·한 달 콘텐츠 캘린더 초안, 사이트의 인스타 링크, 공유 이미지 규격 안내. 인스타 자동 게시(API 연동)나 광고 집행은 이번 범위 밖(필요하면 사용자와 확정).
- **확정 필요**: 유입 분석(방문 통계) 도입 여부, 인스타 링크 추적 표시(UTM) 사용 여부, 사이트 소개 문구·대표 키워드, 인스타 계정 이름.

### H. 배포 전 점검표 (사용자가 "배포 전에 뭐가 필요해?"라고 물으면 이 표로 안내)
**[사용자 결정·준비]**
1. 실제 가격표 → 상품 가격(관리자 [상품·가격] 또는 lib/products.js·supabase/seed_products.sql)과 /design/ 의 디자인 가격표 금액을 실제 값으로 교체(지금은 모두 임시 값). 화면의 "임시" 문구는 v0.9.6 에서 정리함. 견적 화면의 비활성 버튼 "주문하기 (결제는 다음 단계에서 연결)" 문구는 확정 필요.
2. 실제 사진: public/works/ 의 hero·상품 사진이 실제 제작물 사진인지 확인(없는 이름은 어두운 기본 타일로 표시됨). 로고·사이트 이름("442 PRINT" 는 임시 이름이라고 적혀 있음: lib/site.js, manifest.webmanifest, app/layout.js, 결제 화면 제목) 확정.
3. 호스팅 선택(Vercel Hobby 는 사업용 약관 위반 가능 → 유료 또는 대안, 서버 기능 필요) 후 lib/legal.js 의 hosting 입력(개인정보처리방침 표에 반영).
4. 약관 3종 문구 확정·시행일 변경(lib/legal.js), 초안 값 확인(견적 보관 1년, 디자인 작업 시작 후 환불 불가, 잔금도 같은 기준, 불량 처리 방식), 전문가 검토 권장.
5. 통신판매업 신고번호 입력 완료(v0.9.11). 새 주소 변경신고 필요 여부 확인.
6. 토스: 가맹점 가입·심사 → 구매안전서비스 이용확인증 → 라이브 키. 심사에는 접속 가능한 공개 주소와 약관이 필요할 수 있음. 세금계산서 발급 방식 결정.
7. Supabase 운영 프로젝트 442print-prod: migrations 4개는 **적용 완료**. 남은 것 = 실제 가격 확정 후 seed_products.sql(또는 관리자 화면 입력), 관리자 등록·승인(admin_users), 인증 URL 설정(Site URL·Redirect URL 에 https://print.442ds.com). 실제 주문 전 Pro(자동 백업·정지 방지).
8. Resend: 442ds.com 도메인 인증 후 NOTIFY_EMAIL_FROM(noreply@…) 설정(지금은 가입 메일 주소만 받을 수 있는 onboarding 주소). 카카오 개발자 사이트에 https://print.442ds.com/api/kakao/callback/ 를 리디렉션 URI 로 등록.
9. 운영 환경 변수: 개발용 키가 아닌 운영용 값(NEXT_PUBLIC_SUPABASE_URL/PUBLISHABLE_KEY=prod, SUPABASE_SERVICE_ROLE_KEY=prod, NEXT_PUBLIC_TOSS_CLIENT_KEY·TOSS_SECRET_KEY=라이브 키, RESEND_API_KEY, NOTIFY_EMAIL_TO·FROM, KAKAO_*, NEXT_PUBLIC_SITE_URL=https://print.442ds.com). 비밀 키는 호스팅 환경 변수에만.
10. DNS: print.442ds.com 연결(가비아/Cloudflare 확인은 6번-B), 메일 주소(order@, noreply@ 등) 결정.
**[AI 가 공개 주소 확정 후 진행]** app/sitemap.js·app/robots.js(/admin/ /pay/ /api/ 제외)·metadataBase·페이지별 제목/설명·공유 이미지(Open Graph) — 지금은 모두 없음. 손님이 입력한 개인정보가 담긴 /admin/ 은 noindex 적용됨.
**[배포 직후 시험]** 모바일에서 홈·상품·견적 요청·약관 3종, 결제(라이브 소액 → 환불), 알림 이메일·카카오톡, 관리자 로그인, 홈 화면 추가(https 필요).

### G. 알림 설정 현황 (v0.9.0)
- 이메일: Resend 무료(하루 100통·월 3,000통, 공식 안내 기준·변경 가능). 처음엔 보내는 주소를 onboarding@resend.dev 로 두면 Resend 가입 메일 주소로만 받을 수 있음. 442ds.com 을 Resend 에서 인증(DNS 기록 추가)하면 noreply@ 주소로 변경(6번-B 의 메일 주소 계획과 연결). DNS 는 6번-B 확인 결과에 따라 가비아 또는 Cloudflare.
- 카카오톡: 카카오 개발자 사이트 앱(사용자가 아직 만들지 않았을 수 있음, 확인 필요) — REST API 키, 카카오 로그인 사용 설정, 리다이렉트 URI(`<사이트 주소>/api/kakao/callback/`), 동의항목 talk_message, 필요 시 웹 도메인 등록. 앱을 만든 계정으로 연결. 상시 공개 주소(print.442ds.com)가 정해지면 같은 방식으로 그 주소의 리다이렉트 URI·웹 도메인을 추가 등록하고 운영 환경 변수에 NEXT_PUBLIC_SITE_URL 을 넣음. 임시 터널 주소는 매번 바뀌므로 연결은 localhost:3000 에서 하는 것을 권장.
- 키 규칙: RESEND_API_KEY, KAKAO_CLIENT_SECRET, SUPABASE_SERVICE_ROLE_KEY 는 비밀 키(채팅·ZIP·GitHub 금지). KAKAO_REST_API_KEY 도 .env.local 에만 두기를 권장.

---

## 9. Cloudflare Pages 이전 (v0.9.13 — 최신 우선 규칙)

### 목표와 보호 조건 (변경 없음)
- 목표: **Netlify 배지 없이 `print.442ds.com`만 Cloudflare Pages Free 로 이전**. Workers+OpenNext 로 되돌리지 않는다. `next-on-pages` 구형 어댑터 사용 금지.
- `442ds.com` 메인 홈페이지, 카페24 네임서버, 기존 메일(MX), 다른 서브도메인은 변경하지 않는다. CNAME 한 줄(`print`)만 바꾼다(네임서버 이전 불필요).
- Pages 검증이 끝나고 사용자가 승인하기 전까지 **Netlify 운영 사이트 유지**. DNS 변경·운영 배포·Git commit/push·Netlify 종료는 사용자 명시 승인 전 금지(AI 는 GitHub 에 직접 올리지 않음).
- 유료 플랜·API·구독 금지. 비밀값 출력·ZIP 포함 금지(`.env*`, `.dev.vars`, `.git`, `node_modules`, `.next`, `out`, `.wrangler` 제외).
- 메인 폴더 `C:\\Users\\qkffkf\\Desktop\\442print\\dev_442print` 이름·경로 변경 금지, `cloudflare-test` 는 최종 인계 전 삭제 금지.
- 이 코드는 **Pages 전용**. Netlify 로 다시 배포하면 결제·알림이 동작하지 않는다(운영 Netlify 는 prod_442print 의 이전 코드로만 유지).

### 구현 결과 (v0.9.13)
- `next.config.mjs`: `output: 'export'`, `trailingSlash: true`, `images.unoptimized`. 빌드 = `next build && node scripts/pages-postbuild.mjs` → `out/`(+`_headers`: 정적 캐시, `ALLOW_INDEXING=true` 아니면 `X-Robots-Tag: noindex`).
- API 4개 이식(로직·보안 동일): `functions/api/pay-info/[token].js`(GET), `pay-confirm.js`(POST), `notify.js`(POST), `kakao/callback.js`(GET). 공통 `functions/_lib/http.js`(응답·405·`useEnv`), `lib/runtimeEnv.js`(`setEnv(context.env)`/`env()`), `lib/endpoints.js`(외부 주소, 시험용 `TOSS_API_BASE`·`RESEND_API_BASE`·`KAKAO_API_BASE`·`KAKAO_AUTH_BASE` 덮어쓰기 — **운영 금지**). `app/api/` 삭제. fetch `cache` 옵션 제거, `Buffer`→`btoa`.
- 화면: 상품 목록은 `components/CatalogProvider.js` 가 열릴 때 Supabase 공개 목록을 읽음(`lib/catalog.js` `loadProducts`: 연결 정보 없음·실패·6초 지연·빈 목록이면 `lib/products.js` 기본 목록, 30초 재사용). 로딩 중에는 가격·상품을 숨김. `/p/[slug]`, `/pay/[token]`(+success/fail)은 틀 화면(`generateStaticParams` 값 `_`) + `public/_redirects` 200 연결, `ProductView`/`PayShell` 이 `window.location.pathname` 에서 slug·토큰을 읽음(Next 훅 미사용). 동적 주소로 가는 링크는 `<a>`(전체 로드). 홈 `ProductTiles`, 존재하지 않는 상품은 "상품을 찾을 수 없습니다"(HTTP 200).
- `public/_routes.json`: `/api/*` 만 Functions(무료 요청 수 절약). Kakao 리디렉트 주소는 기존대로 끝 슬래시 포함 `/api/kakao/callback/` 유지(카카오 콘솔 등록값 호환), 클라이언트 API 호출도 끝 슬래시 포함 그대로(둘 다 시험 통과).
- 개발: `npm run dev`(= `scripts/pages-dev.mjs`: build → `.env.local`→`.dev.vars` 자동 복사 → `wrangler pages dev out` @ http://localhost:8788), `npm run share`(터널, 8788), `npm run test:functions`(자동 시험), `npm run pages:deploy`(**사용자 승인 후**). `next dev` 는 동적 주소 500 이라 사용 안 함.
- 환경 변수 이름 12개는 docs/CLOUDFLARE_PAGES_MIGRATION.md 표 참고(`NEXT_PUBLIC_*` 는 빌드 때 박힘 → Pages 에 Production·Preview 둘 다 입력, 서버 비밀은 Secret).

### 검증 현황
- [x] 정적 빌드 성공(`next build`), `out/` 에 `p/_`, `pay/_`, `pay/_/success`, `pay/_/fail` 틀 화면, `_redirects`, `_routes.json`, `_headers` 생성
- [x] **로컬 Pages 환경(wrangler 4.x pages dev, workerd) 자동 시험 75개 통과**(`npm run test:functions`, 가짜 Supabase·토스·Resend·카카오): 경로(/p/*, /pay/*, success/fail+쿼리, 새 상품 주소, 사진, noindex 헤더, 404), pay-info(토큰 검증·응답에 비밀 없음·405), pay-confirm(주문번호 불일치·금액 변조·취소·이미 결제·같은 결제키 재요청·정상·토스 거절·승인금액 불일치·DB 기록 실패·멱등키·Basic 인증), notify(권한 401/403/200·중복 알림 없음·비밀 미노출), 카카오(state 정상·재사용·위조·없음·취소·만료·코드 거절), 비밀 키 누락 시 503
- [x] Chromium 시험: 홈(DB 상품 표시), 상품 상세·DB 가격, 관리자가 추가한 새 상품 주소, 새로고침, 없는 상품, 타일 클릭 이동, 결제 화면(/pay/<토큰>/ 정보 표시·잘못된 토큰 오류), success 화면이 `/api/pay-confirm/` 을 호출, fail 화면, JS 오류 없음
- [ ] **실제 Cloudflare Pages 미리보기 배포·점검**(사용자 계정 필요) — 점검표는 docs/CLOUDFLARE_PAGES_MIGRATION.md
- [ ] 진짜 토스 테스트 결제 승인, 진짜 Resend·카카오 발송·OAuth, 진짜 Supabase 로 관리자 로그인·권한(`notify` 의 admin 확인은 가짜 서버로만 시험)
- [ ] 무료 한도: 공식 문서 확인(정적 무제한, Functions 하루 10만 요청·요청당 CPU 10ms)만 했고 실사용량은 미확인
- [ ] 외부 DNS CNAME 연결(카페24 `print` → `<프로젝트>.pages.dev`), 운영 전환, Netlify 종료 — 사용자 승인 전 금지
- 미검증을 완료로 표시하지 않는다. 실패·중단 기준(Pages 무료 운영 불가, 토스 검증 손실, 관리자·카카오 인증 실패, 필수 알림 손실, 유료 필수)에 걸리면 운영 이전을 진행하지 않고 Netlify 유지.

### 재확인 결과 (2026-12-10, 공식 문서 기준 — 코드 변경 없음, 문서만 수정)
- **print.442ds.com 은 하위 도메인이라 카페24 네임서버 유지 + CNAME 한 줄로 연결 가능**(공식 문서 명시). 단 **Pages 의 Custom domains 에 먼저 추가한 뒤** CNAME 을 바꿔야 함(순서가 반대면 522). 롤백은 CNAME 을 print442.netlify.app 으로 복귀. 앞서 TTL 단축·CAA 점검 권고(docs/CLOUDFLARE_PAGES_MIGRATION.md).
- **대시보드 Direct Upload 는 Functions 미지원** → Git 연결 또는 `wrangler pages deploy`(`npm run pages:deploy`)만 가능. (이전 문서의 “직접 올리기” 설명을 정정함)
- Pages 한도 점검 통과(빌드 월 500회·파일 20,000개·파일당 25MiB·동적 리디렉트 100개), 우리 사이트는 파일 116개·3.3MB·동적 규칙 4개. `_redirects` 200 연결(프록시)·자리표시자·파일 우선 적용 규칙 확인.
- Cloudflare 가 새 프로젝트에는 Workers 를 권장한다고 안내하지만 Pages 는 계속 지원됨. 결정(Pages 확정)은 유지하되 장기 위험으로 기록.
- 권장 Pages 설정: `NODE_VERSION=22`, Compatibility date 명시(대시보드 Settings → Functions).
- 여전히 **실제 Cloudflare 에서의 빌드·배포·도메인 연결은 미검증**(로컬 wrangler 환경과 공식 문서로만 확인).

### 다음 할 일 (순서)
> **2026-12-11 갱신**: 아래 1~4 는 완료(Pages 미리보기 점검·`print.442ds.com` 연결·`main` 단일 브랜치 자동 배포). 남은 순서는 **작업지시서 PDF 확인 → 토스 테스트 결제 → 알림(이메일·카카오) → 봇 차단(Turnstile) → `after_cutover` SQL** 이다. 사용자가 올린 ZIP 이 최신이 아닐 수 있으므로(이번에 v0.9.12 ZIP 이 올라옴) 작업 전 `package.json`·`MASTER_PROMPT.md` 버전을 GitHub `main` 과 비교하고, 다르면 사용자에게 알린 뒤 저장소가 공개일 때는 `main` 을 기준본으로 쓴다.
1. **[사용자]** 이 ZIP 을 dev_442print 에 덮어쓰고 `npm install` → `npm run dev`(http://localhost:8788)로 홈·상품·관리자 로그인 확인(진짜 Supabase 개발 프로젝트 사용, `.env.local` 그대로). 문제는 터미널 글·캡처로 전달.
2. **[사용자+AI]** Cloudflare Pages 프로젝트 생성(방법 A/B)·환경 변수 입력 → `*.pages.dev` 미리보기에서 점검표 통과. Supabase Redirect URL·카카오 Redirect URI(미리보기용 임시) 추가.
3. 토스 테스트 결제·알림·카카오 연결을 미리보기에서 확인.
4. 모두 통과하면 AI 가 짧게 결과·롤백 방법(CNAME 을 print442.netlify.app 으로 되돌림)을 제시하고 **사용자 승인 후** `print.442ds.com` 연결.
5. (v0.9.15 완료: 파일 올리기·주문번호·조회·관리자 파일 관리) 남은 개발 후보: 작업지시서 출력, 봇 차단(Turnstile), 정기 삭제(별도 Worker 크론 또는 Supabase pg_cron), FAQ, 종이·후가공 설명. 먼저 사용자에게 우선순위를 묻는다.
6. **[사용자]** 개발 환경에서 파일 기능 실제 확인: `npm install` → `.env.local`(개발 DB 키, SUPABASE_SERVICE_ROLE_KEY 포함) → `npm run dev` → 상품 견적 화면에서 파일 선택 후 요청 → 주문번호 확인 → /order/ 조회 → 관리자 → 견적 요청에서 내려받기·삭제. 결과(성공/오류 글)를 전달.
7. (완료) 운영 DB 에 `20261210000000_order_files.sql` 적용.
8. **[사용자+AI]** Turnstile 위젯 만들기(Cloudflare 대시보드 → Turnstile): 사이트 키·비밀 키를 Pages 에 함께 입력 → 미리보기에서 접수 시험 → 전환 후 `after_cutover` SQL 실행.
9. 남은 개발 후보: 정기 자동 삭제(별도 Worker 크론 또는 pg_cron), FAQ, 종이·후가공 설명.

### 작업 시 금지 사항
- 기존 결제 보안·관리자 권한·알림 로직을 줄이거나 브라우저로 옮기지 않는다. 비밀키를 `NEXT_PUBLIC_*` 로 만들지 않는다.
- Pages 미리보기가 열린다는 이유만으로 결제·관리자·알림까지 완료라고 판단하지 않는다. 이미 통과한 시험(사진 표시 등)을 사용자에게 다시 시키지 않는다.
- 변경 파일 ZIP 에는 실제 바뀐 파일만 넣는다(삭제된 파일은 변경 목록 문서에 따로 적는다).
