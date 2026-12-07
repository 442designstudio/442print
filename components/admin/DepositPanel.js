'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { won } from '@/lib/products';
import { depositOf } from '@/lib/requests';
import { PAY_STATUS, copyText, dtKo, payUrl } from '@/lib/payments';

// 견적서 화면 안의 "계약금 결제" 칸: 저장된 견적서 기준으로 결제 링크를 만듭니다.
export default function DepositPanel({ sb, quoteId, total, rate, dirty }) {
  const [pays, setPays] = useState([]);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!quoteId) { setPays([]); return; }
    const { data, error } = await sb.from('quote_payments').select('*').eq('quote_id', quoteId).order('created_at', { ascending: false });
    if (error) { setMsg({ type: 'err', text: '결제 정보를 불러오지 못했습니다: ' + error.message + ' (개발용 DB 에 v0.8.0 SQL 이 적용되었는지 확인해 주세요.)' }); return; }
    setPays(data || []);
  }, [sb, quoteId]);
  useEffect(() => { setMsg(null); load(); }, [load]);

  const paid = pays.find((p) => p.status === 'paid');
  const open = pays.find((p) => p.status === 'ready' || p.status === 'failed');
  const valid = rate > 0 && rate <= 100;
  const est = valid ? depositOf(total, rate) : null;

  async function create() {
    if (open && !window.confirm('이전에 만든 결제 링크는 사용할 수 없게 됩니다. 새 링크를 만들까요?')) return;
    setBusy(true); setMsg(null);
    const { data, error } = await sb.rpc('create_deposit_payment', { p_quote_id: quoteId });
    setBusy(false);
    if (error) { setMsg({ type: 'err', text: '링크를 만들지 못했습니다: ' + error.message }); return; }
    const ok = await copyText(payUrl(data.token));
    setMsg({ type: 'ok', text: `계약금 ${won(Number(data.amount))} 결제 링크를 만들었습니다.` + (ok ? ' 링크가 복사되었으니 손님에게 보내 주세요.' : ' 아래 링크를 복사해 손님에게 보내 주세요.') });
    load();
  }
  async function copy(p) {
    const ok = await copyText(payUrl(p.token));
    setMsg(ok ? { type: 'ok', text: '결제 링크를 복사했습니다.' } : { type: 'err', text: '복사하지 못했습니다. 링크를 직접 선택해 복사해 주세요.' });
  }

  return (
    <div className="box">
      <h2 style={{ marginTop: 0 }}>계약금 결제</h2>
      {msg && <div className={msg.type === 'ok' ? 'adm-ok' : 'box err'} role="status">{msg.text}</div>}
      {!quoteId && <p className="note" style={{ margin: 0 }}>견적서를 저장하면 계약금 결제 링크를 만들 수 있습니다.</p>}
      {quoteId && !valid && <p className="note" style={{ margin: 0 }}>위쪽 [계약금 비율]이 0이거나 100을 넘어 결제 링크를 만들 수 없습니다. 비율을 고치고 견적서를 저장해 주세요.</p>}
      {quoteId && valid && (
        <>
          <p style={{ margin: '0 0 8px' }}>계약금 {rate}% 예상 {won(est.deposit)} · 잔금 {won(est.balance)} <span className="note">(부가세 포함 합계 {won(total)} 기준)</span></p>
          {dirty && <div className="box err">견적서가 저장된 내용과 달라졌습니다. 결제 링크는 <b>저장된 견적서</b> 기준으로 만들어지므로 먼저 [견적서 저장]을 눌러 주세요.</div>}
          {paid ? (
            <div className="adm-ok">이미 계약금이 결제되었습니다. ({paid.approved_at ? dtKo(paid.approved_at) : ''} · {won(Number(paid.amount))})</div>
          ) : (
            <button className="btn acc" type="button" disabled={busy || dirty} onClick={create}>{busy ? '만드는 중…' : open ? '새 결제 링크 만들기(이전 링크 취소)' : '계약금 결제 링크 만들기'}</button>
          )}
          {open && !paid && (
            <div style={{ marginTop: 10 }}>
              <div className="note" style={{ margin: '0 0 4px' }}>현재 링크 · {PAY_STATUS[open.status]} · {won(Number(open.amount))}</div>
              <input readOnly value={payUrl(open.token)} onFocus={(e) => e.target.select()} aria-label="결제 링크" />
              <div className="adm-tools"><button type="button" className="adm-mini" onClick={() => copy(open)}>링크 복사</button></div>
            </div>
          )}
          {pays.length > 0 && <p className="note" style={{ marginBottom: 0 }}>결제 기록 {pays.length}건 · 자세한 내용은 <Link href="/admin/payments/" style={{ textDecoration: 'underline' }}>결제 내역</Link></p>}
        </>
      )}
    </div>
  );
}
