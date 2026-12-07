'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { won } from '@/lib/products';
import { PAY_STATUS, copyText, dtKo, payUrl } from '@/lib/payments';

// 결제 내역: 계약금 결제 링크와 결제 결과
export default function PaymentsAdmin({ sb }) {
  const [list, setList] = useState(null);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await sb.from('quote_payments').select('*, quotes(customer)').order('created_at', { ascending: false }).limit(100);
    if (error) { setMsg({ type: 'err', text: '결제 내역을 불러오지 못했습니다: ' + error.message + ' (개발용 DB 에 v0.8.0 SQL 이 적용되었는지 확인해 주세요.)' }); setList([]); return; }
    setList(data);
  }, [sb]);
  useEffect(() => { load(); }, [load]);

  async function copy(p) {
    const ok = await copyText(payUrl(p.token));
    setMsg(ok ? { type: 'ok', text: '결제 링크를 복사했습니다. 손님에게 카카오톡·문자로 보내 주세요.' } : { type: 'err', text: '복사하지 못했습니다. 링크를 직접 선택해 복사해 주세요.' });
  }
  async function cancel(p) {
    if (!window.confirm('이 결제 링크를 취소할까요? 손님이 링크를 열어도 결제할 수 없게 됩니다.')) return;
    setBusy(true); setMsg(null);
    const { error } = await sb.rpc('cancel_payment_link', { p_id: p.id });
    setBusy(false);
    if (error) { setMsg({ type: 'err', text: '취소하지 못했습니다: ' + error.message }); return; }
    setMsg({ type: 'ok', text: '링크를 취소했습니다.' });
    load();
  }

  return (
    <div>
      <h1>결제 내역</h1>
      <p className="sub">견적서 화면에서 만든 계약금 결제 링크와 결제 결과입니다. 환불·취소는 아직 이 화면에서 못 하며, 토스페이먼츠 상점관리자에서 처리합니다.</p>
      {msg && <div className={msg.type === 'ok' ? 'adm-ok' : 'box err'} role="status">{msg.text}</div>}
      {list && list.length === 0 && !msg && <div className="box">아직 만든 결제 링크가 없습니다. [견적서 만들기]에서 견적서를 저장한 뒤 계약금 결제 링크를 만들 수 있습니다.</div>}
      <div className="adm-list">
        {(list || []).map((p) => (
          <div key={p.id} className="box" style={{ margin: 0 }}>
            <div><b>{p.quotes?.customer || '(받는 분 없음)'}</b> · 견적서 <Link href={`/admin/quote/?id=${p.quote_id}`} style={{ textDecoration: 'underline' }}>{String(p.quote_id).padStart(4, '0')}</Link> <span className={'adm-badge ' + p.status}>{PAY_STATUS[p.status] || p.status}</span></div>
            <div style={{ marginTop: 4 }}>계약금 {won(Number(p.amount))} <span className="note">({Number(p.rate)}% · 견적 합계 {won(Number(p.quote_total))} · 잔금 {won(Number(p.quote_total) - Number(p.amount))})</span></div>
            <div className="note" style={{ margin: '4px 0 0' }}>주문번호 {p.order_id} · 링크 생성 {dtKo(p.created_at)}</div>
            {p.status === 'paid' && (
              <div style={{ marginTop: 6 }}>승인 {p.approved_at ? dtKo(p.approved_at) : '-'} · {p.method || '-'}{p.receipt_url && <> · <a href={p.receipt_url} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'underline' }}>영수증</a></>}</div>
            )}
            {p.status === 'failed' && p.fail_message && <div className="note" style={{ margin: '6px 0 0' }}>실패 사유: {p.fail_message} (같은 링크로 다시 결제할 수 있습니다)</div>}
            {(p.status === 'ready' || p.status === 'failed') && (
              <>
                <input readOnly value={payUrl(p.token)} onFocus={(e) => e.target.select()} style={{ marginTop: 8 }} aria-label="결제 링크" />
                <div className="adm-tools">
                  <button type="button" className="adm-mini" onClick={() => copy(p)}>링크 복사</button>
                  <button type="button" className="adm-mini del" disabled={busy} onClick={() => cancel(p)}>링크 취소</button>
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
