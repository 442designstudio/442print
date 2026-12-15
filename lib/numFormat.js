// 숫자 입력 도우미: 세 자리마다 콤마 표시(NumInput 이 사용). 화면 표시용이며 저장값에는 콤마를 넣지 않습니다.

// 숫자·소수점·마이너스만 남깁니다. 마이너스는 맨 앞 한 번(negative), 소수점은 첫 번째 하나만(decimal) 허용합니다.
export function cleanNumber(s, { decimal = false, negative = false } = {}) {
  let out = '';
  let dot = false;
  for (const ch of String(s ?? '')) {
    if (ch >= '0' && ch <= '9') out += ch;
    else if (ch === '-' && negative && out === '') out = '-';
    else if (ch === '.' && decimal && !dot) { out += '.'; dot = true; }
  }
  return out;
}

// "1234567.50" → "1,234,567.50" (소수 부분은 적은 그대로 둡니다)
export function groupNumber(s) {
  const t = String(s ?? '').replace(/,/g, '');
  const m = /^(-?)(\d*)(\.?)(\d*)$/.exec(t);
  if (!m) return t;
  const [, sign, int, dot, frac] = m;
  return sign + int.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + dot + frac;
}

// 콤마를 뺀 글자(숫자·소수점·마이너스)로 n 번째 글자 바로 뒤의 커서 자리
export function caretFor(formatted, n) {
  if (n <= 0) return 0;
  let c = 0;
  for (let i = 0; i < formatted.length; i++) {
    if (formatted[i] !== ',') c++;
    if (c === n) return i + 1;
  }
  return formatted.length;
}
