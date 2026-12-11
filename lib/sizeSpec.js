// 품목별 "크기 기본값(소·중·대 등)"과 치수 입력 칸, 설명 그림을 한곳에서 정합니다.
// 크기 옵션(소·중·대, A5 등)을 고르면 그 기본값이 채워지고, 사용자가 mm 로 바꾸면 "맞춤 크기"가 됩니다.
// 아래 mm 값과 입력 범위는 임시 값입니다(사장님 확인 후 이 파일만 고치면 됩니다).
// 새 품목(관리자에서 추가한 상품)은 여기에 없으면 크기 칸 없이 기존처럼 동작합니다.
import { DIM_LIMITS, DIM_COLORS, boxDiagramSvg } from '@/lib/boxDiagram';
import { sheetSvg, stickerSvg, spreadSvg, boxFinishedSvg } from '@/lib/sizeDiagrams';

const CW = '#6ea8ff', CH = '#3fc9bf', CS = '#b69cff';
const FW = (min, max) => ({ k: 'W', label: '가로', min, max, hint: '완성 가로', color: CW });
const FH = (min, max) => ({ k: 'H', label: '세로', min, max, hint: '완성 세로', color: CH });
const ISO = { a5: [148, 210], b5: [182, 257], a4: [210, 297] };
const str = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, String(v)]));
const NOTE_SHEET = '실선이 완성(재단) 크기, 바깥 점선은 재단 여유 3mm, 안쪽 점선은 글자·로고를 두는 안전 영역(안쪽 3mm)입니다. 여유선은 보기 쉽게 실제보다 넓게 그렸습니다.';

const PKG = { s: { L: 80, W: 50, H: 100, T: 15, F: 25 }, m: { L: 120, W: 80, H: 150, T: 20, F: 25 }, l: { L: 200, W: 120, H: 250, T: 25, F: 30 } };
const pkgFields = () => ['L', 'W', 'H', 'T', 'F'].map((k) => ({ k, ...DIM_LIMITS[k], color: DIM_COLORS[k] }));

export const SIZE_SPECS = {
  namecard: {
    title: '명함 크기',
    fields: () => [FW(30, 200), FH(30, 200)],
    preset: () => str({ W: 90, H: 50 }),
    defaultLabel: () => '표준 90×50mm',
    summary: (d) => `가로 ${d.W} × 세로 ${d.H}mm`,
    figures: (d) => [{ title: '완성 크기', svg: sheetSvg(d.W, d.H), note: NOTE_SHEET }],
  },
  flyer: {
    title: '전단 크기',
    fields: () => [FW(50, 600), FH(50, 900)],
    preset: (sel) => { const [w, h] = ISO[sel.size] || ISO.a5; return str({ W: w, H: h }); },
    defaultLabel: (sel) => ({ a5: 'A5', b5: 'B5', a4: 'A4' }[sel.size] || 'A5'),
    summary: (d) => `가로 ${d.W} × 세로 ${d.H}mm`,
    figures: (d) => [{ title: '완성 크기', svg: sheetSvg(d.W, d.H), note: NOTE_SHEET }],
  },
  sticker: {
    title: '스티커 크기',
    fields: (sel) => (sel.shape === 'ci' ? [{ ...FW(10, 500), label: '지름', hint: '원의 지름' }] : [FW(10, 500), FH(10, 500)]),
    preset: (sel) => { const n = parseInt(sel.size, 10) || 50; return str({ W: n, H: n }); },
    defaultLabel: (sel) => `${parseInt(sel.size, 10) || 50}×${parseInt(sel.size, 10) || 50}mm`,
    summary: (d, sel) => (sel.shape === 'ci' ? `지름 ${d.W}mm` : `가로 ${d.W} × 세로 ${d.H}mm`),
    figures: (d, sel) => [{
      title: sel.shape === 'ci' ? '원형 스티커' : sel.shape === 'free' ? '자유 모양 스티커' : '사각 스티커', svg: stickerSvg(d.W, d.H, sel.shape),
      note: (sel.shape === 'free' ? '자유 모양은 칼선 파일(또는 시안)에 따라 모양이 달라집니다. 가로·세로는 모양이 들어가는 가장 큰 폭을 기준으로 적어 주세요. ' : '') + '실선이 칼선(자르는 선), 바깥 점선은 재단 여유 3mm입니다. 여유선은 보기 쉽게 실제보다 넓게 그렸습니다.',
    }],
  },
  booklet: {
    title: '책자 크기',
    fields: (sel) => [FW(80, 400), FH(100, 500), ...(sel.bind === 'saddle' ? [] : [{ k: 'S', label: '책등', min: 0, max: 40, step: 0.1, hint: '책 두께(대략값)', color: CS }])],
    preset: (sel) => {
      const [w, h] = ISO[sel.size] || ISO.a5;
      const pages = parseInt(sel.pages, 10) || 32;
      const S = sel.bind === 'saddle' ? 0 : Math.round(pages * 0.05 * 10) / 10; // 대략: 쪽수/2장 × 0.1mm (임의 참고값, 제작 때 확정)
      return str({ W: w, H: h, S });
    },
    defaultLabel: (sel) => ({ a5: 'A5', b5: 'B5', a4: 'A4' }[sel.size] || 'A5'),
    summary: (d, sel) => `가로 ${d.W} × 세로 ${d.H}mm` + (sel.bind === 'saddle' ? '' : `, 책등 약 ${d.S}mm`),
    figures: (d, sel) => [{
      title: '표지 펼침', svg: spreadSvg(d.W, d.H, sel.bind === 'saddle' ? 0 : d.S),
      note: (sel.bind === 'saddle' ? '중철은 책등 없이 가운데를 접어 철심으로 고정합니다. ' : '책등 두께는 쪽수와 종이에 따라 달라지는 대략값이며, 제작 전에 확정해 알려 드립니다. ') + '가로·세로는 낱장 한 면(완성 크기) 기준이고, 바깥 점선은 재단 여유 3mm입니다.',
    }],
  },
  package: {
    title: '상자 크기',
    fields: pkgFields,
    preset: (sel) => str(PKG[sel.size] || PKG.s),
    defaultLabel: (sel) => ({ s: '소', m: '중', l: '대' }[sel.size] || '소'),
    summary: (d) => `장 ${d.L} × 폭 ${d.W} × 고 ${d.H}mm (마개 ${d.T}, 날개 ${d.F})`,
    figures: (d) => [
      { title: '완성 상자', svg: boxFinishedSvg(d.L, d.W, d.H, d.T, DIM_COLORS), note: '입력한 치수로 완성되는 상자의 모습입니다(뚜껑을 꽂아 닫는 일반 상자 기준). 점선은 뚜껑을 꽂아 닫는 마개 부분입니다.' },
      { title: '전개도(펼친 모양)', svg: boxDiagramSvg(d), note: '실선은 칼선, 점선은 접는 선입니다. 치수 관계를 보여 주는 그림이며, 상자 모양에 따라 달라질 수 있고 실제 칼선은 시안 때 보내 드립니다.' },
    ],
  },
};

export const getSizeSpec = (slug) => SIZE_SPECS[slug] || null;

function clampField(v, fd, dflt) {
  let n = Number(v);
  if (!Number.isFinite(n)) n = Number(dflt);
  if (!Number.isFinite(n)) n = fd.min;
  n = Math.min(fd.max, Math.max(fd.min, n));
  const step = fd.step || 1;
  return step < 1 ? Math.round(n * 10) / 10 : Math.round(n);
}
export function cleanSize(spec, raw, sel, preset) {
  const out = {};
  for (const fd of spec.fields(sel)) out[fd.k] = clampField(raw?.[fd.k], fd, preset?.[fd.k]);
  if (out.H === undefined && out.W !== undefined) out.H = out.W; // 원형 스티커: 지름
  return out;
}
// 크기 묶음 찾기: 선택지에 mm 기본값(dims)이 들어 있는 묶음(관리자에서 지정) → 없으면 key 가 'size' 인 묶음
export function sizeGroupOf(product) {
  const gs = product?.groups || [];
  return gs.find((g) => g.choices.some((c) => c.dims)) || gs.find((g) => g.key === 'size') || null;
}
// 관리자 화면에서 입력받을 mm 칸 목록(책등은 쪽수로 계산하므로 제외)과, 코드에 들어 있는 기본값
export const adminFields = (spec) => spec.fields({}).filter((fd) => fd.k !== 'S');
export const codeDefaults = (spec, v) => { const p = spec.preset({ size: v }); return Object.fromEntries(adminFields(spec).map((fd) => [fd.k, p[fd.k]])); };

// 선택한 크기 옵션의 기본값(관리자가 입력한 값 → 없으면 코드 기본값) + 사용자가 바꾼 값(over)
// → 입력창 글자(raw), 범위를 맞춘 숫자(dims), 맞춤 여부, 요청서용 글. rs.sel 은 품목마다 다른 묶음 key 를 size 로 맞춘 값입니다.
export function resolveSize(spec, sel, over, product) {
  const sg = sizeGroupOf(product);
  const nsel = sg ? { ...sel, size: sel[sg.key] } : sel;
  const ch = sg ? sg.choices.find((c) => c.v === sel[sg.key]) : null;
  let preset = spec.preset(nsel);
  if (ch?.dims) preset = { ...preset, ...str(ch.dims) };
  const raw = { ...preset, ...over };
  const dims = cleanSize(spec, raw, nsel, preset);
  const base = cleanSize(spec, preset, nsel, preset);
  const fields = spec.fields(nsel);
  const custom = fields.some((fd) => dims[fd.k] !== base[fd.k]);
  return { sel: nsel, preset, raw, dims, base, fields, custom, text: spec.summary(dims, nsel) + (custom ? ' (맞춤 크기)' : ''), defaultLabel: ch?.label || spec.defaultLabel(nsel) };
}
