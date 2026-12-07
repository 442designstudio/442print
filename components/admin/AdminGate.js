'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getSupabase } from '@/lib/supabase';
import { ADMIN_MENU } from '@/lib/adminMenu';

// 관리자 화면 공통 문지기: 로그인(또는 관리자 등록 신청) → 관리자 목록 확인 → 통과하면 children(sb, user) 를 보여 줍니다.
export default function AdminGate({ children }) {
  const [sb, setSb] = useState(null);
  const [phase, setPhase] = useState('loading'); // loading | nokey | login | denied | ok
  const [mode, setMode] = useState('signin');     // 로그인 화면 안: signin | signup
  const [session, setSession] = useState(undefined); // undefined = 아직 확인 전, null = 로그아웃
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [name, setName] = useState('');
  const [err, setErr] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);
  const [tick, setTick] = useState(0);            // "다시 확인" 버튼용
  const [reqStatus, setReqStatus] = useState(null); // 내 관리자 등록 신청 상태: pending | rejected | approved | 'error'
  const [pending, setPending] = useState(0);      // 승인 대기 중인 신청 수(관리자에게만 표시)
  const [slow, setSlow] = useState(false);        // '확인 중' 이 오래 걸릴 때 안내를 보여 주기 위한 표시

  useEffect(() => {
    const client = getSupabase();
    if (!client) { setPhase('nokey'); return; }
    setSb(client);
    // 로그인 정보를 읽다가 실패해도 화면이 멈추지 않도록 로그아웃 상태로 처리합니다.
    client.auth.getSession().then(({ data }) => setSession(data.session ?? null)).catch(() => setSession(null));
    // 콜백 안에서는 Supabase 를 다시 부르지 않고 상태만 바꿉니다.
    const { data: sub } = client.auth.onAuthStateChange((_event, s) => setSession(s ?? null));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!sb || session === undefined) return;
    if (!session) { setPhase('login'); return; }
    let alive = true;
    setPhase('loading');
    sb.from('admin_users').select('user_id').eq('user_id', session.user.id).maybeSingle().then(({ data, error }) => {
      if (!alive) return;
      setPhase(!error && data ? 'ok' : 'denied');
    });
    return () => { alive = false; };
  }, [sb, session, tick]);

  // '확인 중' 이 10초 넘게 이어지면 멈춘 것으로 보고 안내와 복구 버튼을 보여 줍니다.
  useEffect(() => {
    if (phase !== 'loading') { setSlow(false); return; }
    const t = setTimeout(() => setSlow(true), 10000);
    return () => clearTimeout(t);
  }, [phase, tick]);

  // 저장된 로그인 정보(이 사이트의 sb- 로 시작하는 항목)만 지우고 새로 시작합니다.
  function resetLogin() {
    try {
      Object.keys(window.localStorage).filter((k) => k.startsWith('sb-')).forEach((k) => window.localStorage.removeItem(k));
    } catch { /* 무시 */ }
    window.location.reload();
  }

  // 관리자가 아닌 계정으로 로그인하면 관리자 등록 신청을 자동으로 접수합니다(이미 있으면 그대로).
  useEffect(() => {
    if (phase !== 'denied' || !sb) return;
    let alive = true;
    setReqStatus(null);
    sb.rpc('request_admin_access').then(async ({ data, error }) => {
      if (!alive) return;
      setReqStatus(error ? 'error' : data);
      if (!error && data === 'pending') {
        // 기존 관리자에게 "새 신청" 알림을 보내 달라고 서버에 알립니다(같은 신청은 한 번만 알림). 실패해도 화면에는 영향 없음.
        try {
          const { data: s } = await sb.auth.getSession();
          const token = s?.session?.access_token;
          if (token) fetch('/api/notify/', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ type: 'admin_requests' }), keepalive: true }).catch(() => {});
        } catch { /* 무시 */ }
      }
    });
    return () => { alive = false; };
  }, [phase, sb]);

  // 관리자에게만: 승인 대기 건수 (메뉴에 숫자로 표시)
  useEffect(() => {
    if (phase !== 'ok' || !sb) return;
    let alive = true;
    sb.from('admin_requests').select('user_id', { count: 'exact', head: true }).eq('status', 'pending').then(({ count, error }) => {
      if (alive && !error) setPending(count || 0);
    });
    return () => { alive = false; };
  }, [phase, sb]);

  async function login(e) {
    e.preventDefault();
    setErr(''); setInfo(''); setBusy(true);
    const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password: pw });
    setBusy(false);
    if (error) setErr('이메일 또는 비밀번호를 확인해 주세요. (메일 확인이 필요한 새 계정이면 먼저 메일의 링크를 눌러 주세요.)');
    else setPw('');
  }

  async function signup(e) {
    e.preventDefault();
    setErr(''); setInfo('');
    if (name.trim().length < 1) { setErr('이름을 입력해 주세요.'); return; }
    if (pw.length < 8) { setErr('비밀번호는 8자 이상으로 입력해 주세요.'); return; }
    if (pw !== pw2) { setErr('비밀번호가 서로 다릅니다.'); return; }
    setBusy(true);
    const { data, error } = await sb.auth.signUp({
      email: email.trim(),
      password: pw,
      options: { data: { name: name.trim() }, emailRedirectTo: window.location.origin + '/admin/' },
    });
    setBusy(false);
    if (error) {
      setErr(error.code === 'signup_disabled' ? '지금은 새 관리자 등록이 닫혀 있습니다. 기존 관리자에게 문의해 주세요.' : '등록하지 못했습니다: ' + error.message);
      return;
    }
    setPw(''); setPw2('');
    if (!data.session) {
      setInfo('확인 메일을 보냈습니다. 메일의 링크를 누른 뒤 같은 이메일·비밀번호로 [로그인]하면 관리자 등록 신청이 접수되고, 기존 관리자가 승인하면 사용할 수 있습니다.');
      setMode('signin');
    }
  }

  const logout = () => sb?.auth.signOut();

  if (phase === 'nokey') {
    return <div className="box err">Supabase 연결 정보가 없습니다. 프로젝트 폴더의 <b>.env.local</b> 파일에 주소와 공개용 키를 넣고 <b>npm run dev</b> 를 다시 실행해 주세요. (.env.example 참고)</div>;
  }
  if (phase === 'loading') {
    if (!slow) return <p className="note">확인 중입니다…</p>;
    return (
      <div className="box err" style={{ maxWidth: 520 }}>
        <b>응답이 없습니다.</b> 10초 넘게 로그인 상태를 확인하지 못했습니다.
        <ul style={{ margin: '8px 0', paddingLeft: 18 }}>
          <li>같은 주소(localhost:3000)가 다른 탭이나 설치한 앱 창에 열려 있으면 모두 닫고 다시 시도해 주세요.</li>
          <li>개발 서버를 껐다 켜거나 인터넷이 불안정하면 멈출 수 있습니다.</li>
          <li>그래도 안 되면 아래 [저장된 로그인 정보 지우고 다시 시작]을 눌러 주세요.</li>
        </ul>
        <div className="cta" style={{ marginTop: 8 }}>
          <button className="btn" type="button" onClick={() => window.location.reload()}>다시 시도</button>
          <button className="btn" type="button" onClick={resetLogin}>저장된 로그인 정보 지우고 다시 시작</button>
        </div>
      </div>
    );
  }

  if (phase === 'login') {
    if (mode === 'signup') {
      return (
        <form onSubmit={signup} style={{ maxWidth: 380 }}>
          <h1>관리자 등록</h1>
          <p className="sub">계정을 만들고 신청하면, 기존 관리자가 승인한 뒤부터 관리자 화면을 쓸 수 있습니다.</p>
          <div className="f"><label htmlFor="adm-name">이름</label><input id="adm-name" autoComplete="name" required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div className="f"><label htmlFor="adm-email">이메일</label><input id="adm-email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <div className="f"><label htmlFor="adm-pw">비밀번호 (8자 이상)</label><input id="adm-pw" type="password" autoComplete="new-password" required minLength={8} value={pw} onChange={(e) => setPw(e.target.value)} /></div>
          <div className="f"><label htmlFor="adm-pw2">비밀번호 확인</label><input id="adm-pw2" type="password" autoComplete="new-password" required minLength={8} value={pw2} onChange={(e) => setPw2(e.target.value)} /></div>
          {err && <div className="box err">{err}</div>}
          <div className="cta" style={{ marginTop: 0 }}>
            <button className="btn acc" type="submit" disabled={busy}>{busy ? '등록 중…' : '관리자 등록 신청'}</button>
            <button className="btn" type="button" onClick={() => { setMode('signin'); setErr(''); }}>로그인으로 돌아가기</button>
          </div>
        </form>
      );
    }
    return (
      <form onSubmit={login} style={{ maxWidth: 380 }}>
        <h1>관리자 로그인</h1>
        <p className="sub">관리자로 등록된 이메일과 비밀번호를 입력해 주세요.</p>
        <div className="f"><label htmlFor="adm-email">이메일</label><input id="adm-email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div className="f"><label htmlFor="adm-pw">비밀번호</label><input id="adm-pw" type="password" autoComplete="current-password" required value={pw} onChange={(e) => setPw(e.target.value)} /></div>
        {info && <div className="adm-ok" role="status">{info}</div>}
        {err && <div className="box err">{err}</div>}
        <div className="cta" style={{ marginTop: 0 }}>
          <button className="btn acc" type="submit" disabled={busy}>{busy ? '확인 중…' : '로그인'}</button>
          <button className="btn" type="button" onClick={() => { setMode('signup'); setErr(''); setInfo(''); }}>관리자 등록</button>
        </div>
      </form>
    );
  }
  if (phase === 'denied') {
    return (
      <div style={{ maxWidth: 440 }}>
        <h1>관리자 승인 대기</h1>
        {reqStatus === 'pending' && <div className="adm-ok" role="status">관리자 등록 신청이 접수되었습니다. ({session?.user?.email})<br />기존 관리자가 승인하면 이 계정으로 관리자 화면을 쓸 수 있습니다. 승인된 뒤 아래 [다시 확인]을 눌러 주세요.</div>}
        {reqStatus === 'rejected' && <div className="box err">관리자 등록 신청이 거절되었습니다. ({session?.user?.email})<br />필요하면 기존 관리자에게 문의해 주세요.</div>}
        {(reqStatus === 'error' || reqStatus === null || reqStatus === 'approved') && <div className="box err">로그인은 되었지만 관리자로 등록된 계정이 아닙니다. ({session?.user?.email})<br />{reqStatus === 'error' ? '신청을 접수하지 못했습니다. 개발용 DB 에 v0.8.0 SQL 이 적용되었는지 확인하거나, ' : ''}기존 관리자에게 승인을 요청해 주세요.</div>}
        <div className="cta" style={{ marginTop: 0 }}>
          <button className="btn acc" type="button" onClick={() => setTick(tick + 1)}>다시 확인</button>
          <button className="btn" type="button" onClick={logout}>로그아웃</button>
        </div>
      </div>
    );
  }
  return (
    <>
      <div className="adm-bar noprint">
        <nav>
          <Link href="/admin/">관리자 홈</Link>
          {ADMIN_MENU.map((m) => (
            <Link key={m.href} href={m.href}>{m.label}{m.href === '/admin/admins/' && pending > 0 ? ` (${pending})` : ''}</Link>
          ))}
        </nav>
        <span>{session?.user?.email} · <button type="button" className="adm-link" onClick={logout}>로그아웃</button></span>
      </div>
      {children(sb, session?.user)}
    </>
  );
}
