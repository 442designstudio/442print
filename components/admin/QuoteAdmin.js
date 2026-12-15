'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { won } from '@/lib/products';
import { normalizeProduct } from '@/lib/catalog';
import { SITE } from '@/lib/site';
import { quoteTotals, rowAmount, rowsFromProduct } from '@/lib/quote';
import { depositOf } from '@/lib/requests';
import { RequestSummary } from '@/components/admin/RequestsAdmin';
import DepositPanel from '@/components/admin/DepositPanel';
import NumInput from '@/components/NumInput';

const blankRow = () => ({ name: '', spec: '', qty: 1, price: 0 });
const defaultMeta = () => ({
  to: '', person: '', valid: '견적일로부터 14일', ship: 0,
  note: '납기: 파일 확정 후 영업일 기준 3~5일\n결제: 선결제 (카드·계좌이체)',
  me: SITE.studio, reg: SITE.bizNo, tel: `${SITE.phone} / ${SITE.phone2}`, deposit: 30,
});
const dateKo = (d) => new Date(d).toLocaleDateString('ko-KR');

// 상품·옵션·수량을 고르면 현재 DB 가격으로 견적서 줄을 만들어 주는 칸
function Picker({ products, onAdd }) {
  const [slug, setSlug] = useState('');
  const [sel, setSel] = useState({});
  const [qty, setQty] = useState(null);
  const p = products.find((x) => x.slug === slug) || null;
  if (products.length === 0) return <div className="box">등록된 상품이 없습니다. 먼저 상품·가격 관리에서 상품을 만들어 주세요.</div>;
  const s = p ? Object.fromEntries(p.groups.map((g) => [g.key, g.choices.find((c) => c.v === sel[g.key]) ? sel[g.key] : g.choices[0].v])) : {};
  const q = p ? (p.qtys.find((x) => x.v === qty) ? qty : p.qtys[Math.min(2, p.qtys.length - 1)].v) : null;
  return (
    <div className="box">
      <div className="f"><label htmlFor="q-prod">상품 선택</label>
        <select id="q-prod" value={slug} onChange={(e) => { setSlug(e.target.value); setSel({}); setQty(null); }}>
          <option value="">— 상품을 고르면 가격이 자동으로 채워집니다 —</option>
          {products.map((x) => <option key={x.slug} value={x.slug}>{x.name}</option>)}
        </select>
      </div>
      {p && (
        <>
          {p.groups.map((g) => (
            <div key={g.key} className="f"><label>{g.label}</label>
              <div className="chips">{g.choices.map((c) => <button key={c.v} type="button" className={s[g.key] === c.v ? 'chip on' : 'chip'} onClick={() => setSel({ ...s, [g.key]: c.v })}>{c.label}</button>)}</div>
            </div>
          ))}
          <div className="f"><label>수량 ({p.unit})</label>
            <div className="chips">{p.qtys.map((x) => <button key={x.v} type="button" className={q === x.v ? 'chip on' : 'chip'} onClick={() => setQty(x.v)}>{x.v.toLocaleString('ko-KR')}</button>)}</div>
          </div>
          <button className="btn acc" type="button" onClick={() => onAdd(rowsFromProduct(p, s, q))}>견적서에 추가</button>
          <p className="note" style={{ marginBottom: 0 }}>손님 화면과 같은 가격(공급가액)으로 들어갑니다. 다른 수량이나 협의 가격은 추가한 뒤 아래 표에서 직접 고치세요.</p>
        </>
      )}
    </div>
  );
}

export default function QuoteAdmin({ sb }) {
  const [products, setProducts] = useState([]);
  const [m, setM] = useState(defaultMeta);
  const [rows, setRows] = useState([]);
  const [quoteId, setQuoteId] = useState(null);
  const [qdate, setQdate] = useState('');
  const [saved, setSaved] = useState(null);
  const [showList, setShowList] = useState(false);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const [request, setRequest] = useState(null); // 연결된 견적 요청
  const [loaded, setLoaded] = useState(false);   // 상품 목록 로딩 끝났는지
  const [savedSig, setSavedSig] = useState(null); // 마지막으로 저장·불러온 견적서의 합계|계약금 비율 (결제 링크가 저장본 기준이라 달라졌는지 확인용)

  useEffect(() => { setQdate(dateKo(new Date())); }, []);

  useEffect(() => {
    let alive = true;
    sb.from('products').select('*').order('sort_order', { ascending: true }).order('slug', { ascending: true }).then(({ data, error }) => {
      if (!alive) return;
      if (error) { setMsg({ type: 'err', text: '상품을 불러오지 못했습니다: ' + error.message }); setLoaded(true); return; }
      setProducts((data || []).map(normalizeProduct).filter(Boolean));
      setLoaded(true);
    });
    return () => { alive = false; };
  }, [sb]);

  // 주소에 ?request=번호 (견적 요청으로 견적서 만들기) 또는 ?id=번호 (저장된 견적서 열기)가 있으면 처리
  useEffect(() => {
    if (!loaded) return;
    const qs = new URLSearchParams(window.location.search);
    const reqId = Number(qs.get('request'));
    const qid = Number(qs.get('id'));
    if (qid) { open(qid, true); return; }
    if (!reqId) return;
    let alive = true;
    sb.from('quote_requests').select('*').eq('id', reqId).maybeSingle().then(({ data, error }) => {
      if (!alive) return;
      if (error || !data) { setMsg({ type: 'err', text: '견적 요청을 불러오지 못했습니다.' }); return; }
      setRequest(data);
      setM({ ...defaultMeta(), to: data.company || data.customer_name, person: data.company ? data.customer_name : '', tel: defaultMeta().tel });
      let note = '';
      if (data.kind === 'product') {
        const p = products.find((x) => x.slug === data.product_slug);
        const sel = data.selections?.sel || {};
        if (p) {
          const okSel = Object.fromEntries(p.groups.map((g) => [g.key, g.choices.find((c) => c.v === sel[g.key]) ? sel[g.key] : g.choices[0].v]));
          const q = p.qtys.find((x) => x.v === data.qty) ? data.qty : data.qty || p.qtys[0].v;
          setRows(rowsFromProduct(p, okSel, q).map((row, i) => (i === 0 && data.detail?.size ? { ...row, spec: [row.spec, data.detail.size].filter(Boolean).join(' / ') } : row)));
          note = '현재 등록된 가격으로 채웠습니다. 협의한 가격이 있으면 아래 표에서 수량·단가를 고치세요.';
        } else {
          setRows([{ name: data.product_name || '', spec: (data.selections?.labels || []).map((l) => l.label).join(', '), qty: data.qty || 1, price: 0 }]);
          note = '이 상품이 현재 목록에 없어 가격을 채우지 못했습니다. 단가를 직접 입력해 주세요.';
        }
      } else {
        const d = data.detail || {};
        setRows([{ name: d.item || '맞춤 인쇄', spec: [d.size, d.spec].filter(Boolean).join(' / '), qty: Number(String(d.qty || '').replace(/[^0-9]/g, '')) || 1, price: 0 }]);
        note = '맞춤 주문이라 단가는 직접 입력해 주세요.';
      }
      setMsg({ type: 'ok', text: `견적 요청 #${data.id} 의 내용을 불러왔습니다. ${note}` });
    });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded]);

  const loadList = useCallback(async () => {
    const { data, error } = await sb.from('quotes').select('id, customer, total, created_at').order('created_at', { ascending: false }).limit(50);
    if (error) { setMsg({ type: 'err', text: '저장된 견적서를 불러오지 못했습니다: ' + error.message }); return; }
    setSaved(data);
  }, [sb]);
  useEffect(() => { loadList(); }, [loadList]);

  const set = (k) => (e) => setM({ ...m, [k]: e.target.value });
  const up = (i, k, val) => setRows(rows.map((r, j) => (j === i ? (k === 'qty' || k === 'price' ? { ...r, [k]: val, auto: false } : { ...r, [k]: val }) : r)));
  const { supply, vat, total } = useMemo(() => quoteTotals(rows, m.ship), [rows, m.ship]);
  const noText = quoteId ? `No. ${String(quoteId).padStart(4, '0')}` : '';

  function reset() {
    if ((rows.length > 0 || m.to) && !window.confirm('지금 작성 중인 내용을 지우고 새 견적서를 시작할까요? (저장하지 않은 내용은 사라집니다)')) return;
    setM(defaultMeta()); setRows([]); setQuoteId(null); setSavedSig(null); setRequest(null); setQdate(dateKo(new Date())); setMsg(null);
  }

  async function save() {
    if (rows.length === 0) { setMsg({ type: 'err', text: '견적서에 품목을 하나 이상 넣어 주세요.' }); return; }
    setBusy(true); setMsg(null);
    const payload = { customer: m.to.trim(), meta: { ...m, date: qdate }, items: rows, supply, vat, total, ...(request ? { request_id: request.id } : {}) };
    const res = quoteId
      ? await sb.from('quotes').update(payload).eq('id', quoteId).select('id')
      : await sb.from('quotes').insert(payload).select('id');
    setBusy(false);
    if (res.error) { setMsg({ type: 'err', text: '저장하지 못했습니다: ' + res.error.message }); return; }
    if (!res.data || res.data.length !== 1) { setMsg({ type: 'err', text: '저장되지 않았습니다. 관리자 권한을 확인해 주세요.' }); return; }
    setQuoteId(res.data[0].id);
    setSavedSig(`${total}|${Number(m.deposit)}`);
    if (request && (request.status === 'new' || request.status === 'working')) {
      await sb.from('quote_requests').update({ status: 'quoted' }).eq('id', request.id);
      setRequest({ ...request, status: 'quoted' });
    }
    setMsg({ type: 'ok', text: '견적서를 저장했습니다.' + (request ? ' 연결된 견적 요청은 \'견적 발송\' 상태로 바꿨습니다.' : '') });
    loadList();
  }

  async function open(id, silent = false) {
    if (!silent && (rows.length > 0 || m.to) && !quoteId && !window.confirm('작성 중인 견적서가 저장되지 않았습니다. 버리고 불러올까요?')) return;
    const { data, error } = await sb.from('quotes').select('*').eq('id', id).maybeSingle();
    if (error || !data) { setMsg({ type: 'err', text: '견적서를 불러오지 못했습니다.' }); return; }
    const { date, ...meta } = data.meta || {};
    setM({ ...defaultMeta(), ...meta });
    setRows(Array.isArray(data.items) ? data.items : []);
    setQuoteId(data.id);
    setSavedSig(`${Number(data.total)}|${Number(meta.deposit ?? 30)}`);
    setQdate(date || dateKo(data.created_at));
    setShowList(false);
    if (data.request_id) {
      const { data: rq } = await sb.from('quote_requests').select('*').eq('id', data.request_id).maybeSingle();
      setRequest(rq || null);
    } else setRequest(null);
    setMsg({ type: 'ok', text: `견적서 ${String(data.id).padStart(4, '0')} 을(를) 불러왔습니다.` });
  }

  async function removeSaved(id) {
    if (!window.confirm('이 저장된 견적서를 삭제할까요? 되돌릴 수 없습니다.')) return;
    const { data, error } = await sb.from('quotes').delete().eq('id', id).select('id');
    if (error && error.code === '23503') { setMsg({ type: 'err', text: '결제 링크·결제 기록이 있는 견적서는 삭제할 수 없습니다.' }); return; }
    if (error || !data || data.length !== 1) { setMsg({ type: 'err', text: '삭제하지 못했습니다.' }); return; }
    if (id === quoteId) setQuoteId(null);
    loadList();
  }

  return (
    <div>
      <div className="noprint">
        <h1>견적서 만들기</h1>
        <p className="sub">상품을 고르면 현재 가격으로 줄이 자동으로 채워집니다. 저장해 두고 다시 불러올 수 있고, 완성되면 [인쇄 / PDF 저장]을 누르세요.</p>

        <div className="cta" style={{ marginTop: 0, marginBottom: 14 }}>
          <button className="btn" type="button" onClick={reset}>새 견적서</button>
          <button className="btn" type="button" onClick={() => { setShowList(!showList); loadList(); }}>{showList ? '목록 닫기' : `저장된 견적서 (${saved ? saved.length : '…'})`}</button>
        </div>

        {showList && (
          <div className="adm-list">
            {saved && saved.length === 0 && <div className="box">저장된 견적서가 없습니다.</div>}
            {(saved || []).map((q) => (
              <div key={q.id} className={'adm-item' + (q.id === quoteId ? ' on' : '')} style={{ cursor: 'default' }}>
                <span><b>{String(q.id).padStart(4, '0')}</b> {q.customer || '(받는 분 없음)'} <small>{dateKo(q.created_at)} · {won(Number(q.total))}</small></span>
                <span className="adm-tools" style={{ marginTop: 0 }}>
                  <button type="button" className="adm-mini" onClick={() => open(q.id)}>불러오기</button>
                  <button type="button" className="adm-mini del" onClick={() => removeSaved(q.id)}>삭제</button>
                </span>
              </div>
            ))}
          </div>
        )}

        {msg && <div className={msg.type === 'ok' ? 'adm-ok' : 'box err'} role="status">{msg.text}</div>}

        {request && (
          <div>
            <h2>연결된 견적 요청 #{request.id}</h2>
            <RequestSummary r={request} />
          </div>
        )}

        <h2>상품으로 채우기</h2>
        <Picker products={products} onAdd={(add) => setRows([...rows, ...add])} />

        <h2>받는 분·회사 정보</h2>
        <div className="row2">
          <div className="f"><label>받는 분(업체명)</label><input value={m.to} onChange={set('to')} /></div>
          <div className="f"><label>담당자</label><input value={m.person} onChange={set('person')} /></div>
          <div className="f"><label>우리 상호</label><input value={m.me} onChange={set('me')} /></div>
          <div className="f"><label>사업자등록번호</label><input value={m.reg} onChange={set('reg')} /></div>
          <div className="f"><label>연락처</label><input value={m.tel} onChange={set('tel')} /></div>
          <div className="f"><label>배송비(공급가, 원)</label><NumInput decimal value={m.ship} onChange={set('ship')} /></div>
          <div className="f"><label>계약금 비율(%, 0이면 견적서에 표시 안 함)</label><input type="number" min="0" max="100" value={m.deposit} onChange={set('deposit')} /></div>
        </div>

        <h2>품목</h2>
        {rows.length === 0 && <div className="box">아직 품목이 없습니다. 위에서 상품을 골라 추가하거나, 아래 [빈 줄 추가]로 직접 입력하세요.</div>}
        {rows.map((r, i) => (
          <div key={i} className="box">
            <div className="row2">
              <div className="f"><label>품명</label><input value={r.name} onChange={(e) => up(i, 'name', e.target.value)} /></div>
              <div className="f"><label>규격·사양</label><input value={r.spec} onChange={(e) => up(i, 'spec', e.target.value)} /></div>
              <div className="f"><label>수량</label><NumInput value={r.qty} onChange={(e) => up(i, 'qty', e.target.value)} /></div>
              <div className="f"><label>단가(원)</label><NumInput decimal negative value={r.price} onChange={(e) => up(i, 'price', e.target.value)} /></div>
            </div>
            <p className="note" style={{ margin: '0 0 8px' }}>공급가액 {won(rowAmount(r))}{r.auto ? ' · 사이트 가격으로 자동 계산됨 (수량·단가를 고치면 직접 계산으로 바뀝니다)' : ''}</p>
            <button className="btn" type="button" onClick={() => setRows(rows.filter((_, j) => j !== i))}>이 줄 삭제</button>
          </div>
        ))}
        <div className="cta"><button className="btn" type="button" onClick={() => setRows([...rows, blankRow()])}>빈 줄 추가</button></div>

        <div className="f" style={{ marginTop: 14 }}><label>유효기간</label><input value={m.valid} onChange={set('valid')} /></div>
        <div className="f"><label>비고(납기·결제 안내)</label><textarea value={m.note} onChange={set('note')} /></div>

        <DepositPanel sb={sb} quoteId={quoteId} total={total} rate={Number(m.deposit)} dirty={Boolean(quoteId) && savedSig !== `${total}|${Number(m.deposit)}`} />

        <div className="adm-stick">
          <button className="btn acc" type="button" disabled={busy} onClick={save}>{busy ? '저장 중…' : quoteId ? '견적서 저장(덮어쓰기)' : '견적서 저장'}</button>
          <button className="btn" type="button" onClick={() => window.print()}>인쇄 / PDF 저장</button>
        </div>
      </div>

      <div className="sheet">
        <h2>견 적 서</h2>
        <div className="meta">
          <div><b>{m.to || '○○○'} 귀하</b>{m.person && <> ({m.person})</>}<br />{noText && <>{noText}<br /></>}견적일: {qdate}<br />유효기간: {m.valid}</div>
          <div>{m.me}<br />사업자등록번호 {m.reg}<br />연락처 {m.tel}</div>
        </div>
        <p style={{ fontSize: 18, fontWeight: 800 }}>합계금액(부가세 포함): {won(total)}</p>
        <div className="scroll"><table>
          <thead><tr><th>품명</th><th>규격·사양</th><th className="r">수량</th><th className="r">단가</th><th className="r">공급가액</th></tr></thead>
          <tbody>
            {rows.map((r, i) => <tr key={i}><td>{r.name}</td><td>{r.spec}</td><td className="r">{Number(r.qty).toLocaleString('ko-KR')}</td><td className="r">{won(Number(r.price))}</td><td className="r">{won(rowAmount(r))}</td></tr>)}
            {Number(m.ship) > 0 && <tr><td>배송비</td><td></td><td className="r">1</td><td className="r">{won(Number(m.ship))}</td><td className="r">{won(Number(m.ship))}</td></tr>}
            <tr><td colSpan="4" className="r">공급가액 합계</td><td className="r">{won(supply)}</td></tr>
            <tr><td colSpan="4" className="r">부가세(10%)</td><td className="r">{won(vat)}</td></tr>
            <tr><td colSpan="4" className="r"><b>총 합계</b></td><td className="r"><b>{won(total)}</b></td></tr>
            {Number(m.deposit) > 0 && Number(m.deposit) <= 100 && (() => { const d = depositOf(total, Number(m.deposit)); return (
              <>
                <tr><td colSpan="4" className="r">계약금({Number(m.deposit)}%, 부가세 포함)</td><td className="r">{won(d.deposit)}</td></tr>
                <tr><td colSpan="4" className="r">잔금</td><td className="r">{won(d.balance)}</td></tr>
              </>
            ); })()}
          </tbody>
        </table></div>
        <p style={{ whiteSpace: 'pre-line', marginTop: 14 }}>{m.note}</p>
      </div>
    </div>
  );
}
