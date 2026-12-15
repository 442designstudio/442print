'use client';
import { useLayoutEffect, useRef } from 'react';
import { groupNumber, cleanNumber, caretFor } from '@/lib/numFormat';

// 숫자 입력칸: 화면에는 1,234,567 처럼 세 자리마다 콤마를 보여 줍니다.
// - 기본: 부모의 값(value)에는 콤마 없는 숫자 글자("1234567")만 들어가고, 저장·계산 방식은 예전과 같습니다.
// - decimal: 소수점 허용(예: 단가 12.5) · negative: 맨 앞 마이너스 허용(예: 할인 -5,000)
// - loose: 자유 입력칸용. 숫자만 적으면 콤마를 붙이고("500" → "500"), 글자가 섞이면("500장") 적은 그대로 둡니다.
//   loose 에서는 부모의 값에도 콤마가 붙은 글자가 들어갑니다(사람이 읽는 글이므로).
// onChange 는 기존 코드와 같게 e.target.value 로 값을 받습니다.
export default function NumInput({ value, onChange, decimal = false, negative = false, loose = false, inputMode, ...rest }) {
  const ref = useRef(null);
  const want = useRef(null); // 입력 직후 커서가 있어야 할 자리(콤마를 뺀 글자 수 기준)

  // 자유 입력칸(loose)은 소수점·마이너스도 그대로 받습니다.
  const opts = loose ? { decimal: true, negative: true } : { decimal, negative };
  const text = value == null ? '' : String(value);
  const isPlain = (s) => /^-?[\d,]*\.?\d*$/.test(s.replace(/\s/g, ''));
  const shown = loose && !isPlain(text) ? text : groupNumber(cleanNumber(text, opts));

  useLayoutEffect(() => {
    const el = ref.current;
    if (el && want.current != null && document.activeElement === el) {
      const p = caretFor(el.value, want.current);
      el.setSelectionRange(p, p);
    }
    want.current = null;
  });

  function handle(e) {
    const el = e.target;
    const typed = el.value;
    if (loose && !isPlain(typed)) { onChange({ target: { value: typed } }); return; }
    const clean = cleanNumber(typed, opts);
    want.current = cleanNumber(typed.slice(0, el.selectionStart ?? typed.length), opts).length;
    const out = loose ? groupNumber(clean) : clean;
    const same = loose ? out === text : clean === cleanNumber(text, opts);
    if (same) {
      // 값이 그대로면(예: 글자를 눌렀다 무시된 경우) 화면 글자와 커서를 바로 되돌립니다.
      el.value = groupNumber(clean);
      const p = caretFor(el.value, want.current);
      el.setSelectionRange(p, p);
      want.current = null;
    }
    onChange({ target: { value: out } });
  }

  return <input ref={ref} type="text" inputMode={inputMode || (decimal || negative ? 'decimal' : 'numeric')} autoComplete="off" value={shown} onChange={handle} {...rest} />;
}
