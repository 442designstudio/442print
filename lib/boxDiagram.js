// 단상자(뚜껑을 꽂아 닫는 상자) 전개도 그림. 완성 안치수(mm)를 넣으면 SVG 문자열을 돌려줍니다.
// 치수 관계를 보여 주는 설명용 그림이며, 실제 칼선은 시안 때 따로 안내합니다.
// 숫자는 cleanDims 로 범위를 맞춘 값만 쓰고 글자는 고정 문구라서, SVG 문자열을 그대로 화면에 넣어도 안전합니다.
export const DIM_LIMITS = {
  L: { label: '장', min: 20, max: 400, hint: '앞면 가로' },
  W: { label: '폭', min: 20, max: 400, hint: '옆면 가로(깊이)' },
  H: { label: '고', min: 20, max: 500, hint: '상자 높이' },
  T: { label: '마개', min: 15, max: 30, hint: '뚜껑 끝 꽂는 부분' },
  F: { label: '날개', min: 20, max: 40, hint: '옆 덮개 · 접착 날개' },
};
export const DIM_DEFAULT = { L: 80, W: 50, H: 110, T: 15, F: 25 };
export const DIM_COLORS = { L: '#6ea8ff', W: '#e0b252', H: '#3fc9bf', T: '#b69cff', F: '#ff8a5c' };

const clampNum = (v, k) => {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n)) return DIM_DEFAULT[k];
  return Math.min(DIM_LIMITS[k].max, Math.max(DIM_LIMITS[k].min, n));
};
export const cleanDims = (d) => Object.fromEntries(Object.keys(DIM_DEFAULT).map((k) => [k, clampNum(d?.[k], k)]));

// 펼친 크기: 가로 = 접착날개 + 앞 + 옆 + 뒤 + 옆, 세로 = 뚜껑(폭+마개) + 몸통 + 바닥(폭+마개). 날개가 더 길면 그만큼 넓힙니다.
export function boxExtent(input) {
  const { L, W, H, T, F } = cleanDims(input);
  const top = W + T, minY = -Math.max(0, F - top), maxY = Math.max(top + H + W + T, top + H + F);
  return { w: F + 2 * L + 2 * W, h: maxY - minY };
}

export function boxDiagramSvg(input) {
  const { L, W, H, T, F } = cleanDims(input);
  const x0 = F, x1 = x0 + L, x2 = x1 + W, x3 = x2 + L, x4 = x3 + W;
  const y0 = 0, y1 = W + T, y2 = y1 + H, y3 = y2 + W + T;
  const { w, h } = boxExtent(input);
  const minY = -Math.max(0, F - y1), m = 14;
  // 글자 크기는 전체 크기에 맞추되, 작은 상자에서는 면 안에 들어가도록 줄입니다.
  const fs = Math.max(4.5, Math.min(Math.round(w / 28), L / 4.2, W / 3.4, H / 8)), lw = Math.max(0.7, w / 300);
  const c = Math.min(F * 0.45, 12, W * 0.3), cg = Math.min(F * 0.45, 12, H * 0.3), r = Math.min(8, W / 4);
  const LINE = '#d9dde4', FOLD = '#8b9098', FILL = '#14171d', TXT = '#8b9098';
  const f = (n) => Math.round(n * 10) / 10;
  const P = (pts) => pts.map(([a, b]) => `${f(a)},${f(b)}`).join(' ');
  const topFlap = (xa, xb) => [[xa, y1], [xa + c, y1 - F], [xb - c, y1 - F], [xb, y1]];
  const botFlap = (xa, xb) => [[xa, y2], [xa + c, y2 + F], [xb - c, y2 + F], [xb, y2]];
  const flaps = [topFlap(x1, x2), botFlap(x1, x2), topFlap(x3, x4), botFlap(x3, x4)];
  const glue = [[x0, y1], [0, y1 + cg], [0, y2 - cg], [x0, y2]];
  const lid = `M${x0},${y1}L${x0},${r}Q${x0},0 ${x0 + r},0L${x1 - r},0Q${x1},0 ${x1},${r}L${x1},${y1}`;
  const bottom = `M${x2},${y2}L${x2},${y3 - r}Q${x2},${y3} ${x2 + r},${y3}L${x3 - r},${y3}Q${x3},${y3} ${x3},${y3 - r}L${x3},${y2}`;
  const ln = (a, b, c2, d, col, wd, dash) => `<line x1="${f(a)}" y1="${f(b)}" x2="${f(c2)}" y2="${f(d)}" stroke="${col}" stroke-width="${wd}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
  const dash = `${f(lw * 4.5)} ${f(lw * 3)}`;
  const txt = (s, x, y, col, size, bold) => `<text x="${f(x)}" y="${f(y)}" fill="${col}" font-size="${size}" text-anchor="middle"${bold ? ' font-weight="700"' : ''} font-family="inherit">${s}</text>`;
  const tag = (s, x, y, col) => { // 글자 뒤에 배경을 깔아 선이 글자를 가리지 않게 합니다.
    const wd = s.length * fs * 0.62 + fs * 0.9;
    return `<rect x="${f(x - wd / 2)}" y="${f(y - fs * 0.95)}" width="${f(wd)}" height="${f(fs * 1.35)}" rx="2" fill="${FILL}"/>` + txt(s, x, y, col, fs * 1.05, true);
  };
  const ah = Math.min(fs * 0.5, W * 0.1, L * 0.1); // 화살촉 크기
  const hArrow = (xa, xb, y, col) => ln(xa, y, xb, y, col, lw * 1.2) + `<polygon points="${P([[xa, y], [xa + ah * 1.6, y - ah * 0.6], [xa + ah * 1.6, y + ah * 0.6]])}" fill="${col}"/><polygon points="${P([[xb, y], [xb - ah * 1.6, y - ah * 0.6], [xb - ah * 1.6, y + ah * 0.6]])}" fill="${col}"/>`;
  const vArrow = (x, ya, yb, col) => ln(x, ya, x, yb, col, lw * 1.2) + `<polygon points="${P([[x, ya], [x - ah * 0.6, ya + ah * 1.6], [x + ah * 0.6, ya + ah * 1.6]])}" fill="${col}"/><polygon points="${P([[x, yb], [x - ah * 0.6, yb - ah * 1.6], [x + ah * 0.6, yb - ah * 1.6]])}" fill="${col}"/>`;

  const parts = [];
  // 면 바탕
  parts.push(`<polygon points="${P(glue)}" fill="${FILL}"/>`);
  flaps.forEach((p) => parts.push(`<polygon points="${P(p)}" fill="${FILL}"/>`));
  parts.push(`<path d="${lid}Z" fill="${FILL}"/><path d="${bottom}Z" fill="${FILL}"/>`);
  parts.push(`<rect x="${x0}" y="${y1}" width="${x4 - x0}" height="${H}" fill="${FILL}"/>`);
  // 점선(접는 선)
  [[x0, y1, x1, y1], [x1, y1, x2, y1], [x3, y1, x4, y1], [x1, y2, x2, y2], [x2, y2, x3, y2], [x3, y2, x4, y2],
    [x0, y1, x0, y2], [x1, y1, x1, y2], [x2, y1, x2, y2], [x3, y1, x3, y2], [x0, T, x1, T], [x2, y3 - T, x3, y3 - T]]
    .forEach(([a, b, c2, d]) => parts.push(ln(a, b, c2, d, FOLD, lw, dash)));
  // 실선(칼선)
  parts.push(`<path d="${lid}" fill="none" stroke="${LINE}" stroke-width="${lw * 1.4}" stroke-linejoin="round"/>`);
  parts.push(`<path d="${bottom}" fill="none" stroke="${LINE}" stroke-width="${lw * 1.4}" stroke-linejoin="round"/>`);
  parts.push(`<polyline points="${P(glue)}" fill="none" stroke="${LINE}" stroke-width="${lw * 1.4}" stroke-linejoin="round"/>`);
  flaps.forEach((p) => parts.push(`<polyline points="${P(p)}" fill="none" stroke="${LINE}" stroke-width="${lw * 1.4}" stroke-linejoin="round"/>`));
  [[x2, y1, x3, y1], [x0, y2, x1, y2], [x4, y1, x4, y2]].forEach(([a, b, c2, d]) => parts.push(ln(a, b, c2, d, LINE, lw * 1.4)));
  // 면 이름
  const small = fs * 0.85;
  parts.push(txt('뚜껑', (x0 + x1) / 2, y1 - W * 0.35, TXT, small));
  parts.push(txt('앞', (x0 + x1) / 2, y2 - fs * 0.7, TXT, small), txt('옆', (x1 + x2) / 2, y2 - fs * 0.7, TXT, small), txt('뒤', (x2 + x3) / 2, y2 - fs * 0.7, TXT, small), txt('옆', (x3 + x4) / 2, y2 - fs * 0.7, TXT, small));
  parts.push(txt('바닥', (x2 + x3) / 2, y2 + W * 0.65, TXT, small));
  [[(x1 + x2) / 2, y1 - F * 0.35], [(x3 + x4) / 2, y1 - F * 0.35], [(x1 + x2) / 2, y2 + F * 0.65], [(x3 + x4) / 2, y2 + F * 0.65]].forEach(([x, y]) => parts.push(txt('날개', x, y, TXT, small)));
  // 치수 표시: 장·고·폭
  const yL = y1 + Math.max(fs * 1.6, H * 0.2), xH = x0 + L * 0.82;
  parts.push(hArrow(x0 + fs * 0.4, x1 - fs * 0.4, yL, DIM_COLORS.L), tag(`장 ${L}`, (x0 + x1) / 2 - L * 0.1, yL + fs * 0.35, DIM_COLORS.L));
  const hy0 = yL + fs * 1.4, hy1 = y2 - fs * 2; // 고 화살표: 자리가 모자라면 글자만 표시
  if (hy1 - hy0 > fs * 3) parts.push(vArrow(xH, hy0, hy1, DIM_COLORS.H), tag(`고 ${H}`, xH, (hy0 + hy1) / 2 + fs * 0.35, DIM_COLORS.H));
  else parts.push(tag(`고 ${H}`, xH, (yL + y2) / 2 + fs, DIM_COLORS.H));
  const wy = y1 + H * 0.62; // 폭: 글자를 화살표 위에 둡니다(옆면이 좁아도 화살표가 보이도록)
  parts.push(hArrow(x1 + fs * 0.4, x2 - fs * 0.4, wy, DIM_COLORS.W), txt(`폭 ${W}`, (x1 + x2) / 2, wy - fs * 0.5, DIM_COLORS.W, fs * 1.05, true));
  // 마개 구간 표시
  parts.push(txt(`마개 ${T}`, (x0 + x1) / 2, T / 2 + fs * 0.3, DIM_COLORS.T, small, true));

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f(-m)} ${f(minY - m)} ${f(w + 2 * m)} ${f(h + 2 * m)}" role="img" aria-label="상자 전개도: 장 ${L}, 폭 ${W}, 고 ${H}, 마개 ${T}, 날개 ${F} 밀리미터">${parts.join('')}</svg>`;
}
