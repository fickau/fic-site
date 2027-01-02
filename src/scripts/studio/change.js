// وش تغيّر، مثل ما يفهمه اللي بيعتمد: بطاقة الخبر الجديد بصورته وكلامه، والصورة قبل وبعد، والكلام كان وصار.
import { S, h, nameOf, currentLayer, parseAid, valueFor, cut, wide } from './core.js';
import { norm, srcKey } from '../../lib/studio-aid.js';

const block = (page, k) => S.map.pages[page]?.blocks?.find((b) => b.k === k);
/** اسم بطاقة من مفتاحها: news/x أو team/hr#members[0] أو goals[2] */
export function cardName(page, k, key) {
  const [f, path] = key.includes('/') ? [key.split('#')[0] + '.yaml', key.split('#')[1] ?? ''] : [(block(page, k)?.src ?? '').split('#')[0], key], rows = (S.map.strings ?? []).filter(([file, p]) => file === f && (!path || p === path || p.startsWith(path + '.')));
  const r = ['title', 'name', 'caption', 'q'].map((n) => rows.find(([, p]) => p === (path ? `${path}.${n}` : n))).find(Boolean) ?? rows[0]; return r ? cut(norm(r[2]), 50) : 'بطاقة';
}
/** اسم القسم بكلام الناس. قائمة بلا عنوان يجي اسمها من أول بطاقة فيها، فنقول اسم الصفحة بداله */
export function blockName(page, k) { const b = block(page, k); return !b?.label || b.cards?.some((c) => cardName(page, k, c) === cut(norm(b.label), 50)) ? nameOf(page) : cut(norm(b.label), 44); }

// ---------- الصورة ----------
/** صورة مرفوعة {img}، أو مسار كامل، أو اسم بلا امتداد (ناخذ امتداده من الملف أو من الصفحة نفسها) */
function picSrc(v, aid) {
  if (v?.img) return '/api/studio/image/' + v.img; const s = String(v?.src ?? v ?? '').replace(/^(\.{0,2}\/)+/, ''); if (/\.\w{3,4}$/.test(s)) return '/' + s;
  const p = parseAid(aid ?? ''), file = p?.k === 'yaml' && S.map.fields?.[p.file]?.find((x) => x.path === p.path)?.value; if (file && srcKey(file) === srcKey(s)) return '/' + file;
  const L = currentLayer(), u = L?.idx.units.find((x) => x.kind === 'image' && x.key === srcKey(s)); return u ? new URL(u.attrs[0][1], L.win.location.href).href : s ? `/${s}.jpg` : '';
}
const thumb = (label, v, aid, pos) => { const img = h('img', { alt: label, src: picSrc(v, aid) }); if (pos) img.style.objectPosition = wide() ? `${pos.x}% ${pos.y}%` : `${pos.mx}% ${pos.my}%`; return h('figure', { class: 'st-thumb' }, img, h('figcaption', {}, label)); };
function picture(im, pos) {
  const aid = (im ?? pos).aid, u = currentLayer()?.idx.byAid.get(aid)?.[0], now = im ? im.now : valueFor(aid, u?.base ?? pos.at?.src ?? '', 'image'), was = im ? im.was ?? u?.base : now;
  return h('div', { class: 'st-pic' }, h('p', {}, h('b', {}, im && pos ? 'تبدّلت الصورة، وتحرّكت داخل إطارها' : im ? 'تبدّلت الصورة' : 'نفس الصورة، وتحرّكت داخل إطارها')), h('div', { class: 'st-thumbs' }, was && thumb('كانت', was, aid, pos?.was), thumb('صارت', now, aid, pos?.now)));
}

// ---------- الكلام ----------
const DAY = /^\d{4}-\d\d-\d\d/, day = (v) => new Date(v).toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' });
const say = (v, f) => (v === null || v === undefined || v === '' ? 'فاضي' : typeof v === 'boolean' ? (v ? 'إيه' : 'لا') : DAY.test(v) ? day(v) : f?.options?.find(([k]) => k === v)?.[1] ?? (S.map.pages[v] ? `صفحة ${nameOf(v)}` : String(v)));
const two = (a, b) => h('div', { class: 'st-two' }, h('p', {}, h('small', {}, 'كان'), h('span', { dir: 'auto' }, a)), h('p', {}, h('small', {}, 'صار'), h('span', { dir: 'auto' }, b)));
/** شكل الصفحة في نتيجة قوقل */
export const google = (v, page) => h('div', { class: 'st-goo', role: 'img', 'aria-label': `في قوقل: ${v.title}. ${v.desc}` }, h('small', { dir: 'ltr' }, `${location.host} › ${page === 'index' ? '' : page}`), h('b', {}, cut(v.title + (S.map.pages[page]?.suffix ?? ''), 62)), h('p', {}, cut(v.desc ?? '', 156)));
/** خبر أو بند جديد: صورته وعنوانه وكلامه، وكل خانة باسمها */
function card(add, page, k) {
  const F = new Map((block(page, k)?.add ?? []).map((f) => [f.k, f])), pic = Object.values(add).find((v) => v?.img), texts = Object.entries(add).filter(([, v]) => typeof v === 'string' && v), head = ['title', 'name', 'q', 'caption', 'label'].find((n) => typeof add[n] === 'string' && add[n]) ?? texts[0]?.[0];
  return h('div', { class: 'st-new' }, pic && h('img', { alt: pic.alt ?? '', src: picSrc(pic) }), h('b', {}, String(add[head] ?? '')), texts.filter(([n]) => n !== head).map(([n, v]) => h('p', {}, h('small', {}, F.get(n)?.label ?? ''), h('span', { dir: 'auto' }, say(v, F.get(n))))));
}
const KIND = { faq: 'أسئلة وأجوبة', stats: 'أرقام', photos: 'صور', text: 'كلام', hold: 'مكان محجوز' };
function section(v) {
  return h('div', { class: 'st-new' }, h('small', {}, KIND[v.kind]), h('b', {}, v.title ?? ''), v.body && h('p', {}, v.body), v.kind === 'photos' ? h('div', { class: 'st-thumbs' }, v.items.slice(0, 4).map((x) => h('img', { alt: x.alt ?? '', src: picSrc(x) }))) : (v.items ?? []).map((x) => h('p', {}, h('small', {}, x.q ?? x.value), h('span', {}, x.a ?? x.label))));
}
const line = (...t) => h('p', {}, ...t);
function one(e) {
  const t = e.t ?? 'text', k = parseAid(e.aid)?.block ?? e.block, { was, now } = e;
  if (t === 'item') return now?.add ? h('div', { class: 'st-pic' }, line(h('b', {}, `جديد في «${blockName(e.page, k)}»`)), card(now.add, e.page, k)) : line(h('b', {}, now?.off ? 'انشالت من الصفحة: ' : now?.on ? 'رجعت للصفحة: ' : 'انشال بند جديد'), now ? `«${cardName(e.page, k, now.off ?? now.on)}»` : '');
  if (t === 'add') return now ? h('div', { class: 'st-pic' }, line(h('b', {}, `قسم جديد بعد «${blockName(e.page, k)}»`)), section(now)) : line(h('b', {}, 'انشال القسم اللي انضاف'));
  if (t === 'move') { const list = (now ?? []).filter((x) => x !== 'head' && !x.startsWith('add-')); return h('div', { class: 'st-pic' }, line(h('b', {}, e.at?.blocks ? 'ترتيب جديد للأقسام' : 'ترتيب جديد للبطاقات')), h('ol', { class: 'st-ol' }, list.slice(0, 8).map((x) => h('li', {}, e.at?.blocks ? blockName(e.page, x) : cardName(e.page, k, x)))), list.length > 8 && h('small', {}, `و${list.length - 8} بعدها`)); }
  if (t === 'size') return line(h('b', {}, `«${cardName(e.page, k, e.at?.key ?? '')}» `), now === 2 ? 'صارت كبيرة' : 'رجعت لمقاسها العادي');
  if (t === 'seo') return h('div', { class: 'st-pic' }, was && h('small', {}, 'كان'), was && google(was, e.page), h('small', {}, 'صار'), now ? google(now, e.page) : 'رجع لأصله');
  const p = parseAid(e.aid), f = t === 'field' && p?.k === 'yaml' ? S.map.fields?.[p.file]?.find((x) => x.path === p.path) : null;
  return h('div', { class: 'st-pic' }, f && line(h('b', {}, f.label)), t === 'link' && line(h('b', {}, 'تغيّر الرابط')), two(say(was, f), say(now, f)));
}
/** كل تعديلات المكان الواحد سوا. الصورة وتحريكها شي واحد عند اللي يعتمد */
export function changed(list) {
  const im = list.findLast((e) => e.t === 'image'), pos = list.findLast((e) => e.t === 'pos' && e.now), rest = list.filter((e) => e.t !== 'image' && e.t !== 'pos');
  return h('div', { class: 'st-pics' }, (im || pos) && picture(im, pos), rest.map(one));
}
