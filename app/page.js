import { SITE } from '@/lib/site';
import { workImg } from '@/lib/works';
import ProductTiles from '@/components/ProductTiles';

// 정적 화면: 상품 목록(ProductTiles)만 열릴 때 Supabase 에서 불러옵니다.
export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="eyebrow">A print service by {SITE.studio}</div>
        <h1>Print, designed.<br />디자인이 다른 인쇄.</h1>
        <p>브랜딩과 아트 디렉션을 하는 디자인 스튜디오가 직접 운영합니다. 로고 파일이 있다면 올려서 바로 주문하고, 없다면 디자인부터 맡겨 보세요.</p>
        <div className="cta"><a className="btn pri" href="#products">품목 보기</a><a className="btn" href="/design/">디자인 의뢰</a></div>
      </section>
      {workImg('hero') && <img className="banner wide" src={workImg('hero')} alt="종이 질감을 살린 청첩장·카드류 인쇄물" />}
      <ProductTiles />
    </>
  );
}
