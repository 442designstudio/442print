import { NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/supabaseServer';
import {
  siteOrigin, dispatch, testEvent, sweepRequests, sweepAdminRequests, retryPending, notifyStatus, kakaoConnectUrl,
} from '@/lib/notify';

export const dynamic = 'force-dynamic';
const H = { 'Cache-Control': 'no-store' };
const reply = (status, body) => NextResponse.json(body, { status, headers: H });

// 로그인한 사용자 확인(Authorization: Bearer 로그인토큰)
async function userOf(req, sb) {
  const m = /^Bearer (.+)$/.exec(req.headers.get('authorization') || '');
  if (!m) return null;
  const { data, error } = await sb.auth.getUser(m[1]);
  return error || !data?.user ? null : data.user;
}
async function isAdmin(sb, uid) {
  const { data } = await sb.from('admin_users').select('user_id').eq('user_id', uid).maybeSingle();
  return Boolean(data);
}

// 알림 서버. 종류(type)별로 누가 부를 수 있는지가 다릅니다.
//  requests        : 누구나(손님 접수 직후). 새로 알릴 요청이 실제로 있을 때만 보내고, 같은 요청은 한 번만 알립니다.
//  admin_requests  : 로그인한 사용자(관리자 등록 신청 직후). 위와 같은 방식.
//  sweep/test/retry/status/kakao_connect : 관리자만.
export async function POST(req) {
  let body = {};
  try { body = await req.json(); } catch { /* 빈 요청은 아래에서 걸러짐 */ }
  const type = body?.type;
  const sb = getServiceClient();
  if (!sb) return reply(503, { ok: false, message: '서버 설정(SUPABASE_SERVICE_ROLE_KEY)이 없습니다.' });
  const origin = siteOrigin(req);

  try {
    if (type === 'requests') {
      await sweepRequests(sb, origin);
      return reply(200, { ok: true });
    }
    const user = await userOf(req, sb);
    if (!user) return reply(401, { ok: false, message: '로그인이 필요합니다.' });

    if (type === 'admin_requests') {
      await sweepAdminRequests(sb, origin);
      return reply(200, { ok: true });
    }
    if (!(await isAdmin(sb, user.id))) return reply(403, { ok: false, message: '관리자만 사용할 수 있습니다.' });

    if (type === 'status') return reply(200, { ok: true, ...(await notifyStatus(sb, req)) });
    if (type === 'kakao_connect') {
      const r = await kakaoConnectUrl(sb, req);
      return r.error ? reply(400, { ok: false, message: r.error }) : reply(200, { ok: true, ...r });
    }
    if (type === 'test') {
      const r = await dispatch(sb, testEvent(), origin);
      return reply(200, { ok: true, result: r });
    }
    if (type === 'sweep') {
      const a = await sweepRequests(sb, origin);
      const b = await sweepAdminRequests(sb, origin);
      const c = await retryPending(sb, origin);
      return reply(200, { ok: true, newRequests: a, newAdminRequests: b, retried: c });
    }
    if (type === 'retry') {
      const c = await retryPending(sb, origin);
      return reply(200, { ok: true, retried: c });
    }
    return reply(400, { ok: false, message: '알 수 없는 요청입니다.' });
  } catch (e) {
    console.error('[notify]', type, e);
    return reply(500, { ok: false, message: '알림 처리 중 문제가 생겼습니다.' });
  }
}
