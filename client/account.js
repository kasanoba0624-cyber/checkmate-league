// 계정: 재화, 카드, 덱, 성장 트리, 리그, 저장
import { PIECES, PK, START_DECK, UNLOCKS, unlockLevel, xpNeed, LEVEL_MAX, levelBonus, CHESTS, CARD_PRICE, STAR_NEED, MAX_UP, upCost, TREE, TPAR, treeCost, LP, leagueOf } from '../shared/data.js';
const KEY = 'checkmate-league-v1'; let mem = null; export const listeners = [];
const fresh = () => ({ v: 1, nick: '', code: '', bills: 300, ruby: 0, xp: 0, lv: 1, lp: 0, best: 0, cards: Object.fromEntries(START_DECK.map((k) => [k, { lv: 1, st: 1, n: 0 }])), deck: START_DECK.slice(), tree: [], stats: { g: 0, w: 0, raze: 0, kill: 0, cm: 0 }, daily: null, coup: [], rep: 'pawn', tut: 0, at: 0, set: { mus: .6, sfx: .8, shake: 1, lowfx: false, full: true, lines: true, dmg: true, cb: false, big: false, flip: false, calm: false } });
function load() { try { const s = localStorage.getItem(KEY); if (s) return fix(JSON.parse(s)); } catch {} return fresh(); }
export function fix(d) { const f = fresh(); d = { ...f, ...d, set: { ...f.set, ...(d.set || {}) }, stats: { ...f.stats, ...(d.stats || {}) } }; for (const k of Object.keys(d.cards)) if (!PIECES[k]) delete d.cards[k]; for (const k of START_DECK) if (!d.cards[k]) d.cards[k] = { lv: 1, st: 1, n: 0 }; if (!Array.isArray(d.tree)) d.tree = []; d.deck = (d.deck || []).filter((k) => d.cards[k]).slice(0, 7); if (!d.deck.length) d.deck = START_DECK.slice(); return d; }
export let acc = load();
let tm = null; export let onCloud = null; export function setCloud(f) { onCloud = f; }
export const sync = { dirty: false };
export function store() { try { localStorage.setItem(KEY, JSON.stringify(acc)); } catch {} }
export function save() { acc.at = Date.now(); store(); for (const f of listeners) f(); if (onCloud && acc.code) { sync.dirty = true; clearTimeout(tm); tm = setTimeout(() => onCloud(acc), 1500); } }
export function replaceAcc(d) { clearTimeout(tm); sync.dirty = false; acc = fix(d); store(); for (const f of listeners) f(); }
export function resetAcc() { const s = acc.set; acc = fresh(); acc.set = s; save(); }
export const has = (k) => !!acc.cards[k];
export const open = (k) => acc.lv >= unlockLevel(k);
export function loadout() { return { deck: acc.deck.map((k) => ({ k, lv: acc.cards[k].lv, st: acc.cards[k].st })), tree: acc.tree, bonus: levelBonus(acc.lv), league: leagueOf(acc.lp).i, lp: acc.lp, name: acc.nick || '플레이어', rep: acc.rep }; }
export function giveCard(k) { const c = acc.cards[k]; if (!c) { acc.cards[k] = { lv: 1, st: 1, n: 0 }; return { k, isNew: true }; } c.n++; return { k, isNew: false }; }
export function openChest(i, free) {
  const ch = CHESTS[i]; if (!free) { if (acc.lv < ch.lv) return null; if (acc.bills < ch.c) return null; acc.bills -= ch.c; } const pool = (g) => PK.filter((k) => PIECES[k].g === g && open(k)); const pick = (g) => { while (g > 0 && !pool(g).length) g--; const p = pool(g); return p[Math.random() * p.length | 0]; }; const out = [];
  for (let n = 0; n < 5; n++) { let r = Math.random() * 100, g = 0; while (g < 3 && (r -= ch.p[g]) > 0) g++; if (n === 4 && ch.sure >= 0 && !out.some((o) => PIECES[o.k].g >= ch.sure)) g = Math.max(g, ch.sure); out.push(giveCard(pick(g))); } out.sort((a, b) => PIECES[a.k].g - PIECES[b.k].g); save(); return out;
}
const today = () => new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
export function daily() { const d = today(); if (!acc.daily || acc.daily.d !== d) { let h = 0; for (const c of d + (acc.nick || '') + acc.lv) h = (h * 31 + c.charCodeAt(0)) >>> 0; const rnd = () => { h = (h * 1664525 + 1013904223) >>> 0; return h / 4294967296; }; const items = []; const add = (g) => { while (g > 0 && !PK.some((k) => PIECES[k].g === g && open(k))) g--; const p = PK.filter((k) => PIECES[k].g === g && open(k) && !items.some((i) => i.k === k)); if (p.length) items.push({ k: p[rnd() * p.length | 0], got: 0 }); }; add(0); add(0); add(0); add(1); add(1); add(rnd() < .1 ? 3 : 2); acc.daily = { d, items, free: 0 }; save(); } return acc.daily; }
export function buyDaily(i) { const it = daily().items[i]; if (!it || it.got) return null; const c = CARD_PRICE[PIECES[it.k].g]; if (acc.bills < c) return null; acc.bills -= c; it.got = 1; const r = giveCard(it.k); save(); return r; }
export function freeDaily() { const d = daily(); if (d.free) return false; d.free = 1; acc.bills += 100; save(); return true; }
export function upgrade(k) { const c = acc.cards[k]; if (!c || c.lv >= MAX_UP) return false; const p = upCost(k, c.lv); if (acc.bills < p) return false; acc.bills -= p; c.lv++; save(); return true; }
export const starNeed = (k) => { const c = acc.cards[k]; return c && c.st < 5 ? STAR_NEED[PIECES[k].g][c.st - 1] : 0; };
export function starUp(k) { const c = acc.cards[k], n = starNeed(k); if (!n || c.n < n) return false; c.n -= n; c.st++; save(); return true; }
export const tHas = (k, i) => acc.tree.includes(k + i), tCan = (k, i) => !tHas(k, i) && (TPAR[i] < 0 || tHas(k, TPAR[i]));
export function treeBuy(k, i) { if (!tCan(k, i) || acc.ruby < treeCost(i)) return false; acc.ruby -= treeCost(i); acc.tree.push(k + i); save(); return true; }
const COUPON = { '체크메이트': () => { acc.bills += 1000; return '지폐 1,000'; }, '첫번째체스': () => { acc.ruby += 5; return '루비 5개'; }, '깃발쿵': () => { acc.bills += 500; acc.ruby += 2; return '지폐 500, 루비 2개'; } };
export function coupon(s) { s = String(s).replace(/\s/g, ''); if (acc.coup.includes(s)) return { err: '이미 쓴 쿠폰입니다' }; if (!COUPON[s]) return { err: '없는 쿠폰입니다' }; acc.coup.push(s); const r = COUPON[s](); save(); return { ok: r }; }
// 판 결과 → 보상. mode: 'quick' | 'room'
export function applyResult({ place, n, raze, kill, mode, cap }) {
  const win = place === 1, last = place === n && !win, half = mode === 'room' ? .5 : 1, r = { win, place, n, mode, lv0: acc.lv, xp0: acc.xp, lp0: acc.lp };
  r.bills = Math.round((win ? 120 + Math.random() * 41 : last ? 40 : 90 - (place - 2) / Math.max(1, n - 2) * 30) * half); r.xpBase = Math.round((win ? 100 : last ? 40 : 70) * half); r.xpRaze = Math.round(Math.min(160, raze * 8) * half); r.ruby = win && mode === 'quick' ? 1 + (Math.random() * 3 | 0) : 0; r.lp = mode === 'quick' ? LP[n][place - 1] : 0; if (acc.lp < 500 && r.lp < 0) r.lp = 0;
  acc.bills += r.bills; acc.ruby += r.ruby; acc.lp = Math.max(0, acc.lp + r.lp); acc.best = Math.max(acc.best, acc.lp); acc.xp += r.xpBase + r.xpRaze; r.unlock = []; while (acc.lv < LEVEL_MAX && acc.xp >= xpNeed(acc.lv)) { acc.xp -= xpNeed(acc.lv); acc.lv++; for (const [l, a] of UNLOCKS) if (l === acc.lv) r.unlock.push(...a); } for (const k of r.unlock) giveCard(k); r.lv1 = acc.lv; r.lp1 = acc.lp; acc.stats.g++; if (win) acc.stats.w++; acc.stats.raze += raze; acc.stats.kill += kill; acc.stats.cm += cap || 0; save(); return r;
}
