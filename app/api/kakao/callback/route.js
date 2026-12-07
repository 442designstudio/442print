import { NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/supabaseServer';
import { kakaoFinishConnect, requestOrigin } from '@/lib/notify';

export const dynamic = 'force-dynamic';

// 카카오 로그인(동의) 후 카카오가 돌아오는 주소. 관리자 알림 화면에서 시작한 연결만 처리합니다(1회용 state 확인).
export async function GET(req) {
  const u = new URL(req.url);
  const code = u.searchParams.get('code');
  const state = u.searchParams.get('state');
  const back = (origin, q) => NextResponse.redirect(`${origin}/admin/notifications/?${q}`, { headers: { 'Cache-Control': 'no-store' } });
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
