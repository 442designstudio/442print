// 관리자 알림(서버 전용). 새 견적 요청·계약금 결제 완료/실패·관리자 등록 신청이 생기면
// ① 이메일(Resend, 무료 한도 안에서) ② 카카오톡 "나에게 보내기"(무료) 로 알려 줍니다.
// - 같은 일에는 알림이 한 번만 갑니다(notification_log 의 event_key 가 중복 방지 장부 역할).
// - 채널(이메일·카카오톡)은 설정된 것만 보냅니다. 둘 다 설정이 없으면 기록만 남기고(status=off) 넘어갑니다.
// - 보내기에 실패하면 기록에 남고, 관리자 알림 화면의 [밀린 알림 다시 보내기]로 재시도합니다.

const TIMEOUT_MS = 8000;
const sig = () => AbortSignal.timeout(TIMEOUT_MS);
const cut = (s, n) => { const t = String(s ?? ''); return t.length > n ? t.slice(0, n - 1) + '…' : t; };
export const wonKo = (n) => Number(n || 0).toLocaleString('ko-KR') + '원';

// ───────── 설정 ─────────
export function notifyConfig() {
  const to = (process.env.NOTIFY_EMAIL_TO || '').split(',').map((s) => s.trim()).filter(Boolean);
  let from = (process.env.NOTIFY_EMAIL_FROM || '').trim() || 'onboarding@resend.dev';
  if (!from.includes('<')) from = `442 PRINT <${from}>`;
  return {
    emailOn: Boolean(process.env.RESEND_API_KEY && to.length),
    resendKey: process.env.RESEND_API_KEY || '',
    to, from,
    kakaoKey: (process.env.KAKAO_REST_API_KEY || '').trim(),
    kakaoSecret: (process.env.KAKAO_CLIENT_SECRET || '').trim(),
  };
}

// 알림 속 링크에 쓸 사이트 주소: NEXT_PUBLIC_SITE_URL 이 있으면 그것, 없으면 지금 접속한 주소
export function requestOrigin(req) {
  const h = req.headers;
  const host = h.get('x-forwarded-host') || h.get('host') || new URL(req.url).host;
  const proto = h.get('x-forwarded-proto') || (/^(localhost|127\.)/.test(host) ? 'http' : 'https');
  return `${proto.split(',')[0].trim()}://${host.split(',')[0].trim()}`;
}
export function siteOrigin(req) {
  const env = (process.env.NEXT_PUBLIC_SITE_URL || '').trim().replace(/\/+$/, '');
  return env || requestOrigin(req);
}

// ───────── 알림 내용 만들기 ─────────
export function requestEvent(r) {
  const who = [r.customer_name, r.company].filter(Boolean).join(' / ') || '(이름 없음)';
  const what = r.kind === 'custom' ? '맞춤 주문' : [r.product_name || '상품', r.qty ? Number(r.qty).toLocaleString('ko-KR') : ''].filter(Boolean).join(' ');
  const detail = [
    `연락처: ${r.phone || '-'}`,
    r.email ? `이메일: ${r.email}` : '',
    r.detail?.size ? `크기: ${r.detail.size}` : '',
    r.message ? `요청사항: ${cut(r.message, 400)}` : '',
  ].filter(Boolean).join('\n');
  return {
    key: `request:${r.id}`, type: 'request',
    title: `새 견적 요청 #${r.id}`,
    body: `${who} · ${what}${r.wants_deposit ? ' · 계약금 선결제 희망' : ''}`,
    detail, link: '/admin/requests/',
  };
}

export function paymentPaidEvent(p) {
  return {
    key: `pay_paid:${p.id}`, type: 'payment_paid',
    title: '계약금 결제 완료',
    body: `${p.customer_name || '(받는 분 없음)'} · ${p.order_name} · ${wonKo(p.amount)}${p.method ? ' · ' + p.method : ''}`,
    detail: `주문번호: ${p.order_id}\n견적서 번호: ${String(p.quote_id).padStart(4, '0')}\n견적 합계: ${wonKo(p.quote_total)}`,
    link: '/admin/payments/',
  };
}

export function paymentFailedEvent(p, paymentKey, why) {
  return {
    key: `pay_failed:${p.id}:${String(paymentKey || '').slice(-10)}`, type: 'payment_failed',
    title: '계약금 결제 실패·확인 필요',
    body: `${p.customer_name || '(받는 분 없음)'} · ${p.order_name} · ${wonKo(p.amount)}`,
    detail: `사유: ${cut(why, 300)}\n주문번호: ${p.order_id}`,
    link: '/admin/payments/',
  };
}

export function adminRequestEvent(r) {
  return {
    key: `admin_req:${r.user_id}`, type: 'admin_request',
    title: '새 관리자 등록 신청',
    body: `${r.name || '(이름 없음)'} · ${r.email || '(이메일 없음)'}`,
    detail: '모르는 사람이면 승인하지 말고 거절해 주세요.',
    link: '/admin/admins/',
  };
}

export function testEvent() {
  return {
    key: `test:${Date.now()}`, type: 'test',
    title: '테스트 알림',
    body: '442 PRINT 관리자 알림이 정상 연결되었습니다.',
    detail: '', link: '/admin/notifications/',
  };
}

// ───────── 이메일(Resend) ─────────
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

async function sendEmail(cfg, ev, origin, idemKey) {
  if (!cfg.emailOn) return { status: 'off' };
  const url = ev.link ? origin + ev.link : '';
  const text = [ev.title, '', ev.body, ev.detail ? `\n${ev.detail}` : '', url ? `\n열기: ${url}` : ''].join('\n').trim();
  const html = `<div style="font-family:sans-serif;line-height:1.6"><h3 style="margin:0 0 8px">${esc(ev.title)}</h3><p style="margin:0 0 8px">${esc(ev.body)}</p>`
    + (ev.detail ? `<p style="margin:0 0 8px;white-space:pre-line;color:#444">${esc(ev.detail)}</p>` : '')
    + (url ? `<p><a href="${esc(url)}">관리자 화면에서 열기</a></p>` : '') + '</div>';
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${cfg.resendKey}`, 'Content-Type': 'application/json', 'Idempotency-Key': idemKey },
      body: JSON.stringify({ from: cfg.from, to: cfg.to, subject: `[442 PRINT] ${ev.title}`, text, html }),
      cache: 'no-store', signal: sig(),
    });
    if (res.ok) return { status: 'sent' };
    const j = await res.json().catch(() => ({}));
    return { status: 'failed', error: `이메일: ${res.status} ${j.message || j.name || ''}`.trim() };
  } catch (e) {
    return { status: 'failed', error: `이메일: 연결 실패 (${e?.name || 'error'})` };
  }
}

// ───────── 카카오톡 "나에게 보내기" ─────────
async function kakaoToken(sb, cfg, forceRefresh = false) {
  const { data: t } = await sb.from('kakao_tokens').select('*').eq('id', 1).maybeSingle();
  if (!t) return { off: true };
  if (!forceRefresh && new Date(t.access_expires_at).getTime() - Date.now() > 5 * 60 * 1000) return { token: t.access_token };
  const body = new URLSearchParams({ grant_type: 'refresh_token', client_id: cfg.kakaoKey, refresh_token: t.refresh_token });
  if (cfg.kakaoSecret) body.set('client_secret', cfg.kakaoSecret);
  const res = await fetch('https://kauth.kakao.com/oauth/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8' }, body, cache: 'no-store', signal: sig(),
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok || !j.access_token) {
    throw new Error(`카카오 토큰 갱신 실패 (${j.error_code || j.error || res.status}). 관리자 알림 화면에서 카카오톡을 다시 연결해 주세요.`);
  }
  const now = Date.now();
  const row = {
    id: 1,
    access_token: j.access_token,
    refresh_token: j.refresh_token || t.refresh_token,
    access_expires_at: new Date(now + Number(j.expires_in || 3600) * 1000).toISOString(),
    refresh_expires_at: j.refresh_token ? new Date(now + Number(j.refresh_token_expires_in || 0) * 1000).toISOString() : t.refresh_expires_at,
  };
  await sb.from('kakao_tokens').upsert(row, { onConflict: 'id' });
  return { token: row.access_token };
}

async function kakaoPost(token, ev, origin) {
  const url = origin + (ev.link || '/admin/');
  const template = {
    object_type: 'text',
    text: cut(`[442 PRINT] ${ev.title}\n${ev.body}`, 200),
    link: { web_url: url, mobile_web_url: url },
    button_title: '열기',
  };
  const res = await fetch('https://kapi.kakao.com/v2/api/talk/memo/default/send', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8' },
    body: new URLSearchParams({ template_object: JSON.stringify(template) }),
    cache: 'no-store', signal: sig(),
  });
  const j = await res.json().catch(() => ({}));
  return { ok: res.ok && (j.result_code === undefined || j.result_code === 0), status: res.status, msg: j.msg || j.error_description || '' };
}

async function sendKakao(sb, cfg, ev, origin) {
  if (!cfg.kakaoKey) return { status: 'off' };
  try {
    let t = await kakaoToken(sb, cfg);
    if (t.off) return { status: 'off' };
    let r = await kakaoPost(t.token, ev, origin);
    if (!r.ok && r.status === 401) { // 토큰이 막 만료된 경우: 한 번 갱신하고 다시 시도
      t = await kakaoToken(sb, cfg, true);
      r = await kakaoPost(t.token, ev, origin);
    }
    if (r.ok) return { status: 'sent' };
    return { status: 'failed', error: `카카오톡: ${r.status} ${r.msg}`.trim() };
  } catch (e) {
    return { status: 'failed', error: `카카오톡: ${e?.message || '연결 실패'}` };
  }
}

// ───────── 보내기 + 기록 ─────────
async function deliver(sb, row, origin) {
  const cfg = notifyConfig();
  const ev = { title: row.title, body: row.body, detail: row.detail, link: row.link_path };
  const tryEmail = row.email_status !== 'sent';
  const tryKakao = row.kakao_status !== 'sent';
  const [em, kk] = await Promise.all([
    tryEmail ? sendEmail(cfg, ev, origin, `notify-${row.id}-${row.attempts}`) : { status: 'sent' },
    tryKakao ? sendKakao(sb, cfg, ev, origin) : { status: 'sent' },
  ]);
  const channels = [em.status, kk.status];
  const sentN = channels.filter((s) => s === 'sent').length;
  const failedN = channels.filter((s) => s === 'failed').length;
  const status = failedN === 0 ? (sentN > 0 ? 'sent' : 'off') : (sentN > 0 ? 'partial' : 'failed');
  const errors = [em.error, kk.error].filter(Boolean).join(' / ');
  const tried = em.status !== 'off' || kk.status !== 'off';
  const patch = {
    status, email_status: em.status, kakao_status: kk.status,
    error: errors ? cut(errors, 600) : null,
    attempts: row.attempts + (tried ? 1 : 0),
    sent_at: status === 'sent' ? new Date().toISOString() : null,
  };
  await sb.from('notification_log').update(patch).eq('id', row.id);
  return { id: row.id, ...patch };
}

// 새 일 하나를 기록하고 보냅니다. 이미 기록된 일(event_key 중복)이면 아무것도 하지 않습니다.
export async function dispatch(sb, ev, origin) {
  const { data, error } = await sb.from('notification_log')
    .upsert(
      { event_key: ev.key, event_type: ev.type, title: cut(ev.title, 200), body: cut(ev.body, 2000), detail: cut(ev.detail || '', 3000), link_path: ev.link || '' },
      { onConflict: 'event_key', ignoreDuplicates: true },
    )
    .select('*');
  if (error) throw new Error('알림 기록 실패: ' + error.message);
  if (!data || data.length === 0) return { skipped: true };
  return deliver(sb, data[0], origin);
}

// 결제 서버 코드처럼 응답 속도가 중요한 곳에서 씁니다. 오래 걸리면 기다리지 않고 넘어가며,
// 기록은 남아 있으므로 나중에 [밀린 알림 다시 보내기]로 마저 보낼 수 있습니다. 실패해도 예외를 던지지 않습니다.
export async function dispatchQuiet(sb, ev, origin, waitMs = 4000) {
  try {
    await Promise.race([dispatch(sb, ev, origin), new Promise((r) => setTimeout(r, waitMs))]);
  } catch (e) {
    console.error('[notify] 알림 실패', ev?.key, e);
  }
}

// ───────── 놓친 알림 찾아 보내기 ─────────
const DAY = 24 * 60 * 60 * 1000;
const MAX_PER_RUN = 5;

// 최근 7일 안의 견적 요청 중 아직 알림 기록이 없는 것을 보냅니다.
export async function sweepRequests(sb, origin) {
  const since = new Date(Date.now() - 7 * DAY).toISOString();
  const { data: rows, error } = await sb.from('quote_requests')
    .select('id, kind, customer_name, company, phone, email, message, product_name, qty, wants_deposit')
    .gte('created_at', since).order('created_at', { ascending: false }).limit(30);
  if (error || !rows?.length) return 0;
  const { data: logged } = await sb.from('notification_log').select('event_key').in('event_key', rows.map((r) => `request:${r.id}`));
  const seen = new Set((logged || []).map((l) => l.event_key));
  const todo = rows.filter((r) => !seen.has(`request:${r.id}`)).reverse().slice(0, MAX_PER_RUN);
  for (const r of todo) await dispatch(sb, requestEvent(r), origin);
  return todo.length;
}

// 최근 7일 안의 승인 대기 관리자 신청 중 아직 알림 기록이 없는 것을 보냅니다.
export async function sweepAdminRequests(sb, origin) {
  const since = new Date(Date.now() - 7 * DAY).toISOString();
  const { data: rows, error } = await sb.from('admin_requests')
    .select('user_id, email, name').eq('status', 'pending').gte('created_at', since).order('created_at', { ascending: false }).limit(20);
  if (error || !rows?.length) return 0;
  const { data: logged } = await sb.from('notification_log').select('event_key').in('event_key', rows.map((r) => `admin_req:${r.user_id}`));
  const seen = new Set((logged || []).map((l) => l.event_key));
  const todo = rows.filter((r) => !seen.has(`admin_req:${r.user_id}`)).slice(0, MAX_PER_RUN);
  for (const r of todo) await dispatch(sb, adminRequestEvent(r), origin);
  return todo.length;
}

// 최근 3일 안에 실패·일부 실패·채널 꺼짐·중간에 끊긴 알림을 다시 보냅니다(최대 5번 시도).
export async function retryPending(sb, origin) {
  const since = new Date(Date.now() - 3 * DAY).toISOString();
  const { data: rows, error } = await sb.from('notification_log')
    .select('*').in('status', ['failed', 'partial', 'off', 'sending']).gte('created_at', since).lt('attempts', 5)
    .order('created_at', { ascending: true }).limit(20);
  if (error || !rows?.length) return 0;
  const todo = rows.filter((r) => r.status !== 'sending' || Date.now() - new Date(r.created_at).getTime() > 2 * 60 * 1000).slice(0, MAX_PER_RUN);
  for (const r of todo) await deliver(sb, r, origin);
  return todo.length;
}

// ───────── 관리자 화면용 현재 상태 ─────────
const maskEmail = (e) => e.replace(/^(.{1,2}).*(@.*)$/, '$1***$2');

export async function notifyStatus(sb, req) {
  const cfg = notifyConfig();
  let connected = false; let refreshExpiresAt = null;
  const { data: t } = await sb.from('kakao_tokens').select('refresh_expires_at').eq('id', 1).maybeSingle();
  if (t) { connected = true; refreshExpiresAt = t.refresh_expires_at; }
  const origin = requestOrigin(req);
  return {
    email: { on: cfg.emailOn, hasKey: Boolean(cfg.resendKey), to: cfg.to.map(maskEmail), from: cfg.from },
    kakao: { hasKey: Boolean(cfg.kakaoKey), connected, refreshExpiresAt },
    redirectUri: `${origin}/api/kakao/callback/`,
    siteUrl: siteOrigin(req),
  };
}

// 카카오 로그인(연결) 주소를 만듭니다. 돌아올 주소(redirect_uri)는 카카오 개발자 사이트에 똑같이 등록되어 있어야 합니다.
export async function kakaoConnectUrl(sb, req) {
  const cfg = notifyConfig();
  if (!cfg.kakaoKey) return { error: 'KAKAO_REST_API_KEY 가 .env.local 에 없습니다.' };
  const redirectUri = `${requestOrigin(req)}/api/kakao/callback/`;
  const state = (crypto.randomUUID() + crypto.randomUUID()).replace(/-/g, '').slice(0, 48);
  await sb.from('kakao_oauth_states').delete().lt('created_at', new Date(Date.now() - 60 * 60 * 1000).toISOString());
  const { error } = await sb.from('kakao_oauth_states').insert({ state, redirect_uri: redirectUri });
  if (error) return { error: '연결 준비에 실패했습니다: ' + error.message };
  const q = new URLSearchParams({ client_id: cfg.kakaoKey, redirect_uri: redirectUri, response_type: 'code', scope: 'talk_message', state });
  return { url: `https://kauth.kakao.com/oauth/authorize?${q}`, redirectUri };
}

// 카카오가 돌려준 code 를 토큰으로 바꿔 저장합니다. 성공하면 { ok: true, origin }.
export async function kakaoFinishConnect(sb, state, code) {
  const cfg = notifyConfig();
  const { data: st } = await sb.from('kakao_oauth_states').select('*').eq('state', state).maybeSingle();
  if (!st) return { ok: false, reason: 'state' };
  await sb.from('kakao_oauth_states').delete().eq('state', state);
  const origin = new URL(st.redirect_uri).origin;
  if (Date.now() - new Date(st.created_at).getTime() > 10 * 60 * 1000) return { ok: false, reason: 'expired', origin };
  const body = new URLSearchParams({ grant_type: 'authorization_code', client_id: cfg.kakaoKey, redirect_uri: st.redirect_uri, code });
  if (cfg.kakaoSecret) body.set('client_secret', cfg.kakaoSecret);
  let j = {}; let ok = false;
  try {
    const res = await fetch('https://kauth.kakao.com/oauth/token', {
      method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8' }, body, cache: 'no-store', signal: sig(),
    });
    j = await res.json().catch(() => ({}));
    ok = res.ok && Boolean(j.access_token) && Boolean(j.refresh_token);
  } catch { return { ok: false, reason: 'network', origin }; }
  if (!ok) return { ok: false, reason: String(j.error_code || j.error || 'token'), origin };
  const now = Date.now();
  const { error } = await sb.from('kakao_tokens').upsert({
    id: 1,
    access_token: j.access_token,
    refresh_token: j.refresh_token,
    access_expires_at: new Date(now + Number(j.expires_in || 3600) * 1000).toISOString(),
    refresh_expires_at: new Date(now + Number(j.refresh_token_expires_in || 0) * 1000).toISOString(),
  }, { onConflict: 'id' });
  if (error) return { ok: false, reason: 'save', origin };
  return { ok: true, origin };
}
