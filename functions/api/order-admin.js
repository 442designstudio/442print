import { getServiceClient } from '../../lib/supabaseServer.js';
import { json as reply, notAllowed, useEnv } from '../_lib/http.js';
import { userOf, isAdmin } from '../_lib/auth.js';
import { BUCKET } from '../../lib/orderFilesShared.js';

// 관리자용 파일 서버(로그인한 관리자만). 저장 공간 접근 권한을 손님·브라우저에 주지 않고 여기서만 씁니다.
//  url     : 파일 내려받기용 2분짜리 주소
//  delete  : 파일 하나 삭제
//  purge   : 요청 하나의 모든 파일 삭제(요청을 지우기 전에 부름)
//  cleanup : 보관 기간(접수 후 90일)이 지난 파일, 올리다 만 파일(1일 지남)을 삭제
async function removeRows(sb, rows) {
  if (rows.length === 0) return 0;
  const paths = rows.map((r) => r.path);
  const { error } = await sb.storage.from(BUCKET).remove(paths);
  if (error) return -1;
  await sb.from('request_files').update({ status: 'deleted', deleted_at: new Date().toISOString() }).in('id', rows.map((r) => r.id));
  return rows.length;
}

export async function onRequestPost(context) {
  useEnv(context);
  let body = {};
  try { body = await context.request.json(); } catch { /* 아래에서 걸러짐 */ }
  const sb = getServiceClient();
  if (!sb) return reply(503, { ok: false, message: '서버 설정이 아직 되어 있지 않습니다.' });
  const user = await userOf(context.request, sb);
  if (!user) return reply(401, { ok: false, message: '로그인이 필요합니다.' });
  if (!(await isAdmin(sb, user.id))) return reply(403, { ok: false, message: '관리자만 사용할 수 있습니다.' });

  const action = body?.action;
  if (action === 'url') {
    const { data: f } = await sb.from('request_files').select('path, name, status').eq('id', String(body.fileId || '')).maybeSingle();
    if (!f || f.status !== 'ready') return reply(404, { ok: false, message: '파일을 찾을 수 없습니다.' });
    const { data, error } = await sb.storage.from(BUCKET).createSignedUrl(f.path, 120, { download: f.name });
    if (error || !data?.signedUrl) return reply(500, { ok: false, message: '내려받기 주소를 만들지 못했습니다.' });
    return reply(200, { ok: true, url: data.signedUrl, name: f.name });
  }
  if (action === 'delete') {
    const { data: f } = await sb.from('request_files').select('id, path, status').eq('id', String(body.fileId || '')).maybeSingle();
    if (!f || f.status === 'deleted') return reply(404, { ok: false, message: '파일을 찾을 수 없습니다.' });
    const n = await removeRows(sb, [f]);
    return n < 0 ? reply(500, { ok: false, message: '파일을 삭제하지 못했습니다.' }) : reply(200, { ok: true, deleted: n });
  }
  if (action === 'purge') {
    const { data } = await sb.from('request_files').select('id, path').eq('request_id', Number(body.requestId)).neq('status', 'deleted');
    const n = await removeRows(sb, data || []);
    return n < 0 ? reply(500, { ok: false, message: '파일을 삭제하지 못했습니다.' }) : reply(200, { ok: true, deleted: n });
  }
  if (action === 'cleanup') {
    const nowIso = new Date().toISOString();
    const stale = new Date(Date.now() - 86400000).toISOString();
    const { data: expired } = await sb.from('request_files').select('id, path').lt('expires_at', nowIso).neq('status', 'deleted').limit(200);
    const { data: orphan } = await sb.from('request_files').select('id, path').eq('status', 'pending').lt('created_at', stale).limit(200);
    const rows = [...(expired || []), ...(orphan || []).filter((o) => !(expired || []).some((e) => e.id === o.id))];
    const n = await removeRows(sb, rows);
    return n < 0 ? reply(500, { ok: false, message: '파일을 정리하지 못했습니다.' }) : reply(200, { ok: true, deleted: n });
  }
  return reply(400, { ok: false, message: '요청이 올바르지 않습니다.' });
}
export const onRequest = () => notAllowed('POST');
