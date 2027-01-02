// المقابض، مثل البوربوينت: اللي يختاره يطلع عليه إطار. الزوايا الأربع تكبّره وتصغّره، والمقبض اللي فوقه ينقله وخط يبين وين بينزل.
// الزوايا لبرّا الكلام، فأول ضغطة تكتب مثل أول. والسحب من المقابض بس، فالتمرير بالإصبع ما يتأثر.
import { on, addStyle, overlay, currentLayer, selected, place, ignoreNext, calm } from './core.js';
import { canStyle, levels, target, nowOf, tryOn, keepOn, canSize, scale, spots, beside } from './style.js';
import { hold, repaint } from './wear.js';
import { baseOf, hostOf } from '../../lib/studio-style.js';
import { DOM } from './page.js';
import { finish } from './edit.js';

addStyle(`.st-g{position:absolute;inset:0 auto auto 0;width:0;height:0;pointer-events:none}
.st-g>u{position:absolute;box-sizing:border-box;border:2px solid #86C242;border-radius:5px;box-shadow:0 0 0 1px rgba(3,56,31,.55);text-decoration:none}
.st-g button{all:unset;box-sizing:border-box;position:absolute;width:44px;height:44px;pointer-events:auto;touch-action:none;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}
.st-g i{position:absolute;box-sizing:border-box;width:16px;height:16px;margin:-8px 0 0 -8px;border:3px solid #017F55;border-radius:50%;background:#fff;box-shadow:0 1px 5px rgba(3,40,23,.45)}
.st-g .mv{cursor:grab}.st-g .mv i{left:50%;top:50%;width:38px;height:22px;margin:-11px 0 0 -19px;border:0;border-radius:11px;background:#017F55 radial-gradient(circle,#fff 1.6px,transparent 2px) 50% 50%/8px 8px}
.st-g .mv i{background-clip:content-box;padding:3px 7px;box-shadow:0 0 0 11px #017F55 inset,0 1px 6px rgba(3,40,23,.5)}
.st-g .mv i::after{content:"";position:absolute;inset:4px 8px;background:radial-gradient(circle,#fff 1.5px,transparent 2px) 50% 50%/7px 7px}.st-g .mv.up i{rotate:90deg}
.st-ov .st-g button:focus-visible{outline:none}.st-g button:focus-visible i{outline:3px solid #86C242;outline-offset:2px}.st-g b{position:absolute;padding:2px 12px;border-radius:99px;background:#03381F;color:#fff;font:700 1rem/1.7 var(--latin);white-space:nowrap;transform:translate(-50%,0);box-shadow:0 2px 10px rgba(3,40,23,.4)}
.st-g.go :is(u,button){opacity:0}.st-g s{position:absolute;border-radius:3px;background:#86C242;box-shadow:0 0 0 1.5px #03381F}
.st-going{opacity:.28!important;outline:3px dashed #B8372A!important;outline-offset:3px}.st-grips .st-sel{outline-color:transparent!important}.st-drags,.st-drags *{cursor:grabbing!important}.st-mv{opacity:.6;position:relative;z-index:50;pointer-events:none!important}`);

const TIP = { size: 'غيّر الحجم. السهم فوق يكبّر، وتحت يصغّر', move: 'انقله. السهم فوق أو تحت' };
let g = null, busy = null; // g: { t, o, box, … } الظاهر. busy: يسحب الحين
/** حدود الشي نفسه: الكلام بقد كلامه، مو بعرض الصفحة */
function bounds(t) {
  const el = t.kind === 'text' ? hostOf(t.el, DOM, 'text') : t.el, c = t.kind === 'text' && !t.btn && el.ownerDocument.defaultView.getComputedStyle(el); if (!c || parseFloat(c.borderTopWidth) > 0 || !/^rgba\(0, 0, 0, 0\)$|transparent/.test(c.backgroundColor)) return el.getBoundingClientRect(); // زر أو وسم له لوح: الإطار حول لوحه
  const r = el.ownerDocument.createRange(); r.selectNodeContents(el); const b = r.getBoundingClientRect(); return b.width ? b : el.getBoundingClientRect();
}
// وين يوقف مقبض النقل: أول جهة حول الإطار ما فيها كلام ولا صورة. up: المقبض واقف على الجنب
const SIDES = [['top', 0], ['left', 1], ['right', 1], ['bottom', 0], ['topLeft', 0], ['topRight', 0]];
function spotAt(side, l, r, t, m) { const x = (l + r) / 2, y = (t + m) / 2, slim = r - l < 76; return { top: [x, t - (slim ? 24 : 13)], left: [l - 21, y], right: [r + 21, y], bottom: [x, m + (slim ? 24 : 13)], topLeft: [l + 34, t - 13], topRight: [r - 34, t - 13] }[side]; }
/** كم يغطي من اللي حوله. الكلام بقد كلامه */
function bestSide(l, r, t, m) {
  const W = g.doc.documentElement.clientWidth, mine = inner(g.t), near = []; for (const u of currentLayer().idx.units) { if (u.kind === 'link' || mine.contains(u.el) || (u.kind === 'image' && u.el.contains(mine))) continue; const a = u.el.getBoundingClientRect(); if (!a.width || a.bottom < t - 60 || a.top > m + 60 || a.right < l - 60 || a.left > r + 60) continue; if (u.kind === 'image') { if (a.width * a.height < 250000) near.push(a); continue; } const q = g.doc.createRange(); q.selectNodeContents(u.el); near.push(q.getBoundingClientRect()); }
  let best = null; for (const [side, up] of SIDES) { const [cx, cy] = spotAt(side, l, r, t, m), w = up ? 11 : 19, h = up ? 19 : 11; if (cx - w < 1 || cx + w > W - 1 || cy - h + g.win.scrollY < 1) continue; const cost = near.reduce((n, a) => n + Math.max(0, Math.min(a.right, cx + w) - Math.max(a.left, cx - w)) * Math.max(0, Math.min(a.bottom, cy + h) - Math.max(a.top, cy - h)), 0); if (!best || cost < best[0] - 1) best = [cost, side, up]; if (!cost) break; }
  return best ? best.slice(1) : ['top', 0];
}
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
function clear() { if (!g) return; g.o.remove(); g.doc.documentElement.classList.remove('st-grips'); g = null; }
function show(r) {
  clear(); const L = currentLayer(); if (!L || !r || !canStyle(r)) return; const t = target(r), d = L.doc, mk = (tag, cls) => { const e = d.createElement(tag); if (cls) e.className = cls; return e; };
  const box = mk('div', 'st-g'), edge = mk('u'), say = mk('b'), line = mk('s'), size = canSize(t) && !(t.kind === 'block' && t.el.dataset.sb === 'head'), corners = []; say.hidden = line.hidden = true; box.append(edge);
  if (size) for (const [x, y] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const b = mk('button'); b.type = 'button'; b.dataset.c = `${x}${y}`; b.style.cursor = x === y ? 'nwse-resize' : 'nesw-resize'; b.tabIndex = corners.length ? -1 : 0; if (corners.length) b.setAttribute('aria-hidden', 'true'); else b.setAttribute('aria-label', TIP.size); b.append(mk('i')); b.addEventListener('pointerdown', (e) => resize(e, x, y)); b.addEventListener('keydown', (e) => keySize(e)); corners.push([b, x, y]); box.append(b); }
  let mv = null; if (spots(t).n > 1) { mv = mk('button', 'mv'); mv.type = 'button'; mv.setAttribute('aria-label', TIP.move); mv.append(mk('i')); mv.addEventListener('pointerdown', drag); mv.addEventListener('keydown', keyMove); box.append(mv); }
  box.append(line, say); g = { t, r, doc: d, win: L.win, box, edge, say, line, corners, mv, base: t.kind === 'image' ? baseOf(t.el, DOM, 'image') : null, px: t.kind === 'text' ? basePx(t) : 0 }; g.o = overlay('', { el: box, at: 'free', find: () => (t.el.isConnected ? t.el : null) }); d.documentElement.classList.add('st-grips'); sit();
}
/** حجم الخط الأصلي بالبكسل: نقرأه بلا الحجم اللي عليه */
const basePx = (t) => { const h = hostOf(t.el, DOM, 'text'), c = [...h.classList].filter((x) => x === 'sx-s'); h.classList.remove(...c); const n = parseFloat(h.ownerDocument.defaultView.getComputedStyle(h).fontSize); h.classList.add(...c); return n; };
const label = (s) => (g.px ? String(Math.round((g.px * s) / 100)) : s + '%');
function sit() {
  if (!g || !g.t.el.isConnected) return; const app = document.querySelector('.st-app'); g.box.hidden = app.matches('.reviewing,.ordering,.showing'); const b = bounds(g.t), X = g.win.scrollX, Y = g.win.scrollY, W = g.doc.documentElement.clientWidth, full = g.t.kind === 'block', p = full ? -3 : 5;
  g.box.style.left = g.box.style.top = '0'; if (!b.width) { g.box.hidden = true; return; } const l = Math.max(b.left - p, 1), r = Math.min(b.right + p, W - 1), t = b.top - p + Y, m = b.bottom + p + Y; Object.assign(g.edge.style, { left: l + X + 'px', top: t + 'px', width: r - l + 'px', height: m - t + 'px' });
  for (const [e, x, y] of g.corners) { const cx = x > 0 ? r : l, cy = y > 0 ? m : t, hx = clamp(cx - (x > 0 ? 8 : 36), 0, W - 44), hy = Math.max(0, cy - (y > 0 ? 8 : 36)); e.style.left = hx + X + 'px'; e.style.top = hy + 'px'; e.firstChild.style.left = clamp(cx, 9, W - 9) - hx + 'px'; e.firstChild.style.top = Math.max(cy, 9) - hy + 'px'; }
  if (g.mv) { const key = [r - l, m - t, W].map(Math.round).join(); if (!full && g.key !== key && !busy) { g.key = key; g.side = bestSide(l, r, t - Y, m - Y); g.mv.classList.toggle('up', !!g.side[1]); } const [cx, cy] = full ? [r - 52, t + 24] : spotAt(g.side?.[0] ?? 'top', l, r, t, m); g.mv.style.left = clamp(cx - 22, 0, W - 44) + X + 'px'; g.mv.style.top = Math.max(0, cy - 22) + 'px'; }
}

// ---------- الحجم ----------
const sayAt = (x, y, text) => { g.say.hidden = false; g.say.textContent = text; g.say.style.left = clamp(x, 40, g.doc.documentElement.clientWidth - 40) + g.win.scrollX + 'px'; g.say.style.top = y + g.win.scrollY - 62 + 'px'; };
function grab(e) { if (e.button > 0 || busy) return false; e.preventDefault(); e.stopPropagation(); finish(); e.currentTarget.setPointerCapture?.(e.pointerId); return true; }
/** يتابع الإصبع لين يرفعه: move مرة في كل إطار، وend(true) لو اكتمل */
function follow(e, move, end) {
  const el = e.currentTarget, win = g.win; let last = e, raf = 0; const mv = (x) => { last = x; raf ||= win.requestAnimationFrame(() => { raf = 0; if (busy) move(last); }); }, up = (x) => done(x.type === 'pointerup'), key = (x) => { if (x.key === 'Escape') { x.preventDefault(); x.stopPropagation(); done(false); } };
  const done = (ok) => { if (raf) { win.cancelAnimationFrame(raf); raf = 0; if (ok) move(last); } el.removeEventListener('pointermove', mv); for (const k of ['pointerup', 'pointercancel']) el.removeEventListener(k, up); win.removeEventListener('keydown', key, true); busy = null; g?.doc.documentElement.classList.remove('st-drags'); ignoreNext(); end(ok); if (g) { g.say.hidden = g.line.hidden = true; sit(); } };
  busy = { done }; g.doc.documentElement.classList.add('st-drags'); el.addEventListener('pointermove', mv); for (const k of ['pointerup', 'pointercancel']) el.addEventListener(k, up); win.addEventListener('keydown', key, true); return () => last;
}
function resize(e, ox, oy) {
  if (!grab(e)) return; const { t, base } = g, b = bounds(t), s0 = nowOf(t).s ?? 100, x0 = e.clientX, y0 = e.clientY, half = clamp(Math.hypot(b.width, b.height) / 2, 70, 260), max = t.piece?.grow === false ? 100 : Infinity; let s = s0;
  const ratio = (dx, dy) => { if (!base) return 1 + (ox * dx + oy * dy) / Math.SQRT2 / half; const w = ((ox * dx) / b.width) * (base.fit === 'panel' ? 1 : 2), v = (oy * dy) / b.height; return 1 + (base.fit === 'wide' || base.fit === 'panel' ? w : Math.abs(v) >= Math.abs(w) || (w > 0 && v >= 0) ? v : w); };
  follow(e, (x) => { s = Math.min(max, scale(s0 * ratio(x.clientX - x0, x.clientY - y0))); tryOn(t, { s: s === 100 ? null : s }); sit(); sayAt(x.clientX, x.clientY, max === 100 && s === 100 ? 'مالية مكانها' : label(s)); }, (ok) => { if (ok && s !== s0) keepOn(t, { s: s === 100 ? null : s }); else { hold(null); repaint(); } });
}
function keySize(e) { const d = { ArrowUp: 1, ArrowRight: 1, '+': 1, '=': 1, ArrowDown: -1, ArrowLeft: -1, '-': -1 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); finish(); const s = scale((nowOf(g.t).s ?? 100) + d * 5), m = g.t.piece?.grow === false ? Math.min(100, s) : s; keepOn(g.t, { s: m === 100 ? null : m }); sit(); }

// ---------- المكان ----------
const inner = (t) => (t.kind === 'text' || t.kind === 'image' ? t.piece.el : t.el);
function drag(e) {
  if (!grab(e)) return; const { t, win, line } = g, x = spots(t), me = inner(t), others = x.list.filter((k) => k !== me), side = beside(x.list), x0 = e.clientX, y0 = e.clientY, sy = win.scrollY, H = win.innerHeight; let to = x.i, roll = 0, at = e; if (t.kind !== 'block') { me.classList.add('st-mv'); g.box.classList.add('go'); }
  const step = (p) => {
    at = p; if (t.kind !== 'block') me.style.setProperty('translate', `${p.clientX - x0}px ${p.clientY - y0 + win.scrollY - sy}px`); to = 0; let hit = null;
    others.forEach((k, i) => { const b = k.getBoundingClientRect(); if (!b.width) return; const mid = b.left + b.width / 2, before = b.bottom < p.clientY ? true : b.top > p.clientY ? false : side ? mid > p.clientX : b.top + b.height / 2 < p.clientY; if (before) { to = i + 1; hit = [b, 1]; } else hit ??= [b, 0]; if (!before && hit[1] && to === i) { const a = hit[0]; if (!side || Math.abs(a.top - b.top) < a.height / 2) hit = [a, 1, b]; } });
    if (!hit) return; const [b, after, next] = hit, X = win.scrollX, Y = win.scrollY; line.hidden = false; const rtl = win.getComputedStyle(me.parentElement).direction === 'rtl';
    if (side) { const edge = after ? (rtl ? b.left : b.right) : rtl ? b.right : b.left, mid = next ? (edge + (rtl ? next.right : next.left)) / 2 : edge + (after === rtl ? -7 : after ? 7 : rtl ? 7 : -7); Object.assign(line.style, { left: mid - 3 + X + 'px', top: b.top + Y + 'px', width: '6px', height: b.height + 'px' }); }
    else { const y = next ? (b.bottom + next.top) / 2 : after ? b.bottom + 7 : b.top - 7; Object.assign(line.style, { left: b.left + X + 'px', top: y - 3 + Y + 'px', width: b.width + 'px', height: '6px' }); }
  };
  const tick = () => { if (!busy) return; const v = at.clientY < 70 ? at.clientY - 70 : at.clientY > H - 110 ? at.clientY - H + 110 : 0; if (v) { win.scrollBy(0, v / 5); step(at); } roll = win.requestAnimationFrame(tick); }; roll = win.requestAnimationFrame(tick);
  follow(e, step, (ok) => { win.cancelAnimationFrame(roll); g?.box.classList.remove('go'); me.classList.remove('st-mv'); me.style.removeProperty('translate'); if (ok && to !== x.i) { const a = me.getBoundingClientRect(); x.move(to); repaint(); const b = me.getBoundingClientRect(); if (!calm() && t.kind !== 'block') me.animate([{ translate: `${clamp(a.left - b.left, -60, 60)}px ${clamp(a.top - b.top, -60, 60)}px` }, { translate: '0 0' }], { duration: 200, easing: 'cubic-bezier(.2,.8,.2,1)' }); if (b.top < 20 || b.bottom > H - 90) me.scrollIntoView({ block: 'center', behavior: 'auto' }); } place(); });
}
function keyMove(e) { const d = { ArrowUp: -1, ArrowRight: -1, ArrowDown: 1, ArrowLeft: 1 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); finish(); const x = spots(g.t); if (x.list[x.i + d]) { x.move(x.i + d); repaint(); place(); g.mv?.focus(); } }

/** زاوية الحجم ومقبض النقل، لـ«ورّني وين» */
export const handles = () => g && { size: g.corners[3]?.[0].firstChild, move: g.mv?.firstChild };
export function start() {
  on('select', show); on('deselect', () => { busy?.done(false); clear(); }); on('leave', () => { busy?.done(false); clear(); }); on('place', () => sit());
  on('fmt:at', show); on('fmt:shut', () => show(selected())); on('ordering', () => sit()); on('drafts', () => { if (!g || busy) return; const r = selected(); if (!g.t.el.isConnected) r ? show(r) : clear(); else if (!!g.mv !== spots(g.t).n > 1) show(g.r); else sit(); });
}
