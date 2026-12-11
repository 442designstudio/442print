'use client';
import { useEffect, useState } from 'react';
import Estimator from '@/components/Estimator';
import { useCatalog } from '@/components/CatalogProvider';
import { workImg } from '@/lib/works';

// /p/<상품주소>/ 화면. 정적 사이트에서는 하나의 틀 화면을 모든 상품 주소가 함께 쓰므로, 주소창의 상품 주소를 직접 읽어 상품을 찾습니다.
export const slugFromPath = (path) => {
  const m = /^\/p\/([^/]+)/.exec(path || '');
  if (!m) return '';
  try { return decodeURIComponent(m[1]); } catch { return ''; }
};

export default function ProductView() {
  const { ready, products } = useCatalog();
  const [slug, setSlug] = useState(null);
  useEffect(() => { setSlug(slugFromPath(window.location.pathname)); }, []);
  const p = ready && slug !== null ? products.find((x) => x.slug === slug) : null;

  if (!ready || slug === null) return <section className="page"><p className="note" aria-busy="true">불러오는 중입니다…</p></section>;
  if (!p) {
    return (
      <section className="page">
        <h1>상품을 찾을 수 없습니다</h1>
        <p className="sub">주소가 바뀌었거나 판매하지 않는 상품입니다. 품목 목록에서 다시 골라 주세요.</p>
        <div className="chips" style={{ marginTop: 18 }}>
          <a href="/#products" className="chip on">품목 보기</a><a href="/custom/" className="chip">맞춤 주문</a>
        </div>
      </section>
    );
  }
  return (
    <section className="page">
      <div className="chips" style={{ marginBottom: 18 }}>
        {products.map((x) => (
          <a key={x.slug} href={`/p/${x.slug}/`} className={x.slug === p.slug ? 'chip on' : 'chip'}>{x.name}</a>
        ))}
        <a href="/custom/" className="chip">맞춤 주문</a>
      </div>
      {workImg(p.slug) && <img className="banner" src={workImg(p.slug)} alt={`${p.name} 인쇄 작업 사진`} />}
      <h1>{p.name} 견적</h1>
      <p className="sub">{p.tagline}</p>
      <Estimator key={p.slug} product={p} />
    </section>
  );
}
