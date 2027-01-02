// فحص الموقع بعد البناء: يمرّ على كل صفحة في dist ويطبع ما يحتاج تصحيحًا قبل النشر.
// لا يوقف البناء (حتى لا يتعطل النشر بسبب تنبيه)، إلا مع --strict: node scripts/check-site.mjs --strict
// يفحص: رابط أو ملف داخلي غير موجود، عنوان رئيسي واحد لكل صفحة، عنوان ووصف غير مكررين، صور بلا نص بديل أو مقاس،
// صورة المشاركة موجودة، ومحتوى تجريبي «(مثال)» ما زال في الموقع.
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';

const DIST = process.env.DIST_DIR || 'dist';
if (!existsSync(DIST)) { console.log('check: لا يوجد مجلد dist. شغّل npm run build أولًا.'); process.exit(0); }
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
const pages = walk(DIST).filter((f) => f.endsWith('.html'));
const problems = [], notes = [];
const titles = new Map(), descs = new Map();
let links = 0, samples = 0;
const unesc = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
// بعد ربط الدومين الروابط من جذر الموقع وبلا .html: /about يعني الملف about.html، و / يعني index.html
const SITE = process.env.SITE_URL, BASE = SITE ? new URL(SITE).pathname.replace(/\/?$/, '/') : null;
const isFile = (t) => existsSync(t) && statSync(t).isFile();
const found = (t) => isFile(t) || isFile(t.replace(/\/$/, '') + '.html') || isFile(join(t, 'index.html'));
const locate = (u, f) => (BASE && u.startsWith(BASE) ? join(DIST, u.slice(BASE.length)) : u.startsWith('/') ? join(DIST, u) : resolve(dirname(f), u));
// عنوان الموقع كما كُتب في صورة مشاركة الرئيسية: الدومين، أو العنوان الحالي قبله
const ogOf = (html) => (html.match(/<meta property="og:image" content="([^"]+)"/) || [])[1];
const HOME = (() => { try { return new URL(ogOf(readFileSync(join(DIST, 'index.html'), 'utf8'))).origin; } catch (e) { return ''; } })();

for (const f of pages) {
  const html = readFileSync(f, 'utf8'), page = f.slice(DIST.length + 1).split('\\').join('/');
  const body = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');
  // روابط وملفات داخلية
  for (const m of body.matchAll(/\s(?:href|src|poster|data-clip|data-bg)="([^"]+)"/g)) {
    const u = unesc(m[1]);
    if (/^([a-z][a-z0-9+.-]*:|#|\/\/)/i.test(u) || !u) continue;
    links++;
    if (!found(locate(decodeURI(u.split('#')[0].split('?')[0]), f))) problems.push(`${page}: رابط أو ملف غير موجود: ${u}`);
  }
  // صفحة الخطأ تظهر على أي رابط غلط: رابط نسبي فيها ينكسر داخل المجلدات
  if (/^(en\/)?404\.html$/.test(page)) for (const m of html.matchAll(/\s(?:href|src|data-idx)="(\.[^"]*)"|url\(["']?(\.[^"')]*)/g)) problems.push(`${page}: رابط نسبي في صفحة الخطأ: ${m[1] ?? m[2]}`);
  for (const m of body.matchAll(/\ssrcset="([^"]+)"/g)) for (const part of m[1].split(',')) {
    const u = unesc(part.trim().split(/\s+/)[0]);
    if (!u || /^([a-z][a-z0-9+.-]*:|\/\/)/i.test(u)) continue;
    links++;
    if (!found(locate(decodeURI(u), f))) problems.push(`${page}: صورة غير موجودة في srcset: ${u}`);
  }
  // صورة المشاركة: رابطها كامل (واتساب وX لا يقرآن النسبي)، وملفها موجود في البناء لو كانت من الموقع نفسه
  const og = ogOf(html);
  if (og && !/^https?:\/\//.test(og)) problems.push(`${page}: رابط صورة المشاركة ناقص، والمطلوب رابط كامل: ${og}`);
  else if (og && new URL(og).origin === HOME && !isFile(locate(decodeURI(new URL(og).pathname), f))) problems.push(`${page}: صورة المشاركة غير موجودة: ${og}`);
  // ملف تطبيق الويب (أيقونة الشاشة الرئيسية): في كل صفحة، والإنجليزية تشير للنسخة الإنجليزية
  const mf = (html.match(/<link rel="manifest" href="([^"]+)"/) || [])[1];
  if (!mf) problems.push(`${page}: بلا رابط ملف تطبيق الويب (manifest)`);
  else if (page.startsWith('en') && !/manifest-en\.json$/.test(mf)) problems.push(`${page}: صفحة إنجليزية تشير لملف التطبيق العربي: ${mf}`);
  else if (!page.startsWith('en') && /manifest-en\.json$/.test(mf)) problems.push(`${page}: صفحة عربية تشير لملف التطبيق الإنجليزي: ${mf}`);
  // عنوان رئيسي واحد
  const h1 = (body.match(/<h1[\s>]/g) || []).length;
  if (h1 !== 1) problems.push(`${page}: فيها ${h1} عنوان رئيسي (h1)، والمطلوب واحد`);
  // العنوان والوصف
  const title = (html.match(/<title>([^<]*)<\/title>/) || [])[1]?.trim();
  const desc = (html.match(/<meta name="description" content="([^"]*)"/) || [])[1]?.trim();
  if (!title) problems.push(`${page}: بلا عنوان (title)`);
  if (!desc) problems.push(`${page}: بلا وصف (description)`);
  if (title) titles.set(title, [...(titles.get(title) || []), page]);
  if (desc && !page.endsWith('404.html')) descs.set(desc, [...(descs.get(desc) || []), page]);
  if (desc && (desc.length < 50 || desc.length > 200) && !/\(مثال\)|هذا مثال|example/i.test(desc)) notes.push(`${page}: طول الوصف ${desc.length} حرفًا (الأفضل بين 50 و200)`);
  // الصور
  for (const im of body.matchAll(/<img\b[^>]*>/g)) {
    if (!/\salt[=\s>]/.test(im[0])) problems.push(`${page}: صورة بلا نص بديل (alt): ${im[0].slice(0, 70)}`);
    if (!/\swidth=/.test(im[0]) || !/\sheight=/.test(im[0])) notes.push(`${page}: صورة بلا مقاس (width/height): ${(im[0].match(/src="([^"]+)"/) || [])[1] || ''}`);
  }
  if (!page.startsWith('en') && /\(مثال\)/.test(body)) samples++;
}
// محتوى ملفي تطبيق الويب: أيقوناتهما ورابط البداية موجودة
for (const mfile of ['manifest.json', 'manifest-en.json']) {
  const mp = join(DIST, mfile);
  if (!isFile(mp)) { problems.push(`${mfile}: غير موجود في dist`); continue; }
  try {
    const j = JSON.parse(readFileSync(mp, 'utf8'));
    for (const ic of j.icons || []) if (!isFile(join(DIST, ic.src))) problems.push(`${mfile}: أيقونة غير موجودة: ${ic.src}`);
    const start = j.start_url || '';
    const target = BASE && start.startsWith(BASE) ? join(DIST, start.slice(BASE.length)) : resolve(DIST, start);
    if (!found(target)) problems.push(`${mfile}: رابط البداية غير موجود: ${start}`);
    if (!(j.icons || []).some((i) => i.purpose === 'maskable')) notes.push(`${mfile}: بلا أيقونة maskable (أندرويد يقصّ الأيقونة العادية)`);
  } catch (e) { problems.push(`${mfile}: ملف JSON غير صالح`); }
}
// فهرس البحث: كل نتيجة لها صفحة موجودة، ومكان موجود داخلها، ولا تدخله الصفحات المخفية
const ids = new Map();
const idsOf = (f) => { if (!ids.has(f)) ids.set(f, new Set([...readFileSync(f, 'utf8').matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))); return ids.get(f); };
for (const sfile of ['search.json', 'search-en.json']) {
  const sp = join(DIST, sfile);
  if (!isFile(sp)) { problems.push(`${sfile}: غير موجود في dist`); continue; }
  const { items } = JSON.parse(readFileSync(sp, 'utf8'));
  if (!items.some((h) => h.k === 0)) problems.push(`${sfile}: بلا صفحات`);
  for (const h of items) {
    const [u, id] = h.u.split('#'), t = u ? locate(u, sp) : join(DIST, sfile === 'search.json' ? 'index.html' : 'en.html');
    const file = [t, t.replace(/\/$/, '') + '.html', join(t, 'index.html')].find(isFile);
    if (!file) problems.push(`${sfile}: نتيجة بلا صفحة: ${h.t} (${h.u})`);
    else if (id && !idsOf(file).has(id)) problems.push(`${sfile}: مكان غير موجود في الصفحة: ${h.t} (${h.u})`);
    if (/(^|\/)(behind|requests|404)(\.html)?$/.test(u) || (file && !/<meta property="og:image"/.test(readFileSync(file, 'utf8')))) problems.push(`${sfile}: صفحة مخفية في البحث: ${h.u}`);
  }
}
for (const [t, ps] of titles) if (ps.length > 1) problems.push(`عنوان مكرر في ${ps.length} صفحات: «${t}» (${ps.join('، ')})`);
for (const [d, ps] of descs) if (ps.length > 1) notes.push(`وصف مكرر في ${ps.length} صفحات: ${ps.join('، ')}`);
if (samples) notes.push(`محتوى تجريبي «(مثال)» ما زال ظاهرًا في ${samples} صفحة. يُحذف قبل الإطلاق.`);

console.log(`check: ${pages.length} صفحة، ${links} رابطًا وملفًا داخليًا` + (problems.length ? `، ${problems.length} مشكلة:` : '، بلا مشاكل.'));
for (const p of problems.slice(0, 40)) console.log('  ✗', p);
if (notes.length) { console.log(`  ملاحظات (${notes.length}):`); for (const n of [...new Set(notes)].slice(0, 25)) console.log('  -', n); }
if (problems.length && process.argv.includes('--strict')) process.exit(1);
