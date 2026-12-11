'use client';
import { workImg } from '@/lib/works';
import { useCatalog } from '@/components/CatalogProvider';

// 사진은 public/works/<이름>.jpg 에서 가져옵니다(lib/works.js). 없으면 어두운 기본 타일을 보여줍니다.
const img = (n) => (workImg(n) ? `url(${workImg(n)})` : undefined);

// 상품 주소(/p/..)는 화면 안 이동이 아니라 일반 링크(<a>)로 엽니다. 정적 사이트에서 새로고침·직접 접속과 같은 방식으로 항상 열리게 하기 위해서입니다.
export default function ProductTiles() {
  const { ready, products } = useCatalog();
  return (
    <section id="products" className="tiles" style={{ scrollMarginTop: 70 }}>
      {!ready && <div className="tile" aria-busy="true"><small>LOADING</small><b>품목을 불러오는 중…</b><span>잠시만 기다려 주세요</span></div>}
      {ready && products.map((p) => (
        <a key={p.slug} href={`/p/${p.slug}/`} className="tile" style={{ backgroundImage: img(p.slug) }}>
          <small>{p.slug.toUpperCase()}</small><b>{p.name}</b><span>{p.tagline}</span>
        </a>
      ))}
      <a href="/custom/" className="tile" style={{ backgroundImage: img('custom') }}><small>CUSTOM</small><b>맞춤형 인쇄 주문</b><span>규격이 따로 있다면 견적을 받아 보세요</span></a>
    </section>
  );
}
