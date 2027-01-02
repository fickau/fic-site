// الـAI داخل الصفحة: خانة وحدة تحت الشريحة المختارة، يكتب فيها وش يبي أو يقولها، والرد يبان على الشريحة نفسها قبل ما ياخذه.
// ولو خلص رصيد اليوم أو ما فيه ذكاء: ينسخ المكان أو «ملف القسم» للذكاء حقه ويلصق الرد، مثل أول. كتابة المنسوخ وقراية الرد في parts.js.
import { S, api, on, h, icon, keep, newId, go, show, find, sheet, closeSheet, toast, why, addButton, addStyle, overlay, paint, draft, undraft, draftOf, redraft, newGet, newSet, firstId, valueFor, emit, edits, select, selected, deselect, reveal, mineAid, currentLayer, mineDrafts, pageDoc, allMine, nameOf, lockOf, cut, wide } from './core.js';
import { DEPTS, canPage } from '../../lib/studio-depts.js';
import { hash, norm } from '../../lib/studio-aid.js';
import { unitsIn, copy, copyWhen, btn, kids, count, setMarks, lookAgain, LAST } from './marks.js';
import { google } from './change.js';
import { newOf, newCard, hasCards, putIn, cardSpot, shiftCard, dropCard1 } from './order.js';
import { openAdd } from './add.js';
import { canStyle, target, spots, restyle, withDark, goneIn, nowOf, looksBad } from './style.js';
import { cardName } from './names.js';
import { styleOf, mine as styleDraft, targets, tryAll } from './wear.js';
import { baseOf, hostOf } from '../../lib/studio-style.js';
import { DOM } from './page.js';
import { readReply, placePrompt, inspirePrompt, googlePrompt, failPrompt, englishPrompt, visitPrompt, fullFile, VISITORS } from './parts.js';

// مواقع وصلت من رئيس النادي والفريق. روابط بس
const SITES = ['accountingteam.net', 'icksu.com', 'enterp.net', 'bus-kau.framer.website'];
const AIS = [['ChatGPT', 'https://chatgpt.com/'], ['Gemini', 'https://gemini.google.com/app'], ['Claude', 'https://claude.ai/new']];
const MAX = 60; // أجزاء في النسخة الوحدة: أكثر منها يتلخبط فيها الـAI المجاني

// ---------- المكان وأجزاؤه ----------
const pins = () => keep.get('pins') ?? [];
const pinned = (aid) => pins().includes(aid);
const KIND = { H1: 'عنوان الصفحة', H2: 'عنوان', H3: 'عنوان', H4: 'عنوان', BUTTON: 'زر', SUMMARY: 'سؤال', LI: 'بند', FIGCAPTION: 'وصف صورة' };
const labelOf = (el) => (el.closest('a') ? (el.closest('.btn') ? 'زر' : 'رابط') : KIND[el.closest('h1,h2,h3,h4,button,summary,figcaption,li')?.tagName] ?? 'نص');
/** أجزاء تنكتب: نصوص صاحب الصفحة بس، بلا اللي يتحدث لحاله */
const textParts = (root, L, page, pre = '') => unitsIn(root, L).filter((u) => u.kind === 'text' && !u.auto && norm(u.text) && /\p{L}/u.test(u.text) && mineAid(u.aid, page))
  .map((u, i) => ({ n: pre + (i + 1), aid: u.aid, block: u.block, page, label: labelOf(u.el), text: u.text, lock: pinned(u.aid) || !!lockOf(u.aid, u.block, page) }));
/** القسم كامل لو معقول، وإلا أكبر صندوق حوله ما يزيد عن MAX */
function around(r) {
  const L = currentLayer(); let root = r.el.closest('[data-sb]') ?? r.el, parts = textParts(root, L, r.page);
  for (let e = r.el; parts.length > MAX && e !== root; e = e.parentElement) { const up = textParts(e.parentElement, L, r.page); if (up.length > MAX) { root = e; parts = textParts(e, L, r.page); break; } }
  return parts.slice(0, MAX);
}
// الأقسام اللي تتحرك: كل مجموعة إخوان رقمها في الخريطة (move)، والترتيب داخل مجموعتها بس
const movable = (page) => (S.map.pages[page]?.blocks ?? []).filter((b) => b.move);
const orderNow = (page) => { const all = movable(page).map((b) => b.k), now = edits().find((e) => e.t === 'move' && e.at?.blocks && e.page === page)?.now?.filter((k) => all.includes(k) || k.startsWith('add-')) ?? []; return [...now, ...all.filter((k) => !now.includes(k))]; };
function setOrder(page, want) { const set = new Set(want), was = orderNow(page), it = want.values(); return draft({ aid: `p:${page}`, t: 'move', at: { blocks: true }, page, was, now: was.map((k) => (set.has(k) ? it.next().value : k)) }); }
const addSection = (page, after, now, id = newId()) => { setTimeout(() => currentLayer()?.doc.querySelector(`[data-add="${id}"]`)?.scrollIntoView({ block: 'center' }), 300); return draft({ id, aid: `b:${page}:${after}`, t: 'add', at: { after }, now, was: null, page, block: after }); };
function sections(page, block) { const all = movable(page), g = all.find((b) => b.k === block)?.move ?? 1, ks = orderNow(page); return all.filter((b) => b.move === g).sort((x, y) => ks.indexOf(x.k) - ks.indexOf(y.k)).map((b) => ({ k: b.k, label: b.label })); }
/** خانات البطاقات اللي في الشريحة (التاريخ والضيف): تطلع من بياناتها، فما تجي مع الكلام. لو واقف على بطاقة، خاناتها بس */
function factsOf(r) {
  const at = (r.card ?? '').split('#')[0] + '.yaml', all = S.map.fields ?? {}, files = all[at] ? [at] : [...new Set(unitsIn(r.el.closest('[data-sb]') ?? r.el).map((u) => u.aid.match(/^y:([^#]+)#/)?.[1]))].filter((f) => all[f]).slice(0, 12), now = {};
  for (const f of files) for (const x of all[f]) { const aid = `y:${f}#${x.path}`, v = valueFor(aid, x.value, /^(?:text|long)$/.test(x.type) ? 'text' : 'field'); if (v !== x.value && typeof v !== 'object') now[aid] = v; } return { files, now };
}
function placeCtx(r) {
  const parts = around(r), secs = sections(r.page, r.block), block = r.block ?? parts[0]?.block;
  return { kind: 'edit', page: r.page, aid: r.aid, block, here: parts.find((p) => p.aid === r.aid)?.n, place: `قسم «${S.map.pages[r.page]?.blocks?.find((b) => b.k === block)?.label ?? nameOf(r.page)}»`, parts, sections: secs, at: Date.now() };
}
const promptOf = (c) => placePrompt({ page: nameOf(c.page), place: c.place, q: S.pages[c.page]?.q, here: c.here, parts: c.parts, sections: c.sections.map((s) => s.label), want: c.want });
// آخر شي راح للـAI ينحفظ في الجهاز: الجوال ممكن يقفل صفحتنا وهو فاتح الـAI
const sent = () => { const c = keep.get('ai'); return c && c.who === S.me.id && Date.now() - c.at < 864e5 ? c : null; };
const remember = (c) => { keep.set('ai', { ...c, who: S.me.id, at: Date.now() }); return c; };

// ---------- «للـAI» ----------
const openAi = () => h('p', { class: 'st-ais' }, AIS.map(([n, u]) => h('a', { class: 'st-chip', href: u, target: '_blank', rel: 'noopener' }, n)));
const step = (n, t, ...kids) => h('section', { class: 'st-step' }, h('h3', {}, h('span', { class: 'st-n', 'aria-hidden': 'true' }, String(n)), t), ...kids);
/** خانة اللصق: تقرأ أول ما ينلصق الرد، بلا زر زيادة */
export function pasteBox(ctx, { onmarks } = {}) {
  const say = h('p', { class: 'st-err', role: 'alert' }), box = h('textarea', { class: 'st-in', rows: '4', 'aria-label': 'رد الـAI', placeholder: 'الصق رد الـAI هنا' });
  const read = () => {
    say.textContent = ''; if (!box.value.trim()) { say.textContent = 'الصق الرد أول.'; return; }
    const r = readReply(box.value, ctx.parts, { marks: !!onmarks });
    if (r.mine) { box.value = ''; say.textContent = 'هذا الكلام اللي نسخته أنت. الصق رد الـAI عليه.'; return; }
    // رد بجملة وحدة بلا أرقام: يبان على اللي ضغط عليه، وهو يقرر
    if (!r.edits.length && !r.order && !r.add.length && ctx.here && !onmarks && !r.left.length) { const one = box.value.trim().replace(/^[«"]|[»"]$/g, ''); if (!one.includes('\n') && !/[؟?]$/.test(one)) r.edits = [{ n: ctx.here, now: one }]; }
    if (!r.edits.length && !r.order && !r.add.length) { say.textContent = r.left.some((x) => x.why === 'lock') ? 'الرد غيّر أشياء قلت «لا تلمسها» بس، فما أخذت منه شي.' : 'ما لقيت في الرد شي أحطه في مكانه. انسخ الرد كامل والصقه. ولو كتب لك شي جديد ينزاد، الصقه في «+» على الصفحة.'; return; }
    keep.set('ai', null); if (onmarks) return onmarks(r.edits); if (ctx.kind !== 'seo') return review(ctx, r);
    const [t, d] = ['1', '2'].map((n) => r.edits.find((e) => e.n === n)); googleSheet(ctx.page, { title: t?.now, desc: d?.now, en: t?.en && d?.en ? { title: t.en.slice(0, 120), desc: d.en.slice(0, 300) } : null });
  };
  box.addEventListener('paste', () => setTimeout(read, 30));
  return h('div', { class: 'st-paste' }, box, say, btn('شوفه على الصفحة', read, 'main'));
}
function aiSheet(r, copied, want) {
  const old = sent(), same = !want && old?.kind === 'edit' && old.page === r.page && old.block === (r.block ?? null); // رجع من الـAI والرد في الحافظة: ما ننسخ فوقه
  let ctx = same && !copied ? old : remember({ ...placeCtx(r), want }); if (!ctx.parts.length) { toast('هنا ما فيه كلام يتغيّر. اضغط على كلام في نفس القسم.'); return; }
  const said = h('p', { class: 'st-why' }, same && !copied ? 'نسخته قبل. لو معك الرد، الصقه تحت على طول.' : want ? `انتسخ ومعه المطلوب: «${want}». افتح الـAI حقك والصقه.` : 'انتسخ. افتح الـAI حقك والصقه، وبيسألك «وش تبي تسوي؟».');
  const again = () => { ctx = remember({ ...placeCtx(r), want }); copy(promptOf(ctx)); said.textContent = 'انتسخ. افتح الـAI حقك والصقه، وبيسألك «وش تبي تسوي؟».'; hold.replaceWith(hold = pasteBox(ctx)); };
  let hold = pasteBox(ctx);
  const row = (p) => { const own = !!lockOf(p.aid, p.block, r.page); return h('label', { class: 'st-pin' }, h('input', { type: 'checkbox', checked: p.lock, disabled: own, onchange: (e) => { keep.set('pins', e.target.checked ? [...pins(), p.aid] : pins().filter((x) => x !== p.aid)); again(); } }), h('span', {}, p.text)); };
  sheet({ title: 'للـAI', cls: 'st-ai', body: kids(
    step(1, 'انسخ المكان', said, openAi()),
    step(2, 'الصق الرد', hold),
    h('details', { class: 'st-more-d' }, h('summary', {}, 'أشياء ثانية'), h('div', { class: 'st-acts' }, btn('انسخه مرة ثانية', again), btn('ألهمني', () => inspire(r))), h('p', { class: 'st-why' }, 'فيه شي عاجبك؟ علّم عليه وما يلمسه.'), ctx.parts.map(row)),
  ) });
  if (!same || copied) copy(promptOf(ctx));
}
/** ألهمني (47): المواقع الأربعة بروابطها، وفي كل قسم وش يدوّر فيها. ما نقول وش داخلها، لأن مواقعهم تتغيّر */
const SEEK = { events: 'كيف يعرضون فعالياتهم وصورها', hr: 'كيف يعرّفون بفريقهم، وكيف ينضم لهم الواحد', research: 'كيف يعرضون بحث أو نشرة، وكيف يبدأ القارئ', pr: 'كيف يعرضون شركاءهم، وكيف يوصل لهم الواحد', all: 'كيف تبدأ صفحتهم الأولى، وكيف قائمتهم' };
const PART = [[/^head$/, 'أول الصفحة: العنوان والسطر اللي تحته'], [/faq|ask|quest/, 'الأسئلة الشائعة وكيف يجاوبون بسطر'], [/photo|album|shot|gallery/, 'كيف يرتبون الصور'], [/stat|num|record/, 'كيف يعرضون الأرقام'], [/goal|value|vision|mission/, 'كيف يكتبون الرؤية والأهداف بكلام قصير'], [/partner|sector|step/, 'كيف يعرضون الشراكة وخطواتها'], [/unit|leader|expert|alumni|member|people/, 'كيف يعرضون الناس وأدوارهم'], [/join|track|get|why/, 'كيف يقنعون الواحد ينضم']];
export function inspire(r) {
  const c = { ...placeCtx(r), kind: 'inspire' }, sn = nameOf(c.page), d = Object.keys(DEPTS).find((k) => k !== 'all' && canPage(k, c.page)) ?? 'all', seek = PART.find(([re]) => re.test(c.block ?? ''))?.[1] ?? SEEK[d];
  sheet({ title: 'ألهمني', body: kids(
    h('p', {}, 'دوّر في هالمواقع على: ', h('b', {}, seek)), h('p', { class: 'st-why' }, 'خذ الفكرة واكتبها بطريقتك.'),
    h('div', { class: 'st-list' }, SITES.map((s) => h('a', { class: 'st-item', href: 'https://' + s, target: '_blank', rel: 'noopener' }, h('b', { dir: 'ltr' }, s)))),
    step(1, 'أو خل الـAI يورّيك أمثلة', btn('انسخ للـAI', () => { remember(c); copy(inspirePrompt({ page: sn, place: c.place.replace(/^قسم «|»$/g, ''), dept: DEPTS[d].name, seek, parts: c.parts, sections: c.sections.map((s) => s.label) }, SITES)); }, 'main'), openAi()),
    step(2, 'عجبك شي؟ الصق الرد', pasteBox(c)),
  ) });
}
/** شكلها في قوقل (39): يشوفها مثل ما يشوفها اللي يدوّر، والـAI يكتب السطرين، أو يكتبها بيده */
function googleSheet(page = S.page, fresh) {
  const P = S.map.pages[page], aid = `p:${page}`, base = { title: P.title, desc: P.desc ?? '' }, cur = { ...base, ...valueFor(aid, base, 'seo') }, parts = [['العنوان', cur.title], ['الوصف', cur.desc]].map(([label, text], i) => ({ n: String(i + 1), aid, page, label, text: text || 'فاضي' }));
  if (fresh) { const now = { title: (fresh.title ?? cur.title).slice(0, 70), desc: (fresh.desc ?? cur.desc).slice(0, 200) }; return sheet({ title: 'كذا بتطلع في قوقل', body: google(now, page), actions: [{ label: 'خذه', kind: 'main', run: async () => { await draft({ aid, t: 'seo', at: {}, page, was: base, now, ...(fresh.en && { en: fresh.en }) }); toast('انحفظ. ينزل لما تضغط «انشر».'); } }, { label: 'لا', run: () => { googleSheet(page); return false; } }] }); }
  const body = currentLayer()?.page === page ? textParts(currentLayer().doc.querySelector('#main'), currentLayer(), page).slice(0, 25) : [], ctx = { kind: 'seo', page, parts, sections: [] };
  sheet({ title: `«${nameOf(page)}» في قوقل`, body: kids(google(cur, page), btn('عدّلها بيدك', () => emit('seo', page)),
    step(1, 'أو خل الـAI يكتبها', btn('انسخ للـAI', () => { remember(ctx); copy(googlePrompt({ page: nameOf(page), q: S.pages[page]?.q, parts, body: body.map((p) => p.text) })); }, 'main'), openAi()), step(2, 'الصق الرد', pasteBox(ctx))) });
}
// ---------- الرد على الصفحة: خذه أو لا (70) ----------
let rev = null;
addStyle(`.st-tk{position:absolute;display:flex;gap:6px;direction:rtl;transform:translateX(-100%);z-index:5}
.st-tk button{all:unset;box-sizing:border-box;min-width:64px;min-height:44px;padding:0 14px;text-align:center;font:700 1rem/44px var(--text);border-radius:8px;cursor:pointer;background:#86C242;color:#03381F;box-shadow:0 2px 10px rgba(3,56,31,.3)}
.st-tk button+button{background:#fff;color:#12261B}.st-tk button:focus-visible{outline:3px solid #055934;outline-offset:2px}
.st-ov .st-o-new.box{border:2px solid #86C242;background:rgba(134,194,66,.12)}`);
/** again: رد الـAI اللي داخل الصفحة. كله يبان مرة وحدة، و«غيرها» تطلب غيره */
export function review(ctx, r, again) {
  closeSheet(); stop(); document.querySelector('.st-toast').classList.remove('on');
  const items = r.edits.map((e) => ({ ...ctx.parts.find((p) => p.n === e.n), now: e.now, en: e.en, doubt: e.doubt })), keys = ctx.sections?.map((s) => s.k) ?? [];
  const ord = r.order?.filter((n, i, a) => keys[n - 1] && a.indexOf(n) === i).map((n) => keys[n - 1]);
  if (ord?.length > 1) items.push({ order: [...ord, ...keys.filter((k) => !ord.includes(k))], page: ctx.page, text: 'ترتيب الأقسام' });
  for (const f of r.facts ?? []) items.push({ fact: f, page: ctx.page, block: ctx.block, text: f.show[0] });
  for (const a of r.add) items.push({ add: a, page: ctx.page, after: ctx.block, text: a.title });
  for (const x of r.styles ?? []) if (ctx.map?.[x.n]) items.push({ look: { ...ctx.map[x.n], n: x.n, now: x.now, say: x.say }, page: ctx.page, block: ctx.block, text: x.say });
  if (r.left.some((x) => x.why === 'lock')) toast('الرد غيّر شي قلت «لا تلمسه»، فخليته مثل ما هو.');
  rev = { items, i: 0, took: 0, all: items.length, its: [], again: again === true ? null : again, whole: !!again, notes: (r.notes ?? []).map((x) => ({ ...x, p: ctx.parts.find((p) => p.n === x.n) })) };
  rev.bar = h('div', { class: 'st-rev', role: 'region', 'aria-label': 'رد الـAI' }); document.querySelector('.st-app').append(rev.bar); document.querySelector('.st-app').classList.add('reviewing'); step2();
}
const same = (i) => i.page === S.page;
// المكان ممكن يكون كلام في الموقع (aid)، أو كلام في شريحة أو بطاقة انزادت وما انتشرت (item وf)
const newEl = (it) => currentLayer()?.doc.querySelector(`:is([data-item="${it.item}"],[data-add="${it.item}"]) [data-f="${it.f}"]`);
const spot = (it) => (it.look ? (it.look.el.isConnected ? it.look.el : null) : it.item ? newEl(it) : it.aid ? find(it.aid) : null);
/** شكل الرد كله يبان على الصفحة قبل ما ياخذه. البطاقة والقسم اللي ينقلون أو ينشالون بطريقتهم: يبان السطر بس */
const ownWay = ({ n, el, now }) => (n === 'b' && 'off' in now) || (/^k/.test(n) && ('o' in now || 'off' in now) && !!cardSpot(el)), dress = () => tryAll((rev?.items ?? []).filter((x) => x.look && !ownWay(x.look)).map((x) => [x.look.aid, x.look.now]));
function wear(it) { if (it.look) return; if (!it.item) return paint(it.aid, it.now); const e = newEl(it); if (e && !it.kids) { it.kids = [...e.childNodes]; e.textContent = it.now; } }
function bare(it) { if (it.look) return; if (!it.item) return it.aid && paint(it.aid); if (it.kids) { newEl(it)?.replaceChildren(...it.kids); it.kids = null; } }
async function step2() {
  const v = rev; dress(); if (!v) return; v.its.forEach((i) => i.remove()); v.its = [];
  if (!v.items.length) { const n = v.took; stop(); toast(n ? `أخذت ${count(n, 'جزء', 'جزئين', 'أجزاء')}. لما يعجبك اضغط «انشر».` : 'خليتها مثل ما هي.'); lookAgain(); return; }
  v.i = Math.min(v.i, v.items.length - 1); const it = v.items[v.i];
  if (it.page !== S.page) { v.moving = true; const ok = await go(it.page); v.moving = false; if (!ok || rev !== v) return; }
  for (const x of v.items.filter((x) => same(x) && spot(x))) { wear(x); v.its.push(overlay('', { kind: 'new', box: true, find: () => spot(x) })); }
  if (v.whole) return wholeBar(v);
  if (it.item || it.look ? (spot(it) && (reveal(spot(it), true), true)) : it.aid && show(it.aid, true)) { const el = h('div', { class: 'st-tk', role: 'group', 'aria-label': 'هذا الجزء' }, h('button', { type: 'button', onclick: () => decide(true) }, 'خذه'), h('button', { type: 'button', onclick: () => decide(false) }, 'لا')); v.its.push(v.tk = overlay('', { el, at: 'free', find: () => spot(it) })); sit(); } else v.tk = null;
  const big = it.look ? [h('b', {}, it.look.say)] : it.fact ? [h('b', {}, factSay(it.fact))] : it.add ? [h('b', {}, `قسم جديد: ${it.add.title || 'بلا عنوان'}`), h('p', {}, (it.add.items ?? []).map((x) => x.q ?? `${x.value} ${x.label}`).join('، ') || it.add.body || '')] : it.order ? [h('b', {}, 'ترتيب جديد للأقسام'), h('p', {}, it.order.map((k) => S.map.pages[it.page].blocks.find((b) => b.k === k)?.label).join('، '))] : [h('small', {}, 'كان'), h('p', {}, it.text)];
  v.bar.replaceChildren(...kids(h('div', { class: 'st-rev-t' }, big), doubts(it).map((t) => h('p', { class: 'st-rev-d' }, t)), !spot(it) && h('div', { class: 'st-acts' }, btn('خذه', () => decide(true), 'main'), btn('لا', () => decide(false))),
    h('div', { class: 'st-rev-f' }, btn(v.items.length > 1 ? `خذ الكل (${v.items.length})` : 'خذه', takeAll, 'main'), v.items.length > 1 && btn('اللي بعده', () => { v.i = (v.i + 1) % v.items.length; step2(); }), btn(v.items.length > 1 ? 'ولا شي' : 'لا', () => { rev.items.forEach(bare); rev.items = []; step2(); }))));
}
const factSay = (f) => `${f.label}: كان ${f.show[0]}، وبيصير ${f.show[1]}`;
/** رقم أو رابط كتبه الـAI من عنده */
const doubts = (x) => [...(x.doubt ?? x.add?.doubt ?? []).map((d) => `«${d}»: هذي معلومة ما كانت مكتوبة، تأكد منها.`), ...(x.look ? looksBad({ ...x.look, page: x.page }) : [])];
/** اللي شك فيه الـAI: وين، وليش بكلامه. ولو ما قال ليش نقولها نحن */
const because = ({ p, text }) => { const at1 = p && `«${cut(p.text, 36)}»`, bare1 = text.replace(/^(?:تأكد|راجع)\s+(?:من\s+)?(?:هال|هذي|هذا|ال)?\s*(?:الجملة|جملة|المعلومة|معلومة|الكلام|كلام|الجزء|جزء)?[\s.،!]*/, ''); return bare1.length > 3 ? (p ? `عند ${at1}: ${text}` : text) : `الـAI مو متأكد إن ${at1 ?? 'هالكلام'} صحيح. راجعه أنت.`; };
/** الرد كله مرة وحدة: خذه، لا، غيرها */
function wholeBar(v) {
  const n = v.items.length, [it] = v.items, words1 = v.items.filter((x) => x.aid || x.item), moved = words1.filter((x) => x.now !== x.text), en = words1.filter((x) => x.en && x.now === x.text), sec = (k) => S.map.pages[it.page].blocks.find((b) => b.k === k)?.label;
  const say = moved.length === 1 && n === 1 ? [h('small', {}, 'كان'), h('p', {}, moved[0].text)] : moved.length ? [h('b', {}, `تغيّر ${count(moved.length, 'مكان', 'مكانين', 'أماكن')}`)] : [], extra = v.items.flatMap((x) => (x.look ? [x.look.say] : x.fact ? [factSay(x.fact)] : x.add ? [`قسم جديد: ${x.add.title || 'بلا عنوان'}. ${(x.add.items ?? []).map((y) => y.q ?? `${y.value} ${y.label}`).join('، ') || x.add.body || ''}`] : x.order ? [`ترتيب جديد: ${x.order.map(sec).join('، ')}`] : []));
  const odd = [...v.items.flatMap(doubts), ...v.notes.map(because)].slice(0, 3);
  v.bar.replaceChildren(...kids(!!say.length && h('div', { class: 'st-rev-t' }, say), extra.map((t) => h('p', { class: 'st-rev-p' }, t)), !!en.length && h('ul', { class: 'st-rev-en', dir: 'ltr', lang: 'en' }, en.map((x) => h('li', {}, x.en))), odd.map((t) => h('p', { class: 'st-rev-d' }, t)),
    h('div', { class: 'st-rev-f' }, btn('خذه', takeAll, 'main'), btn('لا', () => { v.items.forEach(bare); v.items = []; step2(); }), v.again && btn('غيرها', () => { const f = v.again; v.items.forEach(bare); v.items = []; stop(); f(); })), n > 1 && h('button', { type: 'button', class: 'st-alt', onclick: () => { v.whole = false; step2(); } }, 'وحدة وحدة')));
  const el = [...moved, ...en, ...v.items.filter((x) => x.look)].map(spot).find((e) => e?.getClientRects().length), L = currentLayer(); if (el) { const r = el.getBoundingClientRect(), low = L.win.innerHeight - v.bar.offsetHeight - 24; if (r.top < 60 || r.top > low - 40) L.win.scrollBy(0, r.top - Math.max(70, low * 0.35)); }
}
function sit() { const it = rev?.items[rev.i], el = rev?.tk?.el, t = it && spot(it); if (!el || !t) return; const L = currentLayer(), r = t.getBoundingClientRect(); el.hidden = false; el.style.top = r.bottom + L.win.scrollY + 10 + 'px'; el.style.left = Math.max(r.right + L.win.scrollX, 170) + 'px'; }
async function take(it) {
  if (it.look) { await wearOn(it.look); rev && rev.took++; return; }
  if (it.item) { bare(it); const e = edits().find((x) => firstId(x) === it.item); if (e) await redraft(e, newSet(e, it.f, it.now)); }
  else if (it.aid) { paint(it.aid); await draft({ aid: it.aid, now: it.now, page: it.page, block: it.block, ...(it.en && { en: it.en }) }); }
  else if (it.fact) await draft({ aid: it.fact.aid, t: it.fact.t, now: it.fact.now, was: it.fact.was, page: it.page, block: it.block });
  else if (it.order) await setOrder(it.page, it.order); else await addSection(it.page, it.after, it.add);
  rev && rev.took++;
}
/** «خذه» لشكل: البطاقة في قائمتها والقسم لهم طريقتهم (ترتيب وإخفاء)، والباقي style */
async function wearOn(x) {
  const { n, aid, page, block, el } = x, { o, off, ...now } = x.now;
  if (n === 'b' && 'off' in x.now) await draft({ id: newId(), aid, t: 'item', at: { blocks: true, key: block }, now: { [off ? 'off' : 'on']: block }, was: { [off ? 'on' : 'off']: block }, block, page });
  else if (ownWay(x)) { if (off) dropCard1(el); else if (o) for (let i = 0; i < Math.abs(o); i++) shiftCard(el, Math.sign(o)); }
  else { if ('o' in x.now) now.o = o; if ('off' in x.now) now.off = off; }
  if (now.c) Object.assign(now, withDark(el, now.c)); if (Object.keys(now).length) await restyle({ aid, page, block, ...(/^[bc]:/.test(aid) && { at: {} }) }, now);
}
async function decide(yes) { const v = rev, [it] = v.items.splice(v.i, 1); try { if (yes) await take(it); else bare(it); } catch (e) { toast(why(e)); } step2(); }
async function takeAll() {
  const v = rev, all = v.items; v.items = []; for (const it of all) { if (it.aid) it.old = draftOf(it.aid, 'text'); if (it.look) it.back = !ownWay(it.look) && { old: styleDraft(it.look.aid, it.page)?.now }; try { await take(it); } catch (e) { toast(why(e)); } } if (!v.whole) return step2();
  const back1 = all.filter((x) => x.aid || x.item || x.back); stop(); lookAgain(); toast('انحط. لما يعجبك اضغط «انشر».', back1.length === all.length ? { label: 'رجّعه', run: async () => { for (const x of back1) { if (x.back) { const s = styleDraft(x.look.aid, x.page); if (!s) continue; if (x.back.old) await draft({ ...s, now: x.back.old }); else await undraft(s.id); continue; } const d = x.aid && !x.old && draftOf(x.aid, 'text'); if (d) await undraft(d.id); else await take({ ...x, now: x.text, en: x.old?.en, kids: null }); } } } : {});
}
function stop() { if (!rev) return; tryAll(); rev.items.forEach((x) => same(x) && bare(x)); rev.its.forEach((i) => i.remove()); rev.bar.remove(); document.querySelector('.st-app').classList.remove('reviewing'); rev = null; }

// ---------- الـAI داخل الصفحة: خانة وحدة للشريحة المختارة ----------
const Rec = window.SpeechRecognition ?? window.webkitSpeechRecognition;
let talk = null; // { r, here, said: اللي طلبه وسأله عنه, busy }
/** كلام الشريحة أو الكلمة المختارة. اللي انزاد وما انتشر كلامه من خاناته */
function partsFor(r) {
  const box1 = r.el.closest('[data-add],[data-item]'), e = box1 && newOf(box1); if (!e) { const c = placeCtx(r); return { ...c, parts: fitIn(c.parts) }; }
  const parts = [...box1.querySelectorAll('[data-f]')].filter((x) => x.tagName !== 'IMG' && !['date', 'time', 'link'].includes(x.dataset.f)).map((x) => ({ item: firstId(e), f: x.dataset.f, page: r.page, label: labelOf(x), text: String(newGet(e, x.dataset.f) ?? '') })).filter((p) => /\p{L}/u.test(p.text)).map((p, i) => ({ ...p, n: String(i + 1) }));
  return { page: r.page, block: box1.closest('[data-sb]')?.dataset.sb, parts: fitIn(parts), here: parts.find((p) => p.f === r.field)?.n, sections: [] };
}
/** شكل اللي في الشريحة الحين، عشان «كبّره شوي» و«نزّل الزر تحت الصورة» و«رجّع الزر» تنفهم: { parts, pics, cards, bg, bst, here?, map: رقمه ← مكانه } */
function shapes(r, c) {
  const L = currentLayer(), b = `b:${c.page}:${c.block}`, sec = targets(L, b)[0]; if (!sec || r.item || !canStyle({ aid: b, mine: true, page: c.page, el: sec, block: c.block })) return null;
  const map = { b: { aid: b, el: sec, page: c.page, block: c.block } }, groups = [], kin = [], put = (n, aid, el) => { map[n] = { aid, el, page: c.page, block: c.block }; return look1(target(map[n])); };
  const look1 = (t) => { const s = spots(t), up = s.list[0]?.parentElement, st = Object.fromEntries(Object.entries(nowOf(t)).filter(([k]) => k !== 'd')); let g = up ? groups.indexOf(up) : -1; if (up && g < 0) { g = groups.push(up) - 1; kin.push(s.list); } return { ...(Object.keys(st).length && { st }), ...(s.n > 1 && { pos: { g: String(g + 1), i: s.i, n: s.n } }) }; };
  const px = (el) => Math.round(parseFloat(getCs(hostOf(el, DOM, 'text')).fontSize) * (parseFloat(getCs(hostOf(el, DOM, 'text')).zoom) || 1));
  const parts = c.parts.map((p) => { const el = p.aid && find(p.aid); return el && canStyle({ ...p, mine: true, el }) ? { ...look1(target((map[p.n] = { aid: p.aid, el, page: c.page, block: c.block }))), px: px(el) } : {}; });
  const gone = goneIn(c.block).filter((x) => !c.parts.some((p) => p.aid === x.aid)), more1 = [], pics = [], seen = new Set();
  for (const x of gone) if (!/image|wide|photo|^i:/.test(x.aid)) { const n = String(c.parts.length + more1.length + 1); more1.push({ n, label: 'بند', text: String(valueFor(x.aid, L.idx.byAid.get(x.aid)[0].base, 'text')).slice(0, 300), lock: false, ...put(n, x.aid, x.el) }); }
  for (const u of L.idx.units) { if (u.kind !== 'image' || seen.has(u.aid) || !sec.contains(u.el) || !canStyle({ aid: u.aid, mine: true, page: c.page, el: u.el, block: c.block })) continue; seen.add(u.aid); const n = `i${pics.length + 1}`, w = u.el.getBoundingClientRect().width, { dim, tint, lit } = baseOf(u.el, DOM, 'image'), o = put(n, u.aid, u.el), k = u.el.closest('[data-sc]')?.dataset.sc; pics.push({ n, label: (k && cardName(k, c.page, c.block)) || u.el.alt || 'صورة', ...o, st: { dim, tint, lit, ...o.st }, ...(w && { w: Math.round((w / sec.getBoundingClientRect().width) * 100) }) }); if (r.aid === u.aid) map.here = n; }
  const cards = [], keys = new Set(); for (const e of sec.querySelectorAll('[data-sc]')) { const k = e.dataset.sc, aid = `c:${c.page}:${k}`; if (keys.has(k) || !canStyle({ aid, mine: true, page: c.page, el: e, block: c.block })) continue; keys.add(k); const n = `k${cards.length + 1}`; cards.push({ n, label: cardName(k, c.page, c.block) || 'بطاقة', ...put(n, aid, e) }); }
  // وين كل شي من أعلى القسم، وأي أخ هو داخله في مجموعة مو مجموعته: «نزّل الفقرة تحت الصورة» والصورة في صندوق ثاني
  const top = sec.getBoundingClientRect().top, spotIn = (x) => { const el = map[x.n]?.el; if (!el) return; const q = el.getBoundingClientRect(), into = Object.fromEntries(kin.flatMap((l, g) => { const i = x.pos?.g === String(g + 1) ? -1 : l.findIndex((k) => k !== el && k.contains(el)); return i < 0 ? [] : [[String(g + 1), i]]; })); if (q.height) x.y = [Math.round(q.top - top), Math.round(q.bottom - top)]; if (Object.keys(into).length) x.in = into; };
  c.parts.forEach((p, i) => { const x = { ...parts[i], n: p.n }; spotIn(x); const { n, ...rest } = x; parts[i] = rest; }); [...more1, ...pics, ...cards].forEach(spotIn);
  const own = styleOf(b, c.page) ?? {}; return { parts, more: more1, pics: pics.slice(0, 60), cards: cards.slice(0, 60), bg: own.bg ?? null, bst: { ...(own.s && { s: own.s }), ...(own.a && { a: own.a }), ...(sec.dataset.stOff && { off: 1 }) }, map };
}
const getCs = (e) => e.ownerDocument.defaultView.getComputedStyle(e);
const fitIn = (parts) => { let n = 0; return parts.filter((p) => (n += p.text.length) <= 7500); }; // حد الخادم
const bald = (c) => { const P = S.map.pages[c.page], set = new Set([...(P?.noEn ?? []), ...(P?.oldEn ?? [])].map(norm)); return P?.en !== false && c.parts.some((p) => p.aid && set.has(norm(p.text))); };
const full = () => { const f = keep.get('ai-full'); return f && f > Date.now(); };
const quiet = h('p', { class: 'st-ask-q', role: 'status' }), field = h('textarea', { class: 'st-in', rows: 1, maxlength: 500, 'aria-label': 'قل للـAI وش تبي', placeholder: 'قل وش تبي…' }), chips = h('div', { class: 'st-ask-c' });
const go1 = h('button', { type: 'submit', class: 'st-ask-b', 'aria-label': 'أرسل' }, icon('up')), ear = h('button', { type: 'button', class: 'st-ask-b', 'aria-label': 'قلها بصوتك', onclick: () => hear() }, icon('mic'));
const ask = h('form', { class: 'st-ask', hidden: true, onsubmit: (e) => { e.preventDefault(); const t = field.value.trim(); if (!t) return; if (half(t)) { quiet.replaceChildren('كمّل الجملة أول.'); field.focus({ preventScroll: true }); return field.setSelectionRange(field.value.length, field.value.length); } run('ask', t); } }, quiet, h('div', { class: 'st-ask-r' }, h('div', { class: 'st-ask-i' }, field, Rec ? ear : '', go1), h('button', { type: 'button', class: 'st-x', 'aria-label': 'إغلاق', onclick: () => (talk?.r.t === 'block' ? deselect() : shut()) }, icon('x'))), chips);
field.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); ask.requestSubmit(); } }); field.addEventListener('input', (e) => { if (!e.isTrusted) { start1 = /\s$/.test(field.value) ? field.value.trim() : ''; if (talk) talk.said = ''; quiet.replaceChildren(); } else if (quiet.textContent === 'كمّل الجملة أول.' && !half(field.value.trim())) quiet.replaceChildren(); tidy1(); });
// جملة جاهزة من «المراحل» تبدأها له وهو يكمّلها («غيّر التاريخ إلى …»): ما تنرسل ناقصة. والجديدة تاخذ مكان اللي قبلها
let start1 = ''; const half = (t) => t === start1 || /(^|\s)(إلى|الى|كلمة|بدل|عن|على|في|من|مع|مثل|زي|بـ|لـ)$|:$/.test(t);
// الجوال: سطر واحد فوق الشريط، والأزرار الجاهزة تطلع مع الكيبورد. ما نربطها بالتركيز نفسه، لأن سفاري يشيله قبل ما توصل الضغطة للزر
field.addEventListener('focus', () => ask.classList.add('open')); field.addEventListener('blur', () => setTimeout(() => { if (!talk?.busy && document.activeElement !== field) ask.classList.remove('open'); }, 300));
const tidy1 = () => { const has = !!field.value.trim(); go1.hidden = !!Rec && !has; ear.hidden = has && !rec1; };
function shut() { stopHear(); talk = null; ask.hidden = true; document.querySelector('.st-line').classList.remove('asking'); }
/** الخانة للمكان r. focus: جا من زر «للـAI» على كلمة */
function openAsk(r, focus) {
  if (!S.ai || S.frozen || r.locked || !r.mine) return false; const c = partsFor(r); if (!c.parts.some((p) => !p.lock)) return false; const line = document.querySelector('.st-line'); if (ask.parentNode !== line) line.prepend(ask);
  talk = { r, said: '' }; quiet.replaceChildren(); ask.hidden = false; line.classList.add('asking'); field.value = ''; field.placeholder = r.t === 'text' ? 'وش تبي في هالكلام؟' : 'قل وش تبي…'; ask.classList.remove('full'); busy1(false, c); if (full()) spent(); if (focus) field.focus({ preventScroll: true }); return true;
}
/** ثلاثة بالكثير، حسب كلام الشريحة */
function ready(c = partsFor(talk.r)) {
  const only = c.here && c.parts.find((p) => p.n === c.here), long = only ? only.text.length > 60 : c.parts.some((p) => p.text.length > 90);
  const list = [['fix', 'صحّح الإملاء'], bald(c) ? ['en', 'اكتب الإنجليزي'] : long ? ['short', 'اختصرها'] : null, ['check', 'وش ناقصها؟']].filter(Boolean); chips.replaceChildren(...list.map(([t, l]) => h('button', { type: 'button', class: 'st-chip', 'data-ai': t, onclick: () => run(t) }, l)));
}
function busy1(v, c) { if (!talk) return; talk.busy = v; ask.classList.toggle('busy', v); field.disabled = v; go1.disabled = v; if (v) { chips.replaceChildren(h('p', { class: 'st-ask-w', role: 'status' }, h('i', { 'aria-hidden': 'true' }), 'يشتغل عليها…')); } else { ready(c); if (document.activeElement !== field) ask.classList.remove('open'); } tidy1(); }
const mine1 = (r) => h('button', { type: 'button', class: 'st-alt', onclick: () => aiSheet(r) }, 'انسخها للذكاء حقك');
function spent(w) { const r = talk.r; quiet.replaceChildren(w === 'me' ? 'خلصت طلباتك من الـAI اليوم، وترجع بكرة. ' : 'خلص رصيد الـAI اليوم، ويرجع بكرة. ', r.item ? '' : mine1(r)); ask.classList.add('full'); }
const NONE = { fix: 'ما لقيت غلط إملائي. هذا اللي أقدر أشوفه، واقراها أنت مرة.', short: 'ما لقيت شي ينختصر.', ask: 'ما ضبطت. قلها بطريقة ثانية.' };
const LEFT = { number: 'الـAI زاد رقم ما كتبته أنت، فما أخذته. جرّب مرة ثانية.', much: 'غيّر كلامك أكثر من الإملاء، فما أخذته. جرّب مرة ثانية.', long: 'ما قدرت أقصّرها أكثر بلا ما يضيع معناها. قل لي وش أهم شي فيها، وأكتبها لك من جديد.', same: 'رجّع لي نفس الكلام، فما غيّرت شي. قلها بطريقة ثانية.', lock: 'هذا قلت «لا تلمسه»، فخليته.' }; // اللي الخادم ما أخذه
async function run(task, text, back) {
  const t = talk; if (!t || t.busy) return; stopHear(); const r = selected() ?? t.r, c = partsFor(r), now = back ?? (t.said ? `${t.said}\nجوابي: ${text}` : text ?? ''), from = S.page; quiet.replaceChildren(); busy1(true);
  const sh = task === 'ask' ? shapes(r, c) : null; c.map = sh?.map;
  const body = { page: c.page, task, parts: [...c.parts.map(({ n, label, text: x, lock }, i) => ({ n, label, text: x, lock: !!lock, ...sh?.parts[i] })), ...(sh?.more ?? [])], ...(sh && { pics: sh.pics, cards: sh.cards, bg: sh.bg, bst: sh.bst }), ...((sh?.map.here ?? (r.t !== 'block' && c.here)) && { here: sh?.map.here ?? c.here }), ...(task === 'ask' && { ask: now.slice(-590) }), ...(c.sections.length && { sections: c.sections.map((s) => s.label), spot: c.sections.findIndex((s) => s.k === c.block) + 1 }), ...(!r.item && { facts: factsOf(r) }) };
  let j; try { j = await api('ai', body); } catch (e) { if (talk !== t) return; busy1(false); if (e.error === 'ai-off') { S.ai = false; shut(); emit('select', selected() ?? r); return aiSheet(r); } if (e.error === 'ai-full') { keep.set('ai-full', e.at ? +new Date(e.at) : Date.now() + 36e5); return spent(e.why); } quiet.replaceChildren(...(['ai-busy', 'slow'].includes(e.error) ? ['لحظة، باقي يخلص اللي قبله.'] : ['net', 'frozen', 'perm'].includes(e.error) ? [why(e)] : ['الـAI ما رد. جرّب مرة ثانية، أو ', r.item ? 'بعد شوي.' : mine1(r)])); field.value ||= text ?? ''; return tidy1(); }
  if (talk !== t || S.page !== from) return; field.value = ''; busy1(false);
  if (task === 'check') return lacks(c, j);
  if (j.ask && j.choose?.length) { quiet.replaceChildren(j.ask, h('span', { class: 'st-pick1' }, j.choose.map((x) => h('button', { type: 'button', class: 'st-chip', onclick: () => review({ ...c, kind: 'in' }, { edits: [], add: [], left: [], notes: j.notes, styles: x.styles }, true) }, x.label)))); t.said = ''; return tidy1(); }
  if (j.ask) { t.said = `${t.said ? now : `طلبي: ${now}`}\nسألتني: ${j.ask}`; quiet.replaceChildren(j.ask); field.placeholder = 'اكتب جوابك…'; return field.focus({ preventScroll: true }); }
  if (!j.edits.length && !j.order && !j.add?.length && !j.facts?.length && !j.styles?.length) { const w = Object.keys(LEFT).find((k) => j.left?.some((x) => x.why === k)); quiet.replaceChildren(j.notes?.map((x) => x.text).join(' ') || LEFT[w] || (j.none || j.left?.some((x) => x.why === 'same') ? NONE[task] ?? NONE.ask : 'ما ضبطت. قلها بطريقة ثانية.')); t.said = ''; if (j.go?.what === 'plus') openPlus(j.go, c); return; }
  const was = j.edits.map((e) => e.en && e.now === c.parts.find((p) => p.n === e.n)?.text ? e.en : e.now).join(' / ').slice(0, 220), want = { ask: now, short: 'اختصرها', en: 'اكتب إنجليزي هالأجزاء، والعربي خله مثل ما هو', fix: 'صحّح الإملاء' }[task].slice(0, 330);
  review({ ...c, kind: 'in' }, j, j.today == null ? true : async () => { await open2(r); run('ask', null, `${want}\nما عجبه هذا: «${was}». أعطه صياغة ثانية.`); }); // today فاضي: انفهم بلا ذكاء، فما فيه «غيرها»
}
/** شي جديد («زد سؤال»، «اكتب خبر»): تنفتح «+» وكلامه داخلها */
async function openPlus({ kind, text }, c) {
  const cards = kind !== 'section' && kind !== 'faq' && hasCards(kind); if (!cards && (!c.block || S.page !== c.page)) return; if (cards) { if (!(await newCard(kind, text))) return; } else { deselect(); putIn(c.page, c.block, text); openAdd(c.block); }
  if (text) toast(kind === 'faq' ? 'كلامك داخلها. اكتب جواب كل سؤال تحته.' : 'كلامك داخلها. كمّله، ثم حطه.');
}
/** يرجع للمكان نفسه بعد «غيرها» */
async function open2(r) { const el = r.item ? newEl({ item: r.item, f: r.field }) ?? currentLayer().doc.querySelector(`[data-item="${r.item}"],[data-add="${r.item}"]`) : r.el.isConnected ? r.el : find(r.aid); const now = selected(); if (now?.el !== el) select(r.t === 'block' ? { ...r, el } : r.item ? el : r.aid); openAsk(selected() ?? r); }
/** «وش ناقصها؟»: الناقص بس، وكل سطر يودّي لمكانه. وما نقول عن شي إنه خلص */
function lacks(c, j) {
  const list = [...j.edits.map((e) => ({ p: c.parts.find((p) => p.n === e.n), text: e.now })), ...(j.notes ?? []).map((x) => ({ p: c.parts.find((p) => p.n === x.n), text: x.text }))]; if (!list.length) { quiet.replaceChildren('هذا اللي أقدر أشوفه من الكلام، والباقي مرّ عليه بنفسك.'); return; }
  const s = sheet({ title: 'وش ناقصها؟', body: h('div', { class: 'st-cards' }, h('div', { class: 'st-list' }, list.map(({ p, text }) => { const m = text.match(/^([^:]{3,18}):\s*(.+)$/s), body = [m && h('small', {}, m[1]), h('b', {}, m ? m[2] : text), p && h('small', {}, `«${cut(p.text, 50)}»`)].filter(Boolean); return p ? h('button', { type: 'button', class: 'st-item', onclick: () => { s.close(); const el = spot(p); if (el) { reveal(el); select(p.item ? el : p.aid); } } }, body) : h('div', { class: 'st-item' }, body); })), h('p', { class: 'st-last' }, LAST)) });
}
// المايك
let rec1 = null; function stopHear() { if (rec1) { const x = rec1; rec1 = null; x.stop(); ear.classList.remove('rec'); tidy1(); } }
function hear() {
  if (rec1) return stopHear(); const m = (rec1 = new Rec()); m.lang = 'ar-SA'; m.continuous = true; m.interimResults = false; ear.classList.add('rec');
  m.onresult = (e) => { for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) field.value = `${field.value} ${e.results[i][0].transcript}`.trim(); tidy1(); };
  m.onerror = (e) => { if (/not-allowed/.test(e.error)) toast('اسمح للمايك من إعدادات المتصفح، وجرّب مرة ثانية.'); else if (!/aborted|no-speech/.test(e.error)) toast('ما سمعتك. جرّب مرة ثانية.'); }; m.onend = () => { if (rec1 === m) { rec1 = null; ear.classList.remove('rec'); tidy1(); } }; try { m.start(); } catch { stopHear(); }
}

// ---------- «ملف القسم»: كل صفحاته بكلامها، والفحص الأول (40، 6، 7) ----------
async function deptParts(pages) {
  const out = []; for (const [i, page] of pages.entries()) { const d = await pageDoc(page), L = d.idx ? { ...d, page } : d; out.push({ page, title: nameOf(page), q: S.pages[page]?.q, sections: S.map.pages[page].blocks?.map((b) => b.label), parts: textParts(L.doc.querySelector('#main'), L, page, `${i + 1}.`) }); } return out;
}
const save = (name, text) => { const a = h('a', { href: URL.createObjectURL(new Blob(['\ufeff' + text], { type: 'text/plain;charset=utf-8' })), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
export const saveFile = save;
function bigWork() {
  const wrap = h('div', { class: 'st-list' }), s = sheet({ title: 'ملف القسم', body: wrap }), all = S.dept === 'all' ? [S.page] : allMine(), ready = deptParts(all); ready.catch(() => {}); // يتجهّز من أول ما ينفتح اللوح، فالضغطة تنسخ على طول
  const pick = (check, title) => {
    const go1 = btn('يجهّز…', () => {}, 'main'), get = btn('نزّله ملف', () => {}); go1.disabled = get.disabled = true; const hold = h('div'), full1 = ready.then((pages) => fullFile({ dept: DEPTS[S.dept].name, pages, check }));
    wrap.className = 'st-cards'; wrap.replaceChildren(h('p', { class: 'st-why' }, check ? 'الـAI يمر على صفحاتك ويقول لك اللي يبي له نظرة، وليش. اللي يلقاه يطلع علامات على الصفحة.' : 'كل صفحاتك بكلامها، والـAI يمشي معك شي شي.'), step(1, title, h('div', { class: 'st-acts' }, go1, get), openAi()), step(2, 'الصق الرد', hold));
    copyWhen(full1, 'انتسخ. الصقه في الذكاء حقك.').catch(() => {});
    Promise.all([ready, full1]).then(([pages, text]) => { const ctx = { kind: check ? 'check' : 'full', page: S.page, parts: pages.flatMap((p) => p.parts), sections: [] };
      remember(ctx); go1.disabled = get.disabled = false; go1.textContent = 'انسخه مرة ثانية'; go1.onclick = () => { remember(ctx); copy(text); }; get.onclick = () => { remember(ctx); save('صفحاتي.txt', text); };
      hold.replaceWith(pasteBox(ctx, check && { onmarks: (es) => found(ctx, es, 'check') })); }, (e) => { go1.textContent = why(e); });
  };
  wrap.append(h('button', { type: 'button', class: 'st-item', onclick: () => pick(true, 'انتسخ. الصقه في الذكاء حقك') }, h('b', {}, 'افحص صفحاتي'), h('small', {}, 'يقول اللي يبي له نظرة، وما يغيّر شي')), h('button', { type: 'button', class: 'st-item', onclick: () => pick(false, 'انتسخ. الصقه في الذكاء حقك') }, h('b', {}, 'انسخ كلام صفحاتي'), h('small', {}, 'تلصقه في الذكاء حقك، وتشتغل معه')), h('button', { type: 'button', class: 'st-item', onclick: () => { const el = currentLayer().doc.querySelector('#main [data-sb]'), r = selected() ?? { aid: `b:${S.page}:${el.dataset.sb}`, el, page: S.page, block: el.dataset.sb }; inspire(r); } }, h('b', {}, 'أفكار من مواقع ثانية'), h('small', {}, 'وش تدوّر فيها، ووين')));
  return s;
}

// ---------- اللي لقاه الـAI يصير علامات عند صاحب الصفحة بس (ما ينرسل لأحد) ----------
const seen = () => (keep.get('found') ?? []).filter((x) => x.who === S.me.id);
function found(ctx, edits, kind, by) {
  const add = edits.map((e) => { const p = ctx.parts.find((x) => x.n === e.n); return { id: `ai:${kind}:${p.aid}`, who: S.me.id, aid: p.aid, page: p.page, text: e.now, by, h: hash(p.text) }; });
  keep.set('found', [...(keep.get('found') ?? []).filter((x) => !add.some((a) => a.id === x.id)), ...add].slice(-80)); closeSheet(); drawFound();
  toast(`طلعت ${count(add.length, 'علامة', 'علامتين', 'علامات')} على الصفحة.`); const first = add.find((a) => a.page === S.page) ?? add[0]; go(first.page, first.aid);
}
const gone = (id, close) => { keep.set('found', (keep.get('found') ?? []).filter((x) => x.id !== id)); close(); drawFound(); };
function drawFound() {
  const L = currentLayer(), text = new Map(L ? unitsIn(L.doc.querySelector('#main'), L).map((u) => [u.aid, hash(u.text)]) : []);
  setMarks('ai', seen().filter((x) => x.page !== S.page || text.get(x.aid) === x.h).map((x) => ({ id: x.id, aid: x.aid, site: true, face: x.by ? '؟' : '!', q: x.by ? `${x.by} ضاع هنا. هل فيها مشكلة؟` : 'الـAI وقف هنا. هل فيها مشكلة؟', why: x.text, acts: [
    { label: 'إيه', kind: 'main', run: async (close) => { close(); await go(x.page, x.aid); select(x.aid); } }, { label: 'لا، خلها', run: (close) => gone(x.id, close) }] })));
}
/** الزائر التمثيلي (50): يناديه زر «خل أحد يشوفها» */
export function visit(kind) {
  const L = currentLayer(), parts = textParts(L.doc.querySelector('#main'), L, S.page), ctx = { kind: 'visit', page: S.page, parts, sections: [] }, name = VISITORS[kind][0];
  const text = visitPrompt({ page: nameOf(S.page), parts, who: kind }), get = () => { remember(ctx); copy(text); };
  sheet({ title: `الـAI كأنه ${name}`, body: kids(step(1, 'انسخ الصفحة', h('p', { class: 'st-why' }, 'الـAI يمشيها بعيونه ويقول لك وين ضاع.'), btn('انسخ للـAI', get, 'main'), openAi()), step(2, 'الصق الرد', pasteBox(ctx, { onmarks: (es) => found(ctx, es, 'visit-' + kind, `الـAI كأنه ${name}`) }))) });
}

// ---------- الغلط بضغطة (16) ----------
/** لوح «ما نزل»: بلا أي كلام تقني، والسبب يروح للـAI */
export function failed({ page = S.page, reason, drafts }) {
  const list = (drafts ?? mineDrafts().filter((d) => d.page === page)).filter((d) => d.t === 'text' && typeof d.now === 'string'), parts = list.map((d, i) => ({ n: String(i + 1), aid: d.aid, block: d.block, page: d.page, label: '', text: d.now }));
  const ctx = { kind: 'fail', page, parts, sections: [] }, text = failPrompt({ page: nameOf(page), why: String(reason ?? '').slice(0, 1500), parts });
  sheet({ title: 'ما نزل التعديل', body: kids(h('p', {}, 'شغلك محفوظ وما ضاع شي.'), step(1, 'خل الـAI يصلّحه', btn('انسخ السبب للـAI', () => { remember(ctx); copy(text); }, 'main'), openAi()), step(2, 'الصق الرد', pasteBox(ctx))) });
}
function english({ page, texts }) {
  const want = new Set(texts.map(norm)), L = currentLayer(), parts = textParts(L.doc.querySelector('#main'), L, page).filter((p) => want.has(norm(p.text))).slice(0, MAX).map((p, i) => ({ ...p, n: String(i + 1), lock: false }));
  if (!parts.length) { toast('هذي يكتبها المسؤول عن الموقع.'); return; }
  const ctx = { kind: 'en', page, parts, sections: [] }; remember(ctx); copy(englishPrompt({ page: nameOf(page), parts }));
  sheet({ title: 'الإنجليزي', body: kids(step(1, 'الصقه في الـAI حقك', h('p', { class: 'st-why' }, `انتسخ ${count(parts.length, 'مكان', 'مكانين', 'أماكن')}.`), openAi()), step(2, 'الصق الرد', pasteBox(ctx))) });
}

export function start() {
  addButton('bar', { id: 'ai', label: 'للـAI', order: 12.95, when: (r) => r.mine && (!r.item || (S.ai && r.t === 'text')) && !r.locked && (r.t !== 'image' || (S.ai && canStyle(r))) && !r.auto, run: (r) => { if (!openAsk(r, true) && !r.item) aiSheet(r); } });
  on('select', (r) => { shut(); if (r.t === 'block') openAsk(r); }); on('deselect', shut);
  addButton('more', { id: 'seo', group: 'page', label: 'شكل الصفحة في قوقل', hint: 'العنوان والوصف اللي يشوفهم اللي يدوّر', order: 70, run: () => googleSheet() });
  addButton('more', { id: 'aifile', group: 'page', label: 'ملف القسم', hint: 'كل كلام صفحاتك، تنسخه للذكاء حقك', order: 30, run: bigWork });
  on('ai:want', ({ r, want }) => aiSheet(r, false, want)); // سطر من «المطلوب منكم» ما له مكان معروف (needs.js)
  on('ai:english', english); on('ai:google', (p) => (p && p !== S.page ? go(p).then(() => googleSheet(p)) : googleSheet())); on('place', sit); on('page', () => { drawFound(); }); on('drafts', () => drawFound());
  on('leave', () => { if (rev && !rev.moving) stop(); });
  on('open', () => { const c = sent(); if (c && c.kind !== 'check' && c.kind !== 'visit') toast('عندك رد من الـAI؟', { label: 'الصقه', run: () => sheet({ title: 'الصق رد الـAI', body: pasteBox(c) }) }); });
  // الخادم رفض التعديل أو البناء ما مشى: نفس الزر
  on('refused', ({ edit, error }) => setTimeout(() => toast(why(error), { label: 'انسخ السبب للـAI', run: () => failed({ page: edit.page, reason: error.error, drafts: [edit] }) })));
  const told = new Set(keep.get('told') ?? []); let opened = false;
  const fell = () => { const b = opened && S.batches.find((x) => x.by === S.me.id && x.state === 'fail' && !told.has(x.id)); if (!b) return; told.add(b.id); keep.set('told', [...told].slice(-30)); failed({ page: b.page, reason: b.why }); };
  on('state', fell); on('open', () => { opened = true; fell(); }); // بعد ما تنفتح أول صفحة، لأن فتحها يقفل أي لوح
}
