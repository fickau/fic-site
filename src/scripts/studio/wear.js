// رسم «الشكل» فوق الصفحة: اللون والخط والحجم، والتعتيم، واللي انشال واللي انتقل. نفس دوال studio-style.js اللي ينبني بها الموقع، فاللي يبان هنا هو اللي ينزل.
// تستعمله صفحة الشغل، ومصغّرات الأجهزة، وصفحة الصديق.
import { S, emit, painter, edits, beneath, currentLayer, place } from './core.js';
import { kindOf, merge, hostOf, baseOf, pieceOf, reorder, look, CSS } from '../../lib/studio-style.js';
import { DOM } from './page.js';

// ---------- القيمة الحين ----------
const built = (aid, page) => S.map.pages[page]?.styles?.[aid] ?? null;
/** المنشور تحت مسودته */
export const under = (aid, page) => beneath(aid, page).reduce((o, n) => merge(o, n), built(aid, page));
export const mine = (aid, page) => S.drafts.find((d) => d.t === 'style' && d.aid === aid && d.page === page && (!d.by || d.by === S.me?.id));
/** شكل المكان الحين كامل: المبني، وفوقه المنشور، وفوقه مسودته. null = على أصله */
export const styleOf = (aid, page = S.page) => { const d = mine(aid, page); return d ? merge(under(aid, page), d.now) : under(aid, page); };
/** اللي تحت إصبعه وما انحفظ: { aid, now } */
export let tmp = null; export const hold = (x) => { tmp = x; };
/** رد الـAI قبل ما ياخذه: aid ← رقعة فوق شكله الحين */
const trial = new Map(); export function tryAll(list) { trial.clear(); for (const [aid, now] of list ?? []) trial.set(aid, { ...trial.get(aid), ...now }); repaint(); }

// ---------- القطعة وإخوانها ----------
const groups = new WeakMap(); // لكل طبقة: الأب ← إخوانه بترتيبهم الأصلي قبل أي نقل
/** القطعة اللي تنشال وتنتقل لما يضغط على el، ورقمها بين إخوانها الأصليين */
export function pieceFor(el, kind, L = currentLayer()) { const p = pieceOf(el, DOM, kind); if (!p.list.length) return p; const g = groups.get(L), up = p.el.parentElement, o = g.get(up); if (!o) { g.set(up, p.list); return p; } return { ...p, list: o, i: o.indexOf(p.el) }; }
export const targets = (L, aid) => (kindOf(aid) === 'card' ? [...L.doc.querySelectorAll(`#main [data-sc="${CSS1.escape(aid.split(':').slice(2).join(':'))}"]`)] : kindOf(aid) === 'block' ? [...L.doc.querySelectorAll(`[data-sb="${CSS1.escape(aid.split(':').slice(2).join(':'))}"]`)] : (L.idx.byAid.get(aid) ?? []).filter((u) => !u.attr && u.kind !== 'link' && !u.el.closest('[data-sb="jump"]')).map((u) => u.el)), CSS1 = window.CSS;
/** كل الأشكال اللي على الصفحة الحين: aid ← القيمة كاملة */
function wanted(L, es) {
  const m = new Map(Object.entries({ ...S.map.pages['*']?.styles, ...S.map.pages[L.page]?.styles })); for (const e of es) if (e.t === 'style') m.set(e.aid, merge(built(e.aid, L.page), e.now));
  if (L === currentLayer()) { for (const [aid, now] of trial) m.set(aid, merge(m.get(aid), now)); if (tmp) m.set(tmp.aid, tmp.now); } for (const [a, v] of m) if (!v) m.delete(a); return m;
}
const here = (L) => wanted(L, edits().filter((e) => e.page === L.page));
/** نقلات إخوان p: [[رقمه, كم], …]، بلا واحد (but) */
export function movesIn(p, but, L = currentLayer()) { const out = []; for (const [aid, v] of here(L)) if (v.o && aid !== but) for (const el of targets(L, aid)) { const q = pieceFor(el, kindOf(aid), L); if (q.i >= 0 && q.el.parentElement === p.el.parentElement) { out.push([q.i, v.o]); break; } } return out; }

// ---------- الرسم ----------
const worn = new WeakMap(), sigs = new WeakMap();
/** يحط العناصر في أماكنها بترتيب جديد، واللي بينها (رسمة أو فاصل) ما يتحرك */
export function seat(want) { const now = [...want].sort((a, b) => (a.compareDocumentPosition(b) & 4 ? -1 : 1)); if (now.every((x, i) => x === want[i])) return; const doc = want[0].ownerDocument, slots = now.map((x) => { const c = doc.createComment(''); x.replaceWith(c); return c; }); slots.forEach((c, i) => c.replaceWith(want[i])); }
function paint(L, es) {
  if (!worn.has(L)) { const s = L.doc.createElement('style'); s.dataset.sx = ''; s.textContent = CSS; L.doc.head.append(s); worn.set(L, []); sigs.set(L, new Map()); groups.set(L, new Map()); }
  for (const [el, cls, vars] of worn.get(L)) { el.classList.remove(...cls); vars.forEach((v) => el.style.removeProperty(v)); }
  const list = [], put = (el, cls, vars = {}) => { if (!cls.length) return; el.classList.add(...cls); for (const [k, v] of Object.entries(vars)) el.style.setProperty(k, v); list.push([el, cls, Object.keys(vars)]); }, want = wanted(L, es), moves = new Map(); worn.set(L, list);
  for (const [aid, now] of want) for (const el of targets(L, aid)) {
    const kind = kindOf(aid), l = look(kind, now, baseOf(el, DOM, kind)); put(hostOf(el, DOM, kind), l.cls, l.vars); if (l.box) put(hostOf(el, DOM, 'box'), l.box.cls, l.box.vars); if (l.align) put(hostOf(el, DOM, 'align'), [l.align]);
    if (!now.o && !now.off) continue; const p = pieceFor(el, kind, L); if (now.off && p.off) put(p.el, [trial.get(aid)?.off ? 'st-going' : 'sx-off']); /* رد الـAI: يبهت لين ياخذه، فيشوف وش بينشال */ if (now.o && p.i >= 0) { const up = p.el.parentElement; if (!moves.get(up)?.some(([i]) => i === p.i)) moves.set(up, [...(moves.get(up) ?? []), [p.i, now.o]]); }
  }
  for (const [up, l] of groups.get(L)) if (l.every((x) => x.parentElement === up)) seat(reorder(l.length, moves.get(up) ?? []).map((i) => l[i]));
  if (L !== currentLayer()) return; const old = sigs.get(L), now = new Map([...want].map(([a, v]) => [a, JSON.stringify(v)])), diff = [...new Set([...old.keys(), ...now.keys()])].filter((a) => old.get(a) !== now.get(a)); sigs.set(L, now);
  if (diff.length) emit('restyled', diff.flatMap((a) => targets(L, a)));
}
export const repaint = () => { const L = currentLayer(); if (L) { paint(L, edits().filter((e) => e.page === L.page)); place(); } };
/** اللي انشال من الصفحة الحين: [{ aid, el }] */
export const dropped = (L = currentLayer()) => (L ? [...here(L)].filter(([, v]) => v.off).map(([aid]) => ({ aid, el: targets(L, aid)[0] })).filter((x) => x.el) : []);

let on1 = false; export function start() { if (!on1) { on1 = true; painter(paint, true); } }
