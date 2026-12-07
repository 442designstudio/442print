'use client';
import { useState } from 'react';
import { won } from '@/lib/products';
import { submitRequest, depositOf, DEPOSIT_RATE, PRIVACY_TEXT } from '@/lib/requests';

// 상품 견적 화면의 "주문하기" 버튼 아래: 대량 주문·견적 요청(+계약금 30% 방식 희망)
export default function QuoteRequest({ product, sel, qty, result, extra }) {
  const [v, setV] = useState({ name: '', company: '', phone: '', email: '', message: '', deposit: true, consent: false, website: '' });
  const [state, setState] = useState({ busy: false, done: false, err: '' });
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value });
  const dep = depositOf(result.total);

  async function send(e) {
    e.preventDefault();
    if (v.website) { setState({ busy: false, done: true, err: '' }); return; } // 자동 입력 방지용 숨은 칸이 채워지면 조용히 무시
    if (!v.consent) { setState({ ...state, err: '개인정보 수집·이용에 동의해 주세요.' }); return; }
    setState({ busy: true, done: false, err: '' });
    const labels = product.groups.map((g) => ({ group: g.label, label: g.choices.find((c) => c.v === sel[g.key])?.label || '' }));
    const res = await submitRequest({
      kind: 'product',
      customer_name: v.name.trim(), company: v.company.trim(), phone: v.phone.trim(), email: v.email.trim(),
      message: v.message.trim(), wants_deposit: v.deposit, consent: true,
      product_slug: product.slug, product_name: product.name, qty,
      selections: { sel, labels },
      price_snapshot: { unit: result.unit, supply: result.supply, vat: result.vat, total: result.total },
      detail: extra || {},
    });
    setState({ busy: false, done: res.ok, err: res.ok ? '' : res.error });
  }

  if (state.done) {
    return <div className="adm-ok" role="status" style={{ marginTop: 22 }}>견적 요청이 접수되었습니다. 담당자가 확인 후 입력하신 연락처로 견적서를 보내 드립니다. 감사합니다.</div>;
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
        <button className="btn buy" type="submit" disabled={state.busy}>{state.busy ? '보내는 중…' : '견적 요청 보내기'}</button>
        <p className="note">첨부하실 파일은 접수 후 담당자가 안내하는 방법으로 보내 주세요. (파일 업로드는 다음 단계에서 연결됩니다.)</p>
      </form>
    </section>
  );
}
