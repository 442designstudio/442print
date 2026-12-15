'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { calcPrice, won, products as DEFAULT_PRODUCTS } from '@/lib/products';
import { getSizeSpec, adminFields, codeDefaults } from '@/lib/sizeSpec';
import { normalizeProduct } from '@/lib/catalog';
import NumInput from '@/components/NumInput';

const uid = (p) => p + Math.random().toString(36).slice(2, 7);
const num = (s) => Number(String(s ?? '').replace(/,/g, '').trim());
const move = (arr, i, d) => {
  const j = i + d;
  if (j < 0 || j >= arr.length) return arr;
  const c = arr.slice();
  [c[i], c[j]] = [c[j], c[i]];
  return c;
};

function toDraft(r) {
  return {
    isNew: false, slug: r.slug, name: r.name, unit: r.unit, tagline: r.tagline || '',
    base: String(Number(r.base)), setup: String(r.setup), sort_order: String(r.sort_order), is_active: r.is_active,
    qtys: (r.qtys || []).map((q) => ({ v: String(q.v), rate: String(q.rate) })),
    groups: (r.groups || []).map((g) => ({
      key: g.key, label: g.label, size: (g.choices || []).some((c) => c.dims),
      choices: (g.choices || []).map((c) => ({ v: c.v, label: c.label, add: String(c.add), dims: c.dims ? Object.fromEntries(Object.entries(c.dims).map(([k, x]) => [k, String(x)])) : undefined })),
    })),
  };
}
const blankDraft = (nextOrder) => ({
  isNew: true, slug: '', name: '', unit: '개', tagline: '', base: '0', setup: '0', sort_order: String(nextOrder), is_active: true,
  qtys: [{ v: '100', rate: '1' }], groups: [],
});

// 입력값 점검 → { error } 또는 { row } (DB 에 저장할 모양)
function validate(d, existingSlugs, relaxSlug = false) {
  if (d.isNew && !relaxSlug) {
    if (!/^[a-z0-9][a-z0-9-]{0,39}$/.test(d.slug)) return { error: '상품 주소(영문 소문자·숫자·하이픈, 40자 이내)를 입력해 주세요. 예: banner' };
    if (existingSlugs.includes(d.slug)) return { error: '이미 같은 상품 주소가 있습니다. 다른 주소를 써 주세요.' };
  }
  if (!d.name.trim()) return { error: '상품 이름을 입력해 주세요.' };
  if (!d.unit.trim()) return { error: '단위(장·권·개 등)를 입력해 주세요.' };
  const base = num(d.base), setup = num(d.setup), order = num(d.sort_order);
  if (!Number.isFinite(base) || base < 0) return { error: '기본 단가는 0 이상의 숫자여야 합니다.' };
  if (!Number.isInteger(setup) || setup < 0) return { error: '초기비용은 0 이상의 정수(원)여야 합니다.' };
  if (!Number.isInteger(order)) return { error: '표시 순서는 정수여야 합니다.' };

  const seenQ = new Set();
  const qtys = [];
  for (const q of d.qtys) {
    const v = num(q.v), rate = num(q.rate);
    if (!Number.isInteger(v) || v <= 0) return { error: '수량은 1 이상의 정수여야 합니다.' };
    if (!Number.isFinite(rate) || rate <= 0) return { error: '수량별 단가율은 0보다 큰 숫자여야 합니다. (1 이 기준)' };
    if (seenQ.has(v)) return { error: `수량 ${v} 이(가) 두 번 들어 있습니다.` };
    seenQ.add(v);
    qtys.push({ v, rate });
  }
  if (qtys.length === 0) return { error: '수량을 하나 이상 넣어 주세요.' };
  qtys.sort((a, b) => a.v - b.v);

  const spec = getSizeSpec(d.slug);
  if (spec && d.groups.filter((g) => g.size).length > 1) return { error: '크기 묶음은 상품마다 하나만 지정할 수 있습니다.' };
  const keys = new Set();
  const groups = [];
  for (const g of d.groups) {
    if (!g.label.trim()) return { error: '옵션 묶음의 이름(예: 용지)을 입력해 주세요. 쓰지 않는 묶음은 삭제해 주세요.' };
    if (g.choices.length === 0) return { error: `"${g.label}" 묶음에 선택지를 하나 이상 넣어 주세요.` };
    let key = g.key || uid('g');
    while (keys.has(key)) key = uid('g');
    keys.add(key);
    const vs = new Set();
    const choices = [];
    for (const c of g.choices) {
      if (!c.label.trim()) return { error: `"${g.label}" 묶음에 이름이 빈 선택지가 있습니다.` };
      const add = num(c.add);
      if (!Number.isFinite(add)) return { error: `"${c.label}" 의 추가금은 숫자여야 합니다. (빼는 금액은 -100 처럼)` };
      let v = c.v || uid('c');
      while (vs.has(v)) v = uid('c');
      vs.add(v);
      const out = { v, label: c.label.trim(), add };
      if (g.size && spec) {
        const dims = {};
        for (const fd of adminFields(spec)) {
          const n = num(c.dims?.[fd.k]);
          if (!Number.isFinite(n) || n < fd.min || n > fd.max) return { error: `"${c.label}" 의 ${fd.label}은(는) ${fd.min}~${fd.max} mm 사이 숫자여야 합니다.` };
          dims[fd.k] = Math.round(n * 10) / 10;
        }
        out.dims = dims;
      }
      choices.push(out);
    }
    groups.push({ key, label: g.label.trim(), choices });
  }
  return {
    row: {
      slug: d.slug, name: d.name.trim(), unit: d.unit.trim(), tagline: d.tagline.trim(),
      base: Math.round(base * 100) / 100, setup, qtys, groups, sort_order: order, is_active: d.is_active,
    },
  };
}

function Preview({ row }) {
  const p = useMemo(() => (row ? normalizeProduct(row) : null), [row]);
  const [sel, setSel] = useState({});
  const [qty, setQty] = useState(null);
  if (!p) return <div className="box">입력값을 모두 채우면 손님이 보게 될 가격이 여기에 미리 계산됩니다.</div>;
  const s = Object.fromEntries(p.groups.map((g) => [g.key, g.choices.find((c) => c.v === sel[g.key]) ? sel[g.key] : g.choices[0].v]));
  const q = p.qtys.find((x) => x.v === qty) ? qty : p.qtys[Math.min(2, p.qtys.length - 1)].v;
  const r = calcPrice(p, s, q);
  return (
    <div className="box">
      <b>가격 미리보기</b> <span className="note">(손님 화면과 같은 계산식, 저장 전에도 확인 가능)</span>
      {p.groups.map((g) => (
        <div key={g.key} className="f" style={{ marginTop: 10, marginBottom: 0 }}>
          <label>{g.label}</label>
          <div className="chips">{g.choices.map((c) => <button key={c.v} type="button" className={s[g.key] === c.v ? 'chip on' : 'chip'} onClick={() => setSel({ ...s, [g.key]: c.v })}>{c.label}</button>)}</div>
        </div>
      ))}
      <div className="f" style={{ marginTop: 10, marginBottom: 0 }}>
        <label>수량 ({p.unit})</label>
        <div className="chips">{p.qtys.map((x) => <button key={x.v} type="button" className={q === x.v ? 'chip on' : 'chip'} onClick={() => setQty(x.v)}>{x.v.toLocaleString('ko-KR')}</button>)}</div>
      </div>
      <div className="sum" style={{ marginBottom: 0 }}>
        <div><span>{p.unit}당</span><span>{won(r.unit)}</span></div>
        <div><span>공급가액</span><span>{won(r.supply)}</span></div>
        <div><span>부가세(10%)</span><span>{won(r.vat)}</span></div>
        <div className="tot"><span>합계</span><span>{won(r.total)}</span></div>
      </div>
    </div>
  );
}

export default function ProductsAdmin({ sb }) {
  const [list, setList] = useState(null);
  const [draft, setDraft] = useState(null);
  const [orig, setOrig] = useState('');
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await sb.from('products').select('*').order('sort_order', { ascending: true }).order('slug', { ascending: true });
    if (error) { setMsg({ type: 'err', text: '상품 목록을 불러오지 못했습니다: ' + error.message }); setList([]); return []; }
    setList(data);
    return data;
  }, [sb]);

  useEffect(() => { load(); }, [load]);

  const dirty = draft && JSON.stringify(draft) !== orig;
  const slugs = (list || []).map((r) => r.slug);
  const choose = (d) => { setDraft(d); setOrig(JSON.stringify(d)); setMsg(null); };
  const guard = () => !dirty || window.confirm('저장하지 않은 변경이 있습니다. 버리고 이동할까요?');
  const pick = (r) => { if (guard()) choose(toDraft(r)); };
  const addNew = () => { if (guard()) choose(blankDraft(Math.max(0, ...(list || []).map((r) => r.sort_order)) + 10)); };
  const set = (k) => (e) => setDraft({ ...draft, [k]: e.target.value });

  const check = useMemo(() => (draft ? validate(draft, slugs, true) : null), [draft, list]); // 미리보기용(주소 검사 제외)

  async function save() {
    const v = validate(draft, slugs);
    if (v.error) { setMsg({ type: 'err', text: v.error }); return; }
    setBusy(true); setMsg(null);
    let res;
    if (draft.isNew) {
      res = await sb.from('products').insert(v.row).select('slug');
    } else {
      const { slug, ...rest } = v.row;
      res = await sb.from('products').update(rest).eq('slug', slug).select('slug');
    }
    setBusy(false);
    if (res.error) { setMsg({ type: 'err', text: '저장하지 못했습니다: ' + res.error.message }); return; }
    if (!res.data || res.data.length !== 1) { setMsg({ type: 'err', text: '저장되지 않았습니다. 관리자 권한이 있는지 확인해 주세요.' }); return; }
    const rows = await load();
    const saved = rows.find((r) => r.slug === v.row.slug);
    if (saved) choose(toDraft(saved));
    setMsg({ type: 'ok', text: '저장했습니다. 손님이 화면을 새로 열면 바로 반영됩니다(열려 있던 화면은 새로고침).' });
  }

  async function remove() {
    if (!draft || draft.isNew) return;
    if (!window.confirm(`"${draft.name}" 상품을 완전히 삭제할까요? 되돌릴 수 없습니다.\n(잠시 숨기기만 하려면 "손님에게 공개" 체크를 끄고 저장하세요. 이미 저장한 견적서는 영향이 없습니다.)`)) return;
    setBusy(true);
    const { data, error } = await sb.from('products').delete().eq('slug', draft.slug).select('slug');
    setBusy(false);
    if (error || !data || data.length !== 1) { setMsg({ type: 'err', text: '삭제하지 못했습니다.' + (error ? ' ' + error.message : '') }); return; }
    setDraft(null); setOrig('');
    await load();
    setMsg({ type: 'ok', text: '삭제했습니다.' });
  }

  // 코드에 들어 있는 기본 상품(명함·전단·스티커·책자·패키지) 중 DB 에 아직 없는 것을 DB 로 옮깁니다(같은 값, 크기 묶음에는 mm 기본값 포함).
  const missing = DEFAULT_PRODUCTS.filter((p) => !slugs.includes(p.slug));
  async function seedDefaults() {
    if (!window.confirm(`기본 상품 ${missing.length}개(${missing.map((p) => p.name).join(', ')})를 상품 목록에 추가할까요?\n지금 손님 화면에 보이는 값과 같은 내용이며, 추가 후에는 여기서 가격·옵션·크기를 고칠 수 있습니다.`)) return;
    setBusy(true); setMsg(null);
    const rows = missing.map((p, i) => {
      const spec = getSizeSpec(p.slug);
      const groups = p.groups.map((g) => (spec && g.key === 'size' ? { ...g, choices: g.choices.map((c) => ({ ...c, dims: Object.fromEntries(Object.entries(codeDefaults(spec, c.v)).map(([k, x]) => [k, Number(x)])) })) } : g));
      return { slug: p.slug, name: p.name, unit: p.unit, tagline: p.tagline || '', base: p.base, setup: p.setup, qtys: p.qtys, groups, sort_order: (slugs.length + i + 1) * 10, is_active: true };
    });
    const { error } = await sb.from('products').insert(rows);
    setBusy(false);
    if (error) { setMsg({ type: 'err', text: '기본 상품을 추가하지 못했습니다: ' + error.message }); return; }
    await load();
    setMsg({ type: 'ok', text: `기본 상품 ${rows.length}개를 추가했습니다. 목록에서 눌러 수정하세요.` });
  }

  // 수량·옵션 편집 도우미
  const upQ = (i, k, val) => setDraft({ ...draft, qtys: draft.qtys.map((q, j) => (j === i ? { ...q, [k]: val } : q)) });
  const upG = (gi, k, val) => setDraft({ ...draft, groups: draft.groups.map((g, j) => (j === gi ? { ...g, [k]: val } : g)) });
  const upC = (gi, ci, k, val) => setDraft({ ...draft, groups: draft.groups.map((g, j) => (j === gi ? { ...g, choices: g.choices.map((c, m) => (m === ci ? { ...c, [k]: val } : c)) } : g)) });

  const upD = (gi, ci, k, val) => setDraft({ ...draft, groups: draft.groups.map((g, j) => (j === gi ? { ...g, choices: g.choices.map((c, m) => (m === ci ? { ...c, dims: { ...(c.dims || {}), [k]: val } } : c)) } : g)) });
  // 크기 묶음 켜고 끄기: 켜면 코드 기본값(같은 선택지 코드가 있을 때)을 채우고, 다른 묶음은 크기에서 빼고, 끄면 mm 값을 지웁니다.
  const toggleSize = (gi, on) => {
    const spec = getSizeSpec(draft.slug);
    if (!spec) return;
    setDraft({
      ...draft,
      groups: draft.groups.map((g, j) => {
        if (j !== gi) return on ? { ...g, size: false, choices: g.choices.map((c) => ({ ...c, dims: undefined })) } : g;
        if (!on) return { ...g, size: false, choices: g.choices.map((c) => ({ ...c, dims: undefined })) };
        return { ...g, size: true, choices: g.choices.map((c) => ({ ...c, dims: c.dims || Object.fromEntries(Object.entries(codeDefaults(spec, c.v)).map(([k, x]) => [k, x === undefined ? '' : String(x)])) })) };
      }),
    });
  };

  if (list === null) return <p className="note">불러오는 중입니다…</p>;

  return (
    <div>
      <h1>상품·가격 관리</h1>
      <p className="sub">저장하면 손님 화면의 상품·옵션·가격·크기 기본값이 바뀝니다(손님이 화면을 새로 열면 반영).</p>

      <div className="adm-list">
        {list.map((r) => (
          <button key={r.slug} type="button" className={'adm-item' + (draft && !draft.isNew && draft.slug === r.slug ? ' on' : '') + (r.is_active ? '' : ' adm-hide')} onClick={() => pick(r)}>
            <span><b>{r.name}</b> <small>/p/{r.slug}</small></span>
            <small>{r.is_active ? '공개 중' : '숨김'} · 기본 {Number(r.base).toLocaleString('ko-KR')}원</small>
          </button>
        ))}
        {draft?.isNew && <div className="adm-item on"><span><b>{draft.name || '새 상품'}</b> <small>(저장 전)</small></span></div>}
        <button type="button" className="btn" onClick={addNew}>+ 새 상품 추가</button>
        {missing.length > 0 && <button type="button" className="btn" disabled={busy} onClick={seedDefaults}>기본 상품 {missing.length}개 불러오기</button>}
      </div>

      {msg && <div className={msg.type === 'ok' ? 'adm-ok' : 'box err'} role="status">{msg.text}</div>}

      {draft && (
        <div>
          <h2>{draft.isNew ? '새 상품' : `${draft.name} 수정`}</h2>
          <div className="adm-row">
            <div className="f"><label htmlFor="p-slug">상품 주소 {draft.isNew ? '' : '(변경 불가)'}</label><input id="p-slug" value={draft.slug} readOnly={!draft.isNew} placeholder="예: banner" onChange={set('slug')} /></div>
            <div className="f"><label htmlFor="p-name">상품 이름</label><input id="p-name" value={draft.name} onChange={set('name')} /></div>
            <div className="f"><label htmlFor="p-unit">단위</label><input id="p-unit" value={draft.unit} onChange={set('unit')} placeholder="장 / 권 / 개" /></div>
          </div>
          <div className="f"><label htmlFor="p-tag">한 줄 설명</label><input id="p-tag" value={draft.tagline} onChange={set('tagline')} /></div>
          <div className="adm-row">
            <div className="f"><label htmlFor="p-base">기본 단가(원)</label><NumInput id="p-base" decimal value={draft.base} onChange={set('base')} /></div>
            <div className="f"><label htmlFor="p-setup">초기비용(원)</label><NumInput id="p-setup" value={draft.setup} onChange={set('setup')} /></div>
            <div className="f"><label htmlFor="p-order">표시 순서</label><input id="p-order" inputMode="numeric" value={draft.sort_order} onChange={set('sort_order')} /></div>
          </div>
          <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 14 }}>
            <input type="checkbox" style={{ width: 20, height: 20 }} checked={draft.is_active} onChange={(e) => setDraft({ ...draft, is_active: e.target.checked })} /> 손님에게 공개 (끄면 숨겨집니다)
          </label>
          <p className="note">상품 사진은 <code>public/works/{draft.slug || '상품주소'}.jpg</code> 이름으로 넣으면 자동으로 보입니다. 가격 = (기본단가 + 선택 옵션 추가금) × 수량별 단가율 × 수량 + 초기비용, 부가세 10% 별도.</p>

          <h2>수량 선택지</h2>
          <p className="note">단가율은 1 이 기준입니다. 0.8 이면 20% 저렴, 1.5 이면 50% 비쌉니다.</p>
          {draft.qtys.map((q, i) => (
            <div key={i} className="adm-row">
              <div className="f"><label>수량</label><NumInput value={q.v} onChange={(e) => upQ(i, 'v', e.target.value)} /></div>
              <div className="f"><label>단가율</label><input inputMode="decimal" value={q.rate} onChange={(e) => upQ(i, 'rate', e.target.value)} /></div>
              <div className="adm-tools"><button type="button" className="adm-mini del" onClick={() => setDraft({ ...draft, qtys: draft.qtys.filter((_, j) => j !== i) })}>삭제</button></div>
            </div>
          ))}
          <button type="button" className="adm-mini" onClick={() => setDraft({ ...draft, qtys: [...draft.qtys, { v: '', rate: '1' }] })}>+ 수량 추가</button>

          <h2>옵션 묶음 (용지·크기 등)</h2>
          <p className="note">각 묶음의 첫 번째 선택지가 처음 화면에서 자동 선택됩니다. 추가금은 단가에 더해지고, 빼려면 -100 처럼 씁니다.</p>
          {draft.groups.map((g, gi) => { const spec = getSizeSpec(draft.slug); const sf = spec ? adminFields(spec) : []; return (
            <div key={g.key + gi} className="adm-group">
              <div className="adm-row">
                <div className="f"><label>묶음 이름</label><input value={g.label} onChange={(e) => upG(gi, 'label', e.target.value)} placeholder="예: 용지" /></div>
                <div className="adm-tools">
                  <button type="button" className="adm-mini" disabled={gi === 0} onClick={() => setDraft({ ...draft, groups: move(draft.groups, gi, -1) })}>▲</button>
                  <button type="button" className="adm-mini" disabled={gi === draft.groups.length - 1} onClick={() => setDraft({ ...draft, groups: move(draft.groups, gi, 1) })}>▼</button>
                  <button type="button" className="adm-mini del" onClick={() => { if (window.confirm(`"${g.label || '이'}" 옵션 묶음을 삭제할까요?`)) setDraft({ ...draft, groups: draft.groups.filter((_, j) => j !== gi) }); }}>묶음 삭제</button>
                </div>
              </div>
              {spec && (
                <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, margin: '4px 0 8px' }}>
                  <input type="checkbox" style={{ width: 18, height: 18 }} checked={!!g.size} onChange={(e) => toggleSize(gi, e.target.checked)} /> 이 묶음을 "크기"로 사용 (선택지마다 mm 기본값 입력)
                </label>
              )}
              {g.choices.map((c, ci) => (
                <div key={c.v + ci}>
                <div className="adm-row">
                  <div className="f"><label>선택지 이름</label><input value={c.label} onChange={(e) => upC(gi, ci, 'label', e.target.value)} /></div>
                  <div className="f"><label>추가금(원)</label><NumInput decimal negative value={c.add} onChange={(e) => upC(gi, ci, 'add', e.target.value)} /></div>
                  <div className="adm-tools">
                    <button type="button" className="adm-mini" disabled={ci === 0} onClick={() => upG(gi, 'choices', move(g.choices, ci, -1))}>▲</button>
                    <button type="button" className="adm-mini" disabled={ci === g.choices.length - 1} onClick={() => upG(gi, 'choices', move(g.choices, ci, 1))}>▼</button>
                    <button type="button" className="adm-mini del" onClick={() => upG(gi, 'choices', g.choices.filter((_, m) => m !== ci))}>삭제</button>
                  </div>
                </div>
                {g.size && spec && (
                  <div className="adm-row" style={{ paddingLeft: 14 }}>
                    {sf.map((fd) => (
                      <div className="f" key={fd.k}><label>{fd.label} (mm)</label><input inputMode="decimal" value={c.dims?.[fd.k] ?? ''} placeholder={`${fd.min}~${fd.max}`} onChange={(e) => upD(gi, ci, fd.k, e.target.value)} /></div>
                    ))}
                  </div>
                )}
                </div>
              ))}
              <button type="button" className="adm-mini" onClick={() => upG(gi, 'choices', [...g.choices, { v: uid('c'), label: '', add: '0', dims: g.size && spec ? Object.fromEntries(sf.map((fd) => [fd.k, ''])) : undefined }])}>+ 선택지 추가</button>
            </div>
          ); })}
          <button type="button" className="btn" onClick={() => setDraft({ ...draft, groups: [...draft.groups, { key: uid('g'), label: '', choices: [{ v: uid('c'), label: '', add: '0' }] }] })}>+ 옵션 묶음 추가</button>

          <h2>미리보기</h2>
          <Preview row={check?.row ? { ...check.row, slug: check.row.slug || 'preview' } : null} />

          <div className="adm-stick">
            <button type="button" className="btn acc" disabled={busy || !dirty} onClick={save}>{busy ? '저장 중…' : draft.isNew ? '상품 만들기' : '저장'}</button>
            <button type="button" className="btn" disabled={busy || !dirty} onClick={() => { if (draft.isNew) { setDraft(null); setOrig(''); } else { const r = list.find((x) => x.slug === draft.slug); if (r) choose(toDraft(r)); } }}>변경 취소</button>
            {!draft.isNew && <button type="button" className="btn" style={{ marginLeft: 'auto', color: '#ffa3a3' }} disabled={busy} onClick={remove}>상품 삭제</button>}
          </div>
        </div>
      )}
    </div>
  );
}
