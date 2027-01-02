// «الشكل» و«مكانه» و«شيله»: لون الكلام وخطه وحجمه، ولون الزر، ولون خلفية الشريحة، وتعتيم الصورة، ونقل أي شي فوق أو تحت أو شيله.
// لوح صغير جنب المكان (تحته على الجوال) وما يغطيه، وكل شي يتغيّر قدامه وهو يحرّك. الرسم نفسه في wear.js، والقيم وأسماؤها في src/lib/studio-style.js.
import { S, h, icon, on, emit, keep, addButton, draft, undraft, selected, deselect, currentLayer, backable, wide, calm, newId, toast, sheet, closeSheet, show, valueFor, cut, asBlock, nameOf } from './core.js';
import { count } from './marks.js';
import { srcKey } from '../../lib/studio-aid.js';
import { KEYS, COLORS, FONTS, WEIGHTS, ALIGNS, SCALE, RANGES, kindOf, merge, hexOf, contrast, readable, darkFor, baseOf, hostOf, reorder } from '../../lib/studio-style.js';
import { DOM } from './page.js';
import { start as wearOn, tmp, hold, under, mine, styleOf, pieceFor, movesIn, repaint, dropped } from './wear.js';
import { finish, hasBack } from './edit.js';
import { mates, sortTo, cardSpot, shiftCard } from './order.js';
import { hush, HUSH } from './gone.js';

const $ = (q) => document.querySelector(q), app = () => $('.st-app');
const eq = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

// ---------- اللون اللي وراه، وينقرا أو لا ----------
const nums = (c) => { const m = String(c).match(/-?[\d.]+(?:e-?\d+)?/g)?.map(Number) ?? [0, 0, 0, 0], k = /^color\(/.test(c) ? 255 : 1; return [m[0] * k, m[1] * k, m[2] * k, m[3] ?? 1]; };
const hex = (a) => '#' + a.slice(0, 3).map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('').toUpperCase();
const cs = (el) => el.ownerDocument.defaultView.getComputedStyle(el);
const middle = (el) => { const r = el.ownerDocument.createRange(); r.selectNodeContents(el); const b = r.getBoundingClientRect(); return b.width ? b : el.getBoundingClientRect(); };
/** وش ورا الكلام: { hex } لون واحد، أو { pic, at } صورة. null لو ما نعرف */
function behind(el) {
  const t = middle(el), x = t.left + t.width / 2, y = t.top + t.height / 2, over = (i) => { const b = i.getBoundingClientRect(); return b.width * b.height > t.width * t.height && b.left <= x && b.right >= x && b.top <= y && b.bottom >= y; };
  for (let a = el; a && a.nodeType === 1; a = a.parentElement) {
    if (a !== el) { const pic = [...a.querySelectorAll('img')].find((i) => !el.contains(i) && i.complete && i.naturalWidth > 60 && over(i)); if (pic) return { pic, at: t }; }
    const s = cs(a), c = nums(s.backgroundColor); if (c[3] > 0.5) return { hex: hex(c) };
    if (/gradient/.test(s.backgroundImage)) { const l = (s.backgroundImage.match(/(?:rgba?|color)\([^()]*\)/g) ?? []).map(nums).filter((n) => n[3] > 0.5); if (l.length) return { hex: hex([0, 1, 2].map((i) => l.reduce((n, v) => n + v[i], 0) / l.length)) }; }
  }
  return null;
}
/** خلفيته في وضع ثاني: نقلب الوضع لحظة ونرجّعه قبل ما ينرسم شي */
function inMode(doc, dark, fn) { const c = doc.documentElement.classList, was = c.contains('dm'); if (was === dark) return fn(); const s = doc.createElement('style'); s.textContent = '*,*::before,*::after{transition:none!important}'; doc.head.append(s); const to = (v) => { c.toggle('dm', v); doc.defaultView.dispatchEvent(new Event('lx:mode')); }; /* خلفية الصفحة تنحط من luxe.js، فلازم يعرف بالوضع */ to(dark); try { return fn(); } finally { to(was); void doc.body.offsetWidth; s.remove(); } }
/** ألوان الصورة ورا الكلام بعد الشكل اللي عليها: [أغمقها، أفتحها] */
function shades({ pic, at }, v) {
  const b = pic.getBoundingClientRect(), k = Math.max(b.width / pic.naturalWidth, b.height / pic.naturalHeight), dx = (pic.naturalWidth * k - b.width) / 2, dy = (pic.naturalHeight * k - b.height) / 2, c = document.createElement('canvas'); c.width = c.height = 12;
  try { const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(pic, (at.left - b.left + dx) / k, (at.top - b.top + dy) / k, Math.max(1, at.width / k), Math.max(1, at.height / k), 0, 0, 12, 12); const d = g.getImageData(0, 0, 12, 12).data, l = [];
    const t = v.tint / 100, br = ((100 - v.dim) / 100) * (v.lit / 100); for (let i = 0; i < d.length; i += 4) { const p = [d[i], d[i + 1], d[i + 2]], y = p[0] * 0.21 + p[1] * 0.72 + p[2] * 0.07; l.push(p.map((n, j) => (n + (y * [0.26, 0.62, 0.45][j] - n) * t) * br)); }
    l.sort((a, z) => a[0] + a[1] * 2 + a[2] - z[0] - z[1] * 2 - z[2]); return [hex(l[Math.floor(l.length * 0.15)]), hex(l[Math.floor(l.length * 0.85)])]; } catch { return null; }
}
const picNow = (img) => { const u = currentLayer().idx.at.get(img)?.find((x) => x.kind === 'image'); return { ...baseOf(img, DOM, 'image'), ...(u && (tmp?.aid === u.aid ? tmp.now : styleOf(u.aid))) }; };
const grounds = (b) => (!b ? [] : b.hex ? [b.hex] : shades(b, picNow(b.pic)) ?? []);
const large = (el) => { const s = cs(el), px = parseFloat(s.fontSize) * (parseFloat(s.zoom) || 1); return px >= 24 || (px >= 18.6 && +s.fontWeight >= 600); };

// ---------- أصله، عشان الأزرار تعرف وين واقف ----------
const nearest = (x) => COLORS.map((p) => [p, Math.min(...[p.light, p.dark].map((c) => c.match(/\w\w/g).reduce((n, v, i) => n + (parseInt(v, 16) - parseInt(x.slice(1 + i * 2, 3 + i * 2), 16)) ** 2, 0)))]).sort((a, b) => a[1] - b[1])[0][0];
/** لون المكان قبل أي تغيير يبقى في هذا الجهاز، لـ«أبيض ← ليموني» قبل النشر (names.js) */
const remember = (aid, x) => keep.set('sx0', Object.fromEntries(Object.entries({ ...keep.get('sx0'), [aid]: x }).slice(-80)));
function origin(p) {
  const L = currentLayer(), old = tmp; hold({ aid: p.aid, now: null }); repaint();
  try {
    if (p.kind === 'image') return baseOf(p.el, DOM, 'image');
    if (FILL.has(p.kind)) return { bg: inMode(L.doc, false, () => behind(p.el))?.hex ?? null, now: behind(p.el)?.hex ?? null };
    const s = cs(p.el), fam = s.fontFamily.toLowerCase(), w = +s.fontWeight, rtl = s.direction === 'rtl', al = s.textAlign, light = inMode(L.doc, false, () => ({ c: hex(nums(cs(p.el).color)), g: behind(p.el) })), fill = p.btn && behind(p.el)?.hex;
    return { px: parseFloat(cs(hostOf(p.el, DOM, 'text')).fontSize), c: light.c, now: hex(nums(s.color)), light: light.g, fill, big: large(p.el), f: /^"?handicrafts/.test(fam) ? 'hand' : /^"?montserrat/.test(fam) ? 'mont' : 'din', w: w < 450 ? 'reg' : w < 600 ? 'med' : 'bold', a: al === 'center' ? 'center' : al === 'end' || al === (rtl ? 'left' : 'right') ? 'end' : 'start' };
  } finally { hold(old); repaint(); }
}

// ---------- الحفظ ----------
/** يحفظ رقعة فوق شكل المكان: اللي يرجع لقيمته اللي تحت ما ينحسب تعديل */
export function restyle({ aid, page = S.page, block, at }, patch) {
  const bot = under(aid, page) ?? {}, d = mine(aid, page), cur = { ...d?.now, ...patch }, now = Object.fromEntries(Object.entries(cur).filter(([k, v]) => (v ?? null) !== (bot[k] ?? null)));
  if (!Object.keys(now).some((k) => k !== 'd')) return d ? undraft(d.id) : null; if (eq(d?.now, now)) return null;
  const was = Object.fromEntries(Object.keys(now).filter((k) => k in bot).map((k) => [k, bot[k]])); return draft({ id: d?.id ?? newId(), aid, t: 'style', now, was: Object.keys(was).length ? was : null, page, block, ...(at && { at }) });
}
/** اللون ومعه درجته في الداكن، محسوبة على خلفية المكان هناك */
export function withDark(el, c) { if (!c) return { c: null, d: null }; const g = el && inMode(el.ownerDocument, true, () => behind(el)); return { c, d: g?.hex ? darkFor(c, g.hex, large(el)) : null }; }

// ---------- وش ينفع له ----------
/** له شكل يتغيّر؟ كلام أو زر أو صورة من صفحاته، أو شريحة */
export const canStyle = (r) => !!r?.mine && !r.locked && !S.frozen && !r.item && !r.auto && r.el?.dataset?.sb !== 'leader' && r.page !== '*' && r.block !== 'leader' && !r.unit?.attr && !r.el?.dataset?.add && !r.el?.dataset?.stOff && !!kindOf(r.aid);
const piece = (r) => (r.t !== 'block' && canStyle(r) ? pieceFor(r.el, kindOf(r.aid)) : null);
export const canDrop = (r) => !!piece(r)?.off;
export const canMove = (r) => r.t !== 'block' && canStyle(r);
/** اسم اللي ضغطه: «الفقرة»، «الزر»، «العنوان»… */
export function named(r) { const k = kindOf(r.aid); if (k !== 'text') return { image: 'الصورة', block: 'القسم', card: 'البطاقة' }[k]; return piece(r)?.btn ? 'الزر' : r.el.closest('h1,h2,h3,h4') ? 'العنوان' : String(r.value ?? '').length > 70 ? 'الفقرة' : 'الكلام'; }
/** يقصد الكلام، ولا البطاقة اللي هو فيها، ولا القسم كله: [{ k, name, r }] */
export function levels(r) {
  if (r.t === 'block') return [{ k: 'block', name: 'القسم', r }]; const out = [{ k: 'self', name: named(r), r }], c = r.el.closest('#main [data-sc]'), aid = c && `c:${r.page}:${c.dataset.sc}`, b = r.el.closest('[data-sb]'), br = b && asBlock(b);
  if (aid && kindOf(aid) === 'card' && pieceFor(c, 'card').why !== 'block') out.push({ k: 'card', name: 'البطاقة', r: { aid, t: 'card', el: c, block: r.block, page: r.page, mine: r.mine, locked: r.locked } }); if (br && canStyle(br)) out.push({ k: 'block', name: 'القسم', r: br }); return out;
}
/** «شيله»: يختفي، ويرجع بضغطة */
/** الصورة نفسها في أماكن ثانية؟ «شيلها» من هنا بس، فينقال له وين باقية */
function alsoIn(r) {
  const key = srcKey(r.base?.src ?? r.base ?? r.el?.getAttribute('src')), on = Object.entries(S.map.pages).filter(([p, d]) => p !== r.page && d.images?.some((x) => x[0] === key)).map(([p]) => nameOf(p));
  return on.length ? `انشالت من هالصفحة بس. باقية في ${on.length > 3 ? `${on.slice(0, 2).join('، ')}، و${count(on.length - 2, 'صفحة', 'صفحتين', 'صفحات')} غيرها` : on.join('، ')}. صاحبها ما وافق؟ كلّم المالك يمسحها من الموقع.` : 'انشالت الصورة.';
}
export function dropIt(r) { const at = { aid: r.aid, page: r.page, block: r.block }; close(); deselect(); restyle(at, { off: 1 }); hush(r.aid); toast(r.t === 'image' ? alsoIn(r) : 'انشال.', { label: r.t === 'image' ? 'رجّعها' : 'رجّعه', ms: HUSH, run: () => { restyle(at, { off: null }); show(r.aid); } }); }
const kin = (el, b) => el.closest('[data-sb]')?.dataset.sb === b;
/** اللي انشال من هالشريحة، عشان يرجع من قائمتها */
export const goneIn = (b) => dropped().filter((x) => kin(x.el, b));
export function goneSheet(b) {
  const list = goneIn(b), name = (x) => (kindOf(x.aid) === 'image' ? 'صورة' + (x.el.alt ? ` «${cut(x.el.alt, 40)}»` : '') : `«${cut(String(valueFor(x.aid, currentLayer().idx.byAid.get(x.aid)[0].base, 'text')), 60)}»`);
  const s = sheet({ title: 'اللي انشال من هنا', body: h('ul', { class: 'st-list' }, list.map((x) => h('li', {}, h('span', { class: 'tx' }, h('b', { text: name(x) })), h('button', { type: 'button', class: 'st-chip', onclick: (e) => { restyle({ aid: x.aid, block: b }, { off: null }); e.currentTarget.closest('li').remove(); if (!goneIn(b).length) s.close(); show(x.aid); } }, 'رجّعه')))) });
}

// ---------- الهدف: وش اللي يتغيّر ----------
/** من ناتج resolve أو levels: { aid, at, page, block, el, kind, piece, btn } */
export function target(r) { const kind = kindOf(r.aid), own = FILL.has(kind), p = kind === 'block' ? null : pieceFor(r.el, kind); return { aid: r.aid, at: own ? {} : undefined, page: r.page, block: r.block, el: r.el, kind, piece: p, btn: !!p?.btn }; }
export const nowOf = (t) => (tmp?.aid === t.aid ? tmp.now : styleOf(t.aid, t.page)) ?? {};
/** يرسم بلا حفظ، ويحفظ */
export const tryOn = (t, patch) => { hold({ aid: t.aid, now: merge(styleOf(t.aid, t.page), patch) }); repaint(); };
export const keepOn = (t, patch) => { hold(null); restyle(t, patch); repaint(); if ('s' in patch) tinyNote(t.aid, !sure.has(`${t.aid}|tiny:${patch.s}`) && isTiny(t) ? patch.s : 0); };
export const canSize = (t) => KEYS[t.kind].includes('s') && t.piece?.size !== false;
/** s صحيح بين الحدين، وقريب من أصله يمسك فيه. 100 = أصله */
export const scale = (v, near = 3) => { const n = Math.round(Math.min(SCALE.max, Math.max(SCALE.min, v))); return Math.abs(n - 100) < near ? 100 : n; };
/** يمين أو وسط أو يسار: للكلام والزر والصورة */
export const canAlign = (t) => KEYS[t.kind].includes('a') && !FILL.has(t.kind) && t.piece?.why !== 'fixed', her = (t) => HER.has(t.kind);
export const alignOf = (t) => nowOf(t).a ?? (t.kind === 'image' ? (nowOf(t).s < 100 ? 'center' : '') : origin(t).a);
export const setAlign = (t, a) => keepOn(t, { a: t.kind !== 'image' && a === origin(t).a ? null : a });
/** ليش ما تتحرك يمين ويسار: الصورة مالية مكانها */
export const roomy = (t) => (t.kind === 'image' && !(nowOf(t).s < 100) ? FEW : '');
const FEW = 'صغّرها أول عشان تحرّكها يمين أو يسار.';
/** مكانه بين إخوانه: { n, i, list, why, move(إلى رقم) }. قسم بين الأقسام، وبطاقة بين أخواتها (نفس تعديل «رتّب»)، وأي شي ثاني بين اللي حوله */
export function spots(t) {
  const { kind, el, piece: p } = t; let list = [], i = -1, move = () => {};
  if (kind === 'block') { list = mates(el) ?? []; i = list.indexOf(el); move = (to) => { const w = list.filter((x) => x !== el); w.splice(to, 0, el); sortTo(w); }; }
  else if (kind === 'card' && cardSpot(el)) { const c = cardSpot(el); list = c.els; i = c.i; move = (to) => shiftCard(el, to - i); }
  else if (p?.list.length > 1) { const n = p.list.length, rest = movesIn(p, t.aid), at = (o) => reorder(n, [...rest, ...(o ? [[p.i, o]] : [])]), now = at(nowOf(t).o ?? 0); list = now.map((k) => p.list[k]); i = now.indexOf(p.i); move = (to) => { const o = Array.from({ length: n * 2 + 1 }, (_, k) => (k % 2 ? 1 : -1) * Math.ceil(k / 2)).find((x) => at(x).indexOf(p.i) === to); if (o !== undefined) keepOn(t, { o: o || null }); }; }
  const n = list.length, her = HER.has(kind), why = n < 2 ? (p?.why === 'h1' ? 'عنوان الصفحة ما يتغيّر مكانه.' : `${her ? 'لحالها' : 'لحاله'} هنا، فما فيه شي ${her ? 'تنتقل' : 'ينتقل'} فوقه أو تحته.`) : i === 0 ? `${her ? 'هي' : 'هو'} أول شي هنا، فما فيه فوق.` : i === n - 1 ? `${her ? 'هي' : 'هو'} آخر شي هنا، فما فيه تحت.` : '';
  return { n, i, list, why, move };
}
/** إخوانه جنب بعض في سطر، مو تحت بعض */
export function beside(l) { const [a, b] = l.filter((x) => x.getClientRects().length).map((x) => x.getBoundingClientRect()); return !!b && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > Math.min(a.height, b.height) * 0.5; }

// ---------- اللوح ----------
let pane = null; const last = {}; // آخر تبويب فتحه لكل نوع
const TITLE = { text: 'شكل الكلام', btn: 'شكل الزر', image: 'شكل الصورة', card: 'شكل البطاقة', block: 'شكل القسم' }, HER = new Set(['image', 'card']), FILL = new Set(['block', 'card']), PIC = { dim: 'التعتيم', tint: 'الأخضر', lit: 'الإضاءة' }, CLEAR = { dim: 0, tint: 0, lit: 100 };
const AL = { start: ['يمين', 'M20 6H4M20 12h-9M20 18H7'], center: ['وسط', 'M20 6H4M16.5 12h-9M18 18H6'], end: ['يسار', 'M20 6H4M13 12H4M17 18H4'] };
/** مجموعة أزرار يختار منها واحد: بالضغط، أو بالأسهم */
function group(label, cls, ...kids) {
  return h('div', { class: cls, role: 'group', 'aria-label': label, onkeydown: (e) => { const l = [...e.currentTarget.querySelectorAll('button:not(:disabled),input')], i = l.indexOf(document.activeElement), d = { ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1 }[e.key]; if (!d || i < 0) return; e.preventDefault(); const n = l[(i + d + l.length) % l.length]; n.focus(); n.scrollIntoView({ block: 'nearest', inline: 'center' }); } }, ...kids);
}
const full = () => nowOf(pane), live = (patch) => { tryOn(pane, patch); sync(); }, set = (patch) => { const p = pane; keepOn(p, patch); sync(); };
const paintBg = (v) => { const c = full().c; tryOn(pane, { bg: v }); const more = c ? withDark(pane.el, c) : {}; set({ bg: v, ...more }); }; // لون الزر تغيّر: درجة كلامه في الداكن تنحسب من جديد
const reset = () => set(Object.fromEntries(KEYS[pane.kind].map((k) => [k, null])));

function swatches(key) {
  const bg = key === 'bg', o = pane.base, g = bg ? [] : grounds(o.light), fits = (c) => g.every((x) => readable(c, x, o.big).ok), put = (v) => (!bg ? set(withDark(pane.el, v)) : pane.kind === 'text' ? paintBg(v) : set({ bg: v }));
  const dot = (v, name, c) => h('button', { type: 'button', class: 'st-col', 'data-v': v, onclick: () => put(v || null) }, h('i', { style: `--c:${c ?? 'transparent'}` }), h('span', { text: name }));
  const any = h('input', { type: 'color', 'aria-label': 'لون ثاني', value: '#017F55', oninput: () => live(bg ? { bg: any.value.toUpperCase() } : { c: any.value.toUpperCase(), d: null }), onchange: () => put(any.value.toUpperCase()) });
  const list = COLORS.map((p) => [p, fits(p.k)]).sort((a, b) => b[1] - a[1]); // اللي ينقرا هنا أول
  return group(bg ? 'لون الخلفية' : 'اللون', 'st-cols', dot('', 'الأصلي', bg ? (pane.kind === 'text' ? o.fill : o.now) : o.now), list.map(([p]) => dot(p.k, p.name, hexOf(p.k, false, bg))), h('label', { class: 'st-col any' }, h('i', {}, icon('plus')), h('span', { text: 'لون ثاني' }), any));
}
/** الدوائر بلونها في الفاتح حتى وهو يشتغل بالغامق، فاسم اللون يطابقه */
const nightNote = () => currentLayer().doc.documentElement.classList.contains('dm') && h('p', { class: 'st-go-w st-night' }, 'هذي ألوانها في الفاتح. وفي الغامق نعدّلها لحالنا عشان تنقرا.');
const pick = (k, v) => set({ [k]: v === pane.base[k] ? null : v });
const seg = (label, list, k) => group(label, 'st-seg', list.map(([v, name, path, style]) => h('button', { type: 'button', [`data-${k}`]: v, style, onclick: () => pick(k, v) }, path ? icon(path) : '', h('span', { text: name }))));
/** رقم الحجم: الكلام بحجم خطه على هالشاشة، وغيره بالمية من أصله */
const shown = (v = full().s ?? 100) => (pane.base.px ? Math.round((pane.base.px * v) / 100) : v), setSize = (n) => { const v = scale(pane.base.px ? (n / pane.base.px) * 100 : n); set({ s: v === 100 ? null : v }); };
function sizeBox() {
  const text = !!pane.base.px, bump = (d) => { const n = shown(), by = text ? Math.max(1, Math.round(n * 0.08)) : 10; setSize(n + d * by); }, i = h('input', { class: 'st-in', type: 'number', inputmode: 'numeric', dir: 'ltr', min: '1', 'aria-label': text ? 'حجم الخط' : 'الحجم بالمية', onchange: () => { const n = parseFloat(i.value); n > 0 ? setSize(n) : sync(); }, onkeydown: (e) => { if (e.key === 'Enter') i.blur(); } });
  return [h('div', { class: 'st-size', role: 'group', 'aria-label': 'الحجم' }, h('button', { type: 'button', 'data-s': '-', 'aria-label': 'أصغر', onclick: () => bump(-1) }, icon('M5 12h14')), h('label', { class: 'st-size-v' }, i, text ? '' : h('span', { text: '%' })), h('button', { type: 'button', 'data-s': '+', 'aria-label': 'أكبر', onclick: () => bump(1) }, icon('plus'))), h('p', { class: 'st-size-w' })];
}
function fonts() {
  const word = pane.el.textContent.replace(/\s+/g, ' ').trim(), [a = '', b = ''] = word.split(' '), taste = (a + ' ' + b).length > 13 ? a.slice(0, 12) : `${a} ${b}`.trim(), latin = word.match(/[A-Za-z0-9][\w.-]*/)?.[0];
  return [group('الخط', 'st-fonts', FONTS.filter((f) => f.k !== 'mont' || latin).map((f) => h('button', { type: 'button', 'data-f': f.k, onclick: () => pick('f', f.k) }, h('b', { style: `font-family:${f.family}`, text: f.k === 'mont' ? latin.slice(0, 10) : taste }), h('span', { text: f.k === 'mont' ? 'للأرقام والإنجليزي' : f.name })))),
    seg('عرض الخط', WEIGHTS.map((w) => [w.k, w.name, '', `font-weight:${w.v}`]), 'w')];
}
function placeBox() {
  const { kind } = pane, her = HER.has(kind), row = kind !== 'block' && beside(spots(pane).list), go = (d) => { const x = spots(pane); x.move(x.i + d); repaint(); sync(); sit(); };
  return [group('فوق أو تحت', 'st-seg st-go', h('button', { type: 'button', 'data-go': 'up', onclick: () => go(-1) }, icon(row ? 'M9 6l6 6-6 6' : 'up'), h('span', { text: row ? (her ? 'قدّمها' : 'قدّمه') : 'فوق' })), h('button', { type: 'button', 'data-go': 'down', onclick: () => go(1) }, icon(row ? 'M15 6l-6 6 6 6' : 'down'), h('span', { text: row ? (her ? 'أخّرها' : 'أخّره') : 'تحت' }))),
    KEYS[kind].includes('a') && seg('يمين أو يسار', ALIGNS.map((a) => [a.k, AL[a.k][0], AL[a.k][1]]), 'a'), h('p', { class: 'st-go-w' })].filter(Boolean);
}
function picBox() {
  return [h('button', { type: 'button', class: 'st-chip st-clear', onclick: () => set(Object.fromEntries(Object.entries(CLEAR).map(([k, v]) => [k, pane.base[k] === v && !(k === 'tint' && pane.base.gray) ? null : v]))) }, 'صافية'), ...Object.entries(PIC).map(([k, name]) => { const [lo, hi] = RANGES[k], i = h('input', { type: 'range', min: String(lo), max: String(hi), step: '1', 'data-r': k, oninput: () => live({ [k]: +i.value }), onchange: () => set({ [k]: +i.value === pane.base[k] && !(k === 'tint' && pane.base.gray) ? null : +i.value }) }); return h('label', { class: 'st-sld' }, h('span', { text: name }), i, h('output', {})); })];
}
/** تبويبات كل نوع: [المعرّف, اسمه, وش داخله] */
function parts() {
  const { kind, btn } = pane, size = canSize(pane) && ['s', 'الحجم', sizeBox], at = ['p', HER.has(kind) ? 'مكانها' : 'مكانه', placeBox], fill = KEYS[kind].includes('bg') && ['c', 'لون الخلفية', () => swatches('bg')];
  return ({ block: [fill, size, at], card: [fill, size, at], image: [['i', 'التعتيم', picBox], size, at] }[kind] ?? [['c', btn ? 'لون الكلام' : 'اللون', () => swatches('c')], btn ? ['b', 'لون الزر', () => swatches('bg')] : ['f', 'الخط', fonts], size, at]).filter(Boolean);
}
/** الأزرار تلحق القيمة، بلا ما تنرسم من جديد تحت إصبعه */
function sync() {
  if (!pane) return; const v = full(), o = pane.base, b = pane.box, all = (q) => [...b.querySelectorAll(q)], on1 = (q, k, val) => all(q).forEach((x) => x.setAttribute('aria-pressed', String(x.dataset[k] === String(val ?? ''))));
  b.querySelector('.st-fmt-0').setAttribute('aria-disabled', String(!Object.keys(v).length));
  for (const i of all('[data-r]')) { const k = i.dataset.r, n = v[k] ?? o[k], [lo, hi] = RANGES[k]; if (+i.value !== n) i.value = n; i.style.setProperty('--p', ((n - lo) / (hi - lo)) * 100 + '%'); i.nextElementSibling.value = String(n); b.querySelector('.st-clear').setAttribute('aria-pressed', String(Object.entries(CLEAR).every(([q, x]) => (v[q] ?? o[q]) === x))); }
  for (const box of all('.st-cols')) { const c = v[box.closest('[data-t]').dataset.t === 'b' || FILL.has(pane.kind) ? 'bg' : 'c'], own = c?.startsWith('#'), any = box.querySelector('.any'); box.querySelectorAll('[data-v]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.v === (own ? '-' : c ?? '')))); any.classList.toggle('on', !!own); any.querySelector('i').style.setProperty('--c', own ? c : 'transparent'); if (own) any.querySelector('input').value = c.toLowerCase(); }
  on1('[data-f]', 'f', v.f ?? o.f); on1('[data-w]', 'w', v.w ?? (v.f === 'hand' ? 'bold' : o.w)); on1('[data-a]', 'a', v.a ?? (pane.kind === 'image' ? (v.s < 100 ? 'center' : '') : o.a ?? 'start'));
  const size = b.querySelector('.st-size-v input'); if (size) { const n = v.s ?? 100, full1 = pane.piece?.grow === false; if (document.activeElement !== size || !size.matches(':focus')) size.value = shown(n); b.querySelector('[data-s="-"]').disabled = n <= SCALE.min; b.querySelector('[data-s="+"]').disabled = n >= (full1 ? 100 : SCALE.max); b.querySelector('.st-size-w').textContent = full1 && n >= 100 ? 'مالية مكانها، فما تكبر أكثر. تقدر تصغّرها.' : ''; }
  const mv = all('[data-go]'); if (mv.length) { const s = spots(pane), few = pane.kind === 'image' && !(v.s < 100); mv[0].disabled = s.n < 2 || s.i < 1; mv[1].disabled = s.n < 2 || s.i >= s.n - 1; all('[data-a]').forEach((x) => { x.disabled = few; }); b.querySelector('.st-go-w').textContent = [s.why, few && FEW].filter(Boolean).join(' '); }
  warn(v); sit(true);
}

// ---------- ينبّه، وما يوقفه ----------
const sure = new Set(); // قال «خله كذا»
const TINY = 'صار صغير، وما ينقرا على الجوال. متأكد؟', seenPx = (el) => { let z = el.currentCSSZoom; if (!z) { z = 1; for (let a = el; a?.nodeType === 1; a = a.parentElement) z *= parseFloat(cs(a).zoom) || 1; } return parseFloat(cs(el).fontSize) * z; };
/** صغّره لين صار أصغر كلام فيه ما ينقرا؟ البطاقة والقسم بأصغر كلام داخلهم */
function isTiny(t) { const s = nowOf(t).s; if (!(s < 100) || t.kind === 'image') return false; const l = t.kind === 'text' ? [t.el] : currentLayer().idx.units.filter((u) => u.kind === 'text' && t.el.contains(u.el) && u.el.getClientRects().length && u.el.textContent.trim()).map((u) => u.el); return l.some((e) => seenPx(e) < 12); }
/** اللي صار صغير وما وافق عليه، عشان ينسأل عنه قبل النشر: المكان ← حجمه */
const tinyNote = (aid, s) => { const { [aid]: _, ...l } = keep.get('tiny') ?? {}; keep.set('tiny', s ? { ...l, [aid]: s } : l); };
/** مسوداته الصغيرة اللي ما وافق عليها */
export const tinyIn = (ds) => { const l = keep.get('tiny') ?? {}; return ds.filter((d) => d.t === 'style' && d.now.s && l[d.aid] === d.now.s); };
export const tinyOk = (ds) => ds.forEach((d) => tinyNote(d.aid));
/** بعد السحب: نفس تنبيه اللوح، ولو اللوح مفتوح يطلع فيه */
export function askTiny(t) { if (pane || !isTiny(t)) return; toast(TINY, { label: HER.has(t.kind) ? 'رجّع حجمها' : 'رجّع حجمه', ms: 12000, run: () => keepOn(t, { s: null }) }); }
function troubles(v) {
  const o = pane.base, L = currentLayer(), out = [], add = (id, text, label, run) => { const k = `${pane.aid}|${id}`; if (!sure.has(k)) out.push({ k, text, label, run }); };
  if (pane.kind === 'text' && v.c) {
    const g = v.bg && pane.btn ? [hexOf(v.bg, false, true)] : grounds(o.light), bad = g.map((x) => readable(v.c, x, o.big)).find((x) => !x.ok), ok = (p) => g.every((x) => readable(p.k, x, o.big).ok), best = bad && (COLORS.find((p) => p.k === bad.best && ok(p)) ?? COLORS.find(ok));
    if (bad) add(`read:${v.c}:${v.bg ?? ''}`, `ما ينقرا ${o.light?.pic && !v.bg ? 'فوق هالصورة' : 'على هالخلفية'}.`, best && `حط ${best.name}`, () => set(withDark(pane.el, best.k)));
  }
  for (const k of ['c', 'bg']) if (v[k]?.startsWith('#')) { const p = nearest(v[k]); add(`own:${v[k]}`, 'برّا ألوان النادي، متأكد؟', `حط ${p.name}`, () => (k === 'c' ? set(withDark(pane.el, p.k)) : pane.btn ? paintBg(p.k) : set({ bg: p.k }))); }
  if (v.f === 'hand' && o.f !== 'hand' && pane.el.tagName !== 'H1') add('hand', 'هذا الخط للعنوان الكبير بس، متأكد؟', 'رجّع خطه', () => set({ f: null }));
  if (isTiny(pane)) add(`tiny:${v.s}`, TINY, HER.has(pane.kind) ? 'رجّع حجمها' : 'رجّع حجمه', () => set({ s: null }));
  if (pane.kind === 'image' && ['dim', 'tint', 'lit'].some((k) => k in v)) {
    const words = L.idx.units.filter((u) => u.kind === 'text' && !u.el.contains(pane.el) && u.el.getClientRects().length).map((u) => [u, behind(u.el)]).filter(([, b]) => b?.pic === pane.el), now = { ...o, ...v }, fails = (x) => words.filter(([u, b]) => { const g = shades(b, x), c = hex(nums(cs(u.el).color)); return g && g.some((y) => contrast(c, y) < (large(u.el) ? 3 : 4.5)); }).length;
    if (words.length && fails(now) > fails(o)) { let d = now.dim; while (d < 90 && fails({ ...now, dim: d }) > fails(o)) d += 5; const ok = d < 90; add(`over:${Math.round(now.dim / 10)}:${Math.round(now.tint / 10)}:${Math.round(now.lit / 10)}`, 'الكلام اللي فوقها صار ما ينقرا.', ok ? 'زد التعتيم لين ينقرا' : 'رجّعها لأصلها', () => (ok ? set({ dim: d }) : reset())); }
  }
  return out;
}
/** نفس تنبيه اللوح لشكل جاء بالكتابة، قبل «خذه»: [«ما ينقرا على هالخلفية.»، …] */
export function looksBad(x) {
  if (!x.el?.isConnected || !KEYS[kindOf(x.aid)]) return []; const old = pane, held = tmp; try { const t = target(x), v = merge(styleOf(x.aid, x.page), x.now) ?? {}; pane = { ...t, base: null }; pane.base = origin(pane); hold({ aid: x.aid, now: v }); repaint(); /* الصغير ينقاس من الصفحة نفسها */ return troubles(v).map((y) => y.text); } catch { return []; } finally { pane = old; hold(held); repaint(); }
}
function warn(v) {
  const t = troubles(v)[0], n = pane.box.querySelector('.st-fmt-n'), key = t ? t.k + t.label : ''; if (n.dataset.k === key) return; n.dataset.k = key; n.hidden = !t;
  n.replaceChildren(...(t ? [h('p', { text: t.text }), h('div', {}, t.label ? h('button', { type: 'button', class: 'st-chip on', onclick: () => t.run() }, t.label) : '', h('button', { type: 'button', class: 'st-chip', onclick: () => { sure.add(t.k); if (/\|tiny:/.test(t.k)) tinyNote(pane.aid); sync(); } }, 'خله كذا'))] : []));
}

// ---------- يفتح ويلحق المختار ويقفل ----------
const ring = (el) => { const d = currentLayer()?.doc; d?.querySelectorAll('.st-sel').forEach((e) => e.classList.remove('st-sel')); el?.classList.add('st-sel'); };
/** r0: المختار. tab: يفتح على تبويب. lv: self أو card أو block، أيهم يقصد */
export function openStyle(r0 = selected(), tab, lv) {
  if (!canStyle(r0)) return close(); finish(); hold(null); if (!pane) closeSheet(); /* لوح مفتوح يسار ما يغطيه */ const all = levels(r0), lev = all.find((x) => x.k === lv) ?? all[0], r = lev.r, kind = kindOf(r.aid); if (pane?.aid === r.aid && !tab) return sync();
  const fresh = !pane, old = pane, own = FILL.has(kind); pane = { ...target(r), box: old?.box ?? h('section', { class: 'st-fmt' }), back: old?.back ?? document.activeElement, off: old?.off ?? backable(() => close()) };
  pane.base = origin(pane); if (kind !== 'image') remember(r.aid, own ? pane.base.bg : pane.base.c); ring(r.el);
  const b = pane.box, type = pane.btn ? 'btn' : kind, list = parts(), now = list.find(([k]) => k === (tab ?? last[type]))?.[0] ?? list[0][0], turn = (k) => { b.dataset.tab = last[type] = k; b.querySelectorAll('[data-tab]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.tab === k))); };
  const head = h('h2', { text: TITLE[type], tabindex: '-1' }), pickLv = all.length > 1 && h('div', { class: 'st-seg st-lv', role: 'group', 'aria-label': 'وش تقصد؟' }, all.map((x) => h('button', { type: 'button', 'data-lv': x.k, 'aria-pressed': String(x === lev), text: x.name, onclick: () => { openStyle(r0, b.dataset.tab, x.k); b.querySelector(`[data-lv="${x.k}"]`).focus({ preventScroll: true }); } })));
  b.setAttribute('aria-label', TITLE[type]); b.dataset.kind = kind;
  b.replaceChildren(h('header', {}, head, pickLv, h('button', { type: 'button', class: 'st-fmt-0', onclick: (e) => { if (e.currentTarget.getAttribute('aria-disabled') !== 'true') reset(); } }, HER.has(kind) ? 'رجّعها لأصلها' : 'رجّعه لأصله'), h('button', { type: 'button', class: 'st-done', onclick: () => close() }, 'تم')),
    list.length > 1 ? h('div', { class: 'st-seg st-fmt-t', role: 'group', 'aria-label': 'وش تغيّر' }, list.map(([k, n]) => h('button', { type: 'button', 'data-tab': k, text: n, onclick: () => { turn(k); sit(); } }))) : '',
    h('div', { class: 'st-fmt-b' }, list.map(([k, n, f]) => h('section', { 'data-t': k }, h('h3', { text: n }), f(), /^[cb]$/.test(k) && nightNote()))), h('div', { class: 'st-fmt-n', role: 'status', hidden: true }));
  turn(now); if (fresh) { app().append(b); app().classList.add('fmt'); b.onkeydown = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } }; if (!calm()) b.animate([{ opacity: 0, transform: wide() ? 'translateX(-14px)' : 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 200, easing: 'cubic-bezier(.2,.8,.2,1)' }); head.focus({ preventScroll: true }); }
  sync(); sit(); emit('fmt:at', r); if (tab && wide()) b.querySelector(`[data-t="${now}"]`)?.scrollIntoView({ block: 'nearest' });
}
export function close() { if (!pane) return; const p = pane; pane = null; hold(null); p.off(); p.box.remove(); app().classList.remove('fmt'); pad(''); ring(selected()?.el); repaint(); if (p.back?.isConnected) p.back.focus?.({ preventScroll: true }); emit('fmt:shut'); }
const pad = (v) => currentLayer()?.doc.documentElement.style.setProperty('--st-pad', v);
/** المكان اللي يتغيّر يبقى باين: فوق اللوح على الجوال، وجنبه على اللابتوب (الصفحة تصغر شوي وما يتغيّر ترتيبها). soft: لا ينزل وهو باين */
function sit(soft) {
  if (!pane) return; const m = $('.st-main'), L = currentLayer(); if (!L) return; app().style.setProperty('--fs', wide() ? String(Math.max(0.5, (m.clientWidth - pane.box.offsetWidth) / m.clientWidth).toFixed(4)) : '1');
  const low = wide() ? L.win.innerHeight : pane.box.getBoundingClientRect().top - m.getBoundingClientRect().top; if (!wide()) { pad(Math.round(L.win.innerHeight - low + 40) + 'px'); app().style.setProperty('--fh', pane.box.offsetHeight + 'px'); }
  const r = pane.el.getBoundingClientRect(), top = 12; if (soft && r.top >= 0 && Math.min(r.bottom, r.top + 120) <= low) return; if (r.top >= top && r.bottom <= low - 12) return;
  L.win.scrollBy({ top: r.height > low - 24 ? r.top - top : r.top - (low - r.height) / 2, behavior: 'auto' });
}

export function start() {
  wearOn();
  addButton('bar', { id: 'look', label: 'الشكل', order: 11.7, must: true, when: (r) => r.t !== 'block' && canStyle(r), run: (r) => openStyle(r) });
  addButton('bar', { id: 'place', label: (r) => (r.t === 'image' ? 'مكانها' : 'مكانه'), order: 11.8, at: (r) => (hasBack(r) ? 11.8 : 10), must: (r) => !hasBack(r) && r.t !== 'image', when: canMove, run: (r) => openStyle(r, 'p') });
  addButton('bar', { id: 'off', label: (r) => ({ الصورة: 'شيل الصورة', الفقرة: 'شيل الفقرة' })[named(r)] ?? 'شيله', order: 12.9, must: true, when: canDrop, run: dropIt });
  on('select', (r) => { if (pane) canStyle(r) ? openStyle(r) : close(); }); on('deselect', () => setTimeout(() => { if (pane && !selected()) close(); }, 0)); on('leave', close);
  on('drafts', () => { if (!pane || tmp) return; if (pane.el.isConnected) return sync(); const r = selected(); if (r && canStyle(r)) { pane.aid = ''; openStyle(r); } else close(); });
  on('state', () => { if (pane && !canStyle(selected())) close(); }); addEventListener('resize', () => pane && sit());
  $('.st-bar').addEventListener('click', () => close(), true);
}
