// قلب صفحة الشغل («صفحاتي»): الحالة، والاتصال بالخادم، والصفحة الحقيقية داخل الإطار، ورسم المسودات فوقها، واختيار المكان.
// ما يشتغل شي هنا وقت الاستيراد: studio.astro ينادي start(). الواجهة لباقي الملفات مشروحة في آخر تعليق كل دالة.
import { DEPTS, SYSTEM, deptOfPage, canPage, canFile } from '../../lib/studio-depts.js';
import { aid as A, norm, words, parseAid, srcKey } from '../../lib/studio-aid.js';
import { MONTHS } from '../../lib/en-key.js';
import { index as scan, FRAME_CSS, LOOK_CSS, showText, showImage, showPos, showLink, restore } from './page.js';

export const S = {
  me: null, dept: null, page: null, map: null, en: {}, token: null,
  drafts: [], live: [], locks: [], notes: [], asks: {}, members: [], batches: [], friends: [], holds: [], ask: [], rules: {}, with: [], key: null, pages: {},
  rule: 'direct', since: null, frozen: false, demo: false, canPublish: true,
};
const $ = (q, r = document) => r.querySelector(q);
/** عنصر جديد: h('button', { class, text, onclick }, ...أبناء). النص دايمًا textContent */
export function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'text') e.textContent = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k in e && !/^(class|style|list|for|form|width|height|dir)$/.test(k) && typeof v !== 'string') e[k] = v;
    else if (k === 'value') e.value = v; else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat().filter((x) => x !== undefined && x !== null && x !== false)); return e;
}
export const newId = (p = 'e') => p + [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, '0')).join('');
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const wide = () => matchMedia('(min-width: 900px)').matches;
// تفضيلات هذا الجهاز بس (وين وقف، شاف التلميحات). التخزين ممكن يكون مقفول، فما يوقف شي
export const keep = { get(k) { try { return JSON.parse(localStorage.getItem('fic-studio-' + k)); } catch { return null; } }, set(k, v) { try { v === null ? localStorage.removeItem('fic-studio-' + k) : localStorage.setItem('fic-studio-' + k, JSON.stringify(v)); } catch {} } };

// ---------- الأحداث ----------
const subs = {};
/** on('page'|'select'|'deselect'|'drafts'|'state'|'ready'|'edit'|'typing'|'edited'|'locked'|'place'|'socket:<k>', fn) */
export function on(event, fn) { (subs[event] ??= new Set()).add(fn); return () => subs[event].delete(fn); }
export function emit(event, data) { for (const fn of subs[event] ?? []) { try { fn(data); } catch (e) { console.error(e); } } }

/** فيه أحد يسمع هذا الحدث؟ */
export const has = (event) => !!subs[event]?.size;

// ---------- الخادم ----------
export async function api(path, body) {
  const blob = body instanceof Blob; let r;
  try {
    r = await fetch('/api/studio/' + path, {
      method: body === undefined ? 'GET' : 'POST', cache: 'no-store',
      headers: { ...(S.token && { authorization: 'Bearer ' + S.token }), ...(body !== undefined && { 'content-type': blob ? body.type : 'application/json' }) },
      body: body === undefined ? undefined : blob ? body : JSON.stringify(body),
    });
  } catch { throw Object.assign(new Error('net'), { status: 0, error: 'net' }); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || String(r.status)), j, { status: r.status });
  return j;
}
const WHY = {
  net: 'النت مقطوع. شغلك محفوظ في جهازك، وينرسل لحاله لما يرجع.', slow: 'لحظة، فيه ضغط. جرّب بعد دقيقة.', locked: 'هذا اعتمده قائدك ومقفول.', frozen: 'التعديل موقوف الحين قبل الإطلاق.', perm: 'هذا مو من صفحات قسمك.', full: 'وصلت الحد. انشر اللي عندك أول.', big: 'الصورة كبيرة مرة. جرّب غيرها.', type: 'هذي مو صورة أقدر أفتحها.',
  long: 'الكلام أطول من مكانه.', short: 'الكلام أقصر من اللازم.', empty: 'ما ينفع يبقى فاضي.', link: 'الرابط مو صحيح. انسخه كامل من المتصفح.', page: 'هذي الصفحة ما هي موجودة في الموقع.', date: 'التاريخ مو صحيح.', number: 'اكتب رقم بس.', consent: 'باقي موافقة أصحاب الصور.', gaps: 'باقي كلام بين قوسين [ ] تكمّله.',
};
/** كلام بسيط لأي خطأ من api */
export const why = (e) => WHY[e?.error === 'field' ? e.why ?? e.field : e?.error] ?? (e?.status === 401 ? 'رابطك ما عاد يشتغل. اطلب واحد جديد من قائدك.' : 'ما مشت. جرّب مرة ثانية.');

// ---------- الواجهة الصغيرة: تنبيه، ولوح ----------
let toastT = 0;
/** toast('نص', { label, run, ms }) تنبيه قصير فوق الشريط، ومعه زر لو لزم */
export function toast(text, { label, run, ms } = {}) {
  const t = $('.st-toast'); const top = sheets.at(-1)?.el, box = top?.open && top.matches(':modal') ? top : $('.st-app');
  if (t.parentNode !== box) box.append(t);
  clearTimeout(toastT); t.replaceChildren(h('span', { text }), label ? h('button', { type: 'button', class: 'st-toast-b', text: label, onclick: () => { hide(); run?.(); } }) : '');
  const hide = () => t.classList.remove('on');
  t.classList.add('on'); toastT = setTimeout(hide, ms ?? (label ? 8000 : 3600));
}
// زر الرجوع حق الجوال يقفل اللي فوق بس (لوح أو وضع الترتيب)، وما يطلّعه من الصفحة. خطوة وحدة في السجل تكفي الكل
const ups = []; let spot = 0, armed = false;
const arm = () => { if (!armed) { history.pushState({ st: ++spot }, ''); armed = true; } };
/** backable(close): زر الرجوع ينادي close لين تنادي الدالة اللي ترجع */
export function backable(close) { const u = { close }; ups.push(u); arm(); return () => { const i = ups.indexOf(u); if (i >= 0) ups.splice(i, 1); }; }
function wireBack() {
  spot = history.state?.st ?? 0;
  addEventListener('popstate', (e) => {
    const n = e.state?.st ?? 0, was = spot; if (/[#&]k=/.test(location.hash) || n === was) return; spot = n; if (n > was) { armed = true; return; } armed = false;
    if (ups.length) { ups.at(-1).close(); if (ups.length) arm(); return; }
    history.back(); setTimeout(() => { if (layer && frameEl().contentDocument !== layer.doc) { const p = S.page; S.page = null; go(p, null, { y: layer.win?.scrollY }); } }, 700); // ما فيه شي مفتوح: يطلع. ولو ما فيه قبلها شي، الصفحة تبقى على اللي هو فيها
  });
}

// الألواح فوق بعض: لوح الصورة يجي فوق «خبر جديد» وما يمسحه
const sheets = [], topSheet = () => sheets.at(-1);
const WORDS = 'textarea,select,input:not([type=search],[type=file])', fieldsIn = (el) => [...el.querySelectorAll(WORDS)], box01 = (x) => /^(checkbox|radio)$/.test(x.type);
const formKey = (k) => `f:${S.me?.id}:${k}`;
/** اللي كتبه في لوح وما حفظه: kept(key) يرجّعه، وkept(key, null) ينساه */
export function kept(key, v) { if (v !== undefined) return keep.set(formKey(key), v === null ? null : { at: Date.now(), v }); const o = keep.get(formKey(key)); return o && Date.now() - o.at < 7 * 864e5 ? o.v : null; }
/** sheet({ title, body, actions:[{label,run,kind:'main'|'quiet'|'warn'}], onclose, over, key, snap }) ← { close(), el }. من تحت على الجوال، وجنب على اللابتوب. run لو رجّعت false يبقى مفتوح.
    over: يجي فوق اللوح المفتوح وما يقفله. key: اللي يكتبه يبقى له لو انقفل بلا حفظ (snap ترجّعه بشكل خاص، وإلا الخانات بترتيبها). onopen: كل مرة يبان */
export function sheet({ title, body, actions = [], onclose, onopen, cls, over, key, snap }) {
  if (!over) for (const s of [...sheets].reverse()) s.close();
  const id = newId('s'), from = S.page; let back = null, off = null, dirty = false;
  const wrap = h('div', { class: 'st-sheet-b' });
  if (typeof body === 'string') wrap.innerHTML = body; else if (body) wrap.append(...[body].flat());
  const foot = h('div', { class: 'st-sheet-f' }, actions.map((a) => h('button', { type: 'button', class: `st-btn ${a.kind ?? 'quiet'}`, text: a.label, onclick: async (e) => {
    const b = e.currentTarget; b.disabled = true;
    try { if (await a.run?.(me) !== false) { if (key) kept(key, null); dirty = false; me.close(); } } catch (x) { if (!x?.error) console.error(x); toast(why(x)); } finally { b.disabled = false; }
  } })));
  const el = h('dialog', { class: 'st-sheet ' + (cls ?? ''), 'aria-labelledby': id },
    h('header', { class: 'st-sheet-h' }, h('h2', { id, text: title ?? '', tabindex: '-1' }), h('button', { type: 'button', class: 'st-x', 'aria-label': 'إغلاق', onclick: () => me.leave() }, icon('x'))), wrap, actions.length ? foot : '');
  const open = () => {
    back = document.activeElement; onopen?.(); $('.st-app').append(el); wide() && !/\bfull\b/.test(cls ?? '') ? el.show() : el.showModal(); sheets.push(me); off = backable(me.leave);
    ($('[autofocus]', el) ?? $('h2', el)).focus({ preventScroll: true });
  };
  const note = () => { dirty = true; if (key) kept(key, snap ? snap() : fieldsIn(el).map((x) => (box01(x) ? x.checked : x.value))); };
  const me = {
    el, note,
    close() {
      const i = sheets.indexOf(me); if (i < 0) return; const last = i === sheets.length - 1; sheets.splice(i, 1); off?.(); const t = $('.st-toast'); if (el.contains(t)) (topSheet()?.el.matches(':modal') ? topSheet().el : $('.st-app')).append(t);
      el.close(); el.remove(); onclose?.(); if (last && back?.isConnected && back !== document.body) back.focus?.({ preventScroll: true });
    },
    /** قفله هو بلا حفظ (✕، أو برّا اللوح، أو زر الرجوع): اللي كتبه يبقى */
    leave() { const had = dirty; me.close(); if (had && (!onclose || onopen)) toast('ما انحفظ للحين، وكلامك باقي.', { label: 'كمّله', run: async () => { if (from && S.page !== from) await go(from); if (!sheets.includes(me)) { if (!over) for (const s of [...sheets].reverse()) s.close(); open(); } } }); },
  };
  for (const k of ['input', 'change']) el.addEventListener(k, (e) => { if (e.target.matches?.(WORDS) && !(box01(e.target) && !key)) note(); });
  el.addEventListener('close', () => { if (sheets.includes(me)) me.leave(); }); // المتصفح قفله بنفسه
  el.addEventListener('cancel', (e) => { e.preventDefault(); if (e.target === el) me.leave(); });
  let down = null; el.addEventListener('pointerdown', (e) => { down = e.target; });
  el.addEventListener('click', (e) => { if (e.target === el && down === el && el.matches(':modal')) me.leave(); }); // الضغط برّا اللوح. تحديد كلام يبدأ داخله وينتهي برّا ما ينحسب
  el.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); me.leave(); } });
  if (key && !snap) { const old = kept(key), fs = fieldsIn(el); if (Array.isArray(old) && old.length === fs.length) { fs.forEach((x, i) => { if (box01(x)) x.checked = old[i]; else x.value = old[i]; x.dispatchEvent(new Event('input')); }); dirty = true; } }
  open(); return me;
}
export const closeSheet = () => { for (const s of [...sheets].reverse()) s.close(); };
const ICON = {
  x: 'M6 6l12 12M18 6L6 18', up: 'M12 19V5M6 11l6-6 6 6', down: 'M12 5v14M6 13l6 6 6-6', back: 'M9 6l6 6-6 6', undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3', plus: 'M12 5v14M5 12h14', drag: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01',
  mic: 'M12 3.5A2.5 2.5 0 0 0 9.5 6v5a2.5 2.5 0 0 0 5 0V6A2.5 2.5 0 0 0 12 3.5zM6 11a6 6 0 0 0 12 0M12 17v3.5M9 20.5h6', check: 'M4.5 12.5l5 5 10-11', search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4',
};
export function icon(name) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'ico'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', ICON[name] ?? name); s.append(p); return s; }

// ---------- الأزرار: سطر العنصر، و«المزيد»، وفوق الصفحة ----------
const buttons = { bar: [], more: [], page: [] };
/** addButton('bar'|'more'|'page', { id, label: نص أو دالة, order, at?(r) ترتيبه لهالمكان, when?(r), run(r), el? }). bar: سطر المكان المختار، وr هو resolve حقه */
/** يضغط زر من «المزيد» برقمه، بلا ما يفتحها */
export const runMore = (id) => buttons.more.find((b) => b.id === id && (!b.when || b.when()))?.run?.();
export function addButton(where, b) { const list = buttons[where], i = list.findIndex((x) => x.id === b.id); i < 0 ? list.push(b) : list.splice(i, 1, b); list.sort((x, y) => (x.order ?? 50) - (y.order ?? 50)); if (where === 'page') drawPageRow(); if (where === 'bar' && sel) drawLine(); return () => { const k = list.indexOf(b); if (k >= 0) list.splice(k, 1); }; }
const make = (b, cls, r) => b.el ? (typeof b.el === 'function' ? b.el(r) : b.el) : h('button', { type: 'button', class: cls, 'data-id': b.id, 'aria-disabled': b.off?.(r) ? 'true' : null, 'aria-label': b.aria, onclick: (e) => { if (e.currentTarget.getAttribute('aria-disabled') !== 'true') b.run?.(r, e.currentTarget); } }, b.icon ? icon(b.icon) : '', h('span', { text: typeof b.label === 'function' ? b.label(r) : b.label }));
function drawPageRow() { const row = $('.st-row'), list = buttons.page.filter((b) => S.page && (!b.when || b.when(S.page))); row.hidden = !list.length; row.replaceChildren(...list.map((b) => make(b, 'st-chip', S.page))); }
/** يعيد رسم أزرار فوق الصفحة وسطر المكان (لو تغيّر كلامها) */
export function redraw() { drawPageRow(); if (sel) drawLine(); drawBar(); }
/** خمس خيارات بالكثير قدامه، والباقي ورا «أشياء ثانية». rest: عناصر أو دالة ترجّعها */
export function few(list, rest = [], say = 'أشياء ثانية') {
  const more1 = h('div', { class: 'st-rest', hidden: true }), b = h('button', { type: 'button', class: 'st-more-b', 'aria-expanded': 'false', onclick: () => { more1.hidden = !more1.hidden; b.setAttribute('aria-expanded', String(!more1.hidden)); if (!more1.hidden) more1.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' }); } }, h('span', { text: say }), icon('down'));
  const all = [...list], tail = [all.splice(5), rest].flat(); more1.append(...tail); return tail.length ? [...all, b, more1] : all;
}
const GROUPS = [['page', 'هالصفحة'], ['team', 'قسمك'], ['help', 'مساعدة']];
// اللي يستعمله أكثر، بالترتيب
const TOP = { member: ['aifile', 'std', 'devices', 'someone', 'ask'], lead: ['crew', 'aifile', 'std', 'done', 'ask'], owner: ['map', 'aifile', 'std', 'devices', 'ask'] };
/** «المزيد»: خمسة بالكثير، والباقي بمجموعاته ورا «أشياء ثانية». group: 'page' | 'team' | 'help' */
export function more() {
  const list = buttons.more.filter((b) => !b.when || b.when()), one = (b) => { const e = make({ ...b, run: () => { s.close(); b.run?.(); } }, 'st-more-i'), t = typeof b.hint === 'function' ? b.hint() : b.hint; if (t) e.append(h('small', { text: t })); return e; };
  const top = (TOP[S.me.role] ?? TOP.member).map((id) => list.find((b) => b.id === id)).filter(Boolean), rest = list.filter((b) => !top.includes(b));
  const s = sheet({ title: 'المزيد', body: h('div', { class: 'st-more' }, few(top.map(one), GROUPS.map(([g, n]) => [n, rest.filter((b) => (b.group ?? 'team') === g)]).filter(([, l]) => l.length).map(([n, l]) => h('section', { class: 'st-more' }, h('h3', { text: n }), l.map(one))))) });
}

// ---------- الصفحة داخل الإطار ----------
const frameEl = () => $('.st-frame');
export const nameOf = (page) => (page === 'index' ? 'الرئيسية' : (S.map?.pages[page]?.title ?? page).split(' | ')[0]);
/** صفحات قسمي بالترتيب، بلا الصفحات اللي تحتها (events/x) */
export const myPages = () => (S.dept === 'all' ? [...DEPTS.all.pages, ...Object.keys(DEPTS).filter((k) => k !== 'all').flatMap((k) => DEPTS[k].pages)] : DEPTS[S.dept].pages).filter((p) => S.map.pages[p]);
/** كل صفحاتي، ومعها صفحات الفعاليات والأبحاث والأعداد */
export const allMine = () => { const top = myPages(); return [...top, ...Object.keys(S.map.pages).filter((p) => !top.includes(p) && canPage(S.dept, p))]; };
export const urlOf = (page) => '/' + (page === 'index' ? '' : page);
export function pageOf(url) { const u = new URL(url, location.href); if (u.origin !== location.origin) return null; const p = decodeURI(u.pathname).replace(/^\/+|\/+$/g, '').replace(/\.html$/, '') || 'index'; return S.map.pages[p] ? p : null; }

let turn = 0, layer = null, sel = null;
/** ينتظر المستند الجديد في إطار: سكربتات الصفحة خلصت، والصور تكمل وراه */
export function loaded(frame, old, ms = 20000) {
  return new Promise((ok, no) => { const t0 = Date.now(), look = () => {
    let d = null; try { d = frame.contentDocument; } catch {}
    if (d && d !== old && d.readyState !== 'loading' && d.URL !== 'about:blank' && d.getElementById('main')) return ok(d);
    Date.now() - t0 > ms ? no(Object.assign(new Error('page'), { error: 'page' })) : setTimeout(look, 30);
  }; look(); });
}
/** طبقة على مستند: فهرس أماكنه، والمسودات والمنشور مرسومة فوقه. يستعملها الإطار الرئيسي وإطارات «الأجهزة» */
export function attach(doc, page, look) {
  const style = doc.createElement('style'); style.dataset.st = ''; style.textContent = look ? LOOK_CSS : FRAME_CSS + extraCss; doc.head.append(style);
  const L = { doc, page, win: doc.defaultView, idx: scan(doc, page, S.map), painted: new Set(), tmp: new Map() };
  paintAll(L); return L;
}
let extraCss = '';
/** تنسيق ينحط داخل كل صفحة تنفتح (للعلامات اللي فوق الأماكن) */
export function addStyle(css) { extraCss += '\n' + css; if (layer) { const s = layer.doc.createElement('style'); s.dataset.st = ''; s.textContent = css; layer.doc.head.append(s); } }

/** go('news', aid?) يفتح صفحة من صفحاتي وينزل للمكان */
export async function go(page, aid, { y, quiet } = {}) {
  if (!canPage(S.dept, page) || !S.map.pages[page]) { toast('هذي برّا صفحاتك.'); return false; }
  deselect(); for (const s of [...sheets].reverse()) s.leave();
  if (page === S.page && layer) { if (aid) show(aid); return true; }
  const my = ++turn, f = frameEl(), st = $('.st-app'); emit('leave', S.page);
  S.page = page; layer = null; armed = false; st.classList.add('loading'); drawTabs(); drawPageRow();
  let doc; const old = f.contentDocument;
  try { f.contentWindow.location.replace(urlOf(page)); doc = await loaded(f, old); } catch (e) { if (my === turn) { st.classList.remove('loading'); toast('الصفحة ما فتحت.', { label: 'جرّب مرة ثانية', run: () => { S.page = null; go(page, aid); } }); } return false; }
  if (my !== turn) return false;
  layer = attach(doc, page); listen(layer); ovBox(layer);
  if (y) layer.win.scrollTo(0, y);
  st.classList.remove('loading'); f.title = 'صفحة ' + nameOf(page); emit('page', { page, doc, aid });
  place(); if (aid) show(aid, quiet); return true;
}
/** frame() ← { doc, win, scale, rect(el) }: مكان العنصر على شاشة صفحة الشغل */
export function frame() { if (!layer) return null; const f = frameEl().getBoundingClientRect(), scale = f.width / (frameEl().offsetWidth || 1); return { doc: layer.doc, win: layer.win, scale, rect(el) { const r = el.getBoundingClientRect(); return new DOMRect(f.left + r.left * scale, f.top + r.top * scale, r.width * scale, r.height * scale); } }; }
export const currentLayer = () => layer;

// ---------- حلّ الأماكن ----------
/** index(doc, page) ← { units, byAid } لأي مستند (رابط الصديق، والملف الكامل، ودوّر وبدّل) */
export const index = (doc, page) => scan(doc, page, S.map);
const docs = new Map();
/** مستند صفحة بلا ما تنفتح، ومعه فهرسه: { doc, idx } */
export function pageDoc(page) { if (!docs.has(page)) docs.set(page, fetch(urlOf(page)).then((r) => r.text()).then((t) => { const doc = new DOMParser().parseFromString(t, 'text/html'); return { doc, idx: index(doc, page) }; }).catch((e) => { docs.delete(page); throw Object.assign(e, { status: 0, error: 'net' }); })); return docs.get(page); }
const smalls = [];
/** quick(fn): fn() ترجّع [{ label, page, aid, run? }] شغلات صغيرة لـ«عندي 5 دقايق» */
export const quick = (fn) => smalls.push(fn);
export const quickList = async () => (await Promise.all(smalls.map(async (f) => { try { return (await f()) ?? []; } catch { return []; } }))).flat();
const cut = (s, n = 60) => (s.length > n ? s.slice(0, n).trim() + '…' : s);
export const liveOf = (aid, t) => S.live.find((l) => l.aid === aid && (!t || l.t === t));
export const draftOf = (aid, t) => S.drafts.find((d) => d.aid === aid && mineDraft(d) && (!t || d.t === t));
const mineDraft = (d) => !d.by || d.by === S.me?.id;
export const lockOf = (aid, block, page = S.page) => S.locks.find((l) => l.aid === aid || l.aid === `p:${page}` || (block && l.aid === `b:${page}:${block}`));
/** يقدر يعدّله؟ قسم الصفحة، وقسم الملف لو كلامه من ملف */
export function mineAid(aid, page = S.page) { const p = parseAid(aid); if (!p) return false; return p.k === 'yaml' ? canFile(S.dept, p.file, p.path) : p.page === '*' ? S.dept === 'all' : canPage(S.dept, p.page ?? page); }
export const ownerOf = (aid, page = S.page) => { const p = parseAid(aid); const d = p?.k === 'yaml' ? Object.keys(DEPTS).find((k) => k !== 'all' && canFile(k, p.file, p.path)) : deptOfPage(p?.page ?? page); return DEPTS[d ?? 'all']?.name; };
const fromUnit = (L, u) => {
  const p = parseAid(u.aid), t = u.kind === 'image' ? 'image' : 'text';
  const page = p?.k === 'text' && p.page === '*' ? '*' : L.page; // القائمة وآخر الصفحة مشتركة بين كل الصفحات
  return { aid: u.aid, t, at: atOf(u.aid, t, u), value: valueOf(u), base: u.base, el: u.el, unit: u, others: u.others ?? [], block: u.block, page, file: p?.k === 'yaml' ? p.file : null, mine: mineAid(u.aid, L.page), ...(u.auto && { auto: u.auto }), ...(u.why && { why: u.why }), locked: lockOf(u.aid, u.block, L.page) ?? null, card: u.el.closest('[data-sc]')?.dataset.sc ?? null, list: u.el.closest('[data-sl]')?.dataset.sl ?? null };
};
const fromBlock = (L, el) => { const k = el.dataset.sb, aid = A.block(L.page, k); return { aid, t: 'block', at: {}, value: L.idx.label(k), el, block: k, page: L.page, file: null, mine: canPage(S.dept, L.page), locked: lockOf(aid, k, L.page) ?? null }; };
/** القسم كامل كمكان مختار (الشريحة) */
export const asBlock = (el) => fromBlock(layer, el);
// شي انزاد (بطاقة أو قسم) وما وصل الموقع: كل كلمة وصورة فيه تنضغط لحالها (data-f)، وعنوانه رقم إضافته الأول
const fromItem = (L, el, at) => {
  const first = el.dataset.item ?? el.dataset.add, e = edits().find((x) => firstId(x) === first), f = at?.closest('[data-f]'), key = f && el.contains(f) ? f.dataset.f : undefined, pic = f?.tagName === 'IMG'; if (!e) return null; const b = el.dataset.item ? el.closest('[data-sb]').dataset.sb : e.at?.after ?? e.block;
  return { aid: A.block(L.page, b), t: key === undefined ? 'item' : pic ? 'image' : 'text', at: {}, value: key === undefined || pic ? '' : String(newGet(e, key) ?? ''), el: key === undefined ? el : f, ...(key !== undefined && !pic && { unit: { el: f, node: null, kids: [...f.childNodes], kind: 'text' } }), item: first, field: key, others: [], block: b, page: L.page, file: null, mine: canPage(S.dept, L.page), locked: lockOf(A.block(L.page, b), b, L.page) ?? null, card: null, list: null };
};
/** resolve(عنصر داخل الصفحة) ← { aid, at, t, value, el, block, mine, auto?, locked } أو null */
export function resolve(el, L = layer) {
  if (!L || !el) return null; const e = el.nodeType === 3 ? el.parentElement : el, fresh = e.closest?.('[data-item],[data-add]'); if (fresh && (fresh.dataset.item || e.closest('[data-f]'))) return fromItem(L, fresh, e);
  for (let x = el; x && x !== L.doc.body; x = x.parentNode) { const u = L.idx.of.get(x); if (u) return fromUnit(L, u); }
  const inside = L.idx.units.filter((u) => e.contains(u.el)); if (inside.length === 1) return fromUnit(L, inside[0]);
  const b = e.closest?.('[data-sb]'); return b ? fromBlock(L, b) : null;
}
/** find(aid) ← العنصر في الصفحة الحالية أو null */
export function find(aid, L = layer) {
  if (!L) return null; const u = L.idx.byAid.get(aid); if (u) { const out = (x) => !x.el.closest('[data-sb="jump"]'), seen = (x) => x.el.getClientRects().length; return (u.find((x) => out(x) && seen(x)) ?? u.find(seen) ?? u.find(out) ?? u[0]).el; } // العنوان نفسه قبل اسمه في شريط الأقسام
  const p = parseAid(aid); if (!p) return null;
  if (p.k === 'block') return L.doc.querySelector(`[data-sb="${CSS.escape(p.block)}"]`);
  if (p.k === 'page') return L.doc.querySelector('#main h1');
  if (p.k === 'yaml') { const up = [...L.idx.byAid.keys()].find((k) => k.startsWith(aid + '~') || k.startsWith(aid + '.') || k.startsWith(aid + '[')); if (up) return L.idx.byAid.get(up)[0].el; const card = L.doc.querySelector(`[data-sc="${CSS.escape(p.file.replace(/\.yaml$/, ''))}"]`); return card; }
  return null;
}
// مكان الصورة ينحفظ باسم الصورة الظاهرة، فلو تبدّلت ينحسب على الجديدة
const shown = (aid, u) => { const v = valueFor(aid, null, 'image'); return v?.img ? 'images/studio/' + v.img : v ? srcKey(v) : u?.key ?? ''; };
export function atOf(aid, t, u) {
  const p = parseAid(aid); if (!p) return {};
  if (p.k === 'yaml') return { file: p.file, path: p.path, ...(p.line !== undefined && { line: p.line }), ...((t === 'pos' || (t === 'style' && u?.kind === 'image')) && { src: shown(aid, u) }) };
  if (t === 'image') return { src: p.src ?? u?.key }; if (t === 'pos') return { src: shown(aid, u) };
  return p.k === 'text' ? { text: u?.base ?? '', n: p.n ?? 0 } : {};
}
/** رابط المكان: { aid, at, value, base } أو null */
export function linkAid(r) {
  const a = r.el.closest('a[href]'), l = a && layer?.idx.linkOf.get(a); if (!l) return null; const p = parseAid(l.aid); // base قيمته في الخريطة (contact)، مو اللي مكتوب في الصفحة (./contact.html)
  return { aid: l.aid, at: p?.k === 'yaml' ? { file: p.file, path: p.path } : { href: l.base, text: l.text }, base: l.base, value: valueFor(l.aid, l.base, 'link'), mine: mineAid(l.aid) };
}
const valueOf = (u) => valueFor(u.aid, u.base, u.kind === 'image' ? 'image' : 'text');
// خانة التعديل، نفس قاعدة الخادم: مكان واحد ونوع واحد = تعديل واحد، إلا الإضافات فكل وحدة لحالها. والشكل لحاله، ولكل صفحة شكلها: يغيّر الكلام ولونه ولا واحد يمسح الثاني
const own1 = (t) => t === 'pos' || t === 'style';
const slot = (e) => `${e.t === 'style' ? 'style|' + (e.page ?? S.page) : e.aid.startsWith('y:') && !own1(e.t) ? 'v' : e.t}|${e.aid}|${e.at?.key ?? (e.t === 'add' || e.t === 'item' ? e.now?.off ?? e.now?.on ?? e.at?.id ?? e.id : '')}`;
let editsMemo = null;
function layerEdits() {
  if (editsMemo) return editsMemo; const m = new Map(), done = new Set(S.map?.done ?? []), add = (e) => { const k = slot(e), old = e.t === 'style' && m.get(k); m.delete(k); m.set(k, old ? { ...e, now: { ...old.now, ...e.now } } : e); }; // الشكل مفتاح مفتاح: لون اليوم ما يمسح حجم أمس
  for (const e of S.live) if (!done.has(e.job)) add(e); for (const e of S.holds) add(e);
  for (const b of [...S.batches].reverse()) if (b.state === 'wait' && b.by === S.me?.id) for (const e of b.edits ?? []) add(e); // أرسلها لقائده: كلامه الجديد يبقى قدامه ويكمّل عليه
  for (const e of S.drafts) if (mineDraft(e) || e.with) add(e);
  return (editsMemo = m);
}
/** القيمة الحين لمكان: مسودتي، ثم المنشور اللي ما وصل الموقع، ثم base */
export const valueFor = (aid, base, t = 'text') => { const e = layerEdits().get(slot({ aid, t })); return e && (e.t === t || (e.aid.startsWith('y:') && !own1(t) && !own1(e.t))) ? e.now : base; };
// الشي اللي انزاد: رقمه الأول ثابت مهما تعدّل، وخاناته بعنوان (title، body~1، items.0.q)
export const firstId = (d) => d.at?.id ?? d.id;
const paras = (t) => String(t ?? '').split(/\n+/).filter((x) => x.trim());
export function newGet(e, k) { const o = e.t === 'item' ? e.now?.add : e.now; if (!o) return undefined; if (e.t === 'item') return k === 'body' ? o.body ?? o[''] : o[k]; if (/^body~/.test(k)) return paras(o.body)[+k.slice(5)]; return k.split('.').reduce((x, p) => x?.[p], o); }
export function newSet(e, k, v) {
  if (e.t === 'item') { const { '': _, ...add } = e.now.add; return { add: { ...(_ !== undefined && { body: _ }), ...add, [k]: v } }; }
  const o = structuredClone(e.now); if (/^body~/.test(k)) { const l = paras(o.body); l[+k.slice(5)] = v; o.body = l.join('\n'); return o; } const ps = k.split('.'), last = ps.pop(); ps.reduce((x, p) => x[p], o)[last] = v; return o;
}
/** تعديل شي انزاد: لو مسودة تتبدّل نفسها، ولو انتشر أو ينتظر القائد تنكتب فوقه برقمه الأول. now = null يشيله */
export function redraft(d, now) { const mine = S.drafts.some((x) => x.id === d.id); return draft({ id: mine ? d.id : newId(), aid: d.aid, t: d.t, at: { ...d.at, ...((!mine || firstId(d) !== d.id) && { id: firstId(d) }) }, now, was: mine ? d.was ?? null : d.now, block: d.block, page: d.page }); }
/** كل اللي يتغيّر الحين: المنشور اللي ما وصل، وفوقه المسودات */
export const edits = () => [...layerEdits().values()];
/** الشكل اللي تحت مسودتي: المنشور اللي ما وصل، واللي عند قائدي. رقع بترتيبها */
export const beneath = (aid, page) => { const done = new Set(S.map?.done ?? []), me = (b) => b.state === 'wait' && b.by === S.me?.id; return [...S.live.filter((e) => !done.has(e.job)), ...S.holds, ...[...S.batches].reverse().filter(me).flatMap((b) => b.edits ?? [])].filter((e) => e.aid === aid && e.t === 'style' && e.page === page).map((e) => e.now); };

// ---------- الرسم ----------
const painters = [], lasts = [];
/** رسّام لشي أكبر من نص وصورة (الترتيب، الأقسام المضافة): fn(layer, edits) يرجّع الصفحة لأصلها ثم يطبّق. last: بعد الكلام والصور (الشكل) */
export const painter = (fn, last) => (last ? lasts : painters).push(fn);
const layers = new Set();
export const track = (L) => { layers.add(L); return () => layers.delete(L); };
export function paintAll(L = null) {
  const list = L ? [L] : [layer, ...layers].filter(Boolean), m = [...layerEdits().values()];
  for (const x of list) {
    for (const fn of painters) fn(x, m.filter((e) => e.page === x.page));
    const want = new Map(); for (const e of m) if (['text', 'link', 'image', 'pos', 'field'].includes(e.t)) for (const k of keysOf(x, e)) want.set(k, [...(want.get(k) ?? []), e]);
    for (const k of x.painted) if (!want.has(k) && !x.tmp.has(k)) { x.idx.byAid.get(k)?.forEach((u) => u.busy || restore(u)); x.painted.delete(k); }
    for (const [k, es] of want) { if (x.tmp.has(k)) continue; x.idx.byAid.get(k).forEach((u) => { if (u.busy) return; restore(u); es.forEach((e) => one(x, u, e.t, e.now, e)); }); x.painted.add(k); }
    for (const fn of lasts) fn(x, m.filter((e) => e.page === x.page));
  }
  place();
}
// التعديل على أي كلمة أو رابط أو صورة ينطبق؟ مكان الصورة لملفها يجي بعنوان الملف
const inFields = (L, e) => (e.aid.startsWith('y:') && !e.at?.line ? [...L.idx.byAid].filter(([k, us]) => us[0].auto === 'fields' && k.split('#')[0] === e.aid.split('#')[0]).map(([k]) => k) : []);
const keysOf = (L, e) => [...new Set([...inFields(L, e), ...own(e)])].filter((k) => L.idx.byAid.has(k));
const own = (e) => (e.t === 'link' ? ['link|' + e.aid] : e.t === 'field' ? ['link|' + e.aid, ...(typeof e.now === 'string' ? [e.aid] : [])] : [e.aid]);
// سطر فيه تاريخ ومكان سوا («19 نوفمبر 2026، مجمع وادي جدة»): يتبدل الجزء اللي تغيّر بس
export const asDay = (v) => String(v ?? '').replace(/^(\d{4})-(\d\d)-(\d\d).*$/, (_, y, m, d) => `${+d} ${MON[m - 1]} ${y}`);
const MON = Object.keys(MONTHS);
function oneField(u, e) { const a = asDay(e.was), b = asDay(e.now), cur = (u.node ?? u.el).textContent; if (!a || !cur.includes(a)) return; showText(u, words(cur).replace(a, b)); }
function one(L, u, t, now, e) { if (now === null || now === undefined) return; /* رجع لأصله، وrestore سوّاها */ if (u.auto === 'fields') return e && oneField(u, e); if (u.kind === 'link') showLink(u, now); else if (t === 'pos') showPos(u, now, L.win); else if (u.kind === 'image') showImage(u, now); else showText(u, String(now ?? '')); }
/** paint(aid, now) يرسم قيمة في مكانها بلا حفظ. paint(aid) يرجّع اللي كان */
export function paint(aid, now, t) {
  for (const L of [layer, ...layers].filter(Boolean)) {
    const us = L.idx.byAid.get(aid); if (!us) continue;
    const last = L.tmp.get(aid); if (last && now && (now.url ? now.url === last.url : now.x !== undefined && last.x !== undefined)) { L.tmp.set(aid, now); us.forEach((u) => showPos(u, now.url ? now.pos : now, L.win)); continue; } // يسحب: الصورة نفسها ما تنعاد
    if (now === undefined) { L.tmp.delete(aid); L.painted.add(aid); } else { L.tmp.set(aid, now); const k = t ?? (now?.x !== undefined ? 'pos' : 'text'), under = k === 'pos' ? edits().find((e) => e.aid === aid && e.t === 'image') : null; us.forEach((u) => { if (!u.busy) { restore(u); if (under) one(L, u, 'image', under.now); one(L, u, k, now); } }); }
  }
  if (now === undefined) paintAll(); else { for (const L of [layer, ...layers].filter(Boolean)) for (const fn of lasts) fn(L, edits().filter((e) => e.page === L.page)); place(); }
}

// ---------- المسودات ----------
let saving = 0, retry = 0, queue = Promise.resolve(); const waiting = new Map();
const saved = (text, cls = '') => { const e = $('.st-saved'); e.textContent = text; e.className = 'st-saved ' + cls; };
const eq = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
// نفس القيمة محفوظة في مكانين (اسم العضوة في قائمتين): الثاني يتعدل مع الأول لحاله، وما ينحسب تعديل ثاني
let twinMap = null;
function twins(aid) {
  if (!twinMap) { twinMap = new Map(); for (const P of Object.values(S.map.pages)) for (const [rows, a, o] of [[P.anchors, 2, 3], [P.links, 3, 5], [P.images, 2, 3]]) for (const r of rows ?? []) if (r[o]?.length) twinMap.set(r[a], r[o].map((x) => 'y:' + x)); }
  return twinMap.get(aid) ?? [];
}
const isTwin = (d, all) => d.t !== 'style' && all.some((m) => m !== d && m.t === d.t && twins(m.aid).includes(d.aid) && eq(m.now, d.now));
/** draft({ aid, now, t?, at?, en?, block?, page?, was? }) يحفظ تعديل ويرسمه. نفس المكان ونفس النوع = نفس المسودة */
export function draft(e) {
  const t = e.t ?? 'text', u = layer?.idx.byAid.get(e.aid)?.[0], x = { ...e, t, at: e.at ?? atOf(e.aid, t, u) }, k = slot({ ...x, id: e.id }), same = (d) => slot(d) === k;
  const old = S.drafts.find((d) => mineDraft(d) && same(d)), lv = layerEdits().get(k), from = lv && lv !== old && !mineDraft(lv) ? lv : S.live.find((l) => same(l));
  const was = old ? old.was : from ? from.now : e.was !== undefined ? e.was : u && (t === 'text' || t === 'image') ? u.base : null;
  delete x.twin; const d = { ...old, ...x, id: old?.id ?? e.id ?? newId(), page: e.page ?? old?.page ?? S.page, was, block: e.block ?? old?.block ?? u?.block ?? parseAid(e.aid)?.block, by: S.me?.id };
  for (const f of ['en', 'block']) if (d[f] === undefined || d[f] === '') delete d[f];
  const sent = S.batches.some((b) => b.state === 'wait' && b.by === S.me?.id && b.edits?.some((y) => slot(y) === k)); // نسخة منه عند قائده: رجوعه لأصله يسحبها، فلازم يوصل الخادم
  if (eq(d.now, d.was) && d.en === undefined && !sent) return old ? undraft(old.id) : Promise.resolve(null); // رجع مثل ما كان
  S.drafts = [...S.drafts.filter((y) => y.id !== d.id), d]; if (d.stuck) { stuck.set(d.id, d); holdStuck(); } else waiting.set(d.id, d); // مكانه مقفول: آخر كلامه يبقى في الجهاز
  if (!e.twin) for (const o of t === 'style' ? [] : twins(d.aid)) /* شكل المكان له لحاله */ draft({ twin: true, aid: o, t, now: d.now, was: d.was, page: d.page, block: d.block }); else return null;
  changed(); return push();
}
export function undraft(id) {
  const d = S.drafts.find((x) => x.id === id), gone = [id, ...(d && d.t !== 'style' ? S.drafts.filter((x) => mineDraft(x) && x !== d && x.t === d.t && twins(d.aid).includes(x.aid)).map((x) => x.id) : [])];
  S.drafts = S.drafts.filter((x) => !gone.includes(x.id)); S.holds = S.holds.filter((x) => x.id !== id); gone.forEach((g) => { waiting.set(g, null); stuck.delete(g); }); holdStuck(); changed(); return push();
}
function changed() { editsMemo = null; paintAll(); emit('drafts', S.drafts); drawBar(); if (sel) { const r = refreshed(sel); if (r) sel = r; drawLine(); } }
function push() { clearTimeout(retry); hold(); return (queue = queue.then(flush)); }
const hold = () => keep.set('wait', waiting.size ? { who: S.me?.id, list: [...waiting] } : null); // اللي ما وصل الخادم يبقى في الجهاز
async function flush() {
  while (waiting.size) {
    const [id, d] = waiting.entries().next().value; saving++; saved('يحفظ…');
    try {
      if (d) { const j = await api('draft', { edit: clean(d) }), x = S.drafts.find((y) => y.id === id); if (x && j.edit) x.was = j.edit.was; if (j.gone && waiting.get(id) === d) { S.drafts = S.drafts.filter((x) => x.id !== id); changed(); refreshSoon(); if (j.pulled) toast('رجع مثل ما كان، وانسحب من عند قائدك.'); } } else await api('undraft', { id }).catch((e) => { if (e.status !== 404) throw e; });
      if (waiting.get(id) === d) waiting.delete(id); hold(); saved(waiting.size ? 'يحفظ…' : 'محفوظ', 'ok');
    } catch (e) {
      if (!e.status || e.status === 429 || e.status >= 500) { saved('محفوظ في جهازك', 'wait'); if (!navigator.onLine || !e.status) toast(why(e)); retry = setTimeout(push, e.status === 429 ? 15000 : 5000); return; }
      if (waiting.get(id) === d) waiting.delete(id); hold(); saved(''); if (d) bad(d, e);
    } finally { saving--; }
  }
}
const clean = (d) => Object.fromEntries(Object.entries(d).filter(([k]) => ['id', 'page', 't', 'aid', 'at', 'was', 'now', 'en', 'block'].includes(k)));
// مكان انقفل، أو التعديل توقف، وهو يكتب: كلامه يبقى على شاشته وفي جهازه، وينحفظ لحاله أول ما ينفتح
const stuck = new Map(), lockIds = new Map(), holdStuck = () => keep.set('stuck', stuck.size ? { who: S.me?.id, list: [...stuck.values()] } : null);
/** الخادم قال إن مكان هذا التعديل مقفول: e = { lock, by, at } */
export function sawLock(id, e) { lockIds.set(id, e.lock); if (e.lock && !S.locks.some((l) => l.aid === e.lock)) S.locks = [...S.locks, { aid: e.lock, by: e.by, at: e.at }]; }
/** مسودة مكانها مقفول؟ ما تنزل مع الباقي، وتبقى عند صاحبها */
export function shutLock(d) { if (S.me?.role !== 'member') return null; const k = d.lock ?? lockIds.get(d.id); return S.locks.find((l) => l.aid === k) ?? (d.t === 'add' ? S.locks.find((l) => l.aid === `p:${d.page}`) : lockOf(d.aid, d.block, d.page)) ?? null; }
function jam(d, e) {
  const x = { ...(S.drafts.find((y) => y.id === d.id) ?? d), stuck: e.error, ...(e.lock && { lock: e.lock }) }; if (e.error === 'frozen') S.frozen ||= { at: new Date().toISOString() }; else sawLock(x.id, e);
  stuck.set(x.id, x); S.drafts = [...S.drafts.filter((y) => y.id !== x.id), x]; waiting.delete(x.id); hold(); holdStuck(); saved('باقي في جهازك', 'wait'); changed(); redraw(); refreshSoon(); emit('stuck', x);
}
/** اللي انفتح مكانه يرجع ينرسل */
function unstick() { const free = [...stuck.values()].filter((d) => (d.stuck === 'frozen' ? !S.frozen : !S.locks.some((l) => l.aid === d.lock))); for (const { stuck: _, lock: __, ...d } of free) { stuck.delete(d.id); lockIds.delete(d.id); waiting.set(d.id, d); S.drafts = [...S.drafts.filter((y) => y.id !== d.id), d]; } if (!free.length) return; holdStuck(); push().then(() => { if (free.every((d) => !waiting.has(d.id) && !stuck.has(d.id) && S.drafts.some((y) => y.id === d.id))) toast('انفتح، وكلامك انحفظ.'); }); }
function bad(d, e) { if (e.status === 409) return conflict(d, e); if (e.status === 423) return jam(d, e); S.drafts = S.drafts.filter((x) => x.id !== d.id); changed(); if (e.status === 401) return gate(e); emit('refused', { edit: d, error: e }); toast(why(e)); }
/** أحد سبقه على نفس المكان: يشوف كلامه وكلام غيره ويختار */
export function conflict(d, e) {
  const who = S.members.find((m) => m.id === e.by)?.name ?? 'واحد من قسمك', plain = (v) => (typeof v === 'string' ? v : 'صورة أو ترتيب');
  sheet({ title: `${who} غيّر هذا قبلك`, body: h('div', { class: 'st-two' }, h('p', {}, h('small', { text: 'كلامه' }), h('span', { text: plain(e.now) })), h('p', {}, h('small', { text: 'كلامك' }), h('span', { text: plain(d.now) }))), actions: [
    { label: 'حط كلامي', kind: 'main', run: () => { S.live = [...S.live.filter((l) => l.aid !== d.aid || l.t !== d.t), { aid: d.aid, t: d.t, page: d.page, was: d.was, now: e.now, by: e.by, batch: e.batch }]; S.drafts = S.drafts.filter((x) => x.id !== d.id); draft({ ...d, was: e.now }); } },
    { label: 'خذ كلامه', run: () => { S.live = [...S.live.filter((l) => l.aid !== d.aid || l.t !== d.t), { aid: d.aid, t: d.t, page: d.page, was: d.was, now: e.now, by: e.by, batch: e.batch }]; undraft(d.id); } },
  ] });
}
/** مسوداتي، بلا التوأم (all: كلها، للنشر) */
export const mineDrafts = (all) => { const l = S.drafts.filter(mineDraft); return all ? l : l.filter((d) => !isTwin(d, l)); };
/** ينتظر لين كل شي ينحفظ (قبل النشر) */
export async function settled() { await queue; return !waiting.size; }

// ---------- الضغط والاختيار ----------
let pass = false;
/** «اعرضها»: الضغط يروح للصفحة نفسها، مثل الزائر */
export const free = (on1) => { pass = on1; };
/** ضغطة حقيقية على عنصر في الصفحة (تفتح نافذة أو تبويب) */
export function press(el) { pass = true; try { el.click(); } finally { pass = false; } setTimeout(place, 350); }
const hit = (rects, x, y, s = 5) => [...rects].some((r) => x >= r.left - s && x <= r.right + s && y >= r.top - s && y <= r.bottom + s);
function rectsOf(u) { if (u.kind === 'image' || !u.node) return u.el.getClientRects(); const r = u.el.ownerDocument.createRange(); r.selectNode(u.node); return r.getClientRects(); }
/** أقرب مكان يتعدل تحت الإصبع: كلام أول، ثم صورة، ثم الزر أو البطاقة اللي حوله، ثم القسم */
export function pick(x, y, L = layer) {
  const els = L.doc.elementsFromPoint(x, y).filter((e) => !e.closest('[data-st]')), seen = new Set(), fresh = els.map((e) => e.closest('[data-item],[data-add]')).find(Boolean), bit = fresh && els.find((e) => e.closest('[data-f]') && fresh.contains(e)); if (fresh && (bit || fresh.dataset.item)) return fromItem(L, fresh, bit);
  const units = els.flatMap((e) => (seen.has(e) ? [] : (seen.add(e), L.idx.at.get(e) ?? [])));
  const text = units.find((u) => u.kind === 'text' && hit(rectsOf(u), x, y)); if (text) return fromUnit(L, text);
  // مساحة الفقرة الفاضية للفقرة نفسها. ورابط البطاقة اللي يغطيها كلها (::after) ما ينحسب إلا على مكانه
  const near = units.find((u) => hit([u.el.getBoundingClientRect()], x, y, 0)); if (near) return fromUnit(L, near);
  for (const e of els) { if (!/^(A|BUTTON|SUMMARY|LI|FIGURE)$/.test(e.tagName)) continue; const us = L.idx.units.filter((u) => u.kind === 'text' && e.contains(u.el)); if (us.length === 1) return fromUnit(L, us[0]); }
  const b = els.find((e) => e.dataset?.sb !== undefined) ?? els[0]?.closest('[data-sb]'); if (!b) return null;
  const under = L.idx.units.find((u) => u.kind === 'text' && b.contains(u.el) && hit(rectsOf(u), x, y, 0)); return under ? fromUnit(L, under) : fromBlock(L, b); // كلام باين بس قناع أو قصّ يمنع ضغطه
}
function listen(L) {
  const d = L.doc;
  d.addEventListener('click', (e) => {
    if (pass || L !== layer) return; const ov = e.target.closest?.('[data-st]');
    if (ov) { if (!ov.closest('[contenteditable]')) return; return; }
    if (e.target.closest?.('[contenteditable]')) { e.stopPropagation(); return; }
    e.preventDefault(); e.stopImmediatePropagation();
    if (swallow) { swallow = false; return; }
    const r = e.detail === 0 ? resolve(e.target) : pick(e.clientX, e.clientY); // detail 0 = لوحة المفاتيح
    r ? select(r, e) : deselect();
  }, true);
  for (const k of ['submit', 'auxclick', 'dragstart', 'contextmenu']) d.addEventListener(k, (e) => { if (!e.target.closest?.('[contenteditable]')) e.preventDefault(); }, true);
  L.win.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.target.closest?.('[contenteditable]') && !d.documentElement.classList.contains('st-drags')) deselect(); }, true); // وهو يسحب مقبض: Esc يلغي السحبة بس
  let tick = 0; d.addEventListener('scroll', () => { if (!tick) tick = L.win.requestAnimationFrame(() => { tick = 0; if (L === layer) { place(); emit('scroll'); } }); }, { capture: true, passive: true });
  new L.win.ResizeObserver(() => L === layer && place()).observe(d.getElementById('main'));
  d.addEventListener('load', () => L === layer && place(), true);
  emit('listen', L);
}
let swallow = false;
/** الضغطة الجاية ما تنحسب (بعد السحب) */
export const ignoreNext = () => { swallow = true; setTimeout(() => { swallow = false; }, 400); };
const refreshed = (r) => { if (!layer || r.page !== layer.page) return null; if (r.item) { const box = layer.doc.querySelector(`[data-item="${r.item}"],[data-add="${r.item}"]`), f = box && r.field !== undefined ? box.querySelector(`[data-f="${CSS.escape(r.field)}"]`) : null, n = box && fromItem(layer, box, f); if (n && n.el !== r.el) n.el.classList.add('st-sel'); return n; } if (r.unit) return { ...fromUnit(layer, r.unit), card: r.card, list: r.list }; if (r.t === 'block' && !r.el.isConnected) { const el = find(r.aid); el?.classList.add('st-sel'); return el && fromBlock(layer, el); } return r; };
/** المكان المختار انرسم من جديد: يمسك الجديد */
export const reselect = () => { const r = sel && refreshed(sel); if (r) { sel = r; drawLine(); } };
/** select(aid أو عنصر أو ناتج resolve) يعلّم المكان ويطلّع سطره */
export function select(what, ev) {
  const r = typeof what === 'string' ? (layer?.idx.byAid.get(what) ? fromUnit(layer, layer.idx.byAid.get(what)[0]) : resolve(find(what))) : what?.aid ? what : resolve(what);
  if (!r) return null; if (sel) deselect();
  sel = r; r.el.classList.add('st-sel'); $('.st-app').classList.add('picked'); drawLine(); emit('select', Object.assign(r, { event: ev })); return r;
}
export function deselect() { if (!sel) return; const r = sel; emit('deselect', r); r.el.classList.remove('st-sel'); sel = null; $('.st-app').classList.remove('picked'); $('.st-line').hidden = true; }
export const selected = () => sel;
/** ينزل للمكان ويلمّعه، ويفتح التبويب أو النافذة اللي هو داخلها */
export function show(aid, quiet) {
  const el = find(aid); if (!el) { toast('هذا المكان تغيّر وما عاد موجود.'); return false; }
  const tab = el.closest('[role="tabpanel"][hidden]'); if (tab) press(layer.doc.querySelector(`[aria-controls~="${CSS.escape(tab.id)}"]`));
  const det = el.closest('details:not([open])'); if (det) det.open = true;
  const dlg = el.closest('dialog:not([open])'); if (dlg) { toast('هذا داخل نافذة. اضغط البطاقة ثم «افتحها».'); return false; }
  reveal(el, quiet); return true;
}
/** ينزل لعنصر في الصفحة ويلمّعه */
export function reveal(el, quiet) { el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'auto' }); place(); if (!quiet) { el.classList.remove('st-flash'); void el.offsetWidth; el.classList.add('st-flash'); setTimeout(() => el.classList.remove('st-flash'), 1800); } }

// ---------- سطر المكان المختار ----------
const lineRow = () => $('.st-line-r');
let sig = '';
function drawLine() {
  const r = sel; if (!r) return; const spot = (b) => b.at?.(r) ?? b.order ?? 50, list = buttons.bar.filter((b) => !b.when || b.when(r)).sort((a, b) => spot(a) - spot(b)), text = (b) => (typeof b.label === 'function' ? b.label(r) : b.label), now = innerWidth + r.aid + (r.field ?? '') + list.map((b) => b.id + text(b) + !!b.off?.(r)).join('|'), line = $('.st-line');
  if (now === sig && !line.hidden) return; sig = now; // ما يتبدل الزر تحت إصبعه وهو يضغطه
  const row = lineRow(), chip = (b) => make({ ...b, run: (_, e) => b.run?.(sel ?? r, e) }, 'st-chip', r), main = [...list], rest = []; line.hidden = false;
  // اللي يكفيه السطر بلا سحب (خمسة بالكثير)، والباقي ورا «أشياء ثانية». must يبقى قدامه دايم
  const put = () => row.replaceChildren(...main.map(chip), ...(rest.length ? [h('button', { type: 'button', class: 'st-chip st-rest-b', 'data-id': 'rest', onclick: () => others(rest, r, text) }, h('span', { text: 'أشياء ثانية' }))] : []));
  const last = () => main.findLastIndex((b, k) => k > 0 && !(typeof b.must === 'function' ? b.must(r) : b.must)), tuck = (i) => rest.push(...main.splice(i, 1)) && rest.sort((a, b) => list.indexOf(a) - list.indexOf(b));
  if (main.length > 5) while (main.length > 4) tuck(last() > 0 ? last() : main.length - 1);
  const over = () => row.scrollWidth > row.clientWidth + 1; row.classList.remove('tight'); put(); for (let i; over() && (i = last()) > 0;) { tuck(i); put(); }
  if (over()) row.classList.add('tight'); if (over() && main.length > 2) { tuck(main[0].id === 'place' ? 0 : 1); put(); } sit(); // ما ينقص زر من طرفه ولا في أصغر جوال
}
function others(rest, r, text) { const s = sheet({ title: 'أشياء ثانية', body: h('div', { class: 'st-more' }, few(rest.map((b) => h('button', { type: 'button', class: 'st-more-i', 'data-id': b.id, 'aria-disabled': b.off?.(r) ? 'true' : null, onclick: () => { s.close(); b.run?.(sel ?? r); } }, h('span', { text: text(b) }))), [], 'والباقي')) }); }
/** السطر واللوح فوق الكيبورد: مكانهم من visualViewport، والإطار ما يتغير طوله فما تقفز الصفحة */
export function sit() { const l = $('.st-line'), v = window.visualViewport, gap = v ? Math.max(0, Math.round(innerHeight - v.offsetTop - v.height)) : 0, kb = gap > 90 ? gap : 0; $('.st-app').style.setProperty('--kb', kb + 'px'); $('.st-app').style.setProperty('--vvh', Math.round(v?.height ?? innerHeight) + 'px'); l.classList.toggle('kb', kb > 0); emit('sit', kb); }

// ---------- علامات فوق الصفحة ----------
const marks = new Set(); let ov = null;
function ovBox(L) { ov = L.doc.createElement('div'); ov.className = 'st-ov'; ov.dataset.st = ''; L.doc.body.append(ov); for (const m of marks) ov.append(m.el); }
/** overlay(aid, { kind, label, run, el?, box?, at? }) ← { el, remove() }. علامة داخل الصفحة نفسها فتمشي مع النزول. box: إطار حول المكان */
export function overlay(aid, { kind = 'mark', label = '', run, el, box = false, at = 'start', find: f } = {}) {
  const e = el ?? h(run ? 'button' : 'span', { class: `st-o st-o-${kind}${box ? ' box' : ''}`, ...(run && { type: 'button' }) }, label ? h('span', { text: label }) : '');
  e.dataset.st = ''; e.style.position = 'absolute'; if (run) e.addEventListener('click', (x) => { x.preventDefault(); x.stopPropagation(); run(x); });
  const m = { aid, el: e, box, at, f }; marks.add(m); ov?.append(e); place(m); return { el: e, remove() { marks.delete(m); e.remove(); } };
}
/** يعيد حساب أماكن العلامات (بعد ما يتغير طول شي في الصفحة) */
export function place(just) {
  if (!layer || !ov) return; const sx = layer.win.scrollX, sy = layer.win.scrollY, vw = layer.doc.documentElement.clientWidth;
  const put = []; for (const m of just?.el ? [just] : marks) { const t = m.f ? m.f() : find(m.aid), r = t?.getBoundingClientRect(); put.push([m, r && (r.width || r.height) ? r : null]); }
  for (const [m, r] of put) {
    m.el.hidden = !r; if (!r) continue; const s = m.el.style;
    if (m.box) { s.left = r.left + sx - 4 + 'px'; s.top = r.top + sy - 4 + 'px'; s.width = r.width + 8 + 'px'; s.height = r.height + 8 + 'px'; continue; }
    if (m.at === 'free') continue; // صاحبها يحط مكانها
    s.top = r.top + sy + 'px'; s.left = Math.min(Math.max(r.right + sx, 24), vw - 8) + 'px';
  }
  if (!just?.el) emit('place', layer);
}

// ---------- الأسماء فوق، والشريط تحت ----------
function drawTabs() {
  const nav = $('.st-tabs'), top = myPages(), sub = S.page && !top.includes(S.page) ? S.page : null, parent = sub && top.find((p) => DEPTS[deptOfPage(sub)].under.some((u) => sub.startsWith(u) && u.startsWith(p + '/')));
  nav.replaceChildren(...top.flatMap((p) => { const b = h('button', { type: 'button', class: 'st-tab', 'data-page': p, 'data-state': S.pages[p]?.state ?? null, 'aria-current': p === S.page ? 'page' : null, text: nameOf(p), onclick: () => go(p) }); return p === parent ? [b, h('button', { type: 'button', class: 'st-tab sub', 'data-page': sub, 'data-state': S.pages[sub]?.state ?? null, 'aria-current': 'page', onclick: () => layer?.win.scrollTo(0, 0) }, h('span', { text: nameOf(sub) }))] : [b]; }));
  const now = $('[aria-current]', nav); if (now) nav.scrollTo({ left: now.offsetLeft - (nav.clientWidth - now.offsetWidth) / 2, behavior: calm() ? 'auto' : 'smooth' }); emit('tabs', nav);
}
export function drawBar() { const l = mineDrafts(), n = l.filter((d) => !shutLock(d)).length, b = $('[data-do="publish"]'); if (!b) return; $('span', b).textContent = n ? `انشر (${n})` : 'انشر'; b.classList.toggle('has', n > 0); b.setAttribute('aria-disabled', String(!l.length)); }

// ---------- الاتصال المباشر ----------
let ws = null, wsWait = 1000, wsT = 0;
/** send('at', { page, aid, x, y }) يرسل لباقي القسم. يرجّع false لو ما فيه اتصال */
export function send(k, data = {}) { if (ws?.readyState !== 1) return false; ws.send(JSON.stringify({ k, ...data })); return true; }
function wire() {
  clearTimeout(wsT); if (!S.token) return;
  try { ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/studio/live`, ['fic', 'k.' + S.token]); } catch { return; }
  const me = ws;
  me.onopen = () => { wsWait = 1000; emit('socket:open'); };
  me.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; } if (!m || typeof m.k !== 'string') return; if (m.k === 'changed') refreshSoon(); emit('socket:' + m.k, m); };
  me.onclose = () => { if (ws !== me) return; emit('socket:close'); if (document.hidden) return; wsT = setTimeout(wire, wsWait); wsWait = Math.min(wsWait * 2, 60000); }; // كل نشر يقطع الكل، فيرجع لحاله
}
let soon = 0; const refreshSoon = () => { clearTimeout(soon); soon = setTimeout(() => refresh().catch(() => {}), 500); };
function take(j) {
  const keepMine = [...[...waiting].filter(([, d]) => d).map(([, d]) => d), ...stuck.values()], gone = new Set([...waiting].filter(([, d]) => !d).map(([id]) => id));
  for (const k of ['me', 'dept', 'members', 'rule', 'pages', 'drafts', 'live', 'locks', 'notes', 'asks', 'batches', 'since', 'frozen', 'demo', 'canPublish', 'friends', 'holds', 'ask', 'rules', 'with', 'key', 'unsent', 'ai', 'needs']) if (j[k] !== undefined) S[k] = j[k];
  S.drafts = [...(S.drafts ?? []).filter((d) => !gone.has(d.id) && !keepMine.some((x) => x.id === d.id)), ...keepMine]; editsMemo = null;
}
/** يجيب آخر حالة من الخادم ويعيد الرسم */
export async function refresh() { take(await api('open')); unstick(); paintAll(); emit('drafts', S.drafts); emit('state', S); drawTabs(); redraw(); return S; }
const getMap = () => fetch('/studio-map.json', { cache: 'no-cache' }).then((r) => { if (!r.ok) throw Object.assign(new Error('map'), { error: 'map' }); return r.json(); });

// ---------- الدخول ----------
/** رابط لمكان: /studio?p=news&a=<aid>، بلا رمز فينرسل لأي أحد من القسم */
export const linkTo = (page, aid) => `${location.origin}/studio?p=${encodeURIComponent(page)}${aid ? '&a=' + encodeURIComponent(aid) : ''}`;
/** رابطي الخاص كامل (للباركود بس) */
export const myLink = (page) => `${location.origin}/studio${page ? '?p=' + encodeURIComponent(page) : ''}#k=${S.token}`;
function gate(e) {
  S.token = null; const box = $('.st-gate'); $('.st-app').classList.add('out'); box.hidden = false;
  const title = h('h1', { text: 'صفحاتي' });
  if (e?.demo) return emitGate(box, title, e.had);
  box.replaceChildren(...[title, h('p', { text: e?.status === 401 && e.had !== false ? 'رابطك ما عاد يشتغل. اطلب واحد جديد من قائدك.' : e?.status === 0 ? 'النت مقطوع. تأكد منه وحدّث الصفحة.' : 'افتح رابطك من الواتساب مرة ثانية.' }),
    e?.status === 401 && h('button', { type: 'button', class: 'st-btn quiet', text: 'أنا مالك الموقع', onclick: () => ownerGate(box, title) })].filter(Boolean));
}
/** أول مرة بس: المالك يكتب رمزه اللي حطه في إعدادات الاستضافة، فينفتح رابطه. الرمز ما ينحفظ في الجهاز */
function ownerGate(box, title) {
  const field = (label, a) => { const i = h('input', { required: true, ...a }); return [h('label', { class: 'st-own' }, h('span', { text: label }), i), i]; };
  const [l1, name] = field('اسمك', { type: 'text', autocomplete: 'name', maxlength: 40 }), [l2, key] = field('رمز الموقع السري', { type: 'password', autocomplete: 'off', dir: 'ltr' });
  const go1 = h('button', { type: 'submit', class: 'st-btn main', text: 'افتح صفحتي' });
  box.replaceChildren(h('form', { onsubmit: async (e) => {
    e.preventDefault(); go1.disabled = true; S.token = key.value.trim();
    try { const j = await api('first', { name: name.value }); S.token = j.k; keep.set('k', j.k); await boot(); } catch (x) { S.token = null; toast({ closed: 'الرمز ما انحط في إعدادات الاستضافة للحين.', key: 'الرمز غلط. تأكد منه.', slow: 'محاولات كثيرة. جرّب بعد دقيقة.', field: 'اكتب اسمك كامل.' }[x.error] ?? why(x)); } go1.disabled = false;
  } }, title, l1, l2, go1)); name.focus();
}
function emitGate(box, title, had) {
  let dept = 'events', role = 'lead';
  const pickOne = (name, opts, set, cur) => h('fieldset', { class: 'st-pick' }, h('legend', { text: name }), opts.map(([v, l]) => h('label', {}, h('input', { type: 'radio', name, value: v, checked: v === cur, onchange: () => set(v) }), h('span', { text: l }))));
  const go1 = h('button', { type: 'submit', class: 'st-btn main', text: 'جرّبها' });
  box.replaceChildren(h('form', { onsubmit: async (e) => { e.preventDefault(); go1.disabled = true; try { const j = await api('demo', { dept, role }); S.token = j.k; keep.set('k', S.token); await boot(); } catch (x) { toast(why(x)); } go1.disabled = false; } },
    title, had ? h('p', { class: 'st-bad', role: 'alert', text: 'الرابط اللي فتحته ما يشتغل. اطلب واحد جديد من قائدك.' }) : '', h('p', { text: had ? 'أو جرّب النسخة التجريبية: العب فيها براحتك، وما ينزل شي للموقع.' : 'هذي نسخة للتجربة. العب فيها براحتك، وما ينزل شي للموقع.' }),
    pickOne('قسمك', Object.entries(DEPTS).map(([k, v]) => [k, v.name]), (v) => { dept = v; }, dept), pickOne('أنت', [['lead', 'قائد'], ['member', 'عضو']], (v) => { role = v; }, role), go1));
}
let modules = [], ran = false, first = {};
async function boot() {
  const [j, map, en] = await Promise.all([api('open'), S.map ?? getMap(), fetch('/studio-en.json').then((r) => r.json()).catch(() => ({}))]);
  const jammed = keep.get('stuck'); if (jammed?.who === j.me.id) for (const d of jammed.list ?? []) stuck.set(d.id, d);
  S.map = map; S.en = en; take(j); $('.st-app').classList.remove('out'); $('.st-gate').hidden = true;
  const w = keep.get('wait'); if (w?.who === S.me.id && w.list?.length) { for (const [id, d] of w.list) { waiting.set(id, d); S.drafts = S.drafts.filter((x) => x.id !== id); if (d) S.drafts.push(d); } push(); }
  if (!ran) { ran = true; for (const m of modules) try { m.start?.(); } catch (e) { console.error(e); } }
  drawTabs(); drawBar(); emit('state', S); emit('ready', S); wire(); unstick();
  const last = keep.get('at'), p = first.p && canPage(S.dept, first.p) && S.map.pages[first.p] ? first.p : null;
  if (first.p && !p) toast('هذا المكان من صفحات قسم ثاني.');
  const back = !p && last?.who === S.me.id && canPage(S.dept, last.page) && S.map.pages[last.page] ? last : null;
  const busy = back?.aid && S.drafts.some((d) => mineDraft(d) && d.page === back.page && d.aid === back.aid); // كان يعدّل هنا وما نشر: يرجع له. غيره يبدأ من أول شريحة
  await go(p ?? back?.page ?? myPages()[0], p ? first.a : busy ? back.aid : null, { quiet: !p });
  emit('open', { resumed: back && { ...back, y: busy ? back.y : 0 }, linked: !!p });
}
/** يبدأ صفحة الشغل. mods: ملفات لها start()، تشتغل بعد ما توصل الحالة وقبل أول صفحة */
export async function start(mods = []) {
  modules = mods;
  const hash = new URLSearchParams(location.hash.slice(1)), q = new URLSearchParams(location.search), k = hash.get('k');
  first = { p: q.get('p') ?? hash.get('p'), a: q.get('a') ?? hash.get('a') };
  if (k && /^x?[0-9a-f]{32}$/.test(k)) keep.set('k', k);
  if (location.hash || location.search) history.replaceState(null, '', location.pathname); // الرمز ما يبقى في العنوان
  S.token = keep.get('k');
  wireBack(); $('[data-do="more"]').onclick = more;
  const v = window.visualViewport; v?.addEventListener('resize', sit); v?.addEventListener('scroll', sit); addEventListener('resize', () => { sit(); place(); });
  new ResizeObserver(([e]) => $('.st-app').style.setProperty('--lh', Math.round(e.target.offsetHeight) + 'px')).observe($('.st-line')); // التنبيه يطلع فوق السطر مهما طال
  addEventListener('online', push); addEventListener('offline', () => saved('محفوظ في جهازك', 'wait'));
  document.addEventListener('visibilitychange', () => { if (!document.hidden && S.me) { if (ws?.readyState !== 1) wire(); refresh().catch(() => {}); } });
  addEventListener('hashchange', () => { const n = new URLSearchParams(location.hash.slice(1)).get('k'); if (n) location.reload(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') deselect(); });
  const had = !!S.token;
  try { if (!had) throw { status: 401 }; await boot(); } catch (e) {
    if (e.status === 401 || e.status === 403) { keep.set('k', null); S.token = null; const d = await api('demo').catch(() => ({})); gate({ status: 401, had, demo: d.demo === true }); } // الخادم يعرض التجربة بس لو هي مفعّلة عنده
    else { console.error(e); gate({ status: e.status ?? 0 }); }
  }
}
export { norm, words, parseAid, cut, canPage, canFile, deptOfPage, DEPTS, SYSTEM, A as aid };
