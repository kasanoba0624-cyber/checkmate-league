// AI 상대: 사람과 똑같은 명령만 쓴다. skill 0(쉬움)~1(어려움)
import { UNITS, BUILDS, FORMS } from './data.js';
const hyp = Math.hypot;
export class Bot {
  constructor(sim, pi, skill = .5) { this.s = sim; this.i = pi; this.skill = skill; this.next = .5 + sim.rng(); this.wave = 0; this.thr = 0; this.want = null; this.style = sim.rng(); this.lastSortie = 0; this.target = -1; }
  step() {
    const s = this.s, p = s.P[this.i]; if (!p.alive || s.over || s.t < this.next) return; const sk = this.skill; this.next = s.t + (3.2 - 2.6 * sk) * (.7 + .6 * s.rng());
    const c = (o) => s.cmd(this.i, o), t = s.t, rng = s.rng;
    const mi = s.workers(this.i, 'miner'), fa = s.workers(this.i, 'farmer'), wantM = Math.round((t < 45 ? 2 : t < 80 ? 3 : t < 120 ? 4 : t < 200 ? 5 : 6) * (.4 + .65 * sk)) * 1, easy = sk < .2, wantF = t < 130 ? 1 : 2;
    if (!mi) c({ c: 'worker', k: 'miner' }); this.eco = mi < (easy ? (t < 100 ? 1 : 2) : wantM) && p.nextW <= 400 && !(this.hot > t - 4 && mi > 2); if (this.eco && p.gold >= p.nextW) c({ c: 'worker', k: 'miner' }); else if (fa < wantF && p.gold >= p.nextW + 40 && p.nextW <= 350) c({ c: 'worker', k: 'farmer' });
    // 위협 감지
    let threat = null, tc = 0, tv = 0; for (const u of s.ul) if (u.o !== this.i && !u.work && !u.dead) { const j = s.idx(u.x, u.y); if (s.terr[j] === this.i || hyp(u.x - p.home.x, u.y - p.home.y) < 8) { tc++; tv += UNITS[u.k].c * u.hp / u.max; if (!threat || hyp(u.x - p.home.x, u.y - p.home.y) < hyp(threat.x - p.home.x, threat.y - p.home.y)) threat = u; } }
    if (threat && tv > 150) this.hot = t;
    // 약초
    let fight = 0, hurt = 0, mine = 0; for (const u of s.ul) if (u.o === this.i && !u.work) { mine++; if (t - u.lastA < 2) fight++; hurt += 1 - u.hp / u.max; }
    if (fight >= 4) { if (p.herb[3]) c({ c: 'herb', i: 3 }); else if (p.herb[0] && p.atkT < t) c({ c: 'herb', i: 0 }); else if (p.herb[1] && p.defT < t) c({ c: 'herb', i: 1 }); if (p.herb[2] && hurt / Math.max(1, mine) > .35) c({ c: 'herb', i: 2 }); } else for (let h = 0; h < 3; h++) if (p.herb[h] >= 9) c({ c: 'herb', i: h });
    // 건축
    const reserveV = Object.entries(p.res).reduce((a, [k, n]) => a + UNITS[k].c * n, 0), army = s.army(this.i);
    if (!threat && t > 45) this.buildSome(p, c, t, rng);
    // 기물 구매
    let guard = 0; const keep = this.eco && !threat && (army > 2 || t < 6) ? p.nextW * .8 : 0; while (guard++ < 4) { if (p.gold < keep) break;
      if (!this.want || !p.deck[this.want]) this.want = this.choose(p, t, army); const D = UNITS[this.want]; if (D.uniq && p.uniq[this.want]) { this.want = null; continue; }
      const total = army + Object.values(p.res).reduce((a, b) => a + b, 0); if (total >= p.cap + 8) break; if (p.gold >= D.c) { c({ c: 'buy', k: this.want, n: 1 }); this.want = null; } else { if (threat && reserveV < 120) { const ch = p.deckList.filter((k) => UNITS[k].c <= p.gold && UNITS[k].role !== 'siege').sort((a, b) => UNITS[b].c - UNITS[a].c)[0]; if (ch) { c({ c: 'buy', k: ch, n: 1 }); continue; } } break; }
    }
    // 수비
    const has = Object.values(p.res).some((n) => n > 0);
    if (threat && has && (reserveV + mine * 45 > tv * .65 || p.core.hp < p.core.max * .35 && reserveV > tv * .3)) { const spot = this.spotNear(threat.x, threat.y, p); if (spot) { c({ c: 'deploy', list: { ...p.res }, x: spot[0], y: spot[1], s: 0, f: 0 }); if (tc > 2) c({ c: 'order', s: 0, x: threat.x, y: threat.y }); this.defT = t; } return; }
    if (this.defT && t - this.defT > 6) { this.defT = 0; this.orders(p, c, t, rng); }
    // 출격
    const need = Math.min(2400, 150 + t * 3 * (1.15 - .3 * sk)) * (this.wave === 0 ? .55 : 1);
    if (has && (reserveV >= need || (army >= p.cap - 3 && reserveV > 60 && army < p.cap) || (p.morale > 72 && reserveV > need * .6) || t - this.lastSortie > 75)) {
      this.pickTarget(p, rng); const dst = this.dest(p), spot = this.spotNear(dst.x, dst.y, p); const sq = this.wave % 3; if (spot) { const f = rng() < .25 ? 0 : 1 + (rng() * 6 | 0); if (c({ c: 'deploy', list: { ...p.res }, x: spot[0], y: spot[1], s: sq, f })) { this.wave++; this.lastSortie = t; this.sendTo(p, c, sq, dst, t); } }
    } else if (rng() < .2) this.orders(p, c, t, rng);
  }
  choose(p, t, army) {
    const r = this.s.rng, list = p.deckList, w = list.map((k) => { const D = UNITS[k]; let v = 1; if (D.c > 80 + t * 1.6) v *= .15; if (t > 180) v *= .5 + D.c / 160; if (army > p.cap * .7) v *= .3 + D.c / 120; if (D.role === 'front') v *= 1.5; if (D.role === 'siege') v *= t > 120 ? 1.2 : .4; if (D.role === 'sup') v *= .5; if (D.role === 'raid') v *= .7; if (k === 'spray') v *= .6; if (D.uniq && p.uniq[k]) v = 0; return v; });
    let x = r() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < list.length; i++) if ((x -= w[i]) <= 0) return list[i]; return list[0];
  }
  spotNear(x, y, p) { const s = this.s; let best = null, bd = 1e9; for (let i = 0; i < s.N; i++) { if (s.terr[i] !== this.i || !s.walk(this.i, i)) continue; const X = (i % s.W) + .5, Y = (i / s.W | 0) + .5, d = Math.abs(hyp(X - x, Y - y) - 1.5); if (d < bd) { bd = d; best = [X, Y]; } } return best; }
  pickTarget(p, rng) { const s = this.s; let best = -1, bd = 1e9; for (const e of s.P) if (e.alive && e.i !== this.i) { const d = hyp(e.home.x - p.home.x, e.home.y - p.home.y) + e.core.hp / e.core.max * 8 + rng() * 8 - (this.target === e.i ? 5 : 0); if (d < bd) { bd = d; best = e.i; } } this.target = best; }
  dest(p) { const s = this.s; let best = null, bd = 1e9; if (s.t < 240 || s.rng() < .3) for (const q of s.ops) if (q.o !== this.i) { const d = hyp(q.x - p.home.x, q.y - p.home.y); if (d < bd && d < 22) { bd = d; best = q; } } const e = s.P[this.target]; if (best && (this.wave < 2 || s.rng() < .4)) return { x: best.x, y: best.y, op: 1 }; return e && e.alive ? { x: e.home.x, y: e.home.y, core: e } : { x: s.W / 2, y: s.H / 2 }; }
  sendTo(p, c, sq, d, t) { if (d.op) c({ c: 'order', s: sq, x: d.x, y: d.y }); else if (d.core) { if (t > 270 || this.s.rng() < .35) c({ c: 'order', s: sq, b: d.core.core.id }); else if (this.s.n > 2) { c({ c: 'order', s: sq, b: d.core.core.id }); } else c({ c: 'order', s: sq, x: -1 }); } }
  orders(p, c, t, rng) { const s = this.s; for (let q = 0; q < p.nsq; q++) { const sq = p.sq[q]; if (!sq.n) continue; if (sq.tx >= 0) { let near = null; for (const o of s.ops) if (hyp(o.x - sq.tx, o.y - sq.ty) < 2) near = o; if (!near || near.o === this.i) { this.pickTarget(p, rng); this.wave += 2; const d = this.dest(p); this.wave -= 2; this.sendTo(p, c, q, d, t); } } else if (sq.tb && !s.B.get(sq.tb)) c({ c: 'order', s: q, x: -1 }); } }
  buildSome(p, c, t, rng) {
    const s = this.s, n = (k) => { let x = 0; for (const b of s.bl) if (b.o === this.i && b.k === k) x++; return x; }; if (rng() > .35 + .25 * this.skill) return; const G = p.gold; let k = null; const tw = n('tower') + n('gun'), fl = n('flag');
    if (t > 60 && n('drill') < 1 && G > 150) k = 'drill'; else if (t > 100 && n('field') < 1 && G > 130) k = 'field'; else if (t > 70 && fl < 1 + t / 75 && G > 90) k = 'flag'; else if (t > 90 && tw < 1 + t / 110 && G > 170) k = rng() < .35 && G > 260 ? 'gun' : 'tower'; else if (t > 170 && !n('smelt') && G > 220) k = 'smelt'; else if (t > 200 && n('barrack') < 1 && G > 220) k = 'barrack'; else if (t > 240 && !n('heal') && G > 220) k = 'heal'; else if (t > 150 && rng() < .15 && G > 120) k = 'trap'; if (!k) return;
    if (this.target < 0 || !s.P[this.target].alive) this.pickTarget(p, rng); const e = s.P[this.target]; if (!e) return; const ux = e.home.x - p.home.x, uy = e.home.y - p.home.y, L = hyp(ux, uy) || 1; let best = null, bv = -1e9;
    for (let tr = 0; tr < 60; tr++) { const i = rng() * s.N | 0; if (s.terr[i] !== this.i) continue; const x = i % s.W, y = i / s.W | 0; if (s.canBuild(this.i, k, x, y)) continue; const X = x + .5 - p.home.x, Y = y + .5 - p.home.y, f = (X * ux + Y * uy) / L, d = hyp(X, Y); let v = 0; if (k === 'flag') { let md = 99; for (const b of s.bl) if ((b.k === 'flag' || b.k === 'core') && b.o === this.i) md = Math.min(md, hyp(b.tx - x, b.ty - y)); v = f + Math.min(md, 8) * .8; if (md < 4) v -= 20; } else if (k === 'tower' || k === 'gun' || k === 'trap') v = -Math.abs(f - 5) - Math.abs(d - 5) * .6 + rng() * 3; else v = -f - Math.abs(d - 3.5) * 2; if (v > bv) { bv = v; best = [x, y]; } }
    if (best) c({ c: 'build', k, x: best[0], y: best[1] });
  }
}
