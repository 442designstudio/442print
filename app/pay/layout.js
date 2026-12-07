// 손님용 결제 화면 공통: 검색엔진에 노출하지 않습니다.
export const metadata = { title: '계약금 결제 · 442 PRINT', robots: { index: false, follow: false } };
export default function PayLayout({ children }) {
  return <section className="page" style={{ maxWidth: 560 }}>{children}</section>;
}
