export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export function h(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
export function toast(msg, cls = '') { let w = $('#toasts'); if (!w) { w = h('<div id="toasts"></div>'); document.body.append(w); } while (w.children.length > 2) w.firstChild.remove(); const e = h(`<div class="toast ${cls}">${msg}</div>`); w.append(e); setTimeout(() => e.classList.add('out'), 2300); setTimeout(() => e.remove(), 2700); }
export function modal(html, cls = '') { const m = h(`<div class="modal ${cls}"><div class="box"><button class="x" aria-label="닫기">✕</button>${html}</div></div>`); document.body.append(m); m.close = () => m.remove(); $('.x', m).onclick = () => { m.dispatchEvent(new Event('close')); m.remove(); }; m.addEventListener('pointerdown', (e) => { if (e.target === m && !cls.includes('lock')) { m.dispatchEvent(new Event('close')); m.remove(); } }); return m; }
export const fmt = (n) => Math.floor(n).toLocaleString('ko-KR');

// 세로로 든 핸드폰에서는 화면 전체를 90도 돌려 가로로 보여 준다
export const scr = { rot: false, w: innerWidth, h: innerHeight };
export function layout() { const W = innerWidth, H = innerHeight, rot = H > W && W < 700, d = document.documentElement; scr.rot = rot; scr.w = rot ? H : W; scr.h = rot ? W : H; d.classList.toggle('rot', rot); d.classList.toggle('low', scr.h < 480); d.style.setProperty('--vw', scr.w / 100 + 'px'); d.style.setProperty('--vh', scr.h / 100 + 'px'); }
layout(); addEventListener('resize', layout);
export const pt = (e) => scr.rot ? { x: e.clientY, y: innerWidth - e.clientX } : { x: e.clientX, y: e.clientY };
