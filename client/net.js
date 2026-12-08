// 서버 연결: 퀵 매치, 방, 온라인 대전, 클라우드 저장
import { loadout, acc, save, setCloud, replaceAcc, store, sync } from './account.js';
export const net = { ok: false, ws: null, h: {}, want: false, offline: !!window.CML_OFFLINE };
const base = () => location.origin;
export async function api(path, body) { const c = new AbortController(), t = setTimeout(() => c.abort(), 70000); try { const r = await fetch(base() + '/api/' + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body || {}), signal: c.signal }); return await r.json(); } finally { clearTimeout(t); } }
export function connect() { if (net.offline || !/^http/.test(location.protocol)) { net.offline = true; return; } try { const ws = net.ws = new WebSocket(location.origin.replace(/^http/, 'ws') + '/ws'); ws.onopen = () => { net.ok = true; send({ t: 'hi', l: loadout(), tok: net.tok || sessionStorage.getItem('cml-tok') || '' }); net.h.conn && net.h.conn(true); }; ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; } const f = net.h[m.t]; if (f) f(m); }; ws.onclose = () => { const was = net.ok; net.ok = false; net.ws = null; if (was) net.h.conn && net.h.conn(false); setTimeout(connect, was ? 1200 : 5000); }; ws.onerror = () => {}; } catch { setTimeout(connect, 5000); } }
export function send(m) { if (net.ws && net.ws.readyState === 1) net.ws.send(JSON.stringify(m)); }
export function hello() { send({ t: 'hi', l: loadout() }); }
export class NetDriver { constructor(cb) { this.buf = []; net.h.s = (m) => this.buf.push(m); } send(c) { send({ t: 'c', c }); return true; } update(dt, cb) { for (const m of this.buf.splice(0)) cb(m); } bye() { net.h.s = null; send({ t: 'bye' }); net.tok = null; try { sessionStorage.removeItem('cml-tok'); } catch {} } }
const fromCloud = (d) => { replaceAcc(d); net.h.synced && net.h.synced(); };
let busy = false;
async function push() { if (net.offline || !acc.code) return; if (busy) { setTimeout(push, 800); return; } busy = true; try { const r = await api('save', { code: acc.code, rev: acc.rev || 0, data: acc }); if (r.ok) { acc.rev = r.rev; sync.dirty = false; store(); } else if (r.stale && r.data) fromCloud(r.data); } catch { setTimeout(push, 5000); } finally { busy = false; } }
setCloud(push);
// 다른 기기에서 바뀐 기록 받아오기: 켤 때, 화면으로 돌아올 때, 20초마다
export async function pull() { if (net.offline || !acc.code || busy || sync.dirty || (window.__battle && !window.__battle.done)) return; busy = true; try { const r = await api('pull', { code: acc.code, rev: acc.rev || 0, at: acc.at || 0 }); if (r.data && !sync.dirty) fromCloud(r.data); } catch {} finally { busy = false; } }
if (!net.offline) { addEventListener('focus', pull); document.addEventListener('visibilitychange', () => { if (!document.hidden) pull(); }); setInterval(() => { if (!document.hidden) pull(); }, 20000); setTimeout(pull, 300); }
export async function cloudLink(nick) { const r = await api('link', { nick, data: acc }); if (r.code) { acc.code = r.code; acc.rev = r.rev; acc.nick = nick; store(); } return r; }
export async function cloudLoad(nick, code) { const r = await api('load', { nick, code }); if (r.data) replaceAcc({ ...r.data, code: r.code, rev: r.rev }); return r; }
