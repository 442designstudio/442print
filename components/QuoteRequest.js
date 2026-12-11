'use client';
import { useState } from 'react';
import { won } from '@/lib/products';
import { submitWithFiles, depositOf, DEPOSIT_RATE, PRIVACY_TEXT } from '@/lib/requests';
import OrderDone from '@/components/OrderDone';
import TurnstileBox, { TURNSTILE_SITE_KEY } from '@/components/TurnstileBox';

// 상품 견적 화면의 "주문하기" 버튼 아래: 대량 주문·견적 요청(+계약금 30% 방식 희망)
export default function QuoteRequest({ product, sel, qty, result, extra, files = [] }) {
  const [v, setV] = useState({ name: '', company: '', phone: '', email: '', message: '', deposit: true, consent: false, website: '' });
  const [token, setToken] = useState('');
  const [tsKey, setTsKey] = useState(0);
  const [state, setState] = useState({ busy: false, done: false, err: '', result: null, step: '' });
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value });
  const dep = depositOf(result.total);

  async function send(e) {
    e.preventDefault();
    if (v.website) { setState({ busy: false, done: true, err: '', result: null, step: '' }); return; } // 자동 입력 방지용 숨은 칸이 채워지면 조용히 무시
    if (!v.consent) { setState({ ...state, err: '개인정보 수집·이용에 동의해 주세요.' }); return; }
    setState({ busy: true, done: false, err: '', result: null, step: '' });
    const labels = product.groups.map((g) => ({ group: g.label, label: g.choices.find((c) => c.v === sel[g.key])?.label || '' }));
    const res = await submitWithFiles({
      kind: 'product',
      customer_name: v.name.trim(), company: v.company.trim(), phone: v.phone.trim(), email: v.email.trim(),
      message: v.message.trim(), wants_deposit: v.deposit, consent: true,
      product_slug: product.slug, product_name: product.name, qty,
      selections: { sel, labels },
      price_snapshot: { unit: result.unit, supply: result.supply, vat: result.vat, total: result.total },
      detail: { ...(extra || {}), fileNames: files.map((f) => f.name) },
    }, files, (p) => setState((st) => ({ ...st, step: p.state === 'uploading' ? `파일 올리는 중 (${p.index + 1}/${p.total}) ${p.name}` : st.step })), token);
    setTsKey((k) => k + 1); // 확인 토큰은 1회용이라 접수 때마다 새로 받습니다
    setState({ busy: false, done: res.ok, err: res.ok ? '' : res.error, result: res.ok ? res : null, step: '' });
  }

  if (state.done) {
    return <div style={{ marginTop: 22 }}>{state.result ? <OrderDone result={state.result} /> : <div className="adm-ok" role="status">견적 요청이 접수되었습니다.</div>}</div>;
  }

  return (
    <section className="qreq" aria-label="대량 주문 및 견적 요청">
      <h2>대량 주문 · 견적 문의</h2>
      <p className="note">수량이 많거나 사양을 조정하고 싶으신가요? 지금 선택하신 내용({product.name} {qty.toLocaleString('ko-KR')}{product.unit})으로 담당자에게 견적을 요청하세요. 협의한 금액으로 견적서를 보내 드립니다.</p>
      <form onSubmit={send}>
        <div className="row2">
          <div className="f"><label htmlFor="qr-name">이름</label><input id="qr-name" required maxLength={60} value={v.name} onChange={set('name')} autoComplete="name" /></div>
          <div className="f"><label htmlFor="qr-company">업체명 (선택)</label><input id="qr-company" maxLength={80} value={v.company} onChange={set('company')} autoComplete="organization" /></div>
          <div className="f"><label htmlFor="qr-phone">연락처</label><input id="qr-phone" required type="tel" minLength={5} maxLength={30} value={v.phone} onChange={set('phone')} autoComplete="tel" /></div>
          <div className="f"><label htmlFor="qr-email">이메일 (선택)</label><input id="qr-email" type="email" maxLength={120} value={v.email} onChange={set('email')} autoComplete="email" /></div>
        </div>
        <div className="f"><label htmlFor="qr-msg">요청사항</label><textarea id="qr-msg" maxLength={2000} value={v.message} onChange={set('message')} placeholder="원하시는 수량·납기·사양 변경 등을 적어 주세요" /></div>
        <div style={{ position: 'absolute', left: '-9999px' }} aria-hidden="true"><label>웹사이트<input tabIndex={-1} autoComplete="off" value={v.website} onChange={set('website')} /></label></div>

        <label className="qreq-check">
          <input type="checkbox" checked={v.deposit} onChange={(e) => setV({ ...v, deposit: e.target.checked })} />
          <span>계약금 {DEPOSIT_RATE}%를 먼저 결제하는 방식으로 진행하고 싶어요</span>
        </label>
        {v.deposit && (
          <div className="box" style={{ marginTop: 0 }}>
            현재 선택 기준 합계 {won(result.total)} (부가세 포함) 중 <b>계약금 약 {won(dep.deposit)}</b>, 잔금 약 {won(dep.balance)}입니다.
            <br /><span className="note">협의 후 견적 금액이 달라지면 계약금도 함께 달라집니다. 결제 연결은 준비 중이며, 현재는 담당자가 견적서와 함께 계약금 결제 방법을 안내해 드립니다.</span>
          </div>
        )}

        <label className="qreq-check">
          <input type="checkbox" checked={v.consent} onChange={(e) => setV({ ...v, consent: e.target.checked })} />
          <span>개인정보 수집·이용에 동의합니다. <span className="note">{PRIVACY_TEXT}</span> <a href="/privacy/" target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'underline' }}>전문 보기</a></span>
        </label>
        {state.err && <div className="box err" role="alert">{state.err}</div>}
        <TurnstileBox onToken={setToken} resetKey={tsKey} />
        <button className="btn buy" type="submit" disabled={state.busy || (TURNSTILE_SITE_KEY && !token)}>{state.busy ? (state.step || '보내는 중…') : files.length ? `견적 요청 보내기 (파일 ${files.length}개 함께 올림)` : '견적 요청 보내기'}</button>
        {files.length === 0 && <p className="note">파일은 위 "파일 선택"에서 고르시면 접수와 함께 올라가고, 접수 후 주문 조회 화면에서 추가로 올릴 수도 있습니다.</p>}
      </form>
    </section>
  );
}
