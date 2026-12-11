import { getServiceClient } from '../../lib/supabaseServer.js';
import { json as reply, notAllowed, useEnv } from '../_lib/http.js';
import { BUCKET, KEEP_DAYS, MAX_FILES, MAX_TOTAL_BYTES, MAX_FILE_BYTES, ORDER_NO_RE, normOrderNo, phoneMatches, extOf, cleanName, checkFiles } from '../../lib/orderFilesShared.js';

// 손님용 주문 서버: 주문번호 + 연락처가 맞아야만 동작합니다(틀리면 어느 쪽이 틀렸는지 알려 주지 않음).
//  lookup   : 내 주문 상태·올린 파일 목록
//  sign     : 올릴 파일마다 1회용 업로드 주소 발급(형식·크기·개수 점검, 보관 기간이 지난 주문은 거절)
//  complete : 올린 뒤 실제로 저장 공간에 있는지 확인하고 "올림 완료"로 표시
const NOT_FOUND = '주문번호 또는 연락처가 일치하지 않습니다.';
const DAY = 86400000;

async function findOrder(sb, orderNoRaw, phone) {
  const orderNo = normOrderNo(orderNoRaw);
  if (!ORDER_NO_RE.test(orderNo)) return null;
  const { data } = await sb.from('quote_requests').select('id, order_no, status, kind, product_name, qty, detail, phone, created_at').eq('order_no', orderNo).maybeSingle();
  if (!data || !phoneMatches(data.phone, phone)) return null;
  return data;
}
const expiresOf = (order) => new Date(new Date(order.created_at).getTime() + KEEP_DAYS * DAY);

async function existingFiles(sb, requestId) {
  const { data } = await sb.from('request_files').select('id, name, size, status, created_at, uploaded_at').eq('request_id', requestId).neq('status', 'deleted').order('created_at', { ascending: true });
  return data || [];
}

export async function onRequestPost(context) {
  useEnv(context);
  let body = {};
  try { body = await context.request.json(); } catch { /* 아래에서 걸러짐 */ }
  const sb = getServiceClient();
  if (!sb) return reply(503, { ok: false, message: '서버 설정이 아직 되어 있지 않습니다. 관리자에게 문의해 주세요.' });
  const action = body?.action;
  if (!['lookup', 'sign', 'complete'].includes(action)) return reply(400, { ok: false, message: '요청이 올바르지 않습니다.' });

  const order = await findOrder(sb, body.orderNo, body.phone);
  if (!order) return reply(404, { ok: false, message: NOT_FOUND });
  const expiresAt = expiresOf(order);
  const expired = expiresAt.getTime() < Date.now();
  const all = await existingFiles(sb, order.id);
  const ready = all.filter((f) => f.status === 'ready');

  if (action === 'lookup') {
    const d = order.detail || {};
    return reply(200, {
      ok: true,
      order: {
        orderNo: order.order_no, status: order.status, createdAt: order.created_at, expiresAt: expiresAt.toISOString(), expired,
        title: order.kind === 'product' ? `${order.product_name || ''}${order.qty ? ' ' + Number(order.qty).toLocaleString('ko-KR') : ''}` : `맞춤 주문${d.item ? ' · ' + d.item : ''}`,
      },
      files: ready.map((f) => ({ id: f.id, name: f.name, size: Number(f.size), uploadedAt: f.uploaded_at })),
      limits: { maxFiles: MAX_FILES, maxFileBytes: MAX_FILE_BYTES, maxTotalBytes: MAX_TOTAL_BYTES },
    });
  }

  if (expired) return reply(410, { ok: false, message: `접수 후 ${KEEP_DAYS}일이 지나 파일을 올릴 수 없습니다. 담당자에게 문의해 주세요.` });

  if (action === 'sign') {
    const files = Array.isArray(body.files) ? body.files : [];
    // 올리다 만 "대기" 파일은 1시간이 지나면 세지 않습니다(재시도를 막지 않기 위해)
    const live = all.filter((f) => f.status === 'ready' || Date.now() - new Date(f.created_at).getTime() < 3600000);
    const err = checkFiles(files, { count: live.length, bytes: live.reduce((a, f) => a + Number(f.size), 0) });
    if (err) return reply(400, { ok: false, message: err });
    const out = [];
    for (const f of files) {
      const id = crypto.randomUUID();
      const ext = extOf(f.name);
      const path = `${order.id}/${id}.${ext}`;
      const ins = await sb.from('request_files').insert({ id, request_id: order.id, path, name: cleanName(f.name), ext, size: Math.round(Number(f.size)), status: 'pending', expires_at: expiresAt.toISOString() });
      if (ins.error) return reply(500, { ok: false, message: '파일 정보를 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.' });
      const { data, error } = await sb.storage.from(BUCKET).createSignedUploadUrl(path);
      if (error || !data?.token) {
        await sb.from('request_files').delete().eq('id', id);
        return reply(500, { ok: false, message: '업로드 주소를 만들지 못했습니다. 잠시 후 다시 시도해 주세요.' });
      }
      out.push({ id, path, token: data.token, name: cleanName(f.name) });
    }
    return reply(200, { ok: true, uploads: out });
  }

  // complete
  const ids = Array.isArray(body.ids) ? body.ids.filter((x) => typeof x === 'string').slice(0, MAX_FILES) : [];
  const results = [];
  for (const id of ids) {
    const row = all.find((f) => f.id === id);
    if (!row) { results.push({ id, ok: false }); continue; }
    if (row.status === 'ready') { results.push({ id, ok: true }); continue; }
    const { data: full } = await sb.from('request_files').select('path, ext').eq('id', id).maybeSingle();
    const dir = String(full?.path || '').split('/')[0];
    const { data: list } = await sb.storage.from(BUCKET).list(dir, { search: id, limit: 5 });
    const obj = (list || []).find((o) => o.name === `${id}.${full?.ext}`);
    const size = Number(obj?.metadata?.size);
    if (!obj || !Number.isFinite(size) || size <= 0 || size > MAX_FILE_BYTES) { results.push({ id, ok: false }); continue; }
    const up = await sb.from('request_files').update({ status: 'ready', size, uploaded_at: new Date().toISOString() }).eq('id', id).eq('status', 'pending').select('id');
    results.push({ id, ok: !up.error });
  }
  return reply(200, { ok: true, results });
}
export const onRequest = () => notAllowed('POST');
