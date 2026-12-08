// 체크메이트 리그 서버: 정적 파일, 클라우드 저장, 매칭, 방, 온라인 전투
import http from 'http'; import fs from 'fs'; import path from 'path'; import zlib from 'zlib'; import crypto from 'crypto'; import { fileURLToPath } from 'url'; import { WebSocketServer } from 'ws';
import { Sim, DT } from '../shared/sim.js'; import { Bot } from '../shared/bot.js'; import { MAPS } from '../shared/maps.js'; import { PIECES, PK, BOT_NAMES, START_DECK, MAX_UP, levelBonus, TREE, leagueOf } from '../shared/data.js'; import { createStore } from './store.js';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public'), store = createStore(), PORT = process.env.PORT || 3000;
let html, gz, etag; const load = () => { html = fs.readFileSync(path.join(root, 'index.html')); gz = zlib.gzipSync(html); etag = '"' + crypto.createHash('sha1').update(html).digest('hex').slice(0, 16) + '"'; }; load();
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', newCode = () => { const b = crypto.randomBytes(12); let s = ''; for (let i = 0; i < 12; i++) s += ALPHA[b[i] & 31]; return s.slice(0, 4) + '-' + s.slice(4, 8) + '-' + s.slice(8); }, cleanCode = (c) => { c = String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return c.length === 12 ? c.slice(0, 4) + '-' + c.slice(4, 8) + '-' + c.slice(8) : ''; };
const body = (q) => new Promise((res, rej) => { let s = ''; q.on('data', (d) => { s += d; if (s.length > 2e5) { rej(new Error('big')); q.destroy(); } }); q.on('end', () => { try { res(JSON.parse(s || '{}')); } catch (e) { rej(e); } }); q.on('error', rej); });
const tries = new Map();
async function api(name, b, ip) {
  if (name === 'link') { const code = newCode(); await store.set(code, { nick: String(b.nick || '').slice(0, 12), data: { ...b.data, code, rev: 1 }, rev: 1, at: Date.now() }); return { code, rev: 1, kind: store.kind }; }
  if (name === 'save') { const code = cleanCode(b.code); if (!code || !b.data || typeof b.data !== 'object') return { err: '저장할 수 없습니다' }; const o = await store.get(code); if (!o) return { err: '계정을 찾을 수 없습니다' }; const cur = o.rev || 0; if (!b.force && (+b.rev || 0) !== cur) return { stale: 1, rev: cur, data: { ...o.data, code, rev: cur } }; const rev = cur + 1; await store.set(code, { nick: String(b.data.nick || o.nick).slice(0, 12), data: { ...b.data, code, rev }, rev, at: Date.now() }); return { ok: 1, rev }; }
  if (name === 'pull') { const code = cleanCode(b.code), o = code && await store.get(code); if (!o) return { err: '계정을 찾을 수 없습니다' }; const cur = o.rev || 0; if (cur === (+b.rev || 0) && (o.data.at || 0) <= (+b.at || 0)) return { same: 1, rev: cur }; return { rev: cur, data: { ...o.data, code, rev: cur } }; }
  if (name === 'load') { const k = ip + (Date.now() / 60000 | 0), n = (tries.get(k) || 0) + 1; tries.set(k, n); if (tries.size > 5000) tries.clear(); if (n > 10) return { err: '잠시 뒤 다시 시도하세요' }; const code = cleanCode(b.code), o = code && await store.get(code); if (!o || o.nick !== String(b.nick || '').trim()) return { err: '닉네임이나 복구 코드가 맞지 않습니다' }; return { code, rev: o.rev || 0, data: { ...o.data, code, rev: o.rev || 0 } }; }
  return { err: '알 수 없는 요청' };
}
const srv = http.createServer(async (q, r) => {
  const u = q.url.split('?')[0]; if (u === '/healthz') { r.end('ok ' + store.kind + ' ' + games.size + '판'); return; }
  if (u.startsWith('/api/')) { r.setHeader('content-type', 'application/json; charset=utf-8'); try { r.end(JSON.stringify(await api(u.slice(5), await body(q), q.headers['x-forwarded-for'] || q.socket.remoteAddress))); } catch (e) { r.statusCode = 500; r.end(JSON.stringify({ err: '서버 저장소에 연결하지 못했습니다' })); } return; }
  if (u !== '/' && u !== '/index.html') { r.statusCode = 404; r.end('없는 주소입니다'); return; }
  r.setHeader('content-type', 'text/html; charset=utf-8'); r.setHeader('cache-control', 'no-cache'); r.setHeader('etag', etag); if (q.headers['if-none-match'] === etag) { r.statusCode = 304; r.end(); return; } if (/gzip/.test(q.headers['accept-encoding'] || '')) { r.setHeader('content-encoding', 'gzip'); r.end(gz); } else r.end(html);
});
// ---------- 온라인 ----------
const wss = new WebSocketServer({ server: srv, path: '/ws', maxPayload: 16384, perMessageDeflate: { threshold: 900, zlibDeflateOptions: { level: 3 } } }); const queues = { 2: [], 3: [], 4: [], 5: [], 6: [] }, rooms = new Map(), games = new Set(), toks = new Map();
const say = (w, m) => { if (w && w.readyState === 1) w.send(JSON.stringify(m)); }, pick = (a) => a[Math.random() * a.length | 0], treeIds = new Set(TREE.flatMap((t) => t.f.map((_, i) => t.k + i))), int = (v, a, b) => Math.max(a, Math.min(b, Math.round(+v) || a));
function cleanLoad(l) { l = l || {}; const seen = new Set(), deck = (Array.isArray(l.deck) ? l.deck : []).filter((c) => c && PIECES[c.k] && !seen.has(c.k) && seen.add(c.k)).slice(0, 7).map((c) => ({ k: c.k, lv: int(c.lv, 1, MAX_UP), st: int(c.st, 1, 5) })); const b = l.bonus || {}, H = Array.isArray(b.herbs) ? b.herbs : []; return { name: String(l.name || '플레이어').replace(/[<>&"]/g, '').slice(0, 12) || '플레이어', rep: PIECES[l.rep] ? l.rep : 'pawn', lp: int(l.lp, 0, 1e6), deck: deck.length ? deck : START_DECK.map((k) => ({ k, lv: 1, st: 1 })), tree: (Array.isArray(l.tree) ? l.tree : []).filter((x) => treeIds.has(x)), bonus: { gold: int(b.gold, 0, 100), morale: int(b.morale, 50, 55), herbs: [0, 1, 2, 3].map((i) => i < 2 ? int(H[i], 0, 1) : 0) } }; }
const avg = (a, f) => a.reduce((s, x) => s + f(x), 0) / a.length;
function botLoad(h) { const d = new Set([pick(['pawn', 'shield', 'spear', 'twin'])]), ok = PK.filter((k) => PIECES[k].g <= 1 + (h.lp > 600 ? 1 : 0) + (h.lp > 1800 ? 1 : 0)); while (d.size < 7) d.add(pick(ok)); const lv = int(avg(h.deck, (c) => c.lv), 1, 15), st = int(avg(h.deck, (c) => c.st), 1, 5); return { deck: [...d].map((k) => ({ k, lv, st })), tree: h.tree.filter(() => Math.random() < .8), bonus: h.bonus, bot: Math.max(.25, Math.min(1, .35 + h.lp / 2600)) }; }
class Game {
  constructor(ws, n, mode, eq) {
    this.mode = mode; const map = pick(MAPS.filter((m) => m.n === n)).id, seats = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[seats[i], seats[j]] = [seats[j], seats[i]]; } const names = BOT_NAMES.slice().sort(() => Math.random() - .5), pl = Array(n); this.hum = [];
    ws.forEach((w, i) => { const s = seats[i], L = w.l; pl[s] = { name: L.name, deck: eq ? L.deck.map((c) => ({ k: c.k, lv: 5, st: 2 })) : L.deck, tree: eq ? [] : L.tree, bonus: eq ? {} : L.bonus }; const tok = crypto.randomBytes(12).toString('hex'); this.hum.push({ w, s, tok, gone: 0 }); toks.set(tok, this); w.g = this; w.seat = s; w.room = null; }); for (let i = 0; i < n; i++) if (!pl[i]) { const b = botLoad(ws[0].l); pl[i] = { name: names[i], ...b }; }
    this.sim = new Sim({ map, seed: crypto.randomInt(1e9), players: pl }); this.bots = pl.map((p, i) => p.bot ? new Bot(this.sim, i, p.bot) : null).filter(Boolean); this.info = { map, mode, names: pl.map((p) => p.name), colors: seatColors(n) }; this.pl = pl; this.tv = -1; this.k = 0; this.t0 = Date.now() + 2300; this.acc = 0; this.last = Date.now(); games.add(this); for (const h of this.hum) this.hello(h); this.iv = setInterval(() => this.tick(), 50);
  }
  hello(h) { say(h.w, { t: 'start', tok: h.tok, me: h.s, ...this.info, deck: this.pl[h.s].deck.map((c) => c.k) }); this.full = true; }
  tick() {
    const now = Date.now(); if (now < this.t0) { this.last = now; return; } const s = this.sim; this.acc = Math.min(.3, this.acc + (now - this.last) / 1000); this.last = now; while (this.acc >= DT) { this.acc -= DT; s.step(); for (const b of this.bots) b.step(); for (const h of this.hum) if (h.bot) h.bot.step(); }
    if (++this.k % 2 && !s.over) return; let r; if (this.tv !== s.terVer || this.full) { if (this.k % 4 === 0 || this.full || s.over) { this.tv = s.terVer; r = s.terrStr(); this.full = false; } } const e = s.ev.length > 160 ? s.ev.filter((x) => x[0] !== 'h').slice(-160).concat(s.ev.filter((x) => x[0] === 'h').slice(-40)) : s.ev; s.ev = []; const pub = JSON.stringify(s.snap()), ev = JSON.stringify(e), tr = r ? ',"r":"' + r + '"' : ''; for (const h of this.hum) if (h.w && h.w.readyState === 1 && h.w.bufferedAmount < 3e5) h.w.send(`{"t":"s","s":${pub},"p":${JSON.stringify(s.priv(h.s))},"e":${ev}${tr}}`);
    for (const h of this.hum) { if (!h.w && !h.bot && !h.left) h.bot = new Bot(s, h.s, .5); if (!h.w && h.gone && now - h.gone > 60000 && s.P[h.s].alive && !h.left) { h.left = 1; s.cmd(h.s, { c: 'quit' }); } } if (s.over) { if (!this.end) this.end = now; } if ((this.end && now - this.end > 500) || !this.hum.some((h) => h.w || (h.gone && now - h.gone < 60000))) this.close();
  }
  drop(w, quit) { const h = this.hum.find((x) => x.w === w); if (!h) return; h.w = null; w.g = null; if (quit) { h.left = 1; h.gone = 1; toks.delete(h.tok); this.sim.cmd(h.s, { c: 'quit' }); } else h.gone = Date.now(); }
  back(w, tok) { const h = this.hum.find((x) => x.tok === tok); if (!h || h.left) return false; h.w = w; h.gone = 0; h.bot = null; w.g = this; w.seat = h.s; this.hello(h); return true; }
  close() { clearInterval(this.iv); games.delete(this); for (const h of this.hum) { toks.delete(h.tok); if (h.w) h.w.g = null; } }
}
const seatColors = (n) => [0, 2, 3, 4, 5, 1].slice(0, n);
function unq(w) { for (const n in queues) { const a = queues[n], i = a.findIndex((x) => x.w === w); if (i >= 0) { a.splice(i, 1); tellQ(n); } } } const tellQ = (n) => { for (const x of queues[n]) say(x.w, { t: 'q', have: queues[n].length, n: +n }); };
setInterval(() => { const now = Date.now(); for (const n in queues) { const a = queues[n]; while (a.length >= +n) { const g = a.splice(0, +n); new Game(g.map((x) => x.w), +n, 'quick'); } if (a.length && now - a[0].t > 15000) { const g = a.splice(0, a.length); if (g.length === 1) { say(g[0].w, { t: 'solo', n: +n, map: pick(MAPS.filter((m) => m.n === +n)).id }); } else new Game(g.map((x) => x.w), +n, 'quick'); } } }, 400);
function tellR(R) { R.ps.forEach((w, i) => say(w, { t: 'room', code: R.code, n: R.n, eq: R.eq, host: i === 0, ps: R.ps.map((x) => ({ name: x.l.name, rep: x.l.rep })) })); }
function leave(w) { const R = w.room; if (!R) return; w.room = null; R.ps = R.ps.filter((x) => x !== w); if (!R.ps.length) rooms.delete(R.code); else tellR(R); }
wss.on('connection', (w) => {
  w.l = cleanLoad(); w.alive = true; w.rate = 0; w.on('pong', () => w.alive = true); w.on('error', () => {});
  w.on('message', (d) => { if (++w.rate > 60) return; let m; try { m = JSON.parse(d); } catch { return; } if (!m || typeof m !== 'object') return;
    switch (m.t) {
      case 'hi': w.l = cleanLoad(m.l); if (m.tok && toks.has(m.tok) && !w.g) toks.get(m.tok).back(w, m.tok); break;
      case 'q': if (w.g || !queues[m.n]) return; unq(w); leave(w); queues[m.n].push({ w, t: Date.now() }); tellQ(m.n); break;
      case 'qx': unq(w); break;
      case 'rooms': say(w, { t: 'rooms', list: [...rooms.values()].filter((r) => r.ps.length < r.n).slice(0, 30).map((r) => ({ code: r.code, host: r.ps[0].l.name, have: r.ps.length, n: r.n, eq: r.eq })) }); break;
      case 'mk': { if (w.g) return; unq(w); leave(w); if (rooms.size > 500) return; let code; do code = String(crypto.randomInt(1000, 10000)); while (rooms.has(code)); const R = { code, n: int(m.n, 2, 6), eq: !!m.eq, ps: [w] }; rooms.set(code, R); w.room = R; tellR(R); break; }
      case 'jn': { if (w.g) return; const R = rooms.get(String(m.code)); if (!R) return say(w, { t: 'err', m: '그런 방이 없습니다' }); if (R.ps.includes(w)) return; if (R.ps.length >= R.n) return say(w, { t: 'err', m: '방이 가득 찼습니다' }); unq(w); leave(w); R.ps.push(w); w.room = R; tellR(R); break; }
      case 'lv': leave(w); break;
      case 'st': { const R = w.room; if (!R || R.ps[0] !== w || R.ps.length < 2) return; rooms.delete(R.code); new Game(R.ps, R.ps.length, 'room', R.eq); break; }
      case 'c': if (w.g && m.c && typeof m.c === 'object' && !w.g.sim.over) { try { w.g.sim.cmd(w.seat, m.c); } catch {} } break;
      case 'bye': if (w.g) w.g.drop(w, true); break;
    } });
  w.on('close', () => { unq(w); leave(w); if (w.g) w.g.drop(w); });
});
setInterval(() => { for (const w of wss.clients) { w.rate = 0; if (!w.alive) { w.terminate(); continue; } if (w.pc = ((w.pc || 0) + 1) % 25, w.pc === 0) { w.alive = false; w.ping(); } } }, 1000);
srv.listen(PORT, () => console.log('체크메이트 리그 http://localhost:' + PORT, store.kind));
