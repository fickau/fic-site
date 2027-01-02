// خريطة صفحة الشغل: آخر البناء يكمّل dist/studio-map.json (اللي بدأه studio-html.mjs) بعناوين قوقل، وخانات الملفات وشروطها، وما ينقصه إنجليزي،
// ويكتب dist/studio-en.json (مفتاح عربي ← إنجليزي). شكلها في /tmp/aud/studio/map.md. ما فيها شي مو منشور أصلًا.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'parse5';
import { deptOfPage, deptOfFile } from '../src/lib/studio-depts.js';
import { norm, fromPath } from '../src/lib/studio-aid.js';
import { AR, enKey } from '../src/lib/en-key.js';
import { loadContent, eachValue, readPages, FIXED, isImage, limits } from './studio-lib.mjs';

const DIST = process.env.DIST_DIR || 'dist', file = join(DIST, 'studio-map.json');
const map = JSON.parse(readFileSync(file, 'utf8')), content = loadContent(), PAGES = readPages();
const pairs = JSON.parse(readFileSync('src/content/i18n/en.json', 'utf8')).pairs, en = new Map(pairs.map((p) => [norm2(p.ar), p]));
function norm2(s) { return s.replace(/\s+/g, ' ').trim(); }
const CLUB = ' | نادي التمويل والاستثمار', AR_ONLY = /^behind(\/|$)/;
const unesc = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

// ——— كل صفحة: عنوانها ووصفها، وقسمها، وما ينقصه إنجليزي (من الصفحة الإنجليزية نفسها: نص بقي عربي) ———
for (const [page, p] of Object.entries(map.pages)) {
  if (page === '*') { p.dept = 'all'; continue; }
  const html = readFileSync(join(DIST, p.file), 'utf8'), full = unesc(html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '');
  Object.assign(p, { title: full.endsWith(CLUB) ? full.slice(0, -CLUB.length) : full, suffix: full.endsWith(CLUB) ? CLUB : '', desc: unesc(html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? ''), dept: deptOfPage(page) });
  if (AR_ONLY.test(page)) { p.en = false; continue; }
  const no = new Set(), old = new Set(), at = (n, k) => n.attrs?.find((a) => a.name === k);
  const see = (t) => { const x = enKey(t).key; if (!AR.test(x)) return; const q = en.get(x); if (!q) no.add(norm(t)); else if (q.old) old.add(norm(t)); };
  const go = (n) => { if (n.nodeName === '#text') { see(n.value); return; } if (/^(script|style|svg|noscript|template|nav)$/.test(n.tagName ?? '') || at(n, 'data-ar') || at(n, 'data-en')) return; (n.childNodes ?? []).forEach(go); };
  const find = (n) => (n.tagName === 'main' ? n : (n.childNodes ?? []).map(find).find(Boolean));
  go(find(parse(html))); see(p.title); see(p.desc);
  p.noEn = [...no]; p.oldEn = [...old];
}

// ——— كلام الملفات وخاناتها ———
const URLISH = /^(https?:|mailto:|images\/|files\/)/;
map.strings = [];
for (const [f, d] of Object.entries(content)) eachValue(d, (arr, v) => { const path = fromPath(arr); if (typeof v !== 'string' || !v || FIXED(f, path) || isImage(path) || URLISH.test(v) || f.startsWith('members/') || d.consent === false || /^\d{4}-\d\d-\d\d/.test(v)) return; map.strings.push([f, path, v]); });
const KIND = { meeting: 'لقاء', course: 'دورة', workshop: 'ورشة', initiative: 'مبادرة', visit: 'زيارة' };
// خانات البطاقة في لوح «التاريخ والمكان والرابط»: الاسم كما يشوفه العضو. [] = لكل عنصر في القائمة
const FIELDS = {
  events: { title: 'الاسم', kind: ['النوع', KIND], date: 'التاريخ', endDate: 'آخر يوم (لو أكثر من يوم)', time: 'الوقت', place: 'المكان', mapUrl: 'رابط الخريطة', speaker: 'الضيف', section: 'لمن؟', registrationOpen: 'التسجيل مفتوح', registerUrl: 'رابط التسجيل', summary: 'الوصف القصير', details: 'التفاصيل', audience: 'لمن هذه الفعالية', rules: 'ضوابط الحضور', image: 'الصورة', wide: 'الصورة بالعرض' },
  news: { title: 'العنوان', date: 'التاريخ', summary: 'الخبر', image: 'الصورة', link: 'الرابط', linkLabel: 'كلام الرابط' },
  photos: { caption: 'وصف الصورة', image: 'الصورة', event: 'الفعالية' },
  articles: { title: 'العنوان', kind: 'النوع', date: 'التاريخ', author: 'الجهة', readingMinutes: 'دقائق القراءة', summary: 'الملخص', 'authors[].name': 'الكاتب', 'authors[].url': 'حساب الكاتب', 'supervisors[].name': 'المشرف', 'supervisors[].url': 'حساب المشرف', 'leaders[].name': 'القائد', 'leaders[].role': 'منصبه', 'leaders[].url': 'حسابه' },
  newsletter: { title: 'العنوان', date: 'التاريخ', summary: 'الملخص', question: 'سؤال الأسبوع' },
  membership: { name: 'الاسم', audience: 'لمن؟', open: 'التقديم مفتوح', formUrl: 'رابط التقديم', members: 'عدد الأعضاء' },
  team: { mandate: 'وصف القسم', 'members[].name': 'الاسم', 'members[].role': 'المنصب', 'members[].link': 'حساب لينكدإن', 'members[].photo': 'الصورة', 'members[].headline': 'السطر التعريفي', 'members[].bio': 'النبذة' },
  boards: { title: 'العنوان', lead: 'السطر تحت العنوان', 'members[].name': 'الاسم', 'members[].role': 'المنصب', 'members[].link': 'حساب لينكدإن', 'members[].photo': 'الصورة', 'members[].bio': 'النبذة' },
  partners: { name: 'الاسم', logo: 'الشعار', url: 'الرابط', relation: 'نوع العلاقة' },
  announcements: { title: 'العنوان', text: 'الكلام', link: 'الرابط', linkLabel: 'كلام الرابط', image: 'الصورة', active: 'ظاهر', from: 'يبدأ', until: 'ينتهي' },
  site: { 'social.x': 'حساب X', 'social.instagram': 'حساب إنستقرام', 'social.tiktok': 'حساب تيك توك', 'social.linkedin': 'حساب لينكدإن', newsletterSignupUrl: 'رابط الاشتراك في النشرة', contactFormUrl: 'رابط نموذج التواصل', notifyUrl: 'رابط نموذج التنبيه' },
  record: { 'meetings[].title': 'اللقاء', 'meetings[].count': 'عدد الحضور' },
};
// ما ينضاف بند جديد إلا بهالخانات. والباقي من قيمته الافتراضية
const ADD = {
  news: ['title', 'date', 'summary', 'image', 'link'], photos: ['image', 'caption', 'event'], events: ['title', 'kind', 'date', 'time', 'place', 'speaker', 'summary', 'image', 'registerUrl', 'registrationOpen'], partners: ['name', 'logo', 'url'],
  'team#members': ['name', 'role', 'link'], 'boards#members': ['name', 'role', 'bio', 'photo', 'link'], 'about#goals': [''], 'about#values': ['title', 'body'], 'about#whyJoin': ['title', 'body'], 'about#memberGets': [''], 'about#faq': ['q', 'a'],
  'about#partnerValue': ['title', 'body'], 'about#partnerSectors': ['title', 'body'], 'about#partnerTypes': [''], 'about#partnerSteps': [''], 'membership#points': [''], 'newsletter#stats': ['label', 'value', 'note', 'trend'], 'newsletter#sections[].items': ['title', 'body'],
  'articles#authors': ['name', 'url'], 'articles#supervisors': ['name', 'url'], 'members#names': [''],
};
const WORD = { title: 'العنوان', body: 'الكلام', q: 'السؤال', a: 'الجواب', '': 'الكلام', label: 'الاسم', value: 'الرقم', note: 'ملاحظة', trend: 'الاتجاه', name: 'الاسم', url: 'الرابط', role: 'المنصب', bio: 'النبذة', photo: 'الصورة', link: 'حساب لينكدإن' };
try { map.limits = await limits(); } catch (e) { map.limits = {}; console.log('studio: ما قدرت أقرأ شروط الخانات من content.config.ts'); }
// خانة مطلوبة ما تنحفظ فاضية، إلا الاثنتين اللي تقبلهم الصفحة فاضية
for (const [c, l] of Object.entries(map.limits)) for (const [k, x] of Object.entries(l)) if (x[3] && x[2] === 'text' && !x[0] && !(c === 'about' && /^(intro|base|strategy\.intro)$/.test(k))) x[0] = 1;
map.limits.seo = { title: [2, 70, 'text', 1], desc: [50, 200, 'text', 1] };
const LINK = /(^|\.)(url|link|mapUrl|registerUrl|formUrl|\w+Url)$|^social\./, LONG = /(^|\.)(body|bio|details|rules|summary|lead|text)$/;
const typeOf = (c, k, rule) => (isImage(k) ? 'image' : LINK.test(k) ? 'url' : rule?.[2] === 'text' && LONG.test(k) ? 'long' : rule?.[2] ?? 'text');
const events = Object.entries(content).filter(([f]) => f.startsWith('events/')).map(([f, d]) => [f.slice(7, -5), d.title]);
const choices = (c, k, rule, names) => (c === 'photos' && k === 'event' ? events : rule?.[4]?.map((v) => [v, names?.[v] ?? (k === 'trend' ? { up: 'طالع', down: 'نازل', flat: 'ثابت' }[v] : v)]));
const get = (o, arr) => arr.reduce((x, k) => x?.[k], o);
// بطاقات فوق صورتها مقطع قصير: اللي يبدّل صورتها ينقال له إن المقطع انشال
map.clips = Object.entries(content).filter(([f, d]) => /^(events|photos)\//.test(f) && d.clip).map(([f]) => f);
map.fields = {};
for (const [f, d] of Object.entries(content)) {
  const c = f.split('/')[0], list = []; if (!FIELDS[c]) continue;
  for (const [k, l] of Object.entries(FIELDS[c])) {
    const rule = map.limits[c]?.[k], [label, names] = [l].flat(), [head, tail] = k.split('[].');
    const add = (path, v) => { const o = choices(c, k, rule, names); list.push({ path, label, type: o ? 'select' : typeOf(c, k, rule), value: v ?? null, ...(rule?.[3] && { req: true }), ...(o && { options: o }) }); };
    if (tail) (d[head] ?? []).forEach((x, i) => add(`${head}[${i}].${tail}`, x[tail])); else add(k, get(d, k.split('.')));
  }
  map.fields[f] = list;
}
for (const [page, p] of Object.entries(map.pages)) for (const b of p.blocks ?? []) {
  const [src, q] = (b.src ?? '').split('?'), [f, path] = src.split('#'), c = f.split('/')[0], k = path ? `${c}#${path.replace(/\[\d+\]/g, '[]')}` : f, want = ADD[k]; if (!want || (path && !deptOfFile(f, path))) continue;
  const base = path ? `${path.replace(/\[\d+\]/g, '[]')}[]` : '', preset = Object.fromEntries(new URLSearchParams(q ?? ''));
  b.add = want.filter((w) => !(w in preset)).map((w) => { const key = [base, w].filter(Boolean).join('.'), rule = map.limits[c]?.[key], l = [FIELDS[c]?.[path ? `${path}[].${w}` : w]].flat()[0] ?? WORD[w], o = choices(c, w, rule, c === 'events' ? KIND : null); return { k: w, label: l, type: o ? 'select' : typeOf(c, w || 'body', rule), ...((rule?.[3] || w === 'image' && c === 'photos') && { req: true }), ...(o && { options: o }), ...(rule?.[1] && { max: rule[1] }) }; });
  if (Object.keys(preset).length) b.preset = preset;
}

// ——— أسماء الناس المنشورة بالعربي والإنجليزي (لفحص «مكتوب بشكل ثاني») ———
const names = new Set();
for (const [f, d] of Object.entries(content)) { if (/^(team|boards)\//.test(f)) d.members?.forEach((m) => names.add(norm(m.name))); if (f.startsWith('articles/')) for (const k of ['authors', 'supervisors', 'leaders']) d[k]?.forEach((m) => names.add(norm(m.name))); if (f.startsWith('members/')) String(d.names ?? '').split('\n').map(norm).filter(Boolean).forEach((n) => names.add(n)); }
map.names = [...names].map((ar) => ({ ar, en: en.get(enKey(ar).key)?.en ?? null }));
map.done = PAGES._done ?? [];
writeFileSync(file, JSON.stringify(map));
writeFileSync(join(DIST, 'studio-en.json'), JSON.stringify(Object.fromEntries(pairs.map((p) => [norm2(p.ar), p.en]))));
console.log(`studio: الخريطة جاهزة، ${map.strings.length} نص و${Object.values(map.fields).flat().length} خانة`);
