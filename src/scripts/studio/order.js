// الترتيب «زي شاشة الجوال»: ضغط مطوّل، تهتز البطاقات أو الأقسام، يسحب ويكبّر ويشيل. و«رتّب» بالسهمين للي ما عرف الضغط المطوّل.
// و«+» بين الأقسام: أسئلة وأجوبة، صور، أرقام، كلام، أو مكان محجوز. ما ينلمس ترتيب الملفات: كله قوائم مفاتيح (data-sb وdata-sc).
import { S, h, icon, on, emit, sheet, toast, overlay, place, addStyle, addButton, draft, undraft, painter, frame, currentLayer, deselect, select, selected, ignoreNext, calm, newId, edits, canPage, why, closeSheet, cut } from './core.js';
import { pickPhotos, cropSheet, badLink } from './edit.js';

const blocksOf = (page = S.page) => S.map.pages[page]?.blocks ?? [], info = (k, page) => blocksOf(page).find((b) => b.k === k);
const sb = (L, k) => L.doc.querySelector(`#main [data-sb="${CSS.escape(k)}"]`), may = () => canPage(S.dept, S.page) && !(S.frozen && S.me.role !== 'owner');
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
  if (drag) return; const B = base(L), mine = es.filter((e) => ['move', 'size', 'add', 'item'].includes(e.t)), key = JSON.stringify(mine.map((e) => [e.id, e.now])); if (key === B.key) return; B.key = key;
  // المضاف
  const adds = mine.filter((e) => e.t === 'add' && e.now); for (const [id, el] of B.adds) { el.remove(); B.adds.delete(id); }
  for (const e of adds) { const after = sb(L, e.at?.after ?? e.aid.split(':').pop()); if (!after) continue; const el = drawAdd(L.doc, e, after); after.after(el); B.adds.set(e.id, el); }
  const blocks = mine.filter((e) => e.t === 'move' && e.at?.blocks).at(-1)?.now ?? [];
  for (const g of B.groups) { const els = [...g.els, ...[...B.adds.values()].filter((a) => a.parentNode === g.els[0].parentNode)], now = inDom(els), by = new Map(els.map((e) => [e.dataset.sb, e])), start = [...g.keys]; for (const a of B.adds.values()) if (els.includes(a)) start.splice(start.indexOf(a.dataset.after) + 1, 0, a.dataset.sb); seatAll(now, arrange(start, blocks).map((k) => by.get(k))); }
  // البطاقات
  for (const q of B.lists) {
    const of = (t) => mine.filter((e) => e.t === t && (e.at?.cards === q.block || e.aid === `b:${L.page}:${q.block}`)), want = of('move').at(-1)?.now ?? [], keys = q.cards.map((c) => c.dataset.sc), off = new Map(of('item').flatMap((e) => (e.now?.off ? [[e.now.off, true]] : e.now?.on ? [[e.now.on, false]] : []))), size = new Map(of('size').map((e) => [e.at?.key, e.now]));
    const fresh = want.length ? keys.filter((k) => !want.includes(k)) : [], order = want.length ? [...fresh.filter((k) => /^[a-z]+\/[^#]+$/.test(k)), ...want.filter((k) => keys.includes(k)), ...fresh.filter((k) => !/^[a-z]+\/[^#]+$/.test(k))] : keys;
    seatAll(inDom(q.cards), order.map((k) => q.cards[keys.indexOf(k)])); let n = 0;
    for (const k of order) { const c = q.cards[keys.indexOf(k)], gone = off.get(k) === true; c.hidden = gone; const i = gone ? q.cards.length - 1 : n++; c.classList.remove('c0', 'c1', 'c2', 'c3', 'big', 'solid'); c.classList.add(...q.slots[i]); if (size.get(k) === 2) c.dataset.sz = 2; else if (size.get(k) === 1) { delete c.dataset.sz; c.classList.remove('big'); } if (q.nums) { const [node] = q.nums[keys.indexOf(k)]; node.data = q.nums[i][1]; } if (q.i.every(Boolean)) c.style.setProperty('--i', i); }
    for (const x of q.extra ?? []) x.remove(); q.extra = of('item').filter((e) => e.now?.add).map((e) => { const c = drawItem(L.doc, q, e); q.l.append(c); return c; });
  }
}
const mk = (doc, tag, cls, text, ...kids) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; e.append(...kids); return e; };
const imgUrl = (i) => (i?.img ? '/api/studio/image/' + i.img : '/' + String(i ?? '').replace(/^\//, ''));
/** قسم مضاف بأصناف الموقع نفسها، مثل section() في studio-html.mjs */
function drawAdd(doc, e, near) {
  const a = e.now, cls = near.className ?? '', lx = /(^|\s)(lx-|sp |ldr)/.test(cls), tone = near.dataset.lxTone ?? (lx || /(^|\s)hm(\s|$)/.test(cls) ? 'dark' : null), M = (...x) => mk(doc, ...x), body = [];
  if (a.kind === 'hold') { body.push(M('p', 'todo', '', M('strong', '', `محجوز: ${a.title || 'مكان'}`), ...(a.body ? [doc.createElement('br'), a.body] : []))); }
  else if (a.kind === 'faq') {
    const cid = [...(doc.querySelector('.foot .fq')?.attributes ?? [])].map((x) => x.name).find((x) => x.startsWith('data-astro-cid')), t = (n) => { if (cid) n.setAttribute(cid, ''); return n; };
    const l = t(M('div', 'fq-l')); (a.items ?? []).forEach((x) => { const d = t(M('details', '', '', t(M('summary', '', x.q)), t(M('p', '', x.a)))); l.append(d); }); body.push(t(M('div', 'fq', '', t(M('div', 'fq-t', '', t(M('h2', '', a.title)))), l)));
  } else {
    if (a.title) body.push(lx ? M('h2', 'lx-kc', a.title) : M('h2', 'h2', '', M('span', '', a.title)));
    if (a.kind === 'stats') body.push(M('ul', 'stats', '', ...(a.items ?? []).map((x) => M('li', '', '', M('span', 'v', x.value), M('span', 'k', x.label)))));
    if (a.kind === 'text') body.push(...String(a.body ?? '').split(/\n+/).filter((x) => x.trim()).map((x) => M('p', 'prose', x.trim())));
    if (a.kind === 'photos') body.push(M('div', 'albs pk-albs', '', ...(a.items ?? []).map((x) => { const i = M('img'); i.src = imgUrl(x); i.alt = ''; return M('a', 'alb', '', i, M('span', 'tx', '', M('b', '', x.alt))); })));
  }
  const s = M('section', lx ? 'lx-sec' : tone ? 'sec hm' : 'band', '', M('div', lx ? 'lx-wrap' : 'wrap stack', '', ...body)); s.dataset.sb = `add-${e.id.slice(1, 9)}`; s.dataset.after = near.dataset.sb; s.dataset.add = e.id; if (tone) s.dataset.lxTone = tone; return s;
}
// بطاقة جديدة: نسخة من شكل جارتها بكلامها الجديد، لين تنبني صح بعد النشر
function drawItem(doc, q, e) {
  const c = q.cards.find((x) => !x.hidden)?.cloneNode(true) ?? mk(doc, 'li'), v = Object.values(e.now.add).filter((x) => typeof x === 'string' && x && !/^https?:/.test(x)); c.removeAttribute('id'); c.dataset.sc = 'new-' + e.id; c.dataset.item = e.id; c.classList.remove('big'); c.hidden = false; let i = 0;
  const pic = Object.values(e.now.add).find((x) => x?.img), im = c.querySelector('img'); if (im) { im.removeAttribute('srcset'); pic ? (im.src = imgUrl(pic)) : im.remove(); }
  const w = doc.createTreeWalker(c, 4), nodes = []; while (w.nextNode()) if (/[\p{L}\d]/u.test(w.currentNode.data) && !w.currentNode.parentElement.closest('svg,script,.vh')) nodes.push(w.currentNode); nodes.forEach((n) => { if (/^\s*\d{1,2}\s*$/.test(n.data)) n.data = String(q.cards.length + 1).padStart(2, '0'); else n.data = v[i++] ?? ''; }); return c;
}

// ---------- الاهتزاز والسحب ----------
function addCss() { addStyle(`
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
/** يدخل وضع الترتيب: بطاقات قائمة، أو أقسام */
function enter(what, el) {
  const L = currentLayer(); if (!may()) { toast('هذا مو من صفحات قسمك.'); return false; } leave(); deselect();
  const list = what === 'cards' ? [...el.children].filter((c) => c.dataset.sc && !c.hidden) : inDom([...groupOf(el).els, ...base(L).adds.values()].filter((x) => x.parentNode === groupOf(el).els[0].parentNode)); if (list.length < 2) return false;
  const block = what === 'cards' ? el.closest('[data-sb]').dataset.sb : null, top = what === 'blocks' ? el.getBoundingClientRect().top : 0; mode = { what, el, block, list, L };
  L.doc.documentElement.classList.add('st-jig', 'st-quiet'); document.querySelector('.st-app').classList.add('ordering'); list.forEach((c) => { c.classList.add('st-j'); if (what === 'blocks') c.classList.add('st-b'); });
  if (what === 'blocks') L.win.scrollBy(0, el.getBoundingClientRect().top - Math.min(Math.max(top, 90), L.win.innerHeight * 0.4)); // القسم يبقى تحت الإصبع بعد ما تنطوي الأقسام
  ordBar().querySelector('p').textContent = what === 'cards' ? 'اسحب البطاقة لمكانها.' : 'اسحب القسم لمكانه.'; draws(); try { navigator.vibrate?.(12); } catch {} emit('ordering', true); return true;
}
function draws() {
  controls.forEach((c) => c.remove()); controls = []; const b = mode.what === 'cards' ? info(mode.block) : null, edge = (c, s, dy = 0) => () => { const r = c.getBoundingClientRect(); return c.isConnected && !c.hidden ? { getBoundingClientRect: () => new DOMRect(s === 'end' ? r.left : r.right, r.top + dy, 1, 1) } : null; };
  for (const c of mode.list) {
    if (mode.what === 'blocks') { const k = c.dataset.sb; controls.push(overlay('', { kind: 'name', label: cut(info(k)?.label || c.querySelector('h1,h2,h3')?.textContent.trim() || 'قسم', 36), find: edge(c, 'start', 22) })); continue; }
    controls.push(overlay('', { kind: 'x', label: 'شيلها', find: edge(c, 'start', 12), run: () => drop(c) })); if (b?.sizes) { const two = c.dataset.sz === '2' || c.classList.contains('big'), o = overlay('', { kind: 'size', label: two ? 'صغّرها' : 'كبّرها', find: edge(c, 'end', 12), run: () => resize(c, two ? 1 : 2) }); o.el.style.transform = 'translate(0,-60%)'; controls.push(o); }
  }
}
export function leave() {
  if (!mode) return; const { L, list } = mode; controls.forEach((c) => c.remove()); controls = []; list.forEach((c) => c.classList.remove('st-j', 'st-b', 'st-drag')); L.doc.documentElement.classList.remove('st-jig', 'st-quiet'); document.querySelector('.st-app').classList.remove('ordering'); const last = mode.last; mode = null; emit('ordering', false); last?.isConnected && last.scrollIntoView({ block: 'center' }); place();
}
const keysNow = (list, a) => list.map((c) => c.dataset[a]);
function commit() {
  const L = mode.L, page = L.page;
  if (mode.what === 'cards') { const q = base(L).lists.find((x) => x.l === mode.el), all = inDom(q.cards).map((c) => c.dataset.sc); draft({ aid: `b:${page}:${mode.block}`, t: 'move', at: { cards: mode.block }, now: all, was: q.cards.map((c) => c.dataset.sc), block: mode.block, page }); }
  else { const now = ['head', ...[...L.doc.querySelectorAll('#main [data-sb]')].map((e) => e.dataset.sb).filter((k) => base(L).groups.some((g) => g.keys.includes(k)) || k.startsWith('add-'))]; draft({ aid: 'p:' + page, t: 'move', at: { blocks: true }, now: [...new Set(now)], was: ['head', ...base(L).groups.flatMap((g) => g.keys)], page }); }
}
function drop(c) {
  const k = c.dataset.sc, block = mode.block, page = S.page; if (c.dataset.item) { undraft(c.dataset.item); mode.list = mode.list.filter((x) => x !== c); return draws(); }
  const id = newId(); mode.list = mode.list.filter((x) => x !== c); draft({ id, aid: `b:${page}:${block}`, t: 'item', at: { cards: block, key: k }, now: { off: k }, was: { on: k }, block, page }); draws(); toast('انشالت من الصفحة.', { label: 'رجّعها', run: () => { undraft(id); if (mode) { mode.list = [...mode.el.children].filter((x) => x.dataset.sc && !x.hidden); mode.list.forEach((x) => x.classList.add('st-j')); draws(); } } });
}
function resize(c, n) { const was = c.dataset.sz === '2' || c.classList.contains('big') ? 2 : 1; draft({ aid: `b:${S.page}:${mode.block}`, t: 'size', at: { key: c.dataset.sc, cards: mode.block }, now: n, was, block: mode.block }); draws(); if (frame().win.innerWidth < 700) toast(n === 2 ? 'تبان أكبر في الآيباد واللابتوب.' : 'رجعت بمقاسها العادي.'); }

function startDrag(c, x, y) { const r = c.getBoundingClientRect(); drag = { c, x, y, ox: x - r.left, oy: y - r.top, raf: 0 }; c.classList.add('st-drag'); loop(); }
function moveTo() {
  const { c } = drag, prev = c.style.transform; c.style.transform = ''; const r = c.getBoundingClientRect(); c.style.transform = prev;
  const dx = mode.what === 'blocks' ? 0 : drag.x - drag.ox - r.left, dy = drag.y - drag.oy - r.top; c.style.transform = `translate(${dx}px,${dy}px) scale(1.03)`;
  const t = mode.list.find((o) => { if (o === c) return false; const b = o.getBoundingClientRect(); return mode.what === 'blocks' ? drag.y > b.top && drag.y < b.bottom : drag.x > b.left && drag.x < b.right && drag.y > b.top && drag.y < b.bottom; });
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
    if (L !== currentLayer() || e.button > 0 || e.target.closest?.('[contenteditable],.st-ov')) return; const el = e.target;
    if (mode) { const c = mode.list.find((x) => x.contains(el)); if (c) { e.preventDefault(); startDrag(c, e.clientX, e.clientY); } return; }
    at = { x: e.clientX, y: e.clientY }; clearTimeout(t);
    t = setTimeout(() => {
      const p = at; at = null; if (!p || document.querySelector('.st-sheet[open]')) return; const els = d.elementsFromPoint(p.x, p.y), card = els.map((x) => x.closest?.('[data-sl] > [data-sc]')).find((c) => c && c.closest('#main') && [...c.parentElement.children].filter((x) => x.dataset.sc && !x.hidden).length > 1), blk = els.map((x) => x.closest?.('[data-sb]')).find(Boolean); let b = blk; while (b && !groupOf(b)) b = b.parentElement?.closest('[data-sb]');
      if (!(card ? enter('cards', card.parentElement) : b && enter('blocks', b))) return; ignoreNext(); const c = mode.list.find((x) => x.contains(card ?? b)); if (c) startDrag(c, p.x, p.y);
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
// للقسم عنوان غير عناوين بطاقاته؟
const own = (q) => !!info(q.block)?.label && [...sb(currentLayer(), q.block).querySelectorAll('h1,h2,h3')].some((e) => !e.closest('[data-sc]'));
function arrows() {
  const L = currentLayer(), B = base(L), sets = []; if (!may()) return toast('هذا مو من صفحات قسمك.');
  B.groups.forEach((g, i) => sets.push({ name: B.groups.length > 1 && i ? `أقسام داخل «${info(g.els[0].parentElement.closest('[data-sb]')?.dataset.sb)?.label ?? 'القسم'}»` : 'أقسام الصفحة', what: 'blocks', el: g.els[0], get: () => inDom([...g.els, ...[...B.adds.values()].filter((a) => a.parentNode === g.els[0].parentNode)]), tell: (e) => info(e.dataset.sb)?.label || e.querySelector('h1,h2,h3')?.textContent || 'قسم' }));
  B.lists.filter((q) => q.cards.length > 1).forEach((q) => sets.push({ name: own(q) ? `بطاقات «${cut(info(q.block).label, 30)}»` : 'بطاقات الصفحة', what: 'cards', el: q.l, get: () => inDom(q.cards).filter((c) => !c.hidden), tell: (c) => (['h2', 'h3', 'h4', 'b', 'figcaption', 'p'].map((t) => c.querySelector(t)?.textContent.trim()).find(Boolean) || c.textContent.trim()).replace(/\u0640/g, '') }));
  if (!sets.length) return toast('ما فيه شي يترتب في هذي الصفحة.'); let cur = sets[0]; const list = h('ol', { class: 'st-list' }), say = h('p', { class: 'vh', role: 'status' });
  const sel = h('select', { class: 'st-in', 'aria-label': 'وش ترتّب؟', onchange: () => { cur = sets[sel.value]; draw(); } }, sets.map((s, i) => h('option', { value: String(i), text: s.name })));
  const go = (e, d) => { const els = cur.get(), i = els.indexOf(e), j = i + d; if (j < 0 || j >= els.length) return; const want = [...els]; want.splice(i, 1); want.splice(j, 0, e); const all = cur.what === 'cards' ? inDom(B.lists.find((q) => q.l === cur.el).cards) : els, rest = all.filter((x) => !els.includes(x)); seatAll(all, [...want, ...rest]); mode = { what: cur.what, el: cur.el, block: cur.el.closest('[data-sb]').dataset.sb, list: want, L }; commit(); mode = null; draw(e, d); say.textContent = `${cut(cur.tell(e), 30)} صار رقم ${j + 1}`; };
  const draw = (focus, d) => { const els = cur.get(); list.replaceChildren(...els.map((e, i) => { const up = h('button', { type: 'button', 'aria-label': 'فوق', disabled: i === 0, onclick: () => go(e, -1) }, icon('up')), dn = h('button', { type: 'button', 'aria-label': 'تحت', disabled: i === els.length - 1, onclick: () => go(e, 1) }, icon('down')); const li = h('li', {}, h('span', { class: 'tx' }, h('b', { text: cut(cur.tell(e), 60) })), h('span', { class: 'st-arr' }, up, dn)); if (e === focus) setTimeout(() => (d < 0 && !up.disabled ? up : dn.disabled ? up : dn).focus(), 0); return li; })); };
  draw(); sheet({ title: 'رتّب', body: [sets.length > 1 ? sel : h('small', { text: cur.name }), list, say], actions: [{ label: 'خلصت', kind: 'main' }, { label: 'رتّبها بالسحب', run: () => { const e = cur.el, w = cur.what; setTimeout(() => { (w === 'cards' ? e : e).scrollIntoView({ block: 'center' }); enter(w, e); }, 50); } }] });
}

// ---------- «+» بين الأقسام ----------
const KINDS = { faq: ['أسئلة وأجوبة', 'سؤال وجوابه'], photos: ['صور', 'معرض صغير'], stats: ['أرقام', 'رقم ووصفه'], text: ['كلام', 'عنوان وفقرة'], hold: ['أحجز المكان', 'يشوفه قسمك بس'] };
let pluses = [];
function plus() {
  pluses.forEach((p) => p.remove()); pluses = []; const L = currentLayer(); if (!L || !may()) return; const B = base(L), spots = new Set();
  for (const g of B.groups) { const up = g.els[0].parentElement.closest('[data-sb]'); if (up) continue; for (const e of inDom([...g.els, ...[...B.adds.values()].filter((a) => a.parentNode === g.els[0].parentNode)])) spots.add(e); }
  const head = sb(L, 'head'); let n = head?.nextElementSibling; while (n && (/^(SCRIPT|STYLE)$/.test(n.tagName) || n.dataset.sb === 'jump')) n = n.nextElementSibling; if (n?.dataset.sb) { spots.add(head); if (!B.groups.length) spots.add(n); }
  for (const e of spots) { const k = e.dataset.sb, o = overlay('', { kind: 'plus', label: '+', find: () => { if (!e.isConnected) return null; const r = e.getBoundingClientRect(); return r.height ? { getBoundingClientRect: () => new DOMRect(L.doc.documentElement.clientWidth / 2, r.bottom, 1, 1) } : null; }, run: () => choose(k) }); o.el.setAttribute('aria-label', `زد قسم بعد ${info(k)?.label ?? 'هذا القسم'}`); pluses.push(o); }
  place();
}
function choose(after) { deselect(); const s = sheet({ title: 'وش تزيد هنا؟', body: h('div', { class: 'st-grid' }, Object.entries(KINDS).map(([k, [n, d]]) => h('button', { type: 'button', class: 'st-btn', onclick: () => { s.close(); form(k, after); } }, n, h('small', { text: d })))) }); }
const field = (label, el, hint) => h('label', { class: 'st-f' }, label, el, hint ? h('small', { text: hint }) : '');
const t1 = (v = '', max = 120, ph) => h('input', { class: 'st-in', value: v, maxlength: max, placeholder: ph }), t2 = (v = '', max = 1500, rows = 3) => { const t = h('textarea', { class: 'st-in', rows, maxlength: max }); t.value = v; return t; };
/** خانات القسم الجديد، أو تعديل واحد ما انتشر (d) */
function form(kind, after, d) {
  const now = d?.now ?? {}, title = t1(now.title ?? '', 120), rows = [], box = h('div', { class: 'st-list2', style: 'display:grid;gap:.75rem' }), val = (e) => e.value.trim();
  const row = { faq: (x = {}) => { const q = t1(x.q, 200), a = t2(x.a); return { el: [field('السؤال', q), field('الجواب', a)], get: () => (val(q) || val(a) ? { q: val(q), a: val(a) } : null), ok: (v) => v.q && v.a }; }, stats: (x = {}) => { const n = t1(x.value, 20, 'مثال: 12'), l = t1(x.label, 80, 'مثال: لقاء هذا الترم'); return { el: [field('الرقم', n), field('وصفه', l)], get: () => (val(n) || val(l) ? { value: val(n), label: val(l) } : null), ok: (v) => v.value && v.label }; }, photos: (x) => { const i = h('img', { src: imgUrl(x), alt: '', style: 'width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:10px' }), a = t1(x.alt, 160, 'يطلع تحت الصورة'); return { el: [i, field('وش في الصورة؟', a)], get: () => ({ img: x.img, alt: val(a) }), ok: (v) => v.alt }; } }[kind];
  const more = (x) => { const r = row(x), el = h('div', { class: 'st-set' }, r.el, h('button', { type: 'button', class: 'st-chip', text: 'شيل هذا', onclick: () => { el.remove(); rows.splice(rows.indexOf(r), 1); } })); rows.push(r); box.append(el); return el; };
  let body; if (kind === 'text') { const t = t2(now.body ?? '', 4000, 6); body = [field('العنوان', title), field('الكلام', t)]; body.get = () => ({ kind, title: val(title), body: val(t) }); body.ok = (v) => v.title && v.body; }
  else if (kind === 'hold') { const t = t2(now.body ?? '', 500, 2); body = [field('وش بيجي هنا؟', title, 'مثال: صورة الورشة'), field('تفاصيل، لو تبي', t), h('small', { text: 'ما يشوفه إلا قسمك، وما ينزل للزوار.' })]; body.get = () => ({ kind, title: val(title), body: val(t) }); body.ok = (v) => v.title; }
  else { (now.items ?? (kind === 'photos' ? [] : [{}])).forEach((x) => more(x)); const add = h('button', { type: 'button', class: 'st-btn', text: { faq: 'زد سؤال', stats: 'زد رقم', photos: 'اختر صور' }[kind], onclick: () => { if (kind !== 'photos') return void more().querySelector('input').focus(); const back = { ...get(), items: rows.map((r) => r.get()) }; pickPhotos(async ([f]) => cropSheet(f, 4 / 3, '', (p) => setTimeout(() => form('photos', after, { ...d, now: { ...back, items: [...back.items, p] } }), 0))); } }); body = [field('العنوان', title), box, add]; const get = () => ({ kind, title: val(title), items: rows.map((r) => r.get()).filter(Boolean) }); body.get = get; body.ok = (v) => v.title && v.items.length && rows.every((r) => { const x = r.get(); return !x || r.ok(x); }); }
  sheet({ title: d?.id ? KINDS[kind][0] : kind === 'hold' ? KINDS.hold[0] : `قسم جديد: ${KINDS[kind][0]}`, body, actions: [{ label: d?.id ? 'حفظ' : 'حطه', kind: 'main', run: async () => {
    const v = body.get(); if (!body.ok(v)) { toast(kind === 'photos' && !v.items.length ? 'اختر صورة وحدة على الأقل.' : 'باقي خانة فاضية.'); return false; } const id = d?.id ?? newId(); if (d?.id) await undraftQuiet(d); draft({ id, aid: `b:${S.page}:${after}`, t: 'add', at: { after }, now: v, was: null, block: after }); setTimeout(() => { currentLayer().doc.querySelector(`[data-add="${id}"]`)?.scrollIntoView({ block: 'center' }); }, 60); if (kind === 'hold') toast('انحجز المكان. يشوفه قسمك بس.'); } }, ...(d?.id ? [{ label: 'شيله', kind: 'warn', run: () => { undraft(d.id); toast('انشال.'); } }] : [])] });
}
const undraftQuiet = async (d) => { S.drafts = S.drafts.filter((x) => x.id !== d.id); S.holds = S.holds.filter((x) => x.id !== d.id); };
const addOf = (r) => { const id = r.el.closest('[data-add]')?.dataset.add; return id && edits().find((e) => e.id === id && e.t === 'add'); };

// ---------- بند جديد في قائمة ----------
const addable = (r) => { const k = r.list !== undefined && r.list !== null ? r.block : r.t === 'block' ? r.block : null, b = k && info(k); return b?.add?.length && may() ? b : null; };
function item(r) {
  const b = addable(r), ins = b.add.map((f) => { const key = f.k || 'body'; let el, get, pic = null;
    if (f.type === 'image') { const note = h('small', {}), btn = h('button', { type: 'button', class: 'st-btn', text: 'اختر صورة', onclick: () => { const keepV = Object.fromEntries(ins.map((x) => [x.key, x.raw()])); pickPhotos(([file]) => cropSheet(file, 16 / 9, '', (p) => setTimeout(() => { keepV[key] = p; item(Object.assign(r, { keepV })); }, 0))); } }); pic = r.keepV?.[key] ?? null; el = h('div', { class: 'st-f' }, f.label, pic ? h('img', { src: imgUrl(pic), alt: '', style: 'width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:10px' }) : '', btn, note); return { key, f, el, raw: () => pic, get: () => pic }; }
    const v = r.keepV?.[key]; el = f.type === 'select' ? h('select', { class: 'st-in' }, f.req ? '' : h('option', { value: '', text: 'بدون' }), f.options.map(([x, l]) => h('option', { value: x, text: l }))) : f.type === 'bool' ? h('input', { type: 'checkbox', checked: !!v }) : f.type === 'long' ? t2(v, f.max ?? 2000) : h('input', { class: 'st-in', type: f.type === 'date' ? 'date' : f.type === 'number' ? 'number' : 'text', maxlength: f.max ?? 400, dir: f.type === 'url' ? 'ltr' : null }); if (v !== undefined && f.type !== 'bool') el.value = v; get = () => (f.type === 'bool' ? el.checked : el.value.trim()); return { key, f, el: h('label', { class: 'st-f' + (f.type === 'bool' ? ' sw' : '') }, f.label, el), raw: get, get }; });
  sheet({ title: `زد على «${b.label}»`, body: ins.map((x) => x.el), actions: [{ label: 'زدها', kind: 'main', run: () => { const miss = ins.find((x) => x.f.req && !x.get()); if (miss) { toast(`باقي: ${miss.f.label}`); return false; } const u = ins.find((x) => x.f.type === 'url' && x.get() && badLink(x.get())); if (u) { toast(badLink(u.get())); return false; } const add = Object.fromEntries(ins.map((x) => [x.key, x.get()]).filter(([, v]) => v !== '' && v !== null && v !== false)); if (!Object.keys(add).length) { toast('اكتب شي أول.'); return false; } draft({ aid: `b:${S.page}:${b.k}`, t: 'item', at: { cards: b.k }, now: { add: { ...(b.preset ?? {}), ...add } }, was: null, block: b.k }); toast('انزادت. شكلها يكمل بعد النشر.'); } }] }); delete r.keepV;
}

export function start() {
  addCss(); painter(paint); on('listen', wire); on('page', () => { leave(); plus(); }); on('leave', leave); let sig = ''; on('drafts', () => { const s = edits().filter((e) => e.t === 'add' || e.t === 'move').map((e) => e.id + JSON.stringify(e.now)).join(); if (s !== sig) { sig = s; if (!mode) plus(); } });
  on('edit', () => currentLayer()?.doc.documentElement.classList.add('st-quiet')); on('deselect', () => { if (!mode) currentLayer()?.doc.documentElement.classList.remove('st-quiet'); });
  on('ordering', (v) => { if (!v) plus(); });
  addButton('more', { id: 'order', group: 'page', label: 'رتّب', hint: 'الأقسام والبطاقات، بالسهمين أو بالسحب', order: 30, run: arrows });
  addButton('bar', { id: 'add-edit', label: 'عدّله', order: 12, when: (r) => !!addOf(r), run: (r) => { const d = addOf(r); form(d.now.kind, d.at.after ?? d.block, d); } });
  addButton('bar', { id: 'drag', label: 'حرّكه', order: 14, when: (r) => r.t === 'block' && may() && !!groupOf(r.el), run: (r) => enter('blocks', r.el) });
  addButton('bar', { id: 'item', label: 'زد مثلها', order: 62, when: (r) => !!addable(r), run: item });
  ordBar().querySelector('button').onclick = leave; addEventListener('keydown', (e) => { if (e.key === 'Escape' && mode) leave(); });
}
