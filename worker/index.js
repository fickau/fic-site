// خادم صغير لنموذج التسجيل بس. باقي الموقع ملفات ثابتة يخدمها Cloudflare مباشرة (wrangler.jsonc).
//   POST /api/join      يستقبل طلب عضوية من صفحة العضويات ويحفظه.
//   GET  /api/requests  يعرض الطلبات للمسؤول (صفحة /requests)، ويحتاج الرمز السري ADMIN_KEY.
// الرمز ينحط في لوحة Cloudflare: Workers > fic-kau > Settings > Variables and Secrets. ما ينكتب هنا أبدًا، المستودع عام.
// لو الرمز ما انحط، عرض الطلبات مقفل، والتسجيل يشتغل عادي.
// التخزين: Durable Object بقاعدة SQLite. كل نسخة معاينة لها تخزين منفصل، فالتجارب ما تختلط بالطلبات الحقيقية.
import { DurableObject } from 'cloudflare:workers';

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

export class Requests extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS requests (id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT NOT NULL, name TEXT NOT NULL, uid TEXT NOT NULL, phone TEXT NOT NULL,
      email TEXT NOT NULL, major TEXT NOT NULL, unit TEXT NOT NULL, src TEXT NOT NULL, page TEXT NOT NULL, trial INTEGER NOT NULL DEFAULT 0)`);
    this.hits = new Map();
  }
  // حد للإغراق: 40 طلب في الدقيقة من نفس الشبكة (شبكة الجامعة مشتركة، فالحد واسع). العنوان في الذاكرة دقيقة وحدة وما ينحفظ.
  allow(ip) {
    const now = Date.now(); if (this.hits.size > 5000) this.hits.clear();
    const h = (this.hits.get(ip) ?? []).filter((t) => now - t < 60000); h.push(now); this.hits.set(ip, h);
    return h.length <= 40;
  }
  add(row, ip) {
    if (!this.allow(ip)) return { slow: true };
    const r = this.sql.exec('INSERT INTO requests (at,name,uid,phone,email,major,unit,src,page,trial) VALUES (?,?,?,?,?,?,?,?,?,?) RETURNING id',
      new Date().toISOString(), row.name, row.uid, row.phone, row.email, row.major, row.unit, row.src, row.page, row.trial).one();
    return { id: r.id };
  }
  guard(ip) { return this.allow('admin:' + ip); }
  list() { return this.sql.exec('SELECT * FROM requests ORDER BY id DESC LIMIT 10000').toArray(); }
}

const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
async function same(a, b) { // مقارنة الرمز بلا تسريب توقيت
  const h = (s) => crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  const [x, y] = await Promise.all([h(a), h(b)]); return crypto.subtle.timingSafeEqual(x, y);
}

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
      if (!env.ADMIN_KEY || env.ADMIN_KEY.length < 12) return json({ error: 'closed' }, 503);
      if (!(await store.guard(ip))) return json({ error: 'slow' }, 429);
      const key = (req.headers.get('authorization') ?? '').replace(/^Bearer /, '');
      if (!(await same(key, env.ADMIN_KEY))) return json({ error: 'key' }, 401);
      return json({ rows: await store.list() });
    }
    return json({ error: 'not found' }, 404);
  },
};
