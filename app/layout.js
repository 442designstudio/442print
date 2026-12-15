import './globals.css';
import SiteChrome from '@/components/SiteChrome';
import InstallPrompt from '@/components/InstallPrompt';
import { SITE } from '@/lib/site';
import { CatalogProvider } from '@/components/CatalogProvider';

export const metadata = {
  title: `${SITE.name} — ${SITE.desc}`,
  description: '명함·전단·스티커·책자·패키지 자동 견적과 주문',
  // 홈 화면에 추가(앱처럼 쓰기): 고객용 앱 설정 파일과 아이콘. 관리자 화면(/admin)은 자체 설정 파일을 씁니다(app/admin/layout.js).
  manifest: '/manifest.webmanifest',
  icons: { apple: '/icons/apple-touch-icon.png' },
  appleWebApp: { capable: true, title: '442 PRINT', statusBarStyle: 'black' },
  // 정식 공개 전까지 검색 결과에 나오지 않게 합니다. 공개할 때 호스팅 환경 변수 ALLOW_INDEXING=true 를 넣고 다시 배포하세요.
  ...(process.env.ALLOW_INDEXING === 'true' ? {} : { robots: { index: false, follow: false } }),
};
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#050505' };

export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <head>
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&display=swap" />
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css" />
      </head>
      <body>
        <CatalogProvider>
        <SiteChrome />
        <main>{children}</main>
        <InstallPrompt />
        <footer className="foot"><div className="foot-in">
          <div><b>{SITE.studio}</b> ({SITE.studioKo}) · <a href={SITE.studioUrl} target="_blank" rel="noopener noreferrer">{SITE.studioHost}</a><br />{SITE.addr}</div>
          <div>이메일 <a href={`mailto:${SITE.email}`}>{SITE.email}</a><br />전화 <a href={`tel:${SITE.phone.replace(/-/g, '')}`}>{SITE.phone}</a> · <a href={`tel:${SITE.phone2.replace(/-/g, '')}`}>{SITE.phone2}</a> (<a href={`sms:${SITE.phone.replace(/-/g, '')}`}>문자</a> · <a href={`sms:${SITE.phone2.replace(/-/g, '')}`}>문자</a>) · 팩스 {SITE.fax}<br />Instagram <a href={`https://www.instagram.com/${SITE.insta}/`} target="_blank" rel="noopener noreferrer">@{SITE.insta}</a></div>
          <div className="legal">대표자 {SITE.ceo} · 사업자등록번호 {SITE.bizNo}{SITE.mailOrderNo ? ` · 통신판매업 신고번호 ${SITE.mailOrderNo}` : ''}</div>
          <div className="legal"><a href="/terms/">이용약관</a> · <a href="/refund/">환불·취소 규정</a> · <a href="/privacy/"><b>개인정보처리방침</b></a> · <a href="/install/">홈 화면에 추가하는 법</a> · <a href="/admin/">관리자</a></div>
        </div></footer>
        </CatalogProvider>
      </body>
    </html>
  );
}
