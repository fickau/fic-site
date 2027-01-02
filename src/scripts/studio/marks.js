// العلامات على الصفحة: شكل واحد لكل شي (سؤال، ملاحظة، تغيير، مكان ضاع فيه صديق). غيري يعطيني قائمته بـsetMarks وأنا أرسمها وأفتحها.
// الموقع ما يصحّح كلام أحد: يسأل صاحب الصفحة «هل فيها مشكلة؟»، و«لا، خلها» تسكّر السؤال لين يتغيّر النص.
import { S, api, on, emit, h, find, go, select, sheet, show, quick, toast, why, addButton, addStyle, overlay, attach, loaded, currentLayer, mineAid, edits, linkTo, nameOf, cut, urlOf, parseAid } from './core.js';
import { blockName } from './change.js';
import { cardName } from './names.js';
import { hash, norm, srcKey, aid as A } from '../../lib/studio-aid.js';

// ---------- أدوات صغيرة يستعملها ai وteam وowner ----------
export const btn = (label, run, kind = 'quiet') => h('button', { type: 'button', class: `st-btn ${kind}`, onclick: run }, label);
/** أبناء لوح بلا الفاضي: body: kids(a, شرط && b) */
export const kids = (...x) => x.flat().filter(Boolean);
export const who = (id) => (id === S.me?.id ? 'أنت' : S.members?.find((m) => m.id === id)?.name ?? 'واحد من القسم');
/** «منك» أو «من فلان» */
export const from = (id) => (id === S.me?.id ? 'منك' : `من ${who(id)}`);
/** عدد مع كلمته: count(3, 'مكان', 'مكانين', 'أماكن') */
export const count = (n, one, two, few) => (n === 1 ? `${one} ${/ة$/.test(one) ? 'وحدة' : 'واحد'}` : n === 2 ? two : n < 11 ? `${n} ${few}` : `${n} ${one}`);
const RIY = { timeZone: 'Asia/Riyadh' }, AR = 'ar-SA-u-ca-gregory-nu-latn';
export const dayKey = (d) => new Date(d).toLocaleDateString('en-CA', RIY);
export const dayName = (at) => { const k = dayKey(at); return k === dayKey(Date.now()) ? 'اليوم' : k === dayKey(Date.now() - 864e5) ? 'أمس' : new Date(at).toLocaleDateString(AR, { ...RIY, weekday: 'long', day: 'numeric', month: 'long' }); };
export const clock = (at) => new Date(at).toLocaleTimeString(AR, { ...RIY, hour: 'numeric', minute: '2-digit' });
export const ago = (at) => { const m = Math.round((Date.now() - new Date(at)) / 6e4); return m < 1 ? 'الحين' : m === 1 ? 'قبل دقيقة' : m === 2 ? 'قبل دقيقتين' : m < 11 ? `قبل ${m} دقايق` : m < 60 ? `قبل ${m} دقيقة` : `${dayName(at)} ${clock(at)}`; };
const pagesOfFile = new Map(); // ملف المحتوى ← الصفحات اللي يطلع فيها، من خريطة الموقع
/** صفحة المكان. الكلام المشترك بين صفحتين ينحسب على الصفحة المفتوحة */
export const pageOf = (a) => { const p = parseAid(a); if (p?.page && p.page !== '*') return p.page; const ps = [...(pagesOfFile.get(p?.file) ?? [])]; return ps.includes(S.page) ? S.page : ps[0] ?? S.page; };
/** اسم المكان بكلام الناس: أول كلامه، أو اسم القسم، أو اسم الصفحة */
export function placeName(a) {
  const p = parseAid(a); if (!p) return 'الصفحة';
  if (p.k === 'page') return nameOf(p.page);
  if (p.k === 'block') return blockName(p.page, p.block);
  const u = currentLayer()?.idx.byAid.get(a)?.[0]; if (p.k === 'yaml' && u?.kind === 'image') { const arr = p.path.match(/^(.*\])(\.|$)/)?.[1], n = cardName(p.file.replace(/\.yaml$/, '') + (arr ? '#' + arr : ''), S.page); return n ? `صورة «${cut(n, 30)}»` : 'صورة'; }
  if (p.k === 'image' || u?.kind === 'image') return 'صورة';
  return cut(norm(textNow(a) ?? S.map.strings?.find(([f, path]) => f === p.file && path === p.path)?.[2]), 44) || nameOf(pageOf(a));
}
/** آخر كلام في المكان: المسودة، ثم المنشور، ثم اللي في الصفحة */
export const textNow = (a) => edits().find((e) => e.aid === a && (e.t ?? 'text') === 'text')?.now ?? currentLayer()?.idx.byAid.get(a)?.[0]?.base;
/** رابط المكان نفسه. ما فيه مفتاح أبدًا: كل واحد يفتحه برابطه المحفوظ في جواله */
export const placeLink = (a) => linkTo(pageOf(a), a);
// الواتساب بلا رقم. لو وصل مفتاح هنا بالغلط ينشال، إلا رسالة البداية (owner.js) لأن الرابط الخاص هو الرسالة نفسها
export const waUrl = (text, withKey = false) => 'https://wa.me/?text=' + encodeURIComponent(withKey ? text : text.replace(/#k=\w+/g, ''));
export const waButton = (label, text, withKey) => h('a', { class: 'st-btn main st-wa', href: waUrl(text, withKey), target: '_blank', rel: 'noopener' }, label);
export async function copy(text, said = 'انتسخ') {
  let ok = true;
  try { await navigator.clipboard.writeText(text); } catch { // متصفح داخل الواتساب ممكن يمنع النسخ الجديد
    const t = h('textarea', { class: 'st-off', readonly: true, value: text }); (document.querySelector('dialog[open]') ?? document.body).append(t); t.select(); ok = document.execCommand('copy'); t.remove();
  }
  toast(ok ? said : 'ما قدرت أنسخ. جرّب من المتصفح نفسه'); return ok;
}
/** ينسخ كلام يتجهّز بعد الضغطة: المتصفح يقبل الوعد نفسه، وإلا ننسخه أول ما يجهز */
export async function copyWhen(text, said) { try { await navigator.clipboard.write([new ClipboardItem({ 'text/plain': text.then((t) => new Blob([t], { type: 'text/plain' })) })]); toast(said ?? 'انتسخ'); return true; } catch { return copy(await text, said); } }
/** أجزاء مكان بترتيب الصفحة وبلا تكرار: [{aid, el, kind, block, auto, text}] وtext آخر كلام بعد المسودات */
export function unitsIn(root, L = currentLayer()) {
  const out = new Map(), last = new Map(edits().filter((e) => (e.t ?? 'text') === 'text').map((e) => [e.aid, e.now]));
  for (const u of L.idx.units) if (!out.has(u.aid) && root.contains(u.el)) out.set(u.aid, { aid: u.aid, el: u.el, kind: u.kind, block: u.block, auto: u.auto, unit: u, base: u.base, text: u.kind === 'image' ? '' : String(last.get(u.aid) ?? u.base ?? '') });
  return [...out.values()];
}
const mine = (u, L) => mineAid(u.aid, L.page);

// ---------- الرسم ----------
const lists = new Map(), drawn = new Map(); let timer = 0;
/** علامة: { aid, id, q:'السطر', why, src, body:عنصر أو دالة, acts:[{label,kind,run(close)}], more: أزرار ثانية تحتها, change:true لو هي تعديل, site:true لو الموقع لقاها, box:true لو يبي إطار حول المكان, face:الحرف داخلها، key وfind لو هي على بطاقة بعينها داخل قائمة } */
export function setMarks(name, list) { lists.set(name, list.filter((m) => m?.aid)); clearTimeout(timer); timer = setTimeout(draw, 60); emit('marks'); }
export const marks = () => [...lists.values()].flat();
const keyOf = (m) => m.key ?? m.aid, at = (a) => marks().filter((m) => keyOf(m) === a), here = () => marks().filter((m) => pageOf(m.aid) === S.page);
function draw() {
  const now = new Map(); for (const m of here()) now.set(keyOf(m), [...(now.get(keyOf(m)) ?? []), m]);
  for (const [a, d] of drawn) if (!now.has(a)) { d.its.forEach((i) => i.remove()); drawn.delete(a); }
  for (const [a, list] of now) {
    const pill = list.find((m) => m.face?.length > 2)?.face, face = pill ?? (list.length > 1 ? String(list.length) : list[0].face ?? '؟'), key = list.map((m) => m.id).join() + face, old = drawn.get(a);
    if (old?.key === key) continue; old?.its.forEach((i) => i.remove());
    const label = list.length > 1 ? `${count(list.length, 'علامة', 'علامتين', 'علامات')}: ${placeName(list[0].aid)}` : list[0].q;
    const el = h('button', { type: 'button', class: pill ? 'st-mk w' : 'st-mk', 'aria-label': label, 'data-mk': a, onclick: (e) => { e.stopPropagation(); openMarks(a); } }, h('span', {}, face));
    const aid = list[0].aid, find1 = list[0].find; drawn.set(a, { key, its: [list.some((m) => m.box) && overlay(aid, { kind: 'changed', box: true, find: find1 }), overlay(aid, { el, find: find1 })].filter(Boolean) });
  }
}
addStyle(`.st-ov .st-mk{all:unset;box-sizing:border-box;position:absolute;width:44px;height:44px;display:grid;place-items:center;transform:translate(-72%,-62%);cursor:pointer;pointer-events:auto;z-index:2}
.st-ov .st-mk[hidden]{display:none}
.st-ov .st-mk span{min-width:26px;height:26px;box-sizing:border-box;padding:0 6px;display:grid;place-items:center;border-radius:13px 13px 13px 3px;background:#86C242;color:#03381F;border:2px solid #fff;font:700 14px/1 "DIN Next",Tahoma,sans-serif;box-shadow:0 1px 5px rgba(3,56,31,.35)}
.st-ov .st-mk.w{width:max-content;transform:translate(-100%,-66%)}.st-ov .st-mk.w span{padding:0 10px;font-size:13px;white-space:nowrap}
.st-ov .st-mk:focus-visible span{outline:3px solid #055934;outline-offset:2px}
.st-ov .st-o-changed.box{border:2px dashed #86C242;border-radius:8px;box-shadow:0 0 0 2px #055934;pointer-events:none}`);
export const LAST = 'هذا اللي لقيته، والباقي مرّ عليه بنفسك.';
const last = () => h('p', { class: 'st-last' }, LAST);
const card = (m, close) => h('article', { class: 'st-card', 'data-card': m.id }, h('p', { class: 'st-q' }, m.q), m.why && h('p', { class: 'st-why' }, m.why), m.src && h('a', { class: 'st-src', href: m.src, target: '_blank', rel: 'noopener' }, 'افتح المصدر'),
  typeof m.body === 'function' ? m.body(close) : m.body, !!m.acts?.length && h('div', { class: 'st-acts' }, m.acts.map((x) => btn(x.label, () => x.run(close), x.kind))), !!m.more?.length && h('div', { class: 'st-acts st-acts2' }, m.more.map((x) => h('button', { type: 'button', class: 'st-alt', onclick: () => x.run(close) }, x.label))));
export function openMarks(a) {
  const list = at(a); if (!list.length) return null; let s; const close = () => s.close();
  return (s = sheet({ title: placeName(list[0].aid), body: h('div', { class: 'st-cards' }, list.map((m) => card(m, close)), list.some((m) => m.site) && last()) }));
}
/** كل علامات الصفحة في لوح واحد: من «المزيد» */
export function openList() {
  const list = here(), row = (m) => h('button', { type: 'button', class: 'st-item', onclick: async () => { s.close(); await go(S.page, m.aid); openMarks(keyOf(m)); } }, h('b', {}, m.q), h('small', {}, placeName(m.aid)));
  const s = sheet({ title: 'اللي لقيته في الصفحة', body: h('div', { class: 'st-list' }, list.length ? list.map(row) : h('p', { class: 'st-why' }, 'ما عندي سؤال عنها الحين.'), last()) });
}

// ---------- الأسئلة ----------
const closed = (id, hh) => { const x = S.asks?.[id]; return x?.v === 'no' && x.h === hh; };
async function edit(m, close) { close(); if (m.open) return m.open(); await go(pageOf(m.aid), m.aid); if (/^[pb]:/.test(m.aid) || !select(m.aid)) toast('اضغط على المكان اللي تبي تعدّله'); }
/** سؤال لصاحب الصفحة. hh بصمة النص وقت السؤال: لو تغيّر يرجع السؤال */
export function question(m, hh) {
  if (closed(m.id, hh)) return null;
  const say = async (v) => { await api('ask', { id: m.id, page: pageOf(m.aid), v, h: hh }); (S.asks ??= {})[m.id] = { v, h: hh, by: S.me.id, at: Date.now() }; };
  return { site: true, ...m, acts: [
    { label: m.yes ?? 'إيه', kind: 'main', run: (close) => { say('yes').catch(() => {}); edit(m, close); } },
    { label: 'لا، خلها', run: async (close) => { try { await say('no'); close(); look(); toast('سكّرته. يرجع لو تغيّر الكلام'); } catch (e) { toast(why(e)); } } },
  ] };
}
/** أسئلة المشروع: تلصق على كلامها لو لقته، ولو تغيّر كلامها تروح */
export function asked(L) {
  const page = L.page, units = unitsIn(L.doc.querySelector('main'), L); return (S.ask ?? []).filter((x) => x.page === page).map((x) => {
    const hit = x.aid ? units.find((u) => u.aid === x.aid) : x.find && units.find((u) => norm(u.text).includes(norm(x.find)));
    if (x.find && !hit) return null; return question({ id: x.id, aid: x.aid ?? hit?.aid ?? A.page(page), q: x.q, why: x.why, src: x.src, spot: hit ? cut(norm(hit.text), 60) : '' }, hit ? hash(hit.text) : '');
  }).filter(Boolean);
}

// ---------- الفحوص بالاسم (39): على أي طبقة، المعروضة أو المخفية ----------
const fold = (s) => norm(s).replace(/[\u064b-\u0652\u0670]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/[ىئ]/g, 'ي').replace(/ؤ/g, 'و').replace(/عبد\s+/g, 'عبد').replace(/[^\p{L}\p{N} ]/gu, ' ').replace(/\s+/g, ' ').trim();
/** الاسم نفسه مكتوب بشكل ثاني: يرجّع المكتوب هنا */
function near(text, name) {
  const t = norm(text), want = fold(name); if (t.includes(norm(name)) || !fold(t).includes(want)) return null;
  const words = t.split(' '), k = norm(name).split(' ').length;
  for (let n = Math.max(1, k - 1); n <= k + 1; n++) for (let i = 0; i + n <= words.length; i++) { const w = words.slice(i, i + n).join(' ').replace(/^[«"(]+|[»").،:؛]+$/g, ''); if (fold(w) === want && w !== norm(name)) return w; }
  return null;
}
const okFile = new Map(); // رابط داخلي ← يفتح؟
const opens = (url) => { const k = url.pathname; if (!okFile.has(k)) okFile.set(k, fetch(k, { method: 'HEAD' }).then((r) => r.ok, () => true)); return okFile.get(k); };
/** علامات الفحوص اللي ما تحتاج مقاس شاشة */
export async function checks(L) {
  const { doc, page } = L, P = S.map.pages[page] ?? {}, out = [], main = doc.querySelector('main') ?? doc.body, units = unitsIn(main, L);
  const add = (check, a, hh, m) => out.push(question({ id: `auto:${check}:${a}`, aid: a, check, spot: cut(norm(units.find((u) => u.aid === a)?.text), 60), ...m }, hh)); // spot: كلام المكان، للقائمة اللي تجمع صفحات ما هي مفتوحة
  const names = (S.map.names ?? []).filter((n) => n.ar?.trim().includes(' ')), base = new URL(urlOf(page), location.origin);
  for (const u of units) {
    if (u.auto || !mine(u, L)) continue; const t = norm(u.text), hh = hash(t);
    if (u.kind === 'image') { const s = u.el.getAttribute('src') ?? ''; if (s && !/^(data|blob):|^\/api\//.test(s) && !(await opens(new URL(s, base)))) add('image', u.aid, hash(srcKey(s)), { q: 'الصورة هذي ما تطلع. تبي تعدّلها؟' }); continue; }
    const empty = t.match(/\[[^\]\d][^\]]*\]/);
    if (empty) add('empty', u.aid, hh, { q: 'هنا كلام بين قوسين ينتظر الكلام الحقيقي. تبي تعدّلها؟' });
    else if (/\(مثال\)/.test(t)) add('sample', u.aid, hh, { q: 'مكتوب عليها «مثال». تبي تعدّلها؟' });
    for (const n of names) { const w = near(t, n.ar); if (w) { add('name', u.aid, hh, { q: `الاسم هنا «${w}»، وفي مكان ثاني «${norm(n.ar)}». هل فيها مشكلة؟` }); break; } }
  }
  for (const a of main.querySelectorAll('a[href]')) {
    const raw = a.getAttribute('href'), u = units.find((x) => a.contains(x.el) || x.el.contains(a)); if (!u || !mine(u, L) || /^(mailto|tel|blob|data):/.test(raw)) continue;
    const url = new URL(raw, base); if (url.origin !== location.origin) continue;
    const same = url.pathname.replace(/\.html$/, '') === base.pathname.replace(/\.html$/, '') && url.hash.length > 1;
    if (same ? !doc.getElementById(decodeURIComponent(url.hash.slice(1))) : !(await opens(url))) add('link', u.aid, hash(raw), { q: 'الرابط هذا ما يفتح. تبي تعدّله؟' });
  }
  for (const [file, fs] of Object.entries(S.map.fields ?? {})) { // التسجيل مفتوح ويومها راح
    if (!file.startsWith('events/') || (page !== 'events' && page !== file.replace(/\.yaml$/, ''))) continue;
    const v = (p) => fs.find((f) => f.path === p)?.value, day = v('endDate') || v('date'); if (v('registrationOpen') !== true || !day || dayKey(day) >= dayKey(Date.now())) continue;
    add('past', units.find((x) => x.aid.startsWith(`y:${file}#`))?.aid ?? A.page(page), hash(String(day)), { q: 'التسجيل مفتوح ويومها راح. هل فيها مشكلة؟', why: `تاريخها ${dayName(day)}` });
  }
  const head = A.page(page), miss = [!P.title && 'اسم الصفحة', !P.desc && 'الوصف'].filter(Boolean);
  if (miss.length) add('google', head, hash(miss.join()), { q: `${miss.join(' و')} في قوقل ناقص. تبي تعدّلها؟`, open: () => emit('ai:google', page) });
  const en = [...(P.noEn ?? []), ...(P.oldEn ?? [])];
  if (en.length) add('english', head, hash(en.join('|')), { q: `${count(en.length, 'مكان', 'مكانين', 'أماكن')} باقي إنجليزيها. تبي تعدّلها؟`, why: 'الـAI يكتبها مرة وحدة، وأنت تراجعها.', yes: 'انسخها للـAI', open: () => emit('ai:english', { page, texts: en }) });
  return out.filter(Boolean);
}

// ---------- المقاسات والغامق: نسخة مخفية من الصفحة ----------
const SIZES = [[390, 'الجوال'], [820, 'الآيباد'], [1280, 'اللابتوب']], rgb = (c) => { const n = (c.match(/[\d.]+/g) ?? []).map(Number); return /^color\(srgb/.test(c) ? n.map((v, i) => (i < 3 ? v * 255 : v)) : n; }, wait = (ms) => new Promise((r) => setTimeout(r, ms));
const lum = (c) => c.slice(0, 3).map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
function contrast(el, win) { // null لو وراه صورة أو لون شفاف: ما نقدر نحكم
  const fg = rgb(win.getComputedStyle(el).color); if (fg[3] !== undefined && fg[3] < .5) return null;
  for (let e = el; e; e = e.parentElement) {
    const c = win.getComputedStyle(e), b = rgb(c.backgroundColor); if (c.backgroundImage !== 'none' || /oklab|oklch|color\((?!srgb )/.test(c.backgroundColor + c.color)) return null;
    if (b.length && b[3] !== 0) { if (b[3] < .9) return null; const [x, y] = [lum(fg), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); }
    if (/absolute|fixed/.test(c.position)) return null; // ممكن وراه صورة مو أبوه
  }
  return null;
}
/** ظاهر فعلًا وما وراه صورة؟ كلام في ظهر بطاقة أو فوق صورة ما نحكم على لونه */
function plainly(el, doc) {
  const r = el.getBoundingClientRect(), all = doc.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2), i = all.findIndex((x) => x === el || el.contains(x));
  return i >= 0 && !all.slice(i).some((x) => !x.contains(el) && (/^(img|video|canvas|svg|picture)$/i.test(x.tagName) || x.closest('svg')));
}
function outside(el, w, win) {
  const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || (r.left > -4 && r.right < w + 4)) return false;
  for (let e = el; e && e !== win.document.body; e = e.parentElement) { const c = win.getComputedStyle(e); if (/auto|scroll|hidden|clip/.test(c.overflowX) || c.position === 'fixed' || c.visibility === 'hidden' || c.opacity === '0') return false; } return true;
}
/** يفتح الصفحة مخفية وفوقها المسودات، ويعطي طبقتها لدالة، وبعدها يشيلها */
export async function probe(page, fn) {
  const f = h('iframe', { class: 'st-probe', title: 'فحص', tabindex: '-1', 'aria-hidden': 'true' }); document.body.append(f);
  try { const old = f.contentDocument; f.contentWindow.location.replace(urlOf(page)); await loaded(f, old); await wait(900); return await fn(attach(f.contentDocument, page), f); } finally { f.remove(); }
}
/** شي طالع عن العرض، أو كلام يبان في وضع وما يبان في الثاني */
export async function screens(L, f) {
  const { win, doc } = L, units = unitsIn(doc.querySelector('main') ?? doc.body, L).filter((u) => !u.auto && mine(u, L)), out = new Map(), c = {};
  const add = (check, u, q) => { const id = `auto:${check}:${u.aid}`; if (!out.has(id)) out.set(id, { id, aid: u.aid, check, q, spot: cut(norm(u.text), 60), h: hash(u.text || u.aid) }); };
  const still = doc.createElement('style'); still.textContent = '*,*::before,*::after{transition:none!important}'; doc.head.append(still); // وإلا ينقاس اللون وهو في نص تغيّره
  for (const [w, name] of SIZES) { f.style.width = w + 'px'; await wait(250); for (const u of units) if (outside(u.el, w, win)) add('wide', u, `هذا طالع عن عرض الشاشة على ${name}. هل فيها مشكلة؟`); }
  const was = doc.documentElement.classList.contains('dm'), mode = (on1) => win.dispatchEvent(new win.StorageEvent('storage', { key: 'fic-mode', newValue: on1 ? 'dark' : 'light' })); // طريق الموقع نفسه (luxe-ideas.js)، وبلا ما يتغيّر اختيار صاحب الجهاز
  for (const dm of [false, true]) { mode(dm); await wait(300); c[dm] = units.map((u) => (u.kind === 'image' ? null : contrast(u.el, win))); }
  // ألوان الصفحة تتغيّر مع النزول، فما نسأل إلا بعد ما ننزل للمكان نفسه ونتأكد
  const odd = units.map((u, i) => [u, c.false[i], c.true[i]]).filter(([, a, b]) => a && b && (a < 1.6) !== (b < 1.6)).slice(0, 24);
  for (const dm of [false, true]) { const list = odd.filter(([, a, b]) => (dm ? b : a) < 1.6); if (!list.length) continue; mode(dm); for (const [u] of list) { u.el.scrollIntoView({ block: 'center', behavior: 'instant' }); await wait(500); const now = contrast(u.el, win); if (now && now < 1.6 && plainly(u.el, doc)) add('mode', u, `الكلام هنا ما يبان في الوضع ${dm ? 'الغامق' : 'الفاتح'}. هل فيها مشكلة؟`); } }
  mode(was);
  return [...out.values()];
}
const sized = new Map(); let busy = 0;
async function look() {
  const L = currentLayer(), my = ++busy; if (!L?.doc.querySelector('main')) return;
  const found = await checks(L); if (my !== busy || currentLayer() !== L) return;
  setMarks('site', [...asked(L), ...found, ...(sized.get(L.page) ?? []).map(({ h: hh, ...m }) => question(m, hh))]);
}
export const lookAgain = () => look();

export function start() {
  for (const [p, v] of Object.entries(S.map.pages)) for (const x of v.anchors ?? []) { const q = parseAid(x[2]); if (q?.k === 'yaml') pagesOfFile.set(q.file, (pagesOfFile.get(q.file) ?? new Set()).add(p)); }
  let t = 0; const later = () => { clearTimeout(t); t = setTimeout(look, 500); };
  on('page', ({ page }) => {
    for (const d of drawn.values()) d.its.forEach((i) => i.remove()); drawn.clear(); draw(); later();
    if (!sized.has(page)) setTimeout(() => { if (S.page === page && !sized.has(page) && !document.hidden) { sized.set(page, []); probe(page, screens).then((x) => { sized.set(page, x); if (x.length) later(); }, () => sized.delete(page)); } }, 4000); // أول ما يهدأ الجوال
  });
  on('drafts', later); on('state', later);
  // «عندي 5 دقايق»: أسئلة صفحاتي اللي ما انجاوبت
  quick(() => (S.ask ?? []).filter((x) => !S.asks?.[x.id]).map((x) => ({ label: x.q, page: x.page, aid: x.aid ?? x.id, run: async () => { if (!await go(x.page)) return; await look(); const m = marks().find((y) => y.id === x.id); if (m) { show(m.aid); openMarks(m.aid); } } })));
  addButton('more', { id: 'marks', group: 'page', label: 'اللي لقيته في الصفحة', order: 10, run: openList });
}
