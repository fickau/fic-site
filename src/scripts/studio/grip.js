// المقابض، مثل البوربوينت: اللي يختاره يطلع عليه إطار. الزوايا الأربع تكبّره وتصغّره، والمقبض اللي فوقه ينقله وخط يبين وين بينزل.
// الزوايا لبرّا الكلام، فأول ضغطة تكتب مثل أول. والسحب من المقابض بس، فالتمرير بالإصبع ما يتأثر.
import { on, addStyle, overlay, currentLayer, selected, place, ignoreNext, calm, toast } from './core.js';
import { canStyle, target, nowOf, tryOn, keepOn, canSize, scale, spots, beside, canAlign, alignOf, setAlign, roomy, her, askTiny } from './style.js';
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
.st-going{opacity:.28!important;outline:3px dashed #B8372A!important;outline-offset:3px}.st-grips .st-sel{outline-color:transparent!important}.st-drags,.st-drags *{cursor:grabbing!important;transition:none!important}.st-grips :is(.alb,.two>a,figure,.sp-g a) img{transition:none!important}.st-grips :is(.alb,.two>a,figure,.sp-g a):hover img{transform:none!important}.st-mv{opacity:.6;position:relative;z-index:50;pointer-events:none!important}`);

const TIP = { size: 'غيّر الحجم. السهم فوق يكبّر، وتحت يصغّر', move: 'انقله. السهم فوق أو تحت، ويمين أو يسار' };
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
  let mv = null; if (movable(t)) { mv = mk('button', 'mv'); mv.type = 'button'; mv.setAttribute('aria-label', TIP.move); mv.append(mk('i')); mv.addEventListener('pointerdown', (e) => { const [c] = [[mv], ...corners].map((k) => { const i = k[0].firstChild.getBoundingClientRect(); return [k, Math.hypot(i.left + i.width / 2 - e.clientX, i.top + i.height / 2 - e.clientY)]; }).sort((a, z) => a[1] - z[1])[0]; c[0] === mv ? drag(e) : resize(e, c[1], c[2]); }); /* الشي الصغير تتقارب مقابضه: اللي أقرب لإصبعه */ mv.addEventListener('keydown', keyMove); box.append(mv); }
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
  const done = (ok) => { if (raf) { win.cancelAnimationFrame(raf); raf = 0; if (ok) move(last); } el.removeEventListener('pointermove', mv); for (const k of ['pointerup', 'pointercancel']) el.removeEventListener(k, up); win.removeEventListener('keydown', key, true); busy = null; ignoreNext(); end(ok); el.ownerDocument.documentElement.classList.remove('st-drags'); if (g) { g.say.hidden = g.line.hidden = true; sit(); } };
  busy = { done }; g.doc.documentElement.classList.add('st-drags'); el.addEventListener('pointermove', mv); for (const k of ['pointerup', 'pointercancel']) el.addEventListener(k, up); win.addEventListener('keydown', key, true); return () => last;
}
/** translate جوّا عنصر مكبّر ينضرب في تكبيره، فنقسمه عليه. والكلام اللي وسط سطر ما يسمع translate، فيتحرك بـleft وtop */
const zoomOf = (e) => { if (e.currentCSSZoom) return e.currentCSSZoom; let z = 1; for (let x = e; x?.nodeType === 1; x = x.parentElement) z *= parseFloat(x.ownerDocument.defaultView.getComputedStyle(x).zoom) || 1; return z; };
function shift(el, x, y) { const z = zoomOf(el), S = el.style, line = el.ownerDocument.defaultView.getComputedStyle(el).display === 'inline', put = (k, v) => (x || y ? S.setProperty(k, v) : S.removeProperty(k)); if (!line) return put('translate', `${x / z}px ${y / z}px`); put('position', 'relative'); put('left', x / z + 'px'); put('top', y / z + 'px'); }
/** ينزل من تحت يده لمكانه في الصفحة، والإطار والمقابض تمشي معه لين يوقف */
function settle(el, x, y) {
  shift(el, 0, 0); if (calm() || Math.hypot(x, y) < 2) return place(); const z = zoomOf(el), win = el.ownerDocument.defaultView, a = el.animate([{ translate: `${x / z}px ${y / z}px` }, { translate: '0 0' }], { duration: 200, easing: 'cubic-bezier(.2,.8,.2,1)' });
  const walk = () => { if (a.playState !== 'running') return; if (!busy) sit(); win.requestAnimationFrame(walk); }; walk(); a.finished.then(place, place);
}
// الزاوية اللي يمسكها تمشي مع السهم، والثابتة هي المقابلة لها. ولما يرفع يده ينزل الشي لمكانه في الصفحة
function resize(e, ox, oy) {
  if (!grab(e)) return; const { t, base, win } = g, b = bounds(t), s0 = nowOf(t).s ?? 100, x0 = e.clientX, y0 = e.clientY, max = t.piece?.grow === false ? 100 : Infinity, me = inner(t), D = [b.width * ox, b.height * oy]; let s = s0, mv = [0, 0], full = false;
  const far = (q) => [ox > 0 ? q.left : q.right, oy > 0 ? q.top : q.bottom], [fx, fy] = far(b), near = Math.min(3, 1400 / Math.hypot(b.width, b.height)), wear = (v) => { s = Math.min(max, scale(v, near)); tryOn(t, { s: s === 100 ? null : s }); };
  // اللي عرضه ثابت والكلام يلتف فيه (فقرة، بطاقة، قسم): طوله اللي يتبع السهم، فنضبط الحجم لين يوصل الطول
  const wraps = t.kind === 'block' || t.kind === 'card' || (t.kind === 'text' && !t.btn && b.height > (g.px * s0 * 2.3) / 100);
  const fit = (dx, dy) => { const v = Math.max(0.02, 1 + dy / D[1]), d = 1 + (dx * D[0] + dy * D[1]) / (D[0] ** 2 + D[1] ** 2); if (!wraps) {
      const tall = base && /^(crop|tall|flat)$/.test(base.fit) && (base.fit === 'flat' || s0 * v >= 100), goal = Math.max(0.02, tall ? v : d); let n = s0 * goal, was = 0; wear(n);
      for (let i = 0; t.kind === 'image' && i < 3; i++) { const q = bounds(t), is = tall ? q.height / b.height : (q.width * b.width + q.height * b.height) / (b.width ** 2 + b.height ** 2); if (Math.abs(goal / is - 1) < 0.015 || Math.abs(is - was) < 0.002) break; was = is; wear((n *= goal / is)); } // عرضها هنا محدود بالشاشة، فالنسبة ما تبان بنفسها
      return;
    }
     const want = Math.max(0.02, v + (dx / D[0]) * Math.max(0, 1 - Math.abs(dy) / 30)), k = s0 * Math.sqrt(want), high = () => bounds(t).height > want * b.height + 1; let lo = want > 1 ? s0 : k / 1.25, hi = want > 1 ? k * 1.25 : s0; wear(hi); if (!high()) return; for (let i = 0; i < 6; i++) { const n = (lo + hi) / 2; wear(n); high() ? (hi = n) : (lo = n); } wear(lo); };
  follow(e, (x) => {
    shift(me, 0, 0); fit(x.clientX - x0, x.clientY - y0); let q = bounds(t); full = max === 100 && s === 100; if (s > s0 && Math.abs(q.width - b.width) < 1 && Math.abs(q.height - b.height) < 1) { full = true; wear(s0); q = bounds(t); } /* مالية الشاشة: ما نحفظ رقم ما يغيّر شي قدامه */ const [nx, ny] = far(q); if (t.kind === 'block') { if (oy < 0) win.scrollBy({ top: ny - fy, behavior: 'instant' }); } else { mv = [wraps ? 0 : fx - nx, fy - ny]; shift(me, ...mv); } sit(); sayAt(x.clientX, x.clientY, full ? 'مالية مكانها' : label(s));
  }, (ok) => { shift(me, 0, 0); if (ok && s !== s0) keepOn(t, { s: s === 100 ? null : s }); else { hold(null); repaint(); } settle(me, ...mv); if (ok) askTiny(t); });
}
function keySize(e) { const d = { ArrowUp: 1, ArrowRight: 1, '+': 1, '=': 1, ArrowDown: -1, ArrowLeft: -1, '-': -1 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); finish(); const s = scale((nowOf(g.t).s ?? 100) + d * 5), m = g.t.piece?.grow === false ? Math.min(100, s) : s; keepOn(g.t, { s: m === 100 ? null : m }); sit(); }

// ---------- المكان ----------
const inner = (t) => (t.kind === 'text' || t.kind === 'image' ? t.piece.el : t.el);
/** ينتقل فوق أو تحت، أو يمين ويسار */
const movable = (t) => spots(t).n > 1 || canAlign(t), SIDE = { start: 'يمين', center: 'الوسط', end: 'يسار' };
// المكان من الشي المسحوب نفسه، مو من الإصبع: أول ما يعدّي طرفه نص اللي جنبه، ياخذ مكانه. والسحب يمين ويسار يغيّر محاذاته. وما يرجع وهو ساكت
function drag(e) {
  if (!grab(e)) return; const { t, win, line } = g, x = spots(t), me = inner(t), others = x.list.filter((k) => k !== me), side = x.n > 1 && beside(x.list), x0 = e.clientX, y0 = e.clientY, sy = win.scrollY, H = win.innerHeight, b0 = bounds(t), al = canAlign(t) && !side; let to = x.i, roll = 0, at = e, want = null; if (t.kind !== 'block') { me.classList.add('st-mv'); g.box.classList.add('go'); }
  /** أقرب محاذاة لوسطه. الأماكن متقاربة (كلام مالي السطر)؟ خطوة وحدة لجهة السحب */
  const aim = (dx) => {
    const c = me.parentElement.getBoundingClientRect(), now = alignOf(t) || 'center', w = b0.width / 2, mid = b0.left + w + dx, keys = ['start', 'center', 'end'], k = keys.indexOf(now), at1 = { start: c.right - w, center: (c.left + c.right) / 2, end: c.left + w }, near = keys.reduce((a, q) => (Math.abs(at1[q] - mid) < Math.abs(at1[a] - mid) ? q : a));
    want = at1.start - at1.end > 90 && (near !== now || Math.abs(dx) < 60) ? near : keys[clamp(k + (dx < 0 ? 1 : -1), 0, 2)]; line.hidden = false; const X = { start: c.right, center: (c.left + c.right) / 2, end: c.left }[want]; Object.assign(line.style, { left: clamp(X - 3, 2, win.innerWidth - 8) + win.scrollX + 'px', top: b0.top + sy - 12 + 'px', width: '6px', height: b0.height + 24 + 'px' });
  };
  const step = (p) => {
    at = p; const dx = p.clientX - x0, dy = p.clientY - y0 + win.scrollY - sy; if (t.kind !== 'block') shift(me, dx, dy); want = null; line.hidden = true; if (al && Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 0.9) { to = x.i; return aim(dx); }
    const m = t.kind === 'block' ? { left: b0.left, right: b0.right, top: p.clientY - 1, bottom: p.clientY + 1 } : me.getBoundingClientRect(), cy = (m.top + m.bottom) / 2; to = 0; let hit = null;
    others.forEach((k, i) => { const b = k.getBoundingClientRect(); if (!b.width) return; const late = i >= x.i, mx = b.left + b.width / 2, my = b.top + b.height / 2, before = side ? (b.bottom < cy ? true : b.top > cy ? false : late ? m.left < mx : m.right <= mx) : late ? m.bottom > my : m.top >= my; if (before) { to = i + 1; hit = [b, 1]; } else hit ??= [b, 0]; if (!before && hit[1] && to === i) { const a = hit[0]; if (!side || Math.abs(a.top - b.top) < a.height / 2) hit = [a, 1, b]; } });
    if (!hit || to === x.i) return; const [b, after, next] = hit, X = win.scrollX, Y = win.scrollY; line.hidden = false; const rtl = win.getComputedStyle(me.parentElement).direction === 'rtl';
    if (side) { const edge = after ? (rtl ? b.left : b.right) : rtl ? b.right : b.left, mid = next ? (edge + (rtl ? next.right : next.left)) / 2 : edge + (after === rtl ? -7 : after ? 7 : rtl ? 7 : -7); Object.assign(line.style, { left: mid - 3 + X + 'px', top: b.top + Y + 'px', width: '6px', height: b.height + 'px' }); }
    else { const y = next ? (b.bottom + next.top) / 2 : after ? b.bottom + 7 : b.top - 7; Object.assign(line.style, { left: b.left + X + 'px', top: y - 3 + Y + 'px', width: b.width + 'px', height: '6px' }); }
  };
  const tick = () => { if (!busy) return; const v = at.clientY < 70 ? at.clientY - 70 : at.clientY > H - 110 ? at.clientY - H + 110 : 0; if (v) { win.scrollBy(0, v / 5); step(at); } roll = win.requestAnimationFrame(tick); }; roll = win.requestAnimationFrame(tick);
  follow(e, step, (ok) => {
    win.cancelAnimationFrame(roll); g?.box.classList.remove('go'); const a = me.getBoundingClientRect(), dx = at.clientX - x0, dy = at.clientY - y0 + win.scrollY - sy, far = Math.hypot(dx, dy) > 24; me.classList.remove('st-mv'); shift(me, 0, 0);
    if (ok && want) { const now = alignOf(t); want !== now && !roomy(t) ? setAlign(t, want) : toast(roomy(t) || `${her(t) ? 'هي' : 'هو'} على ${SIDE[want]} أصلًا.`); }
    else if (ok && to !== x.i) { x.move(to); repaint(); const c = me.getBoundingClientRect(); if (c.top < 20 || c.bottom > H - 90) me.scrollIntoView({ block: 'center', behavior: 'auto' }); }
    else if (ok && far) toast(x.n < 2 || (x.i === 0 && dy < 0 && Math.abs(dy) > Math.abs(dx)) || (x.i === x.n - 1 && dy > 0 && dy > Math.abs(dx)) ? x.why : `ما تنحط هنا. من «${her(t) ? 'مكانها' : 'مكانه'}» تختار فوق أو تحت.`, { ms: 6000 });
    const b = me.getBoundingClientRect(); t.kind === 'block' ? place() : settle(me, a.left - b.left, a.top - b.top);
  });
}
function keyMove(e) {
  const d = { ArrowUp: -1, ArrowRight: -1, ArrowDown: 1, ArrowLeft: 1 }[e.key], { t } = g; if (!d) return; e.preventDefault(); e.stopPropagation(); finish(); const x = spots(t), flat = /Left|Right/.test(e.key) && canAlign(t) && !(x.n > 1 && beside(x.list));
  if (flat) { const keys = ['start', 'center', 'end'], n = keys[clamp(keys.indexOf(alignOf(t) || 'center') + d, 0, 2)]; if (roomy(t)) return toast(roomy(t)); setAlign(t, n); } else if (x.list[x.i + d]) { x.move(x.i + d); repaint(); } else return; place(); g.mv?.focus();
}

/** زاوية الحجم ومقبض النقل، لـ«ورّني وين» */
export const handles = () => g && { size: g.corners[3]?.[0].firstChild, move: g.mv?.firstChild };
export function start() {
  on('select', show); on('deselect', () => { busy?.done(false); clear(); }); on('leave', () => { busy?.done(false); clear(); }); on('place', () => sit());
  on('fmt:at', show); on('fmt:shut', () => show(selected())); on('ordering', () => sit()); on('drafts', () => { if (!g || busy) return; const r = selected(); if (!g.t.el.isConnected) r ? show(r) : clear(); else if (!!g.mv !== movable(g.t)) show(g.r); else sit(); });
}
