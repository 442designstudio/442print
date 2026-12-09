// 크기 설명 그림(SVG 문자열) 모음: 낱장(명함·전단), 스티커, 책자 표지 펼침, 완성 상자(입체).
// 숫자는 모두 lib/sizeSpec.js 의 clean 으로 범위를 맞춘 값만 받고, 글자는 고정 문구라서 화면에 그대로 넣어도 안전합니다.
// 치수 관계를 보여 주는 설명용 그림이며, 3mm 여유선 등은 보기 쉽도록 실제보다 넓게 그릴 수 있습니다.
const LINE = '#d9dde4', FOLD = '#8b9098', FILL = '#14171d', TXT = '#8b9098', SAFE = '#4a5260';
const f = (n) => Math.round(n * 100) / 100;
const num = (n) => String(Math.round(n * 10) / 10);
const P = (pts) => pts.map(([a, b]) => `${f(a)},${f(b)}`).join(' ');
const wrap = (x0, y0, x1, y1, label, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f(x0)} ${f(y0)} ${f(x1 - x0)} ${f(y1 - y0)}" role="img" aria-label="${label}">${body}</svg>`;
const txt = (s, x, y, col, size, o = {}) => `<text x="${f(x)}" y="${f(y)}" fill="${col}" font-size="${f(size)}" text-anchor="${o.anchor || 'middle'}"${o.bold ? ' font-weight="700"' : ''}${o.rot ? ` transform="rotate(${o.rot} ${f(x)} ${f(y)})"` : ''} font-family="inherit">${s}</text>`;
const ln = (a, b, c, d, col, w, dash) => `<line x1="${f(a)}" y1="${f(b)}" x2="${f(c)}" y2="${f(d)}" stroke="${col}" stroke-width="${f(w)}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
const tag = (s, x, y, col, fs) => { const w = s.length * fs * 0.62 + fs * 0.9; return `<rect x="${f(x - w / 2)}" y="${f(y - fs * 0.95)}" width="${f(w)}" height="${f(fs * 1.35)}" rx="2" fill="${FILL}"/>` + txt(s, x, y, col, fs * 1.05, { bold: true }); };

function hDim(xa, xb, y, col, label, fs, lw) {
  const ah = fs * 0.45;
  return ln(xa, y, xb, y, col, lw * 1.2)
    + `<polygon points="${P([[xa, y], [xa + ah * 1.6, y - ah * 0.6], [xa + ah * 1.6, y + ah * 0.6]])}" fill="${col}"/>`
    + `<polygon points="${P([[xb, y], [xb - ah * 1.6, y - ah * 0.6], [xb - ah * 1.6, y + ah * 0.6]])}" fill="${col}"/>`
    + txt(label, (xa + xb) / 2, y + fs * 1.5, col, fs * 1.05, { bold: true });
}
function vDim(x, ya, yb, col, label, fs, lw) {
  const ah = fs * 0.45;
  return ln(x, ya, x, yb, col, lw * 1.2)
    + `<polygon points="${P([[x, ya], [x - ah * 0.6, ya + ah * 1.6], [x + ah * 0.6, ya + ah * 1.6]])}" fill="${col}"/>`
    + `<polygon points="${P([[x, yb], [x - ah * 0.6, yb - ah * 1.6], [x + ah * 0.6, yb - ah * 1.6]])}" fill="${col}"/>`
    + txt(label, x + fs * 1.3, (ya + yb) / 2, col, fs * 1.05, { bold: true, rot: 90 });
}

// 낱장(명함·전단): 완성 크기(재단선) + 바깥 3mm 여유 + 안쪽 안전선
export function sheetSvg(Wm, Hm, cw = '#6ea8ff', ch = '#3fc9bf') {
  const ext = Math.max(Wm, Hm), fs = ext * 0.05, d = Math.max(3, ext * 0.025), lw = Math.max(0.5, ext / 380);
  const dash = `${f(lw * 4.5)} ${f(lw * 3)}`;
  const body = `<rect x="${-d}" y="${-d}" width="${f(Wm + 2 * d)}" height="${f(Hm + 2 * d)}" fill="none" stroke="${FOLD}" stroke-width="${f(lw)}" stroke-dasharray="${dash}"/>`
    + `<rect x="0" y="0" width="${Wm}" height="${Hm}" fill="${FILL}" stroke="${LINE}" stroke-width="${f(lw * 1.4)}"/>`
    + `<rect x="${f(d)}" y="${f(d)}" width="${f(Wm - 2 * d)}" height="${f(Hm - 2 * d)}" fill="none" stroke="${SAFE}" stroke-width="${f(lw)}" stroke-dasharray="${dash}"/>`
    + (Wm > fs * 6 ? txt('완성 크기', Wm / 2, Hm / 2 + fs * 0.3, TXT, fs * 0.95) : '')
    + hDim(0, Wm, Hm + d + fs * 1.1, cw, `가로 ${num(Wm)}`, fs, lw)
    + vDim(Wm + d + fs * 1.2, 0, Hm, ch, `세로 ${num(Hm)}`, fs, lw);
  return wrap(-d - fs * 0.8, -d - fs * 0.8, Wm + d + fs * 3.4, Hm + d + fs * 3.4, `완성 크기 가로 ${num(Wm)}, 세로 ${num(Hm)} 밀리미터`, body);
}

// 스티커: 사각 / 원형 / 자유 모양(칼선) + 바깥 3mm 여유
const BLOB = 'M0.5,0.03 C0.76,0 0.98,0.2 0.97,0.46 C0.96,0.72 0.85,0.98 0.55,0.97 C0.3,0.96 0.25,0.82 0.12,0.77 C-0.01,0.71 0.03,0.45 0.1,0.3 C0.17,0.15 0.3,0.05 0.5,0.03Z';
export function stickerSvg(Wm, Hm, shape, cw = '#6ea8ff', ch = '#3fc9bf') {
  const ext = Math.max(Wm, Hm), fs = ext * 0.07, d = Math.max(3, ext * 0.04), lw = Math.max(0.4, ext / 300);
  const dash = `${f(lw * 4.5)} ${f(lw * 3)}`;
  let body;
  if (shape === 'ci') {
    body = `<circle cx="${Wm / 2}" cy="${Wm / 2}" r="${f(Wm / 2 + d)}" fill="none" stroke="${FOLD}" stroke-width="${f(lw)}" stroke-dasharray="${dash}"/>`
      + `<circle cx="${Wm / 2}" cy="${Wm / 2}" r="${Wm / 2}" fill="${FILL}" stroke="${LINE}" stroke-width="${f(lw * 1.4)}"/>`
      + hDim(0, Wm, Wm + d + fs * 1.1, cw, `지름 ${num(Wm)}`, fs, lw);
    return wrap(-d - fs * 0.8, -d - fs * 0.8, Wm + d + fs * 0.8, Wm + d + fs * 3.4, `원형 스티커 지름 ${num(Wm)} 밀리미터`, body);
  }
  if (shape === 'free') {
    body = `<path d="${BLOB}" transform="translate(${f(-d)} ${f(-d)}) scale(${f(Wm + 2 * d)} ${f(Hm + 2 * d)})" fill="none" stroke="${FOLD}" stroke-width="1" stroke-dasharray="5 4" vector-effect="non-scaling-stroke"/>`
      + `<path d="${BLOB}" transform="scale(${Wm} ${Hm})" fill="${FILL}" stroke="${LINE}" stroke-width="1.6" vector-effect="non-scaling-stroke"/>`;
  } else {
    const r = Math.min(Wm, Hm) * 0.06;
    body = `<rect x="${-d}" y="${-d}" width="${f(Wm + 2 * d)}" height="${f(Hm + 2 * d)}" rx="${f(r + d)}" fill="none" stroke="${FOLD}" stroke-width="${f(lw)}" stroke-dasharray="${dash}"/>`
      + `<rect x="0" y="0" width="${Wm}" height="${Hm}" rx="${f(r)}" fill="${FILL}" stroke="${LINE}" stroke-width="${f(lw * 1.4)}"/>`;
  }
  body += hDim(0, Wm, Hm + d + fs * 1.1, cw, `가로 ${num(Wm)}`, fs, lw) + vDim(Wm + d + fs * 1.2, 0, Hm, ch, `세로 ${num(Hm)}`, fs, lw);
  return wrap(-d - fs * 0.8, -d - fs * 0.8, Wm + d + fs * 3.4, Hm + d + fs * 3.4, `스티커 가로 ${num(Wm)}, 세로 ${num(Hm)} 밀리미터`, body);
}

// 책자 표지 펼침: 뒤표지 | 책등 | 앞표지 (책등 0 이면 중철: 가운데 접는 선)
export function spreadSvg(Wm, Hm, S, cw = '#6ea8ff', ch = '#3fc9bf', cs = '#b69cff') {
  const T = 2 * Wm + S, ext = Math.max(T, Hm), fs = ext * 0.045, d = Math.max(3, ext * 0.02), lw = Math.max(0.5, ext / 380);
  const dash = `${f(lw * 4.5)} ${f(lw * 3)}`;
  const xs = Wm + S; // 앞표지 시작
  let body = `<rect x="${-d}" y="${-d}" width="${f(T + 2 * d)}" height="${f(Hm + 2 * d)}" fill="none" stroke="${FOLD}" stroke-width="${f(lw)}" stroke-dasharray="${dash}"/>`
    + `<rect x="0" y="0" width="${f(T)}" height="${Hm}" fill="${FILL}" stroke="${LINE}" stroke-width="${f(lw * 1.4)}"/>`
    + ln(Wm, 0, Wm, Hm, FOLD, lw, dash);
  if (S > 0) body += ln(xs, 0, xs, Hm, FOLD, lw, dash);
  body += txt('뒤표지', Wm / 2, Hm / 2, TXT, fs * 0.95) + txt('앞표지', xs + Wm / 2, Hm / 2, TXT, fs * 0.95);
  body += S > 0 ? tag(`책등 ${num(S)}`, Wm + S / 2, -d - fs * 0.5, cs, fs) : txt('접는 선', Wm, -d - fs * 0.5, TXT, fs * 0.95);
  body += txt(`가로 ${num(Wm)}`, Wm / 2, -d - fs * 0.5, cw, fs * 1.0, { bold: true }) + txt(`가로 ${num(Wm)}`, xs + Wm / 2, -d - fs * 0.5, cw, fs * 1.0, { bold: true });
  body += hDim(0, T, Hm + d + fs * 1.1, cw, `펼친 가로 ${num(T)}`, fs, lw) + vDim(T + d + fs * 1.2, 0, Hm, ch, `세로 ${num(Hm)}`, fs, lw);
  return wrap(-d - fs * 0.8, -d - fs * 2.2, T + d + fs * 3.4, Hm + d + fs * 3.4, `책자 표지 펼침 가로 ${num(T)}, 세로 ${num(Hm)} 밀리미터`, body);
}

// 완성 상자(입체): 장(L)·폭(W)·고(H), 마개(T) 접힘선
export function boxFinishedSvg(L, W, H, T, colors) {
  const c = 0.866, s = 0.5;
  const pt = (x, y, z) => [(x - y) * c, (x + y) * s - z];
  const bw = (L + W) * c, bh = H + (L + W) * s, ext = Math.max(bw, bh), fs = ext * 0.05, lw = Math.max(0.5, ext / 330);
  const top = [pt(0, 0, H), pt(L, 0, H), pt(L, W, H), pt(0, W, H)];
  const left = [pt(0, W, 0), pt(L, W, 0), pt(L, W, H), pt(0, W, H)]; // 장 면(앞)
  const right = [pt(L, W, 0), pt(L, 0, 0), pt(L, 0, H), pt(L, W, H)]; // 폭 면(옆)
  const t = Math.min(T, W * 0.35);
  const a = pt(0, W - t, H), b = pt(L, W - t, H);
  const stroke = (pts, col, w) => `<polyline points="${P(pts)}" fill="none" stroke="${col}" stroke-width="${f(w)}" stroke-linejoin="round"/>`;
  const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const eL = [pt(0, W, 0), pt(L, W, 0)], eW = [pt(L, W, 0), pt(L, 0, 0)], eH = [pt(0, W, 0), pt(0, W, H)];
  const mL = mid(...eL), mW = mid(...eW), mH = mid(...eH);
  const body = `<polygon points="${P(top)}" fill="#252a35"/><polygon points="${P(left)}" fill="#181c24"/><polygon points="${P(right)}" fill="#0f1217"/>`
    + `<polyline points="${P([a, b])}" fill="none" stroke="${FOLD}" stroke-width="${f(lw)}" stroke-dasharray="${f(lw * 4)} ${f(lw * 3)}"/>`
    + stroke([...top, top[0]], LINE, lw * 1.3) + stroke([...left, left[0]], LINE, lw * 1.3) + stroke([...right, right[0]], LINE, lw * 1.3)
    + stroke(eL, colors.L, lw * 2.4) + stroke(eW, colors.W, lw * 2.4) + stroke(eH, colors.H, lw * 2.4)
    + tag(`장 ${num(L)}`, mL[0] - fs * 1.2, mL[1] + fs * 2, colors.L, fs)
    + tag(`폭 ${num(W)}`, mW[0] + fs * 1.2, mW[1] + fs * 2, colors.W, fs)
    + tag(`고 ${num(H)}`, mH[0] - fs * 2.2, mH[1], colors.H, fs);
  const x0 = -W * c - fs * 5, x1 = L * c + fs * 4, y0 = -H - fs * 1.5, y1 = (L + W) * s + fs * 3.6;
  return wrap(x0, y0, x1, y1, `완성 상자 장 ${num(L)}, 폭 ${num(W)}, 고 ${num(H)} 밀리미터`, body);
}
