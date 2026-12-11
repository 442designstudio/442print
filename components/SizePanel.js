'use client';
import { useState } from 'react';

// 품목별 크기 칸(접고 펴기): 닫혀 있으면 현재 크기만 한 줄로 보이고, 펼치면 mm 입력과 설명 그림이 나옵니다.
// 크기 옵션(소·중·대, A5 등)을 바꾸면 기본값으로 돌아가고, 직접 고치면 "맞춤 크기"가 됩니다.
export default function SizePanel({ spec, sel, rs, over, setOver }) {
  const [open, setOpen] = useState(false);
  const { fields, raw, dims, custom, text, defaultLabel, preset } = rs;
  const set = (k, v) => setOver({ ...over, [k]: v });
  const figs = spec.figures(dims, rs.sel);
  return (
    <fieldset className="szp">
      <legend>{spec.title}</legend>
      <button type="button" className="szp-head" aria-expanded={open} aria-controls="szp-body" onClick={() => setOpen(!open)}>
        <span className="szp-sum"><b>{text}</b><small>{custom ? '직접 입력한 크기' : `기본값 · ${defaultLabel}`}</small></span>
        <span className="szp-tog">{open ? '접기 ▴' : '크기·그림 보기 ▾'}</span>
      </button>
      {open && (
        <div id="szp-body" className="szp-body">
          <p className="note" style={{ margin: '0 0 10px' }}>위에서 고른 크기의 기본값이 채워져 있습니다. 필요하면 mm 로 직접 바꿔 주세요. 소수점이 있으면 올림해서 적고, 아래 요청 메모에 남겨 주세요.</p>
          {fields.map((fd, i) => (
            <div className="bsz-row" key={fd.k}>
              <label htmlFor={'szp-' + fd.k} className="bsz-tag" style={{ background: fd.color }}>{i + 1} {fd.label}</label>
              <div className="bsz-ctl">
                <input id={'szp-' + fd.k} type="number" inputMode="decimal" min={fd.min} max={fd.max} step={fd.step || 1}
                  value={raw[fd.k] ?? ''} onChange={(e) => set(fd.k, e.target.value)} onBlur={() => set(fd.k, String(dims[fd.k]))} />
                <input type="range" aria-label={fd.label + ' 조절'} min={fd.min} max={fd.max} step={fd.step || 1}
                  value={dims[fd.k]} onChange={(e) => set(fd.k, e.target.value)} style={{ accentColor: fd.color }} />
                <div className="bsz-hint"><span>{fd.hint}{preset[fd.k] !== undefined ? ` · 기본 ${preset[fd.k]}` : ''}</span><span>{fd.min}~{fd.max}mm</span></div>
              </div>
            </div>
          ))}
          {custom && (
            <div className="box">
              <b>맞춤 크기</b>로 바꾸셨어요. 위 금액은 <b>{defaultLabel}</b> 기준 안내 금액이며, 크기가 달라지면 담당자가 견적서에서 금액을 조정해 알려 드립니다.
              <div style={{ marginTop: 8 }}><button type="button" className="adm-mini" onClick={() => setOver({})}>기본값으로 되돌리기</button></div>
            </div>
          )}
          {figs.map((g) => (
            <div className="bsz-fig" key={g.title}>
              <div className="bsz-ft">{g.title}</div>
              <div dangerouslySetInnerHTML={{ __html: g.svg }} />
              <p className="note" style={{ margin: '6px 0 0' }}>{g.note}</p>
            </div>
          ))}
        </div>
      )}
    </fieldset>
  );
}
