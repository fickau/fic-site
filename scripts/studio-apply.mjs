// يطبّق دفعة من صفحة الشغل على ملفات الموقع: node scripts/studio-apply.mjs batch.json [مجلد الصور]
// كل تعديل ينفحص لحاله: القسم والمكان والنوع وشروط الملف، وقيمته القديمة لازم تكون اللي في الملف الحين. اللي ما ينطبق ينترك (skipped) والباقي ينزل.
// الملف يتغيّر منه مكان التعديل بس: التعليقات والترتيب والأسطر الفاضية تبقى. وآخر سطر يطبعه JSON: { applied, skipped, why }.
// السجلات عامة: ما ينطبع فيها كلام التعديل ولا اسم أحد.
import { readFileSync, writeFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { isDeepStrictEqual as eq } from 'node:util';
import { parse, parseDocument, stringify, Document, Scalar, isMap, isSeq, isScalar } from 'yaml';
import sharp from 'sharp';
import { ADD } from '../src/lib/studio-limits.js';
import { norm, words, unstretch, hash, srcKey, parseAid, toPath } from '../src/lib/studio-aid.js';
import { DEPTS, canPage, canFile, deptOfPage } from '../src/lib/studio-depts.js';
import { kindOf, wrong, clean as cleanStyle, merge } from '../src/lib/studio-style.js';
import { enKey, enBack, enFits, normEn, AR } from '../src/lib/en-key.js';
import { CONTENT, PAGES_JSON, loadContent, readPages, FIXED, isImage, schemas, limits, limitKey, sitePages } from './studio-lib.mjs';

const no = (why) => { throw Object.assign(new Error(why), { skip: true }); };
const own = (o, k) => (Object.hasOwn(o, k) ? o[k] : undefined);
const SAFE = /^[\w./#[\]-]{1,120}$/, BAD_KEY = /^(__proto__|constructor|prototype)$/;
/** نص نظيف بلا حروف تحكم ولا حروف اتجاه مخفية */
const clean = (s, max = 6000) => { if (typeof s !== 'string') no('type'); const t = s.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000B-\u001F\u007F\u200B\u200E\u200F\u202A-\u202E\u2060-\u2069\uE000\uE001\uFEFF]/g, ''); if (t.length > max) no('long'); return t; };
const line = (s, max = 600) => clean(s, max).replace(/\s+/g, ' ').trim();

// ——— YAML: نقص ونلصق في مكان القيمة ———
const at = (o, path) => path.reduce((x, k) => (x === null || typeof x !== 'object' ? undefined : own(x, k)), o);
const indentOf = (src, pos) => pos - (src.lastIndexOf('\n', pos - 1) + 1);
function scalar(value, type, pad) {
  if (typeof value !== 'string') return String(value);
  if (value.includes('\n')) { if (/^\s|\s\n|\n\s/.test(value.split('\n').filter(Boolean).join('\n')) || /^\s/.test(value)) return JSON.stringify(value); return `|-\n${value.split('\n').map((l) => (l ? pad + l : '')).join('\n')}`; }
  const s = new Scalar(value); s.type = /^BLOCK/.test(type ?? '') ? 'PLAIN' : type; const d = new Document(); d.contents = s;
  return d.toString({ lineWidth: 0, doubleQuotedMinMultiLineLength: 1e9 }).trimEnd();
}
/** كل كتابة تنقرأ من جديد وتتقارن بالمطلوب، ولو فرقت نجرّب صيغة أضمن، ولو ما ضبطت ينترك التعديل */
const settle = (want, ...tries) => { for (const t of tries) { let got; try { const s = t(); got = s && parse(s); if (s && eq(got, want)) return s; } catch { /* صيغة ما صلحت: اللي بعدها */ } } no('write'); };
const withValue = (src, path, v) => { const o = parse(src) ?? {}; let x = o; for (const k of path.slice(0, -1)) x = x[k]; x[path.at(-1)] = v; return o; };
function setValue(src, path, value) {
  const doc = parseDocument(src), want = withValue(src, path, value), node = doc.getIn(path, true);
  if (isScalar(node) && node.range) {
    const [s, e] = node.range, block = /^BLOCK/.test(node.type ?? ''), lineStart = src.lastIndexOf('\n', s - 1) + 1, pad = ' '.repeat(src.slice(lineStart).match(/^[ ]*(- +)*/)[0].length + 2), nl = block && src.slice(s, e).endsWith('\n') ? '\n' : '', put = (t) => () => src.slice(0, s) + t + nl + src.slice(e);
    // نص كان على سطر تحت «>-» يبقى كذا
    const fold = node.type === 'BLOCK_FOLDED' && typeof value === 'string' && !value.includes('\n') ? [put(`>-\n${pad}${value}`)] : [];
    return settle(want, ...fold, put(scalar(value, node.type, pad)), put(typeof value === 'string' ? JSON.stringify(value) : String(value)));
  }
  // خانة ما كانت مكتوبة: سطر جديد آخر البند
  const up = path.length > 1 ? doc.getIn(path.slice(0, -1), true) : doc.contents, k = path.at(-1); if (!isMap(up) || typeof k !== 'string') no('path');
  const text = `${k}: ${scalar(value, null, '')}`;
  if (up.flow) { const e = src.lastIndexOf('}', up.range[1] - 1); return settle(want, () => src.slice(0, e).replace(/[ ]*$/, '') + `, ${text} ` + src.slice(e), () => src.slice(0, e).replace(/[ ]*$/, '') + `, ${k}: ${JSON.stringify(value)} ` + src.slice(e)); }
  const pad = ' '.repeat(indentOf(src, up.items[0]?.key.range[0] ?? 0)), e = up.range[1], head = src.slice(0, e).replace(/\n*$/, '\n');
  return settle(want, () => head + pad + text + '\n' + src.slice(e).replace(/^\n/, ''), () => head + pad + `${k}: ${JSON.stringify(value)}\n` + src.slice(e));
}
const dropValue = (src, path) => { const o = parse(src); delete at(o, path.slice(0, -1))[path.at(-1)]; const doc = parseDocument(src), pair = (path.length > 1 ? doc.getIn(path.slice(0, -1), true) : doc.contents); if (!isMap(pair)) no('path'); const it = pair.items.find((p) => p.key.value === path.at(-1)); if (!it) return src; const s = src.lastIndexOf('\n', it.key.range[0] - 1) + 1, e = src.indexOf('\n', (it.value?.range ?? it.key.range)[1] - 1); return settle(o, () => { if (pair.flow || src.slice(s, it.key.range[0]).trim()) return null; return src.slice(0, s) + (e < 0 ? '' : src.slice(e + 1)); }, () => { doc.deleteIn(path); return doc.toString({ lineWidth: 0, doubleQuotedMinMultiLineLength: 1e9 }); }); };
/** بند جديد آخر القائمة */
function pushItem(src, path, item) {
  const want = parse(src) ?? {}, list = at(want, path), doc = parseDocument(src), seq = doc.getIn(path, true);
  const key = path.at(-1);
  if (list === undefined || list === null) { at(want, path.slice(0, -1))[key] = [item]; } else list.push(item);
  const write = (pad) => stringify([item], { lineWidth: 0, doubleQuotedMinMultiLineLength: 1e9 }).trimEnd().split('\n').map((l) => pad + l).join('\n') + '\n';
  if (isSeq(seq) && !seq.flow && seq.items.length) { const pad = ' '.repeat(indentOf(src, src.lastIndexOf('-', seq.items[0].range[0]))), e = seq.range[1]; return settle(want, () => src.slice(0, e).replace(/\n*$/, '\n') + write(pad) + src.slice(e).replace(/^\n(?=\S)/, '')); }
  if (isSeq(seq) && !seq.items.length) { const [s, e] = seq.range, pad = ' '.repeat(src.slice(src.lastIndexOf('\n', s - 1) + 1).match(/^ */)[0].length + 2); return settle(want, () => src.slice(0, s).replace(/ $/, '') + '\n' + write(pad).trimEnd() + src.slice(e)); }
  return settle(want, () => { doc.setIn(path, list === undefined || list === null ? [item] : [...list]); return doc.toString({ lineWidth: 0, doubleQuotedMinMultiLineLength: 1e9 }); });
}

// مصدر قائمة كل قسم: نفس data-sl في الصفحة. مكتوب هنا لأن الدفعة تنطبق قبل البناء، والاختبار يقارنه بالخريطة
const SOURCES = { 'news:list': 'news', 'albums:list': 'events', 'about:shots': 'photos', 'about:goals': 'about/index.yaml#goals', 'about:values': 'about/index.yaml#values', 'about:why': 'about/index.yaml#whyJoin', 'membership:gets': 'about/index.yaml#memberGets', 'membership:standard': 'membership/standard.yaml#points', 'membership:back-alumni': 'membership/alumni.yaml#points', 'membership:back-experts': 'membership/experts.yaml#points', 'contact:sectors': 'about/index.yaml#partnerSectors', 'contact:types': 'about/index.yaml#partnerTypes', 'contact:steps': 'about/index.yaml#partnerSteps', 'contact:value': 'about/index.yaml#partnerValue', 'contact:partners': 'partners', 'experts:list': 'boards/experts.yaml#members', 'alumni:list': 'boards/alumni.yaml#members', 'index:partners': 'partners', 'index:ads': 'announcements', '*:foot': 'about/index.yaml#faq', 'events:early': 'events', 'events:meetings': 'events?kind=meeting', 'events:programs': 'events', 'events:initiatives': 'events?kind=initiative', 'events:visits': 'events?kind=visit', 'events:soon': 'events' };
export function sourceOf(page, b, content) {
  const k = `${page}:${b}`; if (Object.hasOwn(SOURCES, k)) return SOURCES[k]; let m;
  if (/^(about|team)$/.test(page)) { if (b === 'members') return 'members/index.yaml#names'; if (/^(experts|alumni)$/.test(b)) return `boards/${b}.yaml#members`; if ((m = b.match(/^unit-([\w-]+)$/))) return `team/${m[1]}.yaml#members`; }
  if (page.startsWith('events/') && b === 'album') return `photos?event=${page.slice(7)}`;
  if (page.startsWith('knowledge/') && /^(authors|supervisors)$/.test(b)) return `articles/${page.slice(10)}.yaml#${b}`;
  if (/^newsletter(\/|$)/.test(page)) { const l = Object.keys(content).filter((f) => f.startsWith('newsletter/')), f = page === 'newsletter' ? l.sort((x, y) => String(content[y].date).localeCompare(String(content[x].date)) || content[y].issue - content[x].issue)[0] : l.find((x) => `newsletter/${content[x].issue}` === page); if (b === 'stats') return `${f}#stats`; if ((m = b.match(/^part-(\d+)$/))) return `${f}#sections[${m[1] - 1}].items`; }
  return '';
}

// ——— التطبيق ———
export async function apply(batch, imgDir) {
  if (!batch || typeof batch !== 'object' || !Object.hasOwn(DEPTS, batch.dept) || !Array.isArray(batch.edits)) throw new Error('دفعة شكلها غلط');
  const dept = batch.dept, P = readPages(), content = loadContent(true), L = await limits(), S = await schemas(), pages = sitePages(), skipped = [], why = {}, used = new Set(), texts = new Map(), born = new Map();
  const dictFile = `${CONTENT}/i18n/en.json`, dict = JSON.parse(readFileSync(dictFile, 'utf8')), pairs = new Map(dict.pairs.map((p) => [normEn(p.ar), p])); let enDirty = false;
  const src = (f) => { if (!texts.has(f)) texts.set(f, readFileSync(join(CONTENT, f), 'utf8')); return texts.get(f); };
  const issues = (f, d) => { const r = S[f.split('/')[0]].schema.safeParse(d); return r.success ? [] : r.error.issues.map((i) => i.path.join('.') + i.code); };
  /** يحفظ الملف في الذاكرة لو بقي على شروطه */
  const save = (f, next) => { const old = born.has(f) ? [] : issues(f, parse(src(f)) ?? {}), now = issues(f, parse(next)); if (now.some((x) => !old.includes(x))) no('schema'); texts.set(f, next); content[f] = parse(next); };

  const pagePath = (v) => { const m = v.match(/^([a-z0-9][a-z0-9/-]*)(#[\w-]+)?$/); return m && pages.has(m[1]) && deptOfPage(m[1]) !== null; };
  const url = (v) => { const s = line(v, 1500); if (/[\u0000-\u0020\\<>"`]/.test(s)) no('link'); if (/^#[\w-]+$/.test(s) || pagePath(s)) return s; if (/^files\/[\w./-]+\.pdf$/.test(s) && !s.includes('..') && existsSync(join('public', s))) return s; if (/^mailto:[^\s@?]+@[^\s@?]+\.[a-z]{2,}(\?[\w%=&.+-]*)?$/i.test(s)) return s; try { const u = new URL(s); if (u.protocol === 'https:' && u.hostname.includes('.') && !u.username) return s; } catch { /* مو رابط */ } no('link'); };
  /** صورة: مرفوعة في هالدفعة (رقمها)، أو ملف موجود في public/images، أو غلاف بحث (صور الأخبار الأصلية) */
  const picture = async (v) => {
    if (v && typeof v === 'object') {
      const id = v.img; if (typeof id !== 'string' || !/^[0-9a-f]{32}$/.test(id)) no('image'); const out = `images/studio/${id}.jpg`, to = join('public', out);
      if (!existsSync(to)) { const from = imgDir && join(imgDir, id); if (!from || !existsSync(from)) no('image'); let buf; try { const m = await sharp(from, { limitInputPixels: 6e7 }).metadata(); if (!['jpeg', 'png', 'webp'].includes(m.format)) no('image'); buf = await sharp(from, { limitInputPixels: 6e7 }).rotate().resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true }).flatten({ background: '#fff' }).jpeg({ quality: 86, mozjpeg: true }).toBuffer(); } catch { no('image'); } mkdirSync(join('public', 'images/studio'), { recursive: true }); writeFileSync(to, buf); }
      used.add(out); return { path: out, alt: v.alt === undefined ? undefined : line(v.alt, 300) };
    }
    const p = line(v, 200); if (!/^(images|files\/articles\/[\w-]+\/pages)\/[\w./-]+\.(jpe?g|png|webp)$/i.test(p) || p.includes('..') || !existsSync(join('public', p))) no('image'); return { path: p };
  };
  // ——— الإنجليزي: ترجمته لو كتبها، وإلا القديمة معلّمة old، والصفحة الإنجليزية تبقى إنجليزية ———
  const bare = new Map(dict.pairs.map((p) => [norm(p.ar), p])); // العناوين محفوظة بالكشيدة
  const english = (was, now, en) => {
    const n = enKey(now); if (!AR.test(n.key)) return; const mine = typeof en === 'string' && normEn(en);
    if (mine) { const t = enBack(clean(mine, 6000), n.vals), p = pairs.get(n.key); if (p) { if (p.en !== t || p.old) { p.en = t; delete p.old; enDirty = true; } } else { const q = { ar: n.key, en: t }; pairs.set(n.key, q); dict.pairs.push(q); enDirty = true; } return; }
    const w = enKey(was ?? '').key, old = pairs.get(w) ?? bare.get(norm(w)); if (pairs.has(n.key) || !old || !enFits(old.en, n.vals)) return;
    const q = { ar: n.key, en: old.en, old: true }; pairs.set(n.key, q); dict.pairs.push(q); enDirty = true;
  };
  const EN_OF = (o, k) => (o && Object.hasOwn(o, `${k}En`) ? `${k}En` : k === 'title' && o && Object.hasOwn(o, 'en') ? 'en' : null);

  /** المقطع القصير مصوّر لصورته: تتبدّل فينشال معها (إلا لو قال يبقى)، وترجع صورتها الأصلية فيرجع معها.
      في صور الألبوم يبقى '' مو محذوف، لأن Photos.astro ياخذ مقطع اللقاء لو الخانة مو موجودة */
  const reel = (f, now, keep) => {
    const m = f.match(/^(events|photos)\/([\w-]+)\.yaml$/), cur = content[f].clip; if (!m) return;
    if (typeof now === 'string' && now.startsWith(`images/${m[1]}/${m[2]}/`)) { const old = [`images/${m[1]}/${m[2]}/clip.mp4`, `images/events/${m[2]}/clip.mp4`].find((p) => existsSync(join('public', p))); if (old && !cur) { const t = src(f), l = /^clip: ""$/m; save(f, l.test(t) ? t.replace(l, `clip: ${old}`) : setValue(t, ['clip'], old)); } return; }
    if (cur && !keep) save(f, m[1] === 'photos' ? setValue(src(f), ['clip'], '') : dropValue(src(f), ['clip']));
  };
  /** خانة في ملف محتوى */
  async function yaml(e, a) {
    const path = toPath(a.path), f = a.file; if (!path || !Object.hasOwn(content, f) || !canFile(dept, f, a.path) || FIXED(f, a.path)) no('perm');
    const c = f.split('/')[0], rule = own(L[c] ?? {}, limitKey(path)); if (!rule) no('path');
    const cur = at(content[f], path); let now = e.now, was = e.was;
    if (e.t === 'image' || isImage(a.path)) { if (!isImage(a.path)) no('type'); now = now === null || now === '' ? '' : (await picture(now)).path; if (srcKey(cur ?? '') !== srcKey(typeof was === 'object' ? '' : was)) no('changed'); } else if (rule[2] === 'bool') { if (typeof now !== 'boolean') no('type'); if ((cur ?? false) !== (was ?? false)) no('changed'); } else if (rule[2] === 'number') { now = typeof now === 'number' ? now : now === '' || now === null ? '' : Number(line(String(now), 20)); if (now !== '' && !Number.isFinite(now)) no('type'); if (String(cur ?? '') !== String(was ?? '')) no('changed'); } else if (rule[2] === 'date') { now = now === null ? '' : line(now, 30); if (now && (!/^\d{4}-\d\d-\d\d(T\d\d:\d\d(:\d\d)?(\.\d+)?Z?)?$/.test(now) || isNaN(new Date(now)))) no('date'); if (String(cur ?? '').slice(0, 10) !== String(was ?? '').slice(0, 10)) no('changed'); } else {
      now = now === null ? '' : clean(now); const isUrl = rule[2] === 'url' || e.t === 'link' || /(^|\.)(url|link|\w+Url)$|^social\./.test(a.path); if (isUrl && now) { now = url(now); if (now.startsWith('files/')) no('link'); if (now[0] === '#') now = (e.page === '*' ? 'index' : e.page) + now; if (rule[2] === 'url' && !/^https:/.test(now)) no('link'); } // القالب يفتح صفحة أو رابط كامل بس
      if (a.line !== undefined) { // سطر واحد من قيمة طويلة. «## » عنوان فرعي في نص البحث، وتبقى
        const ls = String(cur ?? '').split('\n'), real = ls.map((l, i) => [l, i]).filter(([l]) => l.trim()), hit = real[a.line]; if (!hit) no('changed');
        const pre = hit[0].match(/^## /)?.[0] ?? ''; if (norm(hit[0].slice(pre.length)) !== norm(was)) no('changed');
        const t = line(now, 6000), oldLine = hit[0].slice(pre.length); if (!t && f.startsWith('members/')) no('empty'); if (t) { ls[hit[1]] = pre + t; } else ls.splice(hit[1], 1); english(oldLine, t, e.en);
        if (f === 'members/index.yaml' && /^(names)$/.test(a.path)) for (const k of ['women', 'hide']) { const v = content[f][k]; if (typeof v === 'string' && v.split('\n').some((x) => norm(x) === norm(oldLine))) save(f, setValue(src(f), [k], v.split('\n').map((x) => (norm(x) === norm(oldLine) ? t : x)).join('\n'))); }
        save(f, setValue(src(f), path, ls.join('\n'))); return;
      }
      if (norm(cur ?? '') !== norm(was ?? '')) no('changed');
      const many = String(cur ?? '').includes('\n') || /(^|\.)(details|rules|body|word|story|bio)$/.test(a.path); now = many ? now.split('\n').map((l) => l.replace(/[ \t]+/g, ' ').trim()).join('\n').replace(/\n{3,}/g, '\n\n').trim() : line(now, 6000);
      if (rule[4] && now && !rule[4].includes(now)) no('select');
    }
    if (now === '' ) { if (rule[3] && !(f === 'about/index.yaml' && /^(intro|base)$/.test(a.path))) no('empty'); if (cur === undefined || cur === null) return; save(f, typeof cur === 'string' && !/^\d{4}-\d\d/.test(cur) && rule[2] === 'text' && !rule[4] && !isImage(a.path) && path.length > 1 && typeof path.at(-1) === 'number' ? no('empty') : dropValue(src(f), path)); return; }
    // نوع القيمة يبقى: رقم مكتوب كنص يبقى نص
    const keep = typeof cur === 'number' && typeof now === 'string' && /^-?\d+(\.\d+)?$/.test(now) && rule[2] === 'number' ? Number(now) : now;
    if (!eq(cur, keep)) save(f, setValue(src(f), path, keep));
    if (typeof now === 'string' && rule[2] === 'text' && !isImage(a.path)) {
      const box = at(content[f], path.slice(0, -1)), sib = path.length > 1 ? EN_OF(box, path.at(-1)) : null;
      if (sib) { if (e.en) save(f, setValue(src(f), [...path.slice(0, -1), sib], clean(normEn(String(e.en))))); } else { const o = String(cur ?? '').split(/\n+/).filter((x) => x.trim()), n = now.split(/\n+/).filter((x) => x.trim()), en = typeof e.en === 'string' ? e.en.split(/\n+/).filter((x) => x.trim()) : []; n.forEach((x, i) => english(o.length === n.length ? o[i] : n.length === 1 ? o[0] : '', x, n.length === 1 ? e.en : en.length === n.length ? en[i] : null)); }
    }
  }

  const slot = (page) => { if (!Object.hasOwn(P, page)) P[page] = {}; return P[page]; };
  const tidy = (page) => { const p = P[page]; if (!p) return; for (const [k, v] of Object.entries(p)) if (v === undefined || v === '' || (Array.isArray(v) && !v.length) || (v && typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length)) delete p[k]; if (!Object.keys(p).length) delete P[page]; };
  const keysOk = (l, max = 200) => { if (!Array.isArray(l) || l.length > max || l.some((k) => typeof k !== 'string' || !SAFE.test(k) || BAD_KEY.test(k)) || new Set(l).size !== l.length) no('move'); return [...l]; };
  const blockOk = (b) => { if (typeof b !== 'string' || !/^[\w.-]{1,60}$/.test(b) || BAD_KEY.test(b)) no('block'); return b; };
  const KINDS = { faq: (x) => ({ q: line(x.q ?? '', ADD.q), a: line(x.a ?? '', ADD.a) }), stats: (x) => ({ n: line(String(x.value ?? x.n ?? ''), ADD.value), t: line(x.label ?? x.t ?? '', ADD.label) }) };

  async function one(e) {
    if (!e || typeof e !== 'object' || typeof e.id !== 'string' || !/^e[0-9a-f]{16}$/.test(e.id)) no('id');
    const a = parseAid(e.aid) ?? (typeof e.aid === 'string' && /^(b:\*:foot|p:\*)$/.test(e.aid) ? { k: e.aid[0] === 'b' ? 'block' : 'page', page: '*', block: 'foot' } : null), page = e.page; if (!a) no('aid');
    if (page === '*' ? dept !== 'all' && a.k !== 'yaml' : !canPage(dept, page) || !pages.has(page)) no('perm');
    if (a.page !== undefined && a.page !== page) no('perm');
    if (e.t === 'style') { // شكل المكان في هالصفحة: رقعة مفتاح مفتاح، مستقلة عن كلامه
      const kind = kindOf(e.aid); if (!kind || (page === '*' && kind !== 'text') || (a.k === 'yaml' && !canFile(dept, a.file, a.path))) no('perm'); if (a.k === 'yaml' && at(content[a.file], toPath(a.path) ?? ['']) === undefined) no('path');
      if (e.now !== null && !cleanStyle(kind, e.now)) no('style'); const p = slot(page), cur = p.styles?.[e.aid], keys = e.now === null ? [] : Object.keys(e.now);
      if (e.was && typeof e.was === 'object' && !wrong(kind, e.was)) for (const k of keys) if (k !== 'd' && !eq(cur?.[k] ?? null, e.was[k] ?? null)) no('changed');
      const now = merge(cur, e.now === null ? null : cleanStyle(kind, e.now)); p.styles ??= {}; if (now) p.styles[e.aid] = now; else delete p.styles[e.aid]; if (Object.keys(p.styles).length > 3000) no('style'); return;
    }
    if (a.k === 'yaml' && e.t !== 'pos') { if (!['text', 'link', 'image', 'field'].includes(e.t)) no('type'); await yaml(e, a); if (/^(image|wide)$/.test(a.path)) reel(a.file, content[a.file][a.path], e.now?.clip === true); return; }
    if (page === 'index' && (a.block === 'leader' && ['text', 'link', 'image', 'size', 'item'].includes(e.t))) no('perm');
    const p = slot(page);
    if (e.t === 'text' || e.t === 'link') {
      if (a.k !== 'text') no('aid'); const list = (p[e.t + 's'] ??= []), link = e.t === 'link';
      // العنوان من النص الأصلي (الرابط: 'href:' + الأصلي)، فالتعديل الثاني يلقى الأول ويكتب فوقه
      const key = (w) => hash(link ? 'href:' + w : w), i = list.findIndex((t) => t.block === a.block && (t.n ?? 0) === a.n && key(t.was) === a.h), had = i >= 0 ? list[i] : null, first = had?.was ?? (link ? e.at?.href ?? e.was : e.at?.text ?? e.was);
      if (typeof first !== 'string' || key(first) !== a.h) no('changed'); const cur = had?.now ?? first; if (norm(cur) !== norm(e.was)) no('changed');
      const now = link ? url(e.now) : line(e.now, 3000); if (!now) no('empty'); if (/^t:[^:]+:leader:/.test(e.aid)) no('perm');
      if (!link) english(cur, now, e.en);
      if (words(now) === words(first) || (a.block === 'head' && words(now) === unstretch(first))) { if (i >= 0) list.splice(i, 1); } else { const t = { block: a.block, was: link ? first : norm(first), ...(a.n && { n: a.n }), now }; if (i >= 0) list[i] = t; else list.push(t); }
      return;
    }
    if (e.t === 'image') { if (a.k !== 'image' || /^brand\//.test(a.src)) no('aid'); const list = (p.images ??= []), i = list.findIndex((t) => t.src === a.src); if (e.now === null || (typeof e.now === 'string' && srcKey(e.now) === a.src)) { if (i >= 0) list.splice(i, 1); return; } const cur = i >= 0 ? srcKey(list[i].now) : a.src; if (typeof e.was === 'string' && srcKey(e.was) !== cur) no('changed'); const g = await picture(e.now), t = { src: a.src, now: g.path, ...(g.alt !== undefined && { alt: g.alt }) }; if (i >= 0) list[i] = t; else list.push(t); return; }
    if (e.t === 'pos') { const s = srcKey(e.at?.src ?? a.src ?? ''); if (!/^images\/[\w./-]+$/.test(s) || s.includes('..')) no('image'); const list = (p.pos ??= []), i = list.findIndex((t) => t.src === s); if (i >= 0) list.splice(i, 1); if (e.now === null) return; const n = (v) => { if (typeof v !== 'number' || !(v >= 0 && v <= 100)) no('pos'); return Math.round(v * 10) / 10; }; list.push({ src: s, x: n(e.now.x), y: n(e.now.y), mx: n(e.now.mx ?? e.now.x), my: n(e.now.my ?? e.now.y) }); return; }
    if (e.t === 'move') {
      if (e.at?.cards !== undefined || a.k === 'block') { const b = blockOk(e.at?.cards ?? a.block); p.cards ??= {}; if (e.now === null) delete p.cards[b]; else p.cards[b] = keysOk(e.now); return; }
      if (e.now === null) { delete p.order; return; } const now = keysOk(e.now).filter((k) => !['head', 'jump', 'people', 'nav', 'dock', 'foot'].includes(k)).map(blockOk); p.order = [...(p.order ?? []).filter((k) => !now.includes(k)), ...now]; return;
    }
    if (e.t === 'size') { if (!e.at?.key) no('size'); const b = blockOk(e.at.cards ?? a.block), [k] = keysOk([e.at.key]); p.size ??= {}; p.size[b] ??= {}; if (e.now === null) delete p.size[b][k]; else { if (![1, 2].includes(e.now)) no('size'); p.size[b][k] = e.now; } if (!Object.keys(p.size[b]).length) delete p.size[b]; return; }
    if (e.t === 'add') {
      const list = (p.add ??= []), id = (String(e.at?.id ?? e.id).match(/^e([0-9a-f]{16})$/) ?? no('id'))[1].slice(0, 8), i = list.findIndex((t) => t.id === id);
      if (e.now === null) { if (i >= 0) list.splice(i, 1); p.texts = p.texts?.filter((t) => t.block !== `add-${id}`); p.order = p.order?.filter((k) => k !== `add-${id}`); return; }
      const { kind } = e.now, t = { id, after: blockOk(e.at?.after ?? a.block), kind, title: line(e.now.title ?? '', ADD.title) }; if (!['faq', 'photos', 'stats', 'text'].includes(kind)) no('add');
      if (kind === 'text') { t.body = clean(e.now.body ?? '', ADD.body).trim(); if (!t.body) no('empty'); } else { if (!Array.isArray(e.now.items) || !e.now.items.length || e.now.items.length > ADD[kind]) no('add'); t.items = []; for (const x of e.now.items) { if (!x || typeof x !== 'object') no('add'); if (kind === 'photos') { const g = await picture(typeof x.img === 'string' && /^[0-9a-f]{32}$/.test(x.img) ? { img: x.img, alt: x.alt ?? '' } : x.img ?? x.now); t.items.push({ img: g.path, alt: line(x.alt ?? '', 300) }); } else { const y = KINDS[kind](x); if (Object.values(y).some((v) => !v)) no('empty'); t.items.push(y); } } }
      if (i >= 0) list[i] = t; else list.push(t); return;
    }
    if (e.t === 'item' && e.at?.blocks) { // القسم كامل: ينخفي من الصفحة ويرجع، وكلامه ما ينلمس
      const k = e.now?.off ?? e.now?.on; if (k !== a.block || ['head', 'jump', 'people', 'nav', 'dock', 'foot'].includes(k)) no('item'); const l = new Set(p.hide ?? []); if (e.now.off) l.add(blockOk(k)); else l.delete(k); p.hide = [...l]; return;
    }
    if (e.t === 'item') {
      const b = blockOk(e.at?.cards ?? a.block), off = (k, on) => {
        // بطاقة لها ملف (خبر، فعالية، صورة…) وصاحبها قسمه: تنشال من الموقع كله (_off). غيرها: من هالقائمة بس
        const file = /^[a-z]+\/[\w.-]+$/.test(k) ? k + '.yaml' : null; if (file && !Object.hasOwn(content, file)) no('changed'); const mine = file && canFile(dept, file), all = new Set(P._off ?? []); if (!on && all.has(k) && !mine) no('perm');
        if (mine) { if (on) all.add(k); else { all.delete(k); for (const q of Object.values(P)) if (q.off) for (const [x, l] of Object.entries(q.off)) q.off[x] = l.filter((y) => y !== k); } if (all.size) P._off = [...all]; else delete P._off; }
        p.off ??= {}; const l = new Set(p.off[b] ?? []); if (on) l.add(k); else l.delete(k); p.off[b] = [...l]; for (const [pg, q] of Object.entries(P)) if (q.off) { for (const x of Object.keys(q.off)) if (!q.off[x].length) delete q.off[x]; if (pg !== e.page) tidy(pg); }
      }, items = (P._items ??= {});
      if (e.now === null) { const m = own(items, e.at?.id); if (!m) no('changed'); off(m, true); delete items[e.at.id]; return; } // بند انضاف ثم تراجع عنه صاحبه: ينخفي، فأرقام البنود بعده ما تتغيّر
      if (e.now?.off) return off(keysOk([e.now.off])[0], true); if (e.now?.on) return off(keysOk([e.now.on])[0], false);
      if (!e.now?.add || typeof e.now.add !== 'object') no('item'); const first = e.at?.id ?? e.id, was = own(items, first); if (!/^e[0-9a-f]{16}$/.test(first)) no('id');
      if (was) off(was, true); items[first] = await grow(e, page, b); return; // عدّل بند انضاف قبل: القديم ينخفي والجديد مكانه
    }
    if (e.t === 'seo') { if (e.now === null) { delete p.title; delete p.desc; return; } for (const [k, [lo, hi]] of Object.entries(L2)) if (e.now[k] !== undefined) { const v = line(e.now[k] ?? '', 400); if (!v) { delete p[k]; continue; } if (v.length < lo || v.length > hi) no('long'); english(e.was?.[k], v, e.now.en?.[k]); p[k] = v; } return; }
    if (e.t === 'makers') { if (!Array.isArray(e.now) || e.now.length > 40) no('makers'); p.makers = e.now.map((n) => line(n, 60)).filter(Boolean); return; }
    no('type');
  }
  const L2 = { title: [2, 90], desc: [20, 300] };

  /** بند جديد: آخر القائمة في ملفها، أو ملف جديد (خبر، صورة، فعالية) */
  async function grow(e, page, b) {
    const source = sourceOf(page, b, content), [where, q] = source.split('?'), [file, path] = where.split('#'), add = e.now.add; if (!source) no('item');
    const c = file.split('/')[0], out = {}, base = path ? limitKey(toPath(path)) + '[]' : '';
    const field = async (k, v) => { const rule = own(L[c], [base, k].filter(Boolean).join('.')); if (!rule || BAD_KEY.test(k) || FIXED(file, k)) no('item'); if (isImage(k)) return (await picture(typeof v === 'string' && /^[0-9a-f]{32}$/.test(v) ? { img: v } : v)).path; if (rule[2] === 'bool') return v === true; if (rule[2] === 'number') return Number.isFinite(Number(v)) ? Number(v) : no('type'); if (rule[2] === 'date') return /^\d{4}-\d\d-\d\d(T[\d:.]+Z?)?$/.test(v) && !isNaN(new Date(v)) ? v : no('date'); const t = /^(body|bio|summary|details)$/.test(k) ? clean(v, 4000).trim() : line(v, 1000); return /(^|\.)(url|link|\w+Url)$/.test(k) && t ? url(t) : t; };
    if (!path) { // ملف جديد
      for (const [k, v] of [...Object.entries(add), ...new URLSearchParams(q ?? '')]) if (v !== '' && v !== null && v !== undefined) out[k] = await field(k, v);
      const name = `${c}/${c === 'events' && /^\d{4}-\d\d-\d\d/.test(out.date ?? '') ? out.date.slice(0, 10) + '-' : ''}${e.id.slice(1, 9)}.yaml`; if (!canFile(dept, name, '') || Object.hasOwn(content, name)) no('perm');
      if (c === 'photos') out.order = 1 + Math.max(0, ...Object.entries(content).filter(([f]) => f.startsWith('photos/')).map(([, d]) => d.order ?? 0)); if (c === 'photos' && !out.image) no('image');
      if (issues(name, out).length) no('schema'); const s = stringify(out, { lineWidth: 0, doubleQuotedMinMultiLineLength: 1e9 }); if (!eq(parse(s), out)) no('write'); texts.set(name, s); content[name] = out; born.set(name, true); return name.slice(0, -5);
    }
    if (!Object.hasOwn(content, file) || !canFile(dept, file, path) || FIXED(file, path)) no('perm');
    const arr = toPath(path), list = at(content[file], arr);
    if (c === 'members') { const n = line(add[''] ?? add.body ?? '', 80); if (n.split(' ').length < 2) no('empty'); if (String(list ?? '').split('\n').some((x) => norm(x) === n)) no('changed'); save(file, setValue(src(file), arr, `${list}\n${n}`)); return `names~${String(list).split('\n').filter((x) => x.trim()).length}`; }
    const plain = own(L[c], base) !== undefined, item = plain ? line(add[''] ?? add.body ?? '', 1000) : out; if (plain && !item) no('empty');
    if (!plain) for (const [k, v] of Object.entries(add)) if (v !== '' && v !== null && v !== undefined) out[k] = await field(k, v);
    save(file, pushItem(src(file), arr, item)); return `${/^(about|newsletter|articles|membership)$/.test(c) ? '' : file.slice(0, -5) + '#'}${path}[${(list ?? []).length}]`;
  }

  for (const e of batch.edits) {
    const back = JSON.stringify(P), t0 = new Map(texts), c0 = { ...content }, e0 = JSON.stringify(dict), d0 = enDirty;
    try { await one(e); tidy(e.page); } catch (err) {
      // تعديل ما صلح ما يترك أثر، لا في ملف ولا في الترجمة
      const w = err.skip ? err.message : 'error'; for (const k of Object.keys(P)) delete P[k]; Object.assign(P, JSON.parse(back)); for (const k of texts.keys()) if (!t0.has(k)) texts.delete(k); for (const [k, v] of t0) texts.set(k, v); for (const k of Object.keys(content)) if (!Object.hasOwn(c0, k)) delete content[k]; Object.assign(content, c0);
      if (JSON.stringify(dict) !== e0) { dict.pairs = JSON.parse(e0).pairs; pairs.clear(); dict.pairs.forEach((p) => pairs.set(normEn(p.ar), p)); enDirty = d0; }
      if (typeof e?.id === 'string' && /^e[0-9a-f]{16}$/.test(e.id)) { skipped.push(e.id); why[e.id] = w; } else why.bad = (why.bad ?? 0) + 1;
    }
  }
  const applied = batch.edits.length - skipped.length - (why.bad ?? 0);
  if (applied) {
    for (const [f, s] of texts) if (born.has(f) || s !== readFileSync(join(CONTENT, f), 'utf8')) writeFileSync(join(CONTENT, f), s);
    if (P._items) { const k = Object.keys(P._items); for (const x of k.slice(0, Math.max(0, k.length - 200))) delete P._items[x]; if (!Object.keys(P._items).length) delete P._items; }
    if (/^j[0-9a-f]{16}$/.test(batch.batch ?? '')) P._done = [...(P._done ?? []).filter((x) => x !== batch.batch), batch.batch].slice(-50);
    mkdirSync(join(CONTENT, 'studio'), { recursive: true }); writeFileSync(PAGES_JSON, JSON.stringify(P, null, 1) + '\n');
    if (enDirty) writeFileSync(dictFile, JSON.stringify(dict, null, 1) + '\n');
  }
  return { applied, skipped, why };
}
if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) console.log(JSON.stringify(await apply(JSON.parse(readFileSync(process.argv[2], 'utf8')), process.argv[3])));
