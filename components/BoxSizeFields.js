'use client';
import { DIM_LIMITS, DIM_COLORS, cleanDims, boxExtent, boxDiagramSvg } from '@/lib/boxDiagram';

const KEYS = ['L', 'W', 'H', 'T', 'F'];

// 상자 크기 입력(장·폭·고·마개·날개, mm). 입력하는 대로 전개도 그림이 바뀝니다.
// value 는 입력창에 보이는 글자(raw), onChange 로 그대로 돌려줍니다. 범위를 맞춘 숫자는 cleanDims(value) 로 얻습니다.
export default function BoxSizeFields({ value, onChange }) {
  const dims = cleanDims(value);
  const ext = boxExtent(value);
  const set = (k, v) => onChange({ ...value, [k]: v });
  return (
    <fieldset className="bsz">
      <legend>상자 크기 (mm)</legend>
      {KEYS.map((k, i) => (
        <div className="bsz-row" key={k}>
          <label htmlFor={'bsz-' + k} className="bsz-tag" style={{ background: DIM_COLORS[k] }}>{i + 1} {DIM_LIMITS[k].label}</label>
          <div className="bsz-ctl">
            <input id={'bsz-' + k} type="number" inputMode="numeric" min={DIM_LIMITS[k].min} max={DIM_LIMITS[k].max} step="1"
              value={value[k]} onChange={(e) => set(k, e.target.value)} onBlur={() => set(k, String(dims[k]))} />
            <input type="range" aria-label={DIM_LIMITS[k].label + ' 조절'} min={DIM_LIMITS[k].min} max={DIM_LIMITS[k].max} step="1"
              value={dims[k]} onChange={(e) => set(k, e.target.value)} style={{ accentColor: DIM_COLORS[k] }} />
            <div className="bsz-hint"><span>{DIM_LIMITS[k].hint}</span><span>{DIM_LIMITS[k].min}~{DIM_LIMITS[k].max}mm</span></div>
          </div>
        </div>
      ))}
      <p className="note">완성된 상자의 안쪽 치수(mm)로 적어 주세요. 소수점이 있으면 올림해서 적고, 아래 요청 메모에 남겨 주세요.</p>
      <div className="bsz-fig">
        <div dangerouslySetInnerHTML={{ __html: boxDiagramSvg(value) }} />
        <div className="bsz-legend">
          {KEYS.map((k) => <span key={k}><i style={{ background: DIM_COLORS[k] }} />{DIM_LIMITS[k].label} {dims[k]}</span>)}
        </div>
        <p className="note" style={{ margin: '6px 0 0' }}>실선은 칼선, 점선은 접는 선입니다. 펼친 크기는 약 <b>{ext.w} × {ext.h}mm</b>입니다. 치수 관계를 보여 주는 그림이며 뚜껑을 꽂아 닫는 일반 상자 기준입니다. 상자 모양에 따라 달라질 수 있고, 실제 칼선은 시안 때 보내 드립니다.</p>
      </div>
    </fieldset>
  );
}
