import { getServiceClient, UUID_RE } from '../../lib/supabaseServer.js';
import { dispatchQuiet, paymentPaidEvent, paymentFailedEvent, siteOrigin } from '../../lib/notify.js';
import { env } from '../../lib/runtimeEnv.js';
import { tossApi } from '../../lib/endpoints.js';
import { json as reply, notAllowed, useEnv } from '../_lib/http.js';
const fail = (status, message) => reply(status, { ok: false, message });

// 토스페이먼츠 결제 승인. 금액은 항상 DB 에 저장된 값과 비교하고, 승인 결과도 DB 에 기록합니다.
export async function onRequestPost(context) {
  useEnv(context);
  const req = context.request;
  let body;
  try { body = await req.json(); } catch { return fail(400, '잘못된 요청입니다.'); }
  const token = body?.token;
  const paymentKey = body?.paymentKey;
  const orderId = body?.orderId;
  const amount = Number(body?.amount);
  if (!UUID_RE.test(token || '') || typeof paymentKey !== 'string' || !paymentKey || paymentKey.length > 200
    || typeof orderId !== 'string' || !orderId || orderId.length > 64 || !Number.isFinite(amount)) {
    return fail(400, '잘못된 요청입니다.');
  }

  const origin = siteOrigin(req);
  const secret = env().TOSS_SECRET_KEY;
  const sb = getServiceClient();
  if (!secret || !sb) return fail(503, '결제 서버 설정이 아직 되어 있지 않습니다. 관리자에게 문의해 주세요.');

  const { data: row, error } = await sb.from('quote_payments').select('*').eq('token', token).eq('order_id', orderId).maybeSingle();
  if (error || !row) return fail(404, '결제 정보를 찾을 수 없습니다.');

  const summary = (r) => ({ amount: Number(r.amount), approvedAt: r.approved_at, method: r.method, receiptUrl: r.receipt_url, orderName: r.order_name });
  if (row.status === 'paid') {
    // 성공 화면을 새로고침한 경우: 같은 결제 키면 이미 처리된 결과를 그대로 알려 줍니다.
    if (row.payment_key === paymentKey) return reply(200, { ok: true, already: true, payment: summary(row) });
    return fail(409, '이미 결제가 완료된 건입니다.');
  }
  if (row.status === 'canceled') return fail(409, '취소된 결제 링크입니다. 새 링크를 요청해 주세요.');
  if (amount !== Number(row.amount)) return fail(400, '결제 금액이 맞지 않아 승인하지 않았습니다.');

  let res; let result = {};
  try {
    res = await fetch(`${tossApi()}/v1/payments/confirm`, {
      method: 'POST',
      headers: {
        Authorization: 'Basic ' + btoa(secret + ':'),
        'Content-Type': 'application/json',
        'Idempotency-Key': `${orderId}:${paymentKey}`.slice(0, 300),
      },
      body: JSON.stringify({ paymentKey, orderId, amount: Number(row.amount) }),
    });
    result = await res.json().catch(() => ({}));
  } catch (e) {
    console.error('[pay-confirm] 토스 연결 실패', orderId, e);
    return fail(502, '결제 승인 서버에 연결하지 못했습니다. 잠시 후 이 화면을 새로고침해 주세요. 이미 결제가 되었다면 중복 결제되지 않습니다.');
  }

  if (!res.ok) {
    const why = `${result.code || res.status} ${result.message || ''}`.trim().slice(0, 300);
    await sb.from('quote_payments').update({ status: 'failed', fail_message: why }).eq('id', row.id).neq('status', 'paid');
    await dispatchQuiet(sb, paymentFailedEvent(row, paymentKey, why), origin);
    return fail(400, result.message || '결제 승인에 실패했습니다. 다시 시도해 주세요.');
  }

  if (result.status !== 'DONE' || Number(result.totalAmount) !== Number(row.amount) || result.orderId !== row.order_id) {
    console.error('[pay-confirm] 승인 결과 불일치', orderId, paymentKey, result.status, result.totalAmount);
    await sb.from('quote_payments').update({ status: 'failed', fail_message: `승인 결과 확인 필요: ${result.status || ''} ${result.totalAmount || ''}`.slice(0, 300), payment_key: paymentKey }).eq('id', row.id).neq('status', 'paid');
    await dispatchQuiet(sb, paymentFailedEvent(row, paymentKey, `승인 결과 불일치: ${result.status || ''} ${result.totalAmount || ''}`), origin);
    return fail(500, '결제 결과를 확인하는 중 문제가 생겼습니다. 화면을 닫지 말고 업체에 연락해 주세요. 주문번호: ' + orderId);
  }

  const { data: upd, error: upErr } = await sb.from('quote_payments').update({
    status: 'paid',
    payment_key: paymentKey,
    method: result.method || null,
    approved_at: result.approvedAt || new Date().toISOString(),
    receipt_url: result.receipt?.url || null,
    fail_message: null,
  }).eq('id', row.id).neq('status', 'paid').select('*').maybeSingle();
  if (upErr || !upd) {
    // 돈은 승인되었는데 기록이 안 된 드문 경우: 로그에 남기고 손님에게 주문번호를 알려 줍니다.
    console.error('[pay-confirm] 승인 후 DB 기록 실패', orderId, paymentKey, upErr);
    await dispatchQuiet(sb, paymentFailedEvent(row, paymentKey, '결제는 승인되었지만 기록하지 못했습니다. 토스 상점관리자에서 직접 확인해 주세요.'), origin);
    return fail(500, '결제는 승인되었지만 기록하는 중 문제가 생겼습니다. 화면을 닫지 말고 업체에 연락해 주세요. 주문번호: ' + orderId);
  }
  await dispatchQuiet(sb, paymentPaidEvent(upd), origin);
  return reply(200, { ok: true, payment: summary(upd) });
}
export const onRequest = () => notAllowed('POST');
