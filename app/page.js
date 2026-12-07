import Link from 'next/link';
import { getProducts } from '@/lib/catalog';
import { SITE } from '@/lib/site';
import { workImg } from '@/lib/works';

// 사진은 public/works/<이름>.jpg 에서 가져옵니다(lib/works.js). 없으면 어두운 기본 타일을 보여줍니다.
const img = (n) => (workImg(n) ? `url(${workImg(n)})` : undefined);

export default async function Home() {
  const products = await getProducts();
  return (
    <>
      <section className="hero">
        <div className="eyebrow">A print service by {SITE.studio}</div>
        <h1>Print, designed.<br />디자인이 다른 인쇄.</h1>
        <p>브랜딩과 아트 디렉션을 하는 디자인 스튜디오가 직접 운영합니다. 로고 파일이 있다면 올려서 바로 주문하고, 없다면 디자인부터 맡겨 보세요.</p>
        <div className="cta"><a className="btn pri" href="#products">품목 보기</a><Link className="btn" href="/design">디자인 의뢰</Link></div>
      </section>
      {workImg('hero') && <img className="banner wide" src={workImg('hero')} alt="종이 질감을 살린 청첩장·카드류 인쇄물" />}
      <section id="products" className="tiles" style={{ scrollMarginTop: 70 }}>
        {products.map((p) => (
          <Link key={p.slug} href={`/p/${p.slug}`} className="tile" style={{ backgroundImage: img(p.slug) }}>
            <small>{p.slug.toUpperCase()}</small><b>{p.name}</b><span>{p.tagline}</span>
          </Link>
        ))}
        <Link href="/custom" className="tile" style={{ backgroundImage: img('custom') }}><small>CUSTOM</small><b>맞춤형 인쇄 주문</b><span>규격이 따로 있다면 견적을 받아 보세요</span></Link>
      </section>
    </>
  );
}
