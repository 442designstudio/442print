'use client';
import { useState } from 'react';
import { submitWithFiles, DEPOSIT_RATE, PRIVACY_TEXT } from '@/lib/requests';
import FilePicker from '@/components/FilePicker';
import OrderDone from '@/components/OrderDone';
import TurnstileBox, { TURNSTILE_SITE_KEY } from '@/components/TurnstileBox';
import NumInput from '@/components/NumInput';

const items = ['명함', '전단', '스티커', '책자', '패키지', '기타(직접 입력)'];

export default function CustomForm() {
  const [v, setV] = useState({ item: items[0], size: '', qty: '', spec: '', due: '', design: 'own', note: '', name: '', company: '', phone: '', email: '', deposit: true, consent: false, website: '' });
  const [files, setFiles] = useState([]);
  const [token, setToken] = useState('');
  const [tsKey, setTsKey] = useState(0);
  const [state, setState] = useState({ busy: false, done: false, err: '', result: null, step: '' });
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value });
  // 접수가 안 될 때를 대비한 복사용 글(카카오톡·문자로 보낼 수 있게)
  const text = `[맞춤 인쇄 견적 요청]\n품목: ${v.item}\n규격: ${v.size}\n수량: ${v.qty}\n용지·후가공: ${v.spec}\n희망 납기: ${v.due}\n디자인: ${v.design === 'own' ? '보유 파일 있음' : '디자인 의뢰 희망'}\n파일: ${files.map((f) => f.name).join(', ') || '없음'}\n요청사항: ${v.note}\n이름: ${v.name} / 연락처: ${v.phone} / 이메일: ${v.email}`;

  async function send(e) {
    e.preventDefault();
    if (v.website) { setState({ busy: false, done: true, err: '', result: null, step: '' }); return; }
    if (!v.consent) { setState({ ...state, err: '개인정보 수집·이용에 동의해 주세요.' }); return; }
    setState({ busy: true, done: false, err: '', result: null, step: '' });
    const res = await submitWithFiles({
      kind: 'custom',
      customer_name: v.name.trim(), company: v.company.trim(), phone: v.phone.trim(), email: v.email.trim(),
      message: v.note.trim(), wants_deposit: v.deposit, consent: true,
      detail: {
        item: v.item, size: v.size.trim(), qty: v.qty.trim(), spec: v.spec.trim(), due: v.due.trim(),
        design: v.design === 'own' ? '보유 파일 있음' : '디자인 의뢰 희망', fileNames: files.map((f) => f.name),
      },
    }, files, (p) => setState((st) => ({ ...st, step: p.state === 'uploading' ? `파일 올리는 중 (${p.index + 1}/${p.total}) ${p.name}` : st.step })), token);
    setTsKey((k) => k + 1); // 확인 토큰은 1회용이라 접수 때마다 새로 받습니다
    setState({ busy: false, done: res.ok, err: res.ok ? '' : res.error, result: res.ok ? res : null, step: '' });
  }

  if (state.done) return (
    <div>
      {state.result ? <OrderDone result={state.result} /> : <div className="adm-ok" role="status">견적 요청이 접수되었습니다.</div>}
      <div className="cta"><button className="btn" type="button" onClick={() => { setState({ busy: false, done: false, err: '', result: null, step: '' }); setFiles([]); setV({ ...v, consent: false }); }}>다른 견적 요청하기</button></div>
    </div>
  );

  return (
    <form onSubmit={send}>
      <div className="f"><label>품목</label><select value={v.item} onChange={set('item')}>{items.map((i) => <option key={i}>{i}</option>)}</select></div>
      <div className="row2">
        <div className="f"><label>규격(크기)</label><input maxLength={100} value={v.size} onChange={set('size')} placeholder="예: 90×50mm" /></div>
        <div className="f"><label>수량</label><NumInput loose maxLength={40} value={v.qty} onChange={set('qty')} placeholder="예: 5,000" /></div>
      </div>
      <div className="f"><label>용지·후가공 희망</label><input maxLength={200} value={v.spec} onChange={set('spec')} placeholder="예: 수입지, 금박" /></div>
      <div className="f"><label>희망 납기</label><input maxLength={100} value={v.due} onChange={set('due')} placeholder="예: 다음 주 금요일까지" /></div>
      <div className="f"><label>디자인</label><select value={v.design} onChange={set('design')}><option value="own">보유 파일이 있습니다</option><option value="req">디자인도 의뢰하고 싶습니다</option></select></div>
      <div className="f"><FilePicker files={files} setFiles={setFiles} label="파일 첨부 (여러 개 가능)" /></div>
      <div className="f"><label>요청사항</label><textarea maxLength={2000} value={v.note} onChange={set('note')} placeholder="원하시는 느낌이나 주의할 점을 자유롭게 적어 주세요" /></div>
      <div className="row2">
        <div className="f"><label>이름</label><input required maxLength={60} value={v.name} onChange={set('name')} autoComplete="name" /></div>
        <div className="f"><label>업체명 (선택)</label><input maxLength={80} value={v.company} onChange={set('company')} autoComplete="organization" /></div>
        <div className="f"><label>연락처</label><input required type="tel" minLength={5} maxLength={30} value={v.phone} onChange={set('phone')} autoComplete="tel" /></div>
        <div className="f"><label>이메일 (선택)</label><input type="email" maxLength={120} value={v.email} onChange={set('email')} autoComplete="email" /></div>
      </div>
      <div style={{ position: 'absolute', left: '-9999px' }} aria-hidden="true"><label>웹사이트<input tabIndex={-1} autoComplete="off" value={v.website} onChange={set('website')} /></label></div>

      <label className="qreq-check">
        <input type="checkbox" checked={v.deposit} onChange={(e) => setV({ ...v, deposit: e.target.checked })} />
        <span>계약금 {DEPOSIT_RATE}%를 먼저 결제하는 방식으로 진행하고 싶어요 <span className="note">(견적 확정 후 담당자가 결제 방법을 안내합니다)</span></span>
      </label>
      <label className="qreq-check">
        <input type="checkbox" checked={v.consent} onChange={(e) => setV({ ...v, consent: e.target.checked })} />
        <span>개인정보 수집·이용에 동의합니다. <span className="note">{PRIVACY_TEXT}</span> <a href="/privacy/" target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'underline' }}>전문 보기</a></span>
      </label>
      {state.err && (
        <div className="box err" role="alert">{state.err}
          <div style={{ marginTop: 8 }}>접수가 안 되면 아래 내용을 복사해 카카오톡이나 문자로 보내 주세요.</div>
          <textarea readOnly value={text} style={{ minHeight: 160, marginTop: 8 }} />
          <div className="cta"><button className="btn" type="button" onClick={() => navigator.clipboard?.writeText(text)}>내용 복사</button></div>
        </div>
      )}
      <TurnstileBox onToken={setToken} resetKey={tsKey} />
      <button className="btn acc buy" type="submit" disabled={state.busy || (TURNSTILE_SITE_KEY && !token)}>{state.busy ? (state.step || '보내는 중…') : '견적 요청 보내기'}</button>
    </form>
  );
}
