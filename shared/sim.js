// 전투 엔진: 서버(온라인)와 브라우저(AI 대전)가 같은 코드를 쓴다
import { UNITS, UK, BUILDS, BK, ORES, HERBS, CORE_HP, OUTPOSTS, treeStats, statMul } from './data.js';
import { genMap } from './maps.js';
export const DT = 1 / 20;
const TAU = Math.PI * 2, hyp = Math.hypot;
const rngOf = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const BIG = 1e7;
export class Sim {
  constructor(o) {
    this.map = genMap(o.map); const m = this.map; this.W = m.W; this.H = m.H; this.n = m.n; this.N = m.W * m.H;
    this.rng = rngOf(o.seed || 1); this.t = 0; this.tick = 0; this.nid = 1; this.over = false; this.winner = -1;
    this.ter = Uint8Array.from(m.ter); this.bat = new Int32Array(this.N); this.B = new Map(); this.bl = []; this.U = new Map(); this.ul = []; this.proj = []; this.pools = []; this.later = [];
    this.perm = new Int8Array(this.N).fill(-1); this.spO = new Int8Array(this.N).fill(-1); this.spT = new Float32Array(this.N); this.terr = new Int8Array(this.N).fill(-1);
    this.ver = 1; this.terVer = 1; this.srcDirty = true; this.flows = new Map(); this.ev = []; this.order = 0; this.dyn = 0; this.bolts = [];
    this.hash = new Map();
    this.P = o.players.map((p, i) => {
      const T = treeStats(p.tree), bonus = p.bonus || {}, deck = {}; for (const c of p.deck) deck[c.k] = { lv: c.lv || 1, st: c.st || 1 };
      const hb = (bonus.herbs || [0, 0, 0, 0]).slice(); hb[0] += T.hStart; hb[3] += T.hGold || 0;
      return { i, name: p.name, bot: p.bot || null, deck, deckList: p.deck.map((c) => c.k), alive: true, place: 0, gold: 150 + (bonus.gold || 0) + T.sgold, ore: [0, 0, 0, 0, 0], auto: true, herb: hb, morale: (bonus.morale || 50) + T.smor, res: {}, uniq: {}, nextW: Math.round(100 * (1 - T.cheapW)), W0: Math.round(100 * (1 - T.cheapW)), atkT: 0, defT: 0,
        sq: [], cap: 20 + T.cap, T, nsq: 3 + T.sq,
        st: { kill: 0, lost: 0, raze: 0, gold: 0, cap: 0, dmg: 0, made: 0 }, minerRespawn: 0, farmRespawn: 0, color: p.color ?? i, league: p.league || 0 };
    });
    for (const p of this.P) for (let i = 0; i < 5; i++) p.sq.push({ f: 0, tb: 0, tx: -1, ty: -1, dest: -1 });
    m.cores.forEach((c, i) => { const b = this.addB('core', i, Math.floor(c.x), Math.floor(c.y), true); b.hp = b.max = CORE_HP[this.n] * (1 + this.P[i].T.core); this.P[i].core = b; this.P[i].home = c; this.addWorker(i, 'farmer'); this.addWorker(i, 'miner'); });
    this.ops = m.outposts.map((q, i) => ({ i, k: q.k, x: q.x, y: q.y, r: q.r, o: -1, by: -1, p: 0 }));
    for (const q of this.ops) for (const [k, dx, dy] of OUTPOSTS[q.k].b) { const b = this.addB(k, -1, Math.floor(q.x) + dx, Math.floor(q.y) + dy, true); if (b) b.op = q.i; }
    for (let i = 0; i < this.N; i++) { if (m.rub[i]) this.addB('rubble', -2, i % this.W, i / this.W | 0, true); if (m.brg[i]) this.addB('bridge', -2, i % this.W, i / this.W | 0, true); }
    this.reTerr();
  }
  idx(x, y) { x = x | 0; y = y | 0; return x < 0 || y < 0 || x >= this.W || y >= this.H ? -1 : y * this.W + x; }
  E(...a) { this.ev.push(a); }
  // ---------- 건축물 ----------
  addB(k, o, tx, ty, done) {
    const i = ty * this.W + tx, D = BUILDS[k]; if (tx < 0 || ty < 0 || tx >= this.W || ty >= this.H || this.bat[i]) return null;
    const bm = o >= 0 ? (1 + this.P[o].T.bhp) * (k === 'flag' ? 1 + this.P[o].T.fhp : 1) : 1, max = Math.round(D.hp * bm), b = { id: this.nid++, k, D, o, tx, ty, x: tx + .5, y: ty + .5, hp: done ? max : max * .2, max, bt: done ? 0 : D.t / (o >= 0 ? 1 + this.P[o].T.bspd : 1), cd: 0, stun: 0, op: -1, age: this.order++, isB: 1, rad: k === 'core' ? 1.5 : .5 };
    b.bt0 = b.bt; this.B.set(b.id, b); this.bl.push(b);
    if (k === 'core') { for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) this.bat[(ty + y) * this.W + tx + x] = b.id; } else this.bat[i] = b.id;
    this.ver++; if (k === 'flag' || k === 'core') this.srcDirty = true; return b;
  }
  delB(b) {
    if (!this.B.has(b.id)) return; this.B.delete(b.id); this.bl.splice(this.bl.indexOf(b), 1); b.dead = 1;
    for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const i = this.idx(b.tx + x, b.ty + y); if (i >= 0 && this.bat[i] === b.id) this.bat[i] = 0; }
    this.ver++; if (b.k === 'flag' || b.k === 'core') this.srcDirty = true;
  }
  flagR(o) { return 8 + this.P[o].T.flagR; }
  reTerr() {
    this.srcDirty = false; const S = [];
    for (const b of this.bl) { if (b.o < 0 || b.bt > 0) continue; if (b.k === 'core') S.push([b.x, b.y, 6, b.o, b.age, 1]); else if (b.k === 'flag') S.push([b.x, b.y, this.flagR(b.o), b.o, b.age, 0]); }
    for (const q of this.ops) if (q.o >= 0) S.push([q.x, q.y, q.r + 1, q.o, 1e6 + q.i, 0]);
    for (let y = 0; y < this.H; y++) for (let x = 0; x < this.W; x++) {
      let best = 1e9, o = -1, age = 0;
      for (const s of S) { const d = hyp(x + .5 - s[0], y + .5 - s[1]); if (d > s[2]) continue; const e = s[5] && d <= 4 ? -1 : d; if (e < best - 1e-6 || (Math.abs(e - best) < 1e-6 && s[4] < age)) { best = e; o = s[3]; age = s[4]; } }
      this.perm[y * this.W + x] = o;
    }
    this.terVer++; this.composeTerr();
  }
  composeTerr() { for (let i = 0; i < this.N; i++) this.terr[i] = this.spO[i] >= 0 && this.spT[i] > this.t ? this.spO[i] : this.perm[i]; }
  // ---------- 유닛 ----------
  addU(k, o, x, y, opt = {}) {
    const D = UNITS[k], c = this.P[o].deck[k] || opt.c || { lv: 1, st: 1 }, mul = D.c && D !== UNITS.farmer ? statMul(c.lv, c.st) : 1, barr = opt.noBar ? 0 : Math.min(3, this.cnt(o, 'barrack'));
    const max = D.hp * mul * (1 + .08 * barr) * (D.role ? 1 + this.P[o].T.hp : 1);
    const u = { id: this.nid++, k, D, o, x, y, hp: max, max, mul, st: c.st, cd: this.rng() * .4, ab: D.ab ? D.ab * (.35 + .3 * this.rng()) : 0, tg: null, ig: 0, sq: opt.sq || 0, face: this.P[o].home ? Math.atan2(this.P[o].home.uy, this.P[o].home.ux) : 0, stun: 0, slow: 0, inv: 0, burn: 0, burnO: -1, ice: 0, hid: k === 'ninja' ? 1 : 0, fresh: 1, lastA: -9, noslot: opt.noslot ? 1 : 0, rad: D.rad, aS: 1, kg: 0, fly: D.fly ? 1 : 0, stuck: 0, leap: null, first: 1 };
    this.U.set(u.id, u); this.ul.push(u); return u;
  }
  addWorker(o, k) { const c = this.P[o].home || this.map.cores[o]; const u = this.addU(k, o, c.x, c.y, { noBar: 1, noslot: 1 }); u.work = k === 'miner' ? 4 : 10; u.wt = u.work * (.2 + .3 * this.rng()); return u; }
  cnt(o, k) { let c = 0; for (const b of this.bl) if (b.o === o && b.k === k && b.bt <= 0) c++; return c; }
  army(o) { let c = 0; for (const u of this.ul) if (u.o === o && !u.noslot) c++; return c; }
  workers(o, k) { let c = 0; for (const u of this.ul) if (u.o === o && u.work && (!k || u.k === k)) c++; return c; }
  near(x, y, r, f) { const x0 = (x - r) >> 1, x1 = (x + r) >> 1, y0 = (y - r) >> 1, y1 = (y + r) >> 1; for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const a = this.hash.get(j * 1000 + i); if (a) for (const u of a) if (!u.dead && hyp(u.x - x, u.y - y) <= r + u.rad) f(u); } }
  morale(p, d) { if (d > 0) d *= 1 + p.T.mor; else d *= 1 - p.T.mloss; p.morale = Math.max(0, Math.min(100, p.morale + d)); }
  // ---------- 명령 ----------
  cmd(pi, c) {
    const p = this.P[pi]; if (!p || !p.alive || this.over) return false;
    switch (c.c) {
      case 'buy': { const D = UNITS[c.k]; if (!p.deck[c.k]) return false; let n = Math.max(1, Math.min(5, c.n | 0 || 1)), ok = 0; if (D.uniq) n = Math.min(n, 1); while (n-- > 0 && p.gold >= D.c) { if (D.uniq && p.uniq[c.k]) break; if (D.uniq) p.uniq[c.k] = 1; p.gold -= D.c; p.res[c.k] = (p.res[c.k] || 0) + 1; p.st.made++; ok++; } return ok; }
      case 'worker': { const k = c.k === 'miner' ? 'miner' : 'farmer'; if (k === 'miner' && !this.workers(pi, 'miner')) { this.addWorker(pi, k); return true; } if (this.workers(pi) >= 8 || p.gold < p.nextW) return false; p.gold -= p.nextW; p.nextW += 50 * (1 - p.T.cheapW) | 0; this.addWorker(pi, k); return true; }
      case 'deploy': return this.deploy(p, c);
      case 'form': { const s = p.sq[c.s | 0]; if (s) s.f = Math.max(0, Math.min(6, c.f | 0)); return true; }
      case 'order': { const list = c.s < 0 ? p.sq : [p.sq[c.s | 0]]; for (const s of list) { if (!s) continue; s.dest = -1; s.ord = (s.ord || 0) + 1; s.nx = 0; s.ax = null; if (c.b) { s.tb = c.b | 0; s.tx = -1; } else if (c.x >= 0) { s.tb = 0; s.tx = Math.max(.5, Math.min(this.W - .5, +c.x)); s.ty = Math.max(.5, Math.min(this.H - .5, +c.y)); } else { s.tb = 0; s.tx = -1; } } for (const u of this.ul) if (u.o === pi && !u.work && (c.s < 0 || u.sq === c.s)) { u.tg = null; u.ig = 0; } return true; }
      case 'build': return this.build(p, c.k, c.x | 0, c.y | 0);
      case 'herb': { const h = c.i | 0, H = HERBS[h]; if (!H || !p.herb[h]) return false; p.herb[h]--; const dur = 20 + p.T.hdur; if (h === 0 || h === 3) p.atkT = Math.max(p.atkT, this.t + dur); if (h === 1 || h === 3) p.defT = Math.max(p.defT, this.t + dur); if (h === 2) for (const u of this.ul) if (u.o === pi) u.hp = Math.min(u.max, u.hp + u.max * (.25 + p.T.hHeal)); this.morale(p, H.m + p.T.hMor); this.E('herb', pi, h); return true; }
      case 'ex': { const i = c.i | 0; if (i < 0) { let s = 0; for (let j = 0; j < 5; j++) s += this.sell(p, j, p.ore[j]); return s > 0; } return this.sell(p, i, c.n ? Math.min(c.n, p.ore[i]) : p.ore[i]) > 0; }
      case 'auto': p.auto = !!c.v; if (p.auto) for (let j = 0; j < 5; j++) this.sell(p, j, p.ore[j]); return true;
      case 'quit': this.eliminate(p, -1); return true;
    }
    return false;
  }
  sell(p, i, n) { if (n <= 0 || !ORES[i]) return 0; p.ore[i] -= n; let v = 0, u = ORES[i][2] * this.oreMul(p); const five = Math.floor(n / 5) * 5; v = five * u * (1.2 + p.T.bundle) + (n - five) * u; v = Math.round(v); p.gold += v; p.st.gold += v; this.E('gold', p.i, v); return v; }
  oreMul(p) { let m = 1 + p.T.ore; if (this.t >= 300) m *= 1.5; if (this.cnt(p.i, 'smelt')) m *= 1.15; if (this.map.special === 'market' && this.ops[0].o === p.i) m *= 1.1; return m; }
  canBuild(pi, k, x, y) {
    const D = BUILDS[k], i = this.idx(x, y); if (!D || !D.c || i < 0) return '자리 밖입니다'; if (this.terr[i] !== pi) return '내 영토가 아닙니다'; if (this.bat[i]) return '이미 건축물이 있습니다'; if ([1, 2, 6, 8, 10].includes(this.ter[i])) return '지을 수 없는 땅입니다';
    const h = this.P[pi].home; if (hyp(x + .5 - h.mx, y + .5 - h.my) < 1 || hyp(x + .5 - h.fx, y + .5 - h.fy) < 1) return '일터 자리입니다';
    if (D.max) { let c = 0; for (const b of this.bl) if (b.o === pi && b.k === k && b.op < 0) c++; if (c >= D.max) return '더 지을 수 없습니다'; } if (!D.flat) { let blk = 0; for (const u of this.ul) if (u.o !== pi && !u.fly && (u.x | 0) === x && (u.y | 0) === y) blk = 1; if (blk) return '적 기물이 있습니다'; } return '';
  }
  build(p, k, x, y) { const D = BUILDS[k]; if (!D || !D.c || p.gold < D.c || this.canBuild(p.i, k, x, y)) return false; const b = this.addB(k, p.i, x, y, false); if (!b) return false; p.gold -= D.c; this.E('bld', b.id, p.i); return true; }
  deploy(p, c) {
    const i = this.idx(c.x, c.y); if (i < 0 || this.terr[i] !== p.i || !this.walk(p.i, i)) return false; const s = Math.max(0, Math.min(p.nsq - 1, c.s | 0)); if (c.f != null) p.sq[s].f = Math.max(0, Math.min(6, c.f | 0));
    let room = p.cap - this.army(p.i), made = 0; const list = [];
    for (const k in c.list || {}) { if (!UNITS[k] || !p.res[k]) continue; let n = Math.min(c.list[k] | 0, p.res[k]); while (n-- > 0 && room > 0) { list.push(k); p.res[k]--; room--; } }
    list.sort((a, b) => (UNITS[a].role === 'front' ? 0 : 1) - (UNITS[b].role === 'front' ? 0 : 1));
    const fm = p.sq[s].f, fresh = !this.ul.some((u) => u.o === p.i && u.sq === s && !u.work && !u.dead); if (fm && fresh) { if (p.sq[s].tb || p.sq[s].tx >= 0) { p.sq[s].tb = 0; p.sq[s].tx = -1; } const rk = (k) => UNITS[k].role === 'front' ? 0 : UNITS[k].role === 'siege' || UNITS[k].role === 'raid' ? 1 : 2; list.sort((a, b) => rk(a) - rk(b)); } let hx = p.home.ux, hy = p.home.uy; { let bd = 1e9; for (const e of this.P) if (e.alive && e !== p) { const L = hyp(e.home.x - c.x, e.home.y - c.y); if (L < bd) { bd = L; hx = (e.home.x - c.x) / L; hy = (e.home.y - c.y) / L; } } }
    let q = 0, li = -1; for (const k of list) { let x, y, j; li++; if (fm && fresh) { const [fa, fb] = slot(fm, li, list.length); x = c.x + hx * fa - hy * fb; y = c.y + hy * fa + hx * fb; j = this.idx(x, y); } if (!(fm && fresh && j >= 0 && this.terr[j] === p.i && this.walk(p.i, j))) for (let tries = 0; tries < 40; tries++) { const r = .55 * Math.sqrt(q), a = q * 2.39996; q++; x = c.x + Math.cos(a) * r; y = c.y + Math.sin(a) * r; j = this.idx(x, y); if (j >= 0 && this.walk(p.i, j)) break; } if (j < 0 || !this.walk(p.i, j)) { x = c.x; y = c.y; }
      const u = this.addU(k, p.i, x, y, { sq: s }); made++; if (k === 'twin') { const v = this.addU(k, p.i, x + .5, y, { sq: s, noslot: 1 }); v.sib = u.id; u.sib = v.id; } this.E('spawn', u.id, k, x, y, p.i); }
    return made;
  }
  // ---------- 길찾기 ----------
  walk(o, i, fly) {
    const t = this.ter[i]; if (t === 1) return false; if (fly) return true; const id = this.bat[i]; let b = id ? this.B.get(id) : null;
    if (t === 2 && !(b && b.k === 'bridge')) return false; if ((t === 6 || t === 8 || t === 10) && this.dyn) return false; if (!b || b.D.flat) return true; if (b.k === 'rubble' || b.k === 'core') return false; if (b.o === o) return b.k !== 'wall'; return b.o === -1;
  }
  flow(o, ti) {
    const key = o * 100000 + ti; let f = this.flows.get(key); if (f && (f.ver === this.ver || this.t - f.t < .8)) { f.use = this.t; return f.d; }
    const N = this.N, W = this.W, d = f ? f.d : new Int32Array(N); d.fill(BIG); const B = 512, bk = Array.from({ length: B }, () => []); d[ti] = 0; bk[0].push(ti); let cur = 0, left = 1;
    const cost = (i) => { const t = this.ter[i]; if (t === 1) return -1; const id = this.bat[i], b = id ? this.B.get(id) : null; if (t === 2 && !(b && b.k === 'bridge')) return -1; if ((t === 6 || t === 8 || t === 10) && this.dyn) return -1; let c = t === 4 ? 8 : t === 9 ? 15 : t === 6 || t === 8 ? 14 : 10; if (!b || b.D.flat) return c; if (b.k === 'core') return i === ti || this.bat[ti] === b.id ? c : -1; if (b.o === o) return b.k === 'wall' ? -1 : c + 4; if (b.o === -1) return c + 4; return c + Math.min(300, b.hp * .25 | 0); };
    while (left > 0) {
      const q = bk[cur % B]; if (!q.length) { cur++; continue; } const i = q.pop(); left--; if (d[i] !== cur) continue; const x = i % W, y = i / W | 0;
      for (let k = 0; k < 8; k++) { const dx = DX[k], dy = DY[k], X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= this.H) continue; const j = Y * W + X; let c = cost(j); if (c < 0) continue; if (k > 3) { if (cost(y * W + X) < 0 || cost(Y * W + x) < 0) continue; const a = this.bat[y * W + X], e = this.bat[Y * W + x]; if ((a && !this.walk(o, y * W + X)) || (e && !this.walk(o, Y * W + x))) continue; c = c * 1.4 | 0; } const nd = cur + c; if (nd < d[j]) { d[j] = nd; bk[nd % B].push(j); left++; } }
    }
    this.flows.set(key, { d, ver: this.ver, t: this.t, use: this.t }); return d;
  }
  // 흐름을 따라 갈 다음 칸
  nextCell(u, d) { const x = u.x | 0, y = u.y | 0, W = this.W, i = y * W + x; let b = d[i], bi = -1; for (let k = 0; k < 8; k++) { const X = x + DX[k], Y = y + DY[k]; if (X < 0 || Y < 0 || X >= W || Y >= this.H) continue; const j = Y * W + X; if (d[j] >= b) continue; if (k > 3 && (!this.walk(u.o, y * W + X, u.fly) || !this.walk(u.o, Y * W + x, u.fly))) continue; b = d[j]; bi = j; } return bi; }
  // 곧장 갈 수 있는 길인지 (몸 너비까지 본다)
  los(o, x0, y0, x1, y1, fly, short = 0) {
    let dx = x1 - x0, dy = y1 - y0; const L = hyp(dx, dy) - short; if (L <= .1) return true; const D = hyp(dx, dy); dx /= D; dy /= D; const s0 = this.idx(x0, y0), px = -dy * .28, py = dx * .28, ok = (x, y) => { const i = this.idx(x, y); return i === s0 || (i >= 0 && this.walk(o, i, fly)); };
    for (let k = .2; ; k += .25) { const q = Math.min(k, L), x = x0 + dx * q, y = y0 + dy * q; if (!ok(x, y) || !ok(x + px, y + py) || !ok(x - px, y - py)) return false; if (q >= L) return true; }
  }
  // 다음에 향할 지점: 보이는 데까지 가장 먼 곳. 적 건축물이 막으면 b
  way(o, x, y, dest, gx, gy) {
    if (this.los(o, x, y, gx, gy)) return { x: gx, y: gy }; const d = this.flow(o, dest), W = this.W; let cx = x, cy = y; const T = [];
    for (let k = 0; k < 160; k++) { const c = this.nextCell({ x: cx, y: cy, o, fly: 0 }, d); if (c < 0) break; if (!this.walk(o, c)) { const b = this.B.get(this.bat[c]); if (!T.length || (T.length === 1 && hyp(cx - x, cy - y) < .45)) return { x, y, b }; break; } cx = (c % W) + .5; cy = (c / W | 0) + .5; T.push([cx, cy]); }
    let best = null; for (let k = T.length - 1; k >= 0; k -= k > 12 ? 2 : 1) if (k === 0 || this.los(o, x, y, T[k][0], T[k][1])) { best = { x: T[k][0], y: T[k][1] }; break; }
    return best;
  }
  // 목적지로 걷기. 막은 건축물을 돌려준다
  nav(u, dest, gx, gy, v, dt) {
    if (u.fly) { this.moveTo(u, gx - u.x, gy - u.y, v, dt); return null; }
    if (!u.wp || u.wpD !== dest || this.tick >= u.wpT || hyp(u.wp.x - u.x, u.wp.y - u.y) < .2) { u.wp = this.way(u.o, u.x, u.y, dest, gx, gy); u.wpD = dest; u.wpT = this.tick + 10 + u.id % 4; } const w = u.wp; if (!w) return null; if (w.b) { u.wp = null; return w.b; } this.moveTo(u, w.x - u.x, w.y - u.y, v, dt); return null;
  }
  moveTo(u, dx, dy, sp, dt) {
    const L = hyp(dx, dy); if (L < 1e-4) return; dx /= L; dy /= L; const st = Math.min(sp * dt, L); const nx = u.x + dx * st, ny = u.y + dy * st; { let k = Math.atan2(dy, dx) - u.face; k = Math.atan2(Math.sin(k), Math.cos(k)); u.face += Math.max(-.5, Math.min(.5, k * .35)); } u.mv = this.tick;
    this.tryPos(u, nx, ny);
  }
  tryPos(u, nx, ny) {
    nx = Math.max(.3, Math.min(this.W - .3, nx)); ny = Math.max(.3, Math.min(this.H - .3, ny)); const c = this.idx(u.x, u.y), j = this.idx(nx, ny);
    if (j === c || this.walk(u.o, j, u.fly)) { u.x = nx; u.y = ny; return true; } const a = this.idx(nx, u.y); if (a === c || this.walk(u.o, a, u.fly)) { u.x = nx; return true; } const b = this.idx(u.x, ny); if (b === c || this.walk(u.o, b, u.fly)) { u.y = ny; return true; } return false;
  }
  speed(u) { const p = this.P[u.o], s = p.sq[u.sq], t = this.ter[this.idx(u.x, u.y)]; let v = u.D.s * (1 + (p.morale - 50) * .003) * (1 + p.T.move); if (p.T.own && this.terr[this.idx(u.x, u.y)] === u.o) v *= 1 + p.T.own; if (s && !u.work) { const fm = 1 + p.T.form; if (s.f === 2) v *= .85; if (s.f === 5) v *= 1 + .2 * fm; } if (u.slow > this.t) v *= .7; if (!u.fly) { if (t === 4) v *= 1.35; if (t === 9) v *= .7; } return v; }
  // ---------- 피해 ----------
  // src: {o, u(있으면)}, opt: ranged, aoe, heavy, raw
  hit(src, tg, dmg, opt = {}) {
    if (!tg || tg.dead) return 0; const so = src.o; if (tg.o === so && !opt.any) return 0; const A = so >= 0 ? this.P[so] : null, u = src.u;
    if (A && A.atkT > this.t) dmg *= 1.15; if (u && A) { dmg *= 1 + A.T.atk; if (u.k === 'spray') dmg *= 1 + A.T.spD; } if (u && u.kg > this.t) dmg *= 1.2;
    if (tg.isB) {
      if (tg.D.flat && tg.k === 'bridge' && !opt.br) return 0; if (u) dmg *= u.D.bm; if (this.t > 300) dmg *= 1 + .15 * (this.t - 300) / 60; tg.hp -= dmg; tg.lastHit = this.t; this.E('h', tg.id, Math.round(dmg), opt.heavy ? 1 : 0); if (A) A.st.dmg += dmg; if (tg.k === 'core' && (!tg.warn || this.t - tg.warn > 12)) { tg.warn = this.t; this.E('alarm', tg.o, so); }
      if (tg.hp <= 0) this.razed(tg, so, u); return dmg;
    }
    if (tg.inv > this.t || tg.leap) return 0; const p = this.P[tg.o], s = p.sq[tg.sq], a = src.u || src; let front = true;
    if (a.x != null) { let df = Math.atan2(a.y - tg.y, a.x - tg.x) - tg.face; df = Math.abs(Math.atan2(Math.sin(df), Math.cos(df))); front = df < 1.15; }
    if (tg.work && opt.aoe) dmg *= .4; if (p.defT > this.t) dmg *= .85; if (tg.kg > this.t) dmg /= 1.2;
    const fm = 1 + p.T.form; if (s && !tg.work) { if (s.f === 1 && !front) dmg *= 1.1; if (s.f === 2 && front) dmg *= 1 - .15 * fm; if (s.f === 4 && opt.aoe) dmg *= 1 - .35 * fm; if (s.f === 5) dmg *= 1.1; }
    if (u && A) { const f2 = A.sq[u.sq]?.f, g2 = 1 + A.T.form; if (f2 === 3 && !front) dmg *= 1 + .2 * g2; if (f2 === 1 && u.fresh) dmg *= 1 + .2 * g2; }
    if (tg.k === 'shield' && opt.ranged && front) dmg *= .5; if (tg.k === 'mirror' && opt.ranged && u && !u.dead && !opt.ref) this.hit({ o: tg.o, u: null, x: tg.x, y: tg.y }, u, dmg * .35, { ref: 1 });
    tg.hp -= dmg; tg.lastHit = this.t; if (A) A.st.dmg += dmg; this.E('h', tg.id, Math.max(1, Math.round(dmg)), opt.heavy ? 1 : 0);
    if (u && u.k === 'thief' && !opt.aoe) { const g = Math.min(3, Math.max(0, p.gold)); p.gold -= g; A.gold += g; }
    if (tg.k === 'valk' && !tg.wing && tg.hp < tg.max * .3) { tg.wing = 1; tg.hp = Math.max(tg.hp, 0) + tg.max * .25; tg.inv = this.t + 2; tg.stun = 0; this.E('vwing', tg.id, tg.x, tg.y, tg.o); }
    if (tg.hp <= 0) this.kill(tg, so, u); return dmg;
  }
  kill(u, by, au) {
    if (u.dead) return;
    if (u.k === 'king' && !u.castled) { let r = null, bd = 1e9; for (const v of this.ul) if (v.o === u.o && v.k === 'rook' && !v.dead) { const d = hyp(v.x - u.x, v.y - u.y); if (d < bd) { bd = d; r = v; } } if (r) { u.castled = 1; u.hp = u.max * .3; u.inv = this.t + 3; const x = u.x, y = u.y; u.x = r.x; u.y = r.y; r.x = x; r.y = y; this.E('castle', u.id, r.id); return; } }
    u.dead = 1; const p = this.P[u.o]; this.E('die', u.id, u.x, u.y, u.o, u.k);
    if (!u.work && u.k !== 'decoy') { if (!u.noslot) p.st.lost++; this.morale(p, u.k === 'king' ? -20 : u.noslot ? 0 : -1); if (by >= 0) { const A = this.P[by]; A.st.kill++; this.morale(A, 1); if (au && au.k === 'alch') { A.gold += 6; this.E('gold', by, 6); } if (au && au.k === 'valk' && !au.dead) au.ab = Math.max(0, au.ab - 1); } }
    if (u.D.uniq) p.uniq[u.k] = 0;
    if (u.sib) { const v = this.U.get(u.sib); if (v && !v.dead) { v.solo = 1; if (v.noslot) { v.noslot = 0; } v.sib = 0; } }
    if (u.k === 'golem') for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, w = this.addU('pawn', u.o, u.x + Math.cos(a) * .8, u.y + Math.sin(a) * .8, { sq: u.sq, noslot: 1, noBar: 1, c: { lv: 1, st: 1 } }); if (!this.walk(w.o, this.idx(w.x, w.y))) { w.x = u.x; w.y = u.y; } this.E('spawn', w.id, 'pawn', w.x, w.y, u.o); }
    if (!u.work && u.k !== 'skel' && u.k !== 'decoy') for (const g of this.ul) if (g.k === 'grave' && !g.dead && hyp(g.x - u.x, g.y - u.y) < 5.5) { let c = 0; for (const s of this.ul) if (s.own === g.id && !s.dead) c++; if (c < 4) { const s = this.addU('skel', g.o, u.x, u.y, { sq: g.sq, noslot: 1, noBar: 1 }); s.own = g.id; s.hp = s.max = s.max * g.mul; s.mul = g.mul; this.E('spawn', s.id, 'skel', s.x, s.y, g.o); break; } }
    if (u.work) { if (!this.workers(u.o, u.k)) { if (u.k === 'miner') this.E('nominer', u.o); else p.farmRespawn = this.t + 15; } p.nextW = Math.max(p.W0, p.nextW - 50); }
  }
  razed(b, by, au) {
    if (b.dead) return; b.hp = 0; const ow = b.o; this.E('raze', b.id, b.k, b.x, b.y, ow); this.delB(b);
    if (b.k === 'bridge' || b.k === 'rubble') return;
    if (by >= 0 && ow >= 0) { const A = this.P[by]; if (b.k !== 'trap' && b.k !== 'wall') A.st.raze++; this.morale(A, b.k === 'wall' ? 1 : 5); if (au && au.k === 'pawn' && !au.dead && b.k !== 'trap') { const k = ['knight', 'bishop', 'rook'][this.rng() * 3 | 0], n = this.addU(k, au.o, au.x, au.y, { sq: au.sq, noslot: au.noslot, noBar: 1, c: this.P[au.o].deck.pawn || { lv: 1, st: 1 } }); au.dead = 1; this.E('promo', n.id, k, n.x, n.y, au.o); } }
    if (ow >= 0) { const p = this.P[ow]; this.morale(p, b.k === 'wall' ? -1 : -5); if (p.T.refund) p.gold += Math.round(b.D.c * p.T.refund); if (b.k === 'core') this.eliminate(p, by); }
  }
  eliminate(p, by) {
    if (!p.alive) return; p.alive = false; const left = this.P.filter((q) => q.alive); p.place = left.length + 1; const c = p.core; if (c && !c.dead) { this.E('raze', c.id, 'core', c.x, c.y, p.i); this.delB(c); }
    this.E('mate', p.i, by, p.home.x, p.home.y); if (by >= 0) this.P[by].st.cap++;
    for (const u of this.ul) if (u.o === p.i && !u.dead) { u.dead = 1; this.E('die', u.id, u.x, u.y, u.o, u.k); }
    const q = { i: this.ops.length, k: 'core', x: p.home.x, y: p.home.y, r: 3, o: -1, by: -1, p: 0 }; this.ops.push(q); for (const o of this.ops) if (o.o === p.i) o.o = -1;
    for (const b of this.bl.slice()) if (b.o === p.i) { if (b.k === 'trap' || b.k === 'flag') { this.delB(b); continue; } b.o = -1; if (b.op < 0) b.op = q.i; } this.ver++; this.srcDirty = true;
    for (let i = 0; i < this.N; i++) if (this.spO[i] === p.i) this.spO[i] = -1;
    if (left.length <= 1) { this.over = true; this.winner = left[0] ? left[0].i : -1; if (left[0]) left[0].place = 1; this.E('over', this.winner); }
  }
  aoe(src, x, y, r, dmg, opt = {}, f) { const hits = []; this.near(x, y, r, (u) => { if (u.o !== src.o && !u.leap) hits.push(u); }); for (const u of hits) { this.hit(src, u, dmg, { aoe: 1, ...opt }); if (f && !u.dead) f(u); } if (!opt.noB) for (const b of this.bl.slice()) if (b.o !== src.o && b.o >= 0 && hyp(b.x - x, b.y - y) < r + b.rad) this.hit(src, b, dmg, { aoe: 1, ...opt }); }
  line(src, x0, y0, a, L, w, dmg, opt = {}, f) { const cx = Math.cos(a), cy = Math.sin(a), hits = []; this.near(x0 + cx * L / 2, y0 + cy * L / 2, L / 2 + 1, (u) => { if (u.o === src.o || u.leap) return; const dx = u.x - x0, dy = u.y - y0, p = dx * cx + dy * cy; if (p < -.2 || p > L + .3) return; if (Math.abs(dx * cy - dy * cx) < w + u.rad) hits.push(u); }); for (const u of hits) { this.hit(src, u, dmg, opt); if (f && !u.dead) f(u); } for (const b of this.bl.slice()) if (b.o !== src.o && b.o >= 0) { const dx = b.x - x0, dy = b.y - y0, p = dx * cx + dy * cy; if (p > -.3 && p < L + b.rad && Math.abs(dx * cy - dy * cx) < w + b.rad) this.hit(src, b, dmg, opt); } }
  // ---------- 매 틱 ----------
  step() {
    if (this.over) return; const dt = DT; this.t += dt; this.tick++; const t = this.t;
    this.hash.clear(); for (const u of this.ul) { const k = (u.y >> 1) * 1000 + (u.x >> 1), a = this.hash.get(k); if (a) a.push(u); else this.hash.set(k, [u]); }
    this.special(dt);
    for (const p of this.P) { if (!p.alive) continue; const d = 50 - p.morale; p.morale += Math.sign(d) * Math.min(Math.abs(d), dt / 3); if (p.drum) p.morale = Math.max(40, p.morale); if (p.minerRespawn && t > p.minerRespawn) { p.minerRespawn = 0; if (!this.workers(p.i, 'miner')) this.addWorker(p.i, 'miner'); } if (p.farmRespawn && t > p.farmRespawn) { p.farmRespawn = 0; if (!this.workers(p.i, 'farmer')) this.addWorker(p.i, 'farmer'); } }
    if (this.tick % 10 === 0) this.slow05();
    this.squads();
    for (const u of this.ul.slice()) if (!u.dead) this.unit(u, dt);
    this.separate();
    for (const b of this.bl.slice()) this.bldg(b, dt);
    // 투사체
    for (let i = this.proj.length - 1; i >= 0; i--) { const q = this.proj[i]; q.t -= dt; if (q.t <= 0) { this.proj.splice(i, 1); q.f(); } }
    for (let i = this.pools.length - 1; i >= 0; i--) { const q = this.pools[i]; if (t > q.t) { this.pools.splice(i, 1); continue; } if (t > q.n) { q.n = t + .5; this.aoe(q.src, q.x, q.y, q.r, q.d * .5, { ranged: 0, noB: 0 }); } }
    this.outposts(dt);
    let any = 0; if (this.tick % 5 === 0) { for (let i = 0; i < this.N; i++) if (this.spO[i] >= 0 && this.spT[i] <= t) { this.spO[i] = -1; any = 1; } if (any || this.spDirty) { this.spDirty = 0; this.terVer++; this.composeTerr(); } }
    if (this.srcDirty) this.reTerr();
    for (let i = this.ul.length - 1; i >= 0; i--) if (this.ul[i].dead) { this.U.delete(this.ul[i].id); this.ul.splice(i, 1); }
    if (this.tick % 100 === 0) for (const [k, f] of this.flows) if (t - f.use > 5) this.flows.delete(k);
  }
  slow05() {
    const t = this.t; for (const p of this.P) p.drum = p.alive && this.cnt(p.i, 'drum') > 0;
    for (const u of this.ul) u.aS = 1;
    for (const u of this.ul) { if (u.k === 'horn') { this.near(u.x, u.y, 3, (v) => { if (v.o === u.o) v.aS = 1.12; }); if (t > (u.hn || 0)) { u.hn = t + 10; if (u.hn0) this.morale(this.P[u.o], 2); u.hn0 = 1; } } if (u.k === 'king') this.near(u.x, u.y, 4, (v) => { if (v.o === u.o) v.kg = t + .7; }); if (u.burn > t) { this.hit({ o: u.burnO, x: null }, u, u.burnD * .5, { ranged: 0 }); } if (u.fresh === 0 && t - u.lastA > 6) u.fresh = 1; }
    for (const b of this.bl) if (b.k === 'heal' && b.o >= 0 && b.bt <= 0) this.near(b.x, b.y, 4, (v) => { if (v.o === b.o) v.hp = Math.min(v.max, v.hp + v.max * .01); });
  }
  special(dt) {
    const s = this.map.special, t = this.t; if (!s) return;
    if (s === 'lava' || s === 'tide' || s === 'carousel') {
      const per = s === 'lava' ? 60 : s === 'tide' ? 60 : 40, on = s === 'lava' ? 14 : s === 'tide' ? 18 : 18, ph = t % per, d = t > per * .6 && ph > per - on ? 1 : 0; if (per - on - ph > 0 && per - on - ph < dt && t > per * .5) this.E('warn', s); if (d !== this.dyn) { this.dyn = d; this.ver++; this.E('dyn', d); } if (d && this.tick % 10 === 0) { const tt = s === 'lava' ? 6 : s === 'tide' ? 8 : 10; for (const u of this.ul) { if (u.fly) continue; const i = this.idx(u.x, u.y); if (this.ter[i] === tt) { if (tt !== 10) this.hit({ o: -1, x: null }, u, tt === 6 ? 40 : 14, { any: 1 }); let bx = 0, by = 0, bd = 1e9; for (let r = 1; r < 8 && bd > 1e8; r++) for (let a = 0; a < 16; a++) { const x = u.x + Math.cos(a / 16 * TAU) * r, y = u.y + Math.sin(a / 16 * TAU) * r, j = this.idx(x, y); if (j >= 0 && this.ter[j] !== tt && this.walk(u.o, j)) { bd = r; bx = x; by = y; break; } } if (bd < 1e8) { u.x += (bx - u.x) / bd * .9; u.y += (by - u.y) / bd * .9; } } } }
    }
    if (s === 'storm' && this.tick % 80 === 0 && t > 20) { for (let k = 0; k < 4; k++) { let x, y, c = 0; do { x = (this.rng() * this.W | 0) + .5; y = (this.rng() * this.H | 0) + .5; c++; } while (c < 20 && this.P.some((p) => p.alive && hyp(p.home.x - x, p.home.y - y) < 6)); this.E('mark', x, y); this.later.push([t + 1.6, x, y]); } }
    for (let i = this.later.length - 1; i >= 0; i--) { const [q, x, y] = this.later[i]; if (t >= q) { this.later.splice(i, 1); this.E('bolt', x, y); const hs = []; this.near(x, y, 1.2, (u) => hs.push(u)); for (const u of hs) { this.hit({ o: -1, x: null }, u, 90, { any: 1, aoe: 1, heavy: 1 }); u.stun = Math.max(u.stun, t + .6); } } }
  }
  // ---------- 부대 목적지 ----------
  squads() {
    if (this.tick % 5) return;
    for (const p of this.P) {
      if (!p.alive) continue;
      for (let s = 0; s < p.nsq; s++) {
        const q = p.sq[s], us = []; for (const u of this.ul) if (u.o === p.i && u.sq === s && !u.work && !u.dead) us.push(u); q.n = us.length; if (!us.length) { if (q.had) { q.had = 0; q.tb = 0; q.tx = -1; q.ax = null; q.ord = (q.ord || 0) + 1; } q.dest = -1; continue; } q.had = 1;
        let tb = q.tb ? this.B.get(q.tb) : null; if (q.tb && (!tb || tb.o === p.i || (tb.o < 0 && tb.k !== 'rubble' && tb.k !== 'bridge'))) { q.tb = 0; tb = null; }
        q.tbo = tb;
        if (tb) q.dest = tb.ty * this.W + tb.tx; else if (q.tx >= 0) { let i = this.idx(q.tx, q.ty); if (!this.walk(p.i, i)) { let bd = 1e9; for (let r = 1; r < 6 && bd > 1e8; r++) for (let a = 0; a < 16; a++) { const j = this.idx(q.tx + Math.cos(a / 16 * TAU) * r, q.ty + Math.sin(a / 16 * TAU) * r); if (j >= 0 && this.walk(p.i, j)) { bd = r; i = j; break; } } } q.dest = i; }
        else { // 가장 가까운 상대 코어
          let cx = 0, cy = 0; for (const u of us) { cx += u.x; cy += u.y; } cx /= us.length; cy /= us.length; let best = null, bd = 1e9; for (const e of this.P) { if (!e.alive || e === p) continue; const d = hyp(e.home.x - cx, e.home.y - cy) - (q.auto === e.i ? 4 : 0); if (d < bd) { bd = d; best = e; } } if (best) { q.auto = best.i; q.dest = best.core.ty * this.W + best.core.tx; } else q.dest = -1;
        }
        if (q.dest < 0) continue; if (tb || q.tx < 0) { q.gx = (q.dest % this.W) + .5; q.gy = (q.dest / this.W | 0) + .5; } else if (this.idx(q.tx, q.ty) === q.dest) { q.gx = q.tx; q.gy = q.ty; } else { q.gx = (q.dest % this.W) + .5; q.gy = (q.dest / this.W | 0) + .5; }
        // 도착해서 설 자리: 가까운 기물부터 안쪽, 한 번 정하면 안 바꾼다
        if (q.tx >= 0) { const nw = us.filter((u) => u.so !== q.ord); if (nw.length) { nw.sort((a, b) => hyp(a.x - q.gx, a.y - q.gy) - hyp(b.x - q.gx, b.y - q.gy)); for (const u of nw) { u.so = q.ord; u.arr = -1; u.wt2 = 0; const i = q.nx = (q.nx || 0) + 1, r = .68 * Math.sqrt(i - 1), A = i * 2.39996, x = q.gx + Math.cos(A) * r, y = q.gy + Math.sin(A) * r; if (i > 1 && this.los(p.i, q.gx, q.gy, x, y, u.fly)) { u.px = x; u.py = y; } else { u.px = q.gx; u.py = q.gy; } } } }
        if (q.f) this.march(p, q, us); else q.ax = null;
      }
    }
  }
  // 진법 행군: 부대원마다 목적지의 자기 자리를 향해 같은 속도로 곧장 걷는다
  march(p, q, us) {
    const M = us.filter((u) => !u.fly && (u.k !== 'boom' && u.k !== 'thief' || q.tx >= 0 || q.tbo)); if (!M.length) { q.ax = null; return; } const sig = q.f + ':' + M.map((u) => u.id).join(); if (q.sig !== sig) { q.sig = sig; const rk = (u) => u.D.role === 'front' ? 0 : u.D.role === 'siege' || u.D.role === 'raid' ? 1 : 2; M.slice().sort((a, b) => rk(a) - rk(b) || a.id - b.id).forEach((u, i) => { const [a, b] = slot(q.f, i, M.length); u.fa = a; u.fb = b; }); }
    let x = 0, y = 0; for (const u of M) { x += u.x; y += u.y; } x /= M.length; y /= M.length; const key = q.ord + ':' + q.dest; if (q.hk !== key) { const dx = q.gx - x, dy = q.gy - y, L = hyp(dx, dy); if (L > 1 || q.fx == null) { q.fx = L ? dx / L : 1; q.fy = L ? dy / L : 0; } q.hk = key; } q.ax = x; q.ay = y; let sp = 9; for (const u of M) { u.fq = this.tick; if (hyp(u.x - x, u.y - y) < 7) sp = Math.min(sp, this.speed(u)); } q.sp = sp;
  }
  hiddenTo(u, o) { // 숨은 기물인지 (상대가 볼 수 없는지)
    if (u.o === o) return false; if (u.hid && !u.seen) return true; if (this.ter[this.idx(u.x, u.y)] === 3 && this.t - u.lastA > 1.2 && !u.seen) return true; return false;
  }
  targetable(u, v) { if (v.dead || v.leap || v.inv > this.t + .2) return false; if (u.D.r <= 1.5 && v.fly && !u.fly && !(v.ground > this.t)) return false; return true; }
  acquire(u) {
    const p = this.P[u.o], s = p.sq[u.sq], rng = this.range(u); let ag = Math.max(4.2, rng + 1.4); const moving = s.tx >= 0 && !s.tbo && u.arr !== s.ord, hold = s.tx >= 0 && !s.tbo && !moving, melee = u.D.r <= 2 && !u.fly; if (moving) { u.tg = null; return; } if (s.tbo) ag = Math.max(2.4, rng); if (moving) ag = Math.max(1.8, rng); let best = null, bd = 1e9; const bang = u.k === 'boom';
    if (bang && moving) { u.tg = null; return; } if (bang) { let b0 = null, bb = 1e9; for (const b of this.bl) { if (b.o === u.o || b.o < 0 || b.k === 'trap') continue; const d = hyp(b.x - u.x, b.y - u.y) - (b === s.tbo ? 100 : 0); if (d < bb) { bb = d; b0 = b; } } u.tg = b0; return; }
    if (u.k === 'thief') { if (s.tx >= 0 || s.tbo) u.prey = null; } if (u.k === 'thief' && !(s.tx >= 0 || s.tbo)) { let b0 = null, bb = 1e9; for (const v of this.ul) if (v.work && v.o !== u.o && !v.dead) { const d = hyp(v.x - u.x, v.y - u.y); if (d < bb) { bb = d; b0 = v; } } if (b0) u.prey = b0; else u.prey = null; if (b0 && bb < 5) { u.tg = b0; return; } ag = 2; }
    this.near(u.x, u.y, ag, (v) => { if (v.o === u.o || !this.targetable(u, v)) return; let d = hyp(v.x - u.x, v.y - u.y); if (v.id === u.ig) return; const hd = (v.hid || this.ter[this.idx(v.x, v.y)] === 3 && this.t - v.lastA > 1.2); if (hd) { if (d > 1.9) return; } if (v.work && u.k !== 'thief') return; if (hold && hyp(v.x - u.px, v.y - u.py) > 6.5) return; if (melee && d > 1.4 && !this.los(u.o, u.x, u.y, v.x, v.y, 0, .3)) return; if (v === u.tg) d -= 1; if (v.k === 'golem' || v.k === 'decoy') d -= 3; if (u.D.r > 2 && v.hp < v.max * .4) d -= .5; if (d < bd) { bd = d; best = v; } });
    let bb = null, b2 = 1e9; const br = s.tbo ? 1.6 : Math.max(3, rng + .6); if (!moving) for (const b of this.bl) { if (b.o === u.o || b.o < 0 || b.k === 'trap' || b.id === u.ig) continue; let d = hyp(b.x - u.x, b.y - u.y) - b.rad; if (d > Math.max(br, rng + .4)) continue; if (melee && d > 1 && !this.los(u.o, u.x, u.y, b.x, b.y, 0, b.rad + .5)) continue; if (b === u.tg) d -= 1; if (b === s.tbo) d -= 4; else if (s.tbo && b.k !== 'tower' && b.k !== 'gun') continue; if (b.k === 'tower' || b.k === 'gun') d -= 1; if (b.k === 'core') d -= .5; if (b.k === 'wall' || b.k === 'gate') d += 3; if (d < b2) { b2 = d; bb = b; } }
    const obj = s.tbo && (s.tbo.k === 'rubble' || s.tbo.k === 'bridge') && hyp(s.tbo.x - u.x, s.tbo.y - u.y) < rng + 1 ? s.tbo : null;
    if (obj) bb = obj;
    if (best && bb && u.D.role === 'siege' && b2 < rng + .5 && bd > 1.6) u.tg = bb; else u.tg = best || bb || null;
  }
  range(u) { let r = u.D.r; if (r > 2) { const p = this.P[u.o]; if (p.sq[u.sq].f === 6) r += .5; if (this.ter[this.idx(u.x, u.y)] === 5) r += 1; } return r; }
  reach(u, tg) { const d = hyp(tg.x - u.x, tg.y - u.y); return d <= (u.D.r <= 1.5 ? u.D.r * .55 + u.rad : this.range(u)) + tg.rad; }
  unit(u, dt) {
    const t = this.t; u.x0 = u.x; u.y0 = u.y;
    if (u.leap) { const L = u.leap; L.t += dt; const k = Math.min(1, L.t / L.T); u.x = L.x0 + (L.x1 - L.x0) * k; u.y = L.y0 + (L.y1 - L.y0) * k; if (k >= 1) { u.leap = null; L.f && L.f(); } return; }
    if (u.work) return this.worker(u, dt);
    if (u.stun > t) return; if (u.k === 'decoy') { if (t > u.ttl) this.kill(u, -1); return; }
    if ((this.tick + u.id) % 6 === 0) { const tg = u.tg; const keep = tg && !tg.dead && !tg.isB && tg.o !== u.o && this.targetable(u, tg) && hyp(tg.x - u.x, tg.y - u.y) < this.range(u) + 1.5 && !(this.P[u.o].sq[u.sq].tx >= 0 && u.arr !== this.P[u.o].sq[u.sq].ord) && (this.reach(u, tg) || (this.tick + u.id) % 24); if (!keep) this.acquire(u); if (u.hid && t - u.lastA < 9) { u.hid = 0; } u.seen = 0; }
    if (u.ab > 0) u.ab -= dt * (1 + this.P[u.o].T.abcd); if (u.cd > 0) u.cd -= dt * u.aS * (1 + (this.P[u.o].morale - 50) * .003) * (u.solo ? 1.6 : 1);
    this.support(u, dt);
    let tg = u.tg; if (tg && (tg.dead || tg.o === u.o || (tg.isB && tg.o === -1))) tg = u.tg = null; if (u.ig && t > u.igT) u.ig = 0;
    if (tg && UNITS[u.k].ab && u.ab <= 0 && this.ability(u, tg)) return;
    if (tg && this.reach(u, tg)) {
      u.face = Math.atan2(tg.y - u.y, tg.x - u.x); u.stuck = 0;
      if (u.cd <= 0) { if (u.k === 'cannon' && !this.cannonOK(u, tg)) { u.wait = (u.wait || 0) + dt; return; } this.attack(u, tg); u.cd = u.D.iv; } else if (u.k === 'sling' && !tg.isB && hyp(tg.x - u.x, tg.y - u.y) < 1.5 && u.cd > .2) { const f = u.face; this.moveTo(u, u.x - tg.x, u.y - tg.y, this.speed(u) * .7, dt); u.face = f; }
      if (u.k === 'spray') this.paint(u); return;
    }
    const sp = this.speed(u);
    if (tg && !(tg.isB && hyp(tg.x - u.x, tg.y - u.y) > 4)) { // 쫓기
      const ox = u.x, oy = u.y; this.moveTo(u, tg.x - u.x, tg.y - u.y, sp, dt); if (hyp(u.x - ox, u.y - oy) < sp * dt * .3) { u.stuck += dt; if (u.stuck > .7) { u.stuck = 0; u.ig = tg.id; u.igT = t + 2.5; u.tg = null; } } else u.stuck = Math.max(0, u.stuck - dt); if (u.k === 'spray') this.paint(u); return;
    }
    // 부대 이동
    const q = this.P[u.o].sq[u.sq]; let dest = q.dest; if (u.k === 'boom' && tg) dest = tg.ty * this.W + tg.tx; if (u.k === 'thief' && u.prey && !u.prey.dead) dest = this.idx(this.P[u.prey.o].home.x - this.P[u.prey.o].home.ux * 2.2, this.P[u.prey.o].home.y - this.P[u.prey.o].home.uy * 2.2);
    if (dest < 0) return; const own = dest !== q.dest; let gx = own ? (dest % this.W) + .5 : q.gx ?? (dest % this.W) + .5, gy = own ? (dest / this.W | 0) + .5 : q.gy ?? (dest / this.W | 0) + .5, v = sp, form = !own && q.f && q.ax != null && q.fx != null && u.fa != null && this.tick - u.fq < 8;
    if (form) { // 진법 자리로 곧장
      const back = q.tx >= 0 && !q.tbo ? 0 : 3.2, bx = gx - q.fx * back, by = gy - q.fy * back; let x = bx + q.fx * u.fa - q.fy * u.fb, y = by + q.fy * u.fa + q.fx * u.fb; if (!this.los(u.o, bx, by, x, y)) { x = bx; y = by; } const D = hyp(x - u.x, y - u.y); if (hyp(u.x - q.ax, u.y - q.ay) < 7) v = Math.min(sp, q.sp);
      if (!back) { if (D < .25 || (u.arr === q.ord && D < 1.4) || (D < 2.2 && this.slowed(u, dt, v))) { u.arr = q.ord; return; } } else if (D < .7 || (gx - u.x) * q.fx + (gy - u.y) * q.fy < back + u.fa) { x = gx; y = gy; }
      const b = this.nav(u, dest, x, y, v, dt); if (b && b.o !== u.o) { u.tg = b; u.ig = 0; return; }
    } else {
      if (!own && q.tx >= 0 && !q.tbo && u.so === q.ord) { gx = u.px; gy = u.py; const D = hyp(gx - u.x, gy - u.y); if (D < .25 || (u.arr === q.ord && D < 1.4) || (D < 2.2 && this.slowed(u, dt, v))) { u.arr = q.ord; return; } if (D > 3) u.wt2 = 0; }
      const b = this.nav(u, dest, gx, gy, v, dt); if (b && b.o !== u.o) { u.tg = b; u.ig = 0; return; }
    }
    if (u.k === 'spray') this.paint(u);
  }
  // 거의 못 움직이고 있으면(자리가 꽉 참) 참
  slowed(u, dt, v) { const d = hyp(u.x - (u.lx ?? u.x), u.y - (u.ly ?? u.y)); u.lx = u.x; u.ly = u.y; u.wt2 = d < v * dt * .35 ? (u.wt2 || 0) + dt : Math.max(0, (u.wt2 || 0) - dt * .5); return u.wt2 > .45; }
  worker(u, dt) {
    const p = this.P[u.o], h = p.home; if (u.stun > this.t) return; let sp = 1; if (u.k === 'miner') sp = (1 + .25 * Math.min(4, this.drills(u.o))) * (1 + p.T.mspd); else sp = (1 + .25 * Math.min(4, this.fields(u.o))) * (1 + p.T.fspd) * (this.map.special === 'oasis' ? 1.25 : 1);
    u.wt += dt * sp; if (u.wt >= u.work) { u.wt -= u.work; if (u.k === 'miner') this.mine(p, u); else this.farm(p, u); }
    const k = u.wt / u.work, sx = (u.id % 5 - 2) * .35, X = (u.k === 'miner' ? h.mx : h.fx) + sx, Y = (u.k === 'miner' ? h.my : h.fy) + (u.id % 3 - 1) * .3, L = hyp(X - h.x, Y - h.y) || 1, cx = h.x + (X - h.x) / L * 1.8, cy = h.y + (Y - h.y) / L * 1.8; let f = k < .18 ? k / .18 : k < .82 ? 1 : (1 - k) / .18; const nx = cx + (X - cx) * f, ny = cy + (Y - cy) * f; if (hyp(nx - u.x, ny - u.y) > .01) u.mv = this.tick; u.x = nx; u.y = ny; u.dig = k >= .18 && k < .82 ? 1 : 0; u.load = k >= .82 ? 1 : 0;
  }
  drills(o) { return this._c(o, 'drill'); } fields(o) { return this._c(o, 'field'); }
  _c(o, k) { const key = k + o; if (!this._cc || this._cv !== this.ver || this.tick - this._ct > 10) { this._cc = {}; this._cv = this.ver; this._ct = this.tick; } if (this._cc[key] == null) this._cc[key] = this.cnt(o, k); return this._cc[key]; }
  mine(p, u) {
    let w = ORES.map((o) => o[1]); if (this.map.special === 'crystal') { w[2] *= 1.5; w[3] *= 1.5; w[4] *= 1.5; } w[2] *= 1 + p.T.silver; w[3] *= 1 + p.T.rare; w[4] *= 1 + p.T.rare; let r = this.rng() * w.reduce((a, b) => a + b), i = 0; while ((r -= w[i]) > 0 && i < 4) i++; if (i === 0 && this.t > 120 && this.ops.some((q) => q.k === 'mine' && q.o === p.i)) i = 1; p.ore[i]++; this.E('ore', p.i, i, u.id); if (p.auto) this.sell(p, i, p.ore[i]);
  }
  farm(p, u) { const w = HERBS.map((h) => h.p); w[3] *= 1 + p.T.goldH; let r = this.rng() * w.reduce((a, b) => a + b), i = 0; while ((r -= w[i]) > 0 && i < 3) i++; p.herb[i] = Math.min(10, p.herb[i] + 1); this.E('crop', p.i, i, u.id); }
  separate() {
    for (const u of this.ul) { if (u.work || u.leap || u.dead) continue; let px = 0, py = 0; this.near(u.x, u.y, u.rad + .4, (v) => { if (v === u || v.work || v.leap || v.fly !== u.fly) return; let dx = u.x - v.x, dy = u.y - v.y, d = hyp(dx, dy), m = u.rad + v.rad; if (d >= m * .93) return; if (d < .01) { dx = Math.cos(u.id); dy = Math.sin(u.id); d = 1; } const k = (m - d) / m * (v.rad / (u.rad + v.rad)) * (v.o === u.o ? .5 : .7); px += dx / d * k; py += dy / d * k; }); if (px || py) { const L = hyp(px, py), m = Math.min(.07, L * .6); this.tryPos(u, u.x + px / L * m, u.y + py / L * m); } }
    // 함정
    if (this.tick % 4 === 0) for (const b of this.bl.slice()) if (b.k === 'trap' && b.bt <= 0 && b.o >= 0) { let v = null; this.near(b.x, b.y, .25, (u) => { if (u.o !== b.o && !u.fly && !u.work) v = u; }); if (v) { this.E('trap', b.x, b.y); this.delB(b); this.hit({ o: b.o, x: b.x, y: b.y }, v, 120 * (1 + this.P[b.o].T.trap), { heavy: 1 }); v.stun = Math.max(v.stun, this.t + 1.5); } }
  }
  paint(u) {
    if (this.tick % 8) return; const p = this.P[u.o], f = u.face, dur = 12 + p.T.spT; let ch = 0; for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { const X = u.x + x, Y = u.y + y, i = this.idx(X, Y); if (i < 0) continue; const cx = (i % this.W) + .5 - u.x, cy = (i / this.W | 0) + .5 - u.y, d = hyp(cx, cy); if (d > 3) continue; if (d > .8 && Math.cos(Math.atan2(cy, cx) - f) < .6) continue; if (this.perm[i] === u.o || this.ter[i] === 1) continue; if (this.P.some((q) => q.alive && q.i !== u.o && hyp(q.home.x - X, q.home.y - Y) < 4)) continue; if (this.spO[i] !== u.o || this.spT[i] < this.t) ch = 1; this.spO[i] = u.o; this.spT[i] = this.t + dur; } if (ch) { this.spDirty = 1; this.E('paint', u.id, f); } else if (this.tick % 24 === 0) this.E('paint', u.id, f);
  }
  support(u, dt) {
    if (u.k === 'wood' && this.tick % 10 === 0) { let best = null, bd = 2.6; for (const b of this.bl) if (b.o === u.o && b.hp < b.max && b.bt <= 0) { const d = hyp(b.x - u.x, b.y - u.y) - b.rad; if (d < bd) { bd = d; best = b; } } if (!best) this.near(u.x, u.y, 2.4, (v) => { if (v.o === u.o && v.k === 'rook' && v.hp < v.max) best = v; }); if (best) { best.hp = Math.min(best.max, best.hp + 10 * u.mul); this.E('fix', best.id, u.id); } }
    if (u.k === 'bishop' && u.ab <= 0) { let best = null, w = .85; this.near(u.x, u.y, 6, (v) => { if (v.o === u.o && !v.work && v.hp / v.max < w) { w = v.hp / v.max; best = v; } }); if (best) { best.hp = Math.min(best.max, best.hp + 80 * u.mul); u.ab = 8; this.E('healfx', best.id, u.id); } }
    if (u.k === 'mirror' && u.ab <= 0 && this.t - u.lastA < 2) { u.ab = 8; const a = u.face + (this.rng() < .5 ? 1 : -1), v = this.addU('decoy', u.o, u.x + Math.cos(a) * .9, u.y + Math.sin(a) * .9, { sq: u.sq, noslot: 1, noBar: 1 }); v.ttl = this.t + 8; if (!this.walk(v.o, this.idx(v.x, v.y))) { v.x = u.x; v.y = u.y; } this.E('spawn', v.id, 'decoy', v.x, v.y, u.o); }
    if (u.k === 'gm' && u.ab <= 0) { let foe = 0; this.near(u.x, u.y, 6, (v) => { if (v.o !== u.o) foe++; }); if (foe) { u.ab = 15; this.E('gm', u.id, u.x, u.y); this.near(u.x, u.y, 4, (v) => { if (v.o === u.o && !v.work) { v.inv = this.t + 2; if (v.k !== 'gm' && v.D.ab) v.ab = 0; } }); } }
  }
  cannonOK(u, tg) { const dx = tg.x - u.x, dy = tg.y - u.y, L = hyp(dx, dy); if (L < 1.6) return false; const cx = dx / L, cy = dy / L; let ok = false; this.near(u.x + dx / 2, u.y + dy / 2, L / 2 + .5, (v) => { if (v === u || v === tg || v.work) return; const p = (v.x - u.x) * cx + (v.y - u.y) * cy; if (p > .3 && p < L - .4 && Math.abs((v.x - u.x) * cy - (v.y - u.y) * cx) < .8) ok = true; }); if (!ok) for (let s = .6; s < L - .6; s += .5) { const i = this.idx(u.x + cx * s, u.y + cy * s); if (i >= 0 && (this.ter[i] === 1 || (this.bat[i] && this.bat[i] !== tg.id))) { ok = true; break; } } return ok; }
  // ---------- 공격 ----------
  attack(u, tg) {
    const D = u.D, t = this.t; let dmg = D.dps * D.iv * u.mul, src = { o: u.o, u }; u.lastA = t; let heavy = dmg > 45 ? 1 : 0; if (u.k === 'boom') { this.E('boom', u.x, u.y, 1.5); const d = D.dps * u.mul; u.dead = 1; this.E('die', u.id, u.x, u.y, u.o, u.k); this.P[u.o].st.lost++; this.aoe(src, u.x, u.y, 1.5, d, { heavy: 1 }); return; }
    if (u.hid || (u.k === 'ninja' && u.first)) { dmg *= 3; heavy = 1; u.hid = 0; u.first = 0; this.E('crit', tg.id); }
    if (u.k === 'griff' || u.k === 'valk') u.ground = t + .6;
    if (D.shot) {
      const L = hyp(tg.x - u.x, tg.y - u.y);
      if (u.k === 'bishop') { this.E('ray', u.x, u.y, u.face, this.range(u), u.o); this.line(src, u.x, u.y, u.face, this.range(u), .25, dmg, { ranged: 1 }); u.fresh = 0; return; }
      const T = L / (u.k === 'cannon' ? 8 : 11); this.E('shot', u.id, tg.id, D.shot, T); const x = tg.x, y = tg.y;
      this.proj.push({ t: T, f: () => {
        const X = tg.dead ? x : tg.x, Y = tg.dead ? y : tg.y;
        if (u.k === 'cannon') { this.E('boom', X, Y, 1.2); this.aoe(src, X, Y, 1.5, dmg, { ranged: 1, heavy: 1 }); return; }
        if (u.k === 'alch') { this.pools.push({ src, x: X, y: Y, r: 1.2, t: this.t + 3, n: this.t, d: D.dps * .55 * u.mul }); this.E('pool', X, Y, 1.2); this.hit(src, tg, dmg * .5, { ranged: 1 }); return; }
        this.hit(src, tg, dmg, { ranged: 1, heavy });
        if (u.k === 'ice' && !tg.isB && !tg.dead) { tg.slow = this.t + 2; tg.ice++; if (tg.ice >= 5) { tg.ice = 0; tg.stun = Math.max(tg.stun, this.t + 1.5); tg.frz = this.t + 1.5; this.E('freeze', tg.id); } }
      } }); u.fresh = 0; return;
    }
    this.E('atk', u.id, tg.id);
    if (u.k === 'spray') { const f = u.face; this.near(u.x, u.y, 1.7, (v) => { if (v.o !== u.o && v !== tg && Math.cos(Math.atan2(v.y - u.y, v.x - u.x) - f) > .45) this.hit(src, v, dmg * .7, { aoe: 1 }); }); this.hit(src, tg, dmg); }
    else if (u.k === 'spear') { let v2 = null; this.near(u.x, u.y, 2, (v) => { if (v.o !== u.o && v !== tg && this.targetable(u, v) && Math.cos(Math.atan2(v.y - u.y, v.x - u.x) - u.face) > .2) v2 = v; }); this.hit(src, tg, dmg); if (v2) this.hit(src, v2, dmg); }
    else if (u.k === 'griff') { this.hit(src, tg, dmg, { heavy: 1 }); }
    else this.hit(src, tg, dmg, { heavy });
    u.fresh = 0;
  }
  doLeap(u, x, y, T, f) { const i = this.idx(x, y); if (i < 0 || !this.walk(u.o, i, u.fly)) { let ok = 0; for (let a = 0; a < 12 && !ok; a++) { const X = x + Math.cos(a / 12 * TAU) * .9, Y = y + Math.sin(a / 12 * TAU) * .9, j = this.idx(X, Y); if (j >= 0 && this.walk(u.o, j)) { x = X; y = Y; ok = 1; } } if (!ok) return false; } u.leap = { x0: u.x, y0: u.y, x1: x, y1: y, t: 0, T, f }; this.E('leap', u.id, x, y, T); return true; }
  ability(u, tg) {
    const t = this.t, d = hyp(tg.x - u.x, tg.y - u.y), src = { o: u.o, u }, M = u.mul;
    switch (u.k) {
      case 'checker': { if (tg.isB || d > 2) return false; u.ab = 8; let n = 0; const used = new Set(); const hop = (v) => { const a = Math.atan2(v.y - u.y, v.x - u.x), x = v.x + Math.cos(a) * .95, y = v.y + Math.sin(a) * .95; used.add(v.id); if (!this.doLeap(u, x, y, .3, () => { this.hit(src, v, 40 * M, { heavy: 1 }); this.E('slam', u.x, u.y, .6); if (++n < 3) { let w = null; this.near(u.x, u.y, 2.2, (z) => { if (z.o !== u.o && !z.dead && !used.has(z.id) && !z.fly) w = z; }); if (w) hop(w); } })) return false; return true; }; return hop(tg); }
      case 'knight': { if (d < 1.2 || d > 4.6) return false; const a = Math.atan2(tg.y - u.y, tg.x - u.x); const r = tg.rad + .5; if (!this.doLeap(u, tg.x - Math.cos(a) * r, tg.y - Math.sin(a) * r, .42, () => { this.E('slam', u.x, u.y, 1.3); this.aoe(src, u.x, u.y, 1.3, 60 * M, { heavy: 1 }, (v) => { v.stun = Math.max(v.stun, this.t + .6); }); })) return false; u.ab = 6; u.lastA = t; return true; }
      case 'amazon': { if (d > 4.6) return false; const a = Math.atan2(tg.y - u.y, tg.x - u.x), r = tg.rad + .5; if (!this.doLeap(u, tg.x - Math.cos(a) * r, tg.y - Math.sin(a) * r, .36, () => { this.E('slash8', u.x, u.y, 2, u.o); this.aoe(src, u.x, u.y, 2, 170 * M, { heavy: 1 }); })) return false; u.ab = 7; u.lastA = t; return true; }
      case 'rook': { if (d < 1.4 || d > 6) return false; const a = Math.atan2(tg.y - u.y, tg.x - u.x); let L = 0; while (L < d - tg.rad - u.rad) { const i = this.idx(u.x + Math.cos(a) * (L + .25), u.y + Math.sin(a) * (L + .25)); if (i < 0 || !this.walk(u.o, i)) break; L += .25; } if (L < 1) return false; u.ab = 10; u.lastA = t; const x0 = u.x, y0 = u.y; this.E('dash', u.id, a, L); this.doLeap(u, u.x + Math.cos(a) * L, u.y + Math.sin(a) * L, L / 9, () => { this.line(src, x0, y0, a, L + .6, .5, 60 * M, { heavy: 1 }, (v) => { const s = Math.sign((v.x - x0) * -Math.sin(a) + (v.y - y0) * Math.cos(a)) || 1; this.tryPos(v, v.x + Math.cos(a) * .8 - Math.sin(a) * s * .6, v.y + Math.sin(a) * .8 + Math.cos(a) * s * .6); v.stun = Math.max(v.stun, this.t + .35); }); this.E('slam', u.x, u.y, 1); }); return true; }
      case 'queen': { if (d > 5) return false; u.ab = 10; u.lastA = t; this.E('beam8', u.x, u.y, 5, u.o); for (let i = 0; i < 8; i++) this.line(src, u.x, u.y, i * TAU / 8, 5, .3, 140 * M / 1, { ranged: 1, heavy: 1, aoe: 1 }); return true; }
      case 'clock': { let c = 0; this.near(u.x, u.y, 3, (v) => { if (v.o !== u.o) c++; }); for (const b of this.bl) if (b.o >= 0 && b.o !== u.o && hyp(b.x - u.x, b.y - u.y) < 3.5 && (b.k === 'tower' || b.k === 'gun')) c++; if (c < 2) return false; u.ab = 12; this.E('stop', u.x, u.y, 3); this.near(u.x, u.y, 3, (v) => { if (v.o !== u.o) { v.stun = Math.max(v.stun, t + 2); } }); for (const b of this.bl) if (b.o !== u.o && hyp(b.x - u.x, b.y - u.y) < 3.5) b.stun = t + 2; return true; }
      case 'eleph': { if (d > 2 + tg.rad) return false; u.ab = 9; this.E('stomp', u.x, u.y, 2); this.aoe(src, u.x, u.y, 2, 40 * M, { heavy: 1 }, (v) => { v.stun = Math.max(v.stun, t + 1); }); return true; }
      case 'dragon': { if (d > 6) return false; u.ab = 9; u.face = Math.atan2(tg.y - u.y, tg.x - u.x); u.lastA = t; this.E('fire', u.x, u.y, u.face, 7); this.line(src, u.x, u.y, u.face, 7, .8, 70 * M, { ranged: 1, heavy: 1, aoe: 1 }, (v) => { v.burn = t + 5; v.burnO = u.o; v.burnD = 30 * M; }); return true; }
      case 'valk': { if (d < 1.1 || d > 7.2) return false; const a = Math.atan2(tg.y - u.y, tg.x - u.x), L = Math.min(7, d + 1.3), x0 = u.x, y0 = u.y; u.face = a; if (!this.doLeap(u, x0 + Math.cos(a) * L, y0 + Math.sin(a) * L, .22 + L * .022, () => { this.line(src, x0, y0, a, L + .4, .55, 190 * M, { heavy: 1 }, (v) => { v.stun = Math.max(v.stun, this.t + .3); }); this.E('vslam', u.x, u.y, 1.8, u.o); this.aoe(src, u.x, u.y, 1.8, 130 * M, { heavy: 1 }, (v) => { v.stun = Math.max(v.stun, this.t + .7); }); })) return false; this.E('vdash', u.id, a, L, x0, y0); u.ab = 6; u.lastA = t; return true; }
      case 'eclipse': { if (d > 6.5) return false; u.ab = 11; u.lastA = t; const x = tg.x, y = tg.y; this.E('moon', u.x, u.y, x, y); this.proj.push({ t: .7, f: () => { this.E('pull', x, y, 3); this.aoe(src, x, y, 3, 200 * M, { ranged: 1, heavy: 1 }, (v) => { v.x += (x - v.x) * .7; v.y += (y - v.y) * .7; if (!this.walk(v.o, this.idx(v.x, v.y), v.fly)) { v.x = v.x0 ?? v.x; v.y = v.y0 ?? v.y; } v.stun = Math.max(v.stun, this.t + .5); }); } }); return true; }
    }
    return false;
  }
  bldg(b, dt) {
    const D = b.D; if (b.bt > 0) { const a = Math.min(dt, b.bt); b.bt -= dt; b.hp = Math.min(b.max, b.hp + b.max * .8 * a / b.bt0); if (b.bt <= 0) { this.E('done', b.id, b.k, b.o, b.x, b.y); this.ver++; if (b.k === 'flag') this.srcDirty = true; } return; }
    if (!D.dps || b.o < 0 || b.stun > this.t) return; b.cd -= dt; if (b.cd > 0) return; let best = null, bd = 1e9; this.near(b.x, b.y, D.r, (u) => { if (u.o === b.o || u.leap || u.dead) return; const d = hyp(u.x - b.x, u.y - b.y); if (D.min && d < D.min) return; if ((u.hid || this.ter[this.idx(u.x, u.y)] === 3 && this.t - u.lastA > 1.2) && d > 2.2) return; const s = d - (u.k === 'golem' || u.k === 'decoy' ? 3 : 0); if (s < bd) { bd = s; best = u; } }); if (!best) { b.cd = .2; return; } b.cd = D.iv; const L = hyp(best.x - b.x, best.y - b.y), T = L / (D.aoe ? 8 : 12), src = { o: b.o, x: b.x, y: b.y }, dmg = D.dps * D.iv * (b.k === 'core' ? 1 : 1 + this.P[b.o].T.tdmg), x = best.x, y = best.y, tg = best; b.aim = Math.atan2(y - b.y, x - b.x); this.E('shot', b.id, tg.id, D.aoe ? 'ball' : 'arrow', T);
    this.proj.push({ t: T, f: () => { if (D.aoe) { const X = tg.dead ? x : tg.x, Y = tg.dead ? y : tg.y; this.E('boom', X, Y, 1); this.aoe(src, X, Y, D.aoe, dmg, { ranged: 1, heavy: 1, noB: 1 }); } else this.hit(src, tg, dmg, { ranged: 1 }); } });
  }
  outposts(dt) {
    if (this.tick % 5) return; const d = dt * 5; for (const q of this.ops) { const c = {}; let tot = 0; this.near(q.x, q.y, q.r, (u) => { if (u.work || u.k === 'decoy' || u.leap) return; c[u.o] = (c[u.o] || 0) + 1; tot++; }); const ks = Object.keys(c); if (ks.length !== 1) { if (!ks.length && q.p > 0) q.p = Math.max(0, q.p - d / 12); q.cont = ks.length > 1; continue; } q.cont = false; const o = +ks[0]; if (q.o === o) { q.p = 0; continue; } if (q.by !== o) { q.by = o; q.p = 0; } q.p += d / (c[o] >= 5 ? 4 : 8) * (1 + this.P[o].T.cspd); if (q.p >= 1) { q.p = 0; if (q.o >= 0) { this.E('lost', q.i, q.o, o); q.o = -1; for (const b of this.bl) if (b.op === q.i) b.o = -1; } else { q.o = o; this.morale(this.P[o], 8 + this.P[o].T.cmor); this.P[o].gold += this.P[o].T.cgold; this.E('cap', q.i, o, q.x, q.y); for (const b of this.bl) if (b.op === q.i) { b.o = o; b.hp = Math.max(b.hp, b.max * .5); } } this.ver++; this.srcDirty = true; } }
  }
  // ---------- 화면에 보낼 상태 ----------
  snap(full) {
    const t = this.t, u = []; for (const a of this.ul) { if (a.dead) continue; let f = 0; if (a.hid) f |= 1; if (a.stun > t) f |= 2; if (a.inv > t) f |= 4; if (a.slow > t) f |= 8; if (a.kg > t) f |= 16; if (a.burn > t) f |= 32; if (a.frz > t) f |= 64; if (a.dig) f |= 128; if (a.load) f |= 256; if (a.mv === this.tick || a.mv === this.tick - 1) f |= 512; if (a.fly && !(a.ground > t)) f |= 1024; if (this.ter[this.idx(a.x, a.y)] === 3 && t - a.lastA > 1.2) f |= 1; f |= a.sq << 12; if (a.st >= 5) f |= 1 << 15; u.push(a.id, a.D.i, a.o, Math.round(a.x * 32), Math.round(a.y * 32), Math.max(1, Math.round(a.hp / a.max * 100)), f, Math.round(a.face * 20)); }
    const b = []; for (const a of this.bl) b.push(a.id, a.D.i, a.o, a.tx, a.ty, Math.max(1, Math.round(a.hp / a.max * 100)), a.bt > 0 ? Math.round((1 - a.bt / a.bt0) * 100) : 100, a.stun > t ? 1 : 0);
    const s = { t: Math.round(t * 100) / 100, u, b, q: this.ops.map((q) => [q.x, q.y, q.r, q.o, q.by, Math.round(q.p * 100), q.k]), P: this.P.map((p) => [p.alive ? 1 : 0, p.core && !p.core.dead ? Math.max(0, Math.round(p.core.hp / p.core.max * 1000) / 10) : 0, Math.round(p.morale), this.army(p.i), (p.atkT > t ? 1 : 0) | (p.defT > t ? 2 : 0), p.place, p.st.kill, p.st.raze]), d: this.dyn, tv: this.terVer };
    return s;
  }
  priv(pi) { const p = this.P[pi]; return { gold: Math.floor(p.gold), ore: p.ore, auto: p.auto, herb: p.herb, res: p.res, cap: p.cap, w: p.nextW, fm: this.workers(pi, 'miner') ? 0 : 1, wk: [this.workers(pi, 'farmer'), this.workers(pi, 'miner')], sq: p.sq.slice(0, p.nsq).map((q) => [q.f, q.tb, Math.round(q.tx * 10) / 10, Math.round(q.ty * 10) / 10, q.n || 0]), uq: p.uniq, nsq: p.nsq }; }
  terrStr() { let s = ''; for (let i = 0; i < this.N; i++) { const o = this.terr[i], sp = this.spO[i] >= 0 && this.spT[i] > this.t ? 1 : 0; s += o < 0 ? '.' : String.fromCharCode(65 + o + (sp ? 16 : 0)); } return s; }
}
const DX = [1, -1, 0, 0, 1, 1, -1, -1], DY = [0, 0, 1, -1, 1, -1, 1, -1];
// 진법 자리: [앞뒤, 좌우] 칸
function slot(f, i, n) {
  if (f === 1) { let r = 0, c = i; while (c >= r + 1) { c -= r + 1; r++; } const R = Math.ceil((Math.sqrt(8 * n + 1) - 1) / 2); return [(R / 2 - r) * .85, (c - r / 2) * .95]; }
  if (f === 2) { const w = Math.ceil(n / 2), r = i < w ? 0 : 1, c = i - r * w, cw = r ? n - w : w; return [.45 - r * .95, (c - (cw - 1) / 2) * .85]; }
  if (f === 3) { const s = i % 2 ? 1 : -1, k = i >> 1; return [1.2 - (k % 3) * .85 + (k / 3 | 0) * .5, s * (2 + (k / 3 | 0) * .9)]; }
  if (f === 4) { const w = Math.ceil(Math.sqrt(n)), r = i / w | 0, c = i % w; return [(w / 2 - r) * 1.7, (c - (w - 1) / 2) * 1.7 + (r % 2) * .7]; }
  if (f === 5) { const r = i >> 1; return [(n / 4 - r) * .85, (i % 2 ? .45 : -.45)]; }
  const a = i / Math.max(1, Math.ceil(n * .6)) * TAU; if (i < n * .6) return [Math.cos(a) * 1.9, Math.sin(a) * 1.9]; const b = (i - Math.ceil(n * .6)) / Math.max(1, n * .4) * TAU; return [Math.cos(b) * .7, Math.sin(b) * .7];
}
