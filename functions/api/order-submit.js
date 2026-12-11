import { getServiceClient } from '../../lib/supabaseServer.js';
import { env } from '../../lib/runtimeEnv.js';
import { turnstileApi } from '../../lib/endpoints.js';
import { ORDER_ALPHABET } from '../../lib/orderFilesShared.js';
import { json as reply, notAllowed, useEnv } from '../_lib/http.js';

// 견적 요청 접수(손님 화면 → 서버 → DB). 예전에는 브라우저가 DB 에 바로 저장했지만, 봇 차단(Cloudflare Turnstile) 확인을 하려면
// 서버를 거쳐야 해서 이 함수가 대신 저장합니다. 값 점검은 DB 의 제약(길이·형식)과 같은 규칙으로 한 번 더 합니다.
//  - TURNSTILE_SECRET_KEY 가 있으면: 확인 통과(token) 없이는 저장하지 않음
//  - 없으면: 봇 차단 없이 저장(키를 넣기 전까지의 상태)
// 주문번호는 여기서 만듭니다(손님 화면이 고르지 않음).

const KINDS = ['product', 'custom'];
const str = (v, min, max) => typeof v === 'string' && v.trim().length >= min && v.trim().length <= max;
const optStr = (v, max) => v === undefined || v === null || v === '' || (typeof v === 'string' && v.length <= max);
const jsonSize = (v) => new TextEncoder().encode(JSON.stringify(v ?? null)).length;

function validate(r) {
  if (!r || typeof r !== 'object') return '요청 내용이 올바르지 않습니다.';
  if (!KINDS.includes(r.kind)) return '요청 종류가 올바르지 않습니다.';
  if (!str(r.customer_name, 1, 60)) return '이름을 확인해 주세요.';
  if (!str(r.phone, 5, 30)) return '연락처를 확인해 주세요.';
  if (!optStr(r.company, 80) || !optStr(r.email, 120) || !optStr(r.message, 2000)) return '입력한 글이 너무 깁니다.';
  if (r.consent !== true) return '개인정보 수집·이용에 동의해 주세요.';
  if (r.product_slug != null && !str(r.product_slug, 0, 40)) return '상품 정보가 올바르지 않습니다.';
  if (r.product_name != null && !str(r.product_name, 0, 60)) return '상품 정보가 올바르지 않습니다.';
  if (r.qty != null && !(Number.isInteger(r.qty) && r.qty > 0 && r.qty < 100000000)) return '수량이 올바르지 않습니다.';
  const sel = r.selections ?? {};
  if (typeof sel !== 'object' || jsonSize(sel) > 8000) return '선택 내용이 너무 큽니다.';
  if (r.price_snapshot != null && (typeof r.price_snapshot !== 'object' || jsonSize(r.price_snapshot) > 2000)) return '견적 정보가 올바르지 않습니다.';
  const det = r.detail ?? {};
  if (typeof det !== 'object' || Array.isArray(det) || jsonSize(det) > 8000) return '요청 상세가 너무 큽니다.';
  return '';
}

async function turnstileOk(token, ip) {
  const secret = env().TURNSTILE_SECRET_KEY;
  if (!secret) return { ok: true, off: true };
  if (typeof token !== 'string' || !token || token.length > 2048) return { ok: false, status: 403 };
  const form = new URLSearchParams({ secret, response: token });
  if (ip) form.set('remoteip', ip);
  try {
    const res = await fetch(`${turnstileApi()}/turnstile/v0/siteverify`, { method: 'POST', body: form, signal: AbortSignal.timeout(8000) });
    const j = await res.json();
    return j?.success === true ? { ok: true } : { ok: false, status: 403 };
  } catch {
    return { ok: false, status: 503 }; // 확인 서비스에 닿지 못함 → 안전하게 거절
  }
}

function newOrderNo() {
  const b = new Uint8Array(10);
  crypto.getRandomValues(b);
  return Array.from(b, (x) => ORDER_ALPHABET[x & 31]).join('');
}

export async function onRequestPost(context) {
  useEnv(context);
  let body = {};
  try { body = await context.request.json(); } catch { /* 아래에서 걸러짐 */ }
  const sb = getServiceClient();
  if (!sb) return reply(503, { ok: false, message: '접수 서버 설정이 아직 되어 있지 않습니다. 전화나 문자로 문의해 주세요.' });

  const err = validate(body?.row);
  if (err) return reply(400, { ok: false, message: err });

  const t = await turnstileOk(body?.turnstileToken, context.request.headers.get('cf-connecting-ip'));
  if (!t.ok) {
    return reply(t.status, { ok: false, message: t.status === 503 ? '봇 방지 확인 서비스에 연결하지 못했습니다. 잠시 후 다시 시도하거나 전화·문자로 문의해 주세요.' : '봇 방지 확인에 실패했습니다. 화면을 새로고침한 뒤 다시 시도해 주세요.' });
  }

  const r = body.row;
  const base = {
    kind: r.kind, status: 'new', customer_name: r.customer_name.trim(), company: (r.company || '').trim(), phone: r.phone.trim(), email: (r.email || '').trim(),
    message: r.message || '', wants_deposit: r.wants_deposit === true, consent: true,
    product_slug: r.product_slug ?? null, product_name: r.product_name ?? null, qty: r.qty ?? null,
    selections: r.selections ?? {}, price_snapshot: r.price_snapshot ?? null, detail: r.detail ?? {},
  };
  for (let i = 0; i < 4; i++) {
    const orderNo = newOrderNo();
    const { error } = await sb.from('quote_requests').insert({ ...base, order_no: orderNo });
    if (!error) return reply(200, { ok: true, orderNo, botCheck: !t.off });
    if (error.code !== '23505') return reply(500, { ok: false, message: '접수하지 못했습니다. 잠시 후 다시 시도해 주세요.' });
  }
  return reply(500, { ok: false, message: '접수하지 못했습니다. 잠시 후 다시 시도해 주세요.' });
}
export const onRequest = () => notAllowed('POST');
