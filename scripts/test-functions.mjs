// npm run test:functions — 사이트(out/)와 서버 함수(functions/api)를 로컬 Cloudflare Pages 환경(wrangler pages dev)에서 실제로 켜고,
// 가짜 Supabase·토스·Resend·카카오 서버(이 파일 안)를 연결해 경로·결제 검증·알림·카카오 연결을 자동 시험합니다.
// 사전 조건: npm run build 로 out/ 이 있어야 합니다. 진짜 키·진짜 서버는 쓰지 않고, 가짜 비밀 값은 시험이 끝나면 .dev.vars 와 함께 지워집니다.
import http from 'node:http';
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';

const MOCK = 8790, SITE = 8788, M = `http://127.0.0.1:${MOCK}`, S = `http://127.0.0.1:${SITE}`;
const SECRET = { toss: 'test_sk_FAKE', service: 'sb_secret_FAKE', resend: 're_FAKE', kakaoSecret: 'kakao_secret_FAKE' };
const U = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const now = () => new Date().toISOString();

// ───────── 가짜 서버 ─────────
let db, calls, storage;
function resetDb() {
  const pay = (n, o = {}) => ({ id: n, token: U(n), quote_id: 1, order_id: `ORD-${n}`, order_name: '명함 계약금', amount: 50000, quote_total: 165000, rate: 30, status: 'ready', customer_name: '김손님', customer_email: 'c@example.com', method: null, approved_at: null, receipt_url: null, payment_key: null, fail_message: null, ...o });
  db = {
    quote_payments: [pay(1), pay(2, { status: 'paid', payment_key: 'pk_done' }), pay(3, { status: 'canceled' }), pay(4), pay(5), pay(6), pay(7)],
    quotes: [{ id: 1, customer: { name: '김손님' }, meta: { me: '442 PRINT' }, items: [{ name: '명함', spec: '아트지, 단면', qty: 500, price: 300 }] }],
    quote_requests: [{ id: 11, kind: 'product', customer_name: '이고객', company: '', phone: '010-1111-2222', email: '', message: '문의', product_name: '명함', qty: 500, wants_deposit: false, detail: {}, created_at: now() }],
    request_files: [], admin_requests: [], admin_users: [{ user_id: 'admin-1' }], notification_log: [],
    kakao_tokens: [{ id: 1, access_token: 'kakao_access', refresh_token: 'kakao_refresh', access_expires_at: new Date(Date.now() + 3600e3).toISOString(), refresh_expires_at: new Date(Date.now() + 86400e3 * 30).toISOString() }],
    kakao_oauth_states: [],
  };
  calls = { toss: [], resend: [], kakaoSend: [], kakaoToken: [], removed: [], turnstile: [], tsDown: false };
  storage = { tokens: {}, objects: {} };
}
const matchRow = (row, q) => {
  for (const [k, v] of q) {
    if (['select', 'order', 'limit', 'on_conflict', 'columns'].includes(k)) continue;
    const [op, ...rest] = v.split('.'); const val = rest.join('.'); const cell = row[k];
    if (op === 'eq' && String(cell) !== val) return false;
    if (op === 'neq' && String(cell) === val) return false;
    if (op === 'gte' && !(String(cell) >= val)) return false;
    if (op === 'lt' && !(Number(cell) < Number(val) || (Number.isNaN(Number(val)) && String(cell) < val))) return false;
    if (op === 'in') { const list = val.replace(/^\(|\)$/g, '').split(',').map((x) => x.replace(/^"|"$/g, '')); if (!list.includes(String(cell))) return false; }
  }
  return true;
};
const send = (res, status, body, headers = {}) => { res.writeHead(status, { 'Content-Type': 'application/json', ...headers }); res.end(body === undefined ? '' : JSON.stringify(body)); };
const readBody = (req) => new Promise((r) => { let b = ''; req.on('data', (c) => (b += c)); req.on('end', () => r(b)); });

const mock = http.createServer(async (req, res) => {
  const u = new URL(req.url, M); const raw = await readBody(req); const body = raw ? (() => { try { return JSON.parse(raw); } catch { return raw; } })() : null;
  const p = u.pathname;
  if (p === '/auth/v1/user') {
    const t = /^Bearer (.+)$/.exec(req.headers.authorization || '')?.[1];
    const id = { 'admin-token': 'admin-1', 'user-token': 'user-2' }[t];
    return id ? send(res, 200, { id, email: `${id}@example.com` }) : send(res, 401, { message: 'invalid JWT' });
  }
  if (p === '/v1/payments/confirm') {
    calls.toss.push({ auth: req.headers.authorization, idem: req.headers['idempotency-key'], body });
    const k = body.paymentKey;
    if (k === 'pk_reject') return send(res, 400, { code: 'REJECT_CARD_COMPANY', message: '카드사에서 거절했습니다.' });
    const total = k === 'pk_badtotal' ? body.amount + 1000 : body.amount;
    return send(res, 200, { status: 'DONE', orderId: body.orderId, totalAmount: total, method: '카드', approvedAt: now(), receipt: { url: 'https://receipt.example/1' } });
  }
  if (p === '/turnstile/v0/siteverify') {
    const f = Object.fromEntries(new URLSearchParams(raw)); calls.turnstile.push(f);
    if (calls.tsDown) { res.writeHead(500); return res.end('down'); }
    return send(res, 200, { success: f.response === 'good-token' && f.secret === 'ts_secret_FAKE' });
  }
  if (p === '/emails') { calls.resend.push({ auth: req.headers.authorization, body }); return send(res, 200, { id: 'em_1' }); }
  if (p === '/v2/api/talk/memo/default/send') { calls.kakaoSend.push({ auth: req.headers.authorization }); return send(res, 200, { result_code: 0 }); }
  if (p === '/oauth/token') {
    const f = new URLSearchParams(raw); calls.kakaoToken.push(Object.fromEntries(f));
    if (f.get('code') === 'bad') return send(res, 400, { error: 'invalid_grant', error_code: 'KOE320' });
    return send(res, 200, { access_token: 'new_access', refresh_token: 'new_refresh', expires_in: 3600, refresh_token_expires_in: 5184000 });
  }
  // 가짜 저장 공간(Supabase Storage)
  let sm;
  if ((sm = /^\/storage\/v1\/object\/upload\/sign\/order-files\/(.+)$/.exec(p))) {
    const path = decodeURIComponent(sm[1]);
    if (req.method === 'POST') { storage.tokens[path] = 'tok_ok'; return send(res, 200, { url: `/object/upload/sign/order-files/${sm[1]}?token=tok_ok` }); }
    if (req.method === 'PUT') { if (u.searchParams.get('token') !== 'tok_ok') return send(res, 401, { message: 'bad token' }); storage.objects[path] = { size: Buffer.byteLength(raw || 'x') || 1 }; return send(res, 200, { Key: 'order-files/' + path }); }
  }
  if (p === '/storage/v1/object/list/order-files' && req.method === 'POST') {
    const list = Object.keys(storage.objects).filter((k) => k.startsWith(body.prefix + '/') && k.includes(body.search || '')).map((k) => ({ name: k.slice(body.prefix.length + 1), metadata: { size: storage.objects[k].size } }));
    return send(res, 200, list);
  }
  if ((sm = /^\/storage\/v1\/object\/sign\/order-files\/(.+)$/.exec(p)) && req.method === 'POST') return send(res, 200, { signedURL: `/object/sign/order-files/${sm[1]}?token=dl` });
  if (p === '/storage/v1/object/order-files' && req.method === 'DELETE') { (body.prefixes || []).forEach((k) => { delete storage.objects[k]; }); calls.removed.push(...(body.prefixes || [])); return send(res, 200, []); }
  const m = /^\/rest\/v1\/([a-z_]+)$/.exec(p);
  if (!m) return send(res, 404, { message: 'mock: ' + p });
  const t = m[1]; const rows = (db[t] = db[t] || []); const q = [...u.searchParams.entries()];
  const wantObj = /pgrst\.object/.test(req.headers.accept || '');
  const out = (list, status = 200) => {
    if (wantObj) return list.length === 1 ? send(res, status, list[0]) : send(res, 406, { code: 'PGRST116', details: `The result contains ${list.length} rows`, hint: null, message: 'JSON object requested, multiple (or no) rows returned' });
    return send(res, status, list);
  };
  const rep = /return=representation/.test(req.headers.prefer || '');
  if (req.method === 'GET') {
    let list = rows.filter((r) => matchRow(r, q));
    const ord = u.searchParams.get('order'); if (ord) { const [c, d] = ord.split('.'); list = [...list].sort((a, b) => (String(a[c]) < String(b[c]) ? -1 : 1) * (d === 'desc' ? -1 : 1)); }
    const lim = Number(u.searchParams.get('limit')); if (lim) list = list.slice(0, lim);
    return out(list);
  }
  if (req.method === 'POST') {
    const ign = /ignore-duplicates/.test(req.headers.prefer || ''); const oc = u.searchParams.get('on_conflict');
    const added = [];
    for (const r of [].concat(body)) {
      if (oc && rows.some((x) => x[oc] === r[oc])) { if (ign) continue; Object.assign(rows.find((x) => x[oc] === r[oc]), r); added.push(rows.find((x) => x[oc] === r[oc])); continue; }
      const row = { id: r.id || (rows.reduce((a, x) => Math.max(a, Number(x.id) || 0), 100) + 1), created_at: now(), attempts: 0, status: 'sending', email_status: 'pending', kakao_status: 'pending', ...r };
      rows.push(row); added.push(row);
    }
    return rep ? out(added, 201) : send(res, 201);
  }
  if (req.method === 'PATCH') {
    let list = rows.filter((r) => matchRow(r, q));
    if (t === 'quote_payments' && body.status === 'paid' && list.some((r) => r.id === 6)) list = []; // 시험용: 승인 후 DB 기록 실패 상황
    list.forEach((r) => Object.assign(r, body));
    return rep ? out(list) : send(res, 204);
  }
  if (req.method === 'DELETE') { const list = rows.filter((r) => matchRow(r, q)); db[t] = rows.filter((r) => !list.includes(r)); return rep ? out(list) : send(res, 204); }
  return send(res, 405, {});
});

// ───────── wrangler 실행 ─────────
let wr, logBuf = '';
const devVars = (extra = {}) => Object.entries({
  NEXT_PUBLIC_SUPABASE_URL: M, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'pk_FAKE', SUPABASE_SERVICE_ROLE_KEY: SECRET.service,
  TOSS_SECRET_KEY: SECRET.toss, RESEND_API_KEY: SECRET.resend, NOTIFY_EMAIL_TO: 'owner@example.com', NOTIFY_EMAIL_FROM: 'noreply@example.com',
  KAKAO_REST_API_KEY: 'kakao_rest_FAKE', KAKAO_CLIENT_SECRET: SECRET.kakaoSecret,
  TOSS_API_BASE: M, TURNSTILE_API_BASE: M, RESEND_API_BASE: M, KAKAO_API_BASE: M, KAKAO_AUTH_BASE: M, ...extra,
}).filter(([, v]) => v !== null).map(([k, v]) => `${k}=${v}`).join('\n') + '\n';
async function startSite(extra) {
  try { await fetch(S + '/', { signal: AbortSignal.timeout(800) }); throw new Error(`포트 ${SITE} 를 다른 프로그램이 쓰고 있습니다. 끄고 다시 실행해 주세요.`); } catch (e) { if (/포트/.test(e.message)) throw e; }
  writeFileSync('.dev.vars', devVars(extra));
  logBuf = '';
  wr = spawn('npx', ['wrangler', 'pages', 'dev', 'out', '--port', String(SITE), '--ip', '127.0.0.1', '--show-interactive-dev-session=false'], { stdio: ['ignore', 'pipe', 'pipe'], shell: process.platform === 'win32', detached: process.platform !== 'win32' });
  wr.stdout.on('data', (d) => (logBuf += d)); wr.stderr.on('data', (d) => (logBuf += d));
  for (let i = 0; i < 90; i++) { try { const r = await fetch(S + '/', { redirect: 'manual' }); if (r.status === 200) return; } catch { /* 아직 준비 중 */ } await new Promise((r) => setTimeout(r, 1000)); }
  throw new Error('wrangler pages dev 가 시작되지 않았습니다.\n' + logBuf.slice(-1500));
}
const stopSite = async () => {
  if (!wr) return;
  const pid = wr.pid; wr = null;
  try {
    if (process.platform === 'win32') spawn('taskkill', ['/pid', String(pid), '/T', '/F'], { stdio: 'ignore' });
    else process.kill(-pid, 'SIGKILL'); // wrangler 와 그 아래 workerd 를 함께 끝냅니다
  } catch { /* 이미 종료 */ }
  for (let i = 0; i < 20; i++) { try { await fetch(S + '/', { signal: AbortSignal.timeout(500) }); await new Promise((r) => setTimeout(r, 500)); } catch { return; } }
  throw new Error('이전 wrangler 가 종료되지 않았습니다. 작업 관리자에서 workerd 를 끝내고 다시 실행해 주세요.');
};

// ───────── 시험 도우미 ─────────
let pass = 0; const fails = [];
const ok = (name, cond, extra = '') => { if (cond) { pass++; console.log('  ✓', name); } else { fails.push(name); console.log('  ✗', name, extra); } };
const api = async (path, init = {}) => { const r = await fetch(S + path, { redirect: 'manual', ...init }); const text = await r.text(); let j = null; try { j = JSON.parse(text); } catch { /* html 등 */ } return { r, text, j, status: r.status }; };
const post = (path, body, headers = {}) => api(path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const bearer = (t) => ({ Authorization: `Bearer ${t}` });

async function main() {
  if (!existsSync('out/index.html')) throw new Error('out/ 이 없습니다. 먼저 npm run build 를 실행해 주세요.');
  await new Promise((r) => mock.listen(MOCK, '127.0.0.1', r));
  resetDb();
  await startSite();
  try {
    console.log('\n[1] 화면 경로');
    const file = (p) => readFileSync(p, 'utf8');
    for (const p of ['/', '/custom/', '/design/', '/terms/', '/refund/', '/privacy/', '/install/', '/admin/', '/admin/products/', '/admin/payments/']) { const x = await api(p); ok(`GET ${p} → 200`, x.status === 200 && /<html/i.test(x.text), x.status); }
    const p1 = await api('/p/flyer/'); ok('/p/flyer/ → 상품 틀 화면(주소 유지, 200)', p1.status === 200 && p1.text === file('out/p/_/index.html'), p1.status);
    const p1b = await api('/p/some-new-product/'); ok('/p/<새 상품주소>/ 도 틀 화면 200', p1b.status === 200 && p1b.text === file('out/p/_/index.html'));
    const tk = U(1);
    const a = await api(`/pay/${tk}/`); ok('/pay/<토큰>/ → 결제 틀 화면', a.status === 200 && a.text === file('out/pay/_/index.html'), a.status);
    const b = await api(`/pay/${tk}/success/?paymentKey=x&orderId=y&amount=1`); ok('/pay/<토큰>/success/?쿼리 → 성공 틀 화면', b.status === 200 && b.text === file('out/pay/_/success/index.html'), b.status);
    const c = await api(`/pay/${tk}/fail/?code=1&message=m`); ok('/pay/<토큰>/fail/?쿼리 → 실패 틀 화면', c.status === 200 && c.text === file('out/pay/_/fail/index.html'), c.status);
    ok('세 결제 화면의 내용이 서로 다름', a.text !== b.text && b.text !== c.text);
    const img = await api('/works/flyer.jpg'); ok('상품 사진 /works/flyer.jpg → 200 이미지', img.status === 200 && /image\/jpeg/.test(img.r.headers.get('content-type') || ''));
    ok('로고·manifest·sw 응답', (await api('/logo.png')).status === 200 && (await api('/manifest.webmanifest')).status === 200 && (await api('/sw.js')).status === 200);
    ok('검색 노출 차단 헤더(X-Robots-Tag)', /noindex/.test(p1.r.headers.get('x-robots-tag') || ''), p1.r.headers.get('x-robots-tag'));
    ok('없는 주소는 404', (await api('/nothing-here/')).status === 404);

    console.log('\n[2] /api/pay-info');
    let x = await api(`/api/pay-info/not-a-uuid/`); ok('잘못된 토큰 → 404', x.status === 404 && x.j?.ok === false);
    x = await api(`/api/pay-info/${U(999)}/`); ok('없는 토큰 → 404', x.status === 404);
    x = await api(`/api/pay-info/${U(1)}/`); ok('올바른 토큰(끝 슬래시 있음) → 200', x.status === 200 && x.j?.ok && x.j.payment.amount === 50000 && x.j.payment.balance === 115000, x.text.slice(0, 200));
    x = await api(`/api/pay-info/${U(1)}`); ok('끝 슬래시 없이도 → 200', x.status === 200 && x.j?.ok);
    ok('캐시 금지 헤더', /no-store/.test(x.r.headers.get('cache-control') || ''));
    ok('결제 키·내부 번호·토큰이 응답에 없음', !/payment_key|pk_done|quote_id|"token"|SUPABASE|sb_secret/.test(x.text), x.text);
    x = await post(`/api/pay-info/${U(1)}/`, {}); ok('POST → 405', x.status === 405);

    console.log('\n[3] /api/pay-confirm (토스 결제 검증)');
    const conf = (n, o = {}) => post('/api/pay-confirm/', { token: U(n), orderId: `ORD-${n}`, paymentKey: `pk_ok_${n}`, amount: 50000, ...o });
    x = await post('/api/pay-confirm/', { token: 'bad' }); ok('잘못된 요청 → 400', x.status === 400);
    x = await api('/api/pay-confirm/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{{' }); ok('깨진 JSON → 400', x.status === 400);
    x = await api('/api/pay-confirm/'); ok('GET → 405', x.status === 405);
    x = await conf(1, { orderId: 'ORD-WRONG' }); ok('주문번호 불일치 → 404, 토스 호출 없음', x.status === 404 && calls.toss.length === 0);
    x = await conf(1, { amount: 1000 }); ok('클라이언트 금액 변조(DB와 다름) → 400, 토스 호출 없음', x.status === 400 && calls.toss.length === 0, x.text);
    x = await conf(3); ok('취소된 링크 → 409, 토스 호출 없음', x.status === 409 && calls.toss.length === 0);
    x = await conf(2, { paymentKey: 'pk_other' }); ok('이미 결제된 건에 다른 결제키 → 409', x.status === 409 && calls.toss.length === 0);
    x = await conf(2, { paymentKey: 'pk_done' }); ok('이미 결제된 건에 같은 결제키(새로고침) → 200 already, 토스 재호출 없음', x.status === 200 && x.j.already === true && calls.toss.length === 0);

    x = await conf(1);
    const row1 = db.quote_payments.find((r) => r.id === 1);
    ok('정상 결제 → 200', x.status === 200 && x.j?.ok && x.j.payment.amount === 50000, x.text);
    ok('DB 기록: paid·결제키·방식·영수증', row1.status === 'paid' && row1.payment_key === 'pk_ok_1' && row1.method === '카드' && row1.receipt_url);
    const tc = calls.toss[0];
    ok('토스 호출: 비밀키는 서버 Basic 인증, 금액은 DB 값, 멱등키 포함', tc && tc.auth === 'Basic ' + Buffer.from(SECRET.toss + ':').toString('base64') && tc.body.amount === 50000 && tc.idem === 'ORD-1:pk_ok_1', JSON.stringify(tc));
    ok('결제 완료 알림: 이메일·카카오톡 각 1회, 기록 sent', calls.resend.length === 1 && calls.kakaoSend.length === 1 && db.notification_log.some((n) => n.event_key === 'pay_paid:1' && n.status === 'sent'), JSON.stringify(db.notification_log));
    x = await conf(1); ok('같은 결제 재요청 → already, 토스 1회만 호출·알림 중복 없음', x.status === 200 && x.j.already === true && calls.toss.length === 1 && calls.resend.length === 1);

    x = await conf(4, { paymentKey: 'pk_reject' }); const r4 = db.quote_payments.find((r) => r.id === 4);
    ok('토스 승인 거절 → 400, DB failed·사유 기록', x.status === 400 && r4.status === 'failed' && /REJECT/.test(r4.fail_message || ''), x.text);
    ok('결제 실패 알림 기록', db.notification_log.some((n) => n.event_key.startsWith('pay_failed:4')));
    x = await conf(5, { paymentKey: 'pk_badtotal' }); const r5 = db.quote_payments.find((r) => r.id === 5);
    ok('승인 결과 금액 불일치 → 500, paid 로 기록하지 않음(failed)', x.status === 500 && r5.status === 'failed' && !r5.approved_at, x.text);
    x = await conf(6); ok('승인 후 DB 기록 실패 → 500, 주문번호 안내', x.status === 500 && /ORD-6/.test(x.j?.message || ''), x.text);
    ok('응답 어디에도 비밀 키 없음', ![x.text].some((t) => t.includes(SECRET.toss) || t.includes(SECRET.service)));

    console.log('\n[4] /api/notify');
    resetDb();
    x = await post('/api/notify/', { type: 'requests' }); ok('requests(누구나) → 200, 새 요청 알림 1회', x.status === 200 && calls.resend.length === 1 && db.notification_log.some((n) => n.event_key === 'request:11'), x.text);
    x = await post('/api/notify/', { type: 'requests' }); ok('같은 요청은 다시 알리지 않음(중복 방지)', x.status === 200 && calls.resend.length === 1);
    x = await post('/api/notify/', { type: 'status' }); ok('status 로그인 없이 → 401', x.status === 401);
    x = await post('/api/notify/', { type: 'status' }, bearer('bad-token')); ok('status 잘못된 토큰 → 401', x.status === 401);
    x = await post('/api/notify/', { type: 'status' }, bearer('user-token')); ok('status 일반 사용자 → 403', x.status === 403);
    x = await post('/api/notify/', { type: 'status' }, bearer('admin-token')); ok('status 관리자 → 200', x.status === 200 && x.j?.ok && x.j.kakao.connected === true && x.j.email.on === true, x.text);
    ok('status 응답에 비밀 키·전체 메일주소 없음', !x.text.includes(SECRET.resend) && !x.text.includes(SECRET.kakaoSecret) && !x.text.includes('owner@example.com'), x.text);
    x = await post('/api/notify/', { type: 'test' }, bearer('user-token')); ok('test 일반 사용자 → 403', x.status === 403 && calls.resend.length === 1);
    x = await post('/api/notify/', { type: 'test' }, bearer('admin-token')); ok('test 관리자 → 200, 이메일·카카오 발송', x.status === 200 && calls.resend.length === 2 && calls.kakaoSend.length >= 2, x.text);
    x = await post('/api/notify/', { type: 'admin_requests' }, bearer('user-token')); ok('admin_requests 로그인 사용자 → 200', x.status === 200);
    x = await post('/api/notify/', { type: 'sweep' }, bearer('user-token')); ok('sweep 일반 사용자 → 403', x.status === 403);
    x = await post('/api/notify/', { type: 'sweep' }, bearer('admin-token')); ok('sweep 관리자 → 200', x.status === 200 && x.j?.ok, x.text);
    x = await post('/api/notify/', { type: 'retry' }, bearer('admin-token')); ok('retry 관리자 → 200', x.status === 200 && x.j?.ok);
    x = await post('/api/notify/', { type: 'nope' }, bearer('admin-token')); ok('알 수 없는 종류 → 400', x.status === 400);
    x = await api('/api/notify/'); ok('GET → 405', x.status === 405);

    console.log('\n[5] 카카오 연결(OAuth state)');
    x = await post('/api/notify/', { type: 'kakao_connect' }, bearer('admin-token'));
    const st = x.j?.url ? new URL(x.j.url).searchParams.get('state') : null;
    ok('kakao_connect → 인증 주소와 1회용 state 발급·저장', x.status === 200 && /kauth\.kakao\.com\/oauth\/authorize/.test(x.j.url) && st && db.kakao_oauth_states.some((s) => s.state === st) && x.j.redirectUri === `${S}/api/kakao/callback/`, x.text);
    x = await post('/api/notify/', { type: 'kakao_connect' }, bearer('user-token')); ok('kakao_connect 일반 사용자 → 403', x.status === 403);
    x = await api(`/api/kakao/callback/?code=abc&state=${st}`); ok('콜백 정상 → 302 admin/notifications ?kakao=ok', x.status === 302 && /\/admin\/notifications\/\?kakao=ok$/.test(x.r.headers.get('location') || ''), x.r.headers.get('location'));
    ok('토큰 교환에 client_secret 전달·토큰 저장·state 삭제', calls.kakaoToken.at(-1).client_secret === SECRET.kakaoSecret && db.kakao_tokens[0].access_token === 'new_access' && db.kakao_oauth_states.length === 0);
    x = await api(`/api/kakao/callback/?code=abc&state=${st}`); ok('같은 state 재사용 → 실패(why=state)', /kakao=fail&why=state/.test(x.r.headers.get('location') || ''), x.r.headers.get('location'));
    x = await api('/api/kakao/callback/?code=abc&state=forged'); ok('위조 state → 실패, 토큰 교환 없음', /why=state/.test(x.r.headers.get('location') || '') && calls.kakaoToken.length === 1);
    x = await api('/api/kakao/callback/?code=abc'); ok('state 없음 → 실패(why=setup)', /why=setup/.test(x.r.headers.get('location') || ''));
    x = await post('/api/notify/', { type: 'kakao_connect' }, bearer('admin-token')); const st2 = new URL(x.j.url).searchParams.get('state');
    x = await api(`/api/kakao/callback/?error=access_denied&state=${st2}`); ok('동의 취소 → why=cancel, state 삭제', /why=cancel/.test(x.r.headers.get('location') || '') && !db.kakao_oauth_states.some((s) => s.state === st2));
    x = await post('/api/notify/', { type: 'kakao_connect' }, bearer('admin-token')); const st3 = new URL(x.j.url).searchParams.get('state');
    db.kakao_oauth_states.find((s) => s.state === st3).created_at = new Date(Date.now() - 11 * 60e3).toISOString();
    x = await api(`/api/kakao/callback/?code=abc&state=${st3}`); ok('10분 지난 state → 실패(why=expired)', /why=expired/.test(x.r.headers.get('location') || ''));
    x = await post('/api/notify/', { type: 'kakao_connect' }, bearer('admin-token')); const st4 = new URL(x.j.url).searchParams.get('state');
    x = await api(`/api/kakao/callback/?code=bad&state=${st4}`); ok('카카오가 코드를 거절 → 실패, 토큰 덮어쓰지 않음', /kakao=fail/.test(x.r.headers.get('location') || '') && db.kakao_tokens[0].access_token === 'new_access', x.r.headers.get('location'));
    x = await post('/api/kakao/callback/', {}); ok('콜백 POST → 405', x.status === 405);

    console.log('\n[5-2] 주문번호 조회·파일 올리기 (/api/order, /api/order-admin)');
    resetDb();
    db.quote_requests.push({ id: 14, kind: 'product', customer_name: '다른손님', company: '', phone: '010-7777-8888', email: '', message: '', product_name: '명함', qty: 500, order_no: 'FGHJK23456', status: 'new', detail: {}, created_at: now() }, { id: 12, kind: 'product', customer_name: '박주문', company: '', phone: '010-3333-4444', email: '', message: '', product_name: '전단', qty: 1000, order_no: 'ABCDE23456', status: 'new', detail: {}, created_at: now() }, { id: 13, kind: 'custom', customer_name: '오래전', company: '', phone: '010-5555-6666', email: '', message: '', product_name: null, qty: null, order_no: 'LATELT2345', status: 'closed', detail: { item: '명함' }, created_at: new Date(Date.now() - 100 * 86400000).toISOString() });
    const O = (body) => post('/api/order/', body);
    x = await O({ action: 'lookup', orderNo: 'ABCDE23456', phone: '01099999999' }); ok('연락처가 틀리면 → 404(어느 쪽이 틀렸는지 안 알려 줌)', x.status === 404 && /일치하지 않습니다/.test(x.j?.message || ''));
    const wrongNo = await O({ action: 'lookup', orderNo: 'ZZZZZ99999', phone: '010-3333-4444' }); ok('주문번호가 틀려도 같은 메시지', wrongNo.status === 404 && wrongNo.j?.message === x.j?.message);
    x = await O({ action: 'lookup', orderNo: 'bad', phone: '010-3333-4444' }); ok('형식이 틀린 주문번호 → 404', x.status === 404);
    x = await O({ action: 'lookup', orderNo: 'abcde-23456', phone: '010 3333 4444' }); ok('소문자·하이픈·공백이 섞여도 조회 → 200', x.status === 200 && x.j.order.orderNo === 'ABCDE23456' && x.j.order.title.startsWith('전단') && x.j.files.length === 0, x.text);
    ok('조회 응답에 이름·전화·내부 번호 없음', !/박주문|3333|"id":12|phone/.test(x.text), x.text);
    x = await O({ action: 'nope', orderNo: 'ABCDE23456', phone: '01033334444' }); ok('알 수 없는 동작 → 400', x.status === 400);
    x = await api('/api/order/'); ok('GET → 405', x.status === 405);

    const meta = [{ name: '시안 최종.pdf', size: 1234 }, { name: 'logo.AI', size: 5000 }];
    x = await O({ action: 'sign', orderNo: 'ABCDE23456', phone: '01033334444', files: [{ name: 'virus.exe', size: 10 }] }); ok('허용되지 않은 형식(.exe) → 400', x.status === 400 && /형식/.test(x.j?.message), x.text);
    x = await O({ action: 'sign', orderNo: 'ABCDE23456', phone: '01033334444', files: [{ name: 'big.pdf', size: 51 * 1024 * 1024 }] }); ok('50MB 초과 → 400', x.status === 400 && /50MB/.test(x.j?.message));
    x = await O({ action: 'sign', orderNo: 'ABCDE23456', phone: '01033334444', files: Array.from({ length: 11 }, (_, i) => ({ name: `a${i}.pdf`, size: 10 })) }); ok('11개 → 400', x.status === 400 && /10개/.test(x.j?.message));
    x = await O({ action: 'sign', orderNo: 'ABCDE23456', phone: '01033334444', files: Array.from({ length: 5 }, (_, i) => ({ name: `a${i}.pdf`, size: 45 * 1024 * 1024 })) }); ok('합계 200MB 초과 → 400', x.status === 400 && /합계/.test(x.j?.message));
    ok('거절된 요청은 파일 기록을 남기지 않음', db.request_files.length === 0);
    x = await O({ action: 'sign', orderNo: 'ABCDE23456', phone: '010-9999-0000', files: meta }); ok('연락처 불일치로는 업로드 주소를 안 줌', x.status === 404 && db.request_files.length === 0);
    x = await O({ action: 'sign', orderNo: 'ABCDE23456', phone: '01033334444', files: meta });
    ok('올바른 요청 → 업로드 주소 2개, 경로에 원래 이름 없음', x.status === 200 && x.j.uploads.length === 2 && x.j.uploads.every((u) => /^12\/[0-9a-f-]{36}\.(pdf|ai)$/.test(u.path) && u.token), x.text);
    ok('파일 기록(pending)·보관 기한(접수 90일) 저장', db.request_files.length === 2 && db.request_files.every((f) => f.status === 'pending' && new Date(f.expires_at) > new Date()) && db.request_files[0].name === '시안 최종.pdf');
    const ups = x.j.uploads;
    let cc = await O({ action: 'complete', orderNo: 'ABCDE23456', phone: '01033334444', ids: [ups[0].id] }); ok('올리기 전에 complete → 완료 처리 안 됨', cc.status === 200 && cc.j.results[0].ok === false && db.request_files.find((f) => f.id === ups[0].id).status === 'pending');
    const putOk = await fetch(`${M}/storage/v1/object/upload/sign/order-files/${ups[0].path}?token=tok_ok`, { method: 'PUT', body: 'x'.repeat(2048) }); ok('(가짜 저장 공간) 파일 올림', putOk.status === 200);
    cc = await O({ action: 'complete', orderNo: 'ABCDE23456', phone: '01033334444', ids: [ups[0].id, ups[1].id] });
    ok('complete → 올라온 것만 ready, 실제 크기로 기록', cc.j.results.find((r) => r.id === ups[0].id).ok === true && cc.j.results.find((r) => r.id === ups[1].id).ok === false && db.request_files.find((f) => f.id === ups[0].id).status === 'ready' && db.request_files.find((f) => f.id === ups[0].id).size === 2048, cc.text);
    cc = await O({ action: 'complete', orderNo: 'FGHJK23456', phone: '01077778888', ids: [ups[1].id] }); ok('다른 주문의 파일 id 로는 완료 처리 불가', cc.j.results[0].ok === false && db.request_files.find((f) => f.id === ups[1].id).status === 'pending');
    x = await O({ action: 'lookup', orderNo: 'ABCDE23456', phone: '01033334444' }); ok('조회 → ready 파일만 목록에 표시', x.j.files.length === 1 && x.j.files[0].name === '시안 최종.pdf' && x.j.files[0].size === 2048 && !/path|12\//.test(JSON.stringify(x.j.files)), x.text);
    x = await O({ action: 'lookup', orderNo: 'LATELT2345', phone: '01055556666' }); ok('접수 90일 지난 주문 → expired 표시', x.status === 200 && x.j.order.expired === true && x.j.order.title.includes('명함'));
    x = await O({ action: 'sign', orderNo: 'LATELT2345', phone: '01055556666', files: [{ name: 'a.pdf', size: 10 }] }); ok('90일 지난 주문은 업로드 거절(410)', x.status === 410);

    console.log('\n[5-3] 관리자 파일 서버 (/api/order-admin)');
    const A = (body, tok) => post('/api/order-admin/', body, tok ? bearer(tok) : {});
    const fid = ups[0].id;
    x = await A({ action: 'url', fileId: fid }); ok('로그인 없이 → 401', x.status === 401);
    x = await A({ action: 'url', fileId: fid }, 'user-token'); ok('일반 사용자 → 403', x.status === 403);
    x = await A({ action: 'url', fileId: fid }, 'admin-token'); ok('관리자 → 내려받기 주소(2분)', x.status === 200 && /\/storage\/v1\/object\/sign\/order-files\/12\//.test(x.j.url) && x.j.name === '시안 최종.pdf', x.text);
    x = await A({ action: 'url', fileId: ups[1].id }, 'admin-token'); ok('올라오지 않은(pending) 파일은 주소 안 줌 → 404', x.status === 404);
    db.request_files.push({ id: 'old-ready', request_id: 13, path: '13/old-ready.pdf', name: 'old.pdf', ext: 'pdf', size: 10, status: 'ready', created_at: now(), expires_at: new Date(Date.now() - 86400000).toISOString() });
    storage.objects['13/old-ready.pdf'] = { size: 10 };
    db.request_files.push({ id: 'stale-pend', request_id: 12, path: '12/stale-pend.pdf', name: 'stale.pdf', ext: 'pdf', size: 10, status: 'pending', created_at: new Date(Date.now() - 2 * 86400000).toISOString(), expires_at: new Date(Date.now() + 86400000 * 50).toISOString() });
    x = await A({ action: 'cleanup' }, 'user-token'); ok('cleanup 일반 사용자 → 403', x.status === 403);
    x = await A({ action: 'cleanup' }, 'admin-token');
    ok('cleanup → 기한 지난 파일·1일 넘은 올리다 만 파일만 삭제(방금 올린 정상 파일은 유지)', x.status === 200 && x.j.deleted === 2 && db.request_files.find((f) => f.id === 'old-ready').status === 'deleted' && db.request_files.find((f) => f.id === 'stale-pend').status === 'deleted' && db.request_files.find((f) => f.id === fid).status === 'ready' && calls.removed.includes('13/old-ready.pdf'), x.text);
    x = await A({ action: 'delete', fileId: fid }, 'admin-token'); ok('delete → 저장 공간에서 삭제하고 deleted 로 표시', x.status === 200 && db.request_files.find((f) => f.id === fid).status === 'deleted' && !storage.objects[ups[0].path]);
    x = await O({ action: 'lookup', orderNo: 'ABCDE23456', phone: '01033334444' }); ok('삭제된 파일은 손님 목록에서 사라짐', x.j.files.length === 0);
    const again = await A({ action: 'delete', fileId: fid }, 'admin-token'); ok('이미 삭제한 파일 → 404', again.status === 404);
    db.request_files.push({ id: 'p1', request_id: 12, path: '12/p1.pdf', name: 'p1.pdf', ext: 'pdf', size: 10, status: 'ready', created_at: now(), expires_at: new Date(Date.now() + 86400000).toISOString() });
    storage.objects['12/p1.pdf'] = { size: 10 };
    x = await A({ action: 'purge', requestId: 12 }, 'admin-token'); ok('purge → 요청의 모든 파일(올리다 만 것 포함) 삭제', x.status === 200 && x.j.deleted === 2 && !storage.objects['12/p1.pdf'] && db.request_files.filter((f) => f.request_id === 12).every((f) => f.status === 'deleted'));
    x = await A({ action: 'nope' }, 'admin-token'); ok('알 수 없는 동작 → 400', x.status === 400);

    console.log('\n[5-4] 견적 접수 서버 /api/order-submit (봇 차단 꺼짐 상태)');
    resetDb();
    const row = (o = {}) => ({ kind: 'product', customer_name: ' 김접수 ', company: '', phone: ' 010-1212-3434 ', email: '', message: '문의', wants_deposit: false, consent: true, product_slug: 'flyer', product_name: '전단', qty: 1000, selections: { labels: [] }, price_snapshot: { total: 1 }, detail: { size: '가로 148' }, ...o });
    const S2 = (r, tokenOpt, hdr = {}) => post('/api/order-submit/', { row: r, turnstileToken: tokenOpt }, hdr);
    x = await S2(row());
    ok('정상 접수 → 200, 주문번호 10자리(I·O 제외)', x.status === 200 && /^[A-HJ-NP-Z2-9]{10}$/.test(x.j?.orderNo || '') && x.j.botCheck === false, x.text);
    const saved = db.quote_requests.find((r) => r.order_no === x.j.orderNo);
    ok('DB 저장: 이름·연락처 앞뒤 공백 제거, 상태 new, 동의 true, 상세 보존', saved && saved.customer_name === '김접수' && saved.phone === '010-1212-3434' && saved.status === 'new' && saved.consent === true && saved.detail.size === '가로 148' && saved.qty === 1000, JSON.stringify(saved));
    x = await S2(row({ status: 'closed', admin_memo: '해킹', id: 5, order_no: 'AAAAAAAAAA' })); const s3 = db.quote_requests.find((r) => r.order_no === x.j?.orderNo);
    ok('손님이 status·admin_memo·id·order_no 를 보내도 무시(상태 new, 메모 없음, 주문번호는 서버가 생성)', x.status === 200 && s3.status === 'new' && s3.admin_memo === undefined && s3.id !== 5 && x.j.orderNo !== 'AAAAAAAAAA');
    for (const [name, o] of [['동의 안 함', { consent: false }], ['종류 틀림', { kind: 'hack' }], ['이름 비어 있음', { customer_name: '  ' }], ['연락처 너무 짧음', { phone: '123' }], ['메시지 2001자', { message: 'a'.repeat(2001) }], ['수량 음수', { qty: -1 }], ['수량 소수', { qty: 1.5 }], ['선택 내용 8KB 초과', { selections: { x: 'a'.repeat(8100) } }], ['상세가 배열', { detail: [1] }]]) {
      const before = db.quote_requests.length; x = await S2(row(o)); ok(`거절: ${name} → 400, 저장 없음`, x.status === 400 && db.quote_requests.length === before, x.text);
    }
    x = await post('/api/order-submit/', { nope: 1 }); ok('row 없음 → 400', x.status === 400);
    x = await api('/api/order-submit/'); ok('GET → 405', x.status === 405);

    await stopSite();
    console.log('\n[5-5] 봇 차단(Turnstile) 켜짐 상태');
    resetDb();
    await startSite({ TURNSTILE_SECRET_KEY: 'ts_secret_FAKE' });
    let n0 = db.quote_requests.length;
    x = await S2(row()); ok('확인 토큰 없음 → 403, 저장 없음, 확인 서비스 호출 없음', x.status === 403 && db.quote_requests.length === n0 && calls.turnstile.length === 0, x.text);
    x = await S2(row(), 'bad-token'); ok('틀린 토큰 → 403, 저장 없음', x.status === 403 && db.quote_requests.length === n0 && calls.turnstile.length === 1);
    x = await S2(row(), 'x'.repeat(3000)); ok('3KB 넘는 토큰 → 403, 확인 서비스 호출 안 함', x.status === 403 && calls.turnstile.length === 1);
    x = await S2(row({ consent: false }), 'good-token'); ok('통과 토큰이어도 값이 잘못되면 400(토큰을 쓰기 전에 점검)', x.status === 400 && calls.turnstile.length === 1);
    x = await S2(row(), 'good-token', { 'CF-Connecting-IP': '203.0.113.7' });
    ok('통과 토큰 → 200 저장, 비밀 키·토큰·접속 IP 를 확인 서비스에 전달', x.status === 200 && x.j.botCheck === true && db.quote_requests.length === n0 + 1 && calls.turnstile.at(-1).secret === 'ts_secret_FAKE' && calls.turnstile.at(-1).response === 'good-token' && calls.turnstile.at(-1).remoteip === '203.0.113.7', JSON.stringify(calls.turnstile.at(-1)));
    ok('응답에 비밀 키 없음', !x.text.includes('ts_secret_FAKE') && !x.text.includes(SECRET.service));
    calls.tsDown = true; x = await S2(row(), 'good-token'); ok('확인 서비스 장애 → 503(안전하게 거절), 저장 없음', x.status === 503 && db.quote_requests.length === n0 + 1, x.text); calls.tsDown = false;

    await stopSite();
    console.log('\n[6] 서버 비밀키가 없을 때 (설정 누락 상황)');
    resetDb();
    await startSite({ SUPABASE_SERVICE_ROLE_KEY: null, TOSS_SECRET_KEY: null });
    x = await api(`/api/pay-info/${U(1)}/`); ok('pay-info: 서비스 키 없음 → 503', x.status === 503, x.text);
    x = await conf(1); ok('pay-confirm: 키 없음 → 503, 토스 호출 없음', x.status === 503 && calls.toss.length === 0);
    x = await post('/api/notify/', { type: 'requests' }); ok('notify: 키 없음 → 503', x.status === 503);
    x = await post('/api/order/', { action: 'lookup', orderNo: 'ABCDE23456', phone: '01033334444' }); ok('order: 키 없음 → 503', x.status === 503);
    x = await post('/api/order-submit/', { row: row() }); ok('order-submit: 키 없음 → 503', x.status === 503);
    x = await post('/api/order-admin/', { action: 'cleanup' }, bearer('admin-token')); ok('order-admin: 키 없음 → 503', x.status === 503);
    await stopSite();
    await startSite({ TOSS_SECRET_KEY: null });
    x = await conf(1); ok('pay-confirm: 토스 비밀키만 없음 → 503, 토스 호출 없음', x.status === 503 && calls.toss.length === 0, x.text);
  } finally {
    await stopSite(); mock.close();
    if (existsSync('.dev.vars')) rmSync('.dev.vars');
  }
  console.log(`\n통과 ${pass}개, 실패 ${fails.length}개`);
  if (fails.length) { console.log('실패 항목:\n - ' + fails.join('\n - ')); process.exit(1); }
}
main().catch(async (e) => { console.error('시험 중단:', e.message); await stopSite(); if (existsSync('.dev.vars')) rmSync('.dev.vars'); process.exit(2); });
