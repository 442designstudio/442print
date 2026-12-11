// 로그인한 관리자 확인(Authorization: Bearer 로그인토큰). notify.js 와 같은 방식입니다.
export async function userOf(req, sb) {
  const m = /^Bearer (.+)$/.exec(req.headers.get('authorization') || '');
  if (!m) return null;
  const { data, error } = await sb.auth.getUser(m[1]);
  return error || !data?.user ? null : data.user;
}
export async function isAdmin(sb, uid) {
  const { data } = await sb.from('admin_users').select('user_id').eq('user_id', uid).maybeSingle();
  return Boolean(data);
}
