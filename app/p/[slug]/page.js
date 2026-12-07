import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getProducts } from '@/lib/catalog';
import Estimator from '@/components/Estimator';
import { workImg } from '@/lib/works';

export default async function ProductPage({ params }) {
  const products = await getProducts();
  const p = products.find((x) => x.slug === params.slug);
  if (!p) notFound();
  return (
    <section className="page">
      <div className="chips" style={{ marginBottom: 18 }}>
        {products.map((x) => (
          <Link key={x.slug} href={`/p/${x.slug}`} className={x.slug === p.slug ? 'chip on' : 'chip'}>{x.name}</Link>
        ))}
        <Link href="/custom" className="chip">맞춤 주문</Link>
      </div>
      {workImg(p.slug) && <img className="banner" src={workImg(p.slug)} alt={`${p.name} 인쇄 작업 사진`} />}
      <h1>{p.name} 견적</h1>
      <p className="sub">{p.tagline}</p>
      <Estimator key={p.slug} product={p} />
    </section>
  );
}
