// خادم صغير لنموذج التسجيل بس. باقي الموقع ملفات ثابتة يخدمها Cloudflare مباشرة (wrangler.jsonc).
//   POST /api/join      يستقبل طلب عضوية من صفحة العضويات ويحفظه. الطلب المكرر ما ينحفظ.
//   POST /api/verify    يتأكد من الرمز اللي وصل بريد الطالب الجامعي.
//   GET  /api/requests  يعرض الطلبات للمسؤول (صفحة /requests)، برمز المالك ADMIN_KEY أو برمز شخصي لكل مسؤول.
//   POST /api/requests  قرار على طلب (مقابلة، قبول، اعتذار)، وإضافة المسؤولين وإيقافهم (للمالك بس).
// البريد اختياري: MAIL_HOOK_URL و MAIL_HOOK_KEY (الطريقة في docs/JOIN.md). بدونهم التسجيل يشتغل عادي بلا رمز تأكيد ولا رسائل.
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
  if (!/^[a-z0-9._%+-]+@stu\.kau\.edu\.sa$/.test(email)) return { bad: 'email' };
  if (major.length < 2) return { bad: 'major' };
  if (!UNITS.includes(b.unit)) return { bad: 'unit' };
  const src = SOURCES.includes(b.src) ? b.src : 'other';
  const page = /^[\w\-/.]{0,80}$/.test(b.page ?? '') ? b.page ?? '' : '';
  return { row: { name, uid, phone, email, major, unit: b.unit, src, page, trial: b.trial ? 1 : 0 } };
}

export const STATUS = ['new', 'interview', 'accepted', 'rejected'];
const HOUR = 3600e3, DAY = 24 * HOUR;
const random = (n, abc) => { // حروف عشوائية بلا انحياز
  let out = ''; const top = 256 - (256 % abc.length);
  while (out.length < n) for (const x of crypto.getRandomValues(new Uint8Array(n * 2))) if (x < top && out.length < n) out += abc[x % abc.length];
  return out;
};
const hash = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map((x) => x.toString(16).padStart(2, '0')).join('');

const mailOn = (env) => /^https:\/\/script\.google\.com\//.test(env.MAIL_HOOK_URL ?? '') && Boolean(env.MAIL_HOOK_KEY);
// يرسل من بريد النادي. يرجّع false لو ما انضبط البريد أو فشل، وما يوقف التسجيل أبدًا.
async function mail(env, to, subject, body) {
  if (!mailOn(env)) return false;
  try {
    const r = await fetch(env.MAIL_HOOK_URL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ key: env.MAIL_HOOK_KEY, to, subject, body }), signal: AbortSignal.timeout(15000) });
    return r.ok && (await r.json()).ok === true;
  } catch { return false; }
}
const tag = (id) => 'FIC-' + String(id).padStart(4, '0');

export class Requests extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS requests (id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT NOT NULL, name TEXT NOT NULL, uid TEXT NOT NULL, phone TEXT NOT NULL,
      email TEXT NOT NULL, major TEXT NOT NULL, unit TEXT NOT NULL, src TEXT NOT NULL, page TEXT NOT NULL, trial INTEGER NOT NULL DEFAULT 0)`);
    // أعمدة انضافت بعدين: الطلبات القديمة تبقى وتاخذ القيمة الافتراضية
    const have = new Set(this.sql.exec('PRAGMA table_info(requests)').toArray().map((c) => c.name));
    for (const [c, d] of [['status', "TEXT NOT NULL DEFAULT 'new'"], ['note', "TEXT NOT NULL DEFAULT ''"], ['decided_by', "TEXT NOT NULL DEFAULT ''"], ['decided_at', "TEXT NOT NULL DEFAULT ''"], ['verified', 'INTEGER NOT NULL DEFAULT 0']])
      if (!have.has(c)) this.sql.exec(`ALTER TABLE requests ADD COLUMN ${c} ${d}`);
    this.sql.exec('CREATE TABLE IF NOT EXISTS codes (rid INTEGER PRIMARY KEY, token TEXT NOT NULL, code TEXT NOT NULL, exp INTEGER NOT NULL, tries INTEGER NOT NULL DEFAULT 0)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS mails (email TEXT PRIMARY KEY, n INTEGER NOT NULL, since INTEGER NOT NULL)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS admins (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, hash TEXT NOT NULL UNIQUE, at TEXT NOT NULL)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS pending (id INTEGER PRIMARY KEY, n INTEGER NOT NULL, link TEXT NOT NULL)');
    this.hits = new Map();
  }
  // حد للإغراق: 40 طلب في الدقيقة من نفس الشبكة (شبكة الجامعة مشتركة، فالحد واسع). العنوان في الذاكرة دقيقة وحدة وما ينحفظ.
  allow(ip) {
    const now = Date.now(); if (this.hits.size > 5000) this.hits.clear();
    const h = (this.hits.get(ip) ?? []).filter((t) => now - t < 60000); h.push(now); this.hits.set(ip, h);
    return h.length <= 40;
  }
  // طلب واحد لكل رقم جامعي (وبريد) في الترم. يقدر يقدّم من جديد لو اعتذرنا منه، أو مرّ على طلبه 150 يوم وما انقبل.
  // الطلب اللي ما تأكد بريده يتبدّل بالجديد، عشان ما يحجز أحد رقم غيره.
  async add(row, ip, link) {
    if (!this.allow(ip)) return { slow: true };
    const on = mailOn(this.env), now = new Date();
    const old = this.sql.exec("SELECT id, verified, status FROM requests WHERE trial = ? AND (uid = ? OR email = ?) AND (status = 'accepted' OR (status != 'rejected' AND at > ?)) ORDER BY verified DESC, id DESC",
      row.trial, row.uid, row.email, new Date(now - 150 * DAY).toISOString()).toArray();
    if (old.length && !(on && old.every((o) => !o.verified && o.status === 'new'))) return { dup: true };
    if (on && !this.mayMail(row.email)) return { slow: true };
    const vals = [now.toISOString(), row.name, row.uid, row.phone, row.email, row.major, row.unit, row.src, row.page, row.trial];
    let id;
    if (old.length) { id = old[0].id; this.sql.exec('UPDATE requests SET at=?,name=?,uid=?,phone=?,email=?,major=?,unit=?,src=?,page=?,trial=? WHERE id=?', ...vals, id); }
    else { id = this.sql.exec('INSERT INTO requests (at,name,uid,phone,email,major,unit,src,page,trial) VALUES (?,?,?,?,?,?,?,?,?,?) RETURNING id', ...vals).one().id; await this.tell(link); }
    if (!on) return { id };
    const code = random(6, '0123456789'), token = random(24, 'abcdefghijkmnpqrstuvwxyz23456789');
    this.sql.exec('INSERT OR REPLACE INTO codes (rid, token, code, exp, tries) VALUES (?,?,?,?,0)', id, token, code, Date.now() + HOUR);
    const sent = await mail(this.env, row.email, `رمز تأكيد طلبك في نادي التمويل والاستثمار: ${code}`,
      `أهلًا،\n\nوصلنا طلب انضمام لنادي التمويل والاستثمار بهذا البريد، ورقمه ${tag(id)}.\nرمز التأكيد: ${code}\n\nاكتبه في صفحة التسجيل خلال ساعة. لو ما كان الطلب منك، تجاهل هذي الرسالة.\n\nنادي التمويل والاستثمار، جامعة الملك عبدالعزيز`);
    return sent ? { id, token } : { id };
  }
  mayMail(email) { // 3 رسائل في الساعة لنفس البريد
    const now = Date.now(), m = this.sql.exec('SELECT n, since FROM mails WHERE email = ?', email).toArray()[0];
    const fresh = !m || now - m.since > HOUR; if (!fresh && m.n >= 3) return false;
    this.sql.exec('INSERT OR REPLACE INTO mails (email, n, since) VALUES (?,?,?)', email, fresh ? 1 : m.n + 1, fresh ? now : m.since);
    return true;
  }
  verify(id, token, code, ip) {
    if (!this.allow(ip)) return 'slow';
    const c = this.sql.exec('SELECT * FROM codes WHERE rid = ? AND token = ?', id, token).toArray()[0];
    if (!c || c.exp < Date.now() || c.tries >= 5) return 'expired';
    if (c.code !== code) { this.sql.exec('UPDATE codes SET tries = tries + 1 WHERE rid = ?', id); return c.tries >= 4 ? 'expired' : 'code'; }
    this.sql.exec('DELETE FROM codes WHERE rid = ?', id); this.sql.exec('UPDATE requests SET verified = 1 WHERE id = ?', id);
    return 'ok';
  }
  // تنبيه المسؤولين: رسالة وحدة تجمع طلبات نصف ساعة، عشان ما يمتلي البريد. ما فيها بيانات طلاب.
  async tell(link) {
    if (!mailOn(this.env)) return;
    this.sql.exec('INSERT INTO pending (id, n, link) VALUES (1, 1, ?) ON CONFLICT(id) DO UPDATE SET n = n + 1, link = excluded.link', link);
    if ((await this.ctx.storage.getAlarm()) === null) await this.ctx.storage.setAlarm(Date.now() + HOUR / 2);
  }
  async alarm() {
    const p = this.sql.exec('SELECT n, link FROM pending WHERE id = 1').toArray()[0]; if (!p) return;
    this.sql.exec('DELETE FROM pending WHERE id = 1');
    await mail(this.env, this.env.NOTIFY_EMAIL || 'fin.inv.clubkau@gmail.com', `طلبات انضمام جديدة: ${p.n}`, `وصل النادي طلبات انضمام جديدة، عددها ${p.n}.\nراجعوها من صفحة الطلبات: ${p.link}`);
  }
  guard(ip) { return this.allow('admin:' + ip); }
  who(h) { return this.sql.exec('SELECT id, name FROM admins WHERE hash = ?', h).toArray()[0] ?? null; }
  list() { return this.sql.exec('SELECT * FROM requests ORDER BY id DESC LIMIT 10000').toArray(); }
  admins() { return this.sql.exec('SELECT id, name, at FROM admins ORDER BY id').toArray(); }
  addAdmin(name, h) { this.sql.exec('INSERT INTO admins (name, hash, at) VALUES (?,?,?)', name, h, new Date().toISOString()); }
  removeAdmin(id) { this.sql.exec('DELETE FROM admins WHERE id = ?', id); }
  decide(id, status, note, by) {
    return this.sql.exec('UPDATE requests SET status=?, note=?, decided_by=?, decided_at=? WHERE id=? RETURNING *', status, note, by, new Date().toISOString(), id).toArray()[0] ?? null;
  }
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

    // يقرأ الطلب المرسل من صفحات الموقع نفسه بس
    const read = async () => {
      const from = req.headers.get('origin');
      if (from && from !== url.origin) return { no: json({ error: 'origin' }, 403) };
      if (!/^application\/json/.test(req.headers.get('content-type') ?? '') || +(req.headers.get('content-length') ?? 0) > 9000) return { no: json({ error: 'type' }, 415) };
      let b; try { b = JSON.parse((await req.text()).slice(0, 9000)); } catch { return { no: json({ error: 'json' }, 400) }; }
      return b && typeof b === 'object' ? { b } : { no: json({ error: 'json' }, 400) };
    };

    if (url.pathname === '/api/join' && req.method === 'POST') {
      const { b, no } = await read(); if (no) return no;
      if (b.website) return json({ ok: true, id: 0 }); // خانة مخفية ما يعبّيها إلا برنامج آلي
      const c = clean(b); if (c.bad) return json({ error: 'field', field: c.bad }, 422);
      const r = await store.add(c.row, ip, url.origin + '/requests');
      if (r.slow) return json({ error: 'slow' }, 429);
      return r.dup ? json({ error: 'dup' }, 409) : json({ ok: true, id: r.id, token: r.token });
    }
    if (url.pathname === '/api/verify' && req.method === 'POST') {
      const { b, no } = await read(); if (no) return no;
      const r = await store.verify(Number(b.id) || 0, String(b.token ?? ''), digits(b.code).replace(/\D/g, ''), ip);
      return r === 'ok' ? json({ ok: true }) : json({ error: r }, r === 'slow' ? 429 : 422);
    }
    if (url.pathname === '/api/requests' && (req.method === 'GET' || req.method === 'POST')) {
      if (!env.ADMIN_KEY || env.ADMIN_KEY.length < 12) return json({ error: 'closed' }, 503);
      if (!(await store.guard(ip))) return json({ error: 'slow' }, 429);
      const key = (req.headers.get('authorization') ?? '').replace(/^Bearer /, '');
      const owner = await same(key, env.ADMIN_KEY), me = owner ? { name: 'المالك' } : await store.who(await hash(key));
      if (!me) return json({ error: 'key' }, 401);
      if (req.method === 'GET') return json({ rows: await store.list(), me: me.name, owner, mail: mailOn(env), admins: owner ? await store.admins() : [] });

      const { b, no } = await read(); if (no) return no;
      if (b.action === 'decide') {
        if (!STATUS.includes(b.status)) return json({ error: 'status' }, 422);
        const row = await store.decide(Number(b.id) || 0, b.status, text(b.note, 300), me.name); if (!row) return json({ error: 'not found' }, 404);
        const msg = String(b.message ?? '').trim().slice(0, 1500);
        const sent = msg && b.status !== 'new' ? await mail(env, row.email, 'طلبك في نادي التمويل والاستثمار', msg) : false;
        return json({ ok: true, row, sent });
      }
      if (!owner) return json({ error: 'owner' }, 403);
      if (b.action === 'addAdmin') {
        const name = text(b.name, 40); if (name.length < 2) return json({ error: 'name' }, 422);
        const code = random(16, 'abcdefghijkmnpqrstuvwxyz23456789').replace(/(.{4})(?=.)/g, '$1-');
        await store.addAdmin(name, await hash(code)); // الرمز يظهر مرة وحدة، والمحفوظ بصمته بس
        return json({ ok: true, code, admins: await store.admins() });
      }
      if (b.action === 'removeAdmin') { await store.removeAdmin(Number(b.id) || 0); return json({ ok: true, admins: await store.admins() }); }
      return json({ error: 'action' }, 400);
    }
    return json({ error: 'not found' }, 404);
  },
};
