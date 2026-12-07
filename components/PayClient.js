'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { won } from '@/lib/products';
import { SITE } from '@/lib/site';
import { REFUND_SUMMARY } from '@/lib/legal';

const SDK_URL = 'https://js.tosspayments.com/v2/standard';
const CLIENT_KEY = process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY || '';
const dt = (d) => new Date(d).toLocaleString('ko-KR', { dateStyle: 'medium', timeStyle: 'short' });

function loadToss() {
  return new Promise((resolve, reject) => {
    if (window.TossPayments) { resolve(window.TossPayments); return; }
    const old = document.querySelector(`script[src="${SDK_URL}"]`);
    const s = old || document.createElement('script');
    s.addEventListener('load', () => (window.TossPayments ? resolve(window.TossPayments) : reject(new Error('sdk'))));
    s.addEventListener('error', () => reject(new Error('sdk')));
    if (!old) { s.src = SDK_URL; s.async = true; document.head.appendChild(s); }
  });
}

function Summary({ p }) {
  return (
    <div className="box">
      {p.seller && <div className="note" style={{ margin: '0 0 6px' }}>{p.seller}</div>}
      <div><b>{p.orderName}</b></div>
      {p.items.length > 0 && <ul style={{ margin: '8px 0', paddingLeft: 18, fontSize: 14 }}>{p.items.map((it, i) => <li key={i}>{it.name}{it.spec ? ` (${it.spec})` : ''} × {it.qty.toLocaleString('ko-KR')}</li>)}</ul>}
      <div className="note" style={{ margin: '8px 0 0' }}>견적 합계(부가세 포함) {won(p.total)} · 계약금 {p.rate}% · 잔금 {won(p.balance)} (잔금은 별도로 안내드립니다)</div>
      <div style={{ fontSize: 22, fontWeight: 800, marginTop: 10 }}>지금 결제할 계약금 {won(p.amount)}</div>
    </div>
  );
}

// 손님용 계약금 결제 화면 하나(mode: pay | success | fail)
export default function PayClient({ mode, token }) {
  const [state, setState] = useState({ phase: 'loading' }); // loading | ready | done | error
  const [payBusy, setPayBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [agree, setAgree] = useState(false);
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return; // 개발 모드에서 같은 처리가 두 번 도는 것 방지(결제 승인은 한 번만)
    ran.current = true;
    const qs = new URLSearchParams(window.location.search);
    (async () => {
      try {
        if (mode === 'fail') {
          setState({ phase: 'error', message: qs.get('message') || '결제가 완료되지 않았습니다.', code: qs.get('code') });
          return;
        }
        if (mode === 'success') {
          const res = await fetch('/api/pay-confirm/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token, paymentKey: qs.get('paymentKey'), orderId: qs.get('orderId'), amount: Number(qs.get('amount')) }),
          });
          const j = await res.json().catch(() => ({}));
          if (j.ok) setState({ phase: 'done', payment: j.payment });
          else setState({ phase: 'error', message: j.message || '결제 확인에 실패했습니다.' });
          return;
        }
        const res = await fetch(`/api/pay-info/${token}/`, { cache: 'no-store' });
        const j = await res.json().catch(() => ({}));
        if (j.ok) setState({ phase: 'ready', p: j.payment });
        else setState({ phase: 'error', message: j.message || '결제 정보를 불러오지 못했습니다.', noRetry: true });
      } catch {
        setState({ phase: 'error', message: '연결에 문제가 있습니다. 잠시 후 다시 시도해 주세요.' });
      }
    })();
  }, [mode, token]);

  async function pay(method) {
    const p = state.p;
    setNotice(''); setPayBusy(true);
    try {
      if (!CLIENT_KEY) throw Object.assign(new Error('nokey'), { friendly: '결제 설정이 아직 되어 있지 않습니다. 업체에 문의해 주세요.' });
      const TossPayments = await loadToss();
      const payment = TossPayments(CLIENT_KEY).payment({ customerKey: TossPayments.ANONYMOUS });
      const base = `${window.location.origin}/pay/${token}`;
      await payment.requestPayment({
        method,
        amount: { currency: 'KRW', value: p.amount },
        orderId: p.orderId,
        orderName: p.orderName,
        successUrl: `${base}/success/`,
        failUrl: `${base}/fail/`,
        ...(p.customerEmail ? { customerEmail: p.customerEmail } : {}),
        ...(p.customerName ? { customerName: p.customerName } : {}),
      });
    } catch (e) {
      if (e?.code === 'USER_CANCEL') setNotice('결제를 취소하셨습니다. 다시 하시려면 아래 버튼을 눌러 주세요.');
      else setNotice(e?.friendly || e?.message || '결제창을 열지 못했습니다. 잠시 후 다시 시도해 주세요.');
    }
    setPayBusy(false);
  }

  if (state.phase === 'loading') return <p className="note">{mode === 'success' ? '결제를 확인하고 있습니다. 이 화면을 닫지 말아 주세요…' : '불러오는 중입니다…'}</p>;

  if (state.phase === 'error') {
    return (
      <div>
        <h1>{mode === 'success' ? '결제 확인 실패' : mode === 'fail' ? '결제가 완료되지 않았습니다' : '결제 링크 오류'}</h1>
        <div className="box err">{state.message}{state.code ? ` (${state.code})` : ''}</div>
        {!state.noRetry && mode !== 'pay' && <div className="cta" style={{ marginTop: 0 }}><Link className="btn acc" href={`/pay/${token}/`}>결제 화면으로 돌아가기</Link></div>}
        <p className="note">문제가 계속되면 업체로 연락해 주세요. {SITE.phone}</p>
      </div>
    );
  }

  if (state.phase === 'done') {
    const pm = state.payment;
    return (
      <div>
        <h1>계약금 결제가 완료되었습니다</h1>
        <div className="adm-ok" role="status">{pm.already ? '이미 결제가 완료된 건입니다. ' : ''}{won(pm.amount)} 결제 · {pm.approvedAt ? dt(pm.approvedAt) : ''}{pm.method ? ` · ${pm.method}` : ''}</div>
        <div className="box"><b>{pm.orderName}</b><div className="note" style={{ margin: '6px 0 0' }}>다음 순서(파일 확인·제작·잔금 안내)는 담당자가 연락드립니다.</div></div>
        {pm.receiptUrl && <p><a href={pm.receiptUrl} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'underline' }}>영수증 보기</a></p>}
        <p className="note">문의 {SITE.phone}</p>
      </div>
    );
  }

  const p = state.p;
  const test = CLIENT_KEY.startsWith('test_');
  return (
    <div>
      <h1>계약금 결제</h1>
      {test && <div className="box">테스트 결제 모드입니다. 실제 돈은 빠져나가지 않습니다.</div>}
      <Summary p={p} />
      {p.status === 'paid' && <div className="adm-ok">이미 계약금이 결제된 건입니다.{p.approvedAt ? ` (${dt(p.approvedAt)})` : ''}{p.receiptUrl && <> <a href={p.receiptUrl} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'underline' }}>영수증</a></>}</div>}
      {p.status === 'canceled' && <div className="box err">취소된 결제 링크입니다. 업체에 새 링크를 요청해 주세요.</div>}
      {(p.status === 'ready' || p.status === 'failed') && (
        <>
          {p.status === 'failed' && <div className="box err">이전 결제가 완료되지 않았습니다. 다시 결제하실 수 있습니다.</div>}
          {notice && <div className="box err" role="status">{notice}</div>}
          <div className="box pay-terms">
            <b>환불·취소 규정 안내</b>
            <ul>{REFUND_SUMMARY.map((t, i) => <li key={i}>{t}</li>)}</ul>
            <div className="note" style={{ marginTop: 8 }}>인쇄물은 주문에 따라 하나씩 만드는 주문제작 상품이라 제작이 시작되면 취소할 수 없습니다. 자세한 내용: <a href="/refund/" target="_blank" rel="noopener noreferrer">환불·취소 규정</a> · <a href="/terms/" target="_blank" rel="noopener noreferrer">이용약관</a> · <a href="/privacy/" target="_blank" rel="noopener noreferrer">개인정보처리방침</a></div>
          </div>
          <label className="qreq-check">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
            <span>위 환불·취소 규정(제작 시작 후 환불 불가)과 이용약관을 확인했으며 동의합니다.</span>
          </label>
          <div className="cta" style={{ marginTop: 0 }}>
            <button className="btn acc" type="button" disabled={payBusy || !agree} onClick={() => pay('CARD')}>카드로 결제</button>
            <button className="btn" type="button" disabled={payBusy || !agree} onClick={() => pay('TRANSFER')}>계좌이체로 결제</button>
          </div>
          {!agree && <p className="note">동의에 체크하시면 결제 버튼이 켜집니다.</p>}
          <p className="note">결제 대행: 토스페이먼츠</p>
        </>
      )}
    </div>
  );
}
