# 마스터 프롬프트 (v0.9.11)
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

## 4. 현재 상태 (v0.9.11)
- **v0.9.13 (2026-12-07)**: 호스팅 **Firebase App Hosting 으로 이전 결정**(사용자 결정: 무료 + 뱃지 없음 + 카페24 네임서버 불가 + Cloudflare 제외). Next.js 14.2 는 App Hosting 지원 범위(13.5+)이며, GitHub `main` 연결 자동 롤아웃 방식(사용자가 ZIP 풀어 GitHub 웹에서 직접 올림, AI 는 GitHub 에 직접 올리지 않음). Blaze(카드 등록) 필요·0원 보장 아님·서버 상한 maxInstances 3. 커스텀 도메인은 외부 DNS 로 `print` 레코드만 교체(네임서버 불변). 추가: apphosting.yaml, docs/DEPLOY_FIREBASE.md, USER_GUIDE 11-F, legal.js hosting(Google LLC·미국, 국외이전 표기 전문가 확인 권장). **미검증**: 실제 빌드·롤아웃·DNS 레코드 종류(콘솔 표시값 기준). 이전이 끝나면 netlify.toml·.netlify·DEPLOY_NETLIFY.md·USER_GUIDE 구 방식 정리(AI 에게 요청). 위 v0.9.8 "호스팅 = Netlify 무료" 결정은 이 항목으로 대체됨.
- **v0.9.12 (2026-12-07)**: 한글 상호를 신고증(통신판매업신고증 `442디자인스튜디오`)에 맞춰 lib/site.js studioKo 를 `442디자인스튜디오` 로 붙여 씀(푸터·약관·개인정보처리방침 자동 반영). 소개 문구의 일반 표현 "디자인 스튜디오" 는 상호가 아니라 유지. **호스팅 상황**: Netlify 무료 플랜 신규 프로젝트에 "Powered by Netlify" 뱃지가 기본 켜져 있고 토글이 잠겨 있음(Personal/Pro 로 올려야 끌 수 있음). Vercel Hobby 는 상업용 불가(공식). Cloudflare 는 카페24 네임서버 이전이 필요해 사용자가 거부. 호스팅 최종 결정은 사용자 대기(후보: Netlify 무료 유지 / Netlify Personal / Firebase App Hosting(Blaze 카드 등록 필요, 미검증)). 신고증상 발급처는 동대문구청이고 사이트 주소는 중구라 주소·인터넷 주소 변경신고 필요 여부는 정부24·구청 확인 필요(단정 금지).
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
0. **[사용자]** `npm run share` 시험: 주소가 출력되는지, 폰에서 열리는지. 안 되면 터미널 글을 AI 에게 전달.
1. **[사용자]** 전체 ZIP 을 풀어 `npm install` → `.env.local` 에 개발용 값(+ 아래 결제 시험 값) → `npm run dev`. 시험: ① 관리자 화면 메뉴 순서(상품·가격 관리 → 견적 요청 → 견적서 만들기 → 결제 내역 → 관리자 관리) ② 로그아웃 후 /admin/ 의 [관리자 등록]으로 시험용 계정 가입(다른 이메일 필요) → 로그인 → "승인 대기" → 기존 관리자로 /admin/admins/ 에서 승인 → 시험 계정 [다시 확인] ③ 견적서 저장 → [계약금 결제 링크 만들기] → 링크를 시크릿 창에서 열어 테스트 결제 → /admin/payments/ 에서 "결제 완료" 확인 → 결제된 견적서에서 새 링크가 막히는지. 문제는 화면 캡처와 터미널 글을 AI 에게 전달.
1-0. **[사용자] 약관 시험(v0.9.2)**: ZIP 적용 후 `npm run dev` → /terms/ /refund/ /privacy/ 표시(특히 폰에서 표) → 푸터·전체 메뉴 링크 → 견적 요청 동의 칸의 [전문 보기] → 결제 화면에서 동의 체크 전에는 결제 버튼이 꺼져 있고 체크하면 켜지는지(테스트 결제). 문구에 고칠 곳이 있으면 알려 주기.
1-0-1. **[사용자] 통신판매업 변경신고 확인**(번호 입력은 v0.9.11 에 완료): 신고할 때 적은 인터넷 주소(스마트스토어 주소 등)와 다른 주소(print.442ds.com)로 판매하게 되면 **변경신고가 필요한지** 신고 기관(정부24·관할 구청)에 확인(단정하지 말 것).
1-1. **[사용자] 알림 시험(v0.9.0)**: 먼저 개발용 DB 는 이미 적용됨. `.env.local` 에 알림 값 추가(docs/USER_GUIDE.md 9번 "알림 설정"): 이메일 = RESEND_API_KEY·NOTIFY_EMAIL_TO(처음엔 Resend 가입 메일), 카카오톡 = 카카오 개발자 앱 REST API 키(KAKAO_REST_API_KEY) + 리다이렉트 URI·talk_message 동의항목 설정. `npm run dev` 재시작 → /admin/notifications/ 에서 상태 확인 → [카카오톡 연결] → [테스트 알림 보내기] → 상품 견적 화면에서 시험 견적 요청 접수(알림 오는지) → 결제 시험(완료 알림) → 시험용 [관리자 등록] 신청(신청 알림). 문제는 화면 캡처와 터미널 글을 AI 에게 전달.
1-2. **[사용자] 홈 화면 추가 시험(v0.9.1)**: 임시 https 주소(cloudflared)로 폰에서 열어 확인. ① 안드로이드 Chrome: /admin/ 로 직접 들어가 안내 카드·[설치] → 남색 "442 관리자" 아이콘이 생기고 /admin/ 에서 열리는지 → 고객 쪽(첫 화면)은 3번째 방문에서야 카드가 뜨므로 시험하려면 브라우저 사이트 데이터를 지우거나 주소창에서 새 시크릿 창으로 3번 열기(또는 개발자 도구에서 localStorage 의 p442.install.c 수정) ② 아이폰 Safari: /admin/ 에서 카드 → 공유 → 홈 화면에 추가 → 남색 아이콘·앱 이름 "442 관리자"·/admin/ 시작 ③ 카카오톡에서 링크를 열었을 때 카드 문구와 [브라우저로 열기] 동작 ④ /install/ 설명 페이지 ⑤ 컴퓨터에서 카드가 안 뜨는지. 문제는 화면 캡처로 전달.
2. **[사용자]** 결제 시험 준비: 토스페이먼츠 개발자센터 가입 → "API 개별 연동 키"의 테스트 클라이언트 키(test_ck_)·시크릿 키(test_sk_) 확인 → `.env.local` 의 NEXT_PUBLIC_TOSS_CLIENT_KEY, TOSS_SECRET_KEY 에 입력. Supabase 대시보드(442print-dev) → 프로젝트 설정 → API 키의 secret 키(sb_secret_…, 또는 service_role)를 SUPABASE_SERVICE_ROLE_KEY 에 입력. **비밀 키는 채팅·ZIP·GitHub 에 올리지 않음.** 가입 허용(Authentication → Sign In / Providers → Allow new users to sign up)을 **켜야** [관리자 등록]이 동작함.
3. **[사용자]** (참고) 운영 배포는 GitHub 없이 Netlify CLI 로 직접 함(docs/USER_GUIDE.md 11번). GitHub 에 올리려면 안내는 대화에서 제공(node_modules·.next·.env 계열 제외). AI 는 GitHub 에 직접 올리지 않음.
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
