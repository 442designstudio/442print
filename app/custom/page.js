import CustomForm from '@/components/CustomForm';
import { workImg } from '@/lib/works';
export const metadata = { title: '맞춤형 인쇄 주문 · 인쇄샵' };
export default function Custom() {
  return (
    <section className="page">
      {workImg('custom') && <img className="banner" src={workImg('custom')} alt="다양한 용지와 색상 견본, 맞춤 제작 인쇄물" />}
      <h1>맞춤형 인쇄 주문</h1>
      <p className="sub">정해진 규격에 없는 인쇄물은 내용을 남겨 주시면 담당자가 견적서를 만들어 연락드립니다.</p>
      <CustomForm />
    </section>
  );
}
