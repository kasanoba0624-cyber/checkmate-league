// 기물·건축물 그림: 굵은 외곽선 + 두 단계 명암. 100x120 좌표, 바닥 중앙 (50,114)
import { COLORS, UNITS, UK, BK } from '../shared/data.js';
export const OUT = '#2a2036';
const C = { g: ['#ffcf4a', '#e0951c'], s: ['#dbe4f0', '#97a4ba'], w: ['#c78a4e', '#8f5a2b'], k: ['#4b4560', '#332d45'], r: ['#f0605f', '#b83545'], b: ['#63b4ff', '#3579d8'], n: ['#73d98a', '#3a9d5b'], p: ['#b684ff', '#7a48cc'], i: ['#c8f1ff', '#7cc8ee'], o: ['#f3ead8', '#c9b99a'], y: ['#ffe680', '#e8b432'], x: ['#ffffff', '#d7deea'], a: ['#a5aec0', '#717b92'], t: ['#e6cfa0', '#b7955a'], q: ['#2b2640', '#15121f'], f: ['#ff9440', '#e0561f'] };
const ell = (x, y, a, b = a) => `M${x - a} ${y}a${a} ${b} 0 1 0 ${2 * a} 0a${a} ${b} 0 1 0 ${-2 * a} 0Z`;
const rr = (x, y, w, h, r) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
const poly = (...p) => 'M' + p.map(([x, y]) => x + ' ' + y).join('L') + 'Z';
const star = (x, y, r, n = 5, q = .48, rot = -Math.PI / 2) => { const p = []; for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, R = i % 2 ? r * q : r; p.push([(x + Math.cos(a) * R).toFixed(1), (y + Math.sin(a) * R).toFixed(1)]); } return poly(...p); };
// 체스 말 몸통: top=목 높이, w=밑동 반폭
const body = (top, w = 31, nk = 10, trim = 'm') => [
  [`M${50 - w * .74} 100C${50 - w * .6} 88 ${50 - nk - 2} ${top + 22} ${50 - nk} ${top}H${50 + nk}C${50 + nk + 2} ${top + 22} ${50 + w * .6} 88 ${50 + w * .74} 100Z`, 'm'],
  [rr(50 - w * .86, 92, w * 1.72, 11, 5), trim], [rr(50 - w, 101, w * 2, 14, 6), 'm']];
const collar = (y, w = 18, c = 'm', h = 8) => [rr(50 - w, y - h / 2, w * 2, h, h / 2), c];
const HORSE = 'M33 94C31 78 43 70 47 58C41 62 33 66 27 63C22 60 20 54 23 48L38 30C39 21 43 14 48 8L55 18C70 23 79 40 78 62C77 76 71 84 70 94Z';
const flip = (s) => s; // 기본 왼쪽 → 그릴 때 뒤집음
export const ART = {
  pawn: () => [...body(62, 28, 9), collar(62, 17), [ell(50, 43, 18), 'm']],
  spray: () => [...body(70, 28, 10), collar(70, 18), [rr(34, 26, 32, 43, 7), 'x'], [rr(34, 39, 32, 18, 1), 'm'], [rr(40, 16, 20, 11, 5), 'a'], [rr(45, 7, 13, 10, 4), 'r'], [ell(50, 48, 5), 'x', { thin: 1 }]],
  spear: () => [[`M80 112L80 28`, 'w', { line: 6 }], [poly([80, 2], [89, 22], [80, 32], [71, 22]), 's'], ...body(62, 28, 9), collar(62, 17), [ell(50, 43, 18), 'm'], ['M32 42A18 18 0 0 1 68 42L68 45H32Z', 's'], [rr(47, 18, 6, 12, 3), 'r']],
  shield: () => [...body(62, 30, 10), collar(62, 18), [ell(50, 42, 18), 'm'], ['M31 45A19 20 0 0 1 69 45H58L50 40L42 45Z', 's'], ['M24 62H76C77 88 66 104 50 112C34 104 23 88 24 62Z', 's'], ['M32 69H68C68 88 60 98 50 104C40 98 32 88 32 69Z', 'm'], [rr(46, 69, 8, 34, 1), 's', { thin: 1 }], [rr(33, 78, 34, 8, 1), 's', { thin: 1 }]],
  sling: () => [...body(64, 28, 9), collar(64, 17), ['M50 62V44M50 46C40 42 35 34 34 20M50 46C60 42 65 34 66 20', 'w', { line: 10 }], ['M34 20C40 30 60 30 66 20', 'r', { line: 5 }], [ell(50, 27, 7), 'a']],
  boom: () => [...body(66, 28, 9), collar(66, 17), [ell(50, 43, 22), 'k'], [rr(43, 17, 14, 9, 3), 'a'], ['M50 17C50 8 58 10 62 4', 'w', { line: 4 }], [star(65, 5, 9, 6, .5), 'f'], [star(50, 44, 11), 'r', { thin: 1 }]],
  horn: () => [...body(66, 28, 9), collar(66, 17), [ell(46, 49, 14), 'm'], ['M44 44L62 34L82 10C92 18 96 34 92 46L66 48L48 54Z', 'g'], ['M82 10C92 18 96 34 92 46C86 36 82 24 82 10Z', 'f']],
  thief: () => [...body(62, 28, 9), collar(62, 17), [ell(50, 43, 18), 'm'], ['M31 37H69V48H31Z', 'q'], ['M68 38L84 32L80 46L68 46Z', 'q'], ['M18 98C12 84 22 74 28 72L24 64H42L38 72C46 76 54 86 46 98C40 104 24 104 18 98Z', 'w'], [ell(32, 88, 7), 'g', { thin: 1 }]],
  wood: () => [...body(62, 28, 9), collar(62, 17), [ell(50, 44, 17), 'm'], ['M31 40C31 22 69 22 69 40H80V45H31Z', 'f'], ['M84 108L74 60', 'w', { line: 7 }], [rr(58, 50, 34, 16, 5), 's']],
  checker: () => [[rr(18, 92, 64, 22, 9), 'm'], [rr(20, 72, 60, 24, 9), 'd'], [rr(18, 52, 64, 24, 9), 'm'], [ell(50, 52, 32, 13), 'l'], [ell(50, 51, 21, 8), 'm', { thin: 1 }], [poly([38, 52], [38, 42], [44, 47], [50, 39], [56, 47], [62, 42], [62, 52]), 'g', { thin: 1 }], ...[26, 38, 50, 62, 74].map((x) => [rr(x - 2, 64, 4, 8, 2), 'd', { thin: 1, flat: 1 }])],
  knight: () => [[HORSE, 'm'], ['M55 18C70 23 79 40 78 62C77 76 71 84 70 94H58C66 78 70 52 55 18Z', 'd', { flat: 1 }], [rr(24, 91, 53, 12, 5), 'm'], [rr(19, 101, 62, 14, 6), 'm'], [ell(41, 39, 3.6), 'q', { flat: 1, thin: 1 }], ['M27 57L34 54', 'q', { line: 3, nostroke: 1 }]],
  bishop: () => [...body(56, 30, 9), collar(58, 20), collar(50, 14, 'l', 7), ['M50 8C66 22 70 36 62 47H38C30 36 34 22 50 8Z', 'm'], ['M49 34L62 20', 'q', { line: 5, nostroke: 1 }], [ell(50, 8, 6.5), 'l']],
  rook: () => [...body(50, 33, 19), ['M27 18H38V26H45V18H55V26H62V18H73V42L67 50H33L27 42Z', 'm'], collar(50, 22), [rr(45, 66, 10, 18, 5), 'q', { thin: 1 }]],
  ninja: () => [['M22 100L78 30', 's', { line: 5 }], ['M78 100L22 30', 's', { line: 5 }], ...body(60, 29, 9), collar(60, 18, 'r'), [ell(50, 41, 20), 'q'], ['M31 36C40 32 60 32 69 36V46C60 43 40 43 31 46Z', 'm'], ['M68 36L90 26L86 38L92 44L68 46Z', 'r'], [ell(42, 40, 3), 'x', { flat: 1, nostroke: 1 }], [ell(58, 40, 3), 'x', { flat: 1, nostroke: 1 }]],
  cannon: () => [[rr(19, 101, 62, 14, 6), 'm'], [rr(26, 82, 48, 21, 8), 'm'], ['M22 70C14 56 24 42 38 46L78 22L92 44L50 74C40 82 28 82 22 70Z', 'k'], ['M72 24L80 19L96 43L88 48Z', 'a'], [ell(48, 86, 16), 'w'], [ell(48, 86, 6), 'g', { thin: 1 }], ['M24 54C20 48 16 46 14 40', 'w', { line: 4 }], [star(14, 38, 7, 5), 'f']],
  ice: () => [...body(60, 30, 9), collar(60, 20), [poly([50, 2], [66, 18], [66, 42], [50, 56], [34, 42], [34, 18]), 'i'], [poly([50, 2], [56, 24], [50, 56], [34, 42], [34, 18]), 'x', { flat: 1, thin: 1 }], [poly([24, 40], [32, 48], [28, 60], [20, 52]), 'i'], [poly([76, 40], [80, 52], [72, 60], [68, 48]), 'i']],
  twin: () => { const sm = (dx, c) => [[`M${30 + dx} 100C${32 + dx} 90 ${40 + dx} 80 ${41 + dx} 68H${59 + dx}C${60 + dx} 80 ${68 + dx} 90 ${70 + dx} 100Z`, c], [rr(26 + dx, 101, 48, 13, 6), c], [rr(35 + dx, 64, 30, 8, 4), c], [ell(50 + dx, 49, 15), c]]; return [...sm(0, 'm'), [rr(30, 88, 40, 7, 3), 'g']]; },
  alch: () => [...body(68, 28, 9), collar(68, 17), ['M43 12H57V30C72 36 74 62 50 64C26 62 28 36 43 30Z', 'x'], ['M31 46C40 42 60 50 69 45C70 58 62 64 50 64C38 64 30 57 31 46Z', 'n'], [rr(40, 7, 20, 8, 4), 'w'], [ell(44, 54, 3.5), 'x', { thin: 1, flat: 1 }], [ell(56, 56, 2.5), 'x', { thin: 1, flat: 1 }]],
  queen: () => [...body(52, 32, 11, 'g'), collar(54, 22, 'g'), collar(46, 16), ['M28 18L38 32L42 10L50 28L58 10L62 32L72 18L65 47H35Z', 'm'], [rr(34, 40, 32, 8, 4), 'g'], ...[[28, 16], [42, 8], [58, 8], [72, 16]].map(([x, y]) => [ell(x, y, 5), 'g']), [ell(50, 20, 6), 'g']],
  king: () => [...body(52, 34, 13, 'g'), collar(56, 24, 'g'), collar(47, 18), ['M34 46L27 24C36 18 64 18 73 24L66 46Z', 'm'], [rr(32, 40, 36, 8, 4), 'g'], ['M46 2H54V8H61V15H54V22H46V15H39V8H46Z', 'g']],
  griff: () => [['M62 88C92 84 100 56 92 26C86 34 80 34 76 32C78 42 72 44 68 44C70 54 64 58 60 58Z', 'l'], ['M34 94C32 78 40 70 43 58C34 58 28 56 24 64C18 62 14 54 18 48C24 46 28 46 30 42C30 22 46 12 58 16L70 12L66 24C74 40 74 74 70 94Z', 'm'], ['M18 48C24 46 28 46 30 42L42 48C42 56 38 58 34 57C28 57 27 60 24 64C18 62 14 54 18 48Z', 'g'], [ell(42, 34, 4), 'q', { flat: 1, thin: 1 }], [rr(24, 91, 53, 12, 5), 'g'], [rr(18, 101, 64, 14, 6), 'm']],
  grave: () => [...body(66, 31, 12, 'p'), collar(64, 20, 'p'), ['M28 62V32C28 4 72 4 72 32V62Z', 'a'], ['M46 20H54V28H62V36H54V52H46V36H38V28H46Z', 'k', { thin: 1 }], ['M86 110V48', 'w', { line: 6 }], ['M77 30H95V46C95 56 77 56 77 46Z', 's']],
  clock: () => [...body(66, 31, 11, 'g'), collar(64, 20, 'g'), [rr(30, 6, 12, 10, 4), 'r'], [rr(58, 6, 12, 10, 4), 'm'], [ell(50, 38, 27), 'g'], [ell(50, 38, 20), 'x', { thin: 1 }], ['M50 25V38L60 43', 'q', { line: 4.5, nostroke: 1 }], [ell(50, 38, 3), 'r', { flat: 1, nostroke: 1 }]],
  mirror: () => [...body(62, 31, 11, 's'), collar(62, 20, 's'), [ell(50, 34, 25, 31), 's'], [ell(50, 34, 18, 24), 'i', { thin: 1 }], ['M40 40L52 18M47 48L61 24', 'x', { line: 4, nostroke: 1 }], [star(50, 4, 8, 4, .4), 'g']],
  eleph: () => [[rr(12, 101, 76, 14, 6), 'm'], [rr(18, 90, 64, 13, 6), 'g'], ['M24 94C18 60 30 34 56 34C80 34 88 60 80 94Z', 'm'], ['M44 48C26 44 20 56 20 70C20 82 14 84 10 80C6 86 10 94 20 92C32 90 32 76 34 68Z', 'm'], ['M58 46C78 40 88 54 84 70C80 80 62 78 58 66Z', 'd'], ['M36 74C30 80 24 78 20 74', 'x', { line: 6 }], [ell(44, 54, 3.6), 'q', { flat: 1, thin: 1 }], [rr(40, 12, 34, 24, 4), 'w'], ['M40 12H48V18H53V12H61V18H66V12H74V24H40Z', 'm']],
  amazon: () => [['M84 106L96 20', 's', { line: 7 }], [rr(80, 72, 18, 7, 3), 'g'], [HORSE, 'm'], ['M55 18C70 23 79 40 78 62C77 76 71 84 70 94H58C66 78 70 52 55 18Z', 'r', { flat: 1 }], ['M34 26L30 4L42 14L50 -2L56 14L68 6L64 28C54 20 44 20 34 26Z', 'g'], [ell(50, 12, 4), 'r', { thin: 1 }], [rr(24, 91, 53, 12, 5), 'g'], [rr(17, 101, 66, 14, 6), 'm'], [ell(41, 40, 3.6), 'q', { flat: 1, thin: 1 }], ['M27 57L34 54', 'q', { line: 3, nostroke: 1 }]],
  dragon: () => [['M56 84C84 96 104 70 98 30L84 44L80 22L68 40L62 26C56 50 54 70 56 84Z', 'r'], ['M30 96C28 78 40 72 44 60C36 66 24 68 18 62C12 56 16 46 26 42L38 32L30 12L48 22L54 4L62 24C76 34 78 72 72 96Z', 'm'], ['M62 24L74 28L70 38L80 46L73 54L81 66L72 72L72 96H60C68 72 68 46 62 24Z', 'g', { flat: 1 }], [ell(42, 42, 4.5), 'y', { flat: 1, thin: 1 }], ['M20 60L26 54L30 60L36 55', 'x', { line: 3, nostroke: 1 }], [ell(22, 50, 2), 'q', { flat: 1, nostroke: 1 }], [rr(22, 92, 57, 11, 5), 'g'], [rr(15, 101, 70, 14, 6), 'm']],
  gm: () => [['M20 60C8 40 14 18 30 8M80 60C92 40 86 18 70 8', 'g', { line: 6 }], ...body(54, 35, 13, 'g'), collar(58, 25, 'g'), collar(49, 18), ['M33 48L24 18L38 30L50 8L62 30L76 18L67 48Z', 'm'], [rr(31, 41, 38, 9, 4), 'g'], [star(50, 24, 12), 'g'], [ell(50, 24, 3.5), 'r', { thin: 1 }], [poly([50, 72], [56, 80], [50, 90], [44, 80]), 'b', { thin: 1 }]],
  golem: () => { const a = [[rr(22, 100, 24, 15, 5), 'd'], [rr(54, 100, 24, 15, 5), 'd'], [rr(4, 52, 22, 42, 8), 'm'], [rr(74, 52, 22, 42, 8), 'm'], [rr(18, 40, 64, 64, 8), 'x']]; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if ((x + y) % 2) a.push([`M${18 + x * 16} ${40 + y * 16}h16v16h-16Z`, 'm', { flat: 1, nostroke: 1 }]); a.push([rr(18, 40, 64, 64, 8), null, { only: 1 }]); a.push([rr(34, 14, 32, 30, 7), 'm'], ['M34 14H42V20H46V14H54V20H58V14H66V26H34Z', 'g'], [rr(39, 30, 8, 5, 2), 'y', { flat: 1, thin: 1 }], [rr(53, 30, 8, 5, 2), 'y', { flat: 1, thin: 1 }]); return a; },
  eclipse: () => [['M76 4A36 36 0 1 0 76 66A28 28 0 1 1 76 4Z', 'y'], ...body(58, 32, 10, 'p'), collar(60, 21, 'p'), collar(52, 15, 'l', 7), ['M50 12C66 25 69 38 62 49H38C31 38 34 25 50 12Z', 'q'], ['M49 37L61 24', 'y', { line: 5, nostroke: 1 }], [ell(50, 11, 7.5), 'p']],
  skel: () => [...body(64, 26, 8).map((s) => [s[0], 'o', s[2]]), [rr(33, 60, 34, 8, 4), 'o'], [ell(50, 42, 18), 'o'], [ell(43, 41, 5), 'q', { flat: 1, nostroke: 1 }], [ell(57, 41, 5), 'q', { flat: 1, nostroke: 1 }], [poly([50, 46], [53, 52], [47, 52]), 'q', { flat: 1, nostroke: 1 }], [rr(34, 72, 32, 6, 3), 'm', { thin: 1 }]],
  decoy: () => [...body(62, 31, 11, 'i').map((s) => [s[0], 'i', s[2]]), collar(62, 20, 'i'), [ell(50, 34, 25, 31), 'i'], [ell(50, 34, 17, 23), 'x', { thin: 1 }]],
  farmer: () => [['M84 112L86 56', 'n', { line: 4 }], [ell(86, 48, 6, 11), 'y'], [ell(79, 58, 5, 8), 'y'], [ell(93, 58, 5, 8), 'y'], ...body(64, 27, 9), collar(64, 16), [ell(50, 47, 16), 'm'], [ell(50, 38, 33, 9), 't'], ['M34 37C35 14 65 14 66 37Z', 't'], [rr(34, 31, 32, 6, 1), 'r', { thin: 1 }]],
  miner: () => [['M86 112L74 50', 'w', { line: 6 }], ['M52 60C62 42 84 38 98 50C84 48 70 52 58 66Z', 's'], ...body(64, 27, 9), collar(64, 16), [ell(50, 46, 17), 'm'], ['M30 42C30 16 70 16 70 42H76V47H24V42Z', 'y'], [ell(50, 30, 8), 'x'], [ell(50, 30, 4), 'b', { thin: 1, flat: 1 }]],
  // ---- 건축물 ----
  b_core: () => [['M4 96L22 74H78L96 96V114H4Z', 'a'], ['M14 92L28 78H72L86 92Z', 's', { flat: 1 }], ['M22 84H78L72 52H28Z', 'm'], collar(52, 30, 'g', 9), ['M32 50L22 18L38 32L50 6L62 32L78 18L68 50Z', 'm'], [rr(30, 41, 40, 10, 5), 'g'], [poly([50, 56], [62, 68], [50, 86], [38, 68]), 'b'], [poly([50, 56], [50, 86], [38, 68]), 'x', { flat: 1, thin: 1 }], [ell(50, 5, 7), 'g'], [ell(22, 17, 5), 'g'], [ell(78, 17, 5), 'g']],
  b_flag: () => [[ell(50, 108, 26, 8), 'a'], ['M44 110V4', 'w', { line: 8 }], ['M48 10C62 2 72 20 92 10V52C72 62 62 42 48 52Z', 'm'], [ell(44, 5, 6), 'g'], [star(69, 31, 11), 'l', { thin: 1 }]],
  b_wall: () => [['M6 114V58H22V66H38V58H62V66H78V58H94V114Z', 'a'], ['M6 82H94M6 98H94M30 66V82M66 66V82M18 82V98M50 82V98M82 82V98M34 98V114M68 98V114', 'k', { line: 2.5, nostroke: 1 }], [rr(38, 72, 24, 16, 4), 'm', { thin: 1 }]],
  b_gate: () => [['M6 114V44H22V52H36V44H64V52H78V44H94V114Z', 'a'], ['M28 114V84C28 60 72 60 72 84V114Z', 'w'], ['M40 114V72M50 114V68M60 114V72', 'k', { line: 3, nostroke: 1 }], [rr(36, 50, 28, 12, 4), 'm']],
  b_trap: () => [[ell(50, 98, 42, 15), 'k'], [poly([16, 98], [24, 74], [32, 98]), 's'], [poly([34, 102], [42, 76], [50, 102]), 's'], [poly([52, 102], [60, 76], [68, 102]), 's'], [poly([68, 98], [76, 74], [84, 98]), 's'], [ell(50, 103, 9, 4), 'm', { thin: 1 }]],
  b_tower: () => [['M28 114L34 52H66L72 114Z', 'w'], ['M31 84L69 100M69 84L31 100', 'k', { line: 3.5, nostroke: 1 }], [rr(22, 34, 56, 22, 5), 'w'], ['M14 36L50 4L86 36Z', 'm'], [rr(42, 40, 16, 16, 3), 'q', { thin: 1 }], [ell(50, 5, 5), 'g']],
  b_gun: () => [['M16 114L22 70H78L84 114Z', 'a'], ['M16 72V56H30V63H42V56H58V63H70V56H84V72Z', 'm'], ['M40 46L86 22L96 40L54 64C42 66 36 54 40 46Z', 'k'], ['M82 22L90 17L101 38L93 43Z', 'a'], [ell(48, 54, 9), 'g'], [rr(42, 88, 16, 26, 6), 'q', { thin: 1 }]],
  b_field: () => [[rr(6, 84, 88, 30, 8), 'w'], ['M12 94H88M12 104H88', 'k', { line: 3, nostroke: 1 }], ...[18, 34, 50, 66, 82].map((x) => [`M${x} 98C${x - 12} 84 ${x - 8} 70 ${x} 60C${x + 8} 70 ${x + 12} 84 ${x} 98Z`, x % 32 === 18 ? 'n' : 'y']), [rr(40, 92, 20, 8, 3), 'm', { thin: 1 }]],
  b_drill: () => [['M18 114L34 50H66L82 114Z', 'w'], ['M26 84H74M32 64H68', 'k', { line: 5, nostroke: 1 }], [rr(30, 34, 40, 20, 5), 'm'], [poly([38, 56], [62, 56], [50, 108]), 's'], ['M42 70L57 66M44 82L55 78', 'k', { line: 3, nostroke: 1 }], [ell(50, 26, 13), 'a'], [ell(50, 26, 5), 'g', { thin: 1 }]],
  b_smelt: () => [['M60 50V12H82V60Z', 'a'], [rr(57, 8, 28, 9, 4), 'k'], ['M12 114V66C12 40 70 40 76 66H88V114Z', 'm'], ['M28 114V92C28 70 64 70 64 92V114Z', 'q'], ['M36 114C32 100 44 98 46 84C58 92 62 104 56 114Z', 'f'], ['M43 114C41 106 48 104 48 98C54 104 54 110 51 114Z', 'y', { thin: 1 }]],
  b_barrack: () => [['M10 114L18 58H82L90 114Z', 'l'], ['M6 62L50 20L94 62Z', 'm'], ['M38 114L50 66L62 114Z', 'q'], ['M50 22V2', 'w', { line: 5 }], ['M52 3L74 10L52 18Z', 'r'], ['M24 108L40 78M76 108L60 78', 's', { line: 4 }]],
  b_heal: () => [['M14 114V60H86V114Z', 'x'], ['M8 62L50 28L92 62Z', 'm'], ['M43 70H57V82H69V95H57V107H43V95H31V82H43Z', 'n'], [ell(50, 26, 8), 'n']],
  b_drum: () => [['M24 114L34 84H66L76 114Z', 'w'], ['M16 44C16 26 84 26 84 44V74C84 92 16 92 16 74Z', 'm'], [ell(50, 44, 34, 13), 'o'], [ell(50, 44, 12, 5), 'r', { thin: 1 }], ['M18 56L30 84L42 58L54 88L66 58L76 82L82 56', 'g', { line: 3.5, nostroke: 1 }], ['M70 10L48 34', 'w', { line: 5 }], [ell(71, 9, 6), 'r']],
  b_rubble: () => [['M4 114L10 76L30 62L48 74L66 58L92 78L96 114Z', 'a'], ['M30 62L36 92L48 74M66 58L60 90L92 78M36 92L20 114M60 90L70 114', 'k', { line: 3, nostroke: 1 }]],
  b_bridge: () => [],
  // ---- 자연물 ----
  d_rock: () => [['M8 112C2 90 14 66 34 58C48 46 74 54 84 70C98 82 98 102 92 112Z', 'a'], ['M34 58C40 70 60 74 84 70', 'k', { line: 3, nostroke: 1 }]],
  d_tree: () => [[rr(42, 88, 16, 26, 4), 'w'], ['M50 10L80 54H68L88 92H12L32 54H20Z', ['#4fae63', '#2f7d4b']]],
  d_snow: () => [[rr(42, 92, 16, 22, 4), 'w'], ['M50 10L80 54H68L88 96H12L32 54H20Z', ['#8fc7b8', '#5c9a94']], ['M50 10L68 37C60 44 56 36 50 42C44 36 40 44 32 37Z', 'x', { thin: 1 }], ['M22 74C34 66 40 78 50 70C60 78 66 66 78 74L88 96C70 88 60 100 50 92C40 100 28 88 12 96Z', 'x', { thin: 1, flat: 1 }]],
  d_cactus: () => [['M40 112V30C40 12 62 12 62 30V112Z', ['#58b368', '#357f4d']], ['M40 78H26C18 78 16 70 16 62V52', ['#58b368', '#357f4d'], { line: 13 }], ['M62 66H74C82 66 84 58 84 46', ['#58b368', '#357f4d'], { line: 13 }], [ell(51, 18, 6), ['#ff8ad1', '#d95aa6']]],
  d_hedge: () => [[rr(4, 46, 92, 68, 16), ['#5fb35a', '#3a8046']], [ell(28, 70, 5), ['#ff9ac8', '#e06aa0'], { thin: 1 }], [ell(62, 60, 5), 'x', { thin: 1 }], [ell(74, 90, 5), ['#ff9ac8', '#e06aa0'], { thin: 1 }], [ell(42, 96, 5), 'x', { thin: 1 }]],
  d_mush: () => [['M38 112C42 90 40 78 40 66H62C62 80 62 94 66 112Z', 'o'], ['M6 68C6 24 94 24 94 68C80 76 20 76 6 68Z', ['#e8608a', '#ad3a69']], [ell(34, 50, 8), 'x', { thin: 1 }], [ell(60, 42, 9), 'x', { thin: 1 }], [ell(78, 58, 5), 'x', { thin: 1 }]],
  d_pillar: () => [[rr(16, 98, 68, 16, 4), 'o'], [rr(27, 36, 46, 64, 3), 'o'], ['M38 40V96M50 40V96M62 40V96', ['#b7a684', '#b7a684'], { line: 3, nostroke: 1 }], [rr(18, 22, 64, 16, 4), 'o']],
  d_crystal: () => [[poly([22, 112], [10, 72], [24, 48], [40, 70], [38, 112]), ['#b184ff', '#7c4fd0']], [poly([62, 112], [60, 60], [76, 36], [92, 62], [84, 112]), ['#7fe0ff', '#3fa6d8']], [poly([34, 114], [30, 46], [48, 10], [66, 46], [64, 114]), ['#d3b4ff', '#9167e6']]],
  d_lava: () => [['M8 112L18 64L38 44L60 50L84 66L94 112Z', 'k'], ['M40 52L46 74L38 92L48 112M66 60L62 82L72 100', 'f', { line: 5, nostroke: 1 }]],
  d_palm: () => [['M44 114C50 84 50 66 46 44', 'w', { line: 9 }], ['M46 44C30 26 14 30 6 46C22 40 34 42 46 48C40 52 34 62 34 72C44 64 48 56 50 48C56 56 66 62 78 60C74 48 62 44 52 44C62 34 76 32 92 40C84 24 62 22 48 40C48 28 40 18 28 16C32 28 38 36 46 44Z', ['#5cbf6a', '#378a4f']]],
  d_crate: () => [[rr(12, 42, 76, 72, 5), 'w'], ['M14 58H86M14 98H86M22 60L78 96M78 60L22 96', ['#8f5a2b', '#8f5a2b'], { line: 5, nostroke: 1 }]],
  d_tent: () => [[rr(14, 64, 72, 50, 4), 'o'], ['M6 66L18 28H82L94 66C86 76 78 76 72 66C66 76 56 76 50 66C44 76 34 76 28 66C22 76 14 76 6 66Z', 'r'], ['M34 28L28 66M50 28V66M66 28L72 66', 'x', { line: 4, nostroke: 1 }]],
  d_bush: () => [['M4 112C-4 92 10 80 20 82C22 62 46 58 54 72C70 58 92 72 88 88C102 92 102 108 94 112Z', ['#6cc26b', '#42904f']]],
  d_peak: () => [['M2 112L34 46L46 60L60 30L98 112Z', 'a'], ['M60 30L72 56L62 64L52 52Z', 'x', { thin: 1, flat: 1 }], ['M34 46L42 62L32 68L26 62Z', 'x', { thin: 1, flat: 1 }]],
  d_dead: () => [['M50 112C52 84 46 66 50 40M50 76L26 52M51 64L76 36M50 92L74 76', ['#6b5a72', '#4c3f54'], { line: 9 }]],
};
function draw(ctx, shapes, pal, thick = 9) {
  const col = (k) => Array.isArray(k) ? k : k === 'm' ? [pal.m, pal.d] : k === 'd' ? [pal.d, shade(pal.d, -.25)] : k === 'l' ? [pal.l, pal.m] : C[k] || ['#fff', '#ccc'];
  ctx.lineJoin = ctx.lineCap = 'round'; ctx.strokeStyle = OUT;
  for (const [p, , o = {}] of shapes) { if (o.nostroke || o.only) continue; ctx.lineWidth = o.line ? o.line + thick : thick; ctx.stroke(new Path2D(p)); }
  for (const [p, c, o = {}] of shapes) {
    const q = new Path2D(p); if (o.only) { ctx.lineWidth = 3.2; ctx.stroke(q); continue; } const [a, b] = col(c);
    if (o.line) { ctx.strokeStyle = OUT; if (!o.nostroke) { ctx.lineWidth = o.line + 3.4; ctx.stroke(q); } ctx.strokeStyle = c === 'q' ? OUT : a; ctx.lineWidth = o.line; ctx.stroke(q); ctx.strokeStyle = OUT; continue; }
    ctx.fillStyle = o.flat ? a : b; ctx.fill(q); if (!o.flat) { ctx.save(); ctx.clip(q); ctx.translate(-9, -2.5); ctx.fillStyle = a; ctx.fill(q); ctx.translate(4.5, 3.5); ctx.globalAlpha = .26; ctx.fillStyle = '#fff'; ctx.lineWidth = 0; ctx.save(); ctx.clip(q); ctx.fillRect(-20, -20, 46, 160); ctx.restore(); ctx.restore(); }
    if (!o.nostroke) { ctx.lineWidth = o.thin ? 2.4 : 3.4; ctx.stroke(q); }
  }
}
export function shade(hex, k) { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255; const f = (v) => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k))); return '#' + ((1 << 24) + (f(r) << 16) + (f(g) << 8) + f(b)).toString(16).slice(1); }
const cache = new Map();
// 기물·건축물 스프라이트 (S배율). 기본 그림이 왼쪽을 보는 말들은 뒤집어 오른쪽을 보게 한다
const LEFT = new Set(['knight', 'amazon', 'griff', 'dragon', 'eleph']);
const NEUT = { m: '#b9b2a6', d: '#8a8378', l: '#d8d2c6' };
export const SCALE = { pawn: .82, spray: .84, spear: .86, shield: .9, sling: .82, boom: .8, horn: .84, thief: .82, wood: .84, checker: .78, knight: 1, bishop: .98, rook: 1.02, ninja: .92, cannon: 1, ice: .98, twin: .78, alch: .94, queen: 1.14, king: 1.2, griff: 1.14, grave: 1.06, clock: 1.06, mirror: 1.1, eleph: 1.3, amazon: 1.3, dragon: 1.5, gm: 1.3, golem: 1.6, eclipse: 1.28, skel: .74, decoy: 1.0, farmer: .72, miner: .72 };
export function sprite(k, o, px = 96, fx = '') {
  const key = k + '|' + o + '|' + px + '|' + fx; let c = cache.get(key); if (c) return c; c = document.createElement('canvas'); const pad = .14, s = px / 100; c.width = Math.ceil(px * (1 + pad * 2)); c.height = Math.ceil(px * (1.2 + pad * 2)); const x = c.getContext('2d'); x.translate(px * pad, px * pad); x.scale(s, s);
  if (LEFT.has(k)) { x.translate(100, 0); x.scale(-1, 1); }
  const pal = o < 0 ? NEUT : COLORS[o]; draw(x, ART[k]().map((a) => [flip(a[0]), a[1], a[2]]), pal);
  if (k === 'twin') { /* 하나만 그린다 */ }
  if (fx) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = fx === 'white' ? 'rgba(255,255,255,.92)' : fx === 'ice' ? 'rgba(120,210,255,.6)' : fx === 'gray' ? 'rgba(40,36,60,.82)' : fx === 'gold' ? 'rgba(255,210,70,.28)' : fx; x.fillRect(0, 0, c.width, c.height); }
  c.pad = pad; cache.set(key, c); return c;
}
export function spriteURL(k, o, px = 120, fx = '') { const key = 'u' + k + o + px + fx; let u = cache.get(key); if (!u) { u = sprite(k, o, px, fx).toDataURL(); cache.set(key, u); } return u; }
// 리그 표식
export function emblem(ctx, i, c, S = 200) {
  ctx.save(); ctx.scale(S / 200, S / 200); ctx.lineJoin = 'round'; const wing = Math.min(5, 1 + (i >> 1)); const g = ctx.createLinearGradient(0, 20, 0, 190); g.addColorStop(0, c[0]); g.addColorStop(1, c[1]); const P = (d, f, lw = 7) => { const q = new Path2D(d); ctx.strokeStyle = OUT; ctx.lineWidth = lw; ctx.stroke(q); ctx.fillStyle = f; ctx.fill(q); };
  if (i >= 7) { ctx.save(); ctx.translate(100, 104); ctx.globalAlpha = .5; for (let a = 0; a < 16; a++) { ctx.rotate(Math.PI / 8); ctx.fillStyle = a % 2 ? c[0] : '#fff'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-7, -98); ctx.lineTo(7, -98); ctx.fill(); } ctx.restore(); }
  for (let w = wing; w >= 1; w--) for (const s of [1, -1]) { ctx.save(); ctx.translate(100, 112); ctx.scale(s, 1); ctx.rotate(-w * .16 + .1); P(`M44 ${10 - w * 3}C70 ${0 - w * 4} 86 ${-18 - w * 4} 92 ${-40 - w * 4}C96 ${-10 - w * 2} 84 ${18 - w} 46 ${30 - w}Z`, shade(c[1], .1 + w * .06), 6); ctx.restore(); }
  P('M100 16L164 40V100C164 146 134 172 100 188C66 172 36 146 36 100V40Z', g, 11); P('M100 32L150 51V100C150 137 127 158 100 172C73 158 50 137 50 100V51Z', shade(c[1], -.28), 5); ctx.save(); ctx.clip(new Path2D('M100 32L150 51V100C150 137 127 158 100 172C73 158 50 137 50 100V51Z')); ctx.globalAlpha = .16; ctx.fillStyle = '#fff'; for (let y = 0; y < 8; y++) for (let x = 0; x < 6; x++) if ((x + y) % 2) ctx.fillRect(50 + x * 18, 30 + y * 18, 18, 18); ctx.restore();
  ctx.save(); ctx.translate(50, 42); const ks = ['pawn', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'queen', 'king', 'amazon', 'dragon', 'gm']; if (LEFT.has(ks[i])) { ctx.translate(100, 0); ctx.scale(-1, 1); } draw(ctx, ART[ks[i]](), { m: shade(c[0], .25), d: c[1], l: '#ffffff' }, 8); ctx.restore();
  if (i >= 2) for (let k = 0; k < Math.min(3, (i >> 1)); k++) P(star(100 + (k - (Math.min(3, i >> 1) - 1) / 2) * 30, 182, 13), '#ffe27a', 5);
  ctx.restore();
}
// 작은 아이콘 (지폐·루비·금화·약초 등) SVG 문자열
const sv = (b, s = 40) => `<svg viewBox="0 0 ${s} ${s}" width="1em" height="1em" style="vertical-align:-.16em" stroke="${OUT}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">${b}</svg>`;
export const ICON = {
  bill: sv('<rect x="3" y="9" width="34" height="22" rx="4" fill="#6fd08c"/><rect x="7" y="13" width="26" height="14" rx="2" fill="#a6ecb8" stroke-width="1.4"/><circle cx="20" cy="20" r="5" fill="#3f9f60" stroke-width="1.6"/>'),
  ruby: sv('<path d="M11 6H29L37 16L20 36L3 16Z" fill="#ff4d6d"/><path d="M11 6L15 16L20 36L25 16L29 6M3 16H37" fill="none" stroke-width="1.6"/><path d="M11 6H20L15 16H3Z" fill="#ff93a6" stroke-width="1.4"/>'),
  gold: sv('<circle cx="20" cy="20" r="16" fill="#ffc93c"/><circle cx="20" cy="20" r="10.5" fill="#ffe08a" stroke-width="1.6"/><path d="M20 13L22.4 18L27.5 18.5L23.6 22L24.8 27L20 24.2L15.2 27L16.4 22L12.5 18.5L17.6 18Z" fill="#e39b12" stroke="none"/>'),
  herb: (c) => sv(`<path d="M20 37C20 28 20 20 20 14" fill="none"/><path d="M20 24C6 24 4 12 5 6C16 6 21 13 20 24Z" fill="${c}"/><path d="M20 29C33 29 36 18 35 11C25 12 20 18 20 29Z" fill="${shade(c, -.12)}"/>`),
  ore: (c) => sv(`<path d="M8 30L5 18L15 7L29 9L36 22L28 33Z" fill="${c}"/><path d="M15 7L18 19L5 18M18 19L28 33M18 19L29 9" fill="none" stroke-width="1.5"/>`),
  shop: sv('<path d="M6 16H34L31 35H9Z" fill="#c78a4e"/><path d="M4 16L8 6H32L36 16Z" fill="#ff6b6b"/><path d="M14 6L13 16M20 6V16M26 6L27 16" stroke-width="1.8"/><rect x="16" y="22" width="8" height="8" rx="2" fill="#ffcf4a"/>'),
  deck: sv('<rect x="5" y="9" width="18" height="26" rx="3" fill="#63b4ff" transform="rotate(-12 14 22)"/><rect x="15" y="6" width="19" height="28" rx="3" fill="#fff7e2" transform="rotate(6 24 20)"/><path d="M22 27H29C28 24 27 22 27 19A4 4 0 1 0 24 19C24 22 23 24 22 27Z" fill="#8f7bff" stroke-width="1.8"/>'),
  play: sv('<path d="M9 34H31C29 27 25 24 25 18A8.5 8.5 0 1 0 15 18C15 24 11 27 9 34Z" fill="#ffcf4a"/><rect x="7" y="31" width="26" height="6" rx="3" fill="#e0951c"/>'),
  tree: sv('<path d="M17 37C18 31 18 28 17 24L9 17L12 14L18 19V10H22V19L28 14L31 17L23 24C22 28 22 31 23 37Z" fill="#b9773f"/><circle cx="9" cy="14" r="6.500" fill="#5ed27a"/><circle cx="31" cy="14" r="6.500" fill="#5ed27a"/><circle cx="20" cy="8" r="7" fill="#7fe394"/>'),
  set: sv('<path d="M17 3H23L24 8L28 10L33 7L36 13L32 16V22L36 26L33 32L28 30L24 32L23 37H17L16 32L12 30L7 32L4 26L8 22V16L4 13L7 7L12 10L16 8Z" fill="#c3ccdb"/><circle cx="20" cy="20" r="6" fill="#4b4560"/>'),
  swords: sv('<path d="M6 34L26 10L34 5L31 14L10 35Z" fill="#dbe4f0"/><path d="M34 34L14 10L6 5L9 14L30 35Z" fill="#dbe4f0"/><path d="M6 26L14 34M34 26L26 34" stroke="#e0951c" stroke-width="4"/>'),
  hammer: sv('<path d="M8 36L22 18" stroke="#8f5a2b" stroke-width="6"/><path d="M14 10L22 4L36 18L30 25Z" fill="#dbe4f0"/>'),
  form: sv('<circle cx="20" cy="8" r="4.5" fill="#ffcf4a"/><circle cx="13" cy="20" r="4.5" fill="#63b4ff"/><circle cx="27" cy="20" r="4.5" fill="#63b4ff"/><circle cx="6" cy="32" r="4.5" fill="#63b4ff"/><circle cx="20" cy="32" r="4.5" fill="#63b4ff"/><circle cx="34" cy="32" r="4.5" fill="#63b4ff"/>'),
  target: sv('<circle cx="20" cy="20" r="14" fill="none" stroke="#ff5a5a" stroke-width="4"/><circle cx="20" cy="20" r="5" fill="#ff5a5a"/><path d="M20 2V10M20 30V38M2 20H10M30 20H38" stroke-width="3"/>'),
  door: sv('<path d="M5 36V8L22 3V37Z" fill="#b9773f"/><path d="M22 8H34V36H22" fill="none"/><circle cx="17" cy="21" r="2" fill="#ffcf4a"/><path d="M27 21H36M32 17L36 21L32 25" fill="none"/>'),
};
