// «+»: خانة وحدة وزر صورة. يكتب أو يلصق أو يحط صورة، والصفحة تفهم وش هو (guess.js) وتورّيه كيف بيطلع. الناقص ينسأل عنه سؤال واحد كل مرة.
import { ADD } from '../../lib/studio-limits.js';
import { S, h, sheet, toast, draft, newId, kept, cut, reveal, currentLayer, edits, go, asDay, firstId, icon } from './core.js';
import { takePhoto, pickPhotos, okPhotos, badLink } from './edit.js';
import { noun, fresh, kindOf } from './names.js';
import { near, canAdd, drawnIn, imgUrl } from './order.js';
import { sectionsOf, cardsOf, fits, eventKind, isReply, isFaq } from './guess.js';

// صفحات بطاقات: اللي ينكتب فيها بطاقة جديدة، إلا لو قال لا
const CARDS = ['news', 'events', 'albums', 'experts', 'alumni', 'team'];
const now = () => new Date(Date.now() + 108e5).toISOString().slice(0, 10); // اليوم بتوقيت الرياض
const SAY = { faq: 'أسئلة وأجوبة', stats: 'أرقام', text: 'كلام', photos: 'صور', ai: 'قسم جديد' };
const Q = { title: 'وش العنوان؟', name: 'وش الاسم؟', date: 'متى؟', place: 'وين؟', role: 'وش دوره؟', body: 'وش الكلام اللي تحته؟', bio: 'وش نبذته؟', caption: 'وش في الصورة؟', image: 'وين الصورة؟' };
const REPLY = 'هذا رد الـAI على كلام في الصفحة. اضغط الكلام نفسه، ثم «للـAI»، والصقه هناك.';
const ask = (k, b) => (k === 'summary' ? (kindOf(b.src) === 'news' ? 'وش الخبر؟ سطر أو سطرين.' : 'عن وش؟ سطر أو سطرين.') : Q[k] ?? `وش ${b.add.find((f) => f.k === k)?.label ?? 'الباقي'}؟`);
/** سؤال واحد فوق اللوح: يرجّع جوابه، أو '' لو تخطاه، أو null لو قفله */
export function one(title, { type = 'text', value = '', skip, max = 2000, main = 'كمّل' } = {}) {
  return new Promise((ok) => {
    let end = null; const el = type === 'long' ? h('textarea', { class: 'st-in', rows: 3, maxlength: max }) : h('input', { class: 'st-in', type: type === 'date' ? 'date' : 'text', maxlength: type === 'date' ? null : max }); el.value = value; el.autofocus = true; el.setAttribute('autofocus', ''); el.setAttribute('aria-label', title);
    const run = () => { const v = el.value.trim(); if (!v) { el.focus(); toast(type === 'date' ? 'اختر اليوم.' : 'اكتبها هنا.'); return false; } end = v; };
    const s = sheet({ title, over: true, body: el, onclose: () => ok(end), actions: [{ label: main, kind: 'main', run }, skip && { label: skip, run: () => { end = ''; } }].filter(Boolean) });
    if (type !== 'long') el.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); if (run() !== false) s.close(); } });
  });
}

/** openAdd(after): «+» بعد قسم. only: قائمة معيّنة («زد مثلها») */
export function openAdd(after, { b: only } = {}) {
  const page = S.page, lists = only ? [only] : [...new Set([...near(after), ...(CARDS.includes(page) && page !== 'team' ? S.map.pages[page].blocks.filter(canAdd) : [])])], key = `plus:${page}:${only ? 'c-' + only.k : after}`, old = kept(key) ?? {}, n1 = only && noun(only.src); let pics = old.pics ?? [], want = old.want ?? null, where = old.where ?? null, busy = 0;
  const hint = only?.add[0].k === '' ? 'كل سطر ينزل لحاله.' : only?.add.some((f) => f.k === 'name') ? 'الاسم أول سطر، وتحته المنصب.' : 'أول سطر العنوان، وتحته الباقي.';
  const box = h('textarea', { class: 'st-in st-big', rows: 4, 'aria-label': 'اكتب اللي تبي تزيده، أو الصقه', placeholder: `اكتب اللي تبي تزيده، أو الصقه.\n${hint}`, oninput: () => draw() }); box.value = old.text ?? '';
  const thumbs = h('div', { class: 'st-th' }), note = h('p', { class: 'st-why', role: 'status' }), pv = h('section', { class: 'st-pv', 'aria-label': 'بيطلع كذا' }), add1 = h('button', { type: 'button', class: 'st-btn st-pic1', onclick: () => pickPhotos(files, true) });
  const modes = () => {
    const text = box.value, cards = []; if (isReply(text)) return []; for (const k of new Set(lists.map((b) => (kindOf(b.src) === 'meeting' ? 'events' : kindOf(b.src))))) {
      let bs = lists.filter((b) => (kindOf(b.src) === 'meeting' ? 'events' : kindOf(b.src)) === k && fits(b.add, text, pics)); if (!bs.length) continue;
      if (k === 'events' && bs.length > 1) { const e = eventKind(text), m = bs.filter((b) => (kindOf(b.src) === 'meeting') === (!e || e === 'meeting')); bs = m.length ? m.slice(0, 1) : bs.slice(0, 1); } // الورشة مع البرامج، واللقاء مع اللقاءات
      cards.push({ id: 'card-' + k, b: bs.find((b) => b.k === where) ?? bs[0], bs });
    }
    const secs = only ? [] : sectionsOf(text, pics, now()); return only || (!isFaq(text, pics) && (CARDS.includes(page) || (page.startsWith('events/') && pics.length))) ? [...cards, ...secs] : [...secs, ...cards]; // سؤال وجوابه قسم في كل مكان
  };
  const pick = () => { const l = modes(), i = Math.max(0, l.findIndex((m) => m.id === want)); return { l, m: l[i], next: l.length > 1 ? l[(i + 1) % l.length] : null }; };
  const read = (m) => cardsOf(m.b.add, box.value, pics, { today: now(), now: kindOf(m.b.src) === 'news', ask: ['events', 'meeting'].includes(kindOf(m.b.src)) ? ['place'] : [] });
  const swapSay = (m, next) => (next.b ? (kindOf(next.b.src) === 'photos' ? 'حطها مع صور الصفحة' : `خلها ${noun(next.b.src)?.one ?? 'بطاقة'}`) : m.b ? 'لا، قسم جديد' : next.id === 'text' ? 'خلها كلام عادي' : `خلها ${nameIt(next)}`);
  const nameIt = (m) => (m.adds.length === 1 && m.adds[0].kind === 'faq' && m.adds[0].items.length === 1 ? 'سؤال وجواب' : SAY[m.adds.length === 1 ? m.adds[0].kind : m.id]);
  const img = (p) => h('img', { src: p.url ?? imgUrl(p), alt: '' }), P = (c, t) => (t ? h('p', { class: c, text: t }) : '');
  function show(m) {
    if (!m) return []; if (m.b) { const { adds } = read(m), n = noun(m.b.src), L = (k) => m.b.add.find((f) => f.k === k)?.label;
      return [adds.length > 1 ? `${n?.all ?? 'بطاقات'}: ${adds.length} جديدة` : n ? fresh(n) : 'بطاقة جديدة', adds.slice(0, 4).map((a) => { const p = Object.values(a).find((v) => v?.img), head = a.title ?? a.name ?? a.caption ?? a.label; return h('div', { class: 'st-pv-c' }, p ? img(pics.find((x) => x.img === p.img) ?? p) : '', h('div', {}, P('d', a.date && [asDay(a.date), a.time, a.place].filter(Boolean).join('، ')), head ? h('b', { text: head }) : '', P('', a.role ?? a.value ?? a.summary ?? a.body ?? a.bio), a.speaker ? P('d', `${L('speaker')}: ${a.speaker}`) : '', a.registerUrl || a.link ? P('d', a.registrationOpen ? 'التسجيل مفتوح' : 'ومعه رابط') : '')); })]; }
    return [m.adds.length > 1 && m.id !== 'ai' ? `${SAY[m.adds[0].kind]} وصور` : nameIt(m), m.adds.map((a) => h('div', { class: 'st-pv-s' }, a.title ? h('b', { text: a.title }) : '', a.kind === 'text' ? P('', a.body) : '', a.kind === 'faq' ? a.items.map((x) => h('p', {}, h('b', { text: x.q }), h('br'), x.a || h('small', { text: 'نسألك عن جوابه' }))) : '', a.kind === 'stats' ? h('div', { class: 'n' }, a.items.map((x) => h('p', {}, h('b', { text: x.value }), h('small', { text: x.label })))) : '', a.kind === 'photos' ? h('div', { class: 'g' }, a.items.map((x) => img(pics.find((p) => p.img === x.img) ?? x))) : ''))];
  }
  function draw() {
    const { m, next } = pick(), [say, body] = show(m); add1.replaceChildren(icon('M4 7h3l2-2.5h6L17 7h3v12H4zM12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z'), pics.length ? 'حط صورة ثانية' : 'حط صورة');
    thumbs.replaceChildren(...pics.map((p) => h('figure', {}, img(p), h('button', { type: 'button', class: 'st-x', 'aria-label': 'شيل الصورة', onclick: () => { pics = pics.filter((x) => x !== p); draw(); s.note(); } }, icon('x')))), ...(busy ? [h('figure', { class: 'w', role: 'status' }, 'ترفع…')] : []));
    const bad = pics.find((p) => p.shaky) ?? pics.find((p) => p.small); note.textContent = isReply(box.value) ? REPLY : !bad ? '' : bad.shaky ? 'فيه صورة شكلها مهزوزة. عندك أوضح منها؟' : 'فيه صورة صغيرة، وممكن تطلع مو واضحة في اللابتوب.';
    pv.hidden = !m; if (m) pv.replaceChildren(h('header', {}, h('small', { text: 'بيطلع كذا' }), h('b', { text: say })), m.bs?.length > 1 ? h('select', { class: 'st-in', 'aria-label': 'وين ينزل؟', onchange: (e) => { where = e.target.value; draw(); s.note(); } }, m.bs.map((b) => h('option', { value: b.k, text: b.label, selected: b === m.b }))) : '', h('div', { class: 'st-pv-b' }, body), next ? h('button', { type: 'button', class: 'st-alt', text: swapSay(m, next), onclick: () => { want = next.id; draw(); s.note(); } }) : '');
  }
  async function files(list) { for (const f of list) { busy++; draw(); try { pics = [...pics, await takePhoto(f)]; } catch (e) { toast(e.say ?? 'ما انرفعت الصورة. جرّب مرة ثانية.'); } busy--; draw(); s.note(); } }
  box.addEventListener('paste', (e) => { const f = [...(e.clipboardData?.files ?? [])].filter((x) => x.type.startsWith('image/')); if (!f.length) return; e.preventDefault(); okPhotos(() => files(f)); });
  async function put() {
    if (busy) { toast('الصورة ترفع للحين، لحظة.'); return false; } const { m } = pick(); if (!m) { box.focus(); toast(isReply(box.value) ? REPLY : 'اكتب شي أو حط صورة.'); return false; } const ids = [];
    if (m.b) {
      const { adds, miss } = read(m), b = m.b, kind = kindOf(b.src); if (!adds.length) return false;
      for (const k of miss) { const f = b.add.find((x) => x.k === k), many = k === 'caption' && adds.length > 1, v = await one(many ? 'وش في الصور؟ سطر واحد يكفي.' : ask(k, b), { type: f.type, value: f.type === 'date' ? now() : '', max: f.max ?? undefined, ...(!f.req && { skip: 'ما تحدد للحين' }) }); if (v === null) return false; if (v) for (const a of adds) { a[k] = v; if (k === 'caption') for (const x of Object.values(a)) if (x?.img) x.alt = v; } }
      const u = b.add.find((f) => f.type === 'url' && adds[0][f.k] && badLink(adds[0][f.k])); if (u) { toast(badLink(adds[0][u.k])); return false; }
      for (const add of adds) { const id = newId(); ids.push(id); draft({ id, aid: `b:${page}:${b.k}`, t: 'item', at: { cards: b.k }, now: { add }, was: null, block: b.k, page }); }
      const soon = page === 'events' && adds[0].date >= now(); toast(soon ? 'انحط. تاريخه جاي، فينزل أول الصفحة بعد النشر.' : drawnIn(b.k) ? 'انحط. اضغط أي كلمة فيه لو تبي تغيّرها.' : 'انحفظ. يبان في الصفحة بعد النشر.'); if (kind) see(ids[0]); return;
    }
    const bare = m.adds.find((a) => a.kind === 'photos' && a.items.some((x) => !x.alt)); // اللي ما يقدر يشوف الصورة يحتاج سطر عنها
    if (bare) { const v = await one(bare.items.length > 1 ? 'وش في الصور؟ سطر واحد يكفي.' : 'وش في الصورة؟', { skip: 'بعدين', max: ADD.title }); if (v === null) return false; bare.items.forEach((x) => { x.alt ||= v; }); }
    for (const a of m.adds) if (a.kind === 'faq') for (const x of a.items) if (!x.a) { const v = await one(`وش جواب «${cut(x.q, 60)}»`, { type: 'long', max: ADD.a }); if (!v) return false; x.a = v; }
    for (const a of [...m.adds].reverse()) { const id = newId(); ids.unshift(id); draft({ id, aid: `b:${page}:${after}`, t: 'add', at: { after }, now: a, was: null, block: after, page }); } // كل واحد ينحط بعد القسم على طول، فالأول آخر واحد ينكتب
    toast('انحط. اضغط أي كلمة فيه لو تبي تغيّرها.'); see(ids[0]);
  }
  const see = (id) => setTimeout(() => { const e = edits().find((x) => firstId(x) === id), el = e && currentLayer()?.doc.querySelector(`[data-item="${id}"],[data-add="${id}"]`); if (el) reveal(el); }, 60);
  const s = sheet({ title: n1 ? fresh(n1) : 'وش تزيد هنا؟', cls: 'st-plus', key, snap: () => ({ text: box.value, pics: pics.map(({ url, ...p }) => p), want, where }), body: [box, thumbs, add1, note, pv], actions: [{ label: 'حطه', kind: 'main', run: put }] }); draw(); return s;
}
