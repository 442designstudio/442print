import { products as fallback } from '@/lib/products';

// 상품 목록 정리(normalizeProduct)와 불러오기(loadProducts).
const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);

export function normalizeProduct(r) {
  if (!r || !r.slug || !r.name) return null;
  const qtys = (Array.isArray(r.qtys) ? r.qtys : []).map((q) => ({ v: num(q.v), rate: num(q.rate, 1) })).filter((q) => q.v > 0);
  const groups = (Array.isArray(r.groups) ? r.groups : [])
    .map((g) => ({
      key: String(g.key || ''), label: String(g.label || ''),
      choices: (Array.isArray(g.choices) ? g.choices : []).map((c) => {
        const o = { v: String(c.v ?? ''), label: String(c.label ?? ''), add: num(c.add) };
        // 크기 묶음의 선택지에는 mm 기본값(dims)이 붙을 수 있습니다(관리자 화면에서 입력). 숫자만 남깁니다.
        if (c.dims && typeof c.dims === 'object') {
          const d = {};
          for (const [k, x] of Object.entries(c.dims)) if (x !== '' && x !== null && Number.isFinite(Number(x))) d[k] = Number(x);
          if (Object.keys(d).length) o.dims = d;
        }
        return o;
      }).filter((c) => c.v),
    }))
    .filter((g) => g.key && g.choices.length > 0);
  if (qtys.length === 0) return null;
  return { slug: r.slug, name: r.name, unit: r.unit || '개', tagline: r.tagline || '', base: num(r.base), setup: num(r.setup), qtys, groups };
}

// 손님 화면(브라우저)에서 상품 목록을 가져옵니다. 정적 사이트(Cloudflare Pages)라서 빌드 때 DB 를 읽지 않고,
// 화면이 열릴 때 Supabase 에서 읽습니다(공개 키 + 공개 읽기 권한만 사용, 비밀 키 없음).
// 연결 정보가 없거나, 연결이 실패·지연(6초)되거나, DB 가 비어 있으면 lib/products.js 의 기본 목록을 대신 보여 줍니다.
export const FALLBACK_PRODUCTS = fallback;
let cache = null; // { at, list } 같은 화면 안에서 30초 동안 재사용

export async function loadProducts() {
  if (cache && Date.now() - cache.at < 30000) return cache.list;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return fallback;
  try {
    const res = await fetch(
      `${url}/rest/v1/products?select=slug,name,unit,tagline,base,setup,qtys,groups&is_active=eq.true&order=sort_order.asc,slug.asc`,
      { headers: { apikey: key }, signal: AbortSignal.timeout(6000) }
    );
    if (!res.ok) { console.warn('[catalog] 상품을 불러오지 못했습니다. 기본 목록을 보여 줍니다. 상태:', res.status); return fallback; }
    const rows = await res.json();
    const list = (Array.isArray(rows) ? rows : []).map(normalizeProduct).filter(Boolean);
    const out = list.length > 0 ? list : fallback;
    cache = { at: Date.now(), list: out };
    return out;
  } catch (e) {
    console.warn('[catalog] 연결 오류. 기본 목록을 보여 줍니다.', e?.message);
    return fallback;
  }
}
