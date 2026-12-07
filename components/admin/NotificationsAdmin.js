'use client';
import { useCallback, useEffect, useState } from 'react';
import { dtKo } from '@/lib/payments';
import { useInstall, promptInstall, initialPath } from '@/lib/install';

const EVENTS = [
  ['새 견적 요청', '손님이 상품 견적 화면이나 맞춤 주문에서 요청을 보냈을 때'],
  ['계약금 결제 완료', '손님이 결제를 마쳐 승인되었을 때'],
  ['계약금 결제 실패·확인 필요', '결제 승인이 거절되었거나, 결과 확인이 필요할 때'],
  ['새 관리자 등록 신청', '누군가 관리자 등록을 신청해 승인 대기가 생겼을 때'],
];
const STATUS = { sent: '전송됨', partial: '일부 실패', failed: '실패', off: '보낼 곳 없음', sending: '보내는 중' };
const CH = { sent: '성공', failed: '실패', off: '꺼짐', pending: '대기' };
const WHY = { cancel: '동의 화면에서 취소하셨습니다.', expired: '연결 시간(10분)이 지났습니다. 다시 시도해 주세요.', state: '연결 확인 값이 맞지 않습니다. 이 화면에서 [카카오톡 연결]을 다시 눌러 주세요.', setup: '서버 설정이 빠져 있습니다.', network: '카카오 서버에 연결하지 못했습니다.', save: '연결 정보를 저장하지 못했습니다(개발용 DB 에 v0.9.0 SQL 이 적용되었는지 확인).' };

// 홈 화면에 추가(앱처럼 쓰기) 안내 칸: 기기에 맞는 방법을 보여 줍니다.
function InstallBox() {
  const { env, canPrompt } = useInstall();
  const [done, setDone] = useState('');
  if (!env) return null;
  let body;
  if (env.standalone) body = '이미 홈 화면 앱으로 열고 계십니다.';
  else if (!env.mobile) body = '휴대폰(아이폰 Safari 또는 안드로이드 Chrome)에서 이 관리자 화면을 열어 홈 화면에 추가해 주세요. 컴퓨터에서는 필요 없습니다.';
  else if (env.inApp) body = '지금 보시는 앱(카카오톡 등) 안에서는 홈 화면에 추가할 수 없습니다. 메뉴에서 Safari(아이폰) 또는 다른 브라우저(안드로이드)로 연 뒤 다시 시도해 주세요.';
  else if (env.ios) body = '아이폰: 공유 버튼(네모에 위쪽 화살표) → \'홈 화면에 추가\' → \'추가\'. 관리자 앱은 남색 아이콘으로 만들어집니다.';
  else if (canPrompt && initialPath.startsWith('/admin')) {
    body = (
      <>
        버튼 한 번으로 홈 화면에 관리자 앱을 추가합니다. 남색 아이콘으로 만들어집니다.
        <div className="adm-tools"><button type="button" className="adm-mini" onClick={async () => { const r = await promptInstall(); setDone(r === 'accepted' ? '추가했습니다. 홈 화면을 확인해 주세요.' : ''); }}>홈 화면에 추가</button></div>
        {done && <div className="note" style={{ margin: '6px 0 0' }}>{done}</div>}
      </>
    );
  } else body = '안드로이드: 브라우저 메뉴(⋮) → \'앱 설치\' 또는 \'홈 화면에 추가\'. 메뉴에 보이지 않으면 관리자 주소(/admin/)를 새로 열어 다시 시도해 주세요.';
  return (
    <div className="box" style={{ margin: 0 }}>
      <b>관리자 화면을 앱처럼 쓰기</b>
      <div className="note" style={{ margin: '4px 0 0' }}>{body}</div>
      {!env.standalone && <div className="note" style={{ margin: '6px 0 0' }}>홈 화면에 추가해 두면 알림을 보고 바로 열 수 있고, 나중에 웹 알림을 넣을 때에도 이 방식이 필요합니다(아이폰은 홈 화면 앱에서만 웹 알림이 옵니다).</div>}
    </div>
  );
}

// 관리자 알림: 보낼 곳 상태, 테스트, 밀린 알림 재전송, 최근 알림 내역
export default function NotificationsAdmin({ sb }) {
  const [st, setSt] = useState(null);
  const [logs, setLogs] = useState(null);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  const call = useCallback(async (type) => {
    const { data } = await sb.auth.getSession();
    const token = data.session?.access_token;
    const res = await fetch('/api/notify/', {
      method: 'POST', cache: 'no-store',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token || ''}` },
      body: JSON.stringify({ type }),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok || !j.ok) throw new Error(j.message || `오류 ${res.status}`);
    return j;
  }, [sb]);

  const load = useCallback(async () => {
    const { data, error } = await sb.from('notification_log').select('*').order('created_at', { ascending: false }).limit(50);
    if (error) { setMsg({ type: 'err', text: '알림 내역을 불러오지 못했습니다: ' + error.message + ' (개발용 DB 에 v0.9.0 SQL 이 적용되었는지 확인해 주세요.)' }); setLogs([]); }
    else setLogs(data);
    try { setSt(await call('status')); } catch (e) { setMsg({ type: 'err', text: '알림 상태를 불러오지 못했습니다: ' + e.message }); }
  }, [sb, call]);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.get('kakao') === 'ok') setMsg({ type: 'ok', text: '카카오톡이 연결되었습니다. [테스트 알림 보내기]로 확인해 보세요.' });
    if (q.get('kakao') === 'fail') setMsg({ type: 'err', text: '카카오톡 연결에 실패했습니다. ' + (WHY[q.get('why')] || `(사유: ${q.get('why') || '알 수 없음'})`) });
    load();
  }, [load]);

  async function run(type, okText) {
    setBusy(true); setMsg(null);
    try {
      const j = await call(type);
      setMsg({ type: 'ok', text: okText(j) });
    } catch (e) { setMsg({ type: 'err', text: e.message }); }
    setBusy(false);
    load();
  }
  async function connect() {
    setBusy(true); setMsg(null);
    try { const j = await call('kakao_connect'); window.location.href = j.url; return; }
    catch (e) { setMsg({ type: 'err', text: e.message }); }
    setBusy(false);
  }

  const kk = st?.kakao; const em = st?.email;
  return (
    <div>
      <h1>알림</h1>
      <p className="sub">아래 일이 생기면 이메일과 카카오톡(나와의 채팅)으로 알려 드립니다. 같은 일은 한 번만 알립니다.</p>
      {msg && <div className={msg.type === 'ok' ? 'adm-ok' : 'box err'} role="status">{msg.text}</div>}

      <div className="box" style={{ marginTop: 0 }}>
        <b>알림이 가는 일</b>
        <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
          {EVENTS.map(([t, d]) => <li key={t}><b>{t}</b> <span className="note">— {d}</span></li>)}
        </ul>
      </div>

      <div className="adm-list">
        <div className="box" style={{ margin: 0 }}>
          <div><b>이메일</b> <span className={'adm-badge ' + (em?.on ? 'sent' : 'off')}>{em ? (em.on ? '사용 중' : '꺼짐') : '확인 중'}</span></div>
          {em?.on && <div className="note" style={{ margin: '4px 0 0' }}>받는 주소: {em.to.join(', ')}</div>}
          {em && !em.on && <div className="note" style={{ margin: '4px 0 0' }}>.env.local 에 <b>RESEND_API_KEY</b> 와 <b>NOTIFY_EMAIL_TO</b>(받을 메일 주소)를 넣고 서버를 다시 켜면 켜집니다. 방법은 docs/USER_GUIDE.md 의 &quot;알림 설정&quot;을 보세요.</div>}
        </div>
        <div className="box" style={{ margin: 0 }}>
          <div><b>카카오톡</b> <span className={'adm-badge ' + (kk?.connected ? 'sent' : 'off')}>{kk ? (kk.connected ? '연결됨' : kk.hasKey ? '연결 필요' : '꺼짐') : '확인 중'}</span></div>
          {kk && !kk.hasKey && <div className="note" style={{ margin: '4px 0 0' }}>.env.local 에 <b>KAKAO_REST_API_KEY</b> 를 넣고 서버를 다시 켠 뒤 연결할 수 있습니다. 방법은 docs/USER_GUIDE.md 의 &quot;알림 설정&quot;을 보세요.</div>}
          {kk?.hasKey && (
            <>
              <div className="note" style={{ margin: '4px 0 0' }}>
                연결한 사람의 카카오톡 &quot;나와의 채팅&quot;으로만 갑니다(무료). 연결 시 카카오 로그인 화면이 열립니다.
                {kk.connected && kk.refreshExpiresAt && <> 연결 유효 기간은 약 {dtKo(kk.refreshExpiresAt)} 까지이며, 알림을 보낼 때마다 자동으로 연장됩니다. 몇 달 동안 알림이 하나도 없으면 다시 연결해야 할 수 있습니다.</>}
              </div>
              <div className="note" style={{ margin: '4px 0 0' }}>카카오 개발자 사이트의 <b>리다이렉트 URI</b> 에 이 주소가 똑같이 등록되어 있어야 합니다: <b>{st.redirectUri}</b></div>
              <div className="adm-tools"><button type="button" className="adm-mini" disabled={busy} onClick={connect}>{kk.connected ? '카카오톡 다시 연결' : '카카오톡 연결'}</button></div>
            </>
          )}
        </div>
      </div>

      <div style={{ marginBottom: 18 }}><InstallBox /></div>

      <div className="adm-tools" style={{ marginBottom: 18 }}>
        <button type="button" className="adm-mini" disabled={busy} onClick={() => run('test', (j) => (j.result?.status === 'off' ? '테스트 알림을 기록했지만 보낼 곳(이메일·카카오톡)이 아직 없습니다.' : j.result?.status === 'sent' ? '테스트 알림을 보냈습니다. 메일과 카카오톡을 확인해 보세요.' : '테스트 알림 전송에 문제가 있었습니다. 아래 내역의 사유를 확인해 주세요.'))}>테스트 알림 보내기</button>
        <button type="button" className="adm-mini" disabled={busy} onClick={() => run('sweep', (j) => `확인했습니다. 새로 알린 요청 ${j.newRequests}건, 새 관리자 신청 ${j.newAdminRequests}건, 다시 보낸 알림 ${j.retried}건.`)}>밀린 알림 확인·다시 보내기</button>
      </div>

      <h2 style={{ fontSize: 16 }}>최근 알림 내역 (최대 50건)</h2>
      {logs && logs.length === 0 && <div className="box">아직 보낸 알림이 없습니다.</div>}
      <div className="adm-list">
        {(logs || []).map((l) => (
          <div key={l.id} className="box" style={{ margin: 0 }}>
            <div><b>{l.title}</b> <span className={'adm-badge ' + l.status}>{STATUS[l.status] || l.status}</span></div>
            <div style={{ marginTop: 4 }}>{l.body}</div>
            <div className="note" style={{ margin: '4px 0 0' }}>{dtKo(l.created_at)} · 이메일 {CH[l.email_status]} · 카카오톡 {CH[l.kakao_status]}{l.attempts > 1 ? ` · ${l.attempts}번 시도` : ''}</div>
            {l.error && <div className="note" style={{ margin: '4px 0 0' }}>사유: {l.error}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}
