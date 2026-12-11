'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { won } from '@/lib/products';
import { fmtOrderNo, fmtBytes } from '@/lib/orderFilesShared';
import { SITE } from '@/lib/site';

// 작업지시서(인쇄용): 견적 요청 한 건의 주문 내용·파일 목록·작업 점검표를 한 장으로 보여 주고 [인쇄]로 종이나 PDF 로 저장합니다.
// 주소: /admin/workorder/?id=<요청번호>  (관리자 → 견적 요청 → 요청을 열고 [작업지시서] 버튼)
const STATUS = { new: '신규', working: '진행 중', quoted: '견적 발송', closed: '종료' };
const dt = (d) => new Date(d).toLocaleString('ko-KR', { dateStyle: 'medium', timeStyle: 'short' });

export default function WorkOrder({ sb }) {
  const [st, setSt] = useState({ loading: true, err: '', r: null, files: [], quotes: [] });

  useEffect(() => {
    const id = Number(new URLSearchParams(window.location.search).get('id'));
    if (!Number.isInteger(id) || id <= 0) { setSt({ loading: false, err: '요청 번호가 없습니다. 견적 요청 화면에서 요청을 열고 [작업지시서]를 눌러 주세요.', r: null, files: [], quotes: [] }); return; }
    (async () => {
      const { data: r, error } = await sb.from('quote_requests').select('*').eq('id', id).maybeSingle();
      if (error || !r) { setSt({ loading: false, err: '요청을 찾을 수 없습니다.', r: null, files: [], quotes: [] }); return; }
      const [{ data: files }, { data: quotes }] = await Promise.all([
        sb.from('request_files').select('id, name, size').eq('request_id', id).eq('status', 'ready').order('uploaded_at', { ascending: true }),
        sb.from('quotes').select('id, total, created_at').eq('request_id', id).order('created_at', { ascending: false }),
      ]);
      setSt({ loading: false, err: '', r, files: files || [], quotes: quotes || [] });
    })();
  }, [sb]);

  if (st.loading) return <p className="note">불러오는 중입니다…</p>;
  if (st.err) return <div className="box err">{st.err} <Link href="/admin/requests/" style={{ textDecoration: 'underline' }}>견적 요청으로</Link></div>;
  const { r, files, quotes } = st;
  const d = r.detail || {};
  const labels = Array.isArray(r.selections?.labels) ? r.selections.labels : [];
  const snap = r.price_snapshot;
  const names = Array.isArray(d.fileNames) ? d.fileNames : d.fileName ? [d.fileName] : [];
  const rows = r.kind === 'product'
    ? [['상품', `${r.product_name || ''}`], ['수량', r.qty ? Number(r.qty).toLocaleString('ko-KR') : '-'], ...labels.map((l) => [l.group, l.label]), ['치수', d.size || '-'], ['디자인', d.design || '-']]
    : [['품목', d.item || '-'], ['규격', d.size || '-'], ['수량', d.qty || '-'], ['용지·후가공', d.spec || '-'], ['희망 납기', d.due || '-'], ['디자인', d.design || '-']];

  return (
    <div className="wo">
      <div className="wo-tools no-print">
        <button type="button" className="btn buy" onClick={() => window.print()}>인쇄 / PDF 로 저장</button>
        <Link className="btn" href="/admin/requests/">← 견적 요청</Link>
        <span className="note">인쇄 창에서 “PDF로 저장”을 고르면 파일로 저장됩니다.</span>
      </div>

      <h1 className="wo-title">작업지시서</h1>
      <table className="wo-table">
        <tbody>
          <tr><th>주문번호</th><td><b>{r.order_no ? fmtOrderNo(r.order_no) : `#${r.id}`}</b></td><th>접수일</th><td>{dt(r.created_at)}</td></tr>
          <tr><th>고객</th><td>{r.customer_name}{r.company ? ` · ${r.company}` : ''}</td><th>연락처</th><td>{r.phone}{r.email ? ` / ${r.email}` : ''}</td></tr>
          <tr><th>진행 상태</th><td>{STATUS[r.status] || r.status}</td><th>희망 납기</th><td>{r.kind === 'custom' ? d.due || '-' : <>&nbsp;</>}</td></tr>
        </tbody>
      </table>

      <h2 className="wo-h">주문 내용</h2>
      <table className="wo-table">
        <tbody>{rows.map(([k, v], i) => <tr key={k + i}><th>{k}</th><td colSpan={3}>{v}</td></tr>)}</tbody>
      </table>
      {snap && <p className="wo-note">손님 화면 견적 당시: 공급가 {won(snap.supply)} · 부가세 {won(snap.vat)} · 합계 {won(snap.total)} (부가세 포함, 안내 금액){r.wants_deposit ? ' · 계약금 30% 선결제 희망' : ''}</p>}
      {quotes.length > 0 && <p className="wo-note">발행한 견적서: {quotes.map((q) => `No. ${String(q.id).padStart(4, '0')} (${won(Number(q.total))})`).join(', ')}</p>}

      <h2 className="wo-h">요청사항</h2>
      <div className="wo-box" style={{ whiteSpace: 'pre-line' }}>{r.message || '없음'}</div>

      <h2 className="wo-h">첨부 파일</h2>
      {files.length === 0 && names.length === 0 ? <div className="wo-box">없음</div> : (
        <table className="wo-table">
          <tbody>
            {files.map((f) => <tr key={f.id}><td>☐</td><td colSpan={2}>{f.name}</td><td>{fmtBytes(Number(f.size))}</td></tr>)}
            {files.length === 0 && names.map((n) => <tr key={n}><td>☐</td><td colSpan={3}>{n} <small>(접수 때 적은 파일명, 올라온 파일 없음)</small></td></tr>)}
          </tbody>
        </table>
      )}

      <h2 className="wo-h">작업 점검표</h2>
      <table className="wo-table wo-check">
        <thead><tr><th>단계</th><th>확인</th><th>담당</th><th>일자</th><th>메모</th></tr></thead>
        <tbody>
          {['파일·시안 확인', '고객 교정 승인', '용지·수량 확인', '출력·인쇄', '후가공(코팅·박·재단 등)', '검수', '포장·발송'].map((s) => <tr key={s}><td>{s}</td><td>☐</td><td /><td /><td /></tr>)}
        </tbody>
      </table>
      <h2 className="wo-h">관리자 메모</h2>
      <div className="wo-box" style={{ minHeight: 60, whiteSpace: 'pre-line' }}>{r.admin_memo || ''}</div>
      <p className="wo-foot">{SITE.name} · 인쇄일 {new Date().toLocaleDateString('ko-KR')}</p>
    </div>
  );
}
