// تعديلات صفحة الشغل على الصفحات الجاهزة: يشتغل بعد `astro build` وقبل make-en.mjs (فالإنجليزية تاخذ نفس التعديل لحالها).
// 1) يعطي كل نص وصورة ورابط عنوانه الثابت (aid) ومصدره: ملف محتوى، أو كلام داخل التصميم. ويكتبها في dist/studio-map.json (يكمّله studio-map.mjs).
// 2) يطبّق src/content/studio/pages.json: كلام التصميم، الروابط، الصور ومكانها، ترتيب الأقسام والبطاقات ومقاسها، الأقسام المضافة، كلام قوقل، وصنّاع الصفحة.
// يقص ويلصق في مكان التعديل بس، فالصفحة اللي ما عليها تعديل تطلع نفسها حرفيًا. واللي ما عاد له مكان ينترك بسطر، وما يوقف البناء.
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join, relative, posix } from 'node:path';
import { parse } from 'parse5';
import sharp from 'sharp';
import { norm, hash, srcKey, aid, fromPath } from '../src/lib/studio-aid.js';
import { SYSTEM } from '../src/lib/studio-depts.js';
import { places, climb, textOf, LETTER } from '../src/lib/studio-walk.js';
import { kindOf, clean as cleanStyle, look, hostOf, baseOf, pieceOf, reorder, CSS as LOOKS } from '../src/lib/studio-style.js';
import { MONTHS } from '../src/lib/en-key.js';
import { loadContent, eachValue, readPages, FIXED, isImage, sitePages } from './studio-lib.mjs';

const DIST = process.env.DIST_DIR || 'dist', SITE = process.env.SITE_URL, BASE = SITE ? new URL(SITE).pathname.replace(/\/?$/, '/') : null;
const CLUB = ' | نادي التمويل والاستثمار', AR_MONTHS = Object.keys(MONTHS);
const FIXED_BLOCKS = ['head', 'jump', 'people', 'nav', 'dock', 'foot']; // ما تتحرك
const SLOT = /^(c[0-3]|big|solid)$/; // أصناف تتبع المكان لا البطاقة: الأولى كبيرة، والألوان بالدور
const GRID = /(^|\s)(nw|albs|lx-gl|lx-pl|cols3|cols4|types|photos|nl-past)(\s|$)/; // قوائم لبطاقاتها مقاسين
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const content = loadContent(), PAGES = readPages(), links = sitePages(content), gone = [];
const walkDir = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walkDir(join(d, e.name)) : [join(d, e.name)]));

// ——— قراءة الشجرة ———
const T = {
  kids: (n) => (n.childNodes ?? []).filter((k) => k.tagName || k.nodeName === '#text'), text: (n) => (n.nodeName === '#text' ? n.value : null),
  tag: (n) => n.tagName ?? '', attr: (n, k) => n.attrs?.find((a) => a.name === k)?.value ?? null, up: (n) => (n.parentNode?.tagName ? n.parentNode : null),
};
const wordsIn = (n) => (T.text(n) !== null ? (LETTER.test(T.text(n)) ? [n] : []) : T.kids(n).flatMap(wordsIn));
const all = (n, f, out = []) => { if (n.tagName && f(n)) out.push(n); for (const k of n.childNodes ?? []) all(k, f, out); return out; };
const near = (n, a) => { for (let e = n; e; e = T.up(e)) if (T.attr(e, a) !== null) return e; return null; };
const loc = (n) => { const l = n.sourceCodeLocation; return [l.startOffset, l.endOffset]; };
const boxOf = (n) => { const e = near(n, 'data-sb'); return e ? T.attr(e, 'data-sb') : ''; };

// ——— مصدر كل نص: ملفات كل صفحة، ولا يدخل غيرها (اسم عضو في صفحة الفريق ما يروح لكاتب بحث) ———
const FROM = { about: ['about/', 'team/', 'boards/', 'members/', 'events/', 'photos/'], story: ['about/'], team: ['team/', 'boards/', 'members/'], membership: ['membership/', 'about/'], events: ['events/', 'photos/'], news: ['news/'], albums: ['events/', 'photos/'], behind: [], contact: ['about/index.yaml#partner', 'site/', 'partners/'], experts: ['boards/experts.'], alumni: ['boards/alumni.'], newsletter: ['newsletter/'], knowledge: ['articles/'], quiz: ['quiz/'], '*': ['about/index.yaml#faq'] };
const filesOf = (p) => FROM[p] ?? (p.startsWith('events/') ? [`${p}.yaml`, 'photos/'] : p.startsWith('knowledge/') ? [`articles/${p.slice(10)}.yaml`, 'articles/'] : p.startsWith('newsletter/') ? [Object.keys(content).find((f) => f.startsWith('newsletter/') && `newsletter/${content[f].issue}` === p)] : []);
// قسم له ملفات غير ملفات صفحته. الفاضي: كلامه مكتوب في التصميم حتى لو صادف نفس الكلام في ملف
const LEAD = ['team/leadership.yaml#members', 'team/supervisor.yaml#members'];
const ONLY = { index: { head: ['about/index.yaml#vision'], fresh: ['news/', 'events/', 'newsletter/', 'articles/'], ads: ['announcements/'], news: ['newsletter/'], quiz: ['quiz/index.yaml#title', 'quiz/index.yaml#lead'], film: ['events/', 'photos/'], quotes: ['quotes/'], partners: ['partners/'] }, about: { jump: [], leadership: LEAD }, team: { jump: [], leadership: LEAD }, story: { head: ['about/index.yaml#storySub'], body: [] } };
const sourcesOf = (p, block) => ONLY[p]?.[block] ?? (p.startsWith('events/') && block !== 'album' ? ['events/'] : filesOf(p));
const ownFile = (p) => (p === 'newsletter' ? Object.keys(content).filter((f) => f.startsWith('newsletter/')).sort((a, b) => String(content[b].date).localeCompare(String(content[a].date)) || content[b].issue - content[a].issue)[0] : /\//.test(p) ? filesOf(p)[0] : null);
const values = new Map(), pictures = new Map(), hrefs = new Map();
const put = (m, k, v) => { if (!m.has(k)) m.set(k, []); m.get(k).push(v); };
for (const [file, data] of Object.entries(content)) eachValue(data, (arr, v) => {
  const path = fromPath(arr);
  if (typeof v === 'boolean') return;
  if (isImage(path)) { put(pictures, srcKey(v), { file, path }); return; }
  if (/^(https?:|mailto:)/.test(v) || (/(^|\.)link$/.test(path) && links.has(String(v).split('#')[0]))) put(hrefs, String(v), { file, path });
  if (FIXED(file, path)) return;
  put(values, norm(v), { file, path });
  const ls = String(v).split(/\n+/).map(norm).filter(Boolean);
  // «## » في نص البحث عنوان فرعي: يبان بلا العلامة، وتبقى في الملف (studio-apply.mjs)
  if (ls.length > 1) ls.forEach((l, line) => put(values, l.replace(/^## /, ''), { file, path, line }));
});
const inFiles = (c, fs) => fs.some((f) => f && `${c.file}#${c.path}`.startsWith(f));
/** بطاقة ← ملفها وبداية المسار داخله. news/x أو team/hr#members[0] أو goals[2] (من ملف القائمة) */
const cardRef = ({ key, list }) => { const [f, p] = key.split('#'); return f.includes('/') ? { file: f + '.yaml', path: p ?? '' } : { file: list.split(/[#?]/)[0], path: key }; };
const under = (c, r) => c.file === r.file && (!r.path || c.path === r.path || c.path.startsWith(r.path + '.') || c.path.startsWith(r.path + '['));
const yaid = (c) => aid.yaml(c.file, c.path, c.line);
const same = (l) => l.every((c) => c.file === l[0].file);
const inCard = (cands, cards, page = '') => {
  // صورة اللقاء برّا صفحته اسمها اسم اللقاء (Photos.astro)، لا وصفها
  if (!page.startsWith('events/')) { const ph = cards.find((c) => c.key.startsWith('photos/')), ev = ph && content[ph.key + '.yaml']?.event, h = ev ? cands.filter((x) => x.file === `events/${ev}.yaml` && x.path === 'title') : []; if (h.length) return { c: h, card: ph.node }; }
  for (const c of cards) { const r = cardRef(c), h = cands.filter((x) => under(x, r)); if (h.length) return { c: same(h) ? h : [h[0]], card: c.node }; }
  // صورة أو وصف من ألبوم نفس الفعالية
  for (const c of cards) { const m = c.key.match(/^events\/(.+)$/), h = m && cands.filter((x) => x.file.startsWith('photos/') && content[x.file].event === m[1]); if (h?.length) return { c: [h[0]], card: c.node }; }
  return null;
};
const isoOf = (t) => { const m = t.match(new RegExp(`(\\d{1,2}) (${AR_MONTHS.join('|')}) (\\d{4})`)); return m && `${m[3]}-${String(AR_MONTHS.indexOf(m[2]) + 1).padStart(2, '0')}-${m[1].padStart(2, '0')}`; };

// رقم ترتيب البطاقة (01، 02): يبقى مكانه وما ينكتب
const deck = (c) => T.kids(T.up(c)).filter((n) => T.attr(n, 'data-sc') !== null);
const seatNo = (n) => { const t = T.text(n); if (t === null || !/^\s*\d{1,2}\s*$/.test(t)) return false; const c = near(n, 'data-sc'); return !!c && deck(c).length > 1 && deck(c).indexOf(c) + 1 === +t; };

function resolve(list, page, root) {
  const fs = filesOf(page), own = ownFile(page), got = new Map(), wait = [], eaten = new Set();
  for (const u of list) {
    if (eaten.has(u.node) || u.auto || u.block === 'leader') continue;
    const look = (node, text) => {
      let c = values.get(text) ?? []; if (!c.length) return false;
      const near = inCard(c, u.cards, page); if (near) { if (near.c.length > 1) wait.push({ u, node, c: near.c, in: near.card, text }); else got.set(u, { node, c: near.c }); return true; }
      const src = u.attr ? (T.attr(node, 'data-r') === null ? ['members/'] : ['team/', 'boards/']) : sourcesOf(page, u.block); c = c.filter((x) => inFiles(x, src));
      if (own && c.length > 1 && c.some((x) => x.file === own)) c = c.filter((x) => x.file === own);
      if (!c.length) return false;
      if (u.attr) { got.set(u, { node, c: same(c) ? c : [c[0]] }); return true; } // اسم العضوة في قائمتين: تتعدلان سوا
      // كلمة قصيرة أو رقم: ما يكفي التطابق، لازم جار من نفس البند
      if (c.length === 1 && text.replace(/[^\p{L}]/gu, '').length > 3) got.set(u, { node, c }); else wait.push({ u, node, c, in: root, text, short: text.replace(/[^\p{L}]/gu, '').length < 4 });
      return true;
    };
    if (look(u.node, u.text) || u.head || u.attr) continue;
    for (const e of climb(u.node, T, root)) if (look(e, norm(textOf(e, T)))) { const eat = (n) => (T.text(n) !== null ? eaten.add(n) : T.kids(n).forEach(eat)); eat(e); break; }
  }
  // أكثر من مكان: اللي جيرانه من نفس عنصر الملف. ثم بالترتيب لو عددهم واحد (أول «عضو مجلس» لأول بند). ثم نفس الملف ← أولها والباقي يتعدل معه. والباقي كلام تصميم
  const parent = (p) => p.replace(/(\.[^.]*|\[\d+\])$/, ''), sure = [...got].map(([u, g]) => [loc(u.node)[0], g.c[0]]), twins = new Map();
  for (const w of wait) { const k = w.in === root ? w.u.block : w.in, t = twins.get(k) ?? twins.set(k, new Map()).get(k); (t.get(w.text) ?? t.set(w.text, []).get(w.text)).push(w); }
  for (const w of wait) {
    const mates = twins.get(w.in === root ? w.u.block : w.in).get(w.text), turn = !w.short && mates.length === w.c.length && same(w.c); let hit = turn && w.in !== root ? w.c[mates.indexOf(w)] : null;
    for (let e = T.up(w.u.node); e && !hit && e !== root; e = T.up(e)) {
      const [a, b] = loc(e), score = w.c.map((q) => sure.reduce((s, [x, g]) => s + (x >= a && x < b && g.file === q.file ? (parent(g.path) === parent(q.path) ? 5 : w.short ? 0 : 1) : 0), 0)), top = Math.max(...score);
      if (top > 0 && score.filter((s) => s === top).length === 1) hit = w.c[score.indexOf(top)];
      if (e === w.in) break;
    }
    if (!hit && turn) hit = w.c[mates.indexOf(w)];
    if (hit) got.set(w.u, { node: w.node, c: [hit] }); else if (same(w.c) && !w.short && w.c.length > 1) got.set(w.u, { node: w.node, c: w.c });
  }
  const count = new Map(), out = [];
  for (const u of list) {
    if ((eaten.has(u.node) && !got.has(u)) || seatNo(u.node)) continue;
    const g = got.get(u), r = { u, node: g?.node ?? u.node, block: u.block, text: g && !u.head && !u.attr ? norm(textOf(g.node, T)) : u.text, auto: u.auto };
    if (u.block === 'leader') r.auto = 'fixed';
    if (!g && u.attr) continue;
    if (g) { r.aid = yaid(g.c[0]); r.others = g.c.slice(1).map((x) => yaid(x).slice(2)); } else {
      const h = hash(u.text), k = u.block + h, n = page === '*' ? 0 : count.get(k) ?? 0; count.set(k, n + 1);
      Object.assign(r, { h, n, aid: aid.text(page, u.block, u.text, n) });
      // تاريخ أو وقت أو مكان من ملف البطاقة أو ملف الصفحة: يتعدل من لوح «التاريخ والمكان والرابط»، لا ككلام
      const refs = [...u.cards.map((c) => cardRef(c).file), own].filter((f) => content[f]?.date), iso = isoOf(u.text);
      const mine = refs.find((f) => iso && [content[f].date, content[f].endDate].includes(iso)) ?? (iso && Object.keys(content).find((f) => inFiles({ file: f, path: '' }, fs) && content[f].date && [content[f].date, content[f].endDate].includes(iso) && (u.text === norm(u.text.match(/\d.*\d{4}/)[0]) || u.text.includes(norm(content[f].title)))));
      const part = refs.flatMap((f) => ['time', 'place', 'speaker'].map((k) => [f, k, norm(String(content[f][k] ?? '').split('،')[0])])).find(([, , v]) => v.length > 5 && u.text.includes(v)) ?? (u.text.length > 7 ? refs.flatMap((f) => ['title', 'details'].map((k) => [f, k])).find(([f, k]) => norm(content[f][k] ?? '').includes(u.text)) : null);
      const card = u.cards.map(cardRef).find((x) => /^social\./.test(x.path));
      if (!r.auto && mine) { r.aid = aid.yaml(mine, 'date'); r.auto = 'fields'; } else if (!r.auto && part) { r.aid = aid.yaml(part[0], part[1]); r.auto = 'fields'; } else if (card && /^@/.test(u.text)) { r.aid = aid.yaml(card.file, card.path); r.auto = 'fields'; }
    }
    out.push(r);
  }
  return out;
}

// ——— الروابط والصور ———
const pageOf = (href, page) => { const [p, h = ''] = href.split('#'), at = BASE && p.startsWith(BASE) ? p.slice(BASE.length) : posix.normalize(posix.join(posix.dirname(page), p)); if (/^files\/.+\.pdf$/.test(at)) return at; const k = at.replace(/\.html$/, '').replace(/^\.?\/?$/, 'index') || 'index'; return links.has(k) ? k + (h ? '#' + h : '') : null; };
const hrefOf = (v, page) => { if (/^(https:|mailto:|#)/.test(v)) return v; if (v.startsWith('files/')) return fileUrl(v, page); const [p, h] = v.split('#'), t = p === 'index' && BASE ? '' : p; return (BASE ? BASE + t : ('../'.repeat(page.split('/').length - 1) || './') + t + '.html') + (h ? '#' + h : ''); };
const fileUrl = (f, page) => (BASE ?? ('../'.repeat(page.split('/').length - 1) || './')) + f;
const cardsOf = (n) => { const out = []; for (let e = n; e; e = T.up(e)) { const key = T.attr(e, 'data-sc'); if (key) { let l = T.up(e); while (l && T.attr(l, 'data-sl') === null) l = T.up(l); out.push({ key, list: l ? T.attr(l, 'data-sl') : '' }); } } return out; };
function anchorsOf(root, page) {
  const count = new Map(), fs = filesOf(page), out = [];
  for (const a of all(root, (n) => n.tagName === 'a' && T.attr(n, 'href') !== null && T.attr(n, 'data-lb') === null && T.attr(n, 'role') !== 'tab' && !/(^|\s)(rd-z|rd-dl|dock-nojs)(\s|$)/.test(T.attr(n, 'class') ?? '') && T.attr(n, 'data-share') === null && T.attr(n, 'hidden') === null)) {
    let e = T.up(a), bad = false; for (; e; e = T.up(e)) if (/^(noscript|svg)$/.test(e.tagName) || /(^|\s)crumbs(\s|$)/.test(T.attr(e, 'class') ?? '')) bad = true;
    const raw = T.attr(a, 'href'), block = boxOf(a); if (bad || block === 'leader') continue;
    const value = /^(https?:|mailto:|#)/.test(raw) ? raw : pageOf(raw, page === '*' ? 'index' : page); if (value === null || value === '#') continue;
    const cands = hrefs.get(value) ?? [], hit = inCard(cands, cardsOf(a))?.c ?? (/^https?:/.test(value) ? cands.filter((c) => inFiles(c, fs.length ? fs : ['site/']) || c.file.startsWith('site/')) : []), txt = hash(textOf(a, T)), k = block + value, n = page === '*' ? 0 : count.get(k) ?? 0; count.set(k, n + 1);
    out.push({ node: a, raw, value, txt, block, n, ...(hit.length && same(hit) ? { aid: yaid(hit[0]), others: hit.slice(1).map((x) => yaid(x).slice(2)) } : { design: true, aid: aid.text(page, block, 'href:' + value, n) }) });
  }
  return out;
}
function imagesOf(root, page) {
  const out = [];
  for (const m of all(root, (n) => n.tagName === 'img' && T.attr(n, 'src'))) {
    const key = srcKey(T.attr(m, 'src')), block = boxOf(m); if (/^brand\//.test(key) || block === 'leader') continue; const c = pictures.get(key) ?? [];
    const hit = inCard(c, cardsOf(m))?.c ?? c.filter((x) => inFiles(x, sourcesOf(page, block))); if (/\/pages\//.test(key) && !hit.length) continue; // صفحة من ملف البحث نفسه
    out.push({ node: m, key, block, ...(hit.length ? { aid: yaid(hit[0]), others: hit.slice(1).map((x) => yaid(x).slice(2)) } : { design: true, aid: aid.image(page, key) }) });
  }
  return out;
}

// ——— الأقسام المضافة: بأصناف الموقع الموجودة ———
const dims = new Map();
async function sizeOf(f) { if (!dims.has(f)) { try { const m = await sharp(join('public', f)).metadata(); dims.set(f, (m.orientation ?? 1) >= 5 ? [m.height, m.width] : [m.width, m.height]); } catch { dims.set(f, null); } } return dims.get(f); }
async function section(a, page, near, html) {
  const k = `add-${a.id}`, items = a.items ?? [], cls = T.attr(near, 'class') ?? '', lx = /(^|\s)(lx-|sp |ldr)/.test(cls), tone = T.attr(near, 'data-lx-tone') ?? (lx || /(^|\s)hm(\s|$)/.test(cls) ? 'dark' : null);
  const h = a.title ? (lx ? `<h2 class="lx-kc">${esc(a.title)}</h2>` : `<h2 class="h2"><span>${esc(a.title)}</span></h2>`) : '';
  let body = '';
  if (a.kind === 'faq') {
    const id = html.match(/<section class="fq"[^>]*?(\sdata-astro-cid-\w+)/)?.[1] ?? '';
    const l = items.map((x) => `<details name="${k}"${id}><summary${id}>${esc(x.q)}</summary><p${id}>${esc(x.a)}</p></details>`).join('');
    return wrap(`<div class="fq"${a.title ? '' : ' style="grid-template-columns:minmax(0,1fr)"'}${id}>${a.title ? `<div class="fq-t"${id}><h2${id}>${esc(a.title)}</h2></div>` : ''}<div class="fq-l"${id}>${l}</div></div>`);
  }
  if (a.kind === 'stats') body = `<ul class="stats" style="display:flex;flex-wrap:wrap">${items.map((x) => `<li style="flex:1 1 9rem"><span class="v">${esc(x.n)}</span><span class="k">${esc(x.t)}</span></li>`).join('')}</ul>`;
  if (a.kind === 'text') body = String(a.body ?? '').split(/\n+/).filter((x) => x.trim()).map((x) => `<p class="prose">${esc(x.trim())}</p>`).join('');
  if (a.kind === 'photos') for (const x of items) { const d = await sizeOf(x.img); if (!d) { gone.push(`${page}: صورة مضافة ما لقيت ملفها`); continue; } const u = esc(fileUrl(x.img, page)); body += `<a class="alb" href="${u}" data-lb="${k}" data-cap="${esc(x.alt ?? '')}"><img src="${u}" alt="${x.cap === false ? esc(x.alt ?? '') : ''}" width="${d[0]}" height="${d[1]}" loading="lazy">${x.alt ? `<span class="tx"><b>${esc(x.alt)}</b></span>` : ''}</a>`; }
  if (a.kind === 'photos') body = `<div class="albs pk-albs">${body}</div>`;
  return wrap(h + body);
  function wrap(s) { return `<section class="${lx ? 'lx-sec' : tone ? 'sec hm' : 'band'}" id="${k}" data-sb="${k}"${tone ? ` data-lx-tone="${tone}"` : ''}><div class="${lx ? 'lx-wrap' : 'wrap stack'}">${s}</div></section>`; }
}

// ——— القص واللصق: كل تعديل مدى [بداية، نهاية) ودالة تكتب مكانه، والمتداخل ينكتب من جوّا ———
const draw = (src, ops) => {
  // في نفس البداية: النقل أول (ينكتب من جوّا)، ثم الإضافة، ثم التبديل
  const rank = (o) => (o.deep ? 0 : o.s === o.e ? 1 : 2);
  ops.sort((a, b) => a.s - b.s || rank(a) - rank(b) || b.e - a.e || a.i - b.i);
  const go = (s, e, skip) => { let out = '', at = s; for (const o of ops) { if (o.s < at || o.e > e || o === skip || (o.s === o.e && o.s === e && e < src.length)) continue; out += src.slice(at, o.s) + o.f((a, b) => go(a, b, o)); at = o.e; } return out + src.slice(at, e); };
  return go(0, src.length, null);
};

const files = walkDir(DIST).filter((f) => f.endsWith('.html')).map((f) => [f, relative(DIST, f).split('\\').join('/').replace(/\.html$/, '')]).filter(([, p]) => !/^en(\/|$)/.test(p));
const map = { v: 1, built: new Date().toISOString(), pages: {} }, offIds = new Set(), lost = [];
let changed = 0;
for (const [file, page] of files) {
  let html = readFileSync(file, 'utf8'); const before = html, sys = SYSTEM.includes(page), P = (!sys && PAGES[page]) || {}, G = PAGES['*'] ?? {};
  const miss = (w) => gone.push(`${page}: ${w}`);
  const load = () => { const doc = parse(html, { sourceCodeLocationInfo: true, scriptingEnabled: false }); return { doc, main: all(doc, (n) => n.tagName === 'main')[0] }; };
  let { doc, main } = load();
  if (!main) continue;
  const blocks = (r) => all(r, (n) => T.attr(n, 'data-sb') !== null), block = (k) => blocks(main).find((n) => T.attr(n, 'data-sb') === k);
  for (const a of P.add ?? []) {
    const spot = block(a.after) ?? blocks(main).filter((n) => T.up(n) === main).at(-1); if (!spot) { miss('قسم مضاف بلا مكان'); continue; }
    const kin = T.kids(T.up(spot)).filter((n) => n.tagName), nav = kin[kin.indexOf(spot) + 1], at = loc(nav && T.attr(nav, 'data-sb') === 'jump' ? nav : spot)[1]; html = html.slice(0, at) + (await section(a, page, spot, html)) + html.slice(at); ({ doc, main } = load());
  }
  const ops = [], op = (s, e, f) => ops.push({ s, e, f: typeof f === 'string' ? () => f : f, deep: typeof f !== 'string', i: ops.length });
  const setAttr = (n, k, v) => { const l = n.sourceCodeLocation.startTag ?? n.sourceCodeLocation, at = (n.sourceCodeLocation.attrs ?? l.attrs)?.[k]; if (v === null) { if (at) op(at.startOffset - 1, at.endOffset, ''); } else if (at) op(at.startOffset, at.endOffset, `${k}="${esc(v)}"`); else op(l.startOffset + 1 + n.tagName.length, l.startOffset + 1 + n.tagName.length, ` ${k}="${esc(v)}"`); };
  // قسم نسيناه بلا مفتاح: ياخذ رقمه
  const auto = [];
  T.kids(main).forEach((n, i) => { if (!/^(section|div|header|article)$/.test(n.tagName) || T.attr(n, 'data-sb') !== null || /print-only/.test(T.attr(n, 'class') ?? '') || !LETTER.test(textOf(n, T)) || blocks(n).length || sys) return; setAttr(n, 'data-sb', `s${i}`); n.attrs.push({ name: 'data-sb', value: `s${i}` }); auto.push(`s${i}`); });
  if (auto.length) console.log(`studio: ${page} فيها قسم بلا data-sb (${auto.join('، ')})`);

  // ——— العناوين ———
  const zones = all(doc, (n) => /^(nav|dock|foot)$/.test(T.attr(n, 'data-sb') ?? '') && !near(T.up(n), 'data-sb'));
  const rows = sys ? [] : resolve(places(main, T), page, main), lk = sys ? [] : anchorsOf(main, page), im = sys ? [] : imagesOf(main, page);
  const grows = zones.flatMap((z) => resolve(places(z, T), '*', z)), glk = zones.flatMap((z) => anchorsOf(z, '*').map((l) => ({ ...l, page })));
  const marks = []; // علامة مؤقتة قبل كل مكان، نعرف منها ترتيبه بعد النقل
  const mark = (n, r) => { const s = loc(n)[0]; marks.push(r); op(s, s, `\uE000${marks.length - 1}\uE001`); };
  rows.forEach((r) => mark(r.node, r)); im.forEach((r) => mark(r.node, r)); lk.forEach((r) => mark(r.node, r));
  const write = (n, t) => { const [s, e] = loc(n), raw = html.slice(s, e); op(s, e, raw.match(/^\s*/)[0] + esc(t).replace(/&quot;/g, '"') + raw.match(/\s*$/)[0]); };
  const words = wordsIn;
  const say = (r, now) => {
    r.text = norm(now);
    if (r.u.head) {
      const ts = words(r.node); // النسختين (بالكشيدة وبدونها) ياخذون نفس الكلام
      if (r.u.line) { ts.forEach((t, i) => write(t, i ? '' : now)); return; }
      ts.forEach((t) => write(t, now)); setAttr(r.node, 'aria-label', now);
      if (r.node.tagName === 'h1') all(main, (n) => /(^|\s)here(\s|$)/.test(T.attr(n, 'class') ?? '')).forEach((n) => words(n).forEach((t) => write(t, now)));
    } else if (r.u.text !== undefined) for (const n of [r.node, ...(r.u.copies ?? [])]) write(n, now);
  };
  const texts = (list, edits) => { for (const t of edits ?? []) { const h = hash(t.was), hit = list.filter((r) => r.h === h && r.block === t.block && r.n === (t.n ?? 0) && r.auto !== 'fixed'); if (!hit.length) { miss(`كلام في «${t.block}» ما عاد موجود`); lost.push(aid.text(list === grows ? '*' : page, t.block, t.was, t.n ?? 0)); } hit.forEach((r) => say(r, t.now)); } };
  texts(rows, P.texts); texts(grows, G.texts);
  const h1 = rows.filter((r) => r.u.line); if (h1.some((r) => r.text !== r.u.text)) setAttr(T.up(h1[0].node), 'aria-label', h1.map((r) => r.text).join(' '));
  // قائمة آخر الصفحة لمن متصفحه بلا جافاسكربت: نفس كلام القائمة
  for (const t of G.texts ?? []) for (const n of all(doc, (x) => T.attr(x, 'id') === 'foot-links').flatMap(words)) if (hash(T.text(n)) === hash(t.was)) write(n, t.now);
  // صفحة انشالت بعد ما انحط رابطها: يبقى الرابط الأصلي
  const relink = (list, edits) => { for (const t of edits ?? []) { const open = /^(https:|mailto:|#|files\/)/.test(t.now) || links.has(t.now.split('#')[0]), hit = list.filter((l) => open && l.design && l.value === t.was && l.block === t.block && l.n === (t.n ?? 0)); if (!hit.length) { miss(`رابط في «${t.block}» ما عاد موجود`); lost.push(aid.text(list === glk ? '*' : page, t.block, 'href:' + t.was, t.n ?? 0)); } hit.forEach((l) => { const u = hrefOf(t.now, page); l.raw = u; l.value = t.now; setAttr(l.node, 'href', u); if (/^https:/.test(t.now) && T.attr(l.node, 'rel') === null) setAttr(l.node, 'rel', 'noopener'); }); } };
  relink(lk, P.links); relink(glk, G.links);

  // ——— الصور ———
  for (const t of P.images ?? []) {
    const hit = im.filter((m) => m.design && m.key === srcKey(t.src)), d = await sizeOf(t.now); if (!hit.length || !d) { miss('صورة ما عاد لها مكان'); lost.push(aid.image(page, t.src)); continue; }
    for (const m of hit) { m.orig ??= m.key; m.key = srcKey(t.now); setAttr(m.node, 'src', fileUrl(t.now, page)); setAttr(m.node, 'srcset', null); setAttr(m.node, 'width', d[0]); setAttr(m.node, 'height', d[1]); if (t.alt !== undefined) setAttr(m.node, 'alt', t.alt); }
    all(main, (n) => T.attr(n, 'data-lb') !== null && srcKey(T.attr(n, 'href')) === srcKey(t.src)).forEach((n) => setAttr(n, 'href', fileUrl(t.now, page)));
  }
  const css = [];
  (P.pos ?? []).forEach((t, i) => { const hit = im.filter((m) => [m.key, m.orig].includes(srcKey(t.src))); /* الاسم الأصلي يكفي حتى لو الصورة تبدّلت */ if (!hit.length) return miss('مكان صورة ما عاد موجود'); hit.forEach((m) => setAttr(m.node, 'data-pos', i)); css.push(`.site img[data-pos="${i}"]{object-position:${+t.x}% ${+t.y}%}@media(max-width:699px){.site img[data-pos="${i}"]{object-position:${+(t.mx ?? t.x)}% ${+(t.my ?? t.y)}%}}`); });

  // ——— الشكل: لون وخط وحجم، وخلفية القسم، وتعتيم الصورة (studio-style.js). أصناف ومتغيرات على العنصر نفسه، والكلام ما ينلمس ———
  const worn = new Map(), styles = {}, gstyles = {}, everySb = sys ? [] : blocks(main), dead = new Map(), dropped = [], moving = new Map();
  const wear = (n, cls, vars = {}) => { const w = worn.get(n) ?? worn.set(n, { cls: [], vars: {} }).get(n); w.cls.push(...cls); Object.assign(w.vars, vars); };
  for (const [Q, list, pics2, into] of [[P, rows, im, styles], [G, grows, [], gstyles]]) for (const [a, raw] of Object.entries(Q.styles ?? {})) {
    const kind = kindOf(a), now = kind && cleanStyle(kind, raw), mine = (r) => r.aid === a || r.others?.includes(a.slice(2));
    const els = !now ? [] : kind === 'block' ? everySb.filter((n) => `b:${page}:${T.attr(n, 'data-sb')}` === a) : kind === 'card' ? all(main, (n) => T.attr(n, 'data-sc') !== null && `c:${page}:${T.attr(n, 'data-sc')}` === a) : kind === 'image' ? pics2.filter(mine).map((r) => r.node) : list.filter((r) => mine(r) && !r.u.attr && r.auto !== 'fixed').flatMap((r) => [r.node, ...(r.u.copies ?? [])]).map((n) => (T.text(n) === null ? n : T.up(n))).filter((n) => boxOf(n) !== 'jump'); // اسم القسم في الشريط فوق يبقى على شكله
    if (!els.length) { miss('شكل لمكان ما عاد موجود'); lost.push('style|' + a); continue; } into[a] = now;
    for (const el of new Set(els)) {
      const l = look(kind, now, baseOf(el, T, kind)); if (l.cls.length) wear(hostOf(el, T, kind), l.cls, l.vars); if (l.align) wear(hostOf(el, T, 'align'), [l.align]); if (l.box.cls.length) wear(hostOf(el, T, 'box'), l.box.cls, l.box.vars);
      if (!now.off && !now.o) continue; const z = pieceOf(el, T, kind); if (now.off && !z.off) miss('شي ما ينشال');
      if (now.off && z.off && !dead.has(z.el)) { dead.set(z.el, dropped.length); dropped.push({ aid: a, block: boxOf(z.el), label: norm(textOf(z.el, T)).slice(0, 60) || norm(T.attr(el, 'alt')) || 'صورة', ...(kind === 'image' && { img: srcKey(T.attr(el, 'src')) }) }); }
      if (now.o && z.list.length) { const u = T.up(z.el), m = moving.get(u) ?? moving.set(u, { list: z.list, moves: [] }).get(u); m.moves.push([z.i, now.o]); }
    }
  }
  for (const [n, { cls, vars }] of worn) { // ينكتب في الشجرة كمان: البطاقة اللي تتبدل خانتها تقرا أصنافها من هناك
    const join2 = (k, v, sep) => { const old = T.attr(n, k), x = (old ? old.replace(/;?\s*$/, '') + sep : '') + v, at = n.attrs.find((y) => y.name === k); setAttr(n, k, x); if (at) at.value = x; else n.attrs.push({ name: k, value: x }); };
    join2('class', [...new Set(cls)].join(' '), ' '); const v = Object.entries(vars); if (v.length) join2('style', v.map(([k, x]) => `${k}:${x}`).join(';'), ';');
  }
  if (worn.size) css.push(LOOKS);

  /** جزء يطلع من الصفحة: ومعه سطره في شريط أقسامها ونتيجته في البحث */
  const cut = (n) => { const ids = new Set(all(n, (x) => T.attr(x, 'id') !== null).map((x) => T.attr(x, 'id'))); ids.forEach((i) => offIds.add(`${page}#${i}`)); op(...loc(n), ''); all(main, (x) => x.tagName === 'nav' && T.attr(x, 'data-sb') === 'jump').flatMap((x) => all(x, (y) => y.tagName === 'li')).filter((li) => all(li, (y) => y.tagName === 'a').some((y) => ids.has((T.attr(y, 'href') ?? '').replace(/^#/, '')))).forEach((li) => op(...loc(li), '')); };
  const within = (n, set) => { for (let e = n; e; e = T.up(e) ?? (T.text(e) !== null ? e.parentNode : null)) if (set.has(e)) return true; return false; };
  // المشيول: مكانه تعليق فاضي، وأصله في الخريطة بس (dropped.html)، فما يلقاه الزائر في مصدر الصفحة. و`sx` على العملية: الخريطة تنحسب بدونها، كأنه ما انشال ولا انتقل
  for (const [n, i] of dead) { if (within(T.up(n), dead)) continue; const from = ops.length; cut(n); ops.slice(from).forEach((o) => { o.sx = true; }); Object.assign(ops[from], { deep: true, f: (go2) => { dropped[i].html = go2(...loc(n)).replace(/\uE000\d+\uE001/g, ''); return `<!--sx-off:${i}-->`; } }); }

  // ——— الترتيب: كل مجموعة إخوان تتبدّل داخل خاناتها. والسكربت اللي بينهم يروح بعد آخرهم، فما يشتغل قبل قسمه ———
  const shuffle = (kids, order, slot) => {
    const [a] = loc(kids[0]), [, b] = loc(kids.at(-1));
    op(a, b, (sub) => { let out = '', late = ''; order.forEach((k, i) => { out += slot ? slot(sub(...loc(k)), i, k) : sub(...loc(k)); if (i < order.length - 1) { const g = html.slice(loc(kids[i])[1], loc(kids[i + 1])[0]), inner = T.kids(T.up(kids[i])).filter((n) => loc(n)[0] >= loc(kids[i])[1] && loc(n)[1] <= loc(kids[i + 1])[0]); if (inner.every((n) => T.text(n) !== null || n.tagName === 'script')) { late += inner.filter((n) => n.tagName).map((n) => sub(...loc(n))).join(''); out += g.replace(/<script\b[\s\S]*<\/script>/, ''); } else out += sub(loc(kids[i])[1], loc(kids[i + 1])[0]); } }); return out + late; });
  };
  const groups = [], everyBlock = sys ? [] : blocks(main);
  for (const up of new Set(everyBlock.map((n) => T.up(n)))) { const k = everyBlock.filter((n) => T.up(n) === up && !FIXED_BLOCKS.includes(T.attr(n, 'data-sb')) && T.attr(up, 'data-sl') === null && !/^(tabpanel|dialog)$/.test(T.attr(n, 'role') ?? '')); if (k.length > 1) groups.push(k); }
  const key = (n) => T.attr(n, 'data-sb'), seat = new Map();
  for (const g of groups) {
    const want = (P.order ?? []).filter((k) => g.some((n) => key(n) === k)); if (!want.length) continue;
    const order = want.map((k) => g.find((n) => key(n) === k));
    g.forEach((n, i) => { if (!order.includes(n)) { const prev = g.slice(0, i).reverse().find((x) => order.includes(x)); order.splice(prev ? order.indexOf(prev) + 1 : 0, 0, n); } }); // قسم جديد ما كان وقت الترتيب: بعد جاره الأصلي
    if (order.some((n, i) => n !== g[i])) { shuffle(g, order); order.forEach((n, i) => seat.set(n, i)); }
  }
  for (const { list, moves } of moving.values()) { const o = reorder(list.length, moves); if (o.every((x, i) => x === i)) continue; const from = ops.length; shuffle(list, o.map((x) => list[x])); ops[from].sx = true; list.forEach((n, i) => setAttr(n, 'data-sx-i', i)); } // قطعة انتقلت بين إخوانها داخل قسمها
  // شريط أقسام الصفحة يمشي مع ترتيبها
  if (seat.size) { const home = (id) => { const t = all(main, (n) => T.attr(n, 'id') === id)[0]; for (let e = t; e; e = T.up(e)) if (seat.has(e)) return seat.get(e); return null; }; const li = all(main, (n) => n.tagName === 'nav' && T.attr(n, 'data-sb') === 'jump').flatMap((n) => all(n, (x) => x.tagName === 'li')).map((n) => [n, home(T.attr(all(n, (x) => x.tagName === 'a')[0], 'href').slice(1))]).filter(([, s]) => s !== null); const o = li.map((x) => x).sort((x, y) => x[1] - y[1]); if (o.some((x, i) => x !== li[i]) && li.length === T.kids(T.up(li[0][0])).filter((n) => n.tagName).length) shuffle(li.map((x) => x[0]), o.map((x) => x[0])); }

  // ——— قسم انخفى: يطلع من الصفحة ومن شريط أقسامها ومن البحث، ويبقى في الخريطة عشان يرجع. كلمة ولي العهد ما تنخفي ———
  const hid = everyBlock.filter((n) => P.hide?.includes(key(n)) && ![...FIXED_BLOCKS, 'leader'].includes(key(n)));
  hid.forEach(cut);

  // ——— البطاقات: ترتيب، ومقاس، وإخفاء ———
  const lists = [...(sys ? [] : all(main, (n) => T.attr(n, 'data-sl') !== null)).map((n) => [n, P]), ...zones.flatMap((z) => all(z, (n) => T.attr(n, 'data-sl') !== null)).map((n) => [n, G])], info = [];
  let sized = false;
  for (const [l, Q] of lists) {
    const b = boxOf(l), cards = T.kids(l).filter((n) => T.attr(n, 'data-sc') !== null), sc = (n) => T.attr(n, 'data-sc'); const card = { b, l, show: cards.map(sc) }; if (Q === P) info.push(card);
    const off = Q.off?.[b] ?? [], want = (Q.cards?.[b] ?? []).filter((k) => cards.some((n) => sc(n) === k)), size = Q.size?.[b] ?? {};
    if (!cards.length || (!off.length && !want.length && !Object.keys(size).length)) continue;
    const rest = cards.filter((n) => !want.includes(sc(n))), first = rest.filter((n) => /^[a-z]+\/[^#]+$/.test(sc(n))), last = rest.filter((n) => !first.includes(n)); // ملف جديد ينزل أول، وبند جديد آخر القائمة
    const order = [...first, ...want.map((k) => cards.find((n) => sc(n) === k)), ...last].filter((n) => !off.includes(sc(n)));
    card.show = order.map(sc);
    if (cards.some((n) => size[sc(n)] === 2)) sized = true;
    for (const n of cards) if (off.includes(sc(n))) all(n, (x) => T.attr(x, 'id') !== null).forEach((x) => offIds.add(`${page}#${T.attr(x, 'id')}`));
    const numbered = cards.every((c) => wordsIn(c).some(seatNo));
    // الرقم (01) ولون الخانة يبقون مكانهم، والبطاقة تمشي
    shuffle(cards, order, (s, i, n) => {
      const was = cards.indexOf(n), seatCls = (T.attr(cards[i], 'class') ?? '').split(' ').filter((c) => SLOT.test(c)), z = size[sc(n)], end = s.search(/>/);
      let tag = s.slice(0, s.match(/<(?:[^>"]|"[^"]*")*>/)[0].length + s.indexOf('<')), body = s.slice(tag.length);
      const cls = (T.attr(n, 'class') ?? '').split(' ').filter((c) => c && !SLOT.test(c)), all2 = [...new Set([...cls, ...seatCls])].filter((c) => c !== 'big' || z !== 1); if (z === 2 && /(^|\s)nw(\s|$)/.test(T.attr(l, 'class') ?? '')) all2.push('big');
      if (T.attr(n, 'class') !== null) tag = tag.replace(/\sclass="[^"]*"/, ` class="${[...new Set(all2)].join(' ')}"`);
      if (z) tag = tag.replace(/<[a-z0-9]+/i, `$& data-sz="${z}"`);
      tag = tag.replace(new RegExp(`(--i:)${was}(?=["; ])`), `$1${i}`);
      if (numbered && was !== i) body = body.replace(new RegExp(`(>\\s*)(0?)${was + 1}(\\s*</)`), (_, a, z, c) => a + (z || (was > 8 && /^0/.test(T.text(wordsIn(cards[0]).find(seatNo)).trim())) ? String(i + 1).padStart(2, '0') : i + 1) + c);
      return end < 0 ? s : tag + body;
    });
  }
  if (sized) css.push('@media(min-width:700px){.site [data-sz="2"]{grid-column:span 2}}');

  // ——— كلام قوقل، وصنّاع الصفحة ———
  if (P.title || P.desc) {
    const meta = (n, v) => T.attr(n, 'name') === v || T.attr(n, 'property') === v, ms = all(doc, (n) => n.tagName === 'meta'), old = textOf2(all(doc, (n) => n.tagName === 'title')[0]), own = old.endsWith(CLUB), name = own ? old.slice(0, -CLUB.length) : old;
    const full = P.title ? P.title + (own ? CLUB : '') : old, desc = ms.find((n) => meta(n, 'description')), wasDesc = T.attr(desc, 'content');
    if (P.title) { const t = T.kids(all(doc, (n) => n.tagName === 'title')[0])[0]; op(...loc(t), esc(full)); ms.filter((n) => meta(n, 'og:title')).forEach((n) => setAttr(n, 'content', full)); ms.filter((n) => (meta(n, 'og:image:alt') || meta(n, 'fic:share')) && T.attr(n, 'content') === name).forEach((n) => setAttr(n, 'content', P.title)); }
    if (P.desc) { ms.filter((n) => meta(n, 'description') || meta(n, 'og:description')).forEach((n) => setAttr(n, 'content', P.desc)); ms.filter((n) => T.attr(n, 'data-line') === wasDesc).forEach((n) => setAttr(n, 'data-line', P.desc)); }
    for (const s of all(doc, (n) => n.tagName === 'script' && T.attr(n, 'type') === 'application/ld+json')) { const swap = (v) => (Array.isArray(v) ? v.map(swap) : v && typeof v === 'object' ? (/^(Organization|WebSite)$/.test(v['@type']) ? v : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, swap(x)]))) : v === old && P.title ? full : v === name && P.title ? P.title : v === wasDesc && P.desc ? P.desc : v); const t = s.childNodes[0]; op(...loc(t), JSON.stringify(swap(JSON.parse(t.value))).replace(/</g, '\\u003c')); }
  }
  if (P.makers?.length) { const end = all(main, (n) => /print-only/.test(T.attr(n, 'class') ?? ''))[0], at = loc(end)[0]; op(at, at, `<p class="wrap st-makers">صنّاع الصفحة: <span data-ar>${esc(P.makers.join('، '))}</span></p>`); css.push('.site .st-makers{margin:0 auto;padding-block:1.5rem;text-align:center;font-size:.9375rem;color:var(--lx-fg2,var(--muted))}'); }
  if (css.length) { const at = doc.childNodes.find((n) => n.tagName === 'html').childNodes.find((n) => n.tagName === 'head').sourceCodeLocation.endTag.startOffset; op(at, at, `<style>${css.join('')}</style>`); }

  // ——— الكتابة والخريطة ———
  const drawn = draw(html, ops), seen = [...(ops.some((o) => o.sx) ? draw(html, ops.filter((o) => !o.sx)) : drawn).matchAll(/\uE000(\d+)\uE001/g)].map((m) => marks[+m[1]]), done = drawn.replace(/\uE000\d+\uE001/g, '');
  if (done !== before) { writeFileSync(file, done); changed++; }
  const row = (l) => { while (l.length && (l.at(-1) === undefined || (Array.isArray(l.at(-1)) && !l.at(-1).length))) l.pop(); return l.map((x) => (x === undefined ? '' : x)); };
  const tRow = (r) => row([hash(r.text), r.block, r.aid, r.others ?? [], r.auto]);
  if (page === 'index') { const one = new Map(); for (const r of grows) one.set(r.block + hash(r.text) + r.aid, tRow(r)); const two = new Map(); for (const l of glk) two.set(l.block + l.raw + l.aid, row([l.raw, l.txt, l.block, l.aid, l.value, l.others ?? []])); map.pages['*'] = { anchors: [...one.values()], links: [...two.values()], images: [], ...(Object.keys(gstyles).length && { styles: gstyles }) }; }
  if (sys) continue;
  const label = (n) => { const h = all(n, (x) => /^h[1-4]$/.test(x.tagName) && !/(^|\s)vh(\s|$)/.test(T.attr(x, 'class') ?? ''))[0]; return norm((h && (T.attr(h, 'aria-label') || textOf(h, T))) || T.attr(n, 'aria-label') || T.text(wordsIn(n)[0] ?? { nodeName: '#text', value: '' })).slice(0, 60); };
  const upKey = (n) => boxOf(T.up(n)) || undefined;
  map.pages[page] = {
    file: `${page}.html`,
    blocks: everyBlock.map((n) => { const ls = info.find((x) => x.b === key(n)), g = groups.find((x) => x.includes(n)); return { k: key(n), label: label(n), ...(hid.includes(n) && { hid: true }), ...(upKey(n) && { in: upKey(n) }), ...(g && { move: groups.indexOf(g) + 1 }), ...(ls && { cards: ls.show, src: T.attr(ls.l, 'data-sl'), ...(GRID.test(T.attr(ls.l, 'class') ?? '') && !/ab-strip/.test(T.attr(T.up(ls.l), 'class') ?? '') && { sizes: true }) }), ...(P.off?.[key(n)]?.length && { off: P.off[key(n)] }) }; }),
    anchors: seen.filter((r) => r.u).map(tRow), links: seen.filter((r) => r.raw).map((l) => row([l.raw, l.txt, l.block, l.aid, l.value, l.others ?? []])), images: seen.filter((r) => r.key).map((m) => row([m.key, m.block, m.aid, m.others ?? []])),
    ...(Object.keys(styles).length && { styles }), ...(dropped.length && { dropped }),
  };
  const order = (P.order ?? []); if (order.length) { const at = (b) => { const i = [...done.matchAll(/data-sb="([^"]+)"/g)].findIndex((m) => m[1] === b.k); return i; }; const put = P.hide?.length ? new Map(map.pages[page].blocks.map((b, i, l) => [b, at(b) >= 0 ? at(b) : Math.max(0, ...l.slice(0, i).map(at)) + 0.5])) : null; map.pages[page].blocks.sort((a, b) => (put ? put.get(a) - put.get(b) : at(a) - at(b))); } // المخفي ما له مكان في الصفحة: بعد اللي كان قبله
}
function textOf2(n) { return T.kids(n).map((k) => T.text(k) ?? '').join(''); }
// نتيجة بحث توصل لبطاقة انشالت: تطلع من الفهرس معها
const ix = join(DIST, 'search.json');
if (offIds.size && existsSync(ix)) { const j = JSON.parse(readFileSync(ix, 'utf8')); j.items = j.items.filter((h) => { const [u, id] = h.u.split('#'); return !id || !offIds.has(`${pageOf(u || 'index', 'index')}#${id}`); }); writeFileSync(ix, JSON.stringify(j)); }
if (lost.length) map.lost = [...new Set(lost)]; // أماكن محفوظة في pages.json وما عادت في الصفحة
writeFileSync(join(DIST, 'studio-map.json'), JSON.stringify(map));
console.log(`studio: ${Object.keys(map.pages).length} صفحة في الخريطة، ${changed} عليها تعديل` + (gone.length ? `، و${gone.length} ما لقيت مكانه:` : ''));
for (const g of [...new Set(gone)].slice(0, 20)) console.log('  -', g);
