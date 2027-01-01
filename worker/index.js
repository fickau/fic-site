// خادم صغير لنموذج التسجيل وشهادات النادي بس. باقي الموقع ملفات ثابتة يخدمها Cloudflare مباشرة (wrangler.jsonc).
//   POST /api/join      يستقبل طلب عضوية من صفحة العضويات ويحفظه.
//   GET  /api/requests  يعرض الطلبات للمسؤول (صفحة /requests)، ويحتاج الرمز السري ADMIN_KEY.
//   GET  /api/verify?c= يقول للزائر هل رمز الشهادة صحيح (صفحة /verify). رمز كامل واحد كل مرة، وما فيه طريقة تعرض القائمة.
// سجل الشهادات (صفحة /certificates)، وكلها تحتاج نفس الرمز السري ADMIN_KEY:
//   GET  /api/certs         السجل كامل.
//   POST /api/certs         إصدار دفعة: { kind, reason, day, until, hours, names }.
//   POST /api/certs/rename  تصحيح اسم: { code, name }. الرمز نفسه يبقى.
//   POST /api/certs/revoke  إلغاء شهادة: { code }. السطر يبقى في السجل، فرمزه ما ينصدر مرة ثانية.
// الرمز ينحط في لوحة Cloudflare: Workers > fic-kau > Settings > Variables and Secrets. ما ينكتب هنا أبدًا، المستودع عام.
// لو الرمز ما انحط، عرض الطلبات وإصدار الشهادات مقفلة، والتسجيل والتحقق يشتغلون عادي.
// التخزين: Durable Object بقاعدة SQLite. كل نسخة معاينة لها تخزين منفصل، فالتجارب ما تختلط بالطلبات الحقيقية.
import { DurableObject } from 'cloudflare:workers';
import { KINDS, newCode, readCode } from '../src/lib/cert.js';

export const UNITS = ['الأنشطة والفعاليات', 'الموارد البشرية', 'الإعلام', 'العلاقات العامة', 'الإدارة المالية', 'الأبحاث'];
const SOURCES = ['x', 'instagram', 'tiktok', 'linkedin', 'whatsapp', 'telegram', 'google', 'event', 'email', 'direct', 'other'];

const digits = (s) => String(s ?? '').replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, (d) => d.charCodeAt(0) - 0x6f0);
const text = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);

// يرجّع بيانات نظيفة، أو اسم أول خانة فيها خطأ. نفس الشروط مكتوبة في الصفحة، لكن الخادم هو الحكم.
export function clean(b) {
  const name = text(b.name, 80), major = text(b.major, 60), email = text(b.email, 120).toLowerCase();
  const uid = digits(b.uid).replace(/\D/g, '');
  let phone = digits(b.phone).replace(/[^\d+]/g, '').replace(/^(\+|00)?966/, '0').replace(/^5/, '05');
  if (name.split(' ').length < 2 || !/\p{L}{2,}/u.test(name)) return { bad: 'name' };
  if (!/^\d{7}$/.test(uid)) return { bad: 'uid' };
  if (!/^05\d{8}$/.test(phone)) return { bad: 'phone' };
  if (!/^[^\s@<>"',;]+@[^\s@<>"',;]+\.[a-z]{2,}$/.test(email)) return { bad: 'email' };
  if (major.length < 2) return { bad: 'major' };
  if (!UNITS.includes(b.unit)) return { bad: 'unit' };
  const src = SOURCES.includes(b.src) ? b.src : 'other';
  const page = /^[\w\-/.]{0,80}$/.test(b.page ?? '') ? b.page ?? '' : '';
  return { row: { name, uid, phone, email, major, unit: b.unit, src, page, trial: b.trial ? 1 : 0 } };
}

const MAX_NAMES = 500;
const isDay = (s) => { const d = new Date(s + 'T00:00:00Z'); return /^20\d\d-\d\d-\d\d$/.test(s) && !isNaN(d) && d.toISOString().slice(0, 10) === s; };
// اسم على الشهادة: يشيل الترقيم أول السطر («1. » أو «٢- »)، ويرفض الرقم الطويل والبريد حتى ما يظهر رقم جامعي أو جوال لأحد.
function certName(s) {
  const v = text(digits(s).replace(/^\s*(?:\d{1,3}\s*[-.)ـ–:]+|\d{1,3}\s+|[-•*–]+)\s*/, ''), 1000);
  return v.length <= 100 && /\p{L}{2,}/u.test(v) && !/\d{4,}|@/.test(v) ? v : null;
}
// دفعة شهادات: يرجّعها نظيفة، أو اسم أول خانة فيها خطأ (ومعها السطر لو الخطأ في اسم).
function cleanCerts(b) {
  const reason = text(b.reason, 1000), day = String(b.day ?? ''), until = String(b.until ?? ''), hours = b.kind === 'C' ? Number(digits(b.hours)) : 0;
  if (!Object.hasOwn(KINDS, String(b.kind))) return { bad: 'kind' };
  if (reason.length < 2 || reason.length > 200) return { bad: 'reason' };
  if (!isDay(day)) return { bad: 'day' };
  if (until && (!isDay(until) || until < day)) return { bad: 'until' };
  if (b.kind === 'C' && !(hours > 0 && hours <= 1000 && hours * 2 % 1 === 0)) return { bad: 'hours' };
  const lines = Array.isArray(b.names) ? b.names.map(String).filter((x) => x.trim()) : [];
  if (!lines.length || lines.length > MAX_NAMES) return { bad: 'names' };
  const wrong = lines.find((x) => !certName(x));
  if (wrong) return { bad: 'names', line: text(wrong, 100) };
  return { row: { kind: b.kind, reason, day, until: until === day ? '' : until, hours }, names: lines.map(certName) };
}

export class Requests extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS requests (id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT NOT NULL, name TEXT NOT NULL, uid TEXT NOT NULL, phone TEXT NOT NULL,
      email TEXT NOT NULL, major TEXT NOT NULL, unit TEXT NOT NULL, src TEXT NOT NULL, page TEXT NOT NULL, trial INTEGER NOT NULL DEFAULT 0)`);
    // سجل الشهادات. was: الاسم قبل أول تصحيح. revoked: وقت الإلغاء، وفاضي يعني سارية. ولا سطر ينحذف منه.
    this.sql.exec(`CREATE TABLE IF NOT EXISTS certs (code TEXT PRIMARY KEY, at TEXT NOT NULL, kind TEXT NOT NULL, name TEXT NOT NULL, reason TEXT NOT NULL, day TEXT NOT NULL,
      until TEXT NOT NULL DEFAULT '', hours REAL NOT NULL DEFAULT 0, was TEXT NOT NULL DEFAULT '', revoked TEXT NOT NULL DEFAULT '')`);
    this.hits = new Map();
  }
  // حد للإغراق: 40 طلب في الدقيقة من نفس الشبكة (شبكة الجامعة مشتركة، فالحد واسع). العنوان في الذاكرة دقيقة وحدة وما ينحفظ.
  allow(ip, max = 40) {
    const now = Date.now(); if (this.hits.size > 5000) this.hits.clear();
    const h = (this.hits.get(ip) ?? []).filter((t) => now - t < 60000); h.push(now); this.hits.set(ip, h);
    return h.length <= max;
  }
  add(row, ip) {
    if (!this.allow(ip)) return { slow: true };
    const r = this.sql.exec('INSERT INTO requests (at,name,uid,phone,email,major,unit,src,page,trial) VALUES (?,?,?,?,?,?,?,?,?,?) RETURNING id',
      new Date().toISOString(), row.name, row.uid, row.phone, row.email, row.major, row.unit, row.src, row.page, row.trial).one();
    return { id: r.id };
  }
  guard(ip) { return this.allow('admin:' + ip); }
  list() { return this.sql.exec('SELECT * FROM requests ORDER BY id DESC LIMIT 10000').toArray(); }

  // التحقق: 15 رمزًا غير موجود في الدقيقة من نفس الشبكة، وبعدها تقفل عليها حتى للرمز الصحيح، عشان ما أحد يخمّن.
  // والرمز الصحيح ما ينحسب خطأ، فقاعة كاملة على شبكة الجامعة تتحقق من شهاداتها عادي (240 في الدقيقة).
  // العدّ في الذاكرة ويتصفّر لو الخادم خمل ثواني. الحماية الأساسية طول الرمز: 852 مليار احتمال لكل حرف نوع.
  find(code, ip) {
    const now = Date.now(), k = 'miss:' + ip, miss = (this.hits.get(k) ?? []).filter((t) => now - t < 60000);
    if (miss.length >= 15 || !this.allow('see:' + ip, 240)) return { slow: true };
    const r = this.sql.exec('SELECT code,kind,name,reason,day,until,hours,revoked FROM certs WHERE code=?', code).toArray()[0];
    if (!r) { this.hits.set(k, [...miss, now]); return { status: 'none', code }; }
    if (r.revoked) return { status: 'revoked', code };
    delete r.revoked; return { status: 'valid', ...r };
  }
  certs() { return this.sql.exec('SELECT * FROM certs ORDER BY at DESC, rowid LIMIT 20000').toArray(); }
  // نفس الاسم بنفس النوع والسبب والتاريخ يرجع له رمزه القديم: إعادة الطباعة ما تطلع رمزًا ثانيًا، وتكرار الضغط ما يكرر الشهادات.
  issue(c, names) {
    const at = new Date().toISOString();
    const has = new Map(this.sql.exec("SELECT code,name FROM certs WHERE kind=? AND reason=? AND day=? AND until=? AND hours=? AND revoked=''", c.kind, c.reason, c.day, c.until, c.hours).toArray().map((r) => [r.name, r.code]));
    return this.ctx.storage.transactionSync(() => names.map((name) => {
      if (has.has(name)) return { code: has.get(name), name, old: true };
      let code; do code = newCode(c.kind); while (this.sql.exec('SELECT 1 FROM certs WHERE code=?', code).toArray().length);
      this.sql.exec('INSERT INTO certs (code,at,kind,name,reason,day,until,hours) VALUES (?,?,?,?,?,?,?,?)', code, at, c.kind, name, c.reason, c.day, c.until, c.hours);
      has.set(name, code); return { code, name };
    }));
  }
  rename(code, name) { return this.sql.exec("UPDATE certs SET was=CASE was WHEN '' THEN name ELSE was END, name=? WHERE code=? AND revoked='' RETURNING *", name, code).toArray()[0] ?? null; }
  revoke(code) { return this.sql.exec("UPDATE certs SET revoked=? WHERE code=? AND revoked='' RETURNING *", new Date().toISOString(), code).toArray()[0] ?? null; }
}

const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
async function same(a, b) { // مقارنة الرمز بلا تسريب توقيت
  const h = (s) => crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  const [x, y] = await Promise.all([h(a), h(b)]); return crypto.subtle.timingSafeEqual(x, y);
}

// بوابة المسؤول: ترجّع رد الرفض، أو null لو الرمز السري صحيح
async function locked(req, env, store, ip) {
  if (!env.ADMIN_KEY || env.ADMIN_KEY.length < 12) return json({ error: 'closed' }, 503);
  if (!(await store.guard(ip))) return json({ error: 'slow' }, 429);
  const key = (req.headers.get('authorization') ?? '').replace(/^Bearer /, '');
  return (await same(key, env.ADMIN_KEY)) ? null : json({ error: 'key' }, 401);
}
// عنوان IPv6 المنزلي الواحد فيه ملايين العناوين، فالحد على أول أربع خانات منه
const net = (ip) => { if (!ip.includes(':')) return ip; const [a, b = []] = ip.split('::').map((x) => x.split(':').filter(Boolean)); return [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill('0'), ...b].slice(0, 4).join(':'); };

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    const store = env.REQUESTS.get(env.REQUESTS.idFromName('club'));
    const ip = req.headers.get('cf-connecting-ip') ?? 'local';

    if (url.pathname === '/api/join' && req.method === 'POST') {
      const from = req.headers.get('origin');
      if (from && from !== url.origin) return json({ error: 'origin' }, 403);
      if (!/^application\/json/.test(req.headers.get('content-type') ?? '') || +(req.headers.get('content-length') ?? 0) > 5000) return json({ error: 'type' }, 415);
      let b; try { b = JSON.parse((await req.text()).slice(0, 5000)); } catch { return json({ error: 'json' }, 400); }
      if (!b || typeof b !== 'object') return json({ error: 'json' }, 400);
      if (b.website) return json({ ok: true, id: 0 }); // خانة مخفية ما يعبّيها إلا برنامج آلي
      const c = clean(b); if (c.bad) return json({ error: 'field', field: c.bad }, 422);
      const r = await store.add(c.row, ip);
      return r.slow ? json({ error: 'slow' }, 429) : json({ ok: true, id: r.id });
    }
    if (url.pathname === '/api/requests' && req.method === 'GET') {
      return (await locked(req, env, store, ip)) ?? json({ rows: await store.list() });
    }
    if (url.pathname === '/api/verify' && req.method === 'GET') {
      const c = readCode(url.searchParams.get('c'));
      if (c.bad) return json({ error: 'code', why: c.bad, n: c.n, at: c.at }, 422);
      const r = await store.find(c.code, net(ip));
      return r.slow ? json({ error: 'slow' }, 429) : json(r);
    }
    if (/^\/api\/certs(\/rename|\/revoke)?$/.test(url.pathname)) {
      const no = await locked(req, env, store, ip); if (no) return no;
      if (url.pathname === '/api/certs' && req.method === 'GET') return json({ rows: await store.certs() });
      if (req.method !== 'POST') return json({ error: 'not found' }, 404);
      if (+(req.headers.get('content-length') ?? 0) > 300000) return json({ error: 'type' }, 415);
      let b; try { b = await req.json(); } catch { return json({ error: 'json' }, 400); }
      if (!b || typeof b !== 'object') return json({ error: 'json' }, 400);
      if (url.pathname === '/api/certs') {
        const c = cleanCerts(b); if (c.bad) return json({ error: 'field', field: c.bad, line: c.line }, 422);
        return json({ rows: await store.issue(c.row, c.names) });
      }
      const { code } = readCode(b.code), name = certName(b.name ?? '');
      if (url.pathname.endsWith('/rename') && !name) return json({ error: 'field', field: 'name' }, 422);
      const row = !code ? null : url.pathname.endsWith('/rename') ? await store.rename(code, name) : await store.revoke(code);
      return row ? json({ row }) : json({ error: 'none' }, 404);
    }
    return json({ error: 'not found' }, 404);
  },
};
