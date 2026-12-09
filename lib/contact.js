// 전화·문자 연결 도우미. 번호는 lib/site.js 의 값을 씁니다.
import { SITE } from '@/lib/site';
import { won } from '@/lib/products';

export const digits = (p) => String(p || '').replace(/[^0-9]/g, '');
export const telHref = (p) => `tel:${digits(p)}`;

// 문자 앱 열기 주소. 본문(body)을 미리 채우는 방식이 아이폰과 안드로이드에서 달라서 기기별로 만듭니다.
// 아이폰: sms:번호&body=...  /  안드로이드·그 외: sms:번호?body=...  (실제 폰 시험 필요)
export function smsHref(phone, body = '', ua = '') {
  const num = digits(phone);
  if (!body) return `sms:${num}`;
  const isIos = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && /Mobile/i.test(ua));
  return `sms:${num}${isIos ? '&' : '?'}body=${encodeURIComponent(body)}`;
}

// 선택한 사양을 문자 본문으로. extra: { design, size }
export function specText(product, sel, qty, result, extra = {}) {
  const lines = [`[${SITE.name} 견적 문의]`, `상품: ${product.name}`];
  for (const g of product.groups || []) {
    const c = g.choices.find((x) => x.v === sel?.[g.key]);
    if (c) lines.push(`${g.label}: ${c.label}`);
  }
  lines.push(`수량: ${Number(qty).toLocaleString('ko-KR')}${product.unit}`);
  if (extra.size) lines.push(`상자 치수: ${extra.size}`);
  if (extra.design) lines.push(`디자인: ${extra.design}`);
  if (result) lines.push(`안내 합계(부가세 포함): ${won(result.total)}`);
  lines.push('문의 내용: ');
  return lines.join('\n');
}

export const generalText = () => `[${SITE.name} 문의]\n문의 내용: `;
export const PHONES = [SITE.phone, SITE.phone2].filter(Boolean);
