import './style.css'; import { initAudio, snd } from './audio.js'; import { showMenu, applySet } from './menu.js'; import { connect } from './net.js'; import { acc, save } from './account.js'; import { solo } from './match.js';
const wake = () => initAudio(); addEventListener('pointerdown', wake); addEventListener('keydown', wake); document.addEventListener('gesturestart', (e) => e.preventDefault()); document.addEventListener('dblclick', (e) => e.preventDefault());
applySet(); connect(); (document.fonts ? Promise.race([document.fonts.load('20px Jua', '가'), new Promise((r) => setTimeout(r, 1500))]) : Promise.resolve()).finally(() => { document.getElementById('boot')?.remove(); showMenu('play'); window.__solo = solo; Object.defineProperty(window, '__acc', { get: () => acc, configurable: true }); window.__save = save; });

// 자동 전체화면: 브라우저 규칙상 손가락이나 마우스로 한 번 눌러야 켜진다
let fsMouse = false;
const fsOn = () => document.fullscreenElement || document.webkitFullscreenElement;
async function goFull(e) {
  if (acc.set.full === false || fsOn() || (e.target.closest && e.target.closest('input'))) return;
  if (e.pointerType === 'mouse') { if (fsMouse) return; fsMouse = true; } // PC는 Esc로 나가면 다시 켜지 않는다
  const el = document.documentElement, f = el.requestFullscreen || el.webkitRequestFullscreen; if (!f) return;
  try { await f.call(el, { navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape'); } catch {}
}
addEventListener('click', goFull, true);
