// «الشكل»: لون الكلام وخطه وحجمه، ولون خلفية الشريحة، وتعتيم الصورة. لوح صغير جنب المكان (تحته على الجوال) وما يغطيه، وكل شي يتغيّر قدامه وهو يحرّك.
// القيم وأسماؤها والأصناف من src/lib/studio-style.js، نفس اللي ينبني بها الموقع. فاللي يشوفه هنا هو اللي ينزل.
import { S, h, icon, on, emit, keep, addButton, painter, edits, beneath, draft, undraft, selected, currentLayer, place, backable, wide, calm, newId } from './core.js';
import { KEYS, COLORS, FONTS, WEIGHTS, ALIGNS, SIZES, RANGES, kindOf, merge, hexOf, contrast, readable, darkFor, hostOf, baseOf, look, CSS } from '../../lib/studio-style.js';
import { DOM } from './page.js';
import { finish } from './edit.js';

const $ = (q) => document.querySelector(q), app = () => $('.st-app');
const eq = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null), of = (l, k) => l.find((x) => x.k === k);

// ---------- القيمة الحين ----------
const built = (aid, page) => S.map.pages[page]?.styles?.[aid] ?? null;
const under = (aid, page) => beneath(aid, page).reduce((o, n) => merge(o, n), built(aid, page));
const mine = (aid, page) => S.drafts.find((d) => d.t === 'style' && d.aid === aid && d.page === page && (!d.by || d.by === S.me?.id));
/** شكل المكان الحين كامل: المبني، وفوقه المنشور، وفوقه مسودته. null = على أصله */
export const styleOf = (aid, page = S.page) => merge(under(aid, page), mine(aid, page)?.now ?? {});

// ---------- الرسم ----------
let tmp = null; // { aid, now } اللي تحت إصبعه، وما انحفظ
const worn = new WeakMap(), sigs = new WeakMap();
const targets = (L, aid) => (kindOf(aid) === 'block' ? [...L.doc.querySelectorAll(`[data-sb="${CSS2(aid.split(':').slice(2).join(':'))}"]`)] : (L.idx.byAid.get(aid) ?? []).filter((u) => !u.attr).map((u) => u.el));
const CSS2 = (s) => window.CSS.escape(s);
const strip = (L) => { for (const [el, cls, vars] of worn.get(L) ?? []) { el.classList.remove(...cls); vars.forEach((v) => el.style.removeProperty(v)); } worn.set(L, []); };
function wear(L, aid, now) {
  const kind = kindOf(aid), list = worn.get(L), put = (el, cls, vars = {}) => { if (!cls.length) return; el.classList.add(...cls); for (const [k, v] of Object.entries(vars)) el.style.setProperty(k, v); list.push([el, cls, Object.keys(vars)]); };
  for (const el of targets(L, aid)) { const l = look(kind, now, kind === 'image' ? baseOf(el, DOM) : undefined); put(hostOf(el, DOM, kind), l.cls, l.vars); if (l.align) put(hostOf(el, DOM, 'align'), [l.align]); }
}
function paint(L, es) {
  if (!worn.has(L)) { // أول مرة: اللي انبنى داخل الصفحة ينشال من عليها وينرسم منا، فـ«رجّعه لأصله» يوصل لأصله فعلًا
    const s = L.doc.createElement('style'); s.dataset.sx = ''; s.textContent = CSS; L.doc.head.append(s); sigs.set(L, new Map());
    for (const el of L.doc.querySelectorAll('[class*="sx-"]')) { el.classList.remove(...[...el.classList].filter((c) => c.startsWith('sx-'))); [...el.style].filter((k) => k.startsWith('--sx')).forEach((k) => el.style.removeProperty(k)); }
  }
  strip(L); const want = new Map(Object.entries({ ...S.map.pages[L.page]?.styles, ...S.map.pages['*']?.styles }));
  for (const e of es) if (e.t === 'style') want.set(e.aid, merge(built(e.aid, L.page), e.now));
  if (tmp && L === currentLayer()) want.set(tmp.aid, tmp.now);
  for (const [aid, now] of want) if (now) wear(L, aid, now);
  if (L !== currentLayer()) return; const old = sigs.get(L), now = new Map([...want].filter(([, v]) => v).map(([a, v]) => [a, JSON.stringify(v)])), diff = [...new Set([...old.keys(), ...now.keys()])].filter((a) => old.get(a) !== now.get(a)); sigs.set(L, now);
  if (diff.length) emit('restyled', diff.flatMap((a) => targets(L, a)));
}
const repaint = () => { const L = currentLayer(); if (L) { paint(L, edits().filter((e) => e.page === L.page)); place(); } };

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
function inMode(doc, dark, fn) { const c = doc.documentElement.classList, was = c.contains('dm'); if (was === dark) return fn(); const s = doc.createElement('style'); s.textContent = '*,*::before,*::after{transition:none!important}'; doc.head.append(s); c.toggle('dm', dark); try { return fn(); } finally { c.toggle('dm', was); void doc.body.offsetWidth; s.remove(); } }
/** ألوان الصورة ورا الكلام بعد الشكل اللي عليها: [أغمقها، أفتحها] */
function shades({ pic, at }, v) {
  const b = pic.getBoundingClientRect(), k = Math.max(b.width / pic.naturalWidth, b.height / pic.naturalHeight), dx = (pic.naturalWidth * k - b.width) / 2, dy = (pic.naturalHeight * k - b.height) / 2, c = document.createElement('canvas'); c.width = c.height = 12;
  try { const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(pic, (at.left - b.left + dx) / k, (at.top - b.top + dy) / k, Math.max(1, at.width / k), Math.max(1, at.height / k), 0, 0, 12, 12); const d = g.getImageData(0, 0, 12, 12).data, l = [];
    const t = v.tint / 100, br = ((100 - v.dim) / 100) * (v.lit / 100); for (let i = 0; i < d.length; i += 4) { const p = [d[i], d[i + 1], d[i + 2]], y = p[0] * 0.21 + p[1] * 0.72 + p[2] * 0.07; l.push(p.map((n, j) => (n + (y * [0.26, 0.62, 0.45][j] - n) * t) * br)); }
    l.sort((a, z) => a[0] + a[1] * 2 + a[2] - z[0] - z[1] * 2 - z[2]); return [hex(l[Math.floor(l.length * 0.15)]), hex(l[Math.floor(l.length * 0.85)])]; } catch { return null; }
}
const grounds = (b) => (!b ? [] : b.hex ? [b.hex] : shades(b, { dim: 0, tint: 0, lit: 100, ...picNow(b.pic) }) ?? []);
const picNow = (img) => { const L = currentLayer(), u = L.idx.at.get(img)?.find((x) => x.kind === 'image'); return { ...baseOf(img, DOM), ...(u && (tmp?.aid === u.aid ? tmp.now : styleOf(u.aid))) }; };
const large = (el) => { const s = cs(el), px = parseFloat(s.fontSize) * (parseFloat(s.zoom) || 1); return px >= 24 || (px >= 18.6 && +s.fontWeight >= 600); };

// ---------- أصله، عشان الأزرار تعرف وين واقف ----------
const nearest = (x) => COLORS.map((p) => [p, Math.min(...[p.light, p.dark].map((c) => c.match(/\w\w/g).reduce((n, v, i) => n + (parseInt(v, 16) - parseInt(x.slice(1 + i * 2, 3 + i * 2), 16)) ** 2, 0)))]).sort((a, b) => a[1] - b[1])[0];
/** اسم أي لون بأقرب لون عندنا، أو null لو بعيد عنها كلها */
export const colorName = (x) => { if (!x) return null; const [p, d] = nearest(x); return d < 1400 ? p.name : null; };
/** لون المكان قبل أي تغيير، من آخر مرة انفتح لوحه في هذا الجهاز: لـ«أبيض ← ليموني» قبل النشر */
export const firstColor = (aid) => keep.get('sx0')?.[aid] ?? null;
const remember = (aid, x) => { const all = Object.entries({ ...keep.get('sx0'), [aid]: x }).slice(-80); keep.set('sx0', Object.fromEntries(all)); };
function origin(p) {
  const L = currentLayer(), hold = tmp; tmp = { aid: p.aid, now: null }; repaint();
  try {
    if (p.kind === 'image') return baseOf(p.el, DOM);
    if (p.kind === 'block') { const b = inMode(L.doc, false, () => behind(p.el)); return { bg: b?.hex ?? null, now: behind(p.el)?.hex ?? null, bad: unread(p.el) }; }
    const s = cs(p.el), fam = s.fontFamily.toLowerCase(), w = +s.fontWeight, rtl = s.direction === 'rtl', al = s.textAlign, light = inMode(L.doc, false, () => ({ c: hex(nums(cs(p.el).color)), g: behind(p.el) })), dark = inMode(L.doc, true, () => behind(p.el));
    return { c: light.c, now: hex(nums(s.color)), light: light.g, dark, big: large(p.el), f: /^"?handicrafts/.test(fam) ? 'hand' : /^"?montserrat/.test(fam) ? 'mont' : 'din', w: w < 450 ? 'reg' : w < 600 ? 'med' : 'bold', a: al === 'center' ? 'center' : al === 'end' || al === (rtl ? 'left' : 'right') ? 'end' : 'start' };
  } finally { tmp = hold; repaint(); }
}
/** كم كلمة في القسم ما تنقرا على اللي وراها */
function unread(box) { const L = currentLayer(); let n = 0; for (const u of L.idx.units) { if (u.kind !== 'text' || !box.contains(u.el) || !u.el.getClientRects().length || u.el.closest('[data-st]')) continue; const b = behind(u.el); if (b?.hex && contrast(hex(nums(cs(u.el).color)), b.hex) < (large(u.el) ? 3 : 4.5) - 0.05) n++; } return n; }

// ---------- الحفظ ----------
/** يحفظ رقعة فوق شكل المكان: اللي يرجع لقيمته اللي تحت ما ينحسب تعديل */
export function restyle({ aid, page = S.page, block, at }, patch) {
  const bot = under(aid, page) ?? {}, d = mine(aid, page), cur = { ...d?.now, ...patch }, now = Object.fromEntries(Object.entries(cur).filter(([k, v]) => (v ?? null) !== (bot[k] ?? null)));
  if (!Object.keys(now).some((k) => k !== 'd')) return d ? undraft(d.id) : null; if (eq(d?.now, now)) return null;
  const was = Object.fromEntries(Object.keys(now).filter((k) => k in bot).map((k) => [k, bot[k]])); return draft({ id: d?.id ?? newId(), aid, t: 'style', now, was: Object.keys(was).length ? was : null, page, block, ...(at && { at }) });
}
/** اللون ومعه درجته في الداكن، محسوبة على خلفية المكان هناك */
export function withDark(el, c) { if (!c) return { c: null, d: null }; const L = currentLayer(), g = el && inMode(L.doc, true, () => behind(el)); return { c, ...(g?.hex ? { d: darkFor(c, g.hex, large(el)) } : { d: null }) }; }

// ---------- اللوح ----------
let pane = null, tab = 'c';
/** له شكل يتغيّر؟ كلام أو صورة من صفحاته، أو شريحة */
export const canStyle = (r) => !!r?.mine && !r.locked && !S.frozen && !r.item && !r.auto && r.page !== '*' && r.block !== 'leader' && !r.unit?.attr && !r.el?.dataset?.add && !r.el?.dataset?.stOff && !!kindOf(r.aid);
const TITLE = { text: 'شكل الكلام', image: 'شكل الصورة', block: 'لون الخلفية' }, PIC = { dim: 'التعتيم', tint: 'الأخضر', lit: 'الإضاءة' }, CLEAR = { dim: 0, tint: 0, lit: 100 };
const STEP = (s) => (!s ? 'حجمه الأصلي' : `${s > 0 ? 'أكبر' : 'أصغر'} ${['', 'بدرجة', 'بدرجتين', 'بثلاث درجات'][Math.abs(s)]}`);
const AL = { start: ['يمين', 'M20 6H4M20 12h-9M20 18H7'], center: ['وسط', 'M20 6H4M16.5 12h-9M18 18H6'], end: ['يسار', 'M20 6H4M13 12H4M17 18H4'] };
/** مجموعة أزرار يختار منها واحد: بالضغط، أو بالأسهم */
function group(label, cls, kids) {
  return h('div', { class: cls, role: 'group', 'aria-label': label, onkeydown: (e) => { const l = [...e.currentTarget.querySelectorAll('button,input')], i = l.indexOf(document.activeElement), d = { ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1 }[e.key]; if (!d || i < 0) return; e.preventDefault(); l[(i + d + l.length) % l.length].focus(); l[(i + d + l.length) % l.length].scrollIntoView({ block: 'nearest', inline: 'center' }); } }, kids);
}
/** full: شكله الحين. live: يرسم بلا حفظ. set: يحفظ */
const full = () => (tmp ? tmp.now : styleOf(pane.aid)) ?? {};
const live = (patch) => { tmp = { aid: pane.aid, now: merge(styleOf(pane.aid), patch) }; repaint(); sync(); };
const set = (patch) => { tmp = null; const p = pane; restyle({ aid: p.aid, page: p.page, block: p.block, at: p.at }, patch); repaint(); sync(); };

function swatches(key) {
  const dark = currentLayer().doc.documentElement.classList.contains('dm'), bg = key === 'bg', o = pane.base, g = bg ? null : grounds(o.light), fits = (c) => !g?.length || g.every((x) => readable(c, x, o.big).ok), first = bg ? o.now : o.now;
  const dot = (v, name, c) => h('button', { type: 'button', class: 'st-col', 'data-v': v, onclick: () => set(bg ? { bg: v || null } : withDark(pane.el, v || null)) }, h('i', { style: `--c:${c ?? 'transparent'}` }), h('span', { text: name }));
  const any = h('input', { type: 'color', 'aria-label': 'لون ثاني', value: '#017F55', oninput: () => live(bg ? { bg: any.value.toUpperCase() } : { c: any.value.toUpperCase(), d: null }), onchange: () => set(bg ? { bg: any.value.toUpperCase() } : withDark(pane.el, any.value.toUpperCase())) });
  const list = [...COLORS].map((p) => [p, bg || fits(p.k)]).sort((a, b) => b[1] - a[1]); // اللي ينقرا هنا أول
  return group(bg ? 'لون الخلفية' : 'اللون', 'st-cols', [dot('', 'الأصلي', first), ...list.map(([p]) => dot(p.k, p.name, hexOf(p.k, dark, bg))), h('label', { class: 'st-col any' }, h('i', {}, icon('plus')), h('span', { text: 'لون ثاني' }), any)]);
}
const section = (id, name, ...kids) => h('section', { 'data-t': id }, h('h3', { text: name }), kids);
function textBody() {
  const o = pane.base, word = pane.el.textContent.replace(/\s+/g, ' ').trim(), taste = word.split(' ').slice(0, 2).join(' ').slice(0, 14), latin = /[A-Za-z0-9]/.test(word);
  const pick = (k, v) => set({ [k]: v === o[k] ? null : v }), bump = (d) => { const l = Object.keys(SIZES).map(Number).concat(0).sort((a, b) => a - b), i = l.indexOf(full().s ?? 0) + d; if (l[i] !== undefined) set({ s: l[i] || null }); };
  return [
    section('c', 'اللون', swatches('c')),
    section('f', 'الخط', group('الخط', 'st-fonts', FONTS.filter((f) => f.k !== 'mont' || latin).map((f) => h('button', { type: 'button', 'data-f': f.k, onclick: () => pick('f', f.k) }, h('b', { style: `font-family:${f.family}`, text: f.k === 'mont' ? word.match(/[A-Za-z0-9][\w\s.-]*/)?.[0].slice(0, 12) ?? 'Aa 12' : taste }), h('span', { text: f.k === 'mont' ? 'للأرقام والإنجليزي' : f.name })))),
      group('عرض الخط', 'st-seg', WEIGHTS.map((w) => h('button', { type: 'button', 'data-w': w.k, style: `font-weight:${w.v}`, text: w.name, onclick: () => pick('w', w.k) })))),
    section('s', 'الحجم', h('div', { class: 'st-size', role: 'group', 'aria-label': 'الحجم' }, h('button', { type: 'button', 'data-s': '-', 'aria-label': 'أصغر', onclick: () => bump(-1) }, icon('M5 12h14')), h('output', { class: 'st-size-v' }), h('button', { type: 'button', 'data-s': '+', 'aria-label': 'أكبر', onclick: () => bump(1) }, icon('plus'))),
      group('مكانه في السطر', 'st-seg', ALIGNS.map((a) => h('button', { type: 'button', 'data-a': a.k, onclick: () => pick('a', a.k) }, icon(AL[a.k][1]), h('span', { text: AL[a.k][0] }))))),
  ];
}
function picBody() {
  return [...Object.entries(PIC).map(([k, name]) => { const [lo, hi] = RANGES[k], i = h('input', { type: 'range', min: String(lo), max: String(hi), step: '1', 'data-r': k, oninput: () => live({ [k]: +i.value }), onchange: () => set({ [k]: +i.value === pane.base[k] ? null : +i.value }) }); return h('label', { class: 'st-sld' }, h('span', { text: name }), i, h('output', {})); }),
    h('button', { type: 'button', class: 'st-chip st-clear', onclick: () => set(Object.fromEntries(Object.entries(CLEAR).map(([k, v]) => [k, pane.base[k] === v ? null : v]))) }, 'صافية')];
}
/** الأزرار تلحق القيمة، بلا ما تنرسم من جديد تحت إصبعه */
function sync() {
  if (!pane) return; const v = full(), o = pane.base, b = pane.box, on1 = (sel, k, val) => b.querySelectorAll(sel).forEach((x) => x.setAttribute('aria-pressed', String(x.dataset[k] === String(val ?? ''))));
  b.querySelector('.st-fmt-0').setAttribute('aria-disabled', String(!styleOf(pane.aid) && !tmp));
  if (pane.kind === 'image') for (const i of b.querySelectorAll('[data-r]')) { const k = i.dataset.r, n = v[k] ?? o[k], [lo, hi] = RANGES[k]; if (+i.value !== n) i.value = n; i.style.setProperty('--p', ((n - lo) / (hi - lo)) * 100 + '%'); i.nextElementSibling.value = String(n); b.querySelector('.st-clear').setAttribute('aria-pressed', String(Object.entries(CLEAR).every(([q, x]) => (v[q] ?? o[q]) === x))); }
  else {
    const key = pane.kind === 'block' ? 'bg' : 'c', c = v[key], own = c?.startsWith('#'), any = b.querySelector('.any'); on1('.st-col[data-v]', 'v', own ? '-' : c); any.classList.toggle('on', !!own); any.querySelector('i').style.setProperty('--c', own ? c : 'transparent'); if (own) any.querySelector('input').value = c.toLowerCase();
    if (pane.kind === 'text') { on1('[data-f]', 'f', v.f ?? o.f); on1('[data-w]', 'w', v.w ?? (v.f === 'hand' ? 'bold' : o.w)); on1('[data-a]', 'a', v.a ?? o.a); const s = v.s ?? 0; b.querySelector('.st-size-v').value = STEP(s); b.querySelector('[data-s="-"]').disabled = s <= -2; b.querySelector('[data-s="+"]').disabled = s >= 3; }
  }
  warn(v); seat(true);
}

// ---------- ينبّه، وما يوقفه ----------
const sure = new Set(); // قال «خله كذا»
function troubles(v) {
  const o = pane.base, L = currentLayer(), out = [], add = (id, text, label, run) => { const k = `${pane.aid}|${id}`; if (!sure.has(k)) out.push({ k, text, label, run }); };
  if (pane.kind === 'text' && v.c) {
    const g = grounds(o.light), bad = g.map((x) => readable(v.c, x, o.big)).find((x) => !x.ok), best = bad && (COLORS.find((p) => p.k === bad.best && g.every((x) => readable(p.k, x, o.big).ok)) ?? COLORS.find((p) => g.every((x) => readable(p.k, x, o.big).ok)));
    if (bad) add(`read:${v.c}`, `ما ينقرا ${o.light.pic ? 'فوق هالصورة' : 'على هالخلفية'}.`, best && `حط ${best.name}`, () => set(withDark(pane.el, best.k)));
  }
  if (pane.kind === 'block' && v.bg && unread(pane.el) > o.bad) add(`read:${v.bg}`, 'فيها كلام ما ينقرا على هاللون.', 'رجّع لونها', () => set({ bg: null }));
  const own = v.c ?? v.bg; if (own?.startsWith('#')) { const [p] = nearest(own); add(`own:${own}`, 'برّا ألوان النادي، متأكد؟', `حط ${p.name}`, () => set(pane.kind === 'block' ? { bg: p.k } : withDark(pane.el, p.k))); }
  if (v.f === 'hand' && o.f !== 'hand' && !/^H1$/.test(pane.el.tagName)) add('hand', 'هذا الخط للعنوان الكبير بس، متأكد؟', 'رجّع خطه', () => set({ f: null }));
  if (pane.kind === 'image') {
    const words = L.idx.units.filter((u) => u.kind === 'text' && !u.el.contains(pane.el) && u.el.getClientRects().length).map((u) => [u, behind(u.el)]).filter(([, b]) => b?.pic === pane.el), now = { ...o, ...v }, fails = (x) => words.filter(([u, b]) => { const g = shades(b, x), c = hex(nums(cs(u.el).color)); return g && g.some((y) => contrast(c, y) < (large(u.el) ? 3 : 4.5)); }).length;
    if (Object.keys(v).length && words.length && fails(now) > fails(o)) { let d = now.dim; while (d < 90 && fails({ ...now, dim: d }) > fails(o)) d += 5; const ok = d < 90; add(`over:${Math.round(now.dim / 10)}:${Math.round(now.tint / 10)}:${Math.round(now.lit / 10)}`, 'الكلام اللي فوقها صار ما ينقرا.', ok ? 'زد التعتيم لين ينقرا' : 'رجّعها لأصلها', () => (ok ? set({ dim: d }) : reset())); }
  }
  return out;
}
function warn(v) {
  const t = troubles(v)[0], n = pane.box.querySelector('.st-fmt-n'), key = t ? t.k + t.label : ''; if (n.dataset.k === key) return; n.dataset.k = key; n.hidden = !t;
  n.replaceChildren(...(t ? [h('p', { text: t.text }), h('div', {}, ...(t.label ? [h('button', { type: 'button', class: 'st-chip on', onclick: () => t.run() }, t.label)] : []), h('button', { type: 'button', class: 'st-chip', onclick: () => { sure.add(t.k); sync(); } }, 'خله كذا'))] : []));
}
const reset = () => set(Object.fromEntries(KEYS[pane.kind].map((k) => [k, null])));

// ---------- يفتح ويلحق المختار ويقفل ----------
export function openStyle(r = selected(), at) {
  if (!canStyle(r)) return close(); finish(); const kind = kindOf(r.aid); tmp = null; if (at) tab = at; const same = pane?.aid === r.aid; if (same) return sync();
  const fresh = !pane, old = pane; pane = { aid: r.aid, at: kind === 'text' ? undefined : r.t === 'image' ? undefined : {}, page: r.page, block: r.block, el: r.el, kind, box: old?.box ?? h('section', { class: 'st-fmt' }), back: old?.back ?? document.activeElement, off: old?.off ?? backable(() => close()) };
  pane.base = origin(pane); if (kind !== 'image') remember(r.aid, kind === 'block' ? pane.base.bg : pane.base.c);
  const b = pane.box, title = h('h2', { text: TITLE[kind], tabindex: '-1' }); b.setAttribute('aria-label', TITLE[kind]); b.dataset.kind = kind; b.dataset.tab = tab;
  const tabs = kind === 'text' && h('div', { class: 'st-seg st-fmt-t', role: 'group', 'aria-label': 'وش تغيّر' }, [['c', 'اللون'], ['f', 'الخط'], ['s', 'الحجم']].map(([k, n]) => h('button', { type: 'button', 'data-tab': k, 'aria-pressed': String(tab === k), text: n, onclick: (e) => { b.dataset.tab = tab = k; b.querySelectorAll('[data-tab]').forEach((x) => x.setAttribute('aria-pressed', String(x === e.currentTarget))); seat(); } })));
  b.replaceChildren(h('header', {}, title, h('button', { type: 'button', class: 'st-fmt-0', onclick: (e) => { if (e.currentTarget.getAttribute('aria-disabled') !== 'true') reset(); } }, kind === 'text' ? 'رجّعه لأصله' : 'رجّعها لأصلها'), h('button', { type: 'button', class: 'st-done', onclick: () => close() }, 'تم')), tabs || '', h('div', { class: 'st-fmt-b' }, kind === 'text' ? textBody() : kind === 'image' ? picBody() : section('c', 'اللون', swatches('bg'))), h('div', { class: 'st-fmt-n', role: 'status', hidden: true }));
  if (fresh) { app().append(b); app().classList.add('fmt'); b.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } }); if (!calm()) b.animate([{ opacity: 0, transform: wide() ? 'translateX(-14px)' : 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 200, easing: 'cubic-bezier(.2,.8,.2,1)' }); title.focus({ preventScroll: true }); }
  sync(); seat();
}
export function close() { if (!pane) return; const p = pane; pane = null; tmp = null; p.off(); p.box.remove(); app().classList.remove('fmt'); pad(''); repaint(); if (p.back?.isConnected) p.back.focus?.({ preventScroll: true }); emit('fmt:shut'); }
const pad = (v) => currentLayer()?.doc.documentElement.style.setProperty('--st-pad', v);
/** المكان اللي يتغيّر يبقى باين: فوق اللوح على الجوال، وجنبه على اللابتوب (الصفحة تصغر شوي وما يتغيّر ترتيبها). soft: لا ينزل وهو باين */
function seat(soft) {
  if (!pane) return; const m = $('.st-main'), L = currentLayer(); if (!L) return; app().style.setProperty('--fs', wide() ? String(Math.max(0.5, (m.clientWidth - pane.box.offsetWidth) / m.clientWidth).toFixed(4)) : '1');
  const low = wide() ? L.win.innerHeight : pane.box.getBoundingClientRect().top - m.getBoundingClientRect().top; if (!wide()) pad(Math.round(L.win.innerHeight - low + 40) + 'px');
  const r = pane.el.getBoundingClientRect(), top = 12; if (soft && r.top >= 0 && Math.min(r.bottom, r.top + 120) <= low) return; if (r.top >= top && r.bottom <= low - 12) return;
  L.win.scrollBy({ top: r.height > low - 24 ? r.top - top : r.top - (low - r.height) / 2, behavior: 'auto' });
}

export function start() {
  painter(paint, true);
  addButton('bar', { id: 'look', label: 'الشكل', order: 11.7, when: (r) => r.t !== 'block' && canStyle(r), run: (r) => openStyle(r) });
  on('select', (r) => { if (pane) canStyle(r) ? openStyle(r) : close(); }); on('deselect', () => setTimeout(() => { if (pane && !selected()) close(); }, 0)); on('leave', close);
  on('drafts', () => { if (pane && !tmp) { if (!pane.el.isConnected) { const r = selected(); return r && canStyle(r) ? ((pane.aid = ''), openStyle(r)) : close(); } sync(); } });
  on('state', () => { if (pane && !canStyle(selected())) close(); }); addEventListener('resize', () => pane && seat());
  $('.st-bar').addEventListener('click', () => close(), true);
}
