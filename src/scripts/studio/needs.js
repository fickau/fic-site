// «المطلوب منكم»: أول شي يبان فوق الصفحة، من سطر إلى خمسة، والصح للقسم كله. يلصقها المالك (owner.js)، وما تدخل ملفات الموقع.
// البطاقة تنزّل الصفحة تحتها وما تغطيها، وأول ما يبدأ يشتغل تصير شريحة صغيرة. ومعها «المعايير»: خمسة أسئلة، واللي لقاه الموقع يجي مكتوب.
import { S, api, on, emit, h, go, show, select, sheet, toast, why, addButton, redraw, refresh, currentLayer, nameOf, icon, quick, few, cut, keep, reveal } from './core.js';
import { hash, norm } from '../../lib/studio-aid.js';
import { open as devices } from './devices.js';
import { btn, kids, count, who, ago, marks, openMarks, lookAgain, unitsIn, pageOf } from './marks.js';

const DUE = '10\u00a0يناير', UP = 'M6 15l6-6 6 6';
/** نفس كلام مقطع الشرح حرفيًا. الثاني: اللي يلقاه الموقع لحاله من هالنوع (أسماء الفحوص في marks.js) */
const CRITERIA = [
  ['الزائر يعرف من أول شاشة وش يلقى هنا؟', []],
  ['المعلومات كاملة وجديدة، وكل رقم له مصدر؟', ['empty', 'sample', 'past', 'name', 'asked']],
  ['الكلام قصير، والصور واضحة، واللي فيها موافقين؟', ['image']],
  ['كل زر يودّيكم للمكان اللي مكتوب عليه؟', ['link']],
  ['شفتوها على الجوال واللابتوب، وبالإنجليزي؟', ['wide', 'mode', 'english']],
];
const app = () => document.querySelector('.st-app'), list = (p = S.page) => S.needs?.[p] ?? [], left = (p) => list(p).filter((x) => !x.v);
/** «3 من 5» لصفحة، أو لعدة صفحات. فاضي لو ما عليها مطلوب */
export const tally = (...pages) => { const all = pages.flatMap(list); return all.length ? `${all.filter((x) => x.v).length} من ${all.length}` : ''; };
export const needPages = () => Object.keys(S.needs ?? {}).filter((p) => list(p).length && S.map.pages[p]);

// ---------- البطاقة ----------
let box = null, sig = '', asked = true; const shut1 = new Map(); // انطوت لأنه بدأ يشتغل: ترجع مفتوحة المرة الجاية. طواها بيده: تبقى مطوية على جهازه لين يتغيّر المطلوب
const key = (p = S.page) => hash(list(p).map((x) => x.t).join('|')), held = () => keep.get('need-shut')?.[S.page] === key(), hold = (on1) => { const { [S.page]: _, ...o } = keep.get('need-shut') ?? {}; keep.set('need-shut', on1 ? { ...o, [S.page]: key() } : o); };
const isOpen = () => !!S.page && asked && list().length > 0 && !(shut1.get(S.page) ?? (held() || !left().length));
export function fold(on1 = false, hand = false) { if (on1) asked = true; const was = isOpen(); if (!list().length) return; if (on1 || hand) hold(!on1); if (was === on1 && isOpen() === on1) return; shut1.set(S.page, !on1); draw(); redraw(); emit(on1 ? 'needs:open' : 'needs:shut'); if (on1) box.querySelector('.st-need-h').focus({ preventScroll: true }); }
async function tick(x, v) {
  const page = S.page, old = { ...x }; Object.assign(x, { v, by: v ? S.me.id : null, at: v ? new Date().toISOString() : null }); draw();
  try { await api('need', { page, t: x.t, v }); } catch (e) { Object.assign(x, old); draw(); if (e.status === 404) { toast('المطلوب تغيّر. هذا الجديد.'); refresh().catch(() => {}); } else toast(why(e)); }
}
/** مكان السطر: كلام بين قوسين موجود في الصفحة. وإلا لو هو عن صورة، أول قائمة فيها صور */
function placeOf(t) {
  // شريط الأقسام والنوافذ المقفولة ما هي مكان شغل. ونفس الكلام أو الصورة ممكن يتكرر في الصفحة، فنمر على كل مكان
  const L = currentLayer(), main = L?.doc.querySelector('main'); if (!main) return null; const said1 = new Map(unitsIn(main, L).map((x) => [x.aid, x.text])), units = L.idx.units.filter((x) => main.contains(x.el) && !x.el.closest('nav,dialog:not([open])')).map((x) => ({ aid: x.aid, el: x.el, kind: x.kind, text: said1.get(x.aid) ?? '' })), texts = units.filter((x) => x.kind === 'text'), flat = (s) => norm(s).replace(/[أإآ]/g, 'ا'), at = (q) => texts.find((x) => flat(x.text) === q) ?? texts.find((x) => flat(x.text).includes(q));
  const said = [...t.matchAll(/«([^«»]{3,})»|(\[[^\]]{3,}\])/g)].map(([, a, b]) => flat(a ?? b));
  if (/صور|لقطات|ألبوم/.test(t)) { // «بدّلوا صورة مكسب»: الصورة نفسها، أقرب وحدة لاسم القسم أو البطاقة
    const heads = texts.filter((x) => x.el.closest('h1,h2,h3,h4') && flat(x.text).length > 2 && flat(t).includes(flat(x.text))).sort((x, y) => y.text.length - x.text.length), near = (u) => { for (let e = u?.el; e && e.id !== 'main'; e = e.parentElement) { const i = units.find((x) => x.kind === 'image' && e.contains(x.el) && x.el.getClientRects().length); if (i) return i; } return null; };
    const i = [...said.map(at), ...heads].map(near).find(Boolean); if (i) return { pic: i.el, say: 'هذي الصورة. اضغط «بدّلها».' };
  }
  for (const q of said) { const u = at(q); if (u) return { aid: u.aid, say: 'هذا مكانه. اضغطه وعدّله.' }; }
  if (/صور|لقطات|ألبوم/.test(t)) { const b = S.map.pages[S.page]?.blocks?.find((x) => x.add?.some((f) => f.type === 'image')); if (b) return { aid: `b:${S.page}:${b.k}`, say: 'اضغط الصورة وبدّلها، أو حط صورة جديدة من «+».' }; }
  return null;
}
function visit(x) {
  const p = placeOf(x.t); fold(false); if (p?.pic) { reveal(p.pic); select(p.pic); return toast(p.say, { ms: 6000 }); } if (p && show(p.aid)) return toast(p.say, { ms: 6000 });
  const first = S.map.pages[S.page]?.blocks?.map((b) => `b:${S.page}:${b.k}`).find((a) => { const el = currentLayer()?.doc.querySelector(`[data-sb="${CSS.escape(a.split(':').at(-1))}"]`); return el && unitsIn(el).some((u) => u.kind === 'text' && !u.auto); }), r = first && select(first);
  if (!r) return; setTimeout(() => { const f = document.querySelector('.st-ask:not([hidden]) textarea'); if (f && !f.disabled) { f.value = x.t; f.dispatchEvent(new Event('input')); f.focus({ preventScroll: true }); } else emit('ai:want', { r, want: x.t }); }, 60); // خانة الـAI داخل الصفحة، وإلا «للـAI»
}
function draw() {
  const l = list(), open = isOpen(), el = app(); if (!el) return; el.classList.toggle('needs', open); const row = el.querySelector('.st-row'); if (row) row.inert = open; if (!box) { box = h('section', { class: 'st-need', 'aria-label': 'المطلوب منكم' }); el.querySelector('.st-row').after(box); new ResizeObserver(size).observe(box); }
  box.inert = !open; const others = needPages().filter((p) => p !== S.page && left(p).length), now = JSON.stringify([S.page, l, others.length, S.members?.length]); if (now === sig) return size(); sig = now; const at = box.contains(document.activeElement) ? document.activeElement.dataset.k : null, rest = left().length;
  const line = (x, i) => h('li', { class: x.v ? 'on' : null }, h('label', { class: 'st-need-c' }, h('input', { type: 'checkbox', checked: x.v, 'data-k': 'c' + i, 'aria-label': `خلصنا: ${x.t}`, onchange: (e) => tick(x, e.target.checked) }), h('i', { 'aria-hidden': 'true' })), h('button', { type: 'button', 'data-k': 't' + i, onclick: () => visit(x) }, h('span', { text: x.t }), x.v && x.by ? h('small', { text: `${x.by === S.me.id ? 'علّمتها أنت' : `الصح من ${who(x.by)}`} · ${ago(x.at)}` }) : ''));
  box.replaceChildren(h('div', { class: 'st-need-in' }, kids(
    h('h2', {}, h('button', { type: 'button', class: 'st-need-h', 'aria-expanded': 'true', 'data-k': 'h', onclick: () => fold(false, true) }, h('b', { text: `المطلوب منكم، آخر موعد ${DUE}` }), h('span', { class: 'n', text: tally(S.page) }), icon(UP))),
    h('p', { text: rest ? 'اضغط السطر يوديك لمكانه. ولما تخلصه، علّم عليه.' : 'كلها عليها صح. مرّ على المعايير قبل ما ترسلها.' }), h('ul', {}, l.map(line)),
    h('div', { class: 'st-need-f' }, kids(h('button', { type: 'button', class: 'st-chip', 'data-k': 's', onclick: standards }, 'المعايير'), !!others.length && h('button', { type: 'button', class: 'st-chip', 'data-k': 'o', onclick: () => elsewhere(others) }, `باقي صفحاتك (${others.length})`))))));
  if (at) box.querySelector(`[data-k="${at}"]`)?.focus({ preventScroll: true }); size();
}
/** كم تنزل الصفحة تحت البطاقة. الإطار نفسه ما يتغير طوله، فما تقفز الصفحة */
function size() { const el = app(); el.style.setProperty('--nd', (isOpen() ? Math.max(0, box.offsetHeight - el.querySelector('.st-row').offsetHeight) : 0) + 'px'); }
function elsewhere(pages) { const s = sheet({ title: 'باقي صفحاتك', body: h('div', { class: 'st-more' }, few(pages.map((p) => h('button', { type: 'button', class: 'st-more-i', onclick: () => { s.close(); go(p); } }, h('span', { text: nameOf(p) }), h('small', { text: tally(p) }))), [], 'والباقي')) }); }

// ---------- المعايير ----------
const kindOf = (m) => m.check ?? (m.site && !m.id.startsWith('auto:') ? 'asked' : ''), idOf = (i, p) => `auto:std-${i + 1}:p:${p}`;
/** كل سؤال: { q, found: اللي لقاه الموقع, v: نعم/لا, by }. جوابه يبقى لين يلقى الموقع شي جديد */
const standing = (p = S.page) => CRITERIA.map(([q, kinds], i) => { const found = marks().filter((m) => m.site && pageOf(m.aid) === p && kinds.includes(kindOf(m))), hh = hash(found.map((m) => m.id).sort().join()), x = S.asks?.[idOf(i, p)], own = x && x.h === hh; return { q, found, hh, v: own ? x.v : found.length ? 'no' : '', by: own ? x.by : null }; });
function standards() {
  const page = S.page, body = h('div', { class: 'st-std' }), s = sheet({ title: 'المعايير', body, onclose: () => off() }); let off = () => {};
  const say = async (i, c, v) => { const id = idOf(i, page), old = S.asks?.[id], next = c.v === v && c.by ? '' : v; (S.asks ??= {})[id] = next ? { v: next, h: c.hh, by: S.me.id, at: Date.now() } : undefined; paint1(); try { await api('ask', { id, page, v: next, h: c.hh }); } catch (e) { S.asks[id] = old; paint1(); toast(why(e)); } };
  function paint1() {
    const all = standing(page), at = body.contains(document.activeElement) ? document.activeElement.dataset.k : null;
    body.replaceChildren(h('p', { class: 'st-why' }, 'خمسة أسئلة عن الصفحة. لو جوابها كلها «نعم»، ' + (S.me.role === 'member' && S.rule === 'lead' ? 'أرسلها لقائدك.' : 'انشرها.')), h('ol', {}, all.map((c, i) => h('li', {}, h('p', { id: `st-std-${i}`, text: c.q }), h('div', { class: 'st-std-a', role: 'group', 'aria-labelledby': `st-std-${i}` }, [['yes', 'نعم'], ['no', 'لا']].map(([v, t]) => h('button', { type: 'button', class: 'st-chip', 'data-k': v + i, 'aria-pressed': String(c.v === v), onclick: () => say(i, c, v) }, t)), c.by ? h('small', { text: c.by === S.me.id ? 'جوابك' : `جواب ${who(c.by)}` }) : ''),
      c.found.length ? h('div', { class: 'st-list' }, few(c.found.map((m) => h('button', { type: 'button', class: 'st-item', onclick: async () => { s.close(); fold(false); await go(page, m.aid); openMarks(m.key ?? m.aid); } }, h('span', { text: m.q }), m.spot ? h('small', { text: `«${cut(m.spot, 44)}»` }) : '')), [], 'والباقي')) : '',
      i === 4 ? btn('شوفها على الأجهزة', () => { s.close(); devices(); }) : ''))), h('p', { class: 'st-last' }, 'اللي تحت السؤال لقاه الموقع لحاله. والباقي مرّ عليه بنفسك.'));
    if (at) body.querySelector(`[data-k="${at}"]`)?.focus({ preventScroll: true });
  }
  paint1(); off = on('marks', () => { if (s.el.isConnected && S.page === page) paint1(); }) ?? off; lookAgain();
}
/** «خلصت صفحتي»: وش باقي قبل ما يرسلها. null لو ما باقي شي. ما يمنعه */
export function stillOpen(p) {
  const l = left(p), no = standing(p).filter((c) => c.v !== 'yes'); if (!l.length && !no.length) return null;
  return h('div', { class: 'st-still' }, kids(!!l.length && [h('p', {}, h('b', {}, `باقي من المطلوب ${l.length === 1 ? 'سطر واحد' : l.length === 2 ? 'سطرين' : `${l.length} أسطر`}:`)), h('ul', {}, l.map((x) => h('li', { text: x.t })))], !!no.length && h('p', {}, h('b', {}, no.length === 5 ? 'والمعايير ما جاوبت عليها.' : `ومن المعايير باقي ${no.length} من 5.`), ' ', btn('افتح المعايير', () => standards()))));
}

export function start() {
  addButton('page', { id: 'needs', order: 0, when: () => list().length > 0 && !isOpen(), el: () => h('button', { type: 'button', class: 'st-chip on st-need-o', 'aria-expanded': 'false', onclick: () => fold(true) }, `المطلوب ${tally(S.page)}`) });
  addButton('more', { id: 'std', group: 'page', label: 'المعايير', hint: 'خمسة أسئلة قبل ما تقول خلصت', order: 12, run: standards });
  quick(() => needPages().flatMap((p) => left(p).map((x) => ({ label: x.t, page: p, aid: x.t, run: async () => { if (await go(p)) visit(x); } }))));
  on('leave', () => { asked = false; draw(); }); on('state', draw); on('select', () => fold(false));
  on('page', ({ doc, aid }) => { asked = !aid; draw(); redraw(); const work = () => fold(false); doc.addEventListener('wheel', work, { passive: true }); doc.addEventListener('touchmove', work, { passive: true }); }); // راح لمكان بعينه؟ تبقى شريحة
}
