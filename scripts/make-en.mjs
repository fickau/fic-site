// النسخة الإنجليزية: تُبنى تلقائيًا من الصفحات العربية الجاهزة في dist، حتى تبقى مطابقة لها في كل شيء
// (نفس الصفحات، نفس الشكلين، نفس الحركة)، والفرق الوحيد هو النص والاتجاه.
//
// كيف تشتغل: بعد `astro build` يمرّ هذا السكربت على كل صفحة عربية، يبدّل كل نص عربي بترجمته من
// src/content/i18n/en.json (تُعدَّل من لوحة التحرير: «الترجمة الإنجليزية»)، ويكتب النسخة في dist/en/…
// (الرئيسية: dist/en.html). الأرقام والتواريخ والأوقات تُنقل كما هي: في مفتاح الترجمة يُكتب مكانها {}
// وفي الترجمة {1} و{2}… بترتيب ظهورها.
//
// النشرة الأسبوعية والأبحاث محتواها عربي: الصفحة نفسها لها نسخة إنجليزية (القوائم والعناوين والأزرار)، والعنصر الذي عليه data-ar
// يبقى نصه عربيًا كما نُشر وباتجاهه، وقبل أول عنصر عليه data-ar="note" سطر يقول إن المحتوى بالعربية. فزر EN يفتح نفس الصفحة دائمًا (ملاحظة تالا، 31 ديسمبر).
// العنصر الذي عليه data-en="…" نصه الإنجليزي مكتوب معه، ويغلب ملف الترجمة.
// نص عربي بلا ترجمة يبقى عربيًا في الصفحة الإنجليزية (باتجاهه)، ويطبع السكربت قائمة بما ينقص.
//
// node scripts/make-en.mjs            يبني النسخة الإنجليزية
// node scripts/make-en.mjs --missing  يطبع النصوص التي تنقصها ترجمة (JSON) ولا يكتب شيئًا
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, existsSync } from 'node:fs';
import { join, dirname, posix } from 'node:path';
import { SEARCH_PAGES, SEARCH_SKIP, SUGGESTED } from '../src/lib/search-pages.js';

const DIST = process.env.DIST_DIR || 'dist';
const onlyMissing = process.argv.includes('--missing');
const dict = new Map(JSON.parse(readFileSync('src/content/i18n/en.json', 'utf8')).pairs.map((p) => [norm(p.ar), p.en]));
const AR = /[\u0600-\u06FF]/;
const MONTHS = { يناير: 'January', فبراير: 'February', مارس: 'March', أبريل: 'April', مايو: 'May', يونيو: 'June', يوليو: 'July', أغسطس: 'August', سبتمبر: 'September', أكتوبر: 'October', نوفمبر: 'November', ديسمبر: 'December' };
const MON = Object.keys(MONTHS).join('|');
const SKIP = (p) => /^(behind|requests|certificates)(\/|\.html$)/.test(p); // صفحات عربية فقط
const enPath = (p) => (p === 'index.html' ? 'en.html' : 'en/' + p);
// بعد ربط الدومين الروابط من جذر الموقع وبلا .html (انظر src/lib/url.ts). BASE: مسار الجذر، ROOT: رابطه الكامل.
const SITE = process.env.SITE_URL || '';
const BASE = SITE ? new URL(SITE).pathname.replace(/\/?$/, '/') : null;
const ROOT = SITE ? new URL(BASE, SITE).href : null;
const cleanPath = (file) => file.replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, ''); // en/about.html ← en/about
const fileOf = (p) => (p === '' ? 'index.html' : /\.[a-z0-9]+$/i.test(p) ? p : p + '.html'); // about ← about.html
const missing = new Map();

function norm(s) { return s.replace(/\s+/g, ' ').trim(); }

// يترجم نصًا واحدًا. يرجع النص نفسه لو ما فيه عربي، أو لو ما له ترجمة (ويسجّله ناقصًا).
function tr(raw, where) {
  if (!AR.test(raw)) return raw;
  const lead = raw.match(/^\s*/)[0], tail = raw.match(/\s*$/)[0];
  const vals = [];
  let key = norm(raw)
    .replace(new RegExp(`(\\d{1,2}) (${MON}) (\\d{4})`, 'g'), (_, d, m, y) => { vals.push(`${d} ${MONTHS[m]} ${y}`); return '{}'; })
    .replace(/(\d{1,2}:\d{2}(?: [–-] \d{1,2}:\d{2})?) (مساءً|صباحًا)/g, (_, t, p) => { vals.push(`${t} ${p === 'مساءً' ? 'PM' : 'AM'}`); return '{}'; })
    .replace(/[+\-−]?\d[\d,.]*%?/g, (n) => { vals.push(n); return '{}'; });
  if (MONTHS[key]) return lead + MONTHS[key] + tail;
  const en = dict.get(key);
  if (en === undefined) {
    // عنوان صفحة بلا ترجمة («اسم المقال | نادي…»): يبقى الاسم، ويتبدّل اسم النادي
    const t = key.match(/^(.+) \| نادي التمويل والاستثمار$/);
    if (t && !vals.length) return lead + tr(t[1], where) + ' | Finance & Investment Club' + tail;
    if (!missing.has(key)) missing.set(key, where);
    return raw;
  }
  return lead + en.replace(/\{(\d+)\}/g, (_, i) => vals[i - 1] ?? '') + tail;
}

const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
if (!onlyMissing) rmSync(join(DIST, 'en'), { recursive: true, force: true });
const pages = walk(DIST).filter((f) => f.endsWith('.html')).map((f) => f.slice(DIST.length + 1).split('\\').join('/')).filter((p) => !/(^|\/)en(\/|\.html$)/.test(p));
const hasEn = new Set(pages.filter((p) => !SKIP(p)));

// رابط نسبي من صفحة إلى هدف داخل الموقع. صفحة الخطأ تظهر على أي رابط غلط مهما كان عمقه، فروابطها من جذر الموقع (src/lib/url.ts)
const rel = (fromPage, target) => { if (/^(en\/)?404\.html$/.test(fromPage)) return '/' + target; const r = posix.relative(posix.dirname(fromPage), target); return r.startsWith('.') ? r : './' + r; };
// رابط من صفحة إلى صفحة: نسبي في المعاينة، ومن الجذر بلا .html بعد ربط الدومين
const link = (fromPage, target) => (BASE ? BASE + cleanPath(target) : rel(fromPage, target));
const isLocal = (u) => u && !/^(#|[a-z][a-z0-9+.-]*:|\/\/)/i.test(u);
// يعيد كتابة رابط نسبي من الصفحة العربية src ليصلح من الصفحة الإنجليزية out. روابط الصفحات تتحول لنسختها الإنجليزية.
function reurl(u, src, out) {
  if (!isLocal(u)) return u;
  const m = u.match(/^([^#?]*)(.*)$/);
  if (!m[1]) return u;
  if (BASE) {
    if (!m[1].startsWith(BASE)) return u;
    const file = fileOf(m[1].slice(BASE.length).replace(/\/$/, ''));
    return hasEn.has(file) ? BASE + cleanPath(enPath(file)) + m[2] : u;
  }
  const site = posix.normalize(posix.join(posix.dirname(src), m[1]));
  return rel(out, hasEn.has(site) ? enPath(site) : site) + m[2];
}

const TAG = /<(?:[^>"']|"[^"]*"|'[^']*')*>/g;
const TEXT_ATTRS = ['alt', 'aria-label', 'title', 'placeholder', 'data-cap', 'data-dark', 'data-light', 'data-on', 'data-off', 'data-kicker', 'data-line', 'data-line2', 'data-say', 'data-done', 'data-title', 'data-group', 'data-r'];
const URL_ATTRS = ['href', 'src', 'poster', 'data-clip', 'data-more', 'data-logo'];
const unesc = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escText = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// keep: وسم داخل محتوى يبقى عربيًا، فتتبدّل روابطه فقط
function tag(t, src, out, keep = false) {
  if (/^<\//.test(t) || /^<!/.test(t)) return t;
  const name = t.match(/^<([a-zA-Z0-9-]+)/)?.[1]?.toLowerCase();
  let s = t.replace(/([a-zA-Z_:][\w:.-]*)\s*=\s*"([^"]*)"/g, (all, attr, val) => {
    const a = attr.toLowerCase();
    if (keep && !URL_ATTRS.includes(a)) return all;
    // اسم الشخص في حشد الأعضاء: يُترجم، ويبقى أصله في data-k فيلقاه البحث بالعربي والإنجليزي (src/components/TeamCrowd.astro)
    if (a === 'data-n' && AR.test(val)) return `data-n="${esc(tr(unesc(val), src))}" data-k="${val}"`;
    if (TEXT_ATTRS.includes(a) || (a === 'content' && AR.test(val))) return `${attr}="${esc(tr(unesc(val), src))}"`;
    if (URL_ATTRS.includes(a)) {
      if (a === 'href' && /^mailto:/i.test(val) && val.includes('?')) return `${attr}="${esc(mail(unesc(val), src))}"`;
      return `${attr}="${esc(reurl(unesc(val), src, out))}"`;
    }
    if (a === 'style' && val.includes('url(')) return `${attr}="${esc(cssUrls(unesc(val), src, out))}"`;
    return all;
  });
  if (name === 'html') s = s.replace(/lang="ar"/, 'lang="en"').replace(/dir="rtl"/, 'dir="ltr"');
  if (/\sclass="site[ "]/.test(s)) s = s.replace(/lang="ar"/, 'lang="en"').replace(/dir="rtl"/, 'dir="ltr"').replace(/class="(site[^"]*)"/, 'class="$1 en"');
  return s;
}
const cssUrls = (css, src, out) => css.replace(/url\((["']?)([^)"']+)\1\)/g, (_, q, u) => `url(${q}${reurl(u, src, out)}${q})`);
// رسالة البريد الجاهزة (زر «نبّهني»): العنوان والنص يُترجمان سطرًا سطرًا
function mail(href, src) {
  const [to, q] = href.split('?');
  return to + '?' + q.split('&').map((kv) => { const [k, v = ''] = kv.split('='); return k + '=' + encodeURIComponent(decodeURIComponent(v).split('\n').map((l) => tr(l, src)).join('\n')); }).join('&');
}
// النصوص العربية داخل السكربتات (مثل «انتهت» و«بعد … أيام»)
const scripts = (js, src) => js.replace(/(['"])((?:(?!\1)[^\\\n])*[\u0600-\u06FF](?:(?!\1)[^\\\n])*)\1/g, (all, q, lit) => {
  const w = src + ' (script)';
  // نص فيه وسوم HTML (مثل نافذة تكبير الصور): تُترجم أجزاؤه النصية فقط
  const t = lit.includes('<')
    ? lit.replace(/(aria-label|alt|title)="([^"]*)"/g, (_, n, v) => `${n}="${tr(v, w)}"`).replace(/>([^<>]*[\u0600-\u06FF][^<>]*)</g, (_, x) => '>' + tr(x, w) + '<')
    : tr(lit, w);
  return t === lit ? all : q + t.replace(new RegExp(q, 'g'), '\\' + q) + q;
});

// يمرّ على الصفحة: السكربتات والأنماط تُعالج ككتل كاملة (حتى لا تُحسب علامة < داخلها وسمًا)، والباقي وسوم ونصوص.
const PART = /<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>|<!--[\s\S]*?-->|<(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
function translate(html, src, out) {
  let res = '', i = 0, m;
  // نص ناقص الترجمة داخل الصفحة يبقى عربيًا لكن باتجاهه، حتى ما تنقلب علاماته في السطر الإنجليزي
  let inText = true, svg = false;
  const text = (t) => {
    if (held) return t;
    // علامة «» لحالها بين وسمين (بعد عبارة مظللة مثلًا) ما فيها حرف عربي، فتتبدّل هنا لعلامة إنجليزية، والنقطة والفاصلة قبلها
    if (!AR.test(t)) return t.replace(/«/g, '“').replace(/»([.,]?)/g, '$1”');
    const x = escText(tr(unesc(t), src));
    return inText && !svg && AR.test(x) && norm(unesc(x)) === norm(unesc(t)) ? x.replace(/\S[\s\S]*\S|\S/, (m) => `<span lang="ar" dir="rtl">${m}</span>`) : x;
  };
  // held: داخل عنصر عليه data-ar. نعدّ الوسوم بنفس الاسم حتى نعرف أين ينتهي
  let held = null, noted = false;
  PART.lastIndex = 0;
  while ((m = PART.exec(html))) {
    const t = m[0], low = t.slice(0, 8).toLowerCase();
    res += text(html.slice(i, m.index));
    i = m.index + t.length;
    if (low.startsWith('<script') || low.startsWith('<style')) {
      const open = t.slice(0, t.indexOf('>') + 1), close = t.slice(t.lastIndexOf('</')), body = t.slice(open.length, t.length - close.length);
      res += tag(open, src, out) + (low.startsWith('<script') ? scripts(body, src) : cssUrls(body, src, out)) + close;
    } else if (low.startsWith('<!--')) res += t;
    else {
      const name = t.match(/^<\/?([a-zA-Z0-9-]+)/)?.[1]?.toLowerCase(), closing = t[1] === '/', open = !closing && !/\/>$/.test(t);
      if (held) {
        if (name === held.name) held.depth += closing ? -1 : open ? 1 : 0;
        res += tag(t, src, out, true);
        if (held.depth === 0) held = null;
        continue;
      }
      const mark = open && t.match(/\sdata-ar(?:="([^"]*)")?(?=[\s>])/);
      if (mark) {
        if (mark[1] === 'note' && !noted) { noted = true; res += '<p class="note" data-en-note>This content is published in Arabic.</p>'; }
        res += tag(t.replace(mark[0], ' lang="ar" dir="rtl"'), src, out, true);
        held = { name, depth: 1 };
        continue;
      }
      // data-en: العنصر نصه الإنجليزي جاهز (سيرة كتبها صاحبها باللغتين)، فيحل محل نصه العربي كما هو. العنصر نص فقط بلا وسوم داخله
      const own = open && t.match(/\sdata-en="([^"]+)"/);
      if (own) {
        const end = html.indexOf(`</${name}>`, i);
        res += tag(t.replace(own[0], ''), src, out) + escText(unesc(own[1].replace(/&#38;/g, '&amp;').replace(/&#34;/g, '&quot;')));
        i = PART.lastIndex = end;
        continue;
      }
      if (name === 'svg') svg = open;
      inText = !(open && /^(title|option|textarea)$/.test(name));
      res += tag(t, src, out);
    }
  }
  return res + text(html.slice(i));
}

// بعد ربط الدومين: الصفحة الإنجليزية لها رابطها الأساسي الخاص (canonical و og:url) ولغتها، وبياناتها المنظّمة تشير لها لا للعربية.
// روابط hreflang تبقى كما هي: نفسها في النسختين.
function headEn(html, out) {
  const m = html.match(/<link rel="canonical" href="([^"]+)"/);
  html = html.replace('<meta property="og:locale" content="ar_SA">', '<meta property="og:locale" content="en_US"><meta property="og:locale:alternate" content="ar_SA">');
  // الصفحة الإنجليزية خطها الأساسي Montserrat: هو الذي يُحمَّل مبكرًا بدل الخطوط العربية
  // الصفحة الإنجليزية لها ملف تطبيق ويب إنجليزي (اسم الأيقونة بالإنجليزي ورابط البداية /en)
  html = html.replace(/(<link rel="manifest" href="[^"]*)manifest\.json"/, '$1manifest-en.json"');
  // وفهرس بحث إنجليزي
  html = html.replace(/ data-idx="[^"]*"/, ` data-idx="${BASE ? BASE + 'search-en.json' : rel(out, 'search-en.json')}"`);
  html = html.replace(/<link rel="preload" as="font"[^>]*href="[^"]*(?:din-Medium|handicrafts-bold)\.woff2"[^>]*>/g, '').replace(/(<link rel="preload" as="font"[^>]*href="[^"]*)din-Regular(\.woff2")/, '$1montserrat$2');
  if (!m || !ROOT) return html;
  const arUrl = m[1], enUrl = ROOT + cleanPath(out);
  // رابط كامل داخل الموقع ← نسخته الإنجليزية إن وُجدت
  const toEn = (u) => {
    if (!u.startsWith(ROOT)) return u;
    const [p, hash = ''] = u.slice(ROOT.length).split('#'), file = fileOf(p.replace(/\/$/, ''));
    return hasEn.has(file) ? ROOT + cleanPath(enPath(file)) + (hash ? '#' + hash : '') : u;
  };
  html = html.replace(`<link rel="canonical" href="${arUrl}"`, `<link rel="canonical" href="${enUrl}"`).replace(`<meta property="og:url" content="${arUrl}"`, `<meta property="og:url" content="${enUrl}"`);
  return html.replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/, (all, a, body, z) => {
    try {
      const fix = (v, key) => {
        if (Array.isArray(v)) return v.map((x) => fix(x, key));
        // النادي والموقع كيان واحد في اللغتين، فلا تتغيّر روابطهما
        if (v && typeof v === 'object' && (v['@type'] === 'Organization' || v['@type'] === 'WebSite')) return v;
        if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fix(x, k)]));
        if (typeof v !== 'string') return v;
        if (key === 'inLanguage') return 'en';
        if (/#(org|website)$/.test(v)) return v;
        return key === 'url' || key === '@id' || key === 'item' ? toEn(v) : v;
      };
      return a + JSON.stringify(fix(JSON.parse(body))).replace(/</g, '\\u003c') + z;
    } catch (e) { return all; }
  });
}

// زر اللغة: في الإنجليزي يرجع لنفس الصفحة بالعربي، وفي العربي يفتح نفس الصفحة بالإنجليزي
// الزر اللي عليه data-short (رأس شكل «فخم») يكتب EN / AR بدل الكلمة كاملة
const langLink = (html, href, label, lang) => html.replace(/<a class="lang"([^>]*)>[^<]*<\/a>/, (m, attrs) => /data-short/.test(attrs)
  ? `<a class="lang" href="${href}" lang="${lang}" hreflang="${lang}" data-short aria-label="${label}">${lang === 'en' ? 'EN' : 'AR'}</a>`
  : `<a class="lang" href="${href}" lang="${lang}" hreflang="${lang}">${label}</a>`);

// قطعة عربية فقط تُشال من النسخة الإنجليزية قبل الترجمة: عنوان «عادي» بالصور (يُكتفى بالعنوان العادي .tp).
const arOnly = (html) => html
  .replace(/<span aria-hidden="true" class="tpi"[^>]*>[\s\S]*?<\/span>/, '');

// صفحات البحث (src/lib/search.ts): عنوان كل صفحة ووصفها كما هما فيها، بالعربية وبالإنجليزية.
// لا تدخل الصفحات العربية فقط (SKIP)، ولا الصفحات التي لا تُفهرس (noindex: بلا صورة مشاركة)
const found = [];
const headOf = (html) => ({ t: unesc((html.match(/<title>([^<]*)<\/title>/) || [])[1] || '').split(' | ')[0].trim(), d: unesc((html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '') });
let made = 0;
for (const p of pages) {
  const file = join(DIST, p);
  const ar = readFileSync(file, 'utf8');
  if (!hasEn.has(p)) { if (!onlyMissing) writeFileSync(file, langLink(ar, link(p, 'en.html'), 'English', 'en')); continue; }
  const out = enPath(p);
  const en = headEn(langLink(translate(arOnly(ar), p, out), link(out, p), 'العربية', 'ar'), out);
  if (onlyMissing) continue;
  if (/<meta property="og:image"/.test(ar)) found.push({ p, ar: headOf(ar), en: headOf(en) });
  mkdirSync(dirname(join(DIST, out)), { recursive: true });
  writeFileSync(join(DIST, out), en);
  writeFileSync(file, langLink(ar, link(p, out), 'English', 'en'));
  made++;
}
// فهرس البحث: المحتوى يكتبه src/lib/search.ts في search.json، وهنا تنضاف له الصفحات، ومنه تُكتب النسخة الإنجليزية search-en.json.
// كل نتيجة تُلقى بعنوانها في اللغتين (x)، فمن يكتب الاسم بالإنجليزية في الموقع العربي يجده، والعكس.
const ixFile = join(DIST, 'search.json');
if (existsSync(ixFile)) {
  const ix = JSON.parse(readFileSync(ixFile, 'utf8')), W = 'search.json', out = 'search-en.json';
  const soft = (s) => (dict.has(norm(s)) ? dict.get(norm(s)) : s); // كلمات لا تظهر للزائر: بلا ترجمة تبقى كما هي
  const plus = (x, t, own) => { const l = [...(x || [])]; if (t !== own && !l.includes(t)) l.push(t); return l.length ? l : undefined; };
  const body = ix.items.filter((h) => h.k !== 0);
  const en = { kinds: ix.kinds.map((k) => k.map((s) => tr(s, W).replace(/^[a-z]/, (c) => c.toUpperCase()))), items: body.map((h) => { const t = tr(h.t, W); return { ...h, t, d: h.d?.map((s) => tr(s, W)), u: reurl(h.u, 'index.html', out), x: plus(h.x?.map(soft), h.t, t) }; }) };
  if (!onlyMissing) {
    ix.items = body.map((h, i) => ({ ...h, x: plus(h.x, en.items[i].t, h.t) }));
    const held = new Set(body.map((h) => h.u)), homeU = link('search.json', 'index.html'), rank = new Map(SEARCH_PAGES.map((r, i) => [r[0] + '.html', i]));
    const list = found.map((f) => ({ ...f, u: link('search.json', f.p), at: rank.get(f.p) ?? 99 }))
      .filter((f) => !SEARCH_SKIP.includes(f.p.replace(/\.html$/, ''))).filter((f) => rank.has(f.p) || f.u === homeU || !held.has(f.u)).sort((a, b) => a.at - b.at);
    const row = (f, l, home) => ({ k: 0, t: f.u === homeU ? home : f[l].t, d: [f[l].d], u: l === 'ar' ? f.u : reurl(f.u, 'index.html', out), x: SEARCH_PAGES[f.at]?.slice(1), s: f.at < SUGGESTED ? 1 : undefined });
    ix.items.unshift(...list.map((f) => row(f, 'ar', 'الرئيسية')));
    en.items.unshift(...list.map((f) => row(f, 'en', tr('الرئيسية', W))));
    writeFileSync(ixFile, JSON.stringify(ix));
    writeFileSync(join(DIST, out), JSON.stringify(en));
  }
}
if (onlyMissing) { console.log(JSON.stringify([...missing.keys()], null, 0)); process.exit(0); }
// خريطة الموقع (تُبنى بعد ربط الدومين فقط): تُضاف لها الصفحات الإنجليزية
const sm = join(DIST, 'sitemap-0.xml');
if (existsSync(sm)) {
  let xml = readFileSync(sm, 'utf8');
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const add = [];
  for (const loc of locs) {
    if (!ROOT || !loc.startsWith(ROOT)) continue;
    const file = fileOf(loc.slice(ROOT.length).replace(/\/$/, '')), en = ROOT + cleanPath(enPath(file));
    if (hasEn.has(file) && !locs.includes(en)) add.push(`<url><loc>${en}</loc></url>`);
  }
  if (add.length) writeFileSync(sm, xml.replace('</urlset>', add.join('') + '</urlset>'));
}
console.log(`english: ${made} pages written to ${DIST}/en` + (missing.size ? `, ${missing.size} texts without translation:` : ', every text translated'));
for (const [k, w] of [...missing].slice(0, 40)) console.log('  -', k.slice(0, 90), '  [' + w + ']');
