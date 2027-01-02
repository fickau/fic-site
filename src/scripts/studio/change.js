// وش تغيّر، مثل ما يفهمه اللي بيعتمد: بطاقة الخبر الجديد بصورته وكلامه، والصورة قبل وبعد، والكلام كان وصار.
import { S, h, nameOf, currentLayer, parseAid, valueFor, cut, wide } from './core.js';
import { cardName, block, noun, fresh, looks } from './names.js';
import { norm, srcKey } from '../../lib/studio-aid.js';

const name = (page, k, key) => cardName(key, page, k) || 'بطاقة';
/** اسم القسم بكلام الناس. قائمة بلا عنوان يجي اسمها من أول بطاقة فيها، فنقول اسم الصفحة بداله */
export function blockName(page, k) { const b = block(k, page), l = norm(b?.label); return !l || b.cards?.some((c) => norm(cardName(c, page, k)) === l) ? nameOf(page) : cut(l, 44); }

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
  const p = parseAid(aid), reel = im?.now?.img && p?.k === 'yaml' && S.map.clips?.includes(p.file);
  return h('div', { class: 'st-ch' }, h('p', {}, h('b', {}, im && pos ? 'تبدّلت الصورة، وتحرّكت داخل إطارها' : im ? 'تبدّلت الصورة' : 'نفس الصورة، وتحرّكت داخل إطارها')), h('div', { class: 'st-thumbs' }, was && thumb('كانت', was, aid, pos?.was), thumb('صارت', now, aid, pos?.now)), reel && h('p', {}, h('small', {}, im.now.clip ? 'المقطع القديم باقي فوقها' : 'وانشال المقطع القديم اللي كان فوقها')));
}

// ---------- الكلام ----------
const DAY = /^\d{4}-\d\d-\d\d/, day = (v) => new Date(v).toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' });
const say = (v, f) => (v === null || v === undefined || v === '' ? 'فاضي' : typeof v === 'boolean' ? (v ? 'إيه' : 'لا') : DAY.test(v) ? day(v) : f?.options?.find(([k]) => k === v)?.[1] ?? (S.map.pages[v] ? `صفحة ${nameOf(v)}` : String(v)));
const two = (a, b) => h('div', { class: 'st-two' }, h('p', {}, h('small', {}, 'كان'), h('span', { dir: 'auto' }, a)), h('p', {}, h('small', {}, 'صار'), h('span', { dir: 'auto' }, b)));
/** شكل الصفحة في نتيجة قوقل */
export const google = (v, page) => h('div', { class: 'st-goo', role: 'img', 'aria-label': `في قوقل: ${v.title}. ${v.desc}` }, h('small', { dir: 'ltr' }, `${location.host} › ${page === 'index' ? '' : page}`), h('b', {}, cut(v.title + (S.map.pages[page]?.suffix ?? ''), 62)), h('p', {}, cut(v.desc ?? '', 156)));
/** خبر أو بند جديد: صورته وعنوانه وكلامه، وكل خانة باسمها */
function card(add, page, k) {
  const F = new Map((block(k, page)?.add ?? []).map((f) => [f.k, f])), pic = Object.values(add).find((v) => v?.img), texts = Object.entries(add).filter(([, v]) => typeof v === 'string' && v), head = ['title', 'name', 'q', 'caption', 'label'].find((n) => typeof add[n] === 'string' && add[n]) ?? texts[0]?.[0];
  return h('div', { class: 'st-nc' }, pic && h('img', { alt: pic.alt ?? '', src: picSrc(pic) }), h('b', {}, String(add[head] ?? '')), texts.filter(([n]) => n !== head).map(([n, v]) => h('p', {}, h('small', {}, F.get(n)?.label ?? ''), h('span', { dir: 'auto' }, say(v, F.get(n))))));
}
const KIND = { faq: 'أسئلة وأجوبة', stats: 'أرقام', photos: 'صور', text: 'كلام', hold: 'مكان محجوز' };
function section(v) {
  return h('div', { class: 'st-nc' }, h('small', {}, KIND[v.kind]), h('b', {}, v.title ?? ''), v.body && h('p', {}, v.body), v.kind === 'photos' ? h('div', { class: 'st-thumbs' }, v.items.slice(0, 4).map((x) => h('img', { alt: x.alt ?? '', src: picSrc(x) }))) : (v.items ?? []).map((x) => h('p', {}, h('small', {}, x.q ?? x.value), h('span', {}, x.a ?? x.label))));
}
const line = (...t) => h('p', {}, ...t);
const dot = (x, k) => (k === 'c' || k === 'bg') && h('i', { class: x.hex ? '' : 'no', style: x.hex && `--c:${x.hex}`, 'aria-hidden': 'true' });
/** «لون «البرامج والأخبار»: أبيض ← ليموني» ومعه نقطتين باللونين */
export const styleLines = (d) => looks(d).map((x) => h('span', { class: 'st-sx' }, h('b', {}, x.head + ':'), x.from && h('span', { class: 'one' }, dot(x.from, x.k), x.from.name), x.from && h('span', { class: 'to', 'aria-label': 'صار' }, '←'), h('span', { class: 'one' }, dot(x.to, x.k), x.to.name)));
function one(e) {
  const t = e.t ?? 'text', k = parseAid(e.aid)?.block ?? e.block, { was, now } = e;
  if (t === 'item' && e.at?.blocks) return line(h('b', {}, now?.off ? 'انخفى قسم: ' : 'رجع قسم: '), `«${blockName(e.page, e.at.key ?? k)}»`);
  if (t === 'item') return now?.add ? h('div', { class: 'st-ch' }, line(h('b', {}, `${(n => (n ? fresh(n) : 'بطاقة جديدة'))(noun(block(k, e.page)?.src))} في «${blockName(e.page, k)}»`)), card(now.add, e.page, k)) : line(h('b', {}, now?.off ? 'انشالت من الصفحة: ' : now?.on ? 'رجعت للصفحة: ' : 'انشال بند جديد'), now ? `«${name(e.page, k, now.off ?? now.on)}»` : '');
  if (t === 'add') return now ? h('div', { class: 'st-ch' }, line(h('b', {}, `قسم جديد بعد «${blockName(e.page, k)}»`)), section(now)) : line(h('b', {}, 'انشال القسم اللي انضاف'));
  if (t === 'move') { const list = (now ?? []).filter((x) => x !== 'head' && !x.startsWith('add-')); return h('div', { class: 'st-ch' }, line(h('b', {}, e.at?.blocks ? 'ترتيب جديد للأقسام' : 'ترتيب جديد للبطاقات')), h('ol', { class: 'st-ol' }, list.slice(0, 8).map((x) => h('li', {}, e.at?.blocks ? blockName(e.page, x) : name(e.page, k, x)))), list.length > 8 && h('small', {}, `و${list.length - 8} بعدها`)); }
  if (t === 'size') return line(h('b', {}, `«${name(e.page, k, e.at?.key ?? '')}» `), now === 2 ? 'صارت كبيرة' : 'رجعت لمقاسها العادي');
  if (t === 'style') return h('div', { class: 'st-ch' }, styleLines(e));
  if (t === 'seo') return h('div', { class: 'st-ch' }, was && h('small', {}, 'كان'), was && google(was, e.page), h('small', {}, 'صار'), now ? google(now, e.page) : 'رجع لأصله');
  const p = parseAid(e.aid), f = t === 'field' && p?.k === 'yaml' ? S.map.fields?.[p.file]?.find((x) => x.path === p.path) : null;
  return h('div', { class: 'st-ch' }, f && line(h('b', {}, f.label)), t === 'link' && line(h('b', {}, 'تغيّر الرابط')), two(say(was, f), say(now, f)));
}
/** كل تعديلات المكان الواحد سوا. الصورة وتحريكها شي واحد عند اللي يعتمد */
export function changed(list) {
  const im = list.findLast((e) => e.t === 'image'), pos = list.findLast((e) => e.t === 'pos' && e.now), rest = list.filter((e) => e.t !== 'image' && e.t !== 'pos');
  return h('div', { class: 'st-chs' }, (im || pos) && picture(im, pos), rest.map(one));
}
