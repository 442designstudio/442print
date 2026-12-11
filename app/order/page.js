import OrderLookup from '@/components/OrderLookup';

export const metadata = { title: '주문 조회 · 파일 올리기' };

export default function OrderPage() {
  return (
    <section className="page">
      <h1>주문 조회 · 파일 올리기</h1>
      <p className="sub">견적 요청을 접수할 때 받은 <b>주문번호</b>와 접수 때 적으신 <b>연락처</b>를 입력하면 진행 상태를 보고, 인쇄 파일을 더 올릴 수 있습니다.</p>
      <OrderLookup />
    </section>
  );
}
