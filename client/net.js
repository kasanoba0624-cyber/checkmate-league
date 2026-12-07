// 서버 연결: 퀵 매치, 방, 온라인 대전, 클라우드 저장
import { loadout, acc, save, setCloud, replaceAcc } from './account.js';
export const net = { ok: false, ws: null, h: {}, want: false, offline: !!window.CML_OFFLINE };
const base = () => location.origin;
export async function api(path, body) { const c = new AbortController(), t = setTimeout(() => c.abort(), 70000); try { const r = await fetch(base() + '/api/' + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body || {}), signal: c.signal }); return await r.json(); } finally { clearTimeout(t); } }
export function connect() { if (net.offline || !/^http/.test(location.protocol)) { net.offline = true; return; } try { const ws = net.ws = new WebSocket(location.origin.replace(/^http/, 'ws') + '/ws'); ws.onopen = () => { net.ok = true; send({ t: 'hi', l: loadout(), tok: net.tok || sessionStorage.getItem('cml-tok') || '' }); net.h.conn && net.h.conn(true); }; ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; } const f = net.h[m.t]; if (f) f(m); }; ws.onclose = () => { const was = net.ok; net.ok = false; net.ws = null; if (was) net.h.conn && net.h.conn(false); setTimeout(connect, was ? 1200 : 5000); }; ws.onerror = () => {}; } catch { setTimeout(connect, 5000); } }
export function send(m) { if (net.ws && net.ws.readyState === 1) net.ws.send(JSON.stringify(m)); }
export function hello() { send({ t: 'hi', l: loadout() }); }
export class NetDriver { constructor(cb) { this.buf = []; net.h.s = (m) => this.buf.push(m); } send(c) { send({ t: 'c', c }); return true; } update(dt, cb) { for (const m of this.buf.splice(0)) cb(m); } bye() { net.h.s = null; send({ t: 'bye' }); net.tok = null; try { sessionStorage.removeItem('cml-tok'); } catch {} } }
setCloud(async (a) => { if (net.offline) return; try { await api('save', { code: a.code, data: a }); } catch {} });
export async function cloudLink(nick) { const r = await api('link', { nick, data: acc }); if (r.code) { acc.code = r.code; acc.nick = nick; save(); } return r; }
export async function cloudLoad(nick, code) { const r = await api('load', { nick, code }); if (r.data) replaceAcc({ ...r.data, code: r.code }); return r; }
