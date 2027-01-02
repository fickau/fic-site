// خادم صفحة الشغل («صفحاتي»، /studio): روابط الفريق، والمسودات، والنشر، والملاحظات، والأقفال، والاتصال المباشر. كله تحت /api/studio/.
// التخزين نسختان ما تلمس وحدة الثانية: live للفريق، وdemo للتجربة (رموزها وصورها تبدأ بـ x، وتشتغل لو STUDIO_DEMO=1، وما توصل GitHub أبدًا).
// الأسرار من لوحة Cloudflare، ولا ينكتب منها شي هنا لأن المستودع عام:
//   STUDIO_KEY  يفتح أول رابط لصاحب الموقع (POST first). لو ما انضبط يكفي ADMIN_KEY. ما ينحفظ ولا ينحط في رابط.
//   env.AI      الـAI داخل الصفحة (Workers AI المجاني، بلا مفتاح). عدّاده في نسخة ثالثة (ai) مشتركة بين الفريق والتجربة.
//   STUDIO_GH   مفتاح مستودع الموقع (Contents: read and write، لحساب مدير المستودع). بدونه كل شي يشتغل، والمنشور ينتظر في الدور.
// طريق النشر: التعديلات والصور blobs، ثم repository_dispatch، ثم ننتظر وسم النتيجة (studio/<id> أو studio-fail/<id>)، ثم نقدّم main بلا force.
// شكل كل طلب ورد مكتوب عند كل نقطة ($اسمها) في كلاس Studio.
import { DurableObject } from 'cloudflare:workers';
import { DEPTS, deptOfPage, deptOfFile, canPage, canFile } from '../src/lib/studio-depts.js';
import { norm, words as letters, srcKey, parseAid, toPath } from '../src/lib/studio-aid.js';
import { aiMessages, againMessages, brevity, goals, gapsIn, stylish, TASKS } from '../src/lib/studio-ai.js';
import { intent, target, button, wantsEnglish, dayOf } from '../src/lib/studio-intent.js';
import { KEYS as STYLE, clean as styled, merge, wrong, kindOf } from '../src/lib/studio-style.js';
import { ADD, NOTE, NEED } from '../src/lib/studio-limits.js';
import { LIMITS, units, guess, room, run, spent, readAi, missed, settle, gaps, lacks } from './ai.js';

const REPO = 'fickau/fic-site';
const TOKEN = /^x?[0-9a-f]{32}$/, EID = /^e[0-9a-f]{16}$/, IMG = /^x?[0-9a-f]{32}$/, BLOCK = /^[\w.-]{1,60}$/, CARD = /^[\w./#[\]-]{1,140}$/;
const MAX_IMAGE = 1.5 * 1024 * 1024, MAX_BODY = 300000, DAY = 86400000;
const PUT = "('queue','going','out','on')"; // المنشور: من أول ما يضغط «انشر» لين يظهر للزوار
// أنواع التعديل، وأي عنوان (aid) يقبله كل نوع
const TYPES = { text: ['yaml', 'text'], link: ['yaml', 'text', 'image', 'block'], image: ['yaml', 'image'], pos: ['yaml', 'image'], move: ['block', 'page'], size: ['block'], add: ['block', 'page'], item: ['block'], field: ['yaml'], seo: ['page'], style: ['yaml', 'text', 'image', 'block', 'card'] };
// خانات ما تتعدل من هنا (نفس FIXED في scripts/studio-lib.mjs): كلمة ولي العهد، واللي يقرأه كود الموقع مو الزائر. والصور لها نوعها
const FIXED = (file, path) => (file === 'about/index.yaml' && /^leader\b/.test(path)) || /(^|\.)(storyMarks|storyPhotos|code|group|order|feature|low|consent|showName|hide)(\[|\.|$)/.test(path) || (file.startsWith('site/') && /^(stats|preview|certificatesOpen)\b/.test(path)) || (file.startsWith('quiz/') && /\.(points|to)$/.test(path)) || /(^|\.)(pdf|cv|clip|shareImage)$/.test(path);
const PHOTO = /(^|\.)(image|wide|photo|logo)$/, LINK = /(^|\.)(url|link|\w+Url)$|^social\./; // خانة رابط حتى لو شرطها في البناء «نص»
const MANY = ['add', 'item']; // كل واحد منها لحاله، والباقي قيمة وحدة لكل مكان

class No extends Error { constructor(s, j) { super(j.error); this.s = s; this.j = j; } }
const no = (s, error, more = {}) => { throw new No(s, { error, ...more }); };
const bad = (field, why, more) => no(422, 'field', { field, ...(why && { why }), ...more });

const hex = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, '0')).join('');
const sha = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, '0')).join('');
const J = (s) => (s === null || s === undefined || s === '' ? null : JSON.parse(s)), S = (v) => JSON.stringify(v ?? null);
const iso = (t = Date.now()) => new Date(t).toISOString();
const b64 = (u) => { if (u.toBase64) return u.toBase64(); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
const digits = (s) => String(s).replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, (d) => d.charCodeAt(0) - 0x6f0);
// حروف مخفية تجي مع النسخ من واتساب، وحروف تحكم. السطر الجديد يبقى في الكلام المتعدد الأسطر بس
const tidy = (s, lines) => {
  const t = (typeof s === 'string' ? s : typeof s === 'number' ? String(s) : '').normalize('NFC').replace(/\r\n?/g, '\n').replace(/[\u00ad\u061c\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff\ufff9-\ufffb]/g, '');
  return (lines ? t.replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u00a0\u2028\u2029]/g, ' ').replace(/\n{3,}/g, '\n\n') : t.replace(/[\u0000-\u001f\u007f-\u00a0\u2028\u2029]/g, ' ')).replace(/ {2,}/g, ' ').trim();
};
/** كلام بطول محدد: ينرفض الطويل وما ينقص منه شي بالسكوت */
const words = (s, max, field, lines) => { const t = tidy(s, lines); if (t.length > max) bad(field, 'long', { max, n: t.length }); return t; };
/** parseAid، ومعها مكانين في صفحة «*» (القائمة وآخر الصفحة) ما يعرفهم. وkind وش شكله (كلام، صورة، بطاقة، قسم) */
const where = (s) => { const a = parseAid(s) ?? (s === 'b:*:foot' ? { k: 'block', page: '*', block: 'foot' } : s === 'p:*' ? { k: 'page', page: '*' } : null); return a && { ...a, kind: kindOf(s) }; };
/** الشكل (style) رقعة فوق اللي قبلها، مفتاح مفتاح. لون جديد بلا لونه في الداكن (d) يشيل القديم */
const over = (a, b) => ({ ...a, ...(b && 'c' in b && !('d' in b) && a && 'd' in a && { d: null }), ...b }), pick = (o, keys) => Object.fromEntries(keys.filter((k) => o && Object.hasOwn(o, k)).map((k) => [k, o[k]]));
const pics = (json) => [...String(json).matchAll(/"img":"(x?[0-9a-f]{32})"/g)].map((m) => m[1]);
/** ترتيب العنصر بين إخوانه من الصفحة: {g,i,n} */
// وين هو على الشاشة: y أوله وآخره بالبكسل، وin رقم اللي هو داخله في كل مجموعة ما هو منها. للنقل من صندوق لصندوق
const lies = ({ y, in: box }) => ({ ...(Array.isArray(y) && y.length === 2 && y.every(Number.isFinite) && y[1] > y[0] && { y: y.map(Math.round) }), ...(box && typeof box === 'object' && { in: Object.fromEntries(Object.entries(box).filter(([g, i]) => /^\d{1,3}$/.test(g) && Number.isInteger(i) && i >= 0 && i < 500).slice(0, 20)) }) });
const seat = (p) => (p && Number.isInteger(p.i) && Number.isInteger(p.n) && p.i >= 0 && p.i < p.n && p.n < 500 ? { g: String(p.g ?? ''), i: p.i, n: p.n } : undefined);
const imgRef = (v) => (v?.img ? 'images/studio/' + v.img : srcKey(typeof v === 'string' ? v : v?.src ?? ''));
const sorted = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sorted(v[k])])) : v);
/** نفس القيمة؟ الكلام بلا فرق مسافات وكشيدة، والصورة باسمها */
const same = (t, a, b) => (t === 'image' ? imgRef(a) === imgRef(b) : t === 'size' ? (a ?? 1) === (b ?? 1) : typeof a === 'string' && typeof b === 'string' ? norm(a) === norm(b) : S(sorted(a)) === S(sorted(b)));
/** ما تغيّر ولا حرف؟ same للتعارض بس: «1448ه» و«1448هـ» عنده واحد */
const exact = (t, a, b) => (typeof a === 'string' && typeof b === 'string' && t !== 'image' ? letters(a) === letters(b) : same(t, a, b));

const SCHEMA = `
CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS members (id TEXT PRIMARY KEY, at TEXT NOT NULL, by TEXT NOT NULL, name TEXT NOT NULL, dept TEXT NOT NULL, role TEXT NOT NULL, key TEXT UNIQUE, seen TEXT NOT NULL DEFAULT '', since TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS edits (id TEXT PRIMARY KEY, at TEXT NOT NULL, by TEXT NOT NULL, dept TEXT NOT NULL, page TEXT NOT NULL, block TEXT NOT NULL, t TEXT NOT NULL, aid TEXT NOT NULL, slot TEXT NOT NULL, loc TEXT NOT NULL,
  was TEXT NOT NULL, now TEXT NOT NULL, en TEXT, state TEXT NOT NULL, batch TEXT, job TEXT, pub INTEGER NOT NULL DEFAULT 0, pubAt TEXT NOT NULL DEFAULT '', back TEXT, why TEXT);
CREATE INDEX IF NOT EXISTS edits_slot ON edits (slot);
CREATE INDEX IF NOT EXISTS edits_state ON edits (state);
CREATE INDEX IF NOT EXISTS edits_batch ON edits (batch);
CREATE TABLE IF NOT EXISTS batches (id TEXT PRIMARY KEY, at TEXT NOT NULL, by TEXT NOT NULL, dept TEXT NOT NULL, page TEXT NOT NULL, n INTEGER NOT NULL, state TEXT NOT NULL, why TEXT NOT NULL DEFAULT '', ok TEXT);
CREATE TABLE IF NOT EXISTS jobs (id TEXT PRIMARY KEY, at TEXT NOT NULL, dept TEXT NOT NULL, seq INTEGER NOT NULL, path TEXT NOT NULL DEFAULT '', state TEXT NOT NULL, sent INTEGER NOT NULL DEFAULT 0, tries INTEGER NOT NULL DEFAULT 0, why TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS images (id TEXT PRIMARY KEY, at TEXT NOT NULL, by TEXT NOT NULL, dept TEXT NOT NULL, type TEXT NOT NULL, used INTEGER NOT NULL DEFAULT 0, sha TEXT, data BLOB NOT NULL);
CREATE TABLE IF NOT EXISTS notes (id TEXT PRIMARY KEY, at TEXT NOT NULL, by TEXT NOT NULL, page TEXT NOT NULL, aid TEXT NOT NULL, text TEXT NOT NULL, whom TEXT, kind TEXT NOT NULL DEFAULT '', re TEXT, done INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS locks (aid TEXT PRIMARY KEY, at TEXT NOT NULL, by TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS pages (page TEXT PRIMARY KEY, at TEXT NOT NULL, q TEXT NOT NULL DEFAULT '', doneBy TEXT, doneAt TEXT, makers TEXT NOT NULL DEFAULT '[]');
CREATE TABLE IF NOT EXISTS questions (id TEXT PRIMARY KEY, at TEXT NOT NULL, page TEXT NOT NULL, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS needs (page TEXT NOT NULL, i INTEGER NOT NULL, at TEXT NOT NULL, t TEXT NOT NULL, by TEXT, doneAt TEXT, PRIMARY KEY (page, i));
CREATE TABLE IF NOT EXISTS asks (id TEXT PRIMARY KEY, at TEXT NOT NULL, by TEXT NOT NULL, page TEXT NOT NULL, v TEXT NOT NULL, h TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS withs (member TEXT NOT NULL, page TEXT NOT NULL, at TEXT NOT NULL, PRIMARY KEY (member, page));
CREATE TABLE IF NOT EXISTS friends (f TEXT PRIMARY KEY, at TEXT NOT NULL, by TEXT NOT NULL, page TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS answers (id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT NOT NULL, f TEXT NOT NULL, who TEXT NOT NULL, answer TEXT NOT NULL, marks TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS spend (day TEXT NOT NULL, who TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, units REAL NOT NULL DEFAULT 0, PRIMARY KEY (day, who));`;
const GETS = ['open', 'history', 'handover'];
const POSTS = ['draft', 'undraft', 'with', 'publish', 'approve', 'reject', 'revert', 'lock', 'askopen', 'note', 'notedone', 'ask', 'asks', 'need', 'question', 'done', 'member', 'member-off', 'member-link', 'rule', 'maker', 'freeze', 'friend', 'ai'];
const FROZEN = ['draft', 'publish', 'approve', 'revert', 'maker']; // يوقفها قفل الإطلاق. الملاحظات والأسئلة تكمّل
const LEFT = { changed: 'المكان تغيّر في الموقع قبل ما يوصل تعديلك. شوف الجديد وعدّل عليه.', image: 'الصورة ما انفتحت. ارفعها مرة ثانية.', link: 'الرابط ما انقبل. تأكد منه وانشره مرة ثانية.' }; // ليش انترك التعديل وقت التطبيق
class KeyBad extends Error {} class Later extends Error { constructor(ms) { super('later'); this.ms = ms; } }

export class Studio extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql; this.hits = new Map(); this.busy = new Set(); this.sql.exec(SCHEMA);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); // نبض الاتصال بلا ما يصحى التخزين
    // عنوان GitHub البديل والمهل القصيرة للاختبار المحلي بس
    const test = env.STUDIO_DEMO === '1'; this.cfg = { api: (test && env.STUDIO_GH_API) || 'https://api.github.com', tick: (test && +env.STUDIO_TICK) || 20000, wait: (test && +env.STUDIO_WAIT) || 15 * 60000 };
  }

  // ——— أدوات ———
  all(q, ...a) { return this.sql.exec(q, ...a).toArray(); }
  one(q, ...a) { return this.all(q, ...a)[0] ?? null; }
  meta(k, v) { if (v === undefined) return this.one('SELECT v FROM meta WHERE k=?', k)?.v ?? ''; if (v === null) this.sql.exec('DELETE FROM meta WHERE k=?', k); else this.sql.exec('INSERT OR REPLACE INTO meta VALUES (?,?)', k, String(v)); }
  // الحد في الذاكرة بس، وعنوان الشبكة ما ينحفظ
  allow(key, max, win = 60000) {
    const now = Date.now(); if (this.hits.size > 5000) this.hits.clear();
    const h = (this.hits.get(key) ?? []).filter((t) => now - t < win); if (h.length >= max) return false;
    h.push(now); this.hits.set(key, h); return true;
  }
  /** كل نسخة تعرف نوعها من أول طلب، فرمز تجربة ما يفتح نسخة الفريق حتى لو غلط التوجيه */
  kind(demo) {
    const k = this.meta('kind'); if (!k) this.meta('kind', demo ? 'demo' : 'live'); else if (k !== (demo ? 'demo' : 'live')) throw new Error('studio: wrong store');
    this.demo = demo;
  }
  async who(token, ip) {
    const key = await sha(token), m = this.one('SELECT * FROM members WHERE key=?', key);
    if (!m && this.allow('bad:' + ip, 30)) no(401, 'key'); // الرمز الصحيح ما يوقفه أحد يخمّن من نفس الشبكة
    if (!m || !this.allow('m:' + m.id, 120)) no(429, 'slow');
    return m;
  }
  /** خريطة الموقع (studio-map.json من البناء): الحدود، والصفحات، ووش ظهر للزوار */
  async site() {
    if (this.env.STUDIO_GH) this.keyId ??= (await sha(this.env.STUDIO_GH)).slice(0, 16);
    if (this.siteAt && Date.now() - this.siteAt < Math.min(30000, this.cfg.tick)) return;
    this.siteAt = Date.now();
    const r = await this.env.ASSETS.fetch('https://site/studio-map.json', { headers: this.etag ? { 'if-none-match': this.etag } : {} }).catch(() => null);
    if (!r || r.status === 304) return;
    if (r.ok && /json/.test(r.headers.get('content-type') ?? '')) { this.map = await r.json().catch(() => null); this.etag = r.headers.get('etag'); } else { this.map = null; this.etag = null; await r.body?.cancel(); }
  }
  page(me, p) { return p === '*' ? me.dept === 'all' : canPage(me.dept, p) && (!this.map?.pages || Object.hasOwn(this.map.pages, p)); }
  need(me, p) { if (typeof p !== 'string' || !this.page(me, p)) no(403, 'perm'); return p; }
  sees(dept, p) { return p === '*' ? dept === 'all' : canPage(dept, p); }
  /** يحق لقسمه هذا المكان؟ */
  reach(dept, aid) { const a = where(aid); return !!a && (a.k === 'yaml' ? canFile(dept, a.file, a.path) : this.sees(dept, a.page)); }
  boss(me) { if (me.role === 'member') no(403, 'perm'); }
  owner(me) { if (me.role !== 'owner') no(403, 'perm'); }
  get canPublish() { return this.demo || (!!this.env.STUDIO_GH && this.meta('badKey') !== this.keyId); }

  // ——— بوابة الطلبات ———
  async api(demo, method, op, token, ip, body) {
    try {
      this.kind(demo); await this.site(); // بعد who ما فيه انتظار، فكل نقطة تنفذ دفعة وحدة
      const me = await this.who(token, ip);
      if (op === 'image' && method === 'POST') return { s: 200, j: this.picture(me, body) };
      if (!(method === 'GET' ? GETS : POSTS).includes(op)) no(404, 'none');
      if (FROZEN.includes(op) && this.meta('frozen')) no(423, 'frozen');
      return { s: 200, j: await this['$' + op](me, body ?? {}) };
    } catch (e) { if (e instanceof No) return { s: e.s, j: e.j }; throw e; }
  }

  // ——— تنظيف التعديل: كل شي يجي من المتصفح يمر من هنا ———
  clean(me, x) {
    if (!x || typeof x !== 'object') bad('edit'); const a = where(x.aid), t = x.t;
    if (!EID.test(x.id)) bad('id'); if (!Object.hasOwn(TYPES, t)) bad('t'); this.need(me, x.page);
    if (!a || !TYPES[t].includes(a.k) || (a.k === 'yaml' && !toPath(a.path)) || (a.k === 'image' && (srcKey(a.src) !== a.src || /[\s<>"'\\]/.test(a.src)))) bad('aid');
    if (a.k === 'yaml' && (FIXED(a.file, a.path) || (t !== 'style' && PHOTO.test(a.path) !== (t === 'image' || t === 'pos')))) bad('aid', 'closed');
    if (a.k === 'yaml' ? !canFile(me.dept, a.file, a.path) : a.page !== x.page) no(403, 'perm');
    // كلمة ولي العهد تنتقل وما يتغير منها حرف، والرقم اللي يكتبه الموقع لحاله ما ينكتب فوقه
    const home = this.map?.pages?.[x.page], auto = home?.anchors?.find((r) => r[2] === x.aid)?.[4]; if ((a.block === 'leader' && t !== 'move' && t !== 'add') || auto === 'fixed' || (auto === 'calc' && t !== 'style') || (t === 'style' && (!a.kind || home?.images?.some((r) => r[2] === x.aid && r[1] === 'leader')))) bad('aid', 'closed'); // رقم يكتبه الموقع ينفع لونه يتغيّر
    const at = x.at && typeof x.at === 'object' ? x.at : {}, block = a.block ?? (BLOCK.test(x.block ?? '') ? x.block : ''), key = CARD.test(at.key ?? '') ? at.key : '';
    // مكانه من aid نفسه قدر الإمكان، فما يقول المتصفح شي ويقصد غيره
    let loc = a.k === 'yaml' ? { file: a.file, path: a.path, ...(a.line !== undefined && { line: a.line }) } : {}, was = x.was ?? null, now = x.now;
    if ((t === 'text' || t === 'style') && a.k === 'text') loc = { text: words(at.text, 5000, 'at', true), n: a.n };
    if (t === 'link' && a.k !== 'yaml') loc = { href: words(at.href, 1500, 'at'), text: words(at.text, 600, 'at') };
    if ((t === 'image' || t === 'pos' || t === 'style') && a.k === 'image') loc = { src: srcKey(a.src) };
    if (t === 'pos' && a.k === 'yaml') loc.src = srcKey(words(at.src, 300, 'at')) || bad('at', 'empty');
    if (t === 'style' && a.k === 'card') loc = { key: a.key };
    if (t === 'style' && a.k === 'card' && home && !home.blocks?.some((b) => b.cards?.includes(a.key))) bad('aid', 'closed'); // قسم وبطاقة سوا (مثل «ركن النادي»): شكله من القسم نفسه، فقفله يمسكه
    if (t === 'style' && a.k === 'yaml') { this.limit(a); if (a.kind === 'image') loc.src = srcKey(words(at.src, 300, 'at')) || bad('at', 'empty'); }
    if (t === 'move') loc = a.k === 'page' || at.blocks ? { blocks: true } : { cards: a.block };
    if (t === 'size') loc = key ? { cards: a.block, key } : bad('at', 'empty'); // المقاس للبطاقة بس
    const first = EID.test(at.id ?? '') && at.id !== x.id ? at.id : x.id; // تعديل على شي انضاف قبل: رقمه الأول يبقى، فينحط مكانه
    if (t === 'add') { loc = { after: a.block ?? (BLOCK.test(at.after ?? '') ? at.after : 'head'), id: first }; was = null; }
    if (t === 'item') {
      const k = ['off', 'on'].find((v) => CARD.test(now?.[v] ?? '')); if (at.blocks && (!k || now[k] !== a.block || ['head', 'jump', 'people', 'nav', 'dock', 'foot'].includes(a.block) || a.block.startsWith('add-'))) bad('now', 'item'); // at.blocks: القسم كامل ينخفي أو يرجع
      if (k) { now = { [k]: now[k] }; was = { [k === 'off' ? 'on' : 'off']: now[k] }; }
      loc = at.blocks ? { blocks: true, key: a.block } : { cards: a.block, ...(k ? { key: now[k] } : { id: first }) }; if (!k) was = null;
    }
    if (S(was).length > 15000) bad('was', 'long');
    if (t !== 'text' && t !== 'field' && typeof was === 'string') was = tidy(was);
    if (t === 'image' && a.k === 'yaml' && typeof was === 'string') { const v = this.map?.fields?.[a.file]?.find((q) => q.path === a.path)?.value; if (v && srcKey(v) === srcKey(was)) was = v; } // المسار الكامل، عشان يقدر يرجع له
    if (t === 'style') { // now كلها null = رجّعه لأصله. وwas من الخادم نفسه لو الصفحة ما قالته
      const kind = a.kind, live = this.looking(x.page, x.aid), all = Object.keys({ ...live, ...(was && typeof was === 'object' ? pick(was, STYLE[kind]) : {}) }); if (now === null) now = Object.fromEntries((all.length ? all : STYLE[kind]).map((k) => [k, null])); now = this.value(me, t, a, loc, now); if ('c' in now && !('d' in now) && live.d) now.d = null;
      if (x.page === '*' && (now.off || now.o)) bad('now', 'fixed'); // القائمة وآخر الصفحة ما ينشال منها شي ولا يتحرك
      const keys = Object.keys(now), seen = styled(kind, pick(was, keys)) ?? {}; was = Object.fromEntries(keys.map((k) => [k, (k in seen ? seen[k] : live[k]) ?? null]));
    }
    const e = { id: x.id, page: x.page, block, t, aid: x.aid, loc, was, now: t === 'style' ? now : this.value(me, t, a, loc, now, x.page), en: null };
    if (x.en !== undefined && x.en !== null && x.en !== '') e.en = t === 'seo' ? { title: words(x.en.title, 120, 'en'), desc: words(x.en.desc, 300, 'en') } : words(x.en, 6000, 'en', true);
    e.slot = (a.k === 'yaml' && t !== 'pos' && t !== 'style' ? 'v' : t) + '|' + (t === 'move' && loc.blocks ? 'p:' + x.page : t === 'style' ? x.page + '|' + x.aid : x.aid) + '|' + (t === 'style' ? '' : loc.key ?? (MANY.includes(t) ? first : ''));
    return e;
  }
  /** شكل المكان الحين: المبني في الموقع، وفوقه كل اللي انتشر بعده */
  looking(page, aid) { return this.all(`SELECT now FROM edits WHERE slot=? AND state IN ${PUT} ORDER BY pub`, `style|${page}|${aid}|`).reduce((o, r) => over(o, J(r.now)), { ...this.map?.pages?.[page]?.styles?.[aid] }); }
  /** القيمة الجديدة نظيفة، أو رفض. null = رجّعها لأصلها (للي محفوظ في pages.json بس) */
  value(me, t, a, loc, v, page) {
    if (v === null && ['pos', 'size', 'move', 'seo', 'add', 'item'].includes(t)) return null;
    if (t === 'text' || t === 'field') {
      const [min, max, type, must, list] = a.k === 'yaml' ? this.limit(a) : [1, 2000, 'text', 1];
      if (t === 'field' && v === '' && !min && !must) return '';
      // سطر من قيمة طويلة: الحد على القيمة كلها
      const whole = a.line === undefined ? '' : this.string(a) ?? '', rest = whole ? Math.max(0, whole.length - (whole.split(/\n+/)[a.line] ?? '').length) : 0;
      return this.typed(v, a.k === 'yaml' && LINK.test(a.path) ? 'url' : type, { min, max, list, rest, lines: a.k === 'yaml' && a.line === undefined });
    }
    if (t === 'link') return this.link(v);
    if (t === 'image') return typeof v === 'string' ? this.file(v) : this.photo(me, v);
    if (t === 'style') return styled(a.kind, v) ?? bad('now', 'style', { key: wrong(a.kind, v) || 'now' });
    if (t === 'size') { if (v !== 1 && v !== 2) bad('now', 'size'); return v; }
    if (t === 'pos') return Object.fromEntries(['x', 'y', 'mx', 'my'].map((k) => { const n = v?.[k] ?? v?.[k.at(-1)]; if (typeof n !== 'number' || !(n >= 0 && n <= 100)) bad('now', 'pos'); return [k, Math.round(n * 10) / 10]; }));
    if (t === 'move') {
      const re = loc.blocks ? BLOCK : CARD; if (!Array.isArray(v) || !v.length || v.length > 200 || v.some((k) => typeof k !== 'string' || !re.test(k)) || new Set(v).size !== v.length) bad('now', 'move');
      if (loc.blocks && v.indexOf('head') > 0) bad('now', 'head'); return v; // رأس الصفحة ما يتحرك
    }
    if (t === 'seo') { const l = page ? { title: [0, 70], desc: [0, 200], ...this.map?.limits?.seo } : { title: [0, 90], desc: [0, 300] }, /* الرجوع لكلام قديم ما يوقفه الحد الجديد */ o = Object.fromEntries(['title', 'desc'].map((k) => [k, tidy(v?.[k]) && this.typed(v[k], 'text', { min: l[k][0], max: l[k][1] }, k)])); if (!o.title && !o.desc) bad('now', 'empty'); return o; }
    if (t === 'item') {
      if (v?.off || v?.on) return v; let add = v?.add; if (!add || typeof add !== 'object' || Array.isArray(add)) bad('now', 'item');
      // خانات البند الجديد من الخريطة (blocks[].add)، واسم الخانة فاضي لو البند كلام بس
      const spec = this.map?.pages?.[page]?.blocks?.find((b) => b.k === loc.cards)?.add, out = {}; if (spec?.length === 1 && spec[0].k === '' && add.body) add = { '': add.body };
      for (const q of spec ?? []) if (q.req && (add[q.k] ?? '') === '') bad(q.k || 'now', 'empty');
      for (const [k, x] of Object.entries(add).slice(0, 20)) {
        const q = spec?.find((y) => y.k === k), type = q?.type ?? (x && typeof x === 'object' ? 'image' : typeof x === 'boolean' ? 'bool' : LINK.test(k) ? 'url' : 'text'); if (spec ? !q : k !== '' && (!toPath(k) || FIXED('', k) || PHOTO.test(k) !== (type === 'image'))) bad('now', 'item');
        if (x === '' || x === null) continue; out[k] = type === 'image' ? this.photo(me, x) : this.typed(x, type, { max: q?.max ?? 2000, list: q?.options?.map((o) => o[0]), lines: type !== 'url' }, k || 'now');
      }
      if (!Object.keys(out).length) bad('now', 'empty'); return { add: out };
    }
    return this.section(me, v); // add
  }
  /** قيمة خانة حسب نوعها. الفاضي ينرفض */
  typed(v, type, { min = 0, max = 6000, list, rest = 0, lines } = {}, f = 'now') {
    if (type === 'bool' || typeof v === 'boolean') { if (type !== 'bool' || typeof v !== 'boolean') bad(f, 'bool'); return v; }
    const s = tidy(v, lines); if (!s) bad(f, 'empty'); if (type === 'url') return this.link(s, f); if (type === 'select') return list?.includes(s) ? s : bad(f, 'select', { list });
    if (type === 'number') { const n = Number(digits(s)); if (!Number.isFinite(n) || n < min || n > max) bad(f, 'number', { min, max }); return n; }
    if (type === 'date') { const d = digits(s); if (!/^20\d\d-\d\d-\d\d(T\d\d:\d\d(:\d\d)?(\.\d+)?Z?)?$/.test(d) || isNaN(new Date(d)) || new Date(d.slice(0, 10) + 'T00:00:00Z').toISOString().slice(0, 10) !== d.slice(0, 10)) bad(f, 'date'); return d; }
    const n = s.length + rest; if (n < min || n > max) bad(f, n < min ? 'short' : 'long', { min, max, n }); return s;
  }
  section(me, v) {
    const title = words(v?.title, ADD.title, 'title'), list = (n, f) => { const l = (Array.isArray(v.items) ? v.items : []).map(f); if (!l.length || l.length > n) bad('items', l.length ? 'many' : 'empty', { max: n }); return l; }, must = (s, f) => s || bad(f, 'empty');
    if (v?.kind === 'hold') return { kind: 'hold', title, body: words(v.body, NOTE, 'body', true) };
    // العنوان اختياري: اللي يكتب سطر واحد أو يحط صور بس ما نخترع له عنوان
    if (v.kind === 'text') return { kind: 'text', title, body: must(words(v.body, ADD.body, 'body', true), 'body') };
    if (v.kind === 'faq') return { kind: 'faq', title, items: list(ADD.faq, (i) => ({ q: must(words(i?.q, ADD.q, 'q'), 'q'), a: must(words(i?.a, ADD.a, 'a', true), 'a') })) };
    if (v.kind === 'stats') return { kind: 'stats', title, items: list(ADD.stats, (i) => ({ value: must(words(i?.value, ADD.value, 'value'), 'value'), label: must(words(i?.label, ADD.label, 'label'), 'label') })) };
    if (v.kind === 'photos') return { kind: 'photos', title, items: list(ADD.photos, (i) => this.photo(me, i)) };
    return bad('kind');
  }
  /** رابط مسموح: https أو بريد أو صفحة من الموقع أو مكان في الصفحة. غيره (javascript: و// وhttp:) ينرفض */
  link(v, f = 'now') {
    const s = tidy(v).replace(/^(?:\.{1,2}\/)+/, ''), deny = () => bad(f, 'link'); if (!s || s.length > 1500 || /[\s\\<>"'`{}|^]/.test(s)) deny();
    if (/^https:\/\//i.test(s)) { let u; try { u = new URL(s); } catch { deny(); } if (u.protocol !== 'https:' || u.username || u.password || !/^[^.].*\.[^.]{2,}$/.test(u.hostname)) deny(); return s; }
    if (/^mailto:/i.test(s)) { if (!/^mailto:[^@,;?&%]+@[\w-]+(\.[\w-]+)*\.[a-z]{2,}(\?(subject|body)=[^&]*(&(subject|body)=[^&]*)?)?$/i.test(s)) deny(); return s; }
    if (/^#[\w-]{1,80}$/.test(s)) return s;
    if (/^\/?files\/[\w./-]+\.pdf$/.test(s) && !/\/\/|\.\./.test(s)) return s.replace(/^\//, '');
    const m = s.match(/^\/?([a-z0-9][a-z0-9/-]{0,80}?)?(?:\.html)?(#[\w-]{1,80})?$/); if (!m || (!m[1] && s !== '/') || s.includes('//')) deny();
    const p = m[1] ?? 'index'; if (!(this.map?.pages ? Object.hasOwn(this.map.pages, p) : deptOfPage(p))) bad(f, 'page'); return p + (m[2] ?? '');
  }
  file(v) { const s = tidy(v).replace(/^(?:\.{0,2}\/)+/, ''); if (!/^(images\/[\w./-]{1,200}|files\/[\w./-]{1,200}\.(webp|jpe?g|png))$/.test(s) || /\/\/|\.\./.test(s)) bad('now', 'image'); return s; }
  photo(me, v) {
    if (!IMG.test(v?.img ?? '')) bad('now', 'image'); const p = this.one('SELECT dept FROM images WHERE id=?', v.img);
    if (!p || (me.dept !== 'all' && p.dept !== me.dept)) bad('now', 'image'); return { img: v.img, alt: words(v.alt, 250, 'alt'), ...(v.clip === true && { clip: true }) }; // clip: المقطع القديم يبقى فوق الصورة الجديدة
  }
  /** [أقل، أكثر، النوع، مطلوبة، الخيارات] من studio-map.json، وإلا حد عام آمن */
  limit(a) {
    const l = this.map?.limits?.[a.file.split('/')[0]], m = l?.[a.path] ?? l?.[a.path.replace(/\[\d+\]/g, '[]')];
    if (l && !m && !PHOTO.test(a.path)) bad('aid', 'closed'); // خانة ما هي في شروط الملف
    return m ? [m[0] ?? 0, m[1] ?? (m[2] === 'number' ? 1e9 : 6000), m[2] ?? 'text', m[3], m[4]] : [0, 6000, 'text'];
  }
  string(a) { return this.map?.strings?.find((s) => s[0] === a.file && s[1] === a.path)?.[2]; }

  // ——— القفل والتعارض ———
  /** القفل على العضو بس: المكان نفسه، أو قسمه، أو صفحته. والقسم الحقيقي من الخريطة، مو من كلام المتصفح */
  locked(me, e) {
    if (me.role !== 'member') return null; const locks = this.all('SELECT * FROM locks'); if (!locks.length) return null;
    const base = e.aid.replace(/~\d+$/, ''), on = new Set(['p:' + e.page]); if (e.t !== 'add') { on.add(e.aid).add(base); if (e.block) on.add(`b:${e.page}:${e.block}`); }
    if (e.aid.startsWith('c:')) { const k = e.aid.split(':').slice(2).join(':'); for (const b of this.map?.pages?.[e.page]?.blocks ?? []) if (b.cards?.includes(k)) on.add(`b:${e.page}:${b.k}`); }
    for (const { p, block, ids } of this.spots(e.aid, base)) { if (e.t === 'style' && p !== e.page) continue; // شكله هنا ما يلمس صفحة ثانية
      on.add('p:' + p).add(`b:${p}:${block}`); ids.forEach((i) => on.add(i)); }
    // شيل بطاقة فيها كلام معتمد = تعديل عليه. المفتاح: news/x أو team/hr#members[0] أو goals[2]
    const key = e.loc.key ?? '', [f, path = ''] = key.includes('/') ? key.split('#') : ['', key];
    const card = (id) => { const a = where(id); return a?.k === 'yaml' && (!f || a.file === f + '.yaml') && (!path || a.path === path || (a.path.startsWith(path) && /^[.[]/.test(a.path.slice(path.length)))); };
    return locks.find((l) => on.has(l.aid) || l.aid.startsWith(base + '~') || (key && card(l.aid))) ?? null;
  }
  /** كل مكان في الموقع يعرض نفس القيمة: من سطور anchors وlinks وimages في الخريطة، ومعها المسارات اللي تتعدل سوا */
  spots(aid, base = aid) {
    const out = []; if (aid.startsWith('y:')) for (const [p, d] of Object.entries(this.map?.pages ?? {})) for (const [rows, b, i] of [[d.anchors, 1, 2], [d.links, 2, 3], [d.images, 1, 2]]) for (const r of rows ?? []) { const ids = [r[i], ...(r.slice(i + 1).find(Array.isArray) ?? []).map((x) => 'y:' + x)]; if (ids.includes(aid) || ids.includes(base)) out.push({ p, block: r[b], ids }); }
    return out;
  }
  check(me, e) { const l = this.locked(me, e); if (l) no(423, 'locked', { aid: e.aid, lock: l.aid, by: l.by, at: l.at }); }
  /** أحد غيره (by) نشر في نفس المكان بعد ما فتحه؟ يرجّع القيمة الجديدة وصاحبها. ولو آخر منشور منه هو، كلامه الأحدث يكمل فوقه بلا تعارض */
  clash(e, by) {
    if (MANY.includes(e.t)) return null; if (e.t === 'style') return this.clashStyle(e, by); const l = this.one(`SELECT * FROM edits WHERE slot=? AND state IN ${PUT} ORDER BY pub DESC LIMIT 1`, e.slot); if (!l) return null;
    const was = J(l.was), now = J(l.now), stale = l.state === 'on' ? same(e.t, e.was, was) && !same(e.t, e.was, now) : !same(e.t, e.was, now);
    if (stale && l.by === by) { e.was = now; if (e.state) this.sql.exec('UPDATE edits SET was=? WHERE id=?', S(now), e.id); return null; }
    return stale ? { id: e.id, aid: e.aid, now, by: l.by, at: l.pubAt } : null;
  }

  /** نفسه للشكل، مفتاح مفتاح: واحد غيّر اللون وواحد كبّر الخط ما يتعارضون */
  clashStyle(e, by) {
    const rows = this.all(`SELECT * FROM edits WHERE slot=? AND state IN ${PUT} ORDER BY pub DESC`, e.slot), now = {}; let hit = null, mine = false;
    for (const k of Object.keys(e.now)) { if (k === 'd') continue; // لونه في الداكن يتبع c
      const l = rows.find((r) => Object.hasOwn(J(r.now), k)), v = l ? J(l.now)[k] : e.was[k], old = l && (J(l.was)?.[k] ?? null); now[k] = v; if (!l || v === e.was[k] || (l.state === 'on' && e.was[k] !== old)) continue;
      if (l.by === by) { e.was = { ...e.was, [k]: v }; mine = true; } else hit ??= l;
    }
    if (hit) return { id: e.id, aid: e.aid, now, by: hit.by, at: hit.pubAt }; if (mine && e.state) this.sql.exec('UPDATE edits SET was=? WHERE id=?', S(e.was), e.id); return null;
  }

  // ——— المسودات ———
  /** POST draft {edit} → {ok, edit} أو {ok, gone} لو رجع لأصله. 409 لو أحد نشر في نفس المكان */
  $draft(me, { edit }) {
    const e = this.clean(me, edit), hold = e.now?.kind === 'hold'; this.check(me, e); const c = this.clash(e, me.id); if (c) no(409, 'conflict', c);
    const old = this.one('SELECT by, state FROM edits WHERE id=?', e.id); if (old && !((old.by === me.id || hold) && ['draft', 'hold'].includes(old.state))) bad('id', 'used');
    this.sql.exec("DELETE FROM edits WHERE slot=? AND by=? AND state='draft'", e.slot, me.id);
    if (MANY.includes(e.t) && e.loc.id && e.loc.id !== e.id) { // بند أو قسم انضاف قبل: القديم لازم يكون نزل، أو ينتظر القائد من نفس العضو
      const l = this.one(`SELECT now FROM edits WHERE slot=? AND page=? AND state IN ${PUT} ORDER BY pub DESC LIMIT 1`, e.slot, e.page), w = this.one("SELECT id, batch FROM edits WHERE slot=? AND by=? AND state='wait'", e.slot, me.id);
      if (!l && !w) bad('at', 'none'); if (l) e.was = J(l.now); else if (e.now === null) { this.drop(w); this.tell('publish', e.page, me); return { ok: true, gone: true }; }
    }
    if (!MANY.includes(e.t) && !e.en && exact(e.t, e.was, e.now)) { // رجّعه مثل ما كان، وله نسخة تنتظر القائد: تنسحب معه
      const w = this.one("SELECT * FROM edits WHERE slot=? AND by=? AND state='wait'", e.slot, me.id), rest = w && e.t === 'style' && Object.keys(J(w.now)).filter((k) => !(k in e.now)); if (rest?.length) this.sql.exec('UPDATE edits SET was=?, now=? WHERE id=?', S(pick(J(w.was), rest)), S(pick(J(w.now), rest)), w.id); else if (w) this.drop(w); if (w) this.tell('publish', e.page, me); this.shared(me, e.page); return { ok: true, gone: true, ...(w && { pulled: true }) };
    }
    if (!old && this.one("SELECT COUNT(*) n FROM edits WHERE by=? AND state='draft'", me.id).n >= 400) no(413, 'full');
    this.save(me, e, hold ? 'hold' : 'draft'); if (hold) this.tell('hold', e.page, me); else this.shared(me, e.page);
    return { ok: true, edit: this.out(this.one('SELECT * FROM edits WHERE id=?', e.id)) };
  }
  save(me, e, state) {
    this.sql.exec('INSERT OR REPLACE INTO edits (id,at,by,dept,page,block,t,aid,slot,loc,was,now,en,state) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)', e.id, iso(), me.id, me.dept, e.page, e.block, e.t, e.aid, e.slot, S(e.loc), S(e.was), S(e.now), e.en === null ? null : S(e.en), state);
  }
  /** شكل التعديل في كل الردود: at مكانه، وwhen وقته */
  out(r) { return { id: r.id, page: r.page, block: r.block, t: r.t, aid: r.aid, at: J(r.loc), was: J(r.was), now: J(r.now), ...(r.en && { en: J(r.en) }), by: r.by, when: r.pubAt || r.at, ...(r.why && { why: r.why }) }; }
  sharing(id, page) { return !!this.one('SELECT 1 x FROM withs WHERE member=? AND page=?', id, page); }
  shared(me, page) { if (this.sharing(me.id, page)) this.tell('draft', page, me); }
  /** POST undraft {id} → {ok}. المسودة لصاحبها بس، والمكان المحجوز يشيله أي واحد من القسم */
  $undraft(me, { id }) {
    const e = this.one("SELECT * FROM edits WHERE id=? AND state IN ('draft','hold')", String(id)); if (!e || (e.by !== me.id && !(e.state === 'hold' && this.sees(me.dept, e.page)))) no(404, 'none');
    this.sql.exec('DELETE FROM edits WHERE id=?', e.id); if (e.state === 'hold') this.tell('hold', e.page, me); else this.shared(me, e.page); return { ok: true };
  }
  /** POST with {page,on} → {ok}. «سوا»: قسمه يشوف مسوداته في هالصفحة وهو يكتب */
  $with(me, { page, on }) { this.need(me, page); if (on) this.sql.exec('INSERT OR REPLACE INTO withs VALUES (?,?,?)', me.id, page, iso()); else this.sql.exec('DELETE FROM withs WHERE member=? AND page=?', me.id, page); this.tell('draft', page, me); return { ok: true }; }

  // ——— النشر ———
  rule(dept) { return this.meta('rule:' + dept) === 'lead' ? 'lead' : 'direct'; }
  /** POST publish {page?|ids?, consent?} → {ok, batches:[{id,page,n,state}]}. بلا الاثنين ينشر كل مسوداته. consent لازم لو فيها صور */
  $publish(me, { page, ids, consent, gaps: known }) {
    const list = this.all("SELECT * FROM edits WHERE by=? AND state='draft' ORDER BY at, rowid", me.id).filter((r) => (Array.isArray(ids) ? ids.includes(r.id) : !page || r.page === page)).map((r) => ({ ...r, loc: J(r.loc), was: J(r.was), now: J(r.now) }));
    for (const e of list) if (!this.reach(me.dept, e.aid) || !this.sees(me.dept, e.page)) no(403, 'perm', { id: e.id });
    const shut = list.map((e) => { const l = this.locked(me, e); return l && { id: e.id, aid: e.aid, lock: l.aid, by: l.by, at: l.at }; }).filter(Boolean); if (shut.length) no(423, 'locked', { ...shut[0], items: shut });
    const items = list.map((e) => this.clash(e, me.id)).filter(Boolean); if (items.length) no(409, 'conflict', { ...items[0], items });
    if (consent !== true && list.some((e) => pics(S(e.now)).length)) bad('consent');
    // [عدد] وأخواتها ما تنزل بالغلط: لازم يقول إنه شافها (gaps:true)
    const holes = known === true ? [] : list.map((e) => ({ id: e.id, aid: e.aid, gaps: gapsIn([e.now, J(e.en)], e.was) })).filter((x) => x.gaps.length); if (holes.length) bad('gaps', 'gaps', { items: holes });
    return { ok: true, batches: this.ctx.storage.transactionSync(() => [...new Set(list.map((e) => e.page))].map((p) => this.push(me, p, list.filter((e) => e.page === p)))) };
  }
  /** دفعة جديدة من تعديلات محفوظة: تنتظر القائد، أو تدخل الدور على طول */
  push(me, page, list, direct) {
    const id = 'b' + hex(8), wait = !direct && me.role === 'member' && this.rule(me.dept) === 'lead';
    for (const e of list) { // نسخته الأقدم اللي تنتظر القائد ما عاد لها داعي
      for (const o of this.all("SELECT * FROM edits WHERE slot=? AND by=? AND state='wait'", e.slot, me.id)) { if (e.t === 'style') { e.now = over(J(o.now), e.now); e.was = { ...e.was, ...J(o.was) }; this.sql.exec('UPDATE edits SET was=?, now=? WHERE id=?', S(e.was), S(e.now), e.id); } this.drop(o); } // الشكل يندمج: لونه اللي ينتظر ما يضيع لأنه كبّر الخط
      this.sql.exec("UPDATE edits SET state='wait', batch=?, job=NULL, back=NULL, why=NULL WHERE id=?", id, e.id);
    }
    this.sql.exec('INSERT INTO batches (id,at,by,dept,page,n,state) VALUES (?,?,?,?,?,?,?)', id, iso(), me.id, me.dept, page, list.length, 'wait');
    if (!wait) this.release(id); this.tell('publish', page, me); return { id, page, n: list.length, state: wait ? 'wait' : this.demo ? 'out' : 'queue' };
  }
  release(batch) { // تجربة: تنحسب وصلت على طول وما تطلع برّا
    const state = this.demo ? 'out' : 'queue', at = iso(); let pub = this.one('SELECT COALESCE(MAX(pub),0) n FROM edits').n;
    for (const e of this.all("SELECT id, now FROM edits WHERE batch=? AND state='wait' ORDER BY at, rowid", batch)) { this.sql.exec('UPDATE edits SET state=?, pub=?, pubAt=? WHERE id=?', state, ++pub, at, e.id); for (const i of pics(e.now)) this.sql.exec('UPDATE images SET used=1 WHERE id=?', i); }
    this.sql.exec('UPDATE batches SET state=? WHERE id=?', state, batch); this.wake(this.demo ? DAY : Math.min(1000, this.cfg.tick));
  }
  drop({ id, batch }) { // ينشال من دفعته قبل ما ينرسل
    this.sql.exec("UPDATE edits SET state='undone' WHERE id=?", id); const n = this.one("SELECT COUNT(*) n FROM edits WHERE batch=? AND state!='undone'", batch).n;
    if (n) { this.sql.exec('UPDATE batches SET n=? WHERE id=?', n, batch); this.settle([batch]); } else this.sql.exec('DELETE FROM batches WHERE id=?', batch);
  }
  /** ترجع مسودات لصاحبها ومعها السبب. لو كتب أجدد منها في نفس المكان، الأجدد يبقى */
  giveBack(list, why) {
    for (const e of list) { const newer = this.one("SELECT * FROM edits WHERE slot=? AND by=? AND state='draft'", e.slot, e.by); if (newer && e.t === 'style') this.sql.exec('UPDATE edits SET was=?, now=? WHERE id=?', S({ ...J(newer.was), ...J(e.was) }), S(over(J(e.now), J(newer.now))), newer.id); this.sql.exec("UPDATE edits SET state=?, back=batch, batch=NULL, job=NULL, pub=0, pubAt='', why=? WHERE id=?", newer || e.t === 'makers' ? 'undone' : 'draft', why, e.id); }
  }
  batch(me, id, state) { const b = this.one('SELECT * FROM batches WHERE id=?', String(id)); if (!b) no(404, 'none'); if (!this.sees(me.dept, b.page)) no(403, 'perm'); if (state && b.state !== state) no(409, 'state', { state: b.state }); return b; }
  /** المختار من دفعة (edits أرقام تعديلات)، أو كلها بلا edits. والمرتبط بقسم جديد في نفس الدفعة يمشي معه: ترتيب فيه القسم ما ينزل قبله، ورد القسم يرد اللي داخله */
  picked(b, edits, back) {
    const all = this.all("SELECT * FROM edits WHERE batch=? AND state!='undone' ORDER BY at, rowid", b.id); if (edits === undefined || edits === null) return all;
    if (!Array.isArray(edits) || !edits.length || edits.some((x) => typeof x !== 'string')) bad('edits', 'empty'); const ids = new Set(edits), gone = edits.filter((id) => !all.some((e) => e.id === id)); if (gone.length) no(409, 'state', { state: b.state, gone }); // صاحبها سحبها أو بدّلها بعد ما فتحها القائد
    const adds = all.filter((e) => e.t === 'add').map((e) => [e.id, `add-${J(e.loc).id}`]); for (let n = -1; n !== ids.size;) { n = ids.size; for (const [id, key] of adds) for (const e of all) if (e.id !== id && [e.aid, e.loc, e.now].some((s) => s.split(/[^\w-]+/).includes(key)) && ids.has(back ? id : e.id)) ids.add(back ? e.id : id); }
    return all.filter((e) => ids.has(e.id));
  }
  /** المختار يطلع في دفعة لحاله بنفس صاحبها ووقتها، والباقي يبقى ينتظر في دفعته. يرجّع { id, left } */
  part(b, list) {
    const left = this.one("SELECT COUNT(*) n FROM edits WHERE batch=? AND state!='undone'", b.id).n - list.length; if (!left) return { id: b.id, left }; const id = 'b' + hex(8);
    for (const e of list) this.sql.exec('UPDATE edits SET batch=? WHERE id=?', id, e.id); this.sql.exec('UPDATE batches SET n=? WHERE id=?', left, b.id); this.sql.exec('INSERT INTO batches (id,at,by,dept,page,n,state) VALUES (?,?,?,?,?,?,?)', id, b.at, b.by, b.dept, b.page, list.length, b.state); return { id, left };
  }
  /** POST approve {batch, edits?, lock} → {ok, state, batch, edits, left}. القائد ينشر دفعة تنتظره، أو يعتمد دفعة نزلت. lock يقفل أماكنها. edits: المختار بس، والباقي (left) يبقى ينتظر في نفس الدفعة */
  $approve(me, { batch, edits, lock }) {
    this.boss(me); const b = this.batch(me, batch); if (['fail', 'back'].includes(b.state)) no(409, 'state', { state: b.state }); const list = this.picked(b, edits); let id = b.id, left = 0;
    if (b.state === 'wait') { const items = list.map((r) => this.clash({ ...r, was: J(r.was) }, r.by)).filter(Boolean); if (items.length) no(409, 'conflict', { ...items[0], items }); ({ id, left } = this.part(b, list)); this.release(id); } else left = this.one("SELECT COUNT(*) n FROM edits WHERE batch=? AND state!='undone'", b.id).n - list.length;
    if (b.state === 'wait' || !left) this.sql.exec('UPDATE batches SET ok=? WHERE id=?', me.id, id); if (lock) for (const e of list) this.sql.exec('INSERT OR IGNORE INTO locks VALUES (?,?,?)', e.aid, iso(), me.id);
    this.tell('approve', b.page, me); return { ok: true, state: this.one('SELECT state FROM batches WHERE id=?', id).state, batch: id, edits: list.map((e) => e.id), left };
  }
  /** POST reject {batch, edits?, note} → {ok, batch, edits, left}. ترجع مسودات لصاحبها، والملاحظة توصله على المكان. edits مثل approve */
  $reject(me, { batch, edits, note }) {
    this.boss(me); const b = this.batch(me, batch, 'wait'), text = words(note, NOTE, 'note', true), list = this.picked(b, edits, true), { id, left } = this.part(b, list);
    this.giveBack(list, text); this.sql.exec("UPDATE batches SET state='back', why=?, ok=? WHERE id=?", text, me.id, id);
    if (text) this.sql.exec('INSERT INTO notes (id,at,by,page,aid,text,whom) VALUES (?,?,?,?,?,?,?)', 'n' + hex(6), iso(), me.id, b.page, list[0].aid, text, b.by);
    this.tell('reject', b.page, me); return { ok: true, batch: id, edits: list.map((e) => e.id), left };
  }
  /** POST revert {batch | aid | aid, t:'style', page? | page+upto, dry?} → {ok, batches, undone, skipped}. upto رقم دفعة أو وقت: الصفحة ترجع مثل ما كانت بعدها. dry يرجّع {edits} بلا ما يغيّر شي */
  $revert(me, { batch, aid, t, page, upto, dry }) {
    const last = (slot) => this.one(`SELECT * FROM edits WHERE slot=? AND state IN ('wait','queue','going','out','on') ORDER BY state='wait' DESC, pub DESC LIMIT 1`, slot), plan = [], skipped = [], fresh = (e) => Object.keys(J(e.now)).filter((k) => e.state === 'wait' || !this.all(`SELECT now FROM edits WHERE slot=? AND state IN ${PUT} AND pub>?`, e.slot, e.pub).some((r) => k in J(r.now))); // مفاتيح الشكل اللي ما تغيّرت بعده
    if (batch) { const b = this.batch(me, batch); for (const e of this.all("SELECT * FROM edits WHERE batch=? AND state!='undone'", b.id)) { if (e.t === 'style') { const keys = fresh(e); if (keys.length) plan.push({ top: { ...e, now: S(pick(J(e.now), keys)) }, to: S(pick(J(e.was), keys)), rows: [e] }); else skipped.push(e.aid); continue; } const l = last(e.slot); if (l?.id === e.id) plan.push({ top: l, to: e.was, rows: [e] }); else skipped.push(e.aid); } }
    else if (aid) { if (!this.reach(me.dept, aid)) no(403, 'perm'); for (const { slot } of this.all(`SELECT DISTINCT slot FROM edits WHERE aid=? AND t${t === 'style' ? '=' : '!='}'style' AND (?='' OR page=?) AND state IN ('wait','queue','going','out','on')`, aid, t === 'style' ? page ?? '' : '', page ?? '')) { // الكلام وشكله كل واحد يرجع لحاله
        const l = last(slot); plan.push({ top: l, to: l.was, rows: [l] }); } }
    else {
      this.need(me, page); const from = /^b[0-9a-f]{16}$/.test(upto) ? this.one(`SELECT MAX(pub) n FROM edits WHERE batch=? AND state IN ${PUT}`, upto).n : upto === '' ? 0 : isNaN(new Date(upto ?? NaN)) ? null : this.one(`SELECT COALESCE(MAX(pub),0) n FROM edits WHERE pubAt<=? AND state IN ${PUT}`, iso(new Date(upto))).n;
      if (from === null) bad('upto'); const by = new Map(); for (const e of this.all(`SELECT * FROM edits WHERE page=? AND t!='makers' AND pub>? AND state IN ${PUT} ORDER BY pub`, page, from)) by.set(e.slot, [...(by.get(e.slot) ?? []), e]);
      for (const rows of by.values()) if (rows[0].t === 'style') { const now = {}, to = {}; for (const r of rows) { for (const [k, v] of Object.entries(J(r.was))) if (!(k in to)) to[k] = v; Object.assign(now, over(now, J(r.now))); } if (!same('style', to, now)) plan.push({ top: { ...rows.at(-1), now: S(now) }, to: S(to), rows }); } else if (!exact(rows[0].t, J(rows[0].was), J(rows.at(-1).now))) plan.push({ top: rows.at(-1), to: rows[0].was, rows });
    }
    if (!plan.length && !skipped.length) no(404, 'none');
    const out = [], cancel = [];
    for (const { top, to, rows } of plan) {
      if (!this.sees(me.dept, top.page) || !this.reach(me.dept, top.aid)) no(403, 'perm'); this.check(me, { ...top, loc: J(top.loc) });
      if (top.state === 'wait' && top.by !== me.id && me.role === 'member') { skipped.push(top.aid); continue; }
      if (rows.every((r) => r.state === 'wait' || (r.state === 'queue' && !r.job))) { cancel.push(...rows); continue; } // ما انرسل: ينشال وبس
      try { out.push({ ...top, id: 'e' + hex(8), loc: J(top.loc), was: J(top.now), now: this.value({ dept: 'all' }, top.t, where(top.aid), J(top.loc), J(to)), en: null }); } catch (e) { if (!(e instanceof No)) throw e; skipped.push(top.aid); }
    }
    if (dry) return { ok: true, edits: [...out, ...cancel.map((r) => ({ ...r, loc: J(r.loc), was: J(r.now), now: J(r.was) }))].map((e) => ({ id: e.id, page: e.page, block: e.block, t: e.t, aid: e.aid, at: e.loc, was: e.was, now: e.now })), skipped };
    return this.ctx.storage.transactionSync(() => {
      cancel.forEach((r) => this.drop(r)); out.forEach((e) => this.save(me, e, 'draft')); if (cancel.length) this.tell('publish', cancel[0].page, me);
      return { ok: true, batches: [...new Set(out.map((e) => e.page))].map((p) => this.push(me, p, out.filter((e) => e.page === p))), undone: cancel.length, skipped };
    });
  }
  /** GET history?page= → [{batch,by,at,n,state,edits}] الأحدث أول، وedits وش تغيّر في كل دفعة */
  $history(me, { page }) {
    this.need(me, page); return this.all(`SELECT e.batch, e.by, MAX(e.pubAt) at, COUNT(*) n, b.state FROM edits e JOIN batches b ON b.id=e.batch WHERE e.page=? AND e.t!='makers' AND e.state IN ${PUT} GROUP BY e.batch ORDER BY MAX(e.pub) DESC LIMIT 100`, page)
      .map((r) => ({ ...r, edits: this.all(`SELECT * FROM edits WHERE batch=? AND page=? AND t!='makers' AND state IN ${PUT} ORDER BY pub`, r.batch, page).map((e) => this.out(e)) }));
  }

  // ——— أول ما يفتح ———
  /** GET open → كل اللي تحتاجه الصفحة */
  $open(me) {
    this.shown(); const all = me.dept === 'all', sees = (p) => this.sees(me.dept, p), now = iso();
    if (!me.seen || Date.now() - Date.parse(me.seen) > 30 * 60000) { me.since = me.seen || now; this.sql.exec('UPDATE members SET since=?, seen=? WHERE id=?', me.since, now, me.id); } else if (Date.now() - Date.parse(me.seen) > 60000) this.sql.exec('UPDATE members SET seen=? WHERE id=?', now, me.id);
    // المالك يمكن حط المفتاح أو جدّده وفيه شي ينتظر
    if (!this.demo && this.env.STUDIO_GH && (this.canPublish || me.role === 'owner') && this.one("SELECT 1 x FROM edits WHERE state='queue'") && this.allow('probe', 1, this.cfg.tick * 15)) this.wake(1000);
    const info = new Map(this.all('SELECT * FROM pages').map((p) => [p.page, p])), busy = new Set(this.all("SELECT DISTINCT page FROM edits WHERE state!='undone'").map((r) => r.page));
    const names = this.map?.pages ? Object.keys(this.map.pages) : Object.values(DEPTS).flatMap((d) => d.pages), nameOf = new Map(this.all('SELECT id, name FROM members').map((m) => [m.id, m.name]));
    const notes = this.all('SELECT * FROM notes WHERE re IS NULL AND (done=0 OR at>?) ORDER BY at', iso(Date.now() - 30 * DAY)).filter((n) => sees(n.page)), replies = this.all('SELECT * FROM notes WHERE re IS NOT NULL ORDER BY at');
    const answers = this.all('SELECT * FROM answers ORDER BY at');
    return {
      me: { id: me.id, name: me.name, role: me.role, dept: me.dept }, dept: me.dept, demo: !!this.demo, canPublish: this.canPublish, ai: !!this.brain, ...(me.role === 'owner' && { unsent: this.all("SELECT page, by, COUNT(*) n FROM edits WHERE state='draft' GROUP BY page, by ORDER BY page") }), ...(all && { key: this.demo || this.canPublish ? 'ok' : this.env.STUDIO_GH ? 'old' : 'none' }),
      members: this.all('SELECT id, name, role, dept, key IS NOT NULL live FROM members ORDER BY at').filter((m) => all || m.dept === me.dept || m.dept === 'all').map(({ live, ...m }) => ({ ...m, on: !!live })),
      rule: this.rule(me.dept), ...(all && { rules: Object.fromEntries(Object.keys(DEPTS).filter((d) => d !== 'all').map((d) => [d, this.rule(d)])) }), frozen: J(this.meta('frozen')) ?? false,
      pages: Object.fromEntries(names.filter((p) => sees(p)).map((p) => { const i = info.get(p); return [p, { state: i?.doneAt ? 'done' : busy.has(p) ? 'work' : 'new', q: i?.q ?? '', doneBy: i?.doneBy ?? null, doneAt: i?.doneAt ?? null, makers: J(i?.makers)?.map((m) => ({ id: m, name: nameOf.get(m) })) ?? [] }]; })),
      with: this.all('SELECT page FROM withs WHERE member=?', me.id).map((w) => w.page),
      drafts: this.all("SELECT e.*, w.page w FROM edits e LEFT JOIN withs w ON w.member=e.by AND w.page=e.page WHERE e.state='draft' AND (e.by=? OR w.page IS NOT NULL) ORDER BY e.at", me.id).filter((r) => r.by === me.id || sees(r.page)).map((r) => ({ ...this.out(r), with: !!r.w, ...(r.back && { back: r.back }) })),
      holds: this.all("SELECT * FROM edits WHERE state='hold' ORDER BY at").filter((r) => sees(r.page)).map((r) => this.out(r)),
      live: this.pending().filter((r) => sees(r.page)).map((r) => ({ ...this.out(r), batch: r.batch, job: r.job, state: r.state })),
      locks: this.all('SELECT aid, by, at FROM locks').filter((l) => this.reach(me.dept, l.aid)),
      notes: notes.map((n) => ({ id: n.id, page: n.page, aid: n.aid, text: n.text, by: n.by, to: n.whom, at: n.at, done: !!n.done, ...(n.kind && { kind: n.kind }), replies: replies.filter((r) => r.re === n.id).map((r) => ({ by: r.by, text: r.text, at: r.at })) })),
      ask: this.all('SELECT * FROM questions ORDER BY rowid').filter((q) => sees(q.page)).map((q) => ({ id: q.id, page: q.page, ...J(q.data) })),
      needs: this.all('SELECT * FROM needs ORDER BY page, i').filter((n) => sees(n.page)).reduce((o, n) => { (o[n.page] ??= []).push({ t: n.t, v: !!n.doneAt, by: n.by, at: n.doneAt }); return o; }, {}),
      asks: Object.fromEntries(this.all('SELECT * FROM asks').filter((a) => sees(a.page)).map((a) => [a.id, { v: a.v, by: a.by, at: a.at, h: a.h }])),
      batches: this.all("SELECT b.*, (SELECT COUNT(*) FROM edits e WHERE e.back=b.id AND e.state='draft') rest FROM batches b WHERE (state IN ('wait','queue','going','out') OR at>?) AND id NOT IN (SELECT batch FROM edits WHERE t='makers' AND batch IS NOT NULL) ORDER BY at DESC LIMIT 150", iso(Date.now() - 14 * DAY)).filter((b) => sees(b.page))
        .map((b) => ({ id: b.id, by: b.by, at: b.at, page: b.page, n: b.n, state: b.state, why: b.why, left: b.rest, ok: b.ok, ...(b.state === 'wait' && { edits: this.all("SELECT * FROM edits WHERE batch=? AND state='wait'", b.id).map((r) => this.out(r)) }) })),
      since: { at: me.since || now, items: this.all(`SELECT by, page, aid, MAX(pubAt) at FROM edits WHERE pubAt>? AND by!=? AND state IN ${PUT} GROUP BY slot ORDER BY at DESC LIMIT 200`, me.since || now, me.id).filter((r) => sees(r.page)).slice(0, 40) },
      friends: this.all('SELECT * FROM friends ORDER BY at DESC').filter((f) => sees(f.page)).map((f) => ({ f: f.f, page: f.page, by: f.by, at: f.at, answers: answers.filter((a) => a.f === f.f).map((a) => ({ who: a.who, answer: a.answer, marks: J(a.marks), at: a.at })) })),
    };
  }
  /** المنشور اللي ما ظهر للزوار بعد: آخر قيمة لكل مكان، وwas قيمته في الموقع الحين */
  pending() {
    const m = new Map(); for (const r of this.all("SELECT * FROM edits WHERE state IN ('queue','going','out') AND t!='makers' ORDER BY pub")) { const k = r.slot, p = m.get(k); m.delete(k); m.set(k, !p ? r : r.t === 'style' ? { ...r, was: S({ ...J(r.was), ...J(p.was) }), now: S(over(J(p.now), J(r.now))) } : { ...r, was: p.was }); }
    return [...m.values()];
  }
  /** done في الخريطة = أرقام الإرسالات اللي داخل النسخة المنشورة. اللي قبلها في الدور داخل معها */
  shown() {
    const done = this.map?.done; if (!Array.isArray(done) || this.demo) return; const jobs = this.all("SELECT id FROM jobs WHERE state='out' ORDER BY sent"), i = jobs.findLastIndex((j) => done.includes(j.id)); if (i < 0) return;
    const ids = new Set(); for (const { id } of jobs.slice(0, i + 1)) { this.sql.exec("UPDATE jobs SET state='on' WHERE id=?", id); this.all("UPDATE edits SET state='on' WHERE job=? AND state='out' RETURNING batch", id).forEach((r) => ids.add(r.batch)); }
    this.settle(ids); this.tell('on');
  }
  settle(ids) { // حالة الدفعة من أبطأ تعديل فيها. fail وback ما يتغيرون
    for (const id of ids) { const has = new Set(this.all("SELECT DISTINCT state FROM edits WHERE batch=? AND state!='undone'", id).map((r) => r.state)), s = ['going', 'queue', 'out', 'on'].find((x) => has.has(x)); if (s) this.sql.exec("UPDATE batches SET state=? WHERE id=? AND state NOT IN ('wait','fail','back')", s, id); }
  }

  // ——— القفل والملاحظات والأسئلة ———
  /** POST lock {aid,on} → {ok} */
  $lock(me, { aid, on }) { this.boss(me); if (!where(aid)) bad('aid'); if (!this.reach(me.dept, aid)) no(403, 'perm'); if (on) this.sql.exec('INSERT OR IGNORE INTO locks VALUES (?,?,?)', aid, iso(), me.id); else this.sql.exec('DELETE FROM locks WHERE aid=?', aid); this.tell('lock', where(aid).page, me); return { ok: true }; }
  /** POST askopen {aid,why,page?} → {id}. توصل القائد كملاحظة kind:'open' */
  $askopen(me, { page, aid, why }) { return this.addNote(me, where(aid)?.page ?? page ?? this.spots(String(aid)).find((s) => this.sees(me.dept, s.p))?.p ?? DEPTS[me.dept].pages[0], aid, words(why, 500, 'why', true) || bad('why', 'empty'), null, 'open'); }
  /** POST note {page,aid,text,to?} → {id}، أو {reply:'<id>',text} */
  $note(me, { page, aid, text, to, reply }) {
    const s = words(text, NOTE, 'text', true); if (!s) bad('text', 'empty');
    if (reply) { const n = this.one('SELECT * FROM notes WHERE id=? AND re IS NULL', String(reply)); if (!n) no(404, 'none'); if (!this.sees(me.dept, n.page)) no(403, 'perm'); this.sql.exec('INSERT INTO notes (id,at,by,page,aid,text,re) VALUES (?,?,?,?,?,?,?)', 'n' + hex(6), iso(), me.id, n.page, n.aid, s, n.id); this.tell('note', n.page, me, { to: n.by === me.id ? n.whom : n.by }); return { ok: true, id: n.id }; }
    if (to) { const m = this.one('SELECT dept FROM members WHERE id=? AND key IS NOT NULL', String(to)); if (!m || !this.sees(m.dept, page)) bad('to'); }
    return this.addNote(me, page, aid, s, to || null, '');
  }
  addNote(me, page, aid, text, to, kind) {
    this.need(me, page); const a = where(aid); if (!a || (a.page && a.page !== page)) bad('aid'); if (!this.reach(me.dept, aid)) no(403, 'perm');
    if (this.one('SELECT COUNT(*) n FROM notes WHERE done=0 AND page=?', page).n >= 300) no(413, 'full');
    const id = 'n' + hex(6); this.sql.exec('INSERT INTO notes (id,at,by,page,aid,text,whom,kind) VALUES (?,?,?,?,?,?,?,?)', id, iso(), me.id, page, aid, text, to, kind); this.tell('note', page, me, { to }); return { ok: true, id };
  }
  /** POST notedone {id, on?} → {ok} */
  $notedone(me, { id, on = true }) { const n = this.one('SELECT page FROM notes WHERE id=? AND re IS NULL', String(id)); if (!n) no(404, 'none'); if (!this.sees(me.dept, n.page)) no(403, 'perm'); this.sql.exec('UPDATE notes SET done=? WHERE id=?', on ? 1 : 0, String(id)); this.tell('note', n.page, me); return { ok: true }; }
  /** POST ask {id,page,v:'yes'|'no'|'',h} → {ok}. فاضي يرجّع السؤال. id سؤال جاهز أو auto:<فحص>:<aid> */
  $ask(me, { id, page, v, h }) {
    if (typeof id !== 'string' || id.length > 450 || !['yes', 'no', ''].includes(v)) bad('ask'); const q = this.one('SELECT page FROM questions WHERE id=?', id), a = id.match(/^auto:[\w-]{1,30}:(.+)$/)?.[1];
    if (!q && !where(a)) no(404, 'none'); this.need(me, q?.page ?? page); if (a && !this.reach(me.dept, a)) no(403, 'perm');
    if (v) this.sql.exec('INSERT OR REPLACE INTO asks VALUES (?,?,?,?,?,?)', id, iso(), me.id, q?.page ?? page, v, words(h, 80, 'h')); else this.sql.exec('DELETE FROM asks WHERE id=?', id); this.tell('ask', q?.page ?? page, me); return { ok: true };
  }
  /** POST asks {items:[{id,page,find|aid,q,why,src?}], needs?:{<page>:[نص]}} → {n, needs}. للمالك: القائمتين كاملة بدل القديمة، وبلا needs يبقى المطلوب مثل ما هو. تنحفظ هنا بس، لأن المستودع عام */
  $asks(me, { items, needs }) {
    this.owner(me); if (!Array.isArray(items) || items.length > 300) bad('items'); const todo = needs === undefined ? null : this.cleanNeeds(me, needs);
    const rows = items.map((x, i) => { const aid = x?.aid ? (where(x.aid) ? x.aid : bad('aid', '', { i })) : ''; if (!/^[\w-]{1,60}$/.test(x?.id ?? '')) bad('id', '', { i }); if (!this.page(me, x.page)) bad('page', '', { i }); const o = { find: words(x.find, 300, 'find'), ...(aid && { aid }), q: words(x.q, 400, 'q') || bad('q', 'empty', { i }), why: words(x.why, 600, 'why'), ...(x.src && { src: words(x.src, 400, 'src') }) }; if (!o.find && !aid) bad('find', 'empty', { i }); return [x.id, x.page, o]; });
    if (new Set(rows.map((r) => r[0])).size !== rows.length) bad('id', 'used');
    this.ctx.storage.transactionSync(() => { this.sql.exec('DELETE FROM questions'); rows.forEach(([id, page, o]) => this.sql.exec('INSERT INTO questions VALUES (?,?,?,?)', id, iso(), page, S(o)));
      if (!todo) return; const old = new Map(this.all('SELECT * FROM needs WHERE doneAt IS NOT NULL').map((n) => [n.page + '|' + norm(n.t), n])); this.sql.exec('DELETE FROM needs'); // الصح يبقى على السطر اللي ما تغيّر نصه
      todo.forEach(([page, i, t]) => { const o = old.get(page + '|' + norm(t)); this.sql.exec('INSERT INTO needs VALUES (?,?,?,?,?,?)', page, i, iso(), t, o?.by ?? null, o?.doneAt ?? null); });
    }); this.tell('ask', null, me); if (todo) this.tell('need', null, me); return { ok: true, n: rows.length, needs: todo?.length ?? 0 };
  }
  /** المطلوب من كل صفحة: 40 سطر. السطر عنوانه نصه، فما يتكرر في نفس الصفحة */
  cleanNeeds(me, needs) {
    if (!needs || typeof needs !== 'object' || Array.isArray(needs)) bad('needs'); const all = Object.entries(needs); if (all.length > 200) bad('needs', 'many', { max: 200 });
    return all.flatMap(([page, l]) => {
      if (!this.page(me, page)) bad('needs', 'page', { page }); if (!Array.isArray(l) || l.length > 40) bad('needs', 'many', { page, max: 40 }); const seen = new Set();
      return l.map((x, i) => { const t = tidy(x), k = norm(t); if (!k) bad('needs', 'empty', { page, i }); if (t.length > NEED) bad('needs', 'long', { page, i, max: NEED, n: t.length }); if (seen.has(k)) bad('needs', 'used', { page, i }); seen.add(k); return [page, i, t]; });
    });
  }
  /** POST need {page,t,v} → {ok}. يعلّم سطر من المطلوب أو يشيل علامته، وتبان لكل القسم ومعها مين حطها. اللي علّمه واحد قبل يبقى باسمه */
  $need(me, { page, t, v }) {
    this.need(me, page); if (typeof v !== 'boolean') bad('v'); const n = this.all('SELECT * FROM needs WHERE page=?', page).find((x) => norm(x.t) === norm(t)); if (!n) no(404, 'none');
    if (!!n.doneAt !== v) { this.sql.exec('UPDATE needs SET by=?, doneAt=? WHERE page=? AND i=?', v ? me.id : null, v ? iso() : null, page, n.i); this.tell('need', page, me); } return { ok: true };
  }
  setPage(page, sets, ...v) { this.sql.exec('INSERT OR IGNORE INTO pages (page,at) VALUES (?,?)', page, iso()); this.sql.exec(`UPDATE pages SET at=?, ${sets} WHERE page=?`, iso(), ...v, page); }
  /** POST question {page,q} → {ok}. السؤال اللي تجاوبه الصفحة */
  $question(me, { page, q }) { this.need(me, page); this.setPage(page, 'q=?', words(q, 200, 'q')); this.tell('page', page, me); return { ok: true }; }
  /** POST done {page,on} → {ok}. «خلصت صفحتي» */
  $done(me, { page, on }) { this.need(me, page); this.setPage(page, 'doneBy=?, doneAt=?', on ? me.id : null, on ? iso() : null); this.tell('done', page, me, { on: !!on }); return { ok: true }; }
  /** POST maker {page,on} → {ok, makers:[أسماء]}. كل واحد يوافق على اسمه بنفسه، وينزل مع أول إرسال */
  $maker(me, { page, on }) {
    this.need(me, page); if (page === '*') bad('page'); const ids = J(this.one('SELECT makers FROM pages WHERE page=?', page)?.makers) ?? [], next = ids.filter((i) => i !== me.id); if (on) next.push(me.id);
    const names = (l) => l.map((i) => this.one('SELECT name FROM members WHERE id=?', i)?.name).filter(Boolean); if (next.length === ids.length && !!on === ids.includes(me.id)) return { ok: true, makers: names(ids) };
    const aid = 'p:' + page, slot = 'makers|' + aid, e = { id: 'e' + hex(8), page, block: '', t: 'makers', aid, slot, loc: {}, was: names(ids), now: names(next), en: null };
    this.ctx.storage.transactionSync(() => { this.setPage(page, 'makers=?', S(next)); this.all("SELECT id, batch FROM edits WHERE slot=? AND state='queue' AND job IS NULL", slot).forEach((o) => this.drop(o)); this.save(me, e, 'draft'); this.push(me, page, [e], true); }); return { ok: true, makers: e.now };
  }

  // ——— الناس والقواعد ———
  name(v) { const s = tidy(v); if (s.length < 2 || s.length > 40 || !/\p{L}{2}/u.test(s) || /\d{4}|[@<>]/.test(digits(s))) bad('name'); return s; }
  async enroll(by, name, dept, role) { const id = 'm' + hex(5), k = (this.demo ? 'x' : '') + hex(16); this.sql.exec('INSERT INTO members (id,at,by,name,dept,role,key) VALUES (?,?,?,?,?,?,?)', id, iso(), by, name, dept, role, await sha(k)); return { id, k }; }
  /** القائد على أعضاء قسمه، والمالك على الكل */
  manage(me, id) { const m = this.one('SELECT * FROM members WHERE id=?', String(id)); this.boss(me); if (!m) no(404, 'none'); if (me.role !== 'owner' && m.id !== me.id && !(m.dept === me.dept && m.role === 'member')) no(403, 'perm'); return m; }
  /** POST member {name, role:'member'|'lead', dept?} → {id, k}. k الرابط الخاص، يطلع مرة وحدة. ومع id يصحّح الاسم بس */
  async $member(me, { id, name, role = 'member', dept }) {
    this.boss(me); const n = this.name(name); if (id) { const m = this.manage(me, id); this.sql.exec('UPDATE members SET name=? WHERE id=?', n, m.id); this.tell('member'); return { ok: true, id: m.id }; }
    const d = me.role === 'owner' ? dept : me.dept; if (!Object.hasOwn(DEPTS, d ?? '')) bad('dept'); if (me.role !== 'owner' && ((dept && dept !== d) || role !== 'member')) no(403, 'perm'); if (!['member', 'lead', 'owner'].includes(role)) bad('role');
    if (this.one('SELECT COUNT(*) n FROM members WHERE dept=? AND key IS NOT NULL', d).n >= 60) no(413, 'full');
    const r = await this.enroll(me.id, n, d, d === 'all' ? 'owner' : role === 'owner' ? bad('role') : role); this.tell('member'); return { ok: true, ...r };
  }
  /** POST member-off {id} → {ok}. رابطه يوقف في لحظتها، واتصاله المباشر ينقطع */
  ['$member-off'](me, { id }) { const m = this.manage(me, id); if (m.id === me.id) bad('id', 'self'); this.sql.exec('UPDATE members SET key=NULL WHERE id=?', m.id); this.sql.exec('DELETE FROM withs WHERE member=?', m.id); this.kick(m.id); this.tell('member'); return { ok: true }; }
  /** POST member-link {id} → {id, k}. رابط جديد، والقديم يوقف */
  async ['$member-link'](me, { id }) { const m = this.manage(me, id), k = (this.demo ? 'x' : '') + hex(16), h = await sha(k); this.sql.exec('UPDATE members SET key=? WHERE id=?', h, m.id); this.kick(m.id); this.tell('member'); return { ok: true, id: m.id, k }; }
  /** POST rule {v:'direct'|'lead', dept?} → {ok}. ينشر بدون موافقة قائده، أو بعد موافقته */
  $rule(me, { v, dept }) { this.boss(me); const d = me.role === 'owner' ? dept : me.dept; if (!['direct', 'lead'].includes(v)) bad('v'); if (d === 'all' || !Object.hasOwn(DEPTS, d ?? '')) bad('dept'); if (dept && dept !== d) no(403, 'perm'); this.meta('rule:' + d, v); this.tell('rule'); return { ok: true }; }
  /** POST freeze {on} → {ok}. قفل الإطلاق: يوقف التعديل على الكل، واللي انرسل يكمّل */
  $freeze(me, { on }) { this.owner(me); this.meta('frozen', on ? S({ by: me.id, at: iso() }) : null); this.tell('freeze'); return { ok: true }; }

  // ——— رابط الصديق ———
  /** POST friend {page} → {f}. الرابط /look#f=<f>، وينتهي بعد 14 يوم */
  $friend(me, { page }) { this.need(me, page); if (page === '*') bad('page'); if (this.one('SELECT COUNT(*) n FROM friends WHERE page=? AND at>?', page, iso(Date.now() - 14 * DAY)).n >= 50) no(413, 'full'); const f = (this.demo ? 'x' : '') + hex(16); this.sql.exec('INSERT INTO friends VALUES (?,?,?,?)', f, iso(), me.id, page); return { ok: true, f }; }
  /** GET look?f= → {page, live, mine}. POST look {f,answer,who,marks:[{aid,text}]} → {ok}. بلا رمز، فما يطلع منه غير اسم الصفحة والمنشور عليها */
  async look(demo, ip, f, b) {
    try {
      this.kind(demo); const r = this.one('SELECT * FROM friends WHERE f=? AND at>?', f, iso(Date.now() - 14 * DAY)); if (!r) no(this.allow('bad:' + ip, 30) ? 404 : 429, 'none');
      if (!b) {
        if (!this.allow('see:' + ip, 120)) no(429, 'slow');
        // الصديق يشوف مثل ما يشوف صاحب الرابط الحين: المنشور، ثم اللي أرسله لقائده، ثم مسوداته. لهالصفحة بس، وبلا اسم ولا وقت. ولو رابط صاحبه توقف ما يطلع إلا المنشور
        const own = this.one('SELECT 1 x FROM members WHERE id=? AND key IS NOT NULL', r.by) ? this.all("SELECT * FROM edits WHERE by=? AND page=? AND state IN ('wait','draft') AND t!='makers' ORDER BY state='draft', at, rowid", r.by, r.page) : [], bare = (e) => { const { id, page, block, t, aid, at, was, now } = this.out(e); return { id, page, block, t, aid, at, was, now }; };
        return { s: 200, j: { page: r.page, live: this.pending().filter((e) => e.page === r.page && e.t !== 'makers').map(bare), mine: own.map(bare) } };
      }
      const answer = words(b.answer, 500, 'answer', true), who = words(b.who, 40, 'who'), marks = (Array.isArray(b.marks) ? b.marks : []).map((m) => { const a = where(m?.aid); if (!a || (a.k === 'yaml' ? !deptOfFile(a.file, a.path) : a.page !== r.page)) bad('aid'); return { aid: m.aid, text: words(m.text, 500, 'text', true) }; });
      if (marks.length > 20) bad('marks', 'many', { max: 20 }); if (!answer && !marks.length) bad('answer', 'empty');
      if (!this.allow('look:' + ip, 20, 3600000) || this.one('SELECT COUNT(*) n FROM answers WHERE f=?', f).n >= 200) no(429, 'slow');
      this.sql.exec('INSERT INTO answers (at,f,who,answer,marks) VALUES (?,?,?,?,?)', iso(), f, who, answer, S(marks)); this.tell('friend', r.page); return { s: 200, j: { ok: true } };
    } catch (e) { if (e instanceof No) return { s: e.s, j: e.j }; throw e; }
  }

  // ——— الـAI داخل الصفحة ———
  /** STUDIO_AI_API: ذكاء وهمي للاختبار المحلي بس (الحقيقي ما يشتغل بلا حساب)، وoff كأنه مو موجود */
  get brain() { const u = this.env.STUDIO_DEMO === '1' && this.env.STUDIO_AI_API; return !u ? this.env.AI ?? null : u === 'off' ? null : { run: async (model, b) => { const r = await fetch(u, { method: 'POST', body: S({ model, ...b }) }); if (!r.ok) throw new Error(await r.text()); return r.json(); } }; }
  /** خانات البطاقات اللي في الشريحة بقيمتها الحين: التاريخ والضيف يطلعون منها، مو من كلام الصفحة. now: اللي غيّره وما انتشر {aid: القيمة} */
  factsOf(me, x) {
    const files = (Array.isArray(x?.files) ? x.files.slice(0, 12) : []).filter((f) => typeof f === 'string' && Object.hasOwn(this.map?.fields ?? {}, f) && this.map.fields[f].length && this.reach(me.dept, `y:${f}#${this.map.fields[f][0].path}`)), now = x?.now && typeof x.now === 'object' ? x.now : {};
    return [...new Set(files)].map((file) => ({ file, fields: this.map.fields[file].filter((f) => f.type !== 'image').map((f) => { const aid = `y:${file}#${f.path}`, v = now[aid]; return { aid, path: f.path, label: f.label, type: f.type, v: typeof v === 'string' ? tidy(v, true).slice(0, 4000) : typeof v === 'boolean' ? v : f.value }; }) }));
  }
  /** «وش ناقصها؟» من البيانات، بلا ذكاء: المطلوب من الصفحة، وأسئلتها اللي بلا جواب، وخانات بطاقاتها، وإنجليزيها */
  lacking(me, page, parts, files, label) {
    const info = this.map?.pages?.[page], done = new Set(this.all('SELECT id FROM asks WHERE page=?', page).map((x) => x.id)), aids = new Set(files.flatMap((f) => f.fields.map((x) => x.aid))), texts = parts.map((p) => norm(p.text));
    return lacks({ parts, files, label, today: iso().slice(0, 10), noEn: new Set(info?.en === false ? [] : [...(info?.noEn ?? []), ...(info?.oldEn ?? [])].map(norm)), needs: this.all('SELECT t FROM needs WHERE page=? AND doneAt IS NULL ORDER BY i', page).map((x) => x.t),
      asks: this.all('SELECT id, data FROM questions WHERE page=?', page).filter((x) => !done.has(x.id)).map((x) => J(x.data)).filter((x) => (x.find ? texts.some((t) => t.includes(norm(x.find))) : aids.has(x.aid))) });
  }
  /**
   * POST ai {page, task:'ask'|'fix'|'short'|'en'|'check', ask?, parts:[{n,label,text,lock}], here?, sections?, spot?, facts?:{files:[], now:{aid:قيمة}}, parts[].st?, parts[].in? وy?, pics?:[{n:'i1',label,st,pos,in,y}], cards?:[{n:'k1',…}], bg?, bst?} → {edits, order, add, facts, styles, choose, go, left, ask, notes, none, today}
   * ما يحفظ شي: اللي ياخذه العضو يمر على draft مثل أي تعديل. اللي ينفهم بلا ذكاء (studio-intent.js) يرجع قبل الرصيد، وtoday فيه null.
   */
  async $ai(me, b) {
    const ai = this.brain; if (!ai) no(503, 'ai-off'); this.need(me, b.page); if (!TASKS.includes(b.task)) bad('task'); if (this.meta('frozen') && b.task !== 'check') no(423, 'frozen');
    const info = this.map?.pages?.[b.page], seen = new Set(); const pics = (Array.isArray(b.pics) ? b.pics.slice(0, 60) : []).filter((p) => /^i\d{1,2}$/.test(p?.n)).map((p) => ({ n: p.n, label: words(p.label, 200, 'pics'), st: merge(null, styled('image', p.st)) ?? {}, pos: seat(p.pos), ...lies(p), w: p.w > 0 && p.w < 1000 ? +p.w : undefined })), cards = (Array.isArray(b.cards) ? b.cards.slice(0, 99) : []).filter((c) => /^k\d{1,2}$/.test(c?.n)).map((c) => ({ n: c.n, label: words(c.label, 200, 'cards'), st: merge(null, styled('card', c.st)) ?? {}, pos: seat(c.pos), ...lies(c) })), onlyPics = b.task === 'ask' && pics.length > 0; if (!Array.isArray(b.parts) || (!b.parts.length && !onlyPics) || b.parts.length > LIMITS.parts) bad('parts', b.parts?.length ? 'many' : 'empty', { max: LIMITS.parts });
    const every = b.parts.map((p) => { const n = String(p?.n ?? ''); if (!/^\d{1,3}(\.\d{1,3})?$/.test(n) || seen.has(n)) bad('parts', 'n'); seen.add(n); return { n, label: words(p.label, 40, 'parts'), text: words(p.text, 4000, 'parts', true), lock: !!p.lock, st: merge(null, styled('text', p.st)) ?? {}, pos: seat(p.pos), ...lies(p), px: p.px > 0 && p.px < 1000 ? +p.px : undefined }; }).filter((p) => p.text), parts = every.filter((p) => !p.st.off); // المشيول من الصفحة: «رجّع الزر» بس
    const size = parts.reduce((n, p) => n + p.text.length, 0); if (size > LIMITS.chars) bad('parts', 'long', { max: LIMITS.chars, n: size }); const open = parts.some((p) => !p.lock); if (!open && !onlyPics && !(b.task === 'check' && parts.length)) bad('parts', 'empty');
    const ask = b.task === 'ask' ? words(b.ask, LIMITS.ask, 'ask', true) || bad('ask', 'empty') : '', task = (ask && button(ask)) || b.task, on = String(b.here ?? ''), here = parts.find((p) => p.n === on && !p.lock)?.n, bg = styled('block', { bg: b.bg ?? null })?.bg ?? null, bst = { ...pick(styled('block', pick(b.bst, STYLE.block)), STYLE.block), ...(b.bst?.off && { off: 1 }) }, sections = (Array.isArray(b.sections) ? b.sections.slice(0, 30) : []).map((x) => words(x, 120, 'sections')), spot = Number.isInteger(b.spot) && b.spot >= 0 && b.spot <= sections.length ? b.spot : undefined;
    const files = this.factsOf(me, b.facts), fields = files.flatMap((f) => f.fields), reply = (o) => ({ ok: true, task, edits: [], order: null, add: [], facts: [], styles: [], choose: [], left: [], ask: null, notes: [], none: false, today: null, ...o }), tell = (text, o) => reply({ notes: [{ n: null, text }], ...o });
    if (task === 'check') { const notes = this.lacking(me, b.page, parts, files, sections[spot - 1]); return reply({ notes, none: !notes.length }); }
    const plan = task === 'ask' ? intent(ask, { parts: every, facts: fields, sections, spot, here: [...pics, ...cards].find((p) => p.n === on)?.n ?? every.find((p) => p.n === on && !p.lock)?.n, pics: Array.isArray(b.pics) ? pics : undefined, cards: Array.isArray(b.cards) ? cards : undefined, bg, bst }) : null;
    if (plan?.styles) return reply({ ...plan, notes: plan.notes.map((text) => ({ n: null, text })) });
    if (plan?.say) return tell(plan.say, { go: plan.go }); if (plan?.locked) return reply({ left: plan.locked.map((n) => ({ n, why: 'lock' })) }); if (plan?.literal) return tell('اضغط على الكلام اللي تبيه يتغيّر، ثم قلها مرة ثانية.'); if (plan?.order) return reply({ order: plan.order }); if (plan?.edits) { const day = plan.facts.find((f) => f.t === 'field' && /^\d{4}-/.test(f.now)), pic = day && this.map.fields[day.aid.slice(2).split('#')[0]]?.some((f) => f.type === 'image' && f.value); return reply({ ...plan, notes: pic ? [{ n: null, text: 'لو التاريخ مكتوب داخل الصورة بعد، بدّل الصورة.' }] : [] }); }
    if (!open) return tell('هنا ما فيه كلام أقدر أغيّره. للصورة قل لي: «خفف التعتيم» أو «خل الصورة أوضح».');
    const title = b.page === '*' ? 'القائمة وآخر الصفحة' : info?.title ?? b.page, q = this.one('SELECT q FROM pages WHERE page=?', b.page)?.q ?? '', english = task === 'en' || (!!ask && wantsEnglish(ask));
    const one = ask ? target(ask, parts.filter((p) => !p.lock), here)?.n ?? null : here ?? null; // ما يغيّر جزء ما طلبه
    // طلب اختصار: له حد بالكلمات لكل جزء، وما نقبل نفس الكلام
    const kind = task === 'short' ? 'line' : task === 'ask' ? brevity(ask) : null, want = kind ? goals(kind, parts, one) : {}, goal = Object.keys(want).length ? want : null; if (task === 'short' && !goal) return reply({ none: true }); // كلها قصيرة: ما يحتاج نسأله
    const shown = fields.filter((f) => ['title', 'date', 'endDate', 'time', 'place', 'speaker'].includes(f.path) && f.v && !parts.some((p) => norm(p.text) === norm(f.v))).slice(0, 24).map((f) => `${f.label} ${f.type === 'date' ? dayOf(f.v) : f.v}`);
    const look = task === 'ask' && stylish(ask) ? { parts: [], pics, bg, here: pics.find((p) => p.n === on)?.n, block: sections[spot - 1], words: /اكتب|اختصر|قصر|صح|ترجم|صيغ|زد سطر/.test(ask), small: /صغر|كبير|ضخم|حجم|خفف/.test(ask) } : undefined, msgs = aiMessages({ task, page: title, q, parts, here, ask: task === 'ask' ? ask : '', sections, spot, facts: shown, goal, english, only: one, look }), max = room(task, parts, english), size1 = (m) => guess(m.map((x) => x.content).join('')), held = units(size1(msgs), max), cap = this.env.STUDIO_DEMO === '1' ? LIMITS.preview : LIMITS.day;
    if (this.busy.has(me.id)) no(429, 'ai-busy'); this.busy.add(me.id);
    try {
      // نحجز أعلى تكلفة ممكنة قبل الطلب، وبعده نرجّع الزايد. فلو طلبوا كلهم سوا ما يتعدون الحد
      const box = this.env.STUDIO.get(this.env.STUDIO.idFromName('ai')), got = await box.spend(me.id, held, cap), full = (why) => no(429, 'ai-full', { why, at: iso(Math.ceil((Date.now() + 1) / DAY) * DAY) }); if (got.full) full(got.full);
      let r; try { r = await run(ai, msgs, max); } catch (e) {
        if (spent(e)) { await box.refund(got.day, me.id, 0, -1); await box.drain(got.day); full('day'); }
        console.error('studio ai', String(e.message).slice(0, 200)); if (e.message !== 'wait') await box.refund(got.day, me.id, -held, -1); no(502, 'ai-down'); // المهلة ممكن انحسبت علينا، فحجزها يبقى
      }
      await box.refund(got.day, me.id, units(r.tin, r.tout) - held, 0);
      const read1 = (x) => readAi(tidy(x.text, true), parts, task, [ask, q, title, ...sections, ...shown], { english, only: one, sections: sections.length, look }); let out = read1(r), two = null;
      if (missed(out, parts, task, goal, english).length) { // مرة ثانية وحدة بكلام أقوى. وحداتها من رصيد اليوم، وما تنحسب طلب ثاني على العضو. لو ما كفى الرصيد أو تعطّل نكمّل بالأول
        const more = againMessages(msgs, r.text || '[ما لقيت]', goal), held2 = units(size1(more), max), ok = await box.spend(me.id, held2, cap, 0);
        if (!ok.full) try { const r2 = await run(ai, more, max); await box.refund(ok.day, me.id, units(r2.tin, r2.tout) - held2, 0); two = read1(r2); } catch (e) { console.error('studio ai 2', String(e.message).slice(0, 200)); if (e.message !== 'wait') await box.refund(ok.day, me.id, -held2, 0); }
      }
      if (['ask', 'short'].includes(task)) out = settle(out, two, parts, goal, english); out = gaps(out, parts);
      if (!out.edits.length && !out.add.length && !out.order && !out.ask && !out.styles.length && out.left.some((x) => x.why === 'place')) out.notes = [{ n: null, text: 'ما عرفت وين تبيها. اسحب الشريحة لمكانها من الشرائح اللي على الجنب.' }]; if (plan?.also) out.notes = [...out.notes, { n: null, text: plan.also }];
      return reply({ ...out, today: got.left });
    } finally { this.busy.delete(me.id); }
  }
  // العدّاد: نسخة وحدة (ai) للفريق والتجربة سوا، ليوم UTC الحالي بس. فيها أرقام الأعضاء بلا أسماء
  async spend(who, cost, cap, count = 1) {
    const day = iso().slice(0, 10); this.sql.exec('DELETE FROM spend WHERE day<?', day); const n = this.one('SELECT n FROM spend WHERE day=? AND who=?', day, who)?.n ?? 0;
    if (count && n >= LIMITS.perMember) return { full: 'me' }; if (this.one('SELECT COALESCE(SUM(units),0) u FROM spend WHERE day=?', day).u + cost > cap) return { full: 'day' };
    this.add(day, who, cost, count); return { day, left: LIMITS.perMember - n - count };
  }
  add(day, who, u, n) { this.sql.exec('INSERT INTO spend (day, who, n, units) VALUES (?,?,MAX(0,?),MAX(0,?)) ON CONFLICT (day, who) DO UPDATE SET n=MAX(0,n+?), units=MAX(0,units+?)', day, who, n, u, n, u); }
  async refund(day, who, u, n) { if (day === iso().slice(0, 10)) this.add(day, who, u, n); }
  async drain(day) { this.add(day, '*', LIMITS.day, 0); }

  // ——— الصور ———
  /** POST image (الملف نفسه) → {id}. النوع من أول بايتاته، مو من كلام المتصفح */
  picture(me, buf) {
    const u = new Uint8Array(buf), has = (i, ...b) => b.every((x, n) => u[i + n] === x);
    const type = has(0, 0xff, 0xd8, 0xff) ? 'image/jpeg' : has(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a) ? 'image/png' : has(0, 0x52, 0x49, 0x46, 0x46) && has(8, 0x57, 0x45, 0x42, 0x50) ? 'image/webp' : no(415, 'type');
    if (u.length > MAX_IMAGE) no(413, 'big', { max: MAX_IMAGE }); if (!this.allow('img:' + me.id, 10)) no(429, 'slow'); if (this.meta('frozen')) no(423, 'frozen');
    const max = this.demo ? 20 : 200, count = () => this.one('SELECT COUNT(*) n FROM images WHERE dept=? AND used=0', me.dept).n; if (count() >= max) { this.orphans(60000); if (count() >= max) no(413, 'full', { max }); }
    const id = (this.demo ? 'x' : '') + hex(16); this.sql.exec('INSERT INTO images (id,at,by,dept,type,data) VALUES (?,?,?,?,?,?)', id, iso(), me.id, me.dept, type, u); return { ok: true, id };
  }
  orphans(age) { // صور انرفعت وما هي في أي تعديل
    const held = new Set(this.all('SELECT now, was FROM edits WHERE now LIKE \'%"img"%\' OR was LIKE \'%"img"%\'').flatMap((e) => [...pics(e.now), ...pics(e.was)])); for (const { id } of this.all('SELECT id FROM images WHERE used=0 AND at<?', iso(Date.now() - age))) if (!held.has(id)) this.sql.exec('DELETE FROM images WHERE id=?', id);
  }
  async getImage(id) { return this.one('SELECT type, data FROM images WHERE id=?', id); }

  // ——— أول رابط والتجربة ———
  /** POST first {name} بمفتاح المالك → {id, k}. نفس الاسم مرة ثانية يبدّل رابطه بدل ما يسوي واحد ثاني */
  async first(name) { try { this.kind(false); const n = this.name(name), old = this.one("SELECT id FROM members WHERE name=? AND dept='all'", n); if (!old) return { s: 200, j: { ok: true, ...(await this.enroll('', n, 'all', 'owner')) } }; const k = hex(16), h = await sha(k); this.sql.exec('UPDATE members SET key=? WHERE id=?', h, old.id); this.kick(old.id); return { s: 200, j: { ok: true, id: old.id, k } }; } catch (e) { if (e instanceof No) return { s: e.s, j: e.j }; throw e; } }
  /** POST demo {dept, role, name?} → {id, k} في نسخة التجربة */
  async trial({ dept, role = 'member', name }, ip) {
    try { this.kind(true); if (!this.allow('demo:' + ip, 20)) no(429, 'slow'); if (!Object.hasOwn(DEPTS, dept ?? '')) bad('dept'); if (!['member', 'lead', 'owner'].includes(role)) bad('role');
      const r = await this.enroll('', name ? this.name(name) : 'تجربة', dept, dept === 'all' ? 'owner' : role === 'owner' ? 'lead' : role); this.wake(DAY); return { s: 200, j: { ok: true, ...r } }; } catch (e) { if (e instanceof No) return { s: e.s, j: e.j }; throw e; }
  }

  // ——— الاتصال المباشر ———
  // يستقبل {k:'at',page,aid,x,y} و{k:'typing',page,aid,text} و{k:'bye'}، ويرسل نفسها ومعها id وname، و{k:'hi',here:[…]} أول ما يفتح، و{k:'changed',what,page,by} بعد أي تغيير.
  async fetch(req) {
    try { this.kind(req.headers.get('x-demo') === '1'); const me = await this.who(req.headers.get('x-k') ?? '', req.headers.get('x-ip') ?? '');
      const [a, b] = Object.values(new WebSocketPair()), mine = this.ctx.getWebSockets(me.id); if (mine.length >= 6) mine[0].close(4002, 'many');
      this.ctx.acceptWebSocket(b, [me.id]); b.serializeAttachment({ id: me.id, name: me.name, dept: me.dept, page: '', aid: '' });
      b.send(S({ k: 'hi', id: me.id, here: this.peers(b, (p) => p.page && this.sees(me.dept, p.page)).map(([, p]) => ({ id: p.id, name: p.name, page: p.page, aid: p.aid })) }));
      return new Response(null, { status: 101, webSocket: a, headers: { 'Sec-WebSocket-Protocol': 'fic' } });
    } catch (e) { if (e instanceof No) return Response.json(e.j, { status: e.s }); throw e; }
  }
  peers(ws, f) { return this.ctx.getWebSockets().filter((w) => w !== ws && w.readyState === 1).map((w) => [w, w.deserializeAttachment()]).filter(([, p]) => p && f(p)); }
  send(list, msg) { const s = S(msg); for (const [w] of list) try { w.send(s); } catch { /* انقطع قبل ما يوصله */ } }
  tell(what, page, me, more) { this.send(this.peers(null, (p) => !page || this.sees(p.dept, page)), { k: 'changed', what, ...(page && { page }), ...(me && { by: me.id }), ...more }); }
  kick(id) { for (const w of this.ctx.getWebSockets(id)) { this.gone(w); w.close(4001, 'off'); } }
  gone(ws) { const p = ws.deserializeAttachment(); if (!p?.page) return; ws.serializeAttachment({ ...p, page: '' }); if (!this.ctx.getWebSockets(p.id).some((w) => w !== ws && w.readyState === 1 && w.deserializeAttachment()?.page)) this.send(this.peers(ws, (o) => this.sees(o.dept, p.page)), { k: 'bye', id: p.id }); }
  webSocketMessage(ws, raw) {
    const p = ws.deserializeAttachment(); if (typeof raw !== 'string' || raw.length > 8000) return ws.close(1009, 'big'); if (!p || !this.allow('ws:' + p.id, 400)) return ws.close(1008, 'slow');
    let m; try { m = JSON.parse(raw); } catch { return; } if (!m || typeof m !== 'object') return;
    if (m.k === 'bye') return this.gone(ws); if (m.k !== 'at' && m.k !== 'typing') return;
    const page = m.page ?? p.page, aid = where(m.aid) ? m.aid : ''; if (typeof page !== 'string' || !this.sees(p.dept, page)) return;
    const moved = page !== p.page, o = { k: m.k, id: p.id, name: p.name, page, aid }; if (moved || aid !== p.aid) ws.serializeAttachment({ ...p, page, aid });
    if (m.k === 'at') { const r = (n) => (typeof n === 'number' && n >= 0 && n <= 1 ? Math.round(n * 1000) / 1000 : 0); o.x = r(m.x); o.y = r(m.y); } else if (m.text !== undefined && this.sharing(p.id, page)) o.text = tidy(m.text, true).slice(0, 4000); // كلام المسودة ما يطلع إلا لو «سوا» شغّال
    this.send(this.peers(ws, (q) => q.id !== p.id && this.sees(q.dept, page) && (moved || q.page === page || m.k === 'typing')), o); // تغيير الصفحة يوصل القسم كله، والمؤشر لأهل الصفحة بس
  }
  webSocketClose(ws) { this.gone(ws); }
  webSocketError(ws) { this.gone(ws); }

  // ——— الإرسال لـGitHub ———
  wake(ms) { this.ctx.waitUntil((async () => { const at = Date.now() + ms, now = await this.ctx.storage.getAlarm(); if (now === null || now > at) await this.ctx.storage.setAlarm(at); })()); }
  async alarm() {
    let next = DAY; this.demo = this.meta('kind') === 'demo';
    try { await this.site(); if (!this.demo) { this.shown(); next = await this.tick(); } this.sweep(); } catch (e) { console.error('studio', e.message); next = 60000; }
    this.wake(next);
  }
  async gh(method, path, body) {
    const r = await fetch(`${this.cfg.api}/repos/${REPO}/${path}`, { method, headers: { authorization: 'Bearer ' + this.env.STUDIO_GH, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28', 'user-agent': 'fic-studio', ...(body && { 'content-type': 'application/json' }) }, ...(body && { body: S(body) }), signal: AbortSignal.timeout(25000) }).catch(() => { throw new Later(this.cfg.tick); });
    const j = await r.json().catch(() => null), wait = +(r.headers.get('retry-after') ?? 0) * 1000;
    if (r.status === 429 || (r.status === 403 && (wait || r.headers.get('x-ratelimit-remaining') === '0'))) throw new Later(Math.max(60000, Math.min(wait, 3600000)));
    if (r.status === 401 || r.status === 403 || (r.status === 404 && method === 'POST')) throw new KeyBad(String(r.status));
    if (r.status >= 500) throw new Later(this.cfg.tick * 3); return { s: r.status, j };
  }
  /** خطوة وحدة كل مرة: إرسال، أو فحص النتيجة. يرجّع متى يصحى بعدها */
  async tick() {
    if (!this.env.STUDIO_GH) return this.idle();
    try {
      const job = this.one("SELECT * FROM jobs WHERE state='going'") ?? this.claim(); if (!job) return this.idle();
      if (job.sent) await this.result(job); else await this.dispatch(job); if (this.meta('badKey')) { this.meta('badKey', null); this.tell('key'); } return this.cfg.tick;
    } catch (e) {
      if (e instanceof Later) return e.ms; if (!(e instanceof KeyBad)) throw e;
      // المفتاح انتهى أو ما يكفي: كل شي يرجع للدور وما يضيع، ونجرب كل ساعة
      this.meta('badKey', this.keyId); const ids = new Set(this.all("UPDATE edits SET state='queue' WHERE state='going' RETURNING batch").map((r) => r.batch)); this.sql.exec("UPDATE jobs SET state='queue', sent=0 WHERE state='going'"); this.settle(ids); this.tell('key'); return this.cfg.tick * 180;
    }
  }
  idle() { return this.one("SELECT 1 x FROM jobs WHERE state='out' AND at>?", iso(Date.now() - 2 * 3600000)) ? this.cfg.tick * 3 : DAY; }
  /** الدور: اللي انقسم أو رجع أول، ثم أقدم قسم ينتظر، وكل المنتظر من نفس القسم يروح سوا */
  claim() {
    let job = this.one("SELECT * FROM jobs WHERE state='queue' ORDER BY seq, path LIMIT 1");
    if (job) { const id = 'j' + hex(8); this.sql.exec('UPDATE edits SET job=? WHERE job=?', id, job.id); this.sql.exec("UPDATE jobs SET id=?, state='going', sent=0 WHERE id=?", id, job.id); job = { ...job, id, state: 'going', sent: 0 }; }
    else {
      const first = this.one("SELECT dept FROM edits WHERE state='queue' AND job IS NULL ORDER BY pub LIMIT 1"); if (!first) return null;
      const list = []; let n = 0; for (const e of this.all("SELECT id, now FROM edits WHERE state='queue' AND job IS NULL AND dept=? ORDER BY pub LIMIT 60", first.dept)) { n += pics(e.now).length; if (n > 30 && list.length) break; list.push(e.id); }
      job = { id: 'j' + hex(8), dept: first.dept, sent: 0, tries: 0 }; this.sql.exec("INSERT INTO jobs (id,at,dept,seq,state) VALUES (?,?,?,?,'going')", job.id, iso(), job.dept, this.one('SELECT COALESCE(MAX(seq),0)+1 n FROM jobs').n); list.forEach((id) => this.sql.exec('UPDATE edits SET job=? WHERE id=?', job.id, id));
    }
    const ids = new Set(this.all("UPDATE edits SET state='going' WHERE job=? AND state='queue' RETURNING batch", job.id).map((r) => r.batch)); if (!ids.size) { this.sql.exec('DELETE FROM jobs WHERE id=?', job.id); return this.claim(); }
    this.settle(ids); this.tell('going'); return job;
  }
  /** شكل التعديل في الدفعة: صورة was مسار مو رقم، وإنجليزي قوقل داخل now */
  wire(e) { const { by, when, why, ...o } = this.out(e); if (o.t === 'image' && o.was?.img) o.was = imgRef(o.was) + '.jpg'; if (o.t === 'seo' && o.now && o.en) o.now = { ...o.now, en: o.en }; return o; }
  async dispatch(job) {
    const edits = this.all("SELECT * FROM edits WHERE job=? AND state='going' ORDER BY pub", job.id), images = {};
    for (const id of new Set(edits.flatMap((e) => pics(e.now)))) {
      const p = this.one('SELECT type, sha FROM images WHERE id=?', id); if (!p) continue;
      if (!p.sha) { p.sha = (await this.gh('POST', 'git/blobs', { content: b64(new Uint8Array(this.one('SELECT data FROM images WHERE id=?', id).data)), encoding: 'base64' })).j?.sha; if (!p.sha) throw new Later(this.cfg.tick); this.sql.exec('UPDATE images SET sha=? WHERE id=?', p.sha, id); }
      images[id] = { blob: p.sha, type: p.type };
    }
    // بلا أسماء الفريق ولا أرقامهم: المستودع عام
    const body = { v: 1, batch: job.id, dept: job.dept, at: iso(), edits: edits.map((e) => this.wire(e)), images };
    const blob = (await this.gh('POST', 'git/blobs', { content: S(body), encoding: 'utf-8' })).j?.sha; if (!blob) throw new Later(this.cfg.tick);
    const r = await this.gh('POST', 'dispatches', { event_type: 'studio', client_payload: { batch: job.id, blob } }); if (r.s !== 204 && r.s !== 200) throw new Later(this.cfg.tick * 3);
    this.sql.exec('UPDATE jobs SET sent=? WHERE id=?', Date.now(), job.id);
  }
  async result(job) {
    const ok = await this.gh('GET', 'git/ref/tags/studio/' + job.id), sha1 = ok.s === 200 && ok.j?.object?.sha;
    if (sha1) {
      const text = (await this.gh('GET', 'git/commits/' + sha1)).j?.message ?? '', left = new Map([...(text.match(/^skipped:(.*)$/m)?.[1] ?? '').matchAll(/(e[0-9a-f]{16})(?:=(\w+))?/g)].map((m) => [m[1], m[2] ?? 'changed']));
      // الوسم يقدر يحطه أي أحد عنده كتابة في المستودع، فما يتقدم main إلا على محتوى وصور من صفحة الشغل. الكود يبقى لطلبات الدمج
      const diff = await this.gh('GET', `compare/main...${sha1}`);
      if (diff.s !== 200) { if (Date.now() - job.sent > this.cfg.wait) return this.failed(job, 'ما قدرنا نتأكد من الدفعة. انشرها مرة ثانية.'); throw new Later(this.cfg.tick); }
      if (((diff.j?.files ?? []).length >= 300 || (diff.j?.files ?? []).some((f) => [f.filename, f.previous_filename].some((n) => n && !/^(src\/content|public\/images\/studio)\//.test(n))))) { this.failed(job, 'الدفعة فيها شي غير محتوى الصفحات، فما نزلت.'); return void (await this.gh('DELETE', 'git/refs/tags/studio/' + job.id).catch(() => {})); }
      const none = this.all("SELECT id FROM edits WHERE job=? AND state='going'", job.id).every((e) => left.has(e.id)), up = none ? { s: 200 } : await this.gh('PATCH', 'git/refs/heads/main', { sha: sha1, force: false }); // كله متروك: ما فيه شي يتقدم له main
      if (up.s === 200) this.landed(job, left);
      else if (!/fast.?forward/i.test(up.j?.message ?? '')) { await this.gh('DELETE', 'git/refs/tags/studio/' + job.id).catch(() => {}); throw new KeyBad('main'); } // المفتاح يقرأ وما يقدّم main
      else if (job.tries >= 3) this.failed(job, 'الموقع كان يتغير كثير وقت الإرسال. انشرها مرة ثانية.');
      else { this.sql.exec("UPDATE edits SET state='queue' WHERE job=?", job.id); this.sql.exec("UPDATE jobs SET state='queue', sent=0, tries=tries+1 WHERE id=?", job.id); } // main تقدّم: نعيد على الجديد
      return void (await this.gh('DELETE', 'git/refs/tags/studio/' + job.id).catch(() => {}));
    }
    const fail = await this.gh('GET', 'git/ref/tags/studio-fail/' + job.id), sha2 = fail.s === 200 && fail.j?.object?.sha;
    if (sha2) { const why = tidy((await this.gh('GET', 'git/commits/' + sha2)).j?.message ?? '', true).slice(0, 1500); this.failed(job, why || 'الفحص ما مشّاها.', true); return void (await this.gh('DELETE', 'git/refs/tags/studio-fail/' + job.id).catch(() => {})); }
    if (Date.now() - job.sent > this.cfg.wait) this.failed(job, 'ما وصل رد من الفحص. انشرها مرة ثانية.');
  }
  /** left: اللي ما انطبق ← سببه */
  landed(job, left) {
    const list = this.all("SELECT * FROM edits WHERE job=? AND state='going'", job.id), ids = new Set(list.map((e) => e.batch));
    for (const e of list) if (left.has(e.id)) this.sendBack([e], LEFT[left.get(e.id)] ?? 'هالتعديل ما يركب على شروط الصفحة. عدّله وانشره مرة ثانية.'); this.sql.exec("UPDATE edits SET state='out' WHERE job=? AND state='going'", job.id); this.sql.exec("UPDATE jobs SET state='out', sent=? WHERE id=?", Date.now(), job.id); this.settle(ids); this.tell('out');
  }
  /** طاح البناء: نقسمها نصين ونعيد، فالتعديل الغلط ما يوقف شغل غيره. 14 محاولة بالكثير لكل دفعة */
  failed(job, why, split) {
    const list = this.all("SELECT * FROM edits WHERE job=? AND state='going' ORDER BY pub", job.id), { seq, path } = this.one('SELECT seq, path FROM jobs WHERE id=?', job.id);
    if (split && list.length > 1 && this.one('SELECT COUNT(*) n FROM jobs WHERE seq=?', seq).n < 14) {
      const mid = Math.ceil(list.length / 2); [list.slice(0, mid), list.slice(mid)].forEach((half, i) => { const id = 'j' + hex(8); this.sql.exec("INSERT INTO jobs (id,at,dept,seq,path,state) VALUES (?,?,?,?,?,'queue')", id, iso(), job.dept, seq, path + i); half.forEach((e) => this.sql.exec("UPDATE edits SET job=?, state='queue' WHERE id=?", id, e.id)); });
      this.sql.exec("UPDATE jobs SET state='split', why=? WHERE id=?", why, job.id); this.settle(new Set(list.map((e) => e.batch)));
    } else { this.sendBack(list, why); this.sql.exec("UPDATE jobs SET state='fail', why=? WHERE id=?", why, job.id); }
    this.tell('fail');
  }
  sendBack(list, why) { const ids = new Set(list.map((e) => e.batch)); this.giveBack(list, why); for (const id of ids) this.sql.exec("UPDATE batches SET state='fail', why=? WHERE id=?", why, id); }

  // ——— التنظيف اليومي ———
  sweep() {
    if (Date.now() - +(this.meta('swept') || 0) < DAY - 3600000) return; this.meta('swept', Date.now()); const old = (d) => iso(Date.now() - d * DAY);
    if (this.demo) { for (const t of ['members', 'edits', 'batches', 'images', 'notes', 'locks', 'pages', 'questions', 'needs', 'asks', 'withs', 'friends', 'answers']) this.sql.exec(`DELETE FROM ${t} WHERE at<?`, old(7)); return; }
    this.orphans(7 * DAY); this.sql.exec("DELETE FROM edits WHERE state='undone' AND at<?", old(30)); this.sql.exec("DELETE FROM jobs WHERE state IN ('on','fail','split') AND at<?", old(60));
    this.sql.exec('DELETE FROM answers WHERE at<?', old(60)); this.sql.exec('DELETE FROM friends WHERE at<? AND f NOT IN (SELECT f FROM answers)', old(14));
  }

  // ——— ملف التسليم ———
  /** GET handover → {at, text}. للمالك: مين ماسك وش، ووين وصلت كل صفحة، والقرارات، وكيف يتعدل الموقع */
  $handover(me) {
    this.owner(me); const day = (s) => (s ? iso(Date.parse(s) + 3 * 3600000).slice(0, 10) : ''), /* بتوقيت جدة */ who = new Map(this.all('SELECT * FROM members ORDER BY at').map((m) => [m.id, m])), n = (i) => who.get(i)?.name ?? '', L = ['# ملف تسليم موقع نادي التمويل والاستثمار', `كُتب لحاله من صفحة الشغل يوم ${day(iso())}.`, ''];
    const info = new Map(this.all('SELECT * FROM pages').map((p) => [p.page, p])), pub = new Map(this.all(`SELECT page, COUNT(*) n, MAX(pubAt) at FROM edits WHERE state IN ${PUT} GROUP BY page`).map((p) => [p.page, p])), names = this.map?.pages ? Object.keys(this.map.pages) : Object.values(DEPTS).flatMap((d) => d.pages);
    for (const [d, { name }] of Object.entries(DEPTS)) {
      const team = [...who.values()].filter((m) => m.dept === d); L.push(`## ${name}`, `- الفريق: ${team.map((m) => m.name + (m.role === 'lead' ? ' (القائد)' : '') + (m.key ? '' : ' (رابطه موقوف)')).join('، ') || 'ما انضاف أحد'}`); if (d !== 'all') L.push(`- النشر: ${this.rule(d) === 'lead' ? 'ما يوصل للزوار إلا بعد موافقة القائد' : 'يوصل للزوار بدون موافقة القائد'}`);
      for (const p of names.filter((x) => deptOfPage(x) === d)) { const i = info.get(p), e = pub.get(p); L.push(`- ${this.map?.pages?.[p]?.title ?? p} (/${p === 'index' ? '' : p}): ${i?.doneAt ? `خلصت، قالها ${n(i.doneBy)} يوم ${day(i.doneAt)}` : e ? 'باقي فيها شغل' : 'ما انلمست'}${e ? `، ${e.n} تعديل وآخرها ${day(e.at)}` : ''}${i?.q ? `. سؤالها: ${i.q}` : ''}`); } L.push('');
    }
    const qs = new Map(this.all('SELECT * FROM questions').map((q) => [q.id, J(q.data).q])), asks = this.all('SELECT * FROM asks ORDER BY at').filter((a) => qs.has(a.id)), open = this.all("SELECT * FROM notes WHERE re IS NULL AND done=0 ORDER BY at"), locks = this.all('SELECT * FROM locks ORDER BY at');
    L.push('## قرارات الأقسام', ...(asks.length ? asks.map((a) => `- ${qs.get(a.id)} ← ${a.v === 'no' ? 'لا، تبقى مثل ما هي' : 'إيه، تتعدل'} (${n(a.by)}، ${day(a.at)})`) : ['- ما فيه']), '', '## ملاحظات ما انقفلت', ...(open.length ? open.map((o) => `- ${o.page}: ${o.text.replace(/\n/g, ' ')} (${n(o.by)}، ${day(o.at)})`) : ['- ما فيه']), '', `## أماكن معتمدة ومقفولة: ${locks.length}`, '',
      '## كيف يتعدل الموقع', '- من صفحة الشغل: كل واحد برابطه الخاص على /studio. يضغط على المكان، يكتب، وينشر.', `- من الكود: المستودع github.com/${REPO}، والقواعد كلها في AGENTS.md. كل تعديل يمر ببناء وفحص قبل ما يوصل main.`, '- محتوى الصفحات في src/content، وتعديلات صفحة الشغل على كلام التصميم وترتيبه في src/content/studio/pages.json.', '- الاستضافة Cloudflare Workers، والمفاتيح في إعداداتها: ADMIN_KEY للطلبات، وCERTS_KEY للشهادات، وSTUDIO_KEY وSTUDIO_GH لصفحة الشغل.');
    return { at: iso(), text: L.join('\n') };
  }
}

// يقرأ الطلب لين الحد ويوقف، حتى لو ما كتب المتصفح طوله
async function read(req, max) {
  if (+(req.headers.get('content-length') ?? 0) > max) return null; const parts = []; let n = 0;
  for await (const c of req.body ?? []) { n += c.byteLength; if (n > max) return null; parts.push(c); }
  const out = new Uint8Array(n); n = 0; for (const c of parts) { out.set(c, n); n += c.byteLength; } return out;
}
/** كل /api/studio/*. التوجيه من أول حرف في الرمز: x للتجربة، وغيره للفريق */
export async function studio(req, env, url, ip, { json, foreign, gate }) {
  const op = url.pathname.slice('/api/studio/'.length), post = req.method === 'POST', from = req.headers.get('origin'), trial = env.STUDIO_DEMO === '1';
  if (foreign(req) || (from && from !== url.origin)) return json({ error: 'origin' }, 403); if (!post && req.method !== 'GET') return json({ error: 'none' }, 404);
  const store = (id) => (id[0] !== 'x' || trial ? env.STUDIO.get(env.STUDIO.idFromName(id[0] === 'x' ? 'demo' : 'live')) : null), send = (r) => json(r.j, r.s);

  const img = !post && op.match(/^image\/(x?[0-9a-f]{32})$/)?.[1];
  if (img) { // بلا رمز، لأن <img> ما يرسله. الاسم عشوائي وما ينخمن
    const p = await store(img)?.getImage(img); if (!p) return json({ error: 'none' }, 404);
    return new Response(p.data, { headers: { 'content-type': p.type, 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; sandbox", 'cross-origin-resource-policy': 'same-origin', 'cache-control': 'private, max-age=86400, immutable', 'x-robots-tag': 'noindex' } });
  }
  if (op === 'live') {
    const k = (req.headers.get('sec-websocket-protocol') ?? '').split(',').map((s) => s.trim()).find((s) => s.startsWith('k.'))?.slice(2) ?? '';
    if (req.headers.get('upgrade')?.toLowerCase() !== 'websocket' || from !== url.origin) return json({ error: 'origin' }, 403); if (!TOKEN.test(k) || !store(k)) return json({ error: 'key' }, 401);
    return store(k).fetch('https://studio/live', { headers: { upgrade: 'websocket', 'x-k': k, 'x-ip': ip, 'x-demo': k[0] === 'x' ? '1' : '' } });
  }
  let body = null;
  if (post && op === 'image') { if (!/^image\/(jpeg|png|webp)$/.test(req.headers.get('content-type') ?? '')) return json({ error: 'type' }, 415); body = await read(req, MAX_IMAGE); if (!body) return json({ error: 'big', max: MAX_IMAGE }, 413); }
  else if (post) {
    if (!/^application\/json/.test(req.headers.get('content-type') ?? '')) return json({ error: 'type' }, 415); const raw = await read(req, MAX_BODY); if (!raw) return json({ error: 'big', max: MAX_BODY }, 413);
    try { body = JSON.parse(new TextDecoder().decode(raw)); } catch { /* تحت */ } if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ error: 'json' }, 400);
  } else body = Object.fromEntries(url.searchParams);

  if (op === 'first' && post) return (await gate(env.STUDIO_KEY || env.ADMIN_KEY)) ?? send(await store('live').first(body.name));
  if (op === 'demo' && !post) return json({ demo: trial }); // الصفحة تعرف منها تعرض باب التجربة أو لا
  if (op === 'demo') return trial ? send(await store('x').trial(body, ip)) : json({ error: 'none' }, 404);
  if (op === 'look') { const f = String(body.f ?? ''); if (!TOKEN.test(f) || !store(f)) return json({ error: 'none' }, 404); return send(await store(f).look(f[0] === 'x', ip, f, post ? body : null)); }
  const k = (req.headers.get('authorization') ?? '').replace(/^Bearer /, ''); if (!TOKEN.test(k) || !store(k)) return json({ error: 'key' }, 401);
  return send(await store(k).api(k[0] === 'x', req.method, op, k, ip, body));
}
