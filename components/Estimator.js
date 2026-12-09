'use client';
import { useState } from 'react';
import Link from 'next/link';
import { calcPrice, won } from '@/lib/products';
import QuoteRequest from '@/components/QuoteRequest';
import BoxSizeFields from '@/components/BoxSizeFields';
import { DIM_DEFAULT, cleanDims } from '@/lib/boxDiagram';
import ContactPanel from '@/components/ContactPanel';
import ContactBar from '@/components/ContactBar';
import { specText } from '@/lib/contact';

export default function Estimator({ product }) {
  const [sel, setSel] = useState(Object.fromEntries(product.groups.map((g) => [g.key, g.choices[0].v])));
  const [qty, setQty] = useState(product.qtys[Math.min(2, product.qtys.length - 1)].v);
  const [mode, setMode] = useState('own');
  const [file, setFile] = useState(null);
  const [err, setErr] = useState('');
  // 패키지만 상자 크기(mm)를 직접 입력합니다. 입력창에는 글자 그대로 두고, 범위를 맞춘 숫자는 cleanDims 로 얻습니다.
  const isBox = product.slug === 'package';
  const [dimRaw, setDimRaw] = useState(Object.fromEntries(Object.entries(DIM_DEFAULT).map(([k, v]) => [k, String(v)])));
  const dm = cleanDims(dimRaw);
  const sizeText = isBox ? `장 ${dm.L} × 폭 ${dm.W} × 고 ${dm.H}mm (마개 ${dm.T}, 날개 ${dm.F})` : '';
  const r = calcPrice(product, sel, qty);
  const smsBody = specText(product, sel, qty, r, { design: mode === 'own' ? '보유 파일로 주문' : '디자인 의뢰 희망', size: sizeText });

  function pick(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!/\.(pdf|ai|eps|psd|png|jpe?g)$/i.test(f.name)) { setErr('PDF, AI, EPS, PSD, PNG, JPG 파일만 올릴 수 있습니다.'); setFile(null); return; }
    if (f.size > 50 * 1024 * 1024) { setErr('50MB 이하 파일만 올릴 수 있습니다.'); setFile(null); return; }
    setErr(''); setFile(f);
  }

  return (
    <div>
      {product.groups.map((g) => (
        <fieldset key={g.key}>
          <legend>{g.label}</legend>
          <div className="chips">
            {g.choices.map((c) => (
              <button key={c.v} type="button" className={sel[g.key] === c.v ? 'chip on' : 'chip'} onClick={() => setSel({ ...sel, [g.key]: c.v })}>{c.label}</button>
            ))}
          </div>
        </fieldset>
      ))}
      {isBox && <BoxSizeFields value={dimRaw} onChange={setDimRaw} />}
      <fieldset>
        <legend>수량 ({product.unit})</legend>
        <div className="chips">
          {product.qtys.map((q) => (
            <button key={q.v} type="button" className={qty === q.v ? 'chip on' : 'chip'} onClick={() => setQty(q.v)}>{q.v.toLocaleString('ko-KR')}</button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend>디자인</legend>
        <div className="choice">
          <button type="button" className={mode === 'own' ? 'on' : ''} onClick={() => setMode('own')}><b>가지고 있는 로고·시안으로 주문</b><span>파일을 올려 주시면 그대로 인쇄합니다</span></button>
          <button type="button" className={mode === 'design' ? 'on' : ''} onClick={() => setMode('design')}><b>디자인도 맡기고 싶어요</b><span>전문 디자이너가 만들어 드립니다</span></button>
        </div>
        {mode === 'own' ? (
          <div className="box">
            <label htmlFor="up">파일 선택 (PDF, AI, EPS, PSD, PNG, JPG · 50MB 이하)</label>
            <input id="up" type="file" accept=".pdf,.ai,.eps,.psd,.png,.jpg,.jpeg" onChange={pick} />
            {file && <p style={{ margin: '8px 0 0' }}>선택됨: {file.name} ({(file.size / 1024 / 1024).toFixed(1)}MB)</p>}
            <p className="note" style={{ margin: '8px 0 0' }}>가능하면 PDF나 AI 파일을 권장합니다. 사진 파일은 크기가 작으면 인쇄가 흐리게 나올 수 있습니다.</p>
          </div>
        ) : (
          <div className="box">디자인 의뢰 비용은 <b>{product.name} 기준 안내</b>를 확인해 주세요. 주문 후 담당자가 연락드려 내용을 상담합니다.
            <div style={{ marginTop: 10 }}><Link className="btn" href="/design">디자인 비용 안내 보기</Link></div>
          </div>
        )}
        {err && <div className="box err">{err}</div>}
      </fieldset>

      <div className="sum" aria-live="polite">
        <div><span>{product.unit}당</span><span>{won(r.unit)}</span></div>
        <div><span>공급가액</span><span>{won(r.supply)}</span></div>
        <div><span>부가세(10%)</span><span>{won(r.vat)}</span></div>
        <div className="tot"><span>{mode === 'design' ? '합계 (인쇄 비용)' : '합계'}</span><span>{won(r.total)}</span></div>
      </div>
      {mode === 'design' && (
        <div className="box">위 합계에는 <b>디자인 비용이 포함되어 있지 않습니다.</b> 디자인 비용은 별도이며, 작업을 시작하기 전에 정확한 금액을 먼저 안내해 드립니다. <Link href="/design" style={{ textDecoration: 'underline' }}>디자인 비용 안내 보기</Link></div>
      )}
      <button className="btn acc buy" type="button" disabled>주문하기 (결제는 다음 단계에서 연결)</button>
      <p className="note">표시 금액은 선택하신 사양 기준의 안내 금액이며 배송비는 별도입니다. 이 화면에서는 파일이 저장되지 않으며, 견적 요청을 보내시면 담당자가 연락드려 파일 전달 방법을 안내해 드립니다.</p>
      <ContactPanel body={smsBody} lead="견적 요청 양식 대신 전화나 문자로 바로 물어보셔도 됩니다." />
      <div id="qreq" />
      <QuoteRequest product={product} sel={sel} qty={qty} result={r} extra={{ design: mode === 'own' ? '보유 파일로 주문' : '디자인 의뢰 희망', fileName: file ? file.name : '', ...(isBox ? { size: sizeText, dims: dm } : {}) }} />
      <ContactBar total={r.total} body={smsBody} />
    </div>
  );
}
