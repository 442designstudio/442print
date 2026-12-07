// 관리자 화면 공통: 검색엔진에 노출하지 않습니다.
// 관리자 전용 앱 설정(홈 화면에 추가했을 때 /admin/ 에서 시작하는 별도 앱, 남색 아이콘)
export const metadata = {
  title: '관리자 · 442 PRINT',
  robots: { index: false, follow: false },
  manifest: '/admin.webmanifest',
  icons: { apple: '/icons/admin-apple-touch-icon.png' },
  appleWebApp: { capable: true, title: '442 관리자', statusBarStyle: 'black' },
};
export default function AdminLayout({ children }) {
  return <section className="page" style={{ maxWidth: 900 }}>{children}</section>;
}
