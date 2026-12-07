import { products as fallback } from '@/lib/products';

// 손님에게 보여 주는 상품 목록을 Supabase 에서 가져옵니다(서버에서 실행, 30초마다 새로고침).
// 연결 정보가 없거나, 연결이 실패하거나, DB 가 비어 있으면 lib/products.js 의 기본 목록을 대신 보여 줍니다.
const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);

export function normalizeProduct(r) {
  if (!r || !r.slug || !r.name) return null;
  const qtys = (Array.isArray(r.qtys) ? r.qtys : []).map((q) => ({ v: num(q.v), rate: num(q.rate, 1) })).filter((q) => q.v > 0);
  const groups = (Array.isArray(r.groups) ? r.groups : [])
    .map((g) => ({
      key: String(g.key || ''), label: String(g.label || ''),
      choices: (Array.isArray(g.choices) ? g.choices : []).map((c) => ({ v: String(c.v ?? ''), label: String(c.label ?? ''), add: num(c.add) })).filter((c) => c.v),
    }))
    .filter((g) => g.key && g.choices.length > 0);
  if (qtys.length === 0) return null;
  return { slug: r.slug, name: r.name, unit: r.unit || '개', tagline: r.tagline || '', base: num(r.base), setup: num(r.setup), qtys, groups };
}

export async function getProducts() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return fallback;
  try {
    const res = await fetch(
      `${url}/rest/v1/products?select=slug,name,unit,tagline,base,setup,qtys,groups&is_active=eq.true&order=sort_order.asc,slug.asc`,
      { headers: { apikey: key }, next: { revalidate: 30 } }
    );
    if (!res.ok) { console.warn('[catalog] 상품을 불러오지 못했습니다. 기본 목록을 보여 줍니다. 상태:', res.status); return fallback; }
    const rows = await res.json();
    const list = (Array.isArray(rows) ? rows : []).map(normalizeProduct).filter(Boolean);
    return list.length > 0 ? list : fallback;
  } catch (e) {
    console.warn('[catalog] 연결 오류. 기본 목록을 보여 줍니다.', e?.message);
    return fallback;
  }
}
