// 서버 연결: 퀵 매치, 방, 온라인 대전, 클라우드 저장
import { loadout, acc, save, setCloud, replaceAcc, store, sync } from './account.js'; import { modal, fmt, esc, toast } from './ui.js'; import { leagueOf } from '../shared/data.js';
export const net = { ok: false, ws: null, h: {}, want: false, offline: !!window.CML_OFFLINE };
const base = () => location.origin;
export async function api(path, body) { const c = new AbortController(), t = setTimeout(() => c.abort(), 70000); try { const r = await fetch(base() + '/api/' + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body || {}), signal: c.signal }); return await r.json(); } finally { clearTimeout(t); } }
export function connect() { if (net.offline || !/^http/.test(location.protocol)) { net.offline = true; return; } try { const ws = net.ws = new WebSocket(location.origin.replace(/^http/, 'ws') + '/ws'); ws.onopen = () => { net.ok = true; send({ t: 'hi', l: loadout(), tok: net.tok || sessionStorage.getItem('cml-tok') || '' }); net.h.conn && net.h.conn(true); }; ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; } const f = net.h[m.t]; if (f) f(m); }; ws.onclose = () => { const was = net.ok; net.ok = false; net.ws = null; if (was) net.h.conn && net.h.conn(false); setTimeout(connect, was ? 1200 : 5000); }; ws.onerror = () => {}; } catch { setTimeout(connect, 5000); } }
export function send(m) { if (net.ws && net.ws.readyState === 1) net.ws.send(JSON.stringify(m)); }
export function hello() { send({ t: 'hi', l: loadout() }); }
export class NetDriver { constructor(cb) { this.buf = []; net.h.s = (m) => this.buf.push(m); } send(c) { send({ t: 'c', c }); return true; } update(dt, cb) { for (const m of this.buf.splice(0)) cb(m); } bye() { net.h.s = null; send({ t: 'bye' }); net.tok = null; try { sessionStorage.removeItem('cml-tok'); } catch {} } }
// 클라우드 기록으로 바꾸기 전에 이 기기 기록을 항상 백업
const BK = 'checkmate-league-bak';
export function backups() { try { return JSON.parse(localStorage.getItem(BK) || '[]'); } catch { return []; } }
export function backup(a) { try { const l = backups(); l.unshift({ ...a, bakAt: Date.now() }); localStorage.setItem(BK, JSON.stringify(l.slice(0, 6))); } catch {} }
export const desc = (a) => `${leagueOf(a.lp || 0).n} · Lv ${a.lv || 1} · 지폐 ${fmt(a.bills || 0)} · ${(a.stats && a.stats.g) || 0}판`;
export async function force() { const r = await api('save', { code: acc.code, force: 1, data: acc }); if (r.ok) { acc.rev = r.rev; sync.dirty = false; store(); } return r; }
function ask(d) { if (sync.hold) return; sync.hold = true; const m = modal(`<h3>어느 기록을 쓸까요?</h3><p>이 기기와 클라우드의 기록이 다릅니다. 고른 기록이 모든 기기에 적용됩니다. 고르지 않은 기록도 이 기기에 백업해 둡니다.</p><div class="pick2"><button class="btn gold" id="mine"><b>이 기기 기록</b><br><small>${esc(desc(acc))}</small></button><button class="btn blue" id="cl"><b>클라우드 기록</b><br><small>${esc(desc(d))}</small></button></div>`, 'sm lock nox');
  m.querySelector('#mine').onclick = async () => { backup(d); try { const r = await force(); if (!r.ok) throw 0; sync.hold = false; sync.ready = true; m.close(); toast('이 기기 기록을 모든 기기에 적용했습니다'); } catch { toast('서버에 연결할 수 없습니다. 다시 눌러 주세요'); } };
  m.querySelector('#cl').onclick = () => { backup(acc); sync.hold = false; sync.ready = true; m.close(); replaceAcc(d); net.h.synced && net.h.synced(); }; }
const same = (a, b) => ['lp', 'lv', 'xp', 'bills', 'ruby'].every((k) => (a[k] || 0) === (b[k] || 0)) && ((a.stats && a.stats.g) || 0) === ((b.stats && b.stats.g) || 0);
const fromCloud = (d) => { backup(acc); replaceAcc(d); net.h.synced && net.h.synced(); };
let busy = false;
// 이 기기에서 처음 동기화할 때: 클라우드 기록을 먼저 보고, 다르면 고르게 한다 (그 전에는 절대 올리지 않음)
async function check() { const r = await api('pull', { code: acc.code, rev: -1 }); if (!r.data) return false; const mine = acc.rev || 0;
  if (acc.rev && r.rev === mine) { sync.ready = true; return true; }
  if (!acc.rev) { if (same(acc, r.data)) { acc.rev = r.rev; store(); sync.ready = true; return true; } ask(r.data); return false; }
  fromCloud(r.data); sync.ready = true; return false; }
async function push() { if (net.offline || !acc.code || sync.hold) return; if (busy) { setTimeout(push, 800); return; } busy = true; try { if (!sync.ready && !(await check())) return; const r = await api('save', { code: acc.code, rev: acc.rev || 0, data: acc }); if (r.ok) { acc.rev = r.rev; sync.dirty = false; store(); } else if (r.stale && r.data) fromCloud(r.data); } catch { setTimeout(push, 5000); } finally { busy = false; } }
setCloud(push);
// 다른 기기에서 바뀐 기록 받아오기: 켤 때, 화면으로 돌아올 때, 20초마다
export async function pull() { if (net.offline || !acc.code || sync.hold || busy || (window.__battle && !window.__battle.done)) return; busy = true; try { if (!sync.ready) { if (await check() && sync.dirty) setTimeout(push, 10); return; } if (sync.dirty) return; const r = await api('pull', { code: acc.code, rev: acc.rev || 0, at: acc.at || 0 }); if (r.data && !sync.dirty) fromCloud(r.data); } catch {} finally { busy = false; } }
if (!net.offline) { addEventListener('focus', pull); document.addEventListener('visibilitychange', () => { if (!document.hidden) pull(); }); setInterval(() => { if (!document.hidden) pull(); }, 20000); setTimeout(pull, 300); }
export async function cloudLink(nick) { const r = await api('link', { nick, data: acc }); if (r.code) { acc.code = r.code; acc.rev = r.rev; acc.nick = nick; store(); sync.ready = true; } return r; }
export async function cloudLoad(nick, code) { const r = await api('load', { nick, code }); if (r.data) { replaceAcc({ ...r.data, code: r.code, rev: r.rev }); sync.ready = true; } return r; }
