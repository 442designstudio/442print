'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { won } from '@/lib/products';
import { fmtOrderNo, fmtBytes } from '@/lib/orderFilesShared';

export const STATUS = { new: '신규', working: '진행 중', quoted: '견적 발송', closed: '종료' };
// 파일 서버(/api/order-admin) 호출: 로그인한 관리자 토큰으로만 동작합니다.
async function fileApi(sb, body) {
  const { data } = await sb.auth.getSession();
  try {
    const res = await fetch('/api/order-admin/', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data?.session?.access_token || ''}` }, body: JSON.stringify(body) });
    return (await res.json().catch(() => null)) || { ok: false, message: '서버 응답을 읽지 못했습니다.' };
  } catch { return { ok: false, message: '서버에 연결하지 못했습니다.' }; }
}

// 요청 한 건의 첨부 파일 목록(내려받기·삭제)
function RequestFiles({ sb, requestId, onMsg }) {
  const [files, setFiles] = useState(null);
  const load = useCallback(async () => {
    const { data } = await sb.from('request_files').select('id, name, size, status, uploaded_at, expires_at').eq('request_id', requestId).eq('status', 'ready').order('uploaded_at', { ascending: true });
    setFiles(data || []);
  }, [sb, requestId]);
  useEffect(() => { load(); }, [load]);
  async function download(f) {
    const r = await fileApi(sb, { action: 'url', fileId: f.id });
    if (!r.ok) { onMsg({ type: 'err', text: r.message || '내려받기 주소를 만들지 못했습니다.' }); return; }
    window.open(r.url, '_blank', 'noopener');
  }
  async function del(f) {
    if (!window.confirm(`"${f.name}" 파일을 삭제할까요? 되돌릴 수 없습니다.`)) return;
    const r = await fileApi(sb, { action: 'delete', fileId: f.id });
    onMsg(r.ok ? { type: 'ok', text: '파일을 삭제했습니다.' } : { type: 'err', text: r.message || '삭제하지 못했습니다.' });
    load();
  }
  if (files === null) return null;
  return (
    <div className="box">
      <b>첨부 파일 {files.length}개</b> <span className="note">(접수 후 90일까지 보관, 그 뒤 자동 삭제)</span>
      {files.length === 0 && <div className="note" style={{ marginTop: 6 }}>올라온 파일이 없습니다.</div>}
      <ul className="fp-list">
        {files.map((f) => (
          <li key={f.id}>
            <span>{f.name} <small>({fmtBytes(Number(f.size))})</small></span>
            <span className="adm-tools"><button type="button" className="adm-mini" onClick={() => download(f)}>내려받기</button> <button type="button" className="adm-mini del" onClick={() => del(f)}>삭제</button></span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const dt = (d) => new Date(d).toLocaleString('ko-KR', { dateStyle: 'short', timeStyle: 'short' });

// 요청 한 건의 내용을 읽기 좋게 보여 주는 부분(견적서 화면에서도 같이 씁니다)
export function RequestSummary({ r }) {
  const labels = Array.isArray(r.selections?.labels) ? r.selections.labels : [];
  const d = r.detail || {};
  const snap = r.price_snapshot;
  return (
    <div className="box">
      <div><b>{r.customer_name}</b>{r.company && <> · {r.company}</>} <span className={'adm-badge ' + r.status}>{STATUS[r.status] || r.status}</span></div>
      {r.order_no && <div className="note" style={{ margin: '4px 0 0' }}>주문번호 <b>{fmtOrderNo(r.order_no)}</b></div>}
      <div className="note" style={{ margin: '4px 0 8px' }}>
        <a href={`tel:${r.phone.replace(/[^0-9+]/g, '')}`} style={{ textDecoration: 'underline' }}>{r.phone}</a>
        {r.email && <> · <a href={`mailto:${r.email}`} style={{ textDecoration: 'underline' }}>{r.email}</a></>} · 접수 {dt(r.created_at)}
      </div>
      {r.kind === 'product' ? (
        <div>
          <b>{r.product_name}</b> {r.qty?.toLocaleString('ko-KR')}
          {labels.length > 0 && <div>{labels.map((l) => `${l.group}: ${l.label}`).join(' / ')}</div>}
          {snap && <div className="note">손님 화면 견적 당시: 공급가 {won(snap.supply)} · 합계 {won(snap.total)} (부가세 포함)</div>}
          {d.size && <div>크기: {d.size}</div>}
          {d.design && <div className="note">디자인: {d.design}{Array.isArray(d.fileNames) && d.fileNames.length > 0 ? ` · 파일명 ${d.fileNames.join(', ')}` : d.fileName ? ` · 파일명 ${d.fileName}` : ''}</div>}
        </div>
      ) : (
        <div>
          <b>맞춤 주문 · {d.item}</b>
          <div>규격 {d.size || '-'} · 수량 {d.qty || '-'} · 희망 납기 {d.due || '-'}</div>
          {d.spec && <div>용지·후가공: {d.spec}</div>}
          <div className="note">디자인: {d.design}{Array.isArray(d.fileNames) && d.fileNames.length > 0 ? ` · 파일명 ${d.fileNames.join(', ')}` : ''}</div>
        </div>
      )}
      {r.message && <div style={{ whiteSpace: 'pre-line', marginTop: 8 }}>요청사항: {r.message}</div>}
      {r.wants_deposit && <div style={{ marginTop: 8 }}>✔ 계약금 30% 선결제 방식 희망</div>}
    </div>
  );
}

export default function RequestsAdmin({ sb }) {
  const [list, setList] = useState(null);
  const [filter, setFilter] = useState('open'); // open | all | 상태값
  const [sel, setSel] = useState(null);
  const [quotes, setQuotes] = useState([]);
  const [memo, setMemo] = useState('');
  const [status, setStatus] = useState('new');
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await sb.from('quote_requests').select('*').order('created_at', { ascending: false }).limit(200);
    if (error) { setMsg({ type: 'err', text: '요청 목록을 불러오지 못했습니다: ' + error.message }); setList([]); return []; }
    setList(data);
    return data;
  }, [sb]);
  useEffect(() => { load(); }, [load]);
  // 이 화면을 열 때 보관 기간이 지난 파일·올리다 만 파일을 자동으로 정리합니다(조용히, 지운 게 있을 때만 안내)
  useEffect(() => {
    fileApi(sb, { action: 'cleanup' }).then((r) => { if (r.ok && r.deleted > 0) setMsg({ type: 'ok', text: `보관 기간(90일)이 지난 파일 ${r.deleted}개를 정리했습니다.` }); });
  }, [sb]);

  async function open(r) {
    setSel(r); setMemo(r.admin_memo || ''); setStatus(r.status); setMsg(null);
    const { data } = await sb.from('quotes').select('id, total, created_at').eq('request_id', r.id).order('created_at', { ascending: false });
    setQuotes(data || []);
  }

  async function save() {
    setBusy(true); setMsg(null);
    const { data, error } = await sb.from('quote_requests').update({ status, admin_memo: memo.trim() || null }).eq('id', sel.id).select('id');
    setBusy(false);
    if (error || !data || data.length !== 1) { setMsg({ type: 'err', text: '저장하지 못했습니다.' + (error ? ' ' + error.message : '') }); return; }
    const rows = await load();
    const fresh = rows.find((x) => x.id === sel.id);
    if (fresh) setSel(fresh);
    setMsg({ type: 'ok', text: '저장했습니다.' });
  }

  async function remove() {
    if (!window.confirm('이 견적 요청을 삭제할까요? 되돌릴 수 없습니다. (이미 만든 견적서는 남습니다)')) return;
    const purged = await fileApi(sb, { action: 'purge', requestId: sel.id }); // 저장 공간의 파일부터 지웁니다(요청만 지우면 파일이 남음)
    if (!purged.ok) { setMsg({ type: 'err', text: '첨부 파일을 먼저 지우지 못해 삭제를 중단했습니다. ' + (purged.message || '') }); return; }
    const { data, error } = await sb.from('quote_requests').delete().eq('id', sel.id).select('id');
    if (error || !data || data.length !== 1) { setMsg({ type: 'err', text: '삭제하지 못했습니다.' }); return; }
    setSel(null); await load(); setMsg({ type: 'ok', text: '삭제했습니다.' });
  }

  if (list === null) return <p className="note">불러오는 중입니다…</p>;
  const shown = list.filter((r) => (filter === 'all' ? true : filter === 'open' ? r.status !== 'closed' : r.status === filter));
  const count = (s) => list.filter((r) => r.status === s).length;

  return (
    <div>
      <h1>견적 요청</h1>
      <p className="sub">손님이 상품 견적 화면이나 맞춤 주문에서 보낸 요청입니다. 요청을 열어 [견적서 만들기]를 누르면 내용이 견적서에 채워지고, 가격을 조정해 저장할 수 있습니다.</p>

      <div className="chips" style={{ marginBottom: 14 }}>
        <button type="button" className={filter === 'open' ? 'chip on' : 'chip'} onClick={() => setFilter('open')}>진행할 것 ({list.length - count('closed')})</button>
        <button type="button" className={filter === 'new' ? 'chip on' : 'chip'} onClick={() => setFilter('new')}>신규 ({count('new')})</button>
        <button type="button" className={filter === 'quoted' ? 'chip on' : 'chip'} onClick={() => setFilter('quoted')}>견적 발송 ({count('quoted')})</button>
        <button type="button" className={filter === 'closed' ? 'chip on' : 'chip'} onClick={() => setFilter('closed')}>종료 ({count('closed')})</button>
        <button type="button" className={filter === 'all' ? 'chip on' : 'chip'} onClick={() => setFilter('all')}>전체</button>
      </div>

      {msg && <div className={msg.type === 'ok' ? 'adm-ok' : 'box err'} role="status">{msg.text}</div>}

      <div className="adm-list">
        {shown.length === 0 && <div className="box">해당하는 요청이 없습니다.</div>}
        {shown.map((r) => (
          <button key={r.id} type="button" className={'adm-item' + (sel?.id === r.id ? ' on' : '')} onClick={() => open(r)}>
            <span><span className={'adm-badge ' + r.status}>{STATUS[r.status]}</span> <b>{r.customer_name}</b>{r.company && <small> · {r.company}</small>} — {r.kind === 'product' ? `${r.product_name} ${r.qty?.toLocaleString('ko-KR')}` : `맞춤 ${r.detail?.item || ''}`}</span>
            <small>{dt(r.created_at)}</small>
          </button>
        ))}
      </div>

      {sel && (
        <div>
          <h2>요청 #{sel.id}</h2>
          <RequestSummary r={sel} />
          <RequestFiles key={sel.id} sb={sb} requestId={sel.id} onMsg={setMsg} />
          <div className="cta" style={{ marginTop: 0 }}>
            <Link className="btn acc" href={`/admin/quote/?request=${sel.id}`}>견적서 만들기</Link>
            <Link className="btn" href={`/admin/workorder/?id=${sel.id}`}>작업지시서</Link>
          </div>
          {quotes.length > 0 && (
            <div className="box">
              <b>이 요청으로 만든 견적서</b>
              {quotes.map((q) => (
                <div key={q.id} style={{ marginTop: 6 }}>
                  <Link href={`/admin/quote/?id=${q.id}`} style={{ textDecoration: 'underline' }}>No. {String(q.id).padStart(4, '0')}</Link> · {won(Number(q.total))} · {dt(q.created_at)}
                </div>
              ))}
            </div>
          )}
          <div className="adm-row" style={{ marginTop: 14 }}>
            <div className="f"><label htmlFor="rq-status">진행 상태</label>
              <select id="rq-status" value={status} onChange={(e) => setStatus(e.target.value)}>{Object.entries(STATUS).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>
            </div>
          </div>
          <div className="f"><label htmlFor="rq-memo">내부 메모 (손님에게 보이지 않음)</label><textarea id="rq-memo" maxLength={2000} value={memo} onChange={(e) => setMemo(e.target.value)} /></div>
          <div className="cta">
            <button type="button" className="btn" disabled={busy} onClick={save}>{busy ? '저장 중…' : '상태·메모 저장'}</button>
            <button type="button" className="btn" style={{ color: '#ffa3a3' }} onClick={remove}>요청 삭제</button>
          </div>
        </div>
      )}
    </div>
  );
}
