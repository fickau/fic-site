// يمشي على نصوص الصفحة ويقسمها أماكن تنضغط، بنفس الترتيب ونفس القاعدة في البناء (parse5) وفي المتصفح (DOM).
// البناء (scripts/studio-html.mjs) يعطي كل مكان عنوانه ويكتبه في studio-map.json، والمتصفح يمشي نفس المشية ويطابق بالترتيب (indexPage تحت).
import { norm, hash, srcKey } from './studio-aid.js';

const OUT = /^(script|style|svg|template|noscript|object|iframe|select|option|textarea)$/;
// مسار الصفحة ونص الصفحات الممسوح وعدّاد المطبوع: ما هي أماكن للكتابة. data-c: نسخ شريط المؤشرات يضيفها المتصفح
const OFF = /(^|\s)(print-only|crumbs|rd-t|odo|toaster|tc-tag)(\s|$)/;
const INLINE = /^(b|strong|em|i|mark|span|a|br|small|bdi|time|sup|sub|u|wbr)$/;
export const LETTER = /[\u0621-\u064A0-9A-Za-z]/;

/** T: قراءة الشجرة. kids(n) text(n) (للنص بس، وإلا null) tag(n) attr(n,k) up(n) */
export function textOf(n, T) { const t = T.text(n); return t !== null ? t : OUT.test(T.tag(n)) ? '' : T.kids(n).map((k) => textOf(k, T)).join(''); }
const inline = (n, T) => T.kids(n).every((k) => T.text(k) !== null || (INLINE.test(T.tag(k)) && inline(k, T)));
const skip = (n, T) => OUT.test(T.tag(n)) || OFF.test(T.attr(n, 'class') ?? '') || T.attr(n, 'data-c') !== null;
const has = (n, c, T) => (' ' + (T.attr(n, 'class') ?? '') + ' ').includes(` ${c} `);

/** كل نص في الجزء بترتيبه: { node, head?, copies?, block, cards, auto? }. head: عنوان له aria-label ونسخ بالكشيدة، فهو مكان واحد */
export function places(root, T) {
  const out = [], band = new Map();
  const go = (n, c) => {
    if (T.text(n) !== null) { if (LETTER.test(T.text(n))) out.push({ node: n, text: norm(T.text(n)), ...c }); return; }
    if (skip(n, T)) return;
    // النص المخفي: رقم العدّاد يبقى نصه هو الرقم، وغيره للقارئ الآلي بس
    if (has(n, 'vh', T) && T.attr(T.up(n), 'data-count') === null) return;
    const sb = T.attr(n, 'data-sb'), sc = T.attr(n, 'data-sc'), sl = T.attr(n, 'data-sl');
    if (sb) c = { ...c, block: sb };
    if (sl !== null) c = { ...c, list: sl };
    if (sc) c = { ...c, cards: [{ key: sc, list: c.list ?? '', node: n }, ...c.cards] };
    if (['data-o', 'data-t', 'data-sr', 'data-count', 'data-in', 'data-badge', 'data-ended', 'data-cta-date', 'data-lx-n', 'data-lx-t', 'data-lx-g', 'data-tc-say'].some((a) => T.attr(n, a) !== null) || ['board-n', 'ph-n', 'rd-n', 'rd-c'].some((x) => has(n, x, T))) c = { ...c, auto: 'calc' };
    if (T.attr(n, 'data-lx-band') !== null) c = { ...c, band: true };
    // مجسم العضو: اسمه في خاصية، لا في نص
    if (T.attr(n, 'data-n') !== null) { out.push({ node: n, attr: 'data-n', text: norm(T.attr(n, 'data-n')), ...c }); return; }
    const say = T.attr(n, 'aria-label');
    if (/^h[1-6]$/.test(T.tag(n)) && say && LETTER.test(say)) {
      const lines = T.kids(n).filter((k) => T.text(k) === null && has(k, 'l', T));
      if (!lines.length) { out.push({ node: n, head: true, text: norm(say), ...c }); return; }
      for (const l of lines) out.push({ node: l, head: true, line: true, text: norm(textOf(l, T)), ...c });
      return;
    }
    for (const k of T.kids(n)) go(k, c);
  };
  go(root, { block: '', cards: [] });
  // الشريط اللي يكرر نفس الجملة: كلها مكان واحد
  return out.filter((p) => { if (!p.band) return true; const k = p.block + p.text; if (band.has(k)) { band.get(k).copies.push(p.node); return false; } p.copies = []; band.set(k, p); return true; });
}
/** النص ينطلع منه لأقرب أب كله كلام: «التقى <mark>بالأستاذ</mark> محمد» فقرة وحدة */
export function* climb(node, T, stop) { for (let e = T.up(node); e && e !== stop && inline(e, T); e = T.up(e)) yield e; }

// ——— المتصفح ———
const DOM = { kids: (n) => [...n.childNodes].filter((k) => k.nodeType === 1 || k.nodeType === 3), text: (n) => (n.nodeType === 3 ? n.data : null), tag: (n) => n.localName ?? '', attr: (n, k) => n.getAttribute?.(k) ?? null, up: (n) => n.parentElement };
/**
 * يربط الصفحة المفتوحة بالخريطة، مرة وحدة قبل أي طبقة. يرجع قائمة:
 * { kind:'text'|'link'|'image', row, page, aid, others, auto, node, el, head?, attr? }. node نص أو عنصر (اللي يتبدّل كلامه)، وel عنصره اللي ينضغط.
 * head: عنوان، يتبدّل كل نسخه وaria-label. attr: الكلام في خاصية (اسم المجسم).
 */
export function indexPage(doc, map, page) {
  const out = [];
  const run = (root, rows, p) => {
    const left = new Map(); // لكل قسم أسطره اللي ما انأخذت
    for (const r of rows.anchors ?? []) { if (!left.has(r[1])) left.set(r[1], []); left.get(r[1]).push(r); }
    // صفحة '*' (القائمة وآخر الصفحة): السطر الواحد لكل ظهور، فما ينحذف
    const take = (block, h) => { const l = left.get(block), i = l ? l.findIndex((r) => r[0] === h) : -1; return i < 0 ? null : p === '*' ? l[i] : l.splice(i, 1)[0]; };
    const done = new Set();
    for (const u of places(root, DOM)) {
      if (done.has(u.node)) continue;
      let node = u.node, r = take(u.block, hash(u.text));
      if (!r && !u.head && !u.attr) for (const e of climb(u.node, DOM, root)) if ((r = take(u.block, hash(textOf(e, DOM))))) { node = e; const w = doc.createTreeWalker(e, 4); while (w.nextNode()) done.add(w.currentNode); break; }
      if (r) for (const n of [node, ...(u.copies ?? [])]) out.push({ kind: 'text', row: r, page: p, aid: r[2], others: r[3] || [], auto: r[4], node: n, el: n.nodeType === 3 ? n.parentElement : n, head: u.head, attr: u.attr });
    }
    const box = (e) => e.closest('[data-sb]')?.getAttribute('data-sb') ?? '';
    const links = [...(rows.links ?? [])];
    for (const a of root.querySelectorAll('a[href]')) { const i = links.findIndex((r) => r[0] === a.getAttribute('href') && r[2] === box(a) && r[1] === hash(textOf(a, DOM))); if (i >= 0) { const r = p === '*' ? links[i] : links.splice(i, 1)[0]; out.push({ kind: 'link', row: r, page: p, aid: r[3], value: r[4], others: r[5] || [], node: a, el: a }); } }
    const images = [...(rows.images ?? [])];
    for (const m of root.querySelectorAll('img')) { const k = srcKey(m.getAttribute('src')), i = images.findIndex((r) => r[0] === k && r[1] === box(m)); if (i >= 0) { const r = images.splice(i, 1)[0]; out.push({ kind: 'image', row: r, page: p, aid: r[2], others: r[3] || [], node: m, el: m }); } }
  };
  const main = doc.querySelector('main');
  if (main && map.pages[page]) run(main, map.pages[page], page);
  if (map.pages['*']) for (const z of doc.querySelectorAll('[data-sb="nav"],[data-sb="dock"],[data-sb="foot"]')) if (!main?.contains(z)) run(z, map.pages['*'], '*');
  return out;
}
