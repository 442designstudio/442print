import { getServiceClient } from '../../../lib/supabaseServer.js';
import { kakaoFinishConnect, requestOrigin } from '../../../lib/notify.js';
import { redirect, notAllowed, useEnv } from '../../_lib/http.js';

// 카카오 로그인(동의) 후 카카오가 돌아오는 주소. 관리자 알림 화면에서 시작한 연결만 처리합니다(1회용 state 확인).
export async function onRequestGet(context) {
  useEnv(context);
  const req = context.request;
  const u = new URL(req.url);
  const code = u.searchParams.get('code');
  const state = u.searchParams.get('state');
  const back = (origin, q) => redirect(`${origin}/admin/notifications/?${q}`);
  const fallback = requestOrigin(req);

  const sb = getServiceClient();
  if (!sb || !state) return back(fallback, 'kakao=fail&why=setup');
  if (u.searchParams.get('error') || !code) {
    // 동의 화면에서 취소한 경우: 확인 값만 지우고 돌아갑니다.
    await sb.from('kakao_oauth_states').delete().eq('state', state);
    return back(fallback, 'kakao=fail&why=cancel');
  }
  const r = await kakaoFinishConnect(sb, state, code);
  if (r.ok) return back(r.origin, 'kakao=ok');
  return back(r.origin || fallback, `kakao=fail&why=${encodeURIComponent(r.reason || 'unknown')}`);
}
export const onRequest = () => notAllowed('GET');
