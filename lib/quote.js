import { calcPrice } from '@/lib/products';

// 견적서 줄 하나의 금액. 자동 채움 줄(auto)은 사이트 가격과 똑같이 맞추기 위해 계산된 금액(amount)을 그대로 씁니다.
export const rowAmount = (r) => (r.auto && r.amount != null ? Number(r.amount) : Math.round(Number(r.qty || 0) * Number(r.price || 0)));

export function quoteTotals(rows, ship) {
  const supply = rows.reduce((s, r) => s + rowAmount(r), 0) + Number(ship || 0);
  const vat = Math.round(supply * 0.1);
  return { supply, vat, total: supply + vat };
}

export function specText(product, sel) {
  return product.groups.map((g) => g.choices.find((c) => c.v === sel[g.key])?.label).filter(Boolean).join(', ');
}

// 상품·옵션·수량 선택 → 견적서 줄(품목 줄 + 초기비용 줄). 합계가 사이트 견적 화면의 공급가액과 같아집니다.
export function rowsFromProduct(product, sel, qty) {
  const r = calcPrice(product, sel, qty);
  const rows = [{ name: product.name, spec: specText(product, sel), qty, price: r.unit, amount: r.supply - product.setup, auto: true }];
  if (product.setup > 0) rows.push({ name: `${product.name} 초기비용`, spec: '판 제작·세팅 등', qty: 1, price: product.setup, amount: product.setup, auto: true });
  return rows;
}
