// «الشرائح»: الصفحة مثل العرض، وكل قسم فيها شريحة. لابتوب: عمود يمين. جوال: صف مصغّرات فوق الشريط.
// المصغّرة هي القسم نفسه مصغّر، مو رسمة: كلها في إطار واحد بلا سكربتات ولا مقاطع، والصور نفسها اللي انفتحت. ما ينرسم إلا اللي باين، وواحد واحد وقت ما يهدأ المتصفح.
// وهنا «اعرضها»: الصفحة ملو الشاشة مثل ما يشوفها الزائر.
import { S, h, icon, on, sheet, closeSheet, toast, select, selected, deselect, asBlock, currentLayer, mineDrafts, lockOf, find, parseAid, firstId, nameOf, calm, wide, keep, backable, place, addStyle, free, draft, newId, canPage, few } from './core.js';
import { mates, sortTo, arrows, cardsIn, dropNew, newOf, addable } from './order.js';
import { openAdd } from './add.js';
import { noun } from './names.js';
import { LOOK_CSS } from './page.js';
import { marks } from './marks.js';
import { sendTo } from './team.js';
import { openStyle, canStyle, goneIn, goneSheet } from './style.js';

const $ = (q, r = document) => r.querySelector(q), app = () => $('.st-app');
const PLAY = 'M8 5.5v13l10.5-6.5z', EYE = 'M4 4l16 16M9.9 5.2A9.6 9.6 0 0 1 12 5c5 0 8.5 4 9.5 7a13 13 0 0 1-2.6 4M6.5 7.4A12.6 12.6 0 0 0 2.5 12c1 3 4.5 7 9.5 7a9.7 9.7 0 0 0 4.5-1.1', LOCK = 'M6.5 10.5h11v9h-11zM8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5', DOTS = 'M5.5 12h.01M12 12h.01M18.5 12h.01';

// ---------- الشرائح ----------
// القسم اللي داخل قسم جزء من شريحته، وشريط الأقسام والنوافذ ما هي شرائح
const slidesIn = (L) => [...L.doc.querySelectorAll('#main [data-sb]')].filter((e) => !e.matches('nav,dialog,[role=dialog],[data-sb=people]') && !e.parentElement.closest('[data-sb]') && (e.offsetHeight > 24 || e.dataset.stOff));
let items = [], cur = null, drag = null;
const info = (k) => S.map.pages[S.page]?.blocks?.find((b) => b.k === k);
const nameIt = (it) => info(it.k)?.label || $('h1,h2,h3', it.el)?.textContent.trim() || 'شريحة جديدة';
const may = () => canPage(S.dept, S.page) && !S.frozen;

const strip = h('ol', { class: 'st-sl-l' }), shot = h('iframe', { class: 'st-sl-f', title: '', tabindex: '-1', 'aria-hidden': 'true', inert: true, sandbox: 'allow-same-origin', srcdoc: '<!doctype html><html lang="ar" dir="rtl"><head></head><body></body></html>' });
const inner = h('div', { class: 'st-sl-i' }, shot, strip), view = h('div', { class: 'st-sl-v' }, inner);
const fold = h('button', { type: 'button', class: 'st-sl-x', onclick: () => folded(!app().classList.contains('sl-off')) }, h('span', {}), icon('down'));
const box = h('aside', { class: 'st-slides', 'aria-label': 'شرائح الصفحة' }, h('button', { type: 'button', class: 'st-sl-n', onclick: () => addAfter(items.find((x) => x.k === cur) ?? items.at(-1)) }, icon('plus'), h('span', { text: 'شريحة جديدة' })), view, fold);
function folded(v) { app().classList.toggle('sl-off', v); keep.set('sl-off', v || null); fold.setAttribute('aria-expanded', String(!v)); if (!v) layout(); }

function make(k) {
  const it = { k, dirty: true, seen: false }, n = h('span', { class: 'n' }), fr = h('span', { class: 'fr' }), tags = h('span', { class: 'tg' });
  it.b = h('button', { type: 'button', class: 'st-sl', onclick: () => { if (moved) return; tap(it); }, oncontextmenu: (e) => { e.preventDefault(); if (wide()) menu(it); } }, n, fr, tags);
  it.m = h('button', { type: 'button', class: 'st-sl-m', tabindex: '-1', onclick: () => menu(it) }, icon(DOTS));
  it.p = h('button', { type: 'button', class: 'st-sl-p', tabindex: '-1', onclick: () => addAfter(it) }, h('span', {}, icon('plus')));
  it.li = h('li', { 'data-k': k }, it.b, it.m, it.p); Object.assign(it, { n, fr, tags }); it.b.addEventListener('pointerdown', (e) => down(it, e)); eye.observe(it.b); return it;
}
const eye = new IntersectionObserver((es) => { for (const e of es) { const it = items.find((x) => x.b === e.target); if (it) it.seen = e.isIntersecting; } pump(); }, { root: view, rootMargin: '150px' });
/** يطابق الشريط مع الصفحة: شريحة زادت، أو راحت، أو تغيّر مكانها */
function build() {
  const L = currentLayer(); if (!L || drag) return; const old = new Map(items.map((x) => [x.k, x])), old0 = new Set(old.keys()), had = items.length && items[0].el.ownerDocument === L.doc;
  items = slidesIn(L).map((el) => { const k = el.dataset.sb, it = old.get(k) ?? make(k); old.delete(k); if (it.el !== el) { it.el = el; it.dirty = true; } return it; });
  for (const it of old.values()) { eye.unobserve(it.b); it.li.remove(); it.slot?.remove(); }
  items.forEach((it, i) => { if (strip.children[i] !== it.li) strip.insertBefore(it.li, strip.children[i] ?? null); }); app().classList.toggle('sl', items.length > 0); const fresh = had && items.find((x) => x.el.dataset.add && !old0.has(x.k) && newOf(x.el)?.now?.kind !== 'hold'); tell(); follow(); layout();
  if (fresh && !selected()) setTimeout(() => { if (fresh.el.isConnected && !selected()) select(asBlock(fresh.el)); }, 150); // الشريحة الجديدة هي المختارة، مثل بوربوينت
}
/** الأرقام والعلامات الصغيرة: قفل، ونقطة للي ما انتشر، و✎ لتعديل ينتظر، و«؟» للي عليها سؤال */
function tell() {
  const on1 = (el) => el && items.find((x) => x.el.contains(el)), sb = (k) => k && $(`#main [data-sb="${CSS.escape(k)}"]`, currentLayer().doc), dot = new Set(), ask = new Set(), pen = new Set(), note = new Set();
  for (const d of mineDrafts()) if (d.page === S.page && !(d.t === 'move' && d.at?.blocks)) { const el = d.t === 'add' ? $(`[data-add="${firstId(d)}"]`, currentLayer().doc) : find(d.aid)?.closest('#main') ? find(d.aid) : sb(d.block ?? parseAid(d.aid)?.block), it = on1(el); if (it) dot.add(it); }
  for (const m of marks()) { const el = m.find?.() ?? find(m.aid), it = el?.nodeType === 1 && !/^p:/.test(m.aid) ? on1(el) : null; if (it) (m.change ? pen : /^note:/.test(m.id) ? note : ask).add(it); }
  items.forEach((it, i) => {
    const off = !!it.el.dataset.stOff, lock = !!lockOf(`b:${S.page}:${it.k}`, it.k), back = it.el.dataset.stOff === 'back', ghost = back || it.el.dataset.stOff === 'old', list = [off && !back && [EYE, 'مخفية', 'off'], back && ['', 'ترجع بعد النشر', 'dot'], lock && [LOCK, 'مقفولة', 'lock'], pen.has(it) && ['✎', 'عليها تعديل', 'pen'], note.has(it) && ['…', 'عليها ملاحظة', 'note'], ask.has(it) && ['؟', 'عليها سؤال', 'ask'], dot.has(it) && !back && ['', 'فيها تعديل ما انتشر', 'dot']].filter(Boolean), name = nameIt(it); it.li.classList.toggle('ghost', ghost); it.fr.textContent = ghost ? name : '';
    it.n.textContent = i + 1; it.li.classList.toggle('off', off && it.el.dataset.stOff !== 'back'); it.name = name; const key = list.map((x) => x[2]).join(); if (it.key !== key) { it.key = key; it.tags.replaceChildren(...list.map(([a, , c]) => h('i', { class: c }, a.length > 2 ? icon(a) : a))); }
    it.b.title = wide() ? name : ''; it.b.setAttribute('aria-label', [`الشريحة ${i + 1}: ${name}`, ...list.map((x) => x[1])].join('، ')); it.m.setAttribute('aria-label', `خيارات الشريحة ${i + 1}`); it.p.setAttribute('aria-label', `شريحة جديدة بعد ${i + 1}`); it.p.hidden = !may(); it.m.hidden = !acts(it).length;
  });
  $('.st-sl-n', box).hidden = !may(); mark();
}
/** الشريحة اللي قدامه الحين */
function follow() {
  const L = currentLayer(); if (!L || !items.length || on1) return; const r = selected(), H = L.win.innerHeight, own = r && items.find((x) => x.el === r.el || x.el.contains(r.el)), seen = own?.el.getBoundingClientRect();
  const it = own && seen.bottom > 0 && seen.top < H ? own : items.findLast((x) => x.el.offsetHeight && x.el.getBoundingClientRect().top <= H * 0.4) ?? items[0]; if (it.k !== cur) { cur = it.k; mark(); near(it); }
}
function mark() { const i = items.findIndex((x) => x.k === cur); items.forEach((it, j) => { j === i ? it.b.setAttribute('aria-current', 'true') : it.b.removeAttribute('aria-current'); it.li.classList.toggle('on', j === i); it.b.tabIndex = j === Math.max(0, i) ? 0 : -1; it.m.tabIndex = it.p.tabIndex = j === i ? 0 : -1; }); fold.firstChild.textContent = `${i + 1} من ${items.length}`; fold.setAttribute('aria-label', `الشرائح، ${i + 1} من ${items.length}`); }
let rolling = 0, next = 0; const scrolled = () => { rolling = Date.now(); next ||= setTimeout(() => { next = 0; follow(); }, 140); };
let hands = 0; // وهو يقلّب الشريط بنفسه ما نسحبه من يده
function near(it) { if (Date.now() - hands < 1500) return; const a = view.getBoundingClientRect(), b = it.li.getBoundingClientRect(); view.scrollBy({ left: b.left < a.left + 8 || b.right > a.right - 8 ? b.left + b.width / 2 - a.left - a.width / 2 : 0, top: b.top < a.top + 8 || b.bottom > a.bottom - 8 ? b.top + b.height / 2 - a.top - a.height / 2 : 0, behavior: calm() ? 'auto' : 'smooth' }); }

function tap(it) { const r = selected(); if (r?.el === it.el) return menu(it); goTo(it); }
function goTo(it, focus) { const L = currentLayer(); cur = it.k; if (!it.el.dataset.stOff) { L.win.scrollTo(0, Math.max(0, it.el.getBoundingClientRect().top + L.win.scrollY - 12)); select(asBlock(it.el)); } else deselect(); cur = it.k; mark(); near(it); if (focus) it.b.focus({ preventScroll: true }); }
function addAfter(it) { if (!may() || !it) return; deselect(); const at = it.el.dataset.stOff ? items[Math.max(0, items.indexOf(it) - 1)] : it, nav = at.el.nextElementSibling; openAdd(nav?.dataset.sb === 'jump' ? 'jump' : at.k); } // بعد العنوان: تحت شريط أقسام الصفحة، مو بينهم

// ---------- وش يسوي فيها ----------
function acts(it) {
  const list = may() && !it.el.dataset.stOff ? mates(it.el) : null, i = list?.indexOf(it.el) ?? -1, r = asBlock(it.el), e = newOf(it.el), b = addable(r), one = b && noun(b.src)?.one, go = (d) => { const want = [...list]; want.splice(i, 1); want.splice(i + d, 0, it.el); put(it, want); };
  if (it.el.dataset.stOff) return !may() ? [] : it.el.dataset.stOff === 'back' ? [['خلها مخفية', () => hide(it, true)]] : [['ارجعها', () => hide(it, false)]];
  return [i > 0 && ['انقلها فوق', () => go(-1)], i >= 0 && i < list.length - 1 && ['انقلها تحت', () => go(1)], canStyle(r) && !filled(it.el) && ['لون الخلفية', () => { select(r); openStyle(r, 'c'); }], b && [`زد ${one ?? 'بطاقة'}`, () => { deselect(); openAdd(b.k, { b }); }], cardsIn(it.k) && ['رتّب اللي داخلها', () => arrows(it.k)], e?.t === 'add' ? may() && ['شيلها', () => { deselect(); dropNew(e); }] : canHide(it) && ['اخفها', () => hide(it, true)], !e && !S.frozen && goneIn(it.k).length > 0 && ['رجّع شي انشال منها', () => goneSheet(it.k)], !e && !S.frozen && ['أرسلها لواحد', () => sendTo(r)]].filter(Boolean);
}
/** صورة أو مقطع ملو الشريحة: خلفيتها ما تبان، فما نعرض لونها */
const filled = (el) => { const r = el.getBoundingClientRect(), a = r.width * r.height; return [...el.querySelectorAll('img,video')].some((i) => { const b = i.getBoundingClientRect(); return b.width * b.height > a * 0.6; }); };
/** «فوق» و«تحت» في سطر واحد */
const rows = (l) => { const up = l.filter((b) => /^انقلها/.test(b.textContent)); return up.length < 2 ? l : [h('div', { class: 'st-pair' }, up), ...l.filter((b) => !up.includes(b))]; };
function menu(it) {
  const l = acts(it); if (!l.length) return; const s = sheet({ title: `الشريحة ${items.indexOf(it) + 1}: ${it.name}`, cls: 'st-slm', body: h('div', { class: 'st-more' }, few(rows(l.map(([t, run]) => h('button', { type: 'button', class: 'st-more-i', onclick: () => { s.close(); run(); } }, h('span', { text: t })))))), onclose: () => { off(); } });
  const L = currentLayer(), out = (e) => { if (!s.el.contains(e.target)) s.close(); }, off = () => { removeEventListener('pointerdown', out, true); L.win.removeEventListener('pointerdown', out, true); }; addEventListener('pointerdown', out, true); L.win.addEventListener('pointerdown', out, true);
  if (wide()) { const r = it.b.getBoundingClientRect(); s.el.style.top = Math.max(8, Math.min(r.top, innerHeight - s.el.offsetHeight - 8)) + 'px'; s.el.style.right = innerWidth - r.left + 8 + 'px'; }
}
/** ترتيب جديد، والصفحة تلحق الشريحة */
function put(it, want) { sortTo(want); build(); goTo(items.find((x) => x.k === it.k) ?? it); toast(`صارت الشريحة رقم ${items.findIndex((x) => x.k === it.k) + 1}.`); }
// الإخفاء: القسم يبقى في الشريط باهت، وما يبان للزوار. كلمة ولي العهد والعنوان ما ينخفون
const canHide = (it) => may() && it.k !== 'head' && it.k !== 'leader' && !it.el.dataset.add && items.filter((x) => !x.el.dataset.stOff).length > 2;
function hide(it, off) {
  const old = /old|back/.test(it.el.dataset.stOff ?? ''); deselect(); const k = it.k; draft({ id: newId(), aid: `b:${S.page}:${k}`, t: 'item', at: { blocks: true, key: k }, now: { [off ? 'off' : 'on']: k }, was: { [off ? 'on' : 'off']: k }, block: k, page: S.page });
  if (old) toast(off ? 'باقية مخفية.' : 'ترجع للصفحة بعد ما تنشر.'); else if (off) toast('انخفت، وباقية في الشرائح.', { label: 'ارجعها', run: () => hide(it, false) }); else { build(); goTo(items.find((x) => x.k === k) ?? it); }
}
function askHide(it) { const e = newOf(it.el), ok = e?.t === 'add' ? may() : canHide(it); if (!ok || it.el.dataset.stOff) return; sheet({ title: e ? 'تشيل هذي الشريحة؟' : 'تخفي هذي الشريحة؟', body: h('p', { text: it.name }), actions: [{ label: e ? 'شيلها' : 'اخفها', kind: 'main', run: () => { if (e) { deselect(); dropNew(e); } else hide(it, true); } }, { label: 'لا' }] }); }
addStyle('@media(max-width:899px){body{padding-bottom:calc(var(--st-pad,6.5rem) + 6.35rem)}}'); // آخر الصفحة يبقى باين فوق المصغّرات

// ---------- السحب: يمسكها وينقلها ----------
let moved = false;
function down(it, e) {
  moved = false; if (e.button > 0 || drag) return; const from = { x: e.clientX, y: e.clientY }, touch = e.pointerType !== 'mouse'; let t = 0; const list = may() ? mates(it.el) : null;
  const begin = () => { if (!list || list.length < 2 || it.el.dataset.stOff) return; drag = { it, from, at: { ...from }, pool: items.filter((x) => list.includes(x.el)) }; app().classList.add('sl-drag'); it.li.classList.add('up'); items.forEach((x) => x.li.classList.toggle('no', !drag.pool.includes(x))); try { navigator.vibrate?.(12); } catch {} it.b.setPointerCapture?.(e.pointerId); slide(); };
  const move = (x) => { const far = Math.hypot(x.clientX - from.x, x.clientY - from.y); if (!drag) { if (touch) { if (far > 9) end(); return; } if (far > 6) begin(); } if (drag) { moved = true; drag.at = { x: x.clientX, y: x.clientY }; } };
  const stop = (x) => { if (drag && x.cancelable) x.preventDefault(); }, end = () => { clearTimeout(t); removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); it.b.removeEventListener('touchmove', stop); if (drag) drop(); };
  addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end); it.b.addEventListener('touchmove', stop, { passive: false }); if (touch) t = setTimeout(() => { moved = true; begin(); }, 320);
}
function slide() {
  if (!drag) return; const { it, at, from, pool } = drag, a = view.getBoundingClientRect(), across = !wide(), p = across ? at.x : at.y, lo = across ? a.left : a.top, hi = across ? a.right : a.bottom, v = p < lo + 40 ? p - lo - 40 : p > hi - 40 ? p - hi + 40 : 0; if (v) view.scrollBy(across ? v / 5 : 0, across ? 0 : v / 5);
  it.li.style.transform = ''; const r = it.b.getBoundingClientRect(); drag.ox ??= from.x - r.left; drag.oy ??= from.y - r.top; it.li.style.transform = across ? `translateX(${at.x - drag.ox - r.left}px)` : `translateY(${at.y - drag.oy - r.top}px)`;
  const t = pool.find((x) => { if (x === it) return false; const b = x.b.getBoundingClientRect(); return across ? at.x > b.left && at.x < b.right : at.y > b.top && at.y < b.bottom; });
  if (t && !(drag.last === t && Date.now() - drag.when < 250)) { drag.last = t; drag.when = Date.now(); const i = items.indexOf(it), j = items.indexOf(t); items.splice(i, 1); items.splice(j, 0, it); j > i ? t.li.after(it.li) : t.li.before(it.li); items.forEach((x, n) => { x.n.textContent = n + 1; }); drag.went = true; }
  layout(); requestAnimationFrame(slide);
}
function drop() { const { it, pool, went } = drag; drag = null; it.li.style.transform = ''; it.li.classList.remove('up'); app().classList.remove('sl-drag'); items.forEach((x) => x.li.classList.remove('no')); layout(); setTimeout(() => { moved = false; }, 60); if (went) put(it, items.filter((x) => pool.includes(x)).map((x) => x.el)); }

// لوحة المفاتيح: الأسهم تتنقل، وCtrl أو Alt معها تنقل الشريحة، وDelete يسأل أول
strip.addEventListener('keydown', (e) => {
  const i = items.findIndex((x) => x.b === document.activeElement), it = items[i]; if (!it) return; const d = { ArrowDown: 1, ArrowLeft: 1, PageDown: 1, ArrowUp: -1, ArrowRight: -1, PageUp: -1 }[e.key], to = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : d ? i + d : null;
  if (d && (e.ctrlKey || e.altKey || e.metaKey)) { e.preventDefault(); const a = acts(it).find(([t]) => t === (d < 0 ? 'انقلها فوق' : 'انقلها تحت')); if (a) { a[1](); items.find((x) => x.k === it.k)?.b.focus(); } return; }
  if (to !== null) { e.preventDefault(); if (items[to]) goTo(items[to], true); } else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); askHide(it); } else if (e.key === 'ContextMenu' || (e.key === 'F10' && e.shiftKey)) { e.preventDefault(); menu(it); }
});

// ---------- رسم المصغّرات ----------
// عرض الصفحة وطولها ينحسبون من الصفحة المفتوحة، مو من إطار المصغّرات: نبدّل vw وvh وشروط العرض بقيمتها، فالمصغّرة تطلع مثل الصفحة بالضبط مهما كان مقاس الإطار
const UNIT = /(-?\d*\.?\d+)[sld]?(vw|vh|vi|vb|vmin|vmax)\b/g, px = (n, u) => n * (u === 'px' ? 1 : 16);
const units = (t, W, H) => t.replace(UNIT, (_, n, u) => +((n * { vw: W, vi: W, vh: H, vb: H, vmin: Math.min(W, H), vmax: Math.max(W, H) }[u]) / 100).toFixed(2) + 'px');
const yes = (v) => (v ? '(min-width:0)' : '(max-width:0)'), cmp = (a, op, b) => (op === '<=' ? a <= b : op === '<' ? a < b : op === '>=' ? a >= b : a > b);
export const fixed = (q, W, H) => q.replace(/\(\s*(min|max)-(width|height)\s*:\s*([\d.]+)(px|r?em)\s*\)/g, (_, m, d, n, u) => yes(m === 'min' ? (d === 'width' ? W : H) >= px(n, u) : (d === 'width' ? W : H) <= px(n, u))).replace(/\(\s*([\d.]+)(px|r?em)\s*(<=?)\s*(width|height)\s*(<=?)\s*([\d.]+)(px|r?em)\s*\)/g, (_, a, ua, o1, d, o2, b, ub) => { const s = d === 'width' ? W : H; return yes(cmp(px(a, ua), o1, s) && cmp(s, o2, px(b, ub))); }).replace(/\(\s*(width|height)\s*(<=|>=|<|>)\s*([\d.]+)(px|r?em)\s*\)/g, (_, d, o, n, u) => yes(cmp(d === 'width' ? W : H, o, px(n, u)))).replace(/\(\s*orientation\s*:\s*(\w+)\s*\)/g, (_, o) => yes((o === 'portrait') === H >= W));
const sheetText = (t, W, H) => units(t.replace(/@media[^{]+/g, (q) => fixed(q, W, H)), W, H);
const STILL = 'html,body{margin:0!important;padding:0!important;background:none!important;min-height:0!important;height:auto!important;overflow:visible!important}.sl{position:absolute;overflow:hidden;contain:strict;border-radius:0}.sl>div{position:absolute;inset:0 0 auto}.sl *,.sl *::before,.sl *::after{animation-timeline:auto!important;animation-delay:-99s!important;animation-play-state:paused!important;transition:none!important;content-visibility:visible!important}.sl [data-st-off]{display:block}';
let W = 0, H = 0, K = 1, SH = 0, styled = '', idle = 0, skin = null;
const paper = () => shot.contentDocument;
/** ينسخ تنسيق الصفحة وأصنافها لإطار المصغّرات */
function dress() {
  const L = currentLayer(), d = paper(); if (!L || !d?.head) return false; W = L.win.innerWidth; H = L.win.innerHeight; const root = L.doc.documentElement, key = `${L.page}|${W}|${H}`;
  const cls = root.className.replace(/\bst-\S+/g, ''); if (d.documentElement.className !== cls) { d.documentElement.className = cls; skin = null; } d.documentElement.style.cssText = root.style.cssText; if (key === styled) return true; styled = key;
  const base = d.createElement('base'); base.href = L.doc.baseURI; const css = [...L.doc.querySelectorAll('style:not([data-st])')].map((s) => { const e = d.createElement('style'); if (s.media) e.media = fixed(s.media, W, H); e.textContent = sheetText(s.textContent, W, H); return e; }), links = [...L.doc.querySelectorAll('link[rel=stylesheet]')].map((l) => { const e = d.createElement('link'); e.rel = 'stylesheet'; e.href = l.href; return e; });
  const last = d.createElement('style'); last.textContent = LOOK_CSS + STILL; d.head.replaceChildren(base, ...links, ...css, last); d.body.className = L.doc.body.className; d.body.replaceChildren(); for (const it of items) { it.slot = null; it.dirty = true; } return true;
}
/** مكان كل مصغّرة في الإطار من مكان زرها في الشريط */
function layout() {
  const L = currentLayer(), d = paper(), f = items[0]?.fr; if (!L || !f || !d?.body || !box.offsetParent) return; const w = f.offsetWidth; if (!w) return; const full = L.doc.documentElement.clientWidth; K = w / full; SH = f.offsetHeight / K;
  const o = inner.getBoundingClientRect(), at = items.map((it) => it.fr.getBoundingClientRect()); shot.style.width = inner.offsetWidth / K + 'px'; shot.style.height = inner.offsetHeight / K + 'px'; shot.style.transform = `scale(${K})`;
  items.forEach((it, i) => { if (!it.slot) return; const s = it.slot.style; s.width = full + 'px'; s.height = SH + 'px'; s.left = (at[i].left - o.left) / K + 'px'; s.top = (at[i].top - o.top) / K + 'px'; s.zIndex = drag?.it === it ? 2 : 1; });
  pump();
}
const calmly = (f) => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 700 }) : setTimeout(f, 50));
function pump() { if (idle || drag || !box.offsetParent || app().classList.contains('loading')) return; if (!items.some((x) => x.dirty && x.seen)) return; idle = calmly(() => { idle = 0; const wait = 350 - (Date.now() - rolling); if (wait > 0) { clearTimeout(late); late = setTimeout(pump, wait); return; } /* ما نرسم وهو ينزل في الصفحة */ const it = items.find((x) => x.dirty && x.seen); if (!it || !currentLayer() || !dress()) return; it.dirty = false; if (seen) dirty(seen.takeRecords()); try { shoot(it); } catch (e) { console.error(e); } seen?.takeRecords(); pump(); }); }
const DROP = /^(script|noscript|template|iframe|audio|source|track|dialog|link)$/;
/** نسخة من القسم بلا سكربت ولا مقطع. اللي تحت الجزء الباين يبقى مكانه فاضي، فما ننسخ ولا ننزّل شي ما ينشاف */
function copy(n, d, low) {
  if (n.nodeType === 3) return d.createTextNode(n.data); if (n.nodeType !== 1 || DROP.test(n.localName) || n.hasAttribute('data-st')) return null; if (n.localName === 'svg') return d.importNode(n, true);
  const r = n.getBoundingClientRect(), pic = /^(img|video|canvas)$/.test(n.localName), film = n.localName === 'video' && n.readyState > 1 && n.videoWidth, c = pic ? d.createElement(film || n.localName === 'canvas' ? 'canvas' : 'img') : d.importNode(n, false), gone = r.height > 0 && r.top > low;
  if (pic) for (const a of n.attributes) if (!/^(src|srcset|sizes|loading|poster|autoplay|data-src|onerror|onload)$/.test(a.name)) c.setAttribute(a.name, a.value);
  c.classList.remove('st-sel', 'st-mv', 'st-flash', 'st-j', 'st-b'); c.removeAttribute('contenteditable'); for (const v of ['--lx-bg', '--lx-fg', '--lx-fg2', '--lx-ac']) c.style.removeProperty(v);
  if (gone) { Object.assign(c.style, { height: r.height + 'px', boxSizing: 'border-box', visibility: 'hidden' }); return c; }
  if (n.localName === 'img') { const s = n.currentSrc || n.src; if (n.currentSrc || !n.srcset) c.src = s; else { c.sizes = units(fixed(n.sizes || '100vw', W, H), W, H); c.srcset = n.srcset; c.src = n.src; } }
  else if (n.localName === 'video') { if (film) { c.width = 480; c.height = Math.round((480 * n.videoHeight) / n.videoWidth); try { c.getContext('2d').drawImage(n, 0, 0, c.width, c.height); } catch {} } /* نفس اللقطة اللي قدامه */ else if (n.poster) c.src = n.poster; Object.assign(c.style, { width: r.width + 'px', height: r.height + 'px', objectFit: 'cover' }); }
  else if (n.localName === 'canvas') { c.width = n.width; c.height = n.height; try { c.getContext('2d').drawImage(n, 0, 0); } catch {} }
  else for (const k of n.childNodes) { const x = copy(k, d, low); if (x) c.append(x); }
  return c;
}
function shoot(it) {
  const L = currentLayer(), d = paper(), src = it.el, off = src.dataset.stOff; if (!d || !src.isConnected) return; if (/old|back/.test(off ?? '')) { it.slot?.remove(); it.slot = null; return; } if (off) { src.hidden = false; src.style.setProperty('display', 'block', 'important'); }
  if (!it.slot) { it.slot = d.createElement('div'); it.slot.className = 'sl'; it.slot.append(d.createElement('div')); d.body.append(it.slot); layout(); }
  const r = src.getBoundingClientRect(), tall = SH || r.height, top = copy(src, d, r.top + tall * 1.15); if (off) { src.hidden = true; src.style.removeProperty('display'); }
  const tone = src.dataset.lxTone || src.dataset.lxAuto || $('[data-lx-tone]', src)?.dataset.lxTone || 'dark'; let node = top, site = null; top.hidden = false; delete top.dataset.stOff;
  for (let p = src.parentElement; p && p !== L.doc.body; p = p.parentElement) { const c = d.importNode(p, false); for (const v of ['--lx-fg', '--lx-fg2', '--lx-ac', 'background-color']) c.style.removeProperty(v); for (const [k, v] of [['margin', '0'], ['padding-block', '0'], ['min-height', '0'], ['height', 'auto']]) c.style.setProperty(k, v, 'important'); if (p.classList.contains('site')) { site = c; c.dataset.tone = tone; c.style.setProperty('--lx-bg', `var(--lx-p-${tone})`); } c.append(node); node = c; } // آباؤه بلا إخوانه، فتنسيقه يبقى مثل ما هو
  const fit = it.slot.firstChild; fit.style.transform = ''; fit.replaceChildren(node); const a = it.slot.getBoundingClientRect(), b = top.getBoundingClientRect(); fit.style.transform = `translateY(${Math.round(Math.max(0, (tall - b.height) / 2) - (b.top - a.top))}px)`;
  const bg = site && d.defaultView.getComputedStyle(site).backgroundColor; it.slot.style.background = bg && bg !== 'rgba(0, 0, 0, 0)' ? bg : 'var(--paper)'; it.li.classList.add('ok');
}
// الصفحة تغيّرت: شريحتها بس تنرسم من جديد، بعد ما يهدأ
let late = 0, seen = null; function dirty(rs) { if (!rs.length) return; for (const r of rs) { const e = r.target.nodeType === 1 ? r.target : r.target.parentElement, it = e && !e.closest('[data-st]') && items.find((x) => x.el.contains(e)); if (it) it.dirty = true; } clearTimeout(late); late = setTimeout(pump, 500); }

// ---------- «اعرضها» ----------
let on1 = null;
const sideways = (e) => { for (; e?.nodeType === 1; e = e.parentElement) if (e.scrollWidth > e.clientWidth + 8 && /auto|scroll/.test(e.ownerDocument.defaultView.getComputedStyle(e).overflowX)) return true; return false; }; // صف ينسحب يمين ويسار: سحبته له
const SHOW = `${LOOK_CSS}.st-ov{display:none!important}.st-sel{outline:0!important}#main [data-st-off]{display:none!important}`;
export function present() {
  const L = currentLayer(); if (!L || on1) return; const i = Math.max(0, items.findIndex((x) => x.k === cur)), list = items.filter((x) => !x.el.dataset.stOff).map((x) => x.el), first = items[i]?.el.dataset.stOff ? list[0] : items[i]?.el ?? list[0]; deselect(); closeSheet();
  const old = [...L.doc.querySelectorAll('style[data-st]')], look = L.doc.createElement('style'), last = $('.foot', L.doc); look.dataset.st = ''; look.textContent = SHOW; L.doc.head.append(look); old.forEach((s) => { s.media = 'not all'; });
  const out = h('button', { type: 'button', class: 'st-exit', onclick: () => leave() }, icon('x'), h('span', { text: 'خروج' })), full = document.documentElement, ab = new AbortController(), sig = { signal: ab.signal, capture: true }; app().classList.add('showing'); app().append(out); free(true);
  // رأس الموقع ثابت فوق: الشريحة تبدأ تحته
  const room = () => Math.max(0, ...[...L.doc.querySelectorAll('.lx-head,.lx-jump')].filter((e) => /fixed|sticky/.test(L.win.getComputedStyle(e).position)).map((e) => e.offsetHeight + (parseFloat(L.win.getComputedStyle(e).top) || 0)));
  const topOf = (e, p) => Math.max(0, Math.round(e.getBoundingClientRect().top + L.win.scrollY - p));
  // النزول الناعم حق المتصفح يوقف لو انفتحت صورة في نصه، فنحرّكه بأنفسنا. ولمسته هو توقفه
  let run = 0; const glide = (to) => { const my = ++run, from = L.win.scrollY, t0 = performance.now(), f = () => { if (my !== run || !on1) return; const k = calm() ? 1 : Math.min(1, (performance.now() - t0) / 420); L.win.scrollTo(0, from + (to - from) * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(f); }; f(); };
  for (const k of ['wheel', 'touchstart']) L.win.addEventListener(k, () => { run++; }, { ...sig, passive: true });
  // شريحة أطول من الشاشة: ينزل فيها لين آخرها، وبعدها الجاية. فما يفوته شي
  const step = (d) => {
    const P = room(), y = L.win.scrollY, V = L.win.innerHeight, all = [...list, last].filter((e) => e?.offsetHeight).map((e) => topOf(e, P)), end = L.doc.documentElement.scrollHeight - V; if (d > 0 && y >= end - 4) return toast('خلصت الشرائح.', { label: 'خروج', run: () => leave() });
    const next = d > 0 ? all.find((t) => t > y + 8) ?? end : all.findLast((t) => t < y - 8) ?? 0, far = d > 0 ? next + P - V : y - (V - P) * 0.85; glide(d > 0 ? Math.min(end, far > y + 60 ? Math.min(far, y + (V - P) * 0.85) : next) : Math.max(next, far));
  };
  const keys = (e) => { const d = { ArrowLeft: 1, ArrowDown: 1, PageDown: 1, ' ': 1, Enter: 1, ArrowRight: -1, ArrowUp: -1, PageUp: -1 }[e.key]; if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); return leave(); } if (!d || e.target.closest?.('input,textarea,select,.st-exit,.st-toast')) return; e.preventDefault(); e.stopImmediatePropagation(); step(d); };
  addEventListener('keydown', keys, sig); L.win.addEventListener('keydown', keys, sig); L.win.addEventListener('click', (e) => { const a = e.target.closest?.('a[href]'); if (a && !/^#/.test(a.getAttribute('href'))) e.preventDefault(); }, sig);
  let p = null; L.win.addEventListener('touchstart', (e) => { const t = e.touches; p = t.length === 1 ? { x: t[0].clientX, y: t[0].clientY } : null; }, { ...sig, passive: true }); L.win.addEventListener('touchend', (e) => { const t = e.changedTouches[0]; if (!p) return; const dx = t.clientX - p.x, dy = t.clientY - p.y; p = null; if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy) && !sideways(e.target)) step(dx > 0 ? 1 : -1); }, { ...sig, passive: true }); // عربي: الجاية تجي من اليسار
  const off = backable(() => leave()); let was = false; document.addEventListener('fullscreenchange', () => { if (document.fullscreenElement) was = true; else if (was) leave(); }, sig);
  on1 = () => { ab.abort(); off(); old.forEach((s) => { s.media = ''; }); look.remove(); out.remove(); app().classList.remove('showing'); free(false); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); };
  const sit = () => requestAnimationFrame(() => first && L.win.scrollTo(0, topOf(first, room()))); sit(); Promise.resolve(full.requestFullscreen?.({ navigationUI: 'hide' })).catch(() => {}).then(() => setTimeout(() => on1 && sit(), 120)); L.win.focus();
  if (!keep.get('shown')) { keep.set('shown', true); toast(wide() ? 'السهم يودّيك للشريحة الجاية.' : 'اسحب لليمين للشريحة الجاية، أو انزل عادي.'); }
}
function leave() { if (!on1) return; const L = currentLayer(), y = L.win.scrollY, H1 = L.win.innerHeight, it = items.findLast((x) => x.el.offsetHeight && x.el.getBoundingClientRect().top <= H1 * 0.4) ?? items[0]; on1(); on1 = null; requestAnimationFrame(() => { L.win.scrollTo(0, it ? it.el.getBoundingClientRect().top + L.win.scrollY : y); place(); cur = null; follow(); layout(); }); }

export function start() {
  $('.st-main').before(box); if (keep.get('sl-off')) folded(true); else fold.setAttribute('aria-expanded', 'true');
  const b = $('[data-do="show"]'); b.onclick = present;
  let t = 0; const soon = (ms = 60) => { clearTimeout(t); t = setTimeout(build, ms); };
  shot.addEventListener('load', () => { styled = ''; layout(); }); for (const k of ['pointerdown', 'wheel', 'touchmove']) view.addEventListener(k, () => { hands = Date.now(); }, { passive: true });
  on('page', ({ doc }) => { cur = null; seen?.disconnect(); seen = new MutationObserver(dirty); seen.observe(doc.getElementById('main'), { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['src', 'data-sz', 'open', 'hidden'] }); new MutationObserver(() => { const was = paper()?.documentElement.className; if (dress() && paper().documentElement.className !== was) { items.forEach((x) => { x.dirty = true; }); pump(); } }).observe(doc.documentElement, { attributeFilter: ['class'] }); view.scrollTo(0, 0); build(); soon(900); });
  on('leave', () => { if (on1) { on1(); on1 = null; } }); on('drafts', () => soon()); on('state', () => soon()); on('marks', () => items.length && currentLayer() && tell()); on('scroll', scrolled); on('restyled', (els) => dirty(els.map((target) => ({ target }))));
  on('select', (r) => { app().classList.toggle('word', r.t !== 'block'); follow(); }); on('deselect', () => app().classList.remove('word'));
  let w = 0; new ResizeObserver(() => { clearTimeout(w); w = setTimeout(() => { if (!drag) layout(); }, 120); }).observe(inner); addEventListener('resize', () => { clearTimeout(w); w = setTimeout(() => { if (!on1 && styled && currentLayer() && currentLayer().win.innerWidth !== W) { dress(); } layout(); }, 300); });
}
