// «المطلوب منكم»: أول شي يبان فوق الصفحة، من سطر إلى خمسة، والصح للقسم كله. يلصقها المالك (owner.js)، وما تدخل ملفات الموقع.
// البطاقة تنزّل الصفحة تحتها وما تغطيها، وأول ما يبدأ يشتغل تصير شريحة صغيرة. ومعها «المراحل»: خمس، قدامه وحدة بس، وكل سؤال جوابه «لا، تمام» أو «إيه» وتطلع له الخطوات (src/lib/studio-criteria.js).
import { S, api, on, emit, h, go, show, select, sheet, toast, why, addButton, redraw, refresh, currentLayer, nameOf, icon, quick, few, cut, keep, reveal, runMore } from './core.js';
import { hash, norm } from '../../lib/studio-aid.js';
import { LEAD, OWN, RULE, STAGES } from '../../lib/studio-criteria.js';
import { open as devices } from './devices.js';
import { btn, kids, count, who, ago, marks, openMarks, lookAgain, unitsIn, pageOf } from './marks.js';

const UP = 'M6 15l6-6 6 6';
const app = () => document.querySelector('.st-app'), list = (p = S.page) => S.needs?.[p] ?? [], left = (p) => list(p).filter((x) => !x.v);
/** «3 من 5» لصفحة، أو لعدة صفحات. فاضي لو ما عليها مطلوب */
export const tally = (...pages) => { const all = pages.flatMap(list); return all.length ? `${all.filter((x) => x.v).length} من ${all.length}` : ''; };
export const needPages = () => Object.keys(S.needs ?? {}).filter((p) => list(p).length && S.map.pages[p]);

// ---------- البطاقة ----------
let box = null, sig = '', asked = true, wide1 = false; const shut1 = new Map(); // انطوت لأنه بدأ يشتغل: ترجع مفتوحة المرة الجاية. طواها بيده: تبقى مطوية على جهازه لين يتغيّر المطلوب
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
  ask0(x.t);
}
/** خانة الـAI على أول قسم فيه كلام، وإلا «للـAI» */
function ask0(t) {
  const first = S.map.pages[S.page]?.blocks?.map((b) => `b:${S.page}:${b.k}`).find((a) => { const el = currentLayer()?.doc.querySelector(`[data-sb="${CSS.escape(a.split(':').at(-1))}"]`); return el && unitsIn(el).some((u) => u.kind === 'text' && !u.auto); }), r = first && select(first);
  if (!r) return; setTimeout(() => { const f = document.querySelector('.st-ask:not([hidden]) textarea'); if (f && !f.disabled) { f.value = t; f.dispatchEvent(new Event('input')); f.focus({ preventScroll: true }); } else emit('ai:want', { r, want: t }); }, 60); // خانة الـAI داخل الصفحة، وإلا «للـAI»
}
function draw() {
  const l = list(), open = isOpen(), el = app(); if (!el) return; el.classList.toggle('needs', open); const row = el.querySelector('.st-row'); if (row) row.inert = open; if (!box) { box = h('section', { class: 'st-need', 'aria-label': 'المطلوب منكم' }); el.querySelector('.st-row').after(box); new ResizeObserver(size).observe(box); }
  box.inert = !open; const others = needPages().filter((p) => p !== S.page && left(p).length), now = JSON.stringify([S.page, l, others.length, S.members?.length, stageSay(), S.rule]); if (now === sig) return size(); sig = now; const at = box.contains(document.activeElement) ? document.activeElement.dataset.k : null, rest = left().length;
  const line = (x, i) => h('li', { class: x.v ? 'on' : null }, h('label', { class: 'st-need-c' }, h('input', { type: 'checkbox', checked: x.v, 'data-k': 'c' + i, 'aria-label': `خلصنا: ${x.t}`, onchange: (e) => tick(x, e.target.checked) }), h('i', { 'aria-hidden': 'true' })), h('button', { type: 'button', 'data-k': 't' + i, onclick: () => visit(x) }, h('span', { text: x.t }), x.v && x.by ? h('small', { text: `${x.by === S.me.id ? 'علّمتها أنت' : `الصح من ${who(x.by)}`} · ${ago(x.at)}` }) : ''));
  box.replaceChildren(h('div', { class: 'st-need-in' }, kids(
    h('h2', {}, h('button', { type: 'button', class: 'st-need-h', 'aria-expanded': 'true', 'data-k': 'h', onclick: () => fold(false, true) }, h('b', { text: 'المطلوب منكم' }), h('span', { class: 'n', text: tally(S.page) }), icon(UP))),
    h('p', { text: rest ? 'اضغط السطر يوديك لمكانه. ولما تخلصه، علّم عليه.' : 'كلها عليها صح. كمّل المراحل قبل ما ترسلها.' }), h('ul', {}, (wide1 ? l : l.slice(0, 5)).map(line)), l.length > 5 && !wide1 && h('button', { type: 'button', class: 'st-more-b', 'data-k': 'w', onclick: () => { wide1 = true; sig = ''; draw(); } }, `والباقي (${l.length - 5})`),
    h('div', { class: 'st-need-f' }, kids(h('button', { type: 'button', class: 'st-chip', 'data-k': 's', onclick: () => standards() }, stageSay()), leads() && h('button', { type: 'button', class: 'st-chip', 'data-k': 'r', onclick: () => standards(true) }, RULE.pick.find((x) => x.v === S.rule)?.short ?? 'أنت وفريقك'), !!others.length && h('button', { type: 'button', class: 'st-chip', 'data-k': 'o', onclick: () => elsewhere(others) }, `باقي صفحاتك (${others.length})`))))));
  if (at) box.querySelector(`[data-k="${at}"]`)?.focus({ preventScroll: true }); size();
}
/** كم تنزل الصفحة تحت البطاقة. الإطار نفسه ما يتغير طوله، فما تقفز الصفحة */
function size() { const el = app(); el.style.setProperty('--nd', (isOpen() ? Math.max(0, box.offsetHeight - el.querySelector('.st-row').offsetHeight) : 0) + 'px'); }
function elsewhere(pages) { const s = sheet({ title: 'باقي صفحاتك', body: h('div', { class: 'st-more' }, few(pages.map((p) => h('button', { type: 'button', class: 'st-more-i', onclick: () => { s.close(); go(p); } }, h('span', { text: nameOf(p) }), h('small', { text: tally(p) }))), [], 'والباقي')) }); }

// ---------- المراحل ----------
const kindOf = (m) => m.check ?? (m.site && !m.id.startsWith('auto:') ? 'asked' : ''), idOf = (k, p) => `auto:std-${k}:p:${p}`;
/** المراحل وأسئلتها ومعها: hits اللي لقاه الموقع، v: yes تمام وno يحتاج شغل، by. الجواب يبقى لين يلقى الموقع شي جديد */
const standing = (p = S.page) => STAGES.map((g) => ({ ...g, q: g.q.filter((c) => c.k !== 'need' || list(p).length).map((c) => { const hits = marks().filter((m) => m.site && pageOf(m.aid) === p && c.found?.includes(kindOf(m))), hh = hash(hits.map((m) => m.id).sort().join()), x = S.asks?.[idOf(c.k, p)], own = x && x.h === hh; return { ...c, hits, hh, v: own ? x.v : hits.length ? 'no' : '', by: own ? x.by : null }; }) }));
const over = (g) => g.q.every((c) => c.v === 'yes'), nowAt = (all) => { const i = all.findIndex((g) => !over(g)); return i < 0 ? all.length - 1 : i; };
/** «المرحلة 2 من 5: الزايد والناقص» */
const stageSay = () => { const all = standing(), i = nowAt(all); return all.every(over) ? 'المراحل الخمس خلصت' : `المرحلة ${i + 1} من ${all.length}: ${all[i].name}`; };
const TOOLS = { devices: () => devices(), google: () => emit('ai:google', S.page), someone: () => emit('someone') };
/** الجملة الجاهزة تنحط في خانة «قل وش تبي…» على القسم اللي قدامه، ويكمّلها أو يرسلها */
function put(text) { const f = document.querySelector('.st-ask textarea'); if (!f || f.disabled || !f.getClientRects().length) return ask0(text); f.value = text; f.dispatchEvent(new Event('input')); f.focus({ preventScroll: true }); f.setSelectionRange(text.length, text.length); }
const leads = () => S.me?.role === 'lead';
/** لقائد القسم: وش يصير لما فريقه يضغط «انشر» */
function ruleBox(done) { const set = async (v) => { keep.set('rule-asked', true); try { await api('rule', { v }); S.rule = v; toast(RULE.pick.find((x) => x.v === v).short + '.'); done?.(); } catch (e) { toast(why(e)); } }; return h('div', { class: 'st-rule2', role: 'group', 'aria-label': RULE.t }, RULE.pick.map((x) => h('button', { type: 'button', 'data-k': 'r-' + x.v, 'aria-pressed': String(S.rule === x.v), onclick: () => set(x.v) }, h('i', { 'aria-hidden': 'true' }, S.rule === x.v ? icon('check') : ''), h('b', { text: x.t }), h('span', { class: 'way' }, x.way.flatMap((w, i) => [i ? icon('M15 5l-7 7 7 7') : '', h('em', { text: w })])), h('span', { text: x.say })))); }
function askRule() { const s = sheet({ title: RULE.t, body: kids(h('p', { class: 'st-why', text: RULE.say }), ruleBox(() => s.close())), onclose: () => keep.set('rule-asked', true) }); }
/** راح يسوي خطوة من المراحل: الشريحة فوق الصفحة تقول له كيف يرجع */
let away = false;
function standards(team1) {
  if (away) { away = false; redraw(); }
  const page = S.page, body = h('div', { class: 'st-std' }), s = sheet({ title: 'المراحل', body, onclose: () => off() }); let off = () => {}, at1 = nowAt(standing(page)), own = false, crew = team1 === true && leads(), step = 0; const shown = new Set(); // shown: خطواتها مفتوحة
  const move = (i) => { if (crew) step = i; else at1 = i; own = false; paint1(); body.closest('.st-sheet-b')?.scrollTo({ top: 0 }); body.querySelector('h3').focus({ preventScroll: true }); };
  const say = async (c, v) => {
    const id = idOf(c.k, page), old = S.asks?.[id], next = c.v === v && c.by ? '' : v; shown.delete(c.k); (S.asks ??= {})[id] = next ? { v: next, h: c.hh, by: S.me.id, at: Date.now() } : undefined; paint1(); draw();
    try { await api('ask', { id, page, v: next, h: c.hh }); } catch (e) { S.asks[id] = old; paint1(); draw(); toast(why(e)); }
  };
  const leave = (fn) => () => { s.close(); fold(false); away = true; redraw(); fn(); };
  const how = (c) => h('div', { class: 'st-std-h' }, kids(
    h('section', {}, kids(c.say && h('b', {}, 'بيدك'), h('ol', {}, c.hand.map((t) => h('li', { text: t }))), c.tool ? btn(c.tool[0], leave(TOOLS[c.tool[1]])) : c.run ? btn(c.run[0], () => { s.close(); runMore(c.run[1]); }) : !c.where ? '' : c.where === 'need' ? btn('ورّني وين', () => { s.close(); fold(true); }) : btn('ورّني وين', leave(() => emit('where', c.where))))),
    c.say && h('section', {}, h('b', {}, 'أو اكتبها للـAI'), h('div', { class: 'st-std-s' }, c.say.map((t) => h('button', { type: 'button', class: 'st-chip', onclick: leave(() => put(t)) }, `«${t.trim()}${/\s$/.test(t) ? '…' : ''}»`))))));
  const ask = (c) => {
    const open = c.v === 'no';
    if (c.v === 'yes' && !shown.has(c.k)) return h('button', { type: 'button', class: 'st-std-c ok', 'data-k': `yes-${c.k}`, 'aria-label': `${c.ok}. غيّر الجواب`, onclick: () => { shown.add(c.k); paint1(); } }, icon('check'), h('span', { text: c.ok })); // انجاوب: سطر واحد، وضغطة ترجعه
    return h('section', { class: 'st-std-c' }, kids(
      h('p', { id: `st-std-${c.k}` }, c.t),
      h('div', { class: 'st-std-a', role: 'group', 'aria-labelledby': `st-std-${c.k}` }, kids(c.v === 'no' && h('button', { type: 'button', class: 'st-chip fix', 'data-k': `yes-${c.k}`, onclick: () => say(c, 'yes') }, c.yes ?? 'صلّحته'), c.v !== 'no' && h('button', { type: 'button', class: 'st-chip', 'data-k': `yes-${c.k}`, 'aria-pressed': String(c.v === 'yes'), onclick: () => say(c, 'yes') }, c.yes ?? 'لا، تمام'), c.v !== 'no' && h('button', { type: 'button', class: 'st-chip', 'data-k': `no-${c.k}`, onclick: () => say(c, 'no') }, c.no ?? 'إيه، ورّني كيف'), c.by && c.by !== S.me.id && h('small', { text: `جواب ${who(c.by)}` }))),
      !!c.hits.length && c.v !== 'yes' && h('div', { class: 'st-list' }, h('small', { text: 'لقاها الموقع لحاله، اضغطها توديك لها:' }), few(c.hits.map((m) => h('button', { type: 'button', class: 'st-item', onclick: async () => { s.close(); fold(false); await go(page, m.aid); openMarks(m.key ?? m.aid); } }, h('span', { text: m.q }), m.spot ? h('small', { text: `«${cut(m.spot, 44)}»` }) : '')), [], 'والباقي')),
      open && how(c)));
  };
  const tabs = () => leads() && h('div', { class: 'st-seg', role: 'group', 'aria-label': 'المراحل' }, [[false, 'صفحاتي'], [true, 'فريقي']].map(([v, t]) => h('button', { type: 'button', 'data-k': 't' + v, 'aria-pressed': String(crew === v), onclick: () => { crew = v; own = false; paint1(); } }, t)));
  const rail = (all, cur, ok1) => h('ol', { class: 'st-std-n' }, all.map((x, i) => h('li', { class: ok1(x) ? 'ok' : null }, h('button', { type: 'button', 'data-k': 'g' + i, 'aria-current': i === cur ? 'step' : null, 'aria-label': `${i + 1}: ${x.name}${ok1(x) ? '، خلصت' : ''}`, onclick: () => move(i) }, h('i', { 'aria-hidden': 'true' }, ok1(x) ? icon('check') : String(i + 1)), h('span', { 'aria-hidden': 'true', text: x.name })))));
  /** القائد مع فريقه: خطوة وحدة قدامه، وكل سؤال ينفتح بضغطة */
  function paint2() {
    const g = LEAD[step], at = body.contains(document.activeElement) ? document.activeElement.dataset.k : null, next = LEAD[step + 1];
    body.replaceChildren(...kids(tabs(), rail(LEAD, step, () => false), h('h3', { tabindex: '-1' }, h('small', { text: `الخطوة ${step + 1} من ${LEAD.length}` }), g.rule ? RULE.t : g.name), h('p', { class: 'st-why', text: g.rule ? RULE.say : g.say }), g.rule && ruleBox(paint1),
      g.q.map((c) => { const k = 'l-' + c.k, on1 = shown.has(k); return h('section', { class: 'st-std-c' }, h('button', { type: 'button', class: 'st-std-w', 'data-k': k, 'aria-expanded': String(on1), onclick: () => { on1 ? shown.delete(k) : shown.add(k); paint1(); } }, h('span', { text: c.t }), icon('M6 9l6 6 6-6')), on1 ? how(c) : ''); }),
      next && h('button', { type: 'button', class: 'st-btn quiet', 'data-k': 'next', onclick: () => move(step + 1) }, `الخطوة ${step + 2}: ${next.name}`)));
    if (at) body.querySelector(`[data-k="${CSS.escape(at)}"]`)?.focus({ preventScroll: true });
  }
  function paint1() {
    if (crew) return paint2();
    const all = standing(page), g = all[at1], last = at1 === all.length - 1, at = body.contains(document.activeElement) ? document.activeElement.dataset.k : null, left1 = g.q.filter((c) => c.v !== 'yes').length;
    body.replaceChildren(...kids(
      tabs(), rail(all, at1, over),
      h('h3', { tabindex: '-1' }, h('small', { text: `المرحلة ${at1 + 1} من ${all.length}` }), g.name), h('p', { class: 'st-why', text: g.say }),
      g.q.map(ask),
      last && h('section', { class: 'st-std-e' }, h('b', {}, 'وآخر شي: انشرها'), h('ol', {}, g.end[S.me.role === 'member' && S.rule === 'lead' ? 'lead' : 'direct'].map((t) => h('li', { text: t }))), btn('ورّني وين', leave(() => emit('where', 'publish')))),
      h('p', { class: 'st-std-m' }, left1 ? `تخلص المرحلة لما يصير كلها «تمام». ` : 'خلصت هالمرحلة. ', `معاييرها: ${g.has.join('، ')}.`),
      !last && h('button', { type: 'button', class: `st-btn ${left1 ? 'quiet' : 'main'}`, 'data-k': 'next', onclick: () => move(at1 + 1) }, `المرحلة ${at1 + 2}: ${all[at1 + 1].name}`),
      h('section', { class: 'st-std-o' }, h('button', { type: 'button', class: 'st-std-t', 'data-k': 'own', 'aria-expanded': String(own), onclick: () => { own = !own; paint1(); } }, OWN.t), own ? how(OWN) : '')));
    if (at) body.querySelector(`[data-k="${CSS.escape(at)}"]`)?.focus({ preventScroll: true });
  }
  paint1(); off = on('marks', () => { if (s.el.isConnected && S.page === page) paint1(); }) ?? off; lookAgain();
}
/** «خلصت صفحتي»: وش باقي قبل ما يرسلها. null لو ما باقي شي. ما يمنعه */
export function stillOpen(p) {
  const l = left(p), no = standing(p).flatMap((g, i) => (over(g) ? [] : [`${i + 1}. ${g.name}`])), n = no.length; if (!l.length && !n) return null;
  return h('div', { class: 'st-still' }, kids(!!l.length && [h('p', {}, h('b', {}, `باقي من المطلوب ${l.length === 1 ? 'سطر واحد' : l.length === 2 ? 'سطرين' : `${l.length} أسطر`}:`)), h('ul', {}, l.map((x) => h('li', { text: x.t })))], !!n && h('p', {}, h('b', {}, n === 1 ? 'وباقي مرحلة:' : n === 2 ? 'وباقي مرحلتين:' : `وباقي ${n} مراحل:`), ` ${no.join('، ')}. `, btn('افتح المراحل', () => standards()))));
}

export function start() {
  addButton('page', { id: 'needs', order: 0, when: () => list().length > 0 && !isOpen(), el: () => h('button', { type: 'button', class: 'st-chip on st-need-o', 'aria-expanded': 'false', onclick: () => fold(true) }, `المطلوب ${tally(S.page)}`) });
  addButton('page', { id: 'stage', order: 1, when: () => !!S.page && !isOpen(), el: () => h('button', { type: 'button', class: `st-chip st-stage${away ? ' on' : ''}`, onclick: () => standards() }, away ? 'خلصت؟ ارجع للمراحل' : `المرحلة ${nowAt(standing()) + 1} من ${STAGES.length}`) });
  addButton('more', { id: 'std', group: 'page', label: 'المراحل', hint: () => stageSay(), order: 12, run: () => standards() });
  addButton('more', { id: 'crew', group: 'team', label: 'أنت وفريقك', hint: 'روابطهم، وكيف ينزل شغلهم، وكيف تراجعه', order: 1, when: leads, run: () => standards(true) });
  on('open', () => { if (leads() && !keep.get('rule-asked')) setTimeout(() => { if (!document.querySelector('.st-sheet,.st-tip')) askRule(); }, 900); }); // أول قرار للقائد
  quick(() => needPages().flatMap((p) => left(p).map((x) => ({ label: x.t, page: p, aid: x.t, run: async () => { if (await go(p)) visit(x); } }))));
  on('leave', () => { asked = false; draw(); }); on('state', draw); on('select', () => fold(false));
  on('page', ({ doc, aid }) => { asked = !aid; draw(); redraw(); const work = () => fold(false); doc.addEventListener('wheel', work, { passive: true }); doc.addEventListener('touchmove', work, { passive: true }); }); // راح لمكان بعينه؟ تبقى شريحة
}
