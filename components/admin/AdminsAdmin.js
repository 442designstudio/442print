'use client';
import { useCallback, useEffect, useState } from 'react';
import { dtKo } from '@/lib/payments';

// 관리자 관리: 등록 신청 승인·거절, 관리자 목록, 관리자 해제
export default function AdminsAdmin({ sb, me }) {
  const [admins, setAdmins] = useState(null);
  const [reqs, setReqs] = useState(null);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [a, r] = await Promise.all([
      sb.rpc('list_admins'),
      sb.from('admin_requests').select('*').order('created_at', { ascending: false }).limit(100),
    ]);
    if (a.error || r.error) {
      setMsg({ type: 'err', text: '불러오지 못했습니다: ' + (a.error?.message || r.error?.message) + ' (개발용 DB 에 v0.8.0 SQL 이 적용되었는지 확인해 주세요.)' });
      setAdmins([]); setReqs([]);
      return;
    }
    setAdmins(a.data || []);
    setReqs(r.data || []);
  }, [sb]);
  useEffect(() => { load(); }, [load]);

  async function decide(r, approve) {
    const who = r.name || r.email;
    if (!window.confirm(approve ? `${who} (${r.email}) 님을 관리자로 승인할까요? 승인하면 상품·가격·견적·결제 정보를 모두 볼 수 있고 바꿀 수 있습니다.` : `${who} 님의 신청을 거절할까요?`)) return;
    setBusy(true); setMsg(null);
    const { error } = await sb.rpc('decide_admin_request', { p_user: r.user_id, p_approve: approve });
    setBusy(false);
    if (error) { setMsg({ type: 'err', text: '처리하지 못했습니다: ' + error.message }); return; }
    setMsg({ type: 'ok', text: approve ? '관리자로 승인했습니다.' : '신청을 거절했습니다.' });
    load();
  }

  async function remove(userId, label, isRecord) {
    if (!window.confirm(isRecord ? `${label} 의 거절 기록을 지울까요? (다시 신청할 수 있게 됩니다)` : `${label} 의 관리자 권한을 해제할까요? 이 계정은 더 이상 관리자 화면을 쓸 수 없습니다.`)) return;
    setBusy(true); setMsg(null);
    const { error } = await sb.rpc('remove_admin', { p_user: userId });
    setBusy(false);
    if (error) { setMsg({ type: 'err', text: '처리하지 못했습니다: ' + error.message }); return; }
    setMsg({ type: 'ok', text: isRecord ? '기록을 지웠습니다.' : '관리자 권한을 해제했습니다.' });
    load();
  }

  const pending = (reqs || []).filter((r) => r.status === 'pending');
  const rejected = (reqs || []).filter((r) => r.status === 'rejected');

  return (
    <div>
      <h1>관리자 관리</h1>
      <p className="sub">관리자 로그인 화면의 [관리자 등록]으로 들어온 신청을 승인하면 관리자가 됩니다. 모르는 사람은 승인하지 마세요.</p>
      {msg && <div className={msg.type === 'ok' ? 'adm-ok' : 'box err'} role="status">{msg.text}</div>}

      <h2>승인 대기 ({reqs ? pending.length : '…'})</h2>
      {reqs && pending.length === 0 && <div className="box">대기 중인 신청이 없습니다.</div>}
      <div className="adm-list">
        {pending.map((r) => (
          <div key={r.user_id} className="adm-item" style={{ cursor: 'default' }}>
            <span><b>{r.name || '(이름 없음)'}</b> {r.email}<br /><small>신청 {dtKo(r.created_at)}</small></span>
            <span className="adm-tools" style={{ marginTop: 0 }}>
              <button type="button" className="adm-mini" disabled={busy} onClick={() => decide(r, true)}>승인</button>
              <button type="button" className="adm-mini del" disabled={busy} onClick={() => decide(r, false)}>거절</button>
            </span>
          </div>
        ))}
      </div>

      <h2>관리자 목록 ({admins ? admins.length : '…'})</h2>
      <div className="adm-list">
        {(admins || []).map((a) => (
          <div key={a.user_id} className="adm-item" style={{ cursor: 'default' }}>
            <span><b>{a.email || '(이메일 없음)'}</b>{a.user_id === me && <> <small>(나)</small></>}<br /><small>등록 {dtKo(a.created_at)}</small></span>
            <span className="adm-tools" style={{ marginTop: 0 }}>
              {a.user_id !== me && <button type="button" className="adm-mini del" disabled={busy} onClick={() => remove(a.user_id, a.email, false)}>관리자 해제</button>}
            </span>
          </div>
        ))}
      </div>

      {rejected.length > 0 && (
        <>
          <h2>거절한 신청</h2>
          <div className="adm-list">
            {rejected.map((r) => (
              <div key={r.user_id} className="adm-item adm-hide" style={{ cursor: 'default' }}>
                <span><b>{r.name || '(이름 없음)'}</b> {r.email}<br /><small>{r.decided_at ? '처리 ' + dtKo(r.decided_at) : ''}</small></span>
                <span className="adm-tools" style={{ marginTop: 0 }}>
                  <button type="button" className="adm-mini" disabled={busy} onClick={() => remove(r.user_id, r.email, true)}>기록 지우기</button>
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
