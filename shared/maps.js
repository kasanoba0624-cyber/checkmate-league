// 맵 25종: 코어 좌표계(C), 이웃 사이 좌표계(M), 중앙(O)에 지형을 찍어 자리마다 똑같이 만든다
// 지형: 0땅 1바위 2물 3수풀 4얼음 5고지대 6용암(주기) 8밀물(주기) 9진흙 10회전목마문(주기)
export const SIZE = { 2: [40, 24], 3: [44, 34], 4: [52, 36], 5: [58, 42], 6: [64, 44] };
function coresFor(n, W, H) {
  const cx = W / 2, cy = H / 2, o = [];
  if (n === 2) return [[cx - 15, cy], [cx + 15, cy]];
  if (n === 4) return [[cx - 20, cy - 12], [cx + 20, cy - 12], [cx + 20, cy + 12], [cx - 20, cy + 12]];
  if (n === 6) return [[cx - 26, cy], [cx - 11, cy - 16], [cx + 11, cy - 16], [cx + 26, cy], [cx + 11, cy + 16], [cx - 11, cy + 16]];
  const R = n === 3 ? 13 : 16.5, a0 = -Math.PI / 2 + (n === 3 ? 0 : 0);
  for (let i = 0; i < n; i++) { const a = a0 + i * 2 * Math.PI / n; o.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R + (n === 3 ? 2.5 : 1)]); }
  return o;
}
// 지형 그리기 함수들 (g.C / g.M / g.O), 거점 g.op
const DEF = [
  // ---- 2인 ----
  ['흑백 평원', 2, 'grass', '', (g) => { g.op('tower', g.O0()); g.home('mine', 8, 7); g.home('farm', 8, -7); g.M(1, .78, 0, 1.2); g.C(1, 9, 3.5, .9, 1); g.M(3, .45, 3, 1.5, 1); }],
  ['두 다리 강', 2, 'river', '', (g) => { g.line(2, [-1.2, -99], [-1.2, 99], 1.6); g.line(2, [1.2, -99], [1.2, 99], 1.6); for (const s of [-1, 1]) g.rect(0, -4, s * 6 - 1.6, 4, s * 6 + 1.6); g.home('mine', 8, 7); g.home('tower', 11, -6); g.C(3, 11, 0, 1.4); g.C(1, 7, 4, .8, 1); }],
  ['무너진 성채', 2, 'castle', '', (g) => { g.ring('rub', 5.2, .7); g.ring(1, 5.2, .7, [[.25, .12], [.75, .12]]); g.op('gun', g.O0()); g.home('barrack', 8, 7); g.home('mine', 8, -7); g.M(0, .46, 0, 1.2); }],
  ['사막 협곡', 2, 'desert', '', (g) => { for (const s of [-1, 1]) { g.line(1, [-9, s * 3.6], [-2.5, s * 3.6], 1); g.line(1, [2.5, s * 3.6], [9, s * 3.6], 1); } g.op('gun', g.O0()); g.M1('mine', .72); g.C(1, 6, 6.5, .8, 1); }],
  ['눈 덮인 고개', 2, 'snow', '', (g) => { g.disc(4, 0, 0, 6); g.op('temple', g.O0()); g.home('mine', 8, 7); g.home('farm', 8, -7); g.M(1, .85, 0, 2); g.C(1, 9, 2.5, .8, 1); }],
  // ---- 3인 ----
  ['삼거리 시장', 3, 'market', 'market', (g) => { g.op('farm', g.O0()); g.M1('mine', .6); g.M(1, .3, 2.6, .9, 1); g.C(3, 8, 3, 1.2, 1); }],
  ['화산 분화구', 3, 'volcano', 'lava', (g) => { g.disc(6, 0, 0, 3.6); g.M1('mine', .62); g.ringM('tower', .38); g.C(1, 8, 4, 1.1, 1); }],
  ['세 섬', 3, 'sea', '', (g) => { for (let a = 0; a < 3; a++) g.Mline(2, a, 4.2, 99, 2.4); g.disc(2, 0, 0, 1.5); g.Mbridge(.5, 1.3); g.M1('mine', .5); g.ringC('gun', .5); }],
  ['버섯 숲', 3, 'mush', '', (g) => { g.op('temple', g.O0()); g.M(3, .5, 0, 2.6); g.C(3, 7, 4.5, 1.7, 1); g.M1('mine', .72); g.M(1, .28, 0, .9); }],
  ['달빛 신전', 3, 'moon', '', (g) => { g.op('temple', g.O0()); g.ring(1, 4.6, .6, [[1 / 6, .16], [.5, .16], [5 / 6, .16]]); g.M1('barrack', .66); g.C(1, 8, 5, .9, 1); }],
  // ---- 4인 ----
  ['십자로 왕국', 4, 'castle', '', (g) => { g.op('fort', g.O0()); g.M1('mine', .62); for (const [x, y] of [[-9, -6], [9, -6], [9, 6], [-9, 6]]) g.disc(1, x, y, 2.2); g.C(3, 9, 0, 1.4); }],
  ['네 계절 들판', 4, 'seasons', '', (g) => { g.op('farm', g.O0()); g.disc(4, 0, -9, 3.6); g.disc(3, 0, 9, 3.2); g.disc(5, 13, 0, 3.6); g.disc(9, -13, 0, 3.6); g.M1('mine', .72); g.C(1, 9, 3, 1, 1); }],
  ['미로 정원', 4, 'garden', '', (g) => { for (const q of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { g.line('rub', [q[0] * 4, q[1] * 3], [q[0] * 4, q[1] * 9], .5); g.line(1, [q[0] * 4, q[1] * 9], [q[0] * 8, q[1] * 9], .5); g.line(1, [q[0] * 8, q[1] * 2], [q[0] * 8, q[1] * 6], .5); g.line('rub', [q[0] * 12, q[1] * 1], [q[0] * 12, q[1] * 6], .5); } g.op('gun', g.O0()); g.M1('mine', .75); }],
  ['난파선 해안', 4, 'beach', 'tide', (g) => { g.line(8, [0, -99], [0, 99], 3); g.op('barrack', g.O0()); g.disc(0, 0, 0, 2.6); g.rect(0, -5, -1.2, 5, 1.2); g.M1('mine', .7); g.C(1, 9, 4, 1, 1); }],
  ['공중 정원', 4, 'sky', '', (g) => { g.line(2, [-99, 0], [99, 0], 1.4); g.line(2, [0, -99], [0, 99], 1.8); g.disc(0, 0, 0, 4); for (const q of [-1, 1]) { g.rect('brg', q * 13 - 1.5, -1.9, q * 13 + 1.5, 1.4); g.rect('brg', -2, q * 10 - 1.5, 1.9, q * 10 + 1.5); } g.op('temple', g.O0()); g.Cop('mine', 9, -6); }],
  // ---- 5인 ----
  ['별 모양 요새', 5, 'fort', '', (g) => { g.op('fort', g.O0()); for (let i = 0; i < 5; i++) g.starWall(i); g.M1('mine', .62); g.C(3, 7, 5, 1.2, 1); }],
  ['오아시스', 5, 'oasis', 'oasis', (g) => { g.disc(2, 0, 0, 2.2); g.ringM('farm', .4); g.M1('tower', .76); g.C(1, 7, 4.5, 1, 1); }],
  ['다섯 봉우리', 5, 'mount', '', (g) => { g.M(5, .55, 0, 2.6); g.op('gun', g.O0()); g.C(1, 8, 4, 1.2, 1); g.M1('mine', .82); }],
  ['수정 동굴', 5, 'crystal', 'crystal', (g) => { g.op('mine', g.O0()); g.M1('mine', .6); g.M(1, .34, 2.2, 1.1, 1); g.C(1, 8, 4.5, 1, 1); }],
  ['놀이공원', 5, 'park', 'carousel', (g) => { g.ring(10, 5.6, .8); g.op('gun', g.O0()); g.M1('farm', .68); g.C(1, 8, 4.6, 1, 1); }],
  // ---- 6인 ----
  ['육각 대전장', 6, 'arena', '', (g) => { g.op('fort', g.O0()); g.M1('mine', .56); g.ring(1, 6.4, .6, [[0, .1], [1 / 6, .1], [2 / 6, .1], [.5, .1], [4 / 6, .1], [5 / 6, .1]]); }],
  ['큰 호수', 6, 'lake', '', (g) => { g.disc(2, 0, 0, 8.5, 1.5); g.disc(0, 0, 0, 3); g.rect(0, -13, -1, 13, 1); g.rect(0, -1.2, -9, 1.2, 9); g.op('temple', g.O0()); g.M1('mine', .8); }],
  ['왕의 대로', 6, 'road', '', (g) => { g.M1('mine', .58); g.op('barrack', g.O0()); g.ringC('tower', .42); g.M(1, .32, 0, 1.1); }],
  ['폭풍 고원', 6, 'storm', 'storm', (g) => { g.op('gun', g.O0()); g.M1('mine', .6); g.M(5, .34, 0, 1.8); g.C(1, 7, 5, 1, 1); }],
  ['마지막 체스판', 6, 'void', '', (g) => { g.op('fort', g.O0()); g.M1('mine', .6); }],
];
export const MAPS = DEF.map((d, i) => ({ id: i, name: d[0], n: d[1], theme: d[2], special: d[3] }));
export const SPECIAL_TXT = { market: '중앙 장터를 가지면 광물 값 +10%', lava: '1분마다 중앙에 용암이 차오릅니다', tide: '밀물이 들면 바닷길이 잠깁니다', oasis: '샘에서 약초가 빨리 자랍니다', crystal: '희귀 광물이 잘 나옵니다', carousel: '회전목마 길이 열리고 닫힙니다', storm: '번개가 떨어질 칸이 미리 빛납니다' };
const cache = {};
export function genMap(id) {
  if (cache[id]) return cache[id];
  const [name, n, theme, special, fn] = DEF[id], [W, H] = SIZE[n];
  const ter = new Uint8Array(W * H), rub = new Uint8Array(W * H), brg = new Uint8Array(W * H);
  const cores = coresFor(n, W, H), cx = W / 2, cy = H / 2, ops = [];
  const put = (t, x, y) => { x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= W || y >= H) return; const i = y * W + x; if (t === 'rub') { rub[i] = 1; ter[i] = 0; } else if (t === 'brg') { if (ter[i] === 2) { brg[i] = 1; } } else { ter[i] = t; rub[i] = 0; if (t === 0) brg[i] = 0; } };
  const disc = (t, x, y, r, sx = 1) => { for (let j = Math.floor(y - r - 1); j <= y + r + 1; j++) for (let i = Math.floor(x - r * sx - 1); i <= x + r * sx + 1; i++) { const dx = (i + .5 - x) / sx, dy = j + .5 - y; if (dx * dx + dy * dy <= r * r + .05) put(t, i, j); } };
  const seg = (t, x0, y0, x1, y1, r) => { x0 = Math.max(-2, Math.min(W + 2, x0)); x1 = Math.max(-2, Math.min(W + 2, x1)); y0 = Math.max(-2, Math.min(H + 2, y0)); y1 = Math.max(-2, Math.min(H + 2, y1)); const L = Math.hypot(x1 - x0, y1 - y0), k = Math.ceil(L * 2) || 1; for (let a = 0; a <= k; a++) { const x = x0 + (x1 - x0) * a / k, y = y0 + (y1 - y0) * a / k; if (r <= .5) put(t, x, y); else disc(t, x, y, r); } };
  const CF = cores.map(([x, y]) => { const dx = cx - x, dy = cy - y, L = Math.hypot(dx, dy); return { x, y, ux: dx / L, uy: dy / L, L }; });
  const MF = cores.map(([x, y], i) => { let dx, dy; if (n === 2) { dx = 0; dy = i ? 1 : -1; } else { const b = cores[(i + 1) % n]; dx = (x + b[0]) / 2 - cx; dy = (y + b[1]) / 2 - cy; const L = Math.hypot(dx, dy); dx /= L; dy /= L; } let L = 1e9; if (dx) L = Math.min(L, (W / 2 - 1.5) / Math.abs(dx)); if (dy) L = Math.min(L, (H / 2 - 1.5) / Math.abs(dy)); if (n === 3 || n === 5) L = Math.min(L, n === 3 ? 15 : 19); if (n === 6) L = Math.min(L, 24); return { ux: dx, uy: dy, L }; });
  const addOp = (k, p, r = 3) => ops.push({ k, x: Math.floor(p[0]) + .5, y: Math.floor(p[1]) + .5, r });
  const g = {
    O0: () => [cx, cy], op: (k, p) => addOp(k, p),
    disc: (t, x, y, r, sx) => disc(t, cx + x, cy + y, r, sx),
    line: (t, a, b, r) => seg(t, cx + a[0], cy + a[1], cx + b[0], cy + b[1], r),
    rect: (t, x0, y0, x1, y1) => { for (let y = cy + y0; y <= cy + y1; y += .5) for (let x = cx + x0; x <= cx + x1; x += .5) put(t, x, y); },
    ring: (t, r, w, holes) => { for (let a = 0; a < 1; a += .004) { if (holes) { let h = 0; for (const [c, wd] of holes) { let d = Math.abs(a - c); d = Math.min(d, 1 - d); if (d < wd / 2) h = 1; } if (h) continue; } const x = cx + Math.cos(a * 6.2832 - Math.PI / 2) * r * 1.1, y = cy + Math.sin(a * 6.2832 - Math.PI / 2) * r; put(t, x, y); if (w > .65 && t !== 'rub') put(t, x + .5, y); } },
    C: (t, a, b, r, mir) => { for (const f of CF) for (const s of mir ? [1, -1] : [1]) disc(t, f.x + f.ux * a - f.uy * b * s, f.y + f.uy * a + f.ux * b * s, r); },
    M: (t, fr, b, r, mir) => { for (const f of MF) for (const s of mir ? [1, -1] : [1]) disc(t, cx + f.ux * f.L * fr - f.uy * b * s, cy + f.uy * f.L * fr + f.ux * b * s, r); },
    home: (k, a, b) => { CF.forEach((f) => addOp(k, [f.x + f.ux * a - f.uy * b, f.y + f.uy * a + f.ux * b])); },
    Cop: (k, a, b) => { CF.forEach((f, i) => { const s = i % 2 ? -1 : 1; addOp(k, [f.x + f.ux * a - f.uy * b * s, f.y + f.uy * a + f.ux * b * s]); }); },
    M1: (k, fr) => { MF.forEach((f) => addOp(k, [cx + f.ux * f.L * fr, cy + f.uy * f.L * fr])); },
    ringM: (k, fr) => g.M1(k, fr), ringC: (k, fr) => { CF.forEach((f) => addOp(k, [cx - f.ux * f.L * fr, cy - f.uy * f.L * fr])); },
    Mline: (t, i, a, b, r) => { const f = MF[i]; seg(t, cx + f.ux * a * .2, cy + f.uy * a * .2, cx + f.ux * b, cy + f.uy * b, r); },
    Mbridge: (fr, w) => { for (const f of MF) { const px = cx + f.ux * f.L * fr, py = cy + f.uy * f.L * fr; seg('brg', px - -f.uy * -5, py - f.ux * 5, px + -f.uy * 5, py + f.ux * 5, w); seg('brg', px + f.uy * 5, py - f.ux * 5, px - f.uy * 5, py + f.ux * 5, w); } },
    starWall: (i) => { const f = CF[i]; seg(1, cx - f.ux * 7.5 - -f.uy * 1.6, cy - f.uy * 7.5 - f.ux * 1.6, cx - f.ux * 4.6 - -f.uy * 2.8, cy - f.uy * 4.6 - f.ux * 2.8, .5); seg(1, cx - f.ux * 7.5 + -f.uy * 1.6, cy - f.uy * 7.5 + f.ux * 1.6, cx - f.ux * 4.6 + -f.uy * 2.8, cy - f.uy * 4.6 + f.ux * 2.8, .5); },
  };
  fn(g);
  // 같은 자리에 겹친 거점 정리, 맵 안쪽으로
  const O = []; for (const o of ops) { o.x = Math.max(3.5, Math.min(W - 3.5, o.x)); o.y = Math.max(2.5, Math.min(H - 2.5, o.y)); if (!O.some((p) => Math.hypot(p.x - o.x, p.y - o.y) < 5) && !cores.some((c) => Math.hypot(c[0] - o.x, c[1] - o.y) < 6)) O.push(o); }
  // 코어 둘레와 거점 안은 비운다
  const clear = (x, y, r) => { for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (Math.hypot(i + .5 - x, j + .5 - y) <= r) { const q = j * W + i; if (ter[q] === 1 || ter[q] === 2 || ter[q] === 10 || ter[q] === 6) ter[q] = 0; rub[q] = 0; brg[q] = 0; } };
  const cs = cores.map(([x, y], i) => { const X = Math.floor(x) + .5, Y = Math.floor(y) + .5; clear(X, Y, 5.6); const f = CF[i]; const p = (a, b) => { let px = X + f.ux * a - f.uy * b, py = Y + f.uy * a + f.ux * b; px = Math.max(1.5, Math.min(W - 1.5, px)); py = Math.max(1.5, Math.min(H - 1.5, py)); return [px, py]; }; const mn = p(-1.2, 3.6), fm = p(-1.2, -3.6); return { x: X, y: Y, mx: mn[0], my: mn[1], fx: fm[0], fy: fm[1], ux: f.ux, uy: f.uy }; });
  for (const o of O) clear(o.x, o.y, 2.9);
  return cache[id] = { id, name, n, W, H, theme, special, ter, rub, brg, cores: cs, outposts: O };
}
