// الترتيب «زي شاشة الجوال»: ضغط مطوّل، تهتز البطاقات أو الأقسام، يسحب ويكبّر ويشيل. و«رتّب» بالسهمين للي ما عرف الضغط المطوّل.
// و«+» بين الأقسام يفتح خانة وحدة (add.js). هنا رسم اللي انزاد، و«عدّله» بكل خاناته، والمكان المحجوز. ما ينلمس ترتيب الملفات: كله قوائم مفاتيح (data-sb وdata-sc).
import { canDrop } from './style.js';
import { hush, HUSH } from './gone.js';
import { ADD } from '../../lib/studio-limits.js';
import { S, h, icon, on, emit, sheet, toast, overlay, place, addStyle, addButton, draft, undraft, painter, frame, currentLayer, deselect, ignoreNext, calm, newId, edits, canPage, canFile, cut, go, allMine, parseAid, words, asDay, reveal, backable, kept, few, firstId, redraft as again } from './core.js';
import { pickPhotos, cropSheet, badLink, typingNew, listening } from './edit.js';
import { openAdd } from './add.js';
import { noun, fresh, kindOf, cardName } from './names.js';

const blocksOf = (page = S.page) => S.map.pages[page]?.blocks ?? [], info = (k, page) => blocksOf(page).find((b) => b.k === k);
const sb = (L, k) => L.doc.querySelector(`#main [data-sb="${CSS.escape(k)}"]`), may = () => canPage(S.dept, S.page) && !S.frozen; // الخادم يوقف الكل، والمالك معهم
const FILE = /^[a-z]+\/[^#]+$/, slotOf = (q, i) => q.slots[i] ?? (/^c\d$/.test(q.slots[0].find((x) => /^c\d$/.test(x)) ?? '') ? [`c${i % 4}`] : (q.slots.at(-1) ?? []).filter((x) => x !== 'big'));
const SLOT = /^(c[0-3]|big|solid)$/; // أصناف تتبع المكان لا البطاقة، مثل studio-html.mjs: الأولى كبيرة والألوان بالدور

// ---------- الرسم: نفس نتيجة scripts/studio-html.mjs ----------
const seat = (c, i) => { const w = c.ownerDocument.createTreeWalker(c, 4); while (w.nextNode()) { const t = w.currentNode.data; if (/^\s*\d{1,2}\s*$/.test(t) && +t === i + 1) return w.currentNode; } return null; };
function base(L) {
  if (L.ord) return L.ord; const groups = new Map(), lists = [];
  for (const b of blocksOf(L.page)) { const el = sb(L, b.k); if (el && b.move) { const g = groups.get(b.move) ?? { keys: [], els: [] }; g.keys.push(b.k); g.els.push(el); groups.set(b.move, g); } }
  for (const l of L.doc.querySelectorAll('#main [data-sl]')) { const cards = [...l.children].filter((c) => c.dataset.sc); if (!cards.length) continue; const nums = cards.map(seat); lists.push({ l, block: l.closest('[data-sb]')?.dataset.sb, cards, slots: cards.map((c) => [...c.classList].filter((x) => SLOT.test(x))), nums: nums.every(Boolean) ? nums.map((n) => [n, n.data]) : null, i: cards.map((c, i) => c.style.getPropertyValue('--i').trim() === String(i)) }); }
  return (L.ord = { groups: [...groups.values()], lists, adds: new Map(), key: '' });
}
/** الترتيب المطلوب، واللي مو فيه ينزل بعد جاره الأصلي */
function arrange(keys, want) { const w = want.filter((k) => keys.includes(k)), out = [...w]; if (!w.length) return keys; keys.forEach((k, i) => { if (out.includes(k)) return; const prev = keys.slice(0, i).reverse().find((x) => out.includes(x)); out.splice(prev ? out.indexOf(prev) + 1 : 0, 0, k); }); return out; }
// كل عنصر ينحط في الخانة رقم كذا، واللي بينهم (سكربت أو فاصل) يبقى مكانه
function seatAll(now, want) { if (now.every((e, i) => e === want[i])) return; const marks = now.map((e) => { const m = e.ownerDocument.createComment(''); e.before(m); return m; }); want.forEach((e, i) => marks[i].replaceWith(e)); }
const inDom = (els) => [...els].sort((a, b) => (a.compareDocumentPosition(b) & 4 ? -1 : 1));
function paint(L, es) {
  if (drag || typingNew()) return; /* وهو يكتب في شي انزاد ما ينعاد رسمه */ const B = base(L), mine = es.filter((e) => ['move', 'size', 'add', 'item'].includes(e.t)), key = JSON.stringify(mine.map((e) => [e.id, e.now])); if (key === B.key) return; B.key = key;
  // المضاف
  const adds = mine.filter((e) => e.t === 'add' && e.now); for (const [id, el] of B.adds) { el.remove(); B.adds.delete(id); }
  for (const e of adds) { const after = sb(L, e.at?.after ?? e.aid.split(':').pop()); if (!after) continue; const el = drawAdd(L.doc, e, after), nav = after.nextElementSibling; (nav?.dataset?.sb === 'jump' ? nav : after).after(el); B.adds.set(e.id, el); } // شريط أقسام الصفحة لازق تحت العنوان: اللي بعد العنوان ينحط بعده
  const blocks = mine.filter((e) => e.t === 'move' && e.at?.blocks).at(-1)?.now ?? [];
  for (const g of B.groups) { const els = [...g.els, ...[...B.adds.values()].filter((a) => a.parentNode === g.els[0].parentNode)], now = inDom(els), by = new Map(els.map((e) => [e.dataset.sb, e])), start = [...g.keys]; for (const a of B.adds.values()) if (els.includes(a)) start.splice(start.indexOf(a.dataset.after) + 1, 0, a.dataset.sb); seatAll(now, arrange(start, blocks).map((k) => by.get(k))); }
  // البطاقات
  for (const q of B.lists) {
    const of = (t) => mine.filter((e) => e.t === t && (e.at?.cards === q.block || e.aid === `b:${L.page}:${q.block}`)), want = of('move').at(-1)?.now ?? [], keys = q.cards.map((c) => c.dataset.sc), off = new Map(of('item').flatMap((e) => (e.now?.off ? [[e.now.off, true]] : e.now?.on ? [[e.now.on, false]] : []))), size = new Map(of('size').map((e) => [e.at?.key, e.now]));
    for (const x of q.extra ?? []) x.remove();
    const late = want.length ? keys.filter((k) => !want.includes(k)) : [], order = want.length ? [...late.filter((k) => FILE.test(k)), ...want.filter((k) => keys.includes(k)), ...late.filter((k) => !FILE.test(k))] : keys;
    seatAll(inDom(q.cards), order.map((k) => q.cards[keys.indexOf(k)])); q.cards.forEach((c, i) => { c.hidden = off.get(keys[i]) === true; });
    q.extra = seatNew(L, q, of('item').filter((e) => e.now?.add), want.length > 0);
    // الأولى كبيرة والألوان بالدور والأرقام: تتبع المكان، والجديدة تنحسب معهم
    const all = inDom([...q.cards, ...q.extra]), show = all.filter((c) => !c.hidden), last = all.length - 1;
    for (const c of all) {
      const at = c.hidden ? last : show.indexOf(c), k = c.dataset.sc, two = size.get(k); c.classList.remove('c0', 'c1', 'c2', 'c3', 'big', 'solid'); c.classList.add(...slotOf(q, at)); if (two === 2) c.dataset.sz = 2; else if (two === 1) { delete c.dataset.sz; c.classList.remove('big'); }
      if (q.nums) { const node = c.dataset.item ? seat(c, c.seat0 ?? 0) : q.nums[keys.indexOf(k)][0]; if (node) { node.data = q.nums[at]?.[1] ?? String(at + 1).padStart(2, '0'); if (c.dataset.item) c.seat0 = at; } } if (q.i.every(Boolean)) c.style.setProperty('--i', at);
    }
  }
}
// ---------- قسم انخفى (من الشرائح) ----------
// انخفى ونزل للزوار (hid في الخريطة): ما عاد في الصفحة، فنحط مكانه لوح باسمه عشان يبقى في الشرائح ويرجع
function ghosts(L) { if (L.ghosts) return; L.ghosts = true; let last = null; for (const b of S.map.pages[L.page]?.blocks ?? []) { if (b.in) continue; let el = sb(L, b.k); if (!el && b.hid) { el = L.doc.createElement('section'); el.dataset.sb = b.k; el.dataset.stOff = 'old'; el.hidden = true; last ? last.after(el) : L.doc.getElementById('main').prepend(el); } last = el ?? last; } }
function veil(L, es) {
  ghosts(L); for (const e of L.doc.querySelectorAll('[data-st-off]')) { if (/old|back/.test(e.dataset.stOff)) { e.dataset.stOff = 'old'; continue; } delete e.dataset.stOff; e.hidden = false; }
  for (const e of es) { const k = e.t === 'item' && e.at?.blocks && (e.now?.off ?? e.now?.on), el = k && sb(L, k); if (!el) continue; if (el.dataset.stOff === 'old') { if (e.now.on) el.dataset.stOff = 'back'; } else if (e.now.off) { el.hidden = true; el.dataset.stOff = '1'; } }
}
const mk = (doc, tag, cls, text, ...kids) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; e.append(...kids); return e; };
export const imgUrl = (i) => (i?.img ? '/api/studio/image/' + i.img : '/' + String(i ?? '').replace(/^\//, ''));
/** قسم مضاف بأصناف الموقع نفسها، مثل section() في studio-html.mjs */
function drawAdd(doc, e, near) {
  const a = e.now, cls = near.className ?? '', lx = /(^|\s)(lx-|sp |ldr)/.test(cls), tone = near.dataset.lxTone ?? (lx || /(^|\s)hm(\s|$)/.test(cls) ? 'dark' : null), M = (...x) => mk(doc, ...x), body = [], F = (el, k) => { el.dataset.f = k; return el; }; let n = 0;
  if (a.kind === 'hold') { body.push(M('p', 'todo', '', M('strong', '', `محجوز: ${a.title || 'مكان'}`), ...(a.body ? [doc.createElement('br'), a.body] : []))); }
  else if (a.kind === 'faq') {
    const cid = [...(doc.querySelector('.foot .fq')?.attributes ?? [])].map((x) => x.name).find((x) => x.startsWith('data-astro-cid')), t = (n) => { if (cid) n.setAttribute(cid, ''); return n; };
    const l = t(M('div', 'fq-l')); (a.items ?? []).forEach((x, i) => { const d = t(M('details', '', '', t(F(M('summary', '', x.q), `items.${i}.q`)), t(F(M('p', '', x.a), `items.${i}.a`)))); d.open = true; l.append(d); }); const w = t(M('div', 'fq', '', ...(a.title ? [t(M('div', 'fq-t', '', t(F(M('h2', '', a.title), 'title'))))] : []), l)); if (!a.title) w.style.gridTemplateColumns = 'minmax(0,1fr)'; body.push(w);
  } else {
    if (a.title) body.push(lx ? F(M('h2', 'lx-kc', a.title), 'title') : M('h2', 'h2', '', F(M('span', '', a.title), 'title')));
    if (a.kind === 'stats') body.push(M('ul', 'stats', '', ...(a.items ?? []).map((x, i) => M('li', '', '', F(M('span', 'v', x.value), `items.${i}.value`), F(M('span', 'k', x.label), `items.${i}.label`)))));
    if (a.kind === 'text') body.push(...String(a.body ?? '').split(/\n+/).filter((x) => x.trim()).map((x) => F(M('p', 'prose', x.trim()), `body~${n++}`)));
    if (a.kind === 'photos') body.push(M('div', 'albs pk-albs', '', ...(a.items ?? []).map((x, j) => { const i = F(M('img'), `items.${j}`); i.src = imgUrl(x); i.alt = ''; return M('a', 'alb', '', i, ...(x.alt ? [M('span', 'tx', '', F(M('b', '', x.alt), `items.${j}.alt`))] : [])); })));
  }
  const s = M('section', lx ? 'lx-sec' : tone ? 'sec hm' : 'band', '', M('div', lx ? 'lx-wrap' : 'wrap stack', '', ...body)); s.dataset.sb = `add-${(e.at?.id ?? e.id).slice(1, 9)}`; s.dataset.after = near.dataset.sb; s.dataset.add = firstId(e); if (tone) s.dataset.lxTone = tone; return s;
}
// الجديدة تنحط وين الموقع بيحطها: اللي لها تاريخ بتاريخها، واللي لها ملف أول القائمة لو هي مرتبة باليد، والباقي آخرها
const dayOf = (k) => String(S.map.fields[k + '.yaml']?.find((f) => f.path === 'date')?.value ?? '').slice(0, 10);
function seatNew(L, q, es, manual) {
  const now = inDom(q.cards), days = now.map((c) => dayOf(c.dataset.sc)), down = !days.every((d, i) => !i || d >= days[i - 1]) || days.length < 2, file = FILE.test(now[0].dataset.sc), day = (e) => String(e.now.add.date ?? '').slice(0, 10);
  let from = 0; if (L.page === 'albums') { from = now.length; days.forEach((d, i) => { if (i && d > days[i - 1]) from = i; }); } // الألبومات: اللي ما لها صور آخر القائمة
  return [...es].sort((a, b) => (day(a) === day(b) ? 0 : (day(a) < day(b)) === down ? 1 : -1)).map((e) => {
    const c = drawItem(L, q, e), d = day(e), next = file && (manual ? now[0] : d && now.find((x, i) => i >= from && (down ? days[i] < d : days[i] > d))); next ? next.before(c) : inDom([...q.cards, ...q.l.querySelectorAll(':scope > [data-item]')]).at(-1).after(c); return c;
  });
}
const steps = (root, n) => { const p = []; for (; n && n !== root; n = n.parentNode) p.unshift([...(n.parentNode?.childNodes ?? [])].indexOf(n)); return n ? p : null; }, follow = (root, p) => p?.reduce((n, i) => n?.childNodes[i], root);
/** بطاقة جديدة: نسخة من شكل جارتها، وكل كلمة في مكانها هي (العنوان مكان العنوان والتاريخ مكان التاريخ)، لين تنبني بعد النشر */
function drawItem(L, q, e) {
  const doc = L.doc, add = e.now.add, pic = Object.values(add).find((x) => x?.img), good = (L.page === 'albums' ? [...q.cards].reverse() : [...q.cards]).sort((a, b) => !!b.querySelector('img') * (pic ? 1 : -1) - !!a.querySelector('img') * (pic ? 1 : -1))[0], sc = good.dataset.sc;
  const c = good.cloneNode(true), sub = sc.includes('#') ? sc.split('#')[1] : sc.includes('/') ? '' : sc, file = sc.split('#')[0] + '.yaml', old = (p) => S.map.fields[file]?.find((f) => f.path === p)?.value;
  const jobs = L.idx.units.filter((u) => good.contains(u.el) && u.kind !== 'image').map((u) => [u, follow(c, steps(good, u.node ?? u.kids?.[0] ?? u.el)), follow(c, steps(good, u.el))]);
  c.removeAttribute('id'); c.querySelectorAll('[id]').forEach((x) => x.removeAttribute('id')); c.querySelectorAll('[data-sb],[data-sc],[data-sl]').forEach((x) => { delete x.dataset.sb; delete x.dataset.sc; delete x.dataset.sl; }); c.querySelectorAll('.st-sel').forEach((x) => x.classList.remove('st-sel')); c.querySelectorAll('.lx-st').forEach((x) => (x.parentElement.children.length === 1 ? x.parentElement : x).remove()); c.classList.remove('st-sel', 'st-j', 'st-flash'); delete c.dataset.sz; c.hidden = false; c.dataset.sc = 'new-' + e.id; c.dataset.item = firstId(e);
  const drop1 = (el) => { const row = el?.closest('dl > div') ?? el; if (row && row !== c) row.remove(); };
  for (const [u, node, el] of jobs) {
    const p = parseAid(u.aid), key = p?.k === 'yaml' ? (sub && p.path.startsWith(sub) ? p.path.slice(sub.length) : p.path).replace(/^\./, '') : null; if (key === null || !el) continue;
    const set = (v, also) => { let m = el; if (node?.nodeType === 3 && el.childNodes.length > 1) { m = doc.createElement('span'); node.replaceWith(m); m.append(node); } m.dataset.f = key || 'body'; if (also?.length) m.dataset.also = also.join(); if (u.attr) el.setAttribute(u.attr, v); else if (node?.nodeType === 3) node.data = (/^\s/.test(node.data) ? ' ' : '') + v + (/\s$/.test(node.data) ? ' ' : ''); else el.textContent = v; };
    if (key === 'date' || u.auto === 'fields') { const also = ['time', 'place'].filter((k) => k !== key && old(k) && u.base.includes(words(old(k)))), more = also.map((k) => add[k]).filter(Boolean), v = key === 'date' ? [asDay(add.date), ...more].filter(Boolean).join('، ') : add[key]; v ? set(v, also) : drop1(el); continue; }
    const v = add[key] ?? (key === '' ? add.body : undefined); v ? set(v) : drop1(el);
  }
  const im = c.querySelector('img'); c.querySelectorAll('video,source').forEach((x) => x.remove());
  if (im && pic) { for (const a of ['srcset', 'sizes', 'style']) im.removeAttribute(a); im.src = imgUrl(pic); im.alt = pic.alt ?? ''; im.dataset.f = Object.keys(add).find((k) => add[k] === pic); } else if (im) { const b = im.closest('.im,.ph,picture'); (b && b !== c ? b : im).remove(); c.classList.remove('pic'); }
  for (const a of c.querySelectorAll('a[href].evlink')) { const l = add.link; if (!l) a.remove(); else { a.setAttribute('href', l); a.textContent = /^knowledge\//.test(l) ? 'اقرأ البحث' : /^events\//.test(l) ? 'صفحة الفعالية' : 'التفاصيل'; } }
  if (!add.bio) c.querySelectorAll('.lx-cv').forEach((x) => x.remove()); return c;
}

// ---------- الاهتزاز والسحب ----------
function addCss() { addStyle(`
#main [data-st-off]{display:none!important}
@media(min-width:700px){.site [data-sz="2"]{grid-column:span 2}}
.st-j{cursor:grab!important;touch-action:none;position:relative}
.st-jig .st-j *{pointer-events:none!important}
.st-jig .st-j .st-o,.st-jig .st-j .st-o *{pointer-events:auto!important}
.st-j.st-b{max-height:8.5rem!important;min-height:0!important;height:auto!important;overflow:hidden!important;margin:.6rem .75rem!important;padding-block:1rem!important;border-radius:16px!important;box-shadow:0 0 0 2px var(--citrus);content-visibility:visible!important}
.st-jig .st-dim{opacity:.35}
.st-drag{z-index:70!important;cursor:grabbing!important;box-shadow:0 18px 44px rgba(3,40,23,.4)!important;animation:none!important}
@media(prefers-reduced-motion:no-preference){.st-j:not(.st-drag){animation:st-wig .34s ease-in-out infinite alternate}.st-j:nth-child(2n):not(.st-drag){animation-delay:-.17s;animation-direction:alternate-reverse}.st-j.st-b:not(.st-drag){animation-name:st-wig2}@keyframes st-wig{from{rotate:-.7deg}to{rotate:.7deg}}@keyframes st-wig2{from{rotate:-.25deg}to{rotate:.25deg}}}
@media(prefers-reduced-motion:reduce){.st-j{outline:2px dashed var(--citrus);outline-offset:3px}}
.st-o-x>span,.st-o-size>span,.st-o-name>span{box-shadow:0 2px 8px rgba(3,40,23,.35);background:var(--on-citrus);color:#fff;border-radius:99px;padding:.3rem .75rem;font-weight:500}
.st-o-name>span{background:var(--citrus);color:var(--on-citrus);font-weight:700}
.st-o-plus{width:44px;height:44px;transform:translate(-50%,-50%)!important}
.st-o-plus>span{width:30px;height:30px;padding:0;border-radius:50%;display:grid;place-items:center;background:var(--card);color:var(--link);font:500 1.35rem/1 var(--latin);box-shadow:0 0 0 1.5px var(--green),0 2px 10px rgba(3,40,23,.25)}
.st-o-plus:hover>span{background:var(--citrus);color:var(--on-citrus)}
html.st-quiet .st-o-plus{display:none}
`); }
let mode = null, drag = null, controls = [];
const ordBar = () => document.querySelector('.st-ord');
const groupOf = (el) => { const k = el?.dataset.sb, B = base(currentLayer()); return B.groups.find((g) => g.keys.includes(k) || (el?.dataset.add && g.els[0].parentNode === el.parentNode)); };
/** الشرائح: القسم وإخوانه اللي يتبدّل معهم بترتيبهم الحين، أو null لو ما يتحرك. وsortTo يحطهم بترتيب جديد ويحفظه */
export const mates = (el) => { const g = may() && groupOf(el); return g ? inDom([...g.els, ...[...base(currentLayer()).adds.values()].filter((x) => x.parentNode === g.els[0].parentNode)]) : null; };
export function sortTo(want) { seatAll(mates(want[0]), want); mode = { what: 'blocks', list: want, L: currentLayer() }; commit(); mode = null; }
/** يدخل وضع الترتيب: بطاقات قائمة، أو أقسام */
function enter(what, el, tip) {
  const L = currentLayer(); if (!may()) { toast('هذا مو من صفحات قسمك.'); return false; } leave(); deselect();
  const list = what === 'cards' ? shownIn(el) : inDom([...groupOf(el).els, ...base(L).adds.values()].filter((x) => x.parentNode === groupOf(el).els[0].parentNode)); if (list.length < 2 && !tip) return false;
  const block = what === 'cards' ? el.closest('[data-sb]').dataset.sb : null, top = what === 'blocks' ? el.getBoundingClientRect().top : 0; mode = { what, el, block, list, L, off: backable(leave) };
  L.doc.documentElement.classList.add('st-jig', 'st-quiet'); document.querySelector('.st-app').classList.add('ordering'); list.forEach((c) => { c.classList.add('st-j'); if (what === 'blocks') c.classList.add('st-b'); });
  if (what === 'blocks') L.win.scrollBy(0, el.getBoundingClientRect().top - Math.min(Math.max(top, 90), L.win.innerHeight * 0.4)); // القسم يبقى تحت الإصبع بعد ما تنطوي الأقسام
  ordBar().querySelector('p').textContent = tip ?? (what === 'cards' ? 'اسحب البطاقة لمكانها.' : 'اسحب القسم لمكانه.'); draws(); try { navigator.vibrate?.(12); } catch {} emit('ordering', true); return true;
}
function draws() {
  controls.forEach((c) => c.remove()); controls = []; const b = mode.what === 'cards' ? info(mode.block) : null, edge = (c, s, dy = 0) => () => { const r = c.getBoundingClientRect(); return c.isConnected && !c.hidden ? { getBoundingClientRect: () => new DOMRect(s === 'end' ? r.left : r.right, r.top + dy, 1, 1) } : null; };
  for (const c of mode.list) {
    if (mode.what === 'blocks') { const k = c.dataset.sb; controls.push(overlay('', { kind: 'name', label: cut(info(k)?.label || c.querySelector('h1,h2,h3')?.textContent.trim() || 'قسم', 36), find: edge(c, 'start', 22) })); continue; }
    controls.push(overlay('', { kind: 'x', label: 'شيلها', find: edge(c, 'start', 12), run: () => drop(c) })); if (b?.sizes) { const two = c.dataset.sz === '2' || c.classList.contains('big'), o = overlay('', { kind: 'size', label: two ? 'صغّرها' : 'كبّرها', find: edge(c, 'end', 12), run: () => resize(c, two ? 1 : 2) }); o.el.style.transform = 'translate(0,-60%)'; controls.push(o); }
  }
}
export function leave() {
  if (!mode) return; const { L, list, off } = mode; off?.(); controls.forEach((c) => c.remove()); controls = []; list.forEach((c) => c.classList.remove('st-j', 'st-b', 'st-drag')); L.doc.documentElement.classList.remove('st-jig', 'st-quiet'); document.querySelector('.st-app').classList.remove('ordering'); const last = mode.last; mode = null; emit('ordering', false); last?.isConnected && last.scrollIntoView({ block: 'center' }); place();
}
const keysNow = (list, a) => list.map((c) => c.dataset[a]);
function commit() {
  const L = mode.L, page = L.page;
  if (mode.what === 'cards') { const q = base(L).lists.find((x) => x.l === mode.el), all = inDom(q.cards).map((c) => c.dataset.sc); draft({ aid: `b:${page}:${mode.block}`, t: 'move', at: { cards: mode.block }, now: all, was: q.cards.map((c) => c.dataset.sc), block: mode.block, page }); }
  else { const now = ['head', ...[...L.doc.querySelectorAll('#main [data-sb]')].map((e) => e.dataset.sb).filter((k) => base(L).groups.some((g) => g.keys.includes(k)) || k.startsWith('add-'))]; draft({ aid: 'p:' + page, t: 'move', at: { blocks: true }, now: [...new Set(now)], was: ['head', ...base(L).groups.flatMap((g) => g.keys)], page }); }
}
const shownIn = (l) => [...l.children].filter((x) => x.dataset.sc && !x.hidden);
const redo = () => { if (mode?.what !== 'cards') return; mode.list = shownIn(mode.el); mode.list.forEach((x) => x.classList.add('st-j')); draws(); };
const gone = (src) => { const n = noun(src); return n ? `${n.f ? 'انشالت' : 'انشال'} ال${n.one}.` : 'انشالت من الصفحة.'; };
export const newOf = (el) => { const id = el?.closest('[data-item],[data-add]'), k = id?.dataset.item ?? id?.dataset.add; return k && edits().find((e) => firstId(e) === k); };
/** يشيل بطاقة من قائمتها، من الترتيب أو من سطر المكان */
function drop(c, block = mode?.block) {
  const k = c.dataset.sc, page = S.page; if (c.dataset.item) { dropNew(newOf(c)); return redo(); }
  if (shownIn(c.parentElement).length < 2) return toast('هذي آخر وحدة هنا، فما تنشال.');
  draft({ id: newId(), aid: `b:${page}:${block}`, t: 'item', at: { cards: block, key: k }, now: { off: k }, was: { on: k }, block, page }); redo(); toast(gone(k.includes('/') ? k : info(block)?.src), { label: 'رجّعها', ms: HUSH, run: () => { bring(k, block, page); redo(); } }); hush(`${block}|${k}`);
}
/** يرجّع بطاقة انشالت، من المسودة أو بعد ما انتشرت */
export const bring = (k, block, page = S.page) => draft({ id: newId(), aid: `b:${page}:${block}`, t: 'item', at: { cards: block, key: k }, now: { on: k }, was: { off: k }, block, page });
const isDraft = (d) => S.drafts.some((x) => x.id === d.id);
/** يشيل شي انضاف: لو مسودة ينمسح وبس، ولو انتشر ينحفظ إنه انشال */
export function dropNew(d) { if (!d) return; if (isDraft(d) && firstId(d) === d.id) undraft(d.id); else again(d, null); toast(d.t === 'item' ? gone(info(d.at?.cards ?? d.block, d.page)?.src) : 'انشال القسم.'); }
function resize(c, n) { const was = c.dataset.sz === '2' || c.classList.contains('big') ? 2 : 1; draft({ aid: `b:${S.page}:${mode.block}`, t: 'size', at: { key: c.dataset.sc, cards: mode.block }, now: n, was, block: mode.block }); draws(); if (frame().win.innerWidth < 700) toast(n === 2 ? 'تبان أكبر في الآيباد واللابتوب.' : 'رجعت بمقاسها العادي.'); }

function startDrag(c, x, y) { const r = c.getBoundingClientRect(); drag = { c, x, y, ox: x - r.left, oy: y - r.top, raf: 0 }; c.classList.add('st-drag'); loop(); }
function moveTo() {
  const { c } = drag, prev = c.style.transform; c.style.transform = ''; const r = c.getBoundingClientRect(); c.style.transform = prev;
  const dx = mode.what === 'blocks' ? 0 : drag.x - drag.ox - r.left, dy = drag.y - drag.oy - r.top; c.style.transform = `translate(${dx}px,${dy}px) scale(1.03)`;
  const t = mode.list.find((o) => { if (o === c || o.dataset.item) return false; const b = o.getBoundingClientRect(); return mode.what === 'blocks' ? drag.y > b.top && drag.y < b.bottom : drag.x > b.left && drag.x < b.right && drag.y > b.top && drag.y < b.bottom; });
  if (!t || (drag.last === t && Date.now() - drag.at < 260)) return; drag.last = t; drag.at = Date.now();
  const before = new Map(mode.list.map((o) => [o, o.getBoundingClientRect()])), fwd = c.compareDocumentPosition(t) & 4, els = inDom(mode.what === 'cards' ? base(mode.L).lists.find((q) => q.l === mode.el).cards.filter((x) => x.isConnected) : mode.list), want = els.filter((e) => e !== c); want.splice(want.indexOf(t) + (fwd ? 1 : 0), 0, c); seatAll(els, want); drag.moved = true;
  if (!calm()) for (const o of mode.list) { if (o === c) continue; const a = before.get(o), b = o.getBoundingClientRect(); if (a.left !== b.left || a.top !== b.top) o.animate([{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px)` }, { transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' }); }
  place();
}
function loop() { if (!drag) return; const w = mode.L.win, H = w.innerHeight, e = 84, v = drag.y < e ? -(e - drag.y) / 7 : drag.y > H - e - 40 ? (drag.y - (H - e - 40)) / 7 : 0; if (v) w.scrollBy(0, v); const s = mode.what === 'cards' && mode.el.scrollWidth > mode.el.clientWidth + 8; if (s) { const W = w.innerWidth, k = drag.x < 50 ? -8 : drag.x > W - 50 ? 8 : 0; if (k) mode.el.scrollBy(k, 0); } moveTo(); drag.raf = w.requestAnimationFrame(loop); }
function endDrag() { if (!drag) return; const { c, moved, raf } = drag; mode.L.win.cancelAnimationFrame(raf); drag = null; c.style.transform = ''; c.classList.remove('st-drag'); ignoreNext(); mode.list = inDom(mode.list); mode.last = c; if (moved) commit(); draws(); }

function wire(L) {
  const d = L.doc; let t = 0, at = null; const stop = () => { clearTimeout(t); at = null; };
  d.addEventListener('pointerdown', (e) => {
    if (L !== currentLayer() || e.button > 0 || document.querySelector('.showing') || e.target.closest?.('[contenteditable],.st-ov')) return; const el = e.target;
    if (mode) { const c = mode.list.find((x) => x.contains(el)); if (c) { e.preventDefault(); if (c.dataset.item) toast('الجديدة يتحدد مكانها لحاله.'); else startDrag(c, e.clientX, e.clientY); } return; }
    at = { x: e.clientX, y: e.clientY }; clearTimeout(t);
    t = setTimeout(() => {
      const p = at; at = null; if (!p || document.querySelector('.st-sheet[open]')) return; const els = d.elementsFromPoint(p.x, p.y), card = els.map((x) => x.closest?.('[data-sl] > [data-sc]')).find((c) => c && c.closest('#main') && [...c.parentElement.children].filter((x) => x.dataset.sc && !x.hidden).length > 1), blk = els.map((x) => x.closest?.('[data-sb]')).find(Boolean); let b = blk; while (b && !groupOf(b)) b = b.parentElement?.closest('[data-sb]');
      if (!(card ? enter('cards', card.parentElement) : b && enter('blocks', b))) return; ignoreNext(); const c = mode.list.find((x) => x.contains(card ?? b)); if (c && !c.dataset.item) startDrag(c, p.x, p.y);
    }, 450);
  }, true);
  const mv = (e) => { const p = e.touches?.[0] ?? e; if (at && Math.hypot(p.clientX - at.x, p.clientY - at.y) > 10) stop(); if (drag) { drag.x = p.clientX; drag.y = p.clientY; if (e.cancelable) e.preventDefault(); } };
  d.addEventListener('pointermove', mv, true); d.addEventListener('touchmove', mv, { capture: true, passive: false }); // بعد الاهتزاز الإصبع يسحب البطاقة، مو الصفحة
  for (const k of ['pointerup', 'touchend', 'touchcancel']) d.addEventListener(k, () => { stop(); endDrag(); }, true); d.addEventListener('pointercancel', stop, true);
  L.win.addEventListener('keydown', (e) => { if (e.key === 'Escape' && mode) { e.stopPropagation(); leave(); } }, true);
  d.addEventListener('click', (e) => { if (mode && !e.target.closest?.('.st-ov')) { e.preventDefault(); e.stopImmediatePropagation(); if (!mode.list.some((c) => c.contains(e.target)) && !justDragged) leave(); } }, true);
}
let justDragged = false;

// ---------- «رتّب»: قائمة وسهمين ----------
/** اسم القائمة: عنوان قسمها لو له عنوان غير عناوين بطاقاته، وإلا نوع اللي فيها («الأخبار») */
function listName(L, l, k) { const b = info(k, L.page), head = b?.label && [...sb(L, k).querySelectorAll('h1,h2,h3,h4')].some((e) => !l.contains(e) && !e.closest('.vh')); return head ? `«${cut(b.label, 30)}»` : noun(b?.src || l.children[0]?.dataset.sc)?.all ?? (shownIn(l).slice(0, 2).map((c) => `«${cut(wordsOf(c), 18)}»`).join(' و') || 'بطاقات الصفحة'); }
const wordsOf = (c) => (['h2', 'h3', 'h4', 'b', 'figcaption', 'p'].map((t) => c.querySelector(t)?.textContent.trim()).find(Boolean) || c.textContent.trim()).replace(/\u0640+(?=[\u0621-\u064a])/g, '');
/** بطاقات انشالت من قائمة، وترجع من «رتّب»: [{ k, name, back }]، وback يعني راجعة بعد النشر */
function removed(L, q) { const b = info(q.block, L.page), keys = q.cards.map((c) => c.dataset.sc), on = new Set(edits().filter((e) => e.t === 'item' && e.page === L.page && e.at?.cards === q.block && e.now?.on).map((e) => e.now.on)); return [...q.cards.filter((c) => c.hidden).map((c) => ({ k: c.dataset.sc, name: wordsOf(c) })), ...(b?.off ?? []).filter((k) => !keys.includes(k)).map((k) => ({ k, name: cardName(k, L.page, q.block) || 'بطاقة', back: on.has(k) }))]; }
/** بطاقات داخل شريحة، تترتب أو ترجع */
export const cardsIn = (k) => { const L = currentLayer(), el = may() && sb(L, k); return !!el && base(L).lists.some((q) => el.contains(q.l) && (q.cards.length > 1 || removed(L, q).length)); };
/** «رتّب اللي داخلها»: بطاقات شريحة وحدة، بالسهمين أو بالسحب، واللي انشال منها يرجع من هنا */
export function arrows(k) {
  const L = currentLayer(), B = base(L), sets = [], top = sb(L, k); if (!may()) return toast('هذا مو من صفحات قسمك.');
  B.groups.forEach((g, i) => top.contains(g.els[0]) && g.els[0] !== top && sets.push({ name: B.groups.length > 1 && i ? `أقسام داخل «${info(g.els[0].parentElement.closest('[data-sb]')?.dataset.sb)?.label ?? 'القسم'}»` : 'أقسام الصفحة', what: 'blocks', el: g.els[0], get: () => inDom([...g.els, ...[...B.adds.values()].filter((a) => a.parentNode === g.els[0].parentNode)]), tell: (e) => info(e.dataset.sb)?.label || e.querySelector('h1,h2,h3')?.textContent || 'قسم' }));
  const keys = (q) => q.block + q.cards.map((c) => c.dataset.sc).sort(); // نفس البطاقات مرتين في القسم (المسرح وشريطه): قائمة وحدة، والثانية تتبعها
  B.lists.filter((q, i, a) => top.contains(q.l) && (q.cards.length > 1 || removed(L, q).length) && a.findIndex((x) => keys(x) === keys(q)) === i).forEach((q) => sets.push({ name: listName(L, q.l, q.block), what: 'cards', q, el: q.l, get: () => inDom(q.cards).filter((c) => !c.hidden), tell: wordsOf }));
  if (!sets.length) return toast('ما فيه شي يترتب في هذي الصفحة.'); let cur = sets[0]; const list = h('ol', { class: 'st-list' }), off = h('div', { class: 'st-gone' }), say = h('p', { class: 'vh', role: 'status' });
  const sel = h('select', { class: 'st-in', 'aria-label': 'وش ترتّب؟', onchange: () => { cur = sets[sel.value]; draw(); } }, sets.map((s, i) => h('option', { value: String(i), text: s.name })));
  const go = (e, d) => { const els = cur.get(), i = els.indexOf(e), j = i + d; if (j < 0 || j >= els.length) return; const want = [...els]; want.splice(i, 1); want.splice(j, 0, e); const all = cur.what === 'cards' ? inDom(cur.q.cards) : els, rest = all.filter((x) => !els.includes(x)); seatAll(all, [...want, ...rest]); mode = { what: cur.what, el: cur.el, block: cur.el.closest('[data-sb]').dataset.sb, list: want, L }; commit(); mode = null; draw(e, d); say.textContent = `${cut(cur.tell(e), 30)} صار رقم ${j + 1}`; };
  const draw = (focus, d) => { const els = cur.get(); list.replaceChildren(...els.map((e, i) => { const up = h('button', { type: 'button', 'aria-label': 'فوق', disabled: i === 0, onclick: () => go(e, -1) }, icon('up')), dn = h('button', { type: 'button', 'aria-label': 'تحت', disabled: i === els.length - 1, onclick: () => go(e, 1) }, icon('down')); const li = h('li', {}, h('span', { class: 'tx' }, h('b', { text: cut(cur.tell(e), 60) })), h('span', { class: 'st-arr' }, up, dn)); if (e === focus) setTimeout(() => (d < 0 && !up.disabled ? up : dn.disabled ? up : dn).focus(), 0); return li; }));
    const out = cur.q ? removed(L, cur.q) : []; off.hidden = !out.length; off.replaceChildren(h('small', { text: 'انشالت' }), h('ul', { class: 'st-list' }, out.map((x) => h('li', {}, h('span', { class: 'tx' }, h('b', { text: cut(x.name, 60) })), x.back ? h('small', { text: 'ترجع بعد النشر' }) : h('button', { type: 'button', class: 'st-chip', onclick: () => { bring(x.k, cur.q.block); draw(); say.textContent = 'رجعت.'; } }, h('span', { text: 'رجّعها' })))))); };
  draw(); sheet({ title: 'رتّب اللي داخلها', body: [sets.length > 1 ? sel : h('small', { text: cur.name }), list, off, say], actions: [{ label: 'تم', kind: 'main' }, { label: 'رتّبها بالسحب', run: () => { const e = cur.el, w = cur.what; setTimeout(() => { e.scrollIntoView({ block: 'center' }); enter(w, e); }, 50); } }] });
}

/** «شيل البطاقة» من غير شريط المكان (رد الـAI) */
export const dropCard1 = (el) => { const c = cardSpot(el)?.c; if (c) drop(c, listOf(c)); };
/** البطاقة اللي فيها el ومكانها بين أخواتها الظاهرة: { c, els, i } أو null. وshiftCard تنقلها (d: -1 فوق، 1 تحت) بنفس تعديل «رتّب» */
export function cardSpot(el) { const L = currentLayer(), c = el?.closest?.('#main [data-sl] > [data-sc]'), q = c && may() && base(L).lists.find((x) => x.cards.includes(c)); if (!q) return null; const els = inDom(q.cards).filter((x) => !x.hidden); return { c, q, els, i: els.indexOf(c) }; }
export function shiftCard(el, d) { const s = cardSpot(el), L = currentLayer(); if (!s || !s.els[s.i + d]) return; const want = [...s.els]; want.splice(s.i, 1); want.splice(s.i + d, 0, s.c); const all = inDom(s.q.cards); seatAll(all, [...want, ...all.filter((x) => !want.includes(x))]); mode = { what: 'cards', el: s.q.l, block: s.q.l.closest('[data-sb]').dataset.sb, list: want, L }; commit(); mode = null; }

// ---------- «+» بين الأقسام ----------
const KINDS = { faq: ['أسئلة وأجوبة', 'سؤال وجوابه'], photos: ['صور', 'معرض صغير'], stats: ['أرقام', 'رقم ووصفه'], text: ['كلام', 'عنوان وفقرة'], hold: ['أحجز المكان', 'يشوفه قسمك بس'] };
let pluses = [];
function plus() {
  pluses.forEach((p) => p.remove()); pluses = []; const L = currentLayer(); if (!L || !may()) return; const B = base(L), spots = new Set();
  for (const g of B.groups) { const up = g.els[0].parentElement.closest('[data-sb]'); if (up) continue; for (const e of inDom([...g.els, ...[...B.adds.values()].filter((a) => a.parentNode === g.els[0].parentNode)])) spots.add(e); }
  const head = sb(L, 'head'); let n = head?.nextElementSibling; while (n && (/^(SCRIPT|STYLE)$/.test(n.tagName) || n.dataset.sb === 'jump')) n = n.nextElementSibling; if (n?.dataset.sb) { spots.add(head); if (!B.groups.length) spots.add(n); }
  for (const e of spots) { const k = e.dataset.sb, o = overlay('', { kind: 'plus', label: '+', find: () => { if (!e.isConnected) return null; const nav = e.nextElementSibling, r = (nav?.dataset?.sb === 'jump' ? nav : e).getBoundingClientRect(); if (!r.height) return null; const t = e.nextElementSibling?.querySelector('h1,h2,h3')?.getBoundingClientRect(), y = t?.height && t.top - r.bottom < 30 ? Math.max(r.bottom - r.height / 2, t.top - 30) : r.bottom; return { getBoundingClientRect: () => new DOMRect(L.doc.documentElement.clientWidth / 2, y, 1, 1) }; }, run: () => { deselect(); openAdd(k); } }); o.el.setAttribute('aria-label', `زد شي بعد ${info(k)?.label ?? 'هذا القسم'}`); pluses.push(o); }
  place();
}
/** القوائم اللي ينزاد عليها عند هذا الـ«+»: القسم اللي فوقه واللي داخله، ثم اللي بعده */
export function near(after) {
  const L = currentLayer(), bs = blocksOf(), el = sb(L, after); let n = el?.nextElementSibling; while (n && (!n.dataset.sb || n.dataset.add || n.dataset.sb === 'jump')) n = n.nextElementSibling;
  return [bs.find((b) => b.k === after), ...bs.filter((b) => b.in === after), bs.find((b) => b.k === n?.dataset.sb)].filter(canAdd);
}
const field = (label, el, hint) => h('label', { class: 'st-f' }, label, el, hint ? h('small', { text: hint }) : '');
const t1 = (v = '', max = ADD.title, ph) => h('input', { class: 'st-in', value: v, maxlength: max, placeholder: ph }), t2 = (v = '', max = ADD.a, rows = 3) => { const t = h('textarea', { class: 'st-in', rows, maxlength: max }); t.value = v; return t; };
/** خانات القسم الجديد، أو تعديل واحد انضاف (d) */
function form(kind, after, d) {
  const key = d ? `add:${d.id}` : `add:${S.page}:${after}:${kind}`, page = S.page, now = kept(key) ?? d?.now ?? {}, title = t1(now.title ?? ''), rows = [], box = h('div', { class: 'st-list2', style: 'display:grid;gap:.75rem' }), val = (e) => e.value.trim();
  const row = { faq: (x = {}) => { const q = t1(x.q, ADD.q), a = t2(x.a); return { el: [field('السؤال', q), field('الجواب', a)], get: () => (val(q) || val(a) ? { q: val(q), a: val(a) } : null), ok: (v) => v.q && v.a }; }, stats: (x = {}) => { const n = t1(x.value, ADD.value, 'مثال: 12'), l = t1(x.label, ADD.label, 'مثال: لقاء هذا الترم'); return { el: [field('الرقم', n), field('وصفه', l)], get: () => (val(n) || val(l) ? { value: val(n), label: val(l) } : null), ok: (v) => v.value && v.label }; }, photos: (x) => { const i = h('img', { src: imgUrl(x), alt: '', style: 'width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:10px' }), a = t1(x.alt, ADD.title, 'يطلع تحت الصورة'); return { el: [i, field('وش في الصورة؟', a)], get: () => ({ img: x.img, alt: val(a) }), ok: () => true }; } }[kind];
  const more = (x) => { const r = row(x), el = h('div', { class: 'st-set' }, r.el, h('button', { type: 'button', class: 'st-chip', text: 'شيل هذا', onclick: () => { el.remove(); rows.splice(rows.indexOf(r), 1); s.note(); } })); rows.push(r); box.append(el); return el; };
  let body; if (kind === 'text') { const t = t2(now.body ?? '', ADD.body, 6); body = [field('العنوان', title), field('الكلام', t)]; body.get = () => ({ kind, title: val(title), body: val(t) }); body.ok = (v) => v.body; }
  else if (kind === 'hold') { const t = t2(now.body ?? '', ADD.a, 2); body = [field('وش بيجي هنا؟', title, 'مثال: صورة الورشة'), field('تفاصيل، لو تبي', t), h('small', { text: 'ما يشوفه إلا قسمك، وما ينزل للزوار.' })]; body.get = () => ({ kind, title: val(title), body: val(t) }); body.ok = (v) => v.title; }
  else { (now.items ?? (kind === 'photos' ? [] : [{}])).forEach((x) => more(x)); const add = h('button', { type: 'button', class: 'st-btn', text: { faq: 'زد سؤال', stats: 'زد رقم', photos: 'اختر صور' }[kind], onclick: () => { if (kind !== 'photos') return void more().querySelector('input').focus(); pickPhotos(([f]) => cropSheet(f, 4 / 3, '', (p) => { more(p); s.note(); })); } }); body = [field('العنوان', title), box, add]; const get = () => ({ kind, title: val(title), items: rows.map((r) => r.get()).filter(Boolean) }); body.get = get; body.ok = (v) => v.items.length && rows.every((r) => { const x = r.get(); return !x || r.ok(x); }); }
  const s = sheet({ title: d ? KINDS[kind][0] : kind === 'hold' ? KINDS.hold[0] : `قسم جديد: ${KINDS[kind][0]}`, body, key, snap: () => body.get(), actions: [{ label: d ? 'حفظ' : 'حطه', kind: 'main', run: () => {
    const v = body.get(); if (!body.ok(v)) { toast(kind === 'photos' && !v.items.length ? 'اختر صورة وحدة على الأقل.' : 'باقي خانة فاضية.'); return false; } const id = d ? null : newId();
    if (!d) draft({ id, aid: `b:${page}:${after}`, t: 'add', at: { after }, now: v, was: null, block: after, page }); else if (kind === 'hold') draft({ ...d, now: v, was: null }); else again(d, v);
    setTimeout(() => { const first = id ?? firstId(d), e = edits().find((x) => x.t === 'add' && firstId(x) === first), el = e && currentLayer()?.doc.querySelector(`[data-add="${first}"]`); if (el) reveal(el); }, 60); if (kind === 'hold') toast('انحجز المكان. يشوفه قسمك بس.'); } }, ...(d ? [{ label: 'شيله', kind: 'warn', run: () => { kind === 'hold' ? (undraft(d.id), toast('انشال.')) : dropNew(d); } }] : [])] });
}
const addOf = (r) => { const e = newOf(r.el); return e?.t === 'add' ? e : null; };
/** يحجز مكان بعد القسم اللي قدامه في الشاشة («المزيد») */
function holdHere() { const L = currentLayer(); if (!may()) return toast('هذا مو من صفحات قسمك.'); const H = L.win.innerHeight, g = base(L).groups[0]?.els ?? [], el = inDom(g).findLast((e) => e.getBoundingClientRect().top < H * 0.6) ?? sb(L, 'head') ?? g[0]; if (!el) return toast('ما فيه مكان ينحجز في هذي الصفحة.'); form('hold', el.dataset.sb); }
/** القائمة مرسومة في الصفحة؟ */
export const drawnIn = (k) => base(currentLayer()).lists.some((q) => q.block === k);

// ---------- بطاقة جديدة في قائمة: خبر، فعالية، صورة… ----------
export function canAdd(b) { if (!b?.add?.length) return false; const [f, p] = (b.src ?? '').split('?')[0].split('#'); return p ? canFile(S.dept, f, p) : canFile(S.dept, f + '/x.yaml', ''); }
const cardOf = (r) => (r.item ? r.el.closest('[data-item]') : r.t === 'block' ? null : r.el.closest('#main [data-sl] > [data-sc]')), listOf = (c) => c.closest('[data-sl]').closest('[data-sb]')?.dataset.sb;
export const addable = (r) => { const c = cardOf(r), b = info(c ? listOf(c) : r.t === 'block' ? r.block : null); return b && may() && canAdd(b) ? b : null; };
/** لوح «خبر جديد». d: بطاقة انزادت قبل (مسودة أو منشورة)، فينفتح بكلامها */
function item(b, d) {
  const n = noun(b.src), page = S.page, key = d ? `item:${d.id}` : `item:${page}:${b.k}`, old = kept(key) ?? d?.now?.add ?? {}, ins = b.add.map((f) => {
    const k = f.k || 'body', v = old[k] ?? old[f.k];
    if (f.type === 'image') {
      let pic = v ?? null; const el = h('div', { class: 'st-f' }), draw = () => el.replaceChildren(f.label, pic ? h('img', { src: imgUrl(pic), alt: pic.alt ?? '', class: 'st-pic' }) : '', h('div', { class: 'st-two-b' }, h('button', { type: 'button', class: 'st-btn', text: pic ? 'غيّر الصورة' : 'اختر صورة', onclick: () => pickPhotos(([file]) => cropSheet(file, 16 / 9, pic?.alt ?? '', (p) => { pic = p; draw(); s.note(); })) }), pic && !f.req ? h('button', { type: 'button', class: 'st-btn', text: 'شيل الصورة', onclick: () => { pic = null; draw(); s.note(); } }) : ''));
      draw(); return { k, f, el, get: () => pic };
    }
    const el = f.type === 'select' ? h('select', { class: 'st-in' }, f.req ? '' : h('option', { value: '', text: 'بدون' }), f.options.map(([x, l]) => h('option', { value: x, text: l }))) : f.type === 'bool' ? h('input', { type: 'checkbox', checked: !!v }) : f.type === 'long' ? t2(v, f.max ?? 2000) : h('input', { class: 'st-in', type: f.type === 'date' ? 'date' : f.type === 'number' ? 'number' : 'text', maxlength: f.max ?? 400, dir: f.type === 'url' ? 'ltr' : null }); if (v !== undefined && f.type !== 'bool') el.value = v;
    return { k, f, el: h('label', { class: 'st-f' + (f.type === 'bool' ? ' sw' : '') }, f.label, el), get: () => (f.type === 'bool' ? el.checked : el.value.trim()) };
  });
  const vals = () => Object.fromEntries(ins.map((x) => [x.k, x.get()]).filter(([, v]) => v !== '' && v !== null && v !== false));
  const s = sheet({ title: d ? `ال${n?.one ?? 'بطاقة'}` : n ? fresh(n) : `زد على «${b.label}»`, body: few(ins.map((x) => x.el)), key, snap: vals, actions: [{ label: d ? 'حفظ' : n && !n.f ? 'زده' : 'زدها', kind: 'main', run: () => {
    const miss = ins.find((x) => x.f.req && !x.get()); if (miss) { toast(`باقي: ${miss.f.label}`); return false; } const u = ins.find((x) => x.f.type === 'url' && x.get() && badLink(x.get())); if (u) { toast(badLink(u.get())); return false; }
    const add = vals(); if (!Object.keys(add).length) { toast('اكتب شي أول.'); return false; } const id = newId(); if (d) again(d, { add }); else draft({ id, aid: `b:${page}:${b.k}`, t: 'item', at: { cards: b.k }, now: { add }, was: null, block: b.k, page });
    setTimeout(() => { const first = d ? firstId(d) : id, e = edits().find((x) => x.t === 'item' && firstId(x) === first), el = e && currentLayer()?.doc.querySelector(`[data-item="${first}"]`); if (el) reveal(el); }, 60);
    const drawn = base(currentLayer()).lists.some((q) => q.block === b.k), soon = page === 'events' && add.date >= new Date().toISOString().slice(0, 10); toast(soon ? 'انحفظت. تاريخها جاي، فتنزل أول الصفحة بعد النشر.' : d ? 'انحفظ.' : drawn ? 'هذا شكلها في الصفحة. اضغطها لو تبي تعدّل.' : 'انحفظ. يبان في الصفحة بعد النشر.');
  } }, ...(d ? [{ label: n && !n.f ? 'شيله' : 'شيلها', kind: 'warn', run: () => dropNew(d) }] : [])] });
}
const of = (kind) => { for (const page of [S.page, ...allMine().filter((p) => p !== S.page)]) if (page && canPage(S.dept, page)) { const l = blocksOf(page).filter((b) => canAdd(b) && (kindOf(b.src) === kind || (kind === 'events' && kindOf(b.src) === 'meeting'))), b = l.find((x) => kindOf(x.src) === kind) ?? l[0]; if (b) return { page, b }; } return null; };
/** قسمه فيه هالنوع؟ news أو events أو photos… */
export const hasCards = (kind) => !!of(kind);
/** «كيف أضيف خبر؟»: يفتح صفحته ولوح «خبر جديد» */
/** كلام يلقاه في «+» أول ما تنفتح، بعد اللي كتبه فيها قبل */
export function putIn(page, k, text) { const key = `plus:${page}:${k}`, o = kept(key) ?? {}; if (text && !o.text?.includes(text)) kept(key, { ...o, text: [o.text, text].filter(Boolean).join('\n') }); }
export async function newCard(kind, text) { const x = of(kind); if (!x || !(await go(x.page))) return false; if (!may()) { toast('التعديل موقوف الحين قبل الإطلاق.'); return false; } putIn(x.page, 'c-' + x.b.k, text); openAdd(x.b.k, { b: x.b }); return true; }
/** «كيف أحذف خبر؟»: يوديه للبطاقات و«شيلها» على كل وحدة */
export async function dropCard(kind) { const x = of(kind); if (!x || !(await go(x.page))) return false; const q = base(currentLayer()).lists.find((y) => y.block === x.b.k); if (!q) return false; q.l.scrollIntoView({ block: 'start' }); currentLayer().win.scrollBy(0, -90); const n = noun(x.b.src); return enter('cards', q.l, `اضغط «شيلها» على ${n?.f ? 'اللي ما تبيها' : 'اللي ما تبيه'}.`); }

export function start() {
  addCss(); painter(veil); painter(paint); on('listen', wire); on('page', () => { leave(); plus(); }); on('leave', leave); let sig = ''; on('drafts', () => { const s = edits().filter((e) => e.t === 'add' || e.t === 'move').map((e) => e.id + JSON.stringify(e.now)).join(); if (s !== sig) { sig = s; if (!mode) plus(); } });
  on('edit', () => currentLayer()?.doc.documentElement.classList.add('st-quiet')); on('deselect', () => { if (!mode) currentLayer()?.doc.documentElement.classList.remove('st-quiet'); });
  on('ordering', (v) => { if (!v) plus(); });
  addButton('more', { id: 'hold', group: 'page', label: 'أحجز مكان', hint: 'لشي بيجي بعدين. يشوفه قسمك بس', order: 65, run: holdHere });
  addButton('bar', { id: 'add-edit', label: (r) => (addOf(r).now.kind === 'hold' ? 'عدّله' : 'كل خاناته'), order: 45, when: (r) => !!addOf(r), run: (r) => { const d = addOf(r); form(d.now.kind, d.at.after ?? d.block, d); } });
  addButton('bar', { id: 'drag', label: 'حرّكه', order: 14, when: (r) => may() && !!(r.t === 'block' ? groupOf(r.el) : addOf(r) && groupOf(r.el.closest('[data-add]'))), run: (r) => enter('blocks', r.el.closest('[data-sb]')) });
  addButton('bar', { id: 'all', label: 'كل خاناتها', order: 45, when: (r) => may() && newOf(r.el)?.t === 'item', run: (r) => { const d = newOf(r.el); deselect(); item(info(d.at?.cards ?? d.block), d); } });
  addButton('bar', { id: 'cut', label: 'شيله', order: 13, must: () => !listening(), when: (r) => may() && !!addOf(r), run: (r) => { const d = addOf(r); deselect(); d.now.kind === 'hold' ? (undraft(d.id), toast('انشال.')) : dropNew(d); } });
  addButton('bar', { id: 'item', label: (r) => (r.t === 'block' ? `زد ${noun(addable(r).src)?.one ?? 'بطاقة'}` : 'زد مثلها'), order: 14, must: (r) => !listening() && !canDrop(r), when: (r) => !!addable(r), run: (r) => { const b = addable(r); deselect(); openAdd(b.k, { b }); } });
  // على صورة داخل خبر: «شيل الخبر»، عشان ما يحسبها تشيل الصورة بس
  addButton('bar', { id: 'drop', label: (r) => { const n = noun(r.item ? info(listOf(cardOf(r)))?.src : cardOf(r).dataset.sc); return canDrop(r) ? `شيل ال${n?.one ?? 'بطاقة'} ${n && !n.f ? 'كله' : 'كلها'}` : r.t === 'image' && n && n.one !== 'صورة' ? `شيل ال${n.one}` : 'شيلها'; }, order: 13, must: (r) => !listening() && !canDrop(r), when: (r) => !!cardOf(r) && !!listOf(cardOf(r)) && may() && !r.locked, run: (r) => { const c = cardOf(r), b = listOf(c); deselect(); drop(c, b); } });
  ordBar().querySelector('button').onclick = leave; addEventListener('keydown', (e) => { if (e.key === 'Escape' && mode) leave(); });
}
