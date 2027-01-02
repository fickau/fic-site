// اللي ينفهم من طلب العضو بلا ذكاء: تاريخ بدل تاريخ، كلمة بدل كلمة، كلام جاهز يحطه مثل ما هو، الشكل (studio-look.js)، نقل شريحة، صورة، شي جديد. ما ياكل من الرصيد، وما يغيّر حرف ما طلبه.
// بلا اعتماد على الصفحة ولا الخادم. اللي ما ينفهم هنا يروح للـAI (worker/studio.js).
// part = {n,label,text,lock}، وfact = خانة من بيانات الشريحة {aid,path,label,type,v}: التاريخ والضيف يطلعون في الصفحة منها، مو من كلامها.
import { brevity } from './studio-ai.js';
import { lookOf, HOW } from './studio-look.js';

export const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const SAME = { 'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ة': 'ه', 'ى': 'ي' };
/** الكلام بشكل واحد للمقارنة: الأرقام الهندية عربية، وبلا همزات ولا تشكيل. at[i] = مكان الحرف في الأصل */
export function fold(s) {
  let t = ''; const at = []; s = String(s ?? '');
  for (let i = 0; i < s.length; i++) { const c = s[i], k = c.charCodeAt(0); if ((k >= 0x64b && k <= 0x652) || k === 0x640) continue; t += k >= 0x660 && k <= 0x669 ? k - 0x660 : k >= 0x6f0 && k <= 0x6f9 ? k - 0x6f0 : SAME[c] ?? (c.toLowerCase().length === 1 ? c.toLowerCase() : c); at.push(i); }
  at.push(s.length); return { t, at };
}
const F = (s) => fold(s).t, esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), L0 = '(?<![\\p{L}\\p{N}])', L1 = '(?![\\p{L}\\p{N}])';
const hindi = (s) => String(s).replace(/\d/g, (d) => String.fromCharCode(0x660 + +d)), west = (s) => String(s).replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 0x660);
/** الأرقام تنكتب بنفس شكلها في المكان: هندية لو هو هندي */
const like = (now, was) => (/[٠-٩]/.test(was) ? hindi(now) : west(now));
/** يبدّل كل اللي يطابق re (على الكلام بعد fold)، والباقي حرف بحرف مثل ما هو. to: دالة ترجع البديل أو null */
function swapAll(text, re, to) { const { t, at } = fold(text); let out = '', from = 0, n = 0; for (const m of t.matchAll(re)) { const a = at[m.index], b = at[m.index + m[0].length], v = to(m, text.slice(a, b)); if (v == null) continue; out += text.slice(from, a) + v; from = b; n++; } return n ? out + text.slice(from) : null; }

// ---------- التواريخ ----------
const MON = `(?:${MONTHS.map(F).join('|')}|يونيه|يوليه)`, mon = (s) => (s === 'يونيه' ? 6 : s === 'يوليه' ? 7 : MONTHS.findIndex((m) => F(m) === s) + 1);
const DATE = new RegExp(`(?<![\\d.,/-])(?:(\\d{1,2})\\s*(?:من\\s+)?(?:شهر\\s+)?(${MON})(?:\\s+(?:عام\\s+|سنه\\s+)?(\\d{4}))?|(\\d{4})-(\\d{1,2})-(\\d{1,2})|(\\d{1,2})\\s*[/-]\\s*(\\d{1,2})(?:\\s*[/-]\\s*(\\d{4}))?)${L1}`, 'gu');
const dates = (t) => [...t.matchAll(DATE)].map((m) => ({ ...(m[2] ? { d: +m[1], m: mon(m[2]), y: m[3] && +m[3] } : m[4] ? { d: +m[6], m: +m[5], y: +m[4] } : { d: +m[7], m: +m[8], y: m[9] && +m[9] }), i: m.index, end: m.index + m[0].length })).filter((x) => x.d && x.d < 32 && x.m < 13);
const iso = ({ y, m, d }) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`, real = ({ y, m, d }) => { const x = new Date(Date.UTC(y, m - 1, d)); return x.getUTCMonth() === m - 1 && x.getUTCDate() === d; };
const ofIso = (v) => { const m = String(v ?? '').match(/^(\d{4})-(\d\d)-(\d\d)/); return m && { y: +m[1], m: +m[2], d: +m[3] }; };
/** «25 نوفمبر 2026» */
export const dayOf = (v) => { const x = typeof v === 'string' ? ofIso(v) : v; return x ? [x.d, MONTHS[x.m - 1], x.y].filter(Boolean).join(' ') : String(v ?? ''); };
const hits = (x, cur) => cur && (x.d === undefined || x.d === cur.d) && (x.m === undefined || x.m === cur.m) && (!x.y || x.y === cur.y);

// ---------- «هذا مو هذا»، «بدل»، «غيّر كذا إلى كذا» ----------
const BYE = /(?:[\s.،,!؟]|(?<![\p{L}])(?:عدل|غير|صلح|صحح|بدل)(?:ه|ها|هم|وه|يه|وها)?(?![\p{L}])|لو سمحت\p{L}*|الله يعافيك\p{L}*|تكفى|تكفي|بليز|شكرا|طيب|اوكي|رجاء)+$/u;
const LEAD = /^(?:[\s:،,.«»"]|(?:يوم|تاريخ|بتاريخ|الساعه|في|هو|هي|كان|كانت|كلمه|على|عدد)\s)+/u, EDGE = /(?:^|[\s،,.:؛])(?:كانت|كان|هو|هي|الصح|الصحيح|الصحيحه|المفروض|اسمه|اسمها|صار|صارت|اكتب|اكتبها|اكتبه|حط|خله|خلها|خل|قل|ابي|نبي|استخدم|يكون|تكون|يصير|تصير|غير|عدل|بدل)\s+/gu;
const MO = /(?<=[\s،,.»])(?:و?مو|و?مب|و?موب|و?مش|و?ليس|و?ليست)\s+/u, CHANGE = '(?:غير|عدل|بدل|حول|استبدل|صلح|صحح|قدم|اخر|انقل)(?:وا|ي|لي)?';
/** من الطلب: { to, from } كلامين حرفيين، أو null */
function pair(ask) {
  const { t, at } = fold(ask.replace(/"([^"\n]*)"/g, '«$1»')), cut = (a, b) => ask.slice(at[a], at[b]); let m;
  const two = (a, b, c, d) => ({ left: { t: t.slice(a, b), raw: cut(a, b) }, right: { t: t.slice(c, d), raw: cut(c, d) } });
  if ((m = t.match(MO))) { const p = two(0, m.index, m.index + m[0].length, t.length); return { to: p.left, from: p.right, by: 'mo' }; }
  if ((m = t.match(new RegExp(`(?:^|[\\s،])${CHANGE}\\s+(?:\\p{L}+\\s+)?من\\s+(.+?)\\s+(?:الي|ل|لـ)\\s*(.+)$`, 'u')))) { const b = t.length - m[2].length, a = t.indexOf(m[1], m.index); return { from: two(a, a + m[1].length, b, t.length).left, to: two(a, a, b, t.length).right, by: 'from' }; }
  if ((m = t.match(/(?:^|[\s،])بدل\s+(?:ما\s+(?:يكون|تكون|هو|هي)\s+)?(.+?)\s+(?:حط|اكتب|خلها|خله|خليها|خليه|قل|نكتب)\s+(.+)$/u))) { const b = t.length - m[2].length, a = t.indexOf(m[1], m.index + 4); return { from: two(a, a + m[1].length, b, t.length).left, to: two(a, a, b, t.length).right, by: 'from' }; }
  if ((m = t.match(/^(.*?(?:حط|اكتب|خله|خلها|خل|قل|استخدم|ابي|نبي|نبغي|ابغي)\s.+?)\s(?:بدل|مكان|بدال)\s+(.+)$/u))) { const p = two(0, m[1].length, t.length - m[2].length, t.length); return { to: p.left, from: p.right, by: 'mo' }; }
  for (const by of ['الي\\s', 'بـ?|لـ']) if ((m = t.match(new RegExp(`(?:^|[\\s،])${CHANGE}\\s+(?:كلمه\\s+(?=.+\\s(?:الي|ب|ل)))?((?!كلمه\\s).+?)\\s+(?:${by})\\s*(?:(?<=كلمه\\s.+)كلمه\\s+)?(.+)$`, 'u')))) { // «إلى» قبل «بـ»: «بدّل كلمة برنامج إلى سلسلة» فيها باء برنامج
    const b = t.length - m[2].length, a = t.indexOf(m[1], m.index + 2); return { from: two(a, a + m[1].length, b, t.length).left, to: two(a, a, b, t.length).right, by: 'from' }; }
  return null;
}
const NUM = /\d[\d.,٬:]*\d|\d/gu, FILE_DATE = (f) => f.type === 'date' && ofIso(f.v);
const askDay = (t) => /(?:تاريخ|موعد|يوم|بيوم|اليوم)/.test(t), askTime = (t) => /(?:ساعه|الوقت|وقت|مساء|صباح|العصر|المغرب|العشاء)/.test(t);

/** يبدّل التاريخ في بيانات الشريحة وفي كلامها. from ممكن يكون يوم بس (25) */
function dateSwap(from, to, parts, facts) {
  const out = { edits: [], facts: [] }, want = (cur) => ({ y: to.y || cur.y, m: to.m ?? cur.m, d: to.d ?? cur.d });
  for (const f of facts) { const cur = FILE_DATE(f); if (!hits(from, cur)) continue; const v = want(cur); if (real(v) && iso(v) !== iso(cur)) out.facts.push({ f, now: iso(v) }); }
  const M = from.m ? F(MONTHS[from.m - 1]) : MON, D1 = from.d === undefined ? '(\\d{1,2})' : `(0?${from.d})`;
  const full = new RegExp(`(?<![\\d.,/-])${D1}(\\s*(?:من\\s+)?)(${M})(?:(\\s+)(\\d{4}))?${L1}`, 'gu'), pairOf = new RegExp(`(?<![\\d.,/-])${D1}(?=\\s*(?:و|-|–|الي)\\s*\\d{1,2}\\s+${M}${L1})`, 'gu'), slash = new RegExp(`(?<![\\d.,/-])${D1}(\\s*[/-]\\s*)(0?${from.m ?? '(?:\\d{1,2})'})(?:(\\s*[/-]\\s*)(\\d{4}))?(?![\\d/-])`, 'gu');
  for (const p of parts) {
    let now = swapAll(p.text, full, (m, was) => (from.y && m[5] && +m[5] !== from.y ? null : like([to.d ?? m[1], m[2] || ' ', to.m ? MONTHS[to.m - 1] : was.match(/\p{L}+(?=[\s\d٠-٩]*$)/u)?.[0] ?? MONTHS[mon(m[3]) - 1], m[5] ? m[4] + (to.y || m[5]) : ''].join(''), was)));
    if (from.d !== undefined && to.d !== undefined) now = swapAll(now ?? p.text, pairOf, (m, was) => like(to.d, was)) ?? now;
    now = swapAll(now ?? p.text, slash, (m, was) => (from.y && m[5] && +m[5] !== from.y ? null : like([to.d ?? m[1], m[2], to.m ?? m[3], m[5] ? m[4] + (to.y || m[5]) : ''].join(''), was))) ?? now;
    if (now && now !== p.text) out.edits.push({ n: p.n, now, lock: p.lock });
  }
  return out;
}
/** الأيام المكتوبة بترتيبها: «16 و17 نوفمبر» = [16, 17] */
const daysIn = (t) => [...t.replace(/(?<!\d)\d{4}(?!\d)/g, '    ').replace(/(\d{1,2}\s*[/-]\s*)(\d{1,2})/g, (_, a, b) => a + ' '.repeat(b.length)).matchAll(/(?<![\d.,:])\d{1,2}(?![\d.,:]*\d)/g)].map((m) => +m[0]).filter((d) => d > 0 && d < 32);
/** «17 و18 مو 16 و17»: اليومين سوا */
function pairSwap([a, b], [x, y], m, parts, facts) {
  const re = new RegExp(`(?<![\\d.,/-])0?${a}(\\s*(?:و|-|–|الي)\\s*)0?${b}(?!\\d)(?:(\\s*)(${MON}))?`, 'gu'), out = { edits: [], facts: [] };
  for (const p of parts) { const now = swapAll(p.text, re, (k, was) => like(`${x}${was.match(/[\d٠-٩]+(\D+)/)[1]}${y}`, was) + (k[3] ? k[2] + (m ? MONTHS[m - 1] : was.match(/\p{L}+$/u)[0]) : '')); if (now && now !== p.text) out.edits.push({ n: p.n, now, lock: p.lock }); }
  for (const f of facts) { const c = FILE_DATE(f), d = f.path === 'endDate' ? [b, y] : [a, x]; if (c && c.d === d[0]) { const v = { y: c.y, m: m ?? c.m, d: d[1] }; if (real(v)) out.facts.push({ f, now: iso(v) }); } } return out;
}
/** يبدّل كلمة أو رقم بالضبط. بلا شي = ما هو مكتوب */
function wordSwap(from, to, parts, facts) {
  const num = /^\d/.test(from), re = new RegExp(num ? `(?<![\\d.,/-])${esc(from)}(?![\\d/-]|[.,]\\d)` : `(?<![\\p{L}\\p{N}])((?:[وفبلك]|ال|وال|بال)?)${esc(from)}${L1}`, 'gu'), put = (text) => swapAll(text, re, (m, was) => (num ? like(to, was) : (m[1] ? was.slice(0, m[1].length) : '') + to)), out = { edits: [], facts: [] };
  for (const p of parts) { const now = put(p.text); if (now && now !== p.text) out.edits.push({ n: p.n, now, lock: p.lock }); }
  for (const f of facts) if (['text', 'long'].includes(f.type) && typeof f.v === 'string' && !parts.some((p) => F(p.text) === F(f.v))) { const now = put(f.v); if (now && now !== f.v) out.facts.push({ f, now }); }
  return out;
}
const say = (text, more) => ({ say: text, ...more }), pressIt = (what) => say(`لقيت ${what} في أكثر من مكان. اضغط على اللي تقصده، ثم قلها مرة ثانية.`);
/** حط النتيجة بشكلها الأخير، أو قل ليش ما ينفع */
function done(got, what, parts, here) {
  let { edits, facts } = got; const own = here && edits.filter((e) => e.n === here); if (own?.length) { edits = own; facts = []; }
  if (new Set(facts.map((x) => x.f.aid.split('#')[0])).size > 1 || (edits.length > 1 && !own?.length && new Set(edits.map((e) => e.n)).size > 2)) return pressIt(what);
  const free = edits.filter((e) => !e.lock); if (!free.length && !facts.length) return edits.length ? { locked: edits.map((e) => e.n) } : null;
  return { edits: free.map(({ n, now }) => ({ n, now })), facts: facts.map(({ f, now }) => ({ aid: f.aid, t: ['text', 'long'].includes(f.type) ? 'text' : 'field', label: f.label, was: f.v, now, show: f.type === 'date' ? [dayOf(f.v), dayOf(now)] : [f.v, now] })) };
}
function swap(ask, { parts, facts, here }) {
  const p = pair(ask), t = F(ask), day = facts.filter(FILE_DATE); let to, from;
  old: if (p) {
    const ld = dates(p.to.t).at(-1), rd = dates(p.from.t)[0], ln = [...p.to.t.matchAll(NUM)], rn = [...p.from.t.matchAll(NUM)], first = (x) => { const s = x.t.replace(LEAD, ''); return /^\d/.test(s); };
    const lm = p.to.t.match(new RegExp(`${L0}(${MON})${L1}`, 'u')), rm = p.from.t.match(new RegExp(`${L0}(${MON})${L1}`, 'u'));
    const last = p.by === 'from' ? ln[0] : ln.at(-1), num = last && rn[0] && first(p.from);
    // 1) تاريخ
    const dl = daysIn(p.to.t), dr = daysIn(p.from.t); if ((ld || rd || askDay(t)) && !askTime(t) && (dl.length > 1 || dr.length > 1)) return dl.length === 2 && dr.length === 2 ? done(pairSwap(dr, dl, ld?.m, parts, facts), 'التاريخ', parts, here) : null;
    if ((ld || rd || (num && askDay(t) && !askTime(t)) || (lm && rm)) && (rd || num || (lm && rm && !rn.length))) {
      to = ld ?? (num || ln.length ? { d: +last?.[0] } : { m: mon(lm[1]) }); from = rd ?? (num ? { d: +rn[0][0] } : { m: mon(rm[1]) }); if (!(to.d === undefined || (to.d > 0 && to.d < 32))) return null; if (!ld && lm && to.d) to.m = mon(lm[1]);
      const year = new Date().getUTCFullYear(); if (to.d && to.m && !real({ y: to.y || ofIso(day[0]?.v)?.y || year, m: to.m, d: to.d })) return say(`${dayOf(to)} تاريخ ما هو موجود. تأكد منه وقلها مرة ثانية.`);
      const got = done(dateSwap(from, to, parts, facts), `«${from.d ? dayOf({ d: from.d, m: from.m }) : MONTHS[from.m - 1]}»`, parts, here); if (got) return got;
      if (day.some((f) => hits(to, ofIso(f.v)))) return say(`التاريخ المكتوب فيها ${dayOf(day.find((f) => hits(to, ofIso(f.v))).v)}، وهو اللي تبيه.`);
      const old = from.d ? dayOf({ d: from.d, m: from.m ?? to.m }) : MONTHS[from.m - 1]; return say(day.length === 1 ? `ما لقيت «${old}» هنا. التاريخ المكتوب: ${dayOf(day[0].v)}. لو تبي تغيّره، اكتب: خل التاريخ ${dayOf({ d: to.d ?? ofIso(day[0].v).d, m: to.m ?? ofIso(day[0].v).m })}.` : `ما لقيت «${old}» في هالشريحة. افتح الشريحة اللي مكتوب فيها، وقلها لي هناك.`);
    }
    // 2) رقم
    if (num && !/^\s*\d[\d.,٬:]*\s*(?:الي|-)\s*\d/.test(p.from.t)) {
      to = last[0]; from = rn[0][0]; let fs = facts, ps = parts; if (askTime(t)) { const tf = facts.filter((f) => f.path === 'time' && new RegExp(`(?<!\\d)${esc(from)}(?!\\d)`).test(F(f.v))); if (tf.length) { fs = tf; ps = parts.filter((x) => /[:٫]|مساء|صباح|الساعه/.test(F(x.text))); } }
      return done(wordSwap(from, to, ps, fs), `«${from}»`, parts, here);
    }
    // 3) كلمة: القديم لازم يكون مكتوب بالحرف
    const clean = (x) => { let s = x; for (let b = null; b !== s;) { b = s; s = s.replace(BYE, '').trim(); } return s; }, q = (x) => x.raw.match(/«([^»]+)»/)?.[1];
    const written = (w) => w.length > 1 && !/^(?:التاريخ|الموعد|العنوان|الزر|الوصف|النص|الكلام|السطر|الجواب|السؤال|الصوره|هذا|هذي)$/.test(w) && (() => { const g = wordSwap(w, '\u0000', parts, facts); return g.edits.length + g.facts.length > 0; })();
    let old = q(p.from) && F(q(p.from)); if (!old) { const ws = (p.by === 'from' ? p.from.t : p.from.t.split(/[،,.]/)[0]).replace(LEAD, '').split(/\s+/).filter(Boolean).slice(0, 8); for (let k = ws.length; k > 0 && !old; k--) { const w = clean(ws.slice(0, k).join(' ')); if (written(w)) old = w; if (p.by === 'from') break; } } else if (!written(old)) old = null;
    if (!old) break old; // «غيّر التاريخ إلى 20 يناير»: القديم ما انكتب، واللي تحت يعرفه
    let now = q(p.to) ?? null; if (!now) { const s = p.to, f = fold(s.raw), cutAt = p.by === 'mo' ? Math.max(0, ...[...f.t.matchAll(EDGE)].map((m) => m.index + m[0].length), ...[...f.t.matchAll(/[،,.:؛]\s*/g)].map((m) => m.index + m[0].length).filter((i) => f.t.slice(i).trim())) : 0, rest = f.t.slice(cutAt), keep = clean(rest); now = s.raw.slice(f.at[cutAt], f.at[cutAt + rest.indexOf(keep) + keep.length]).replace(/^[\s:«"]+|[\s»"،,.]+$/g, ''); }
    if (!now || now.split(/\s+/).length > 12 || F(now) === old) return null; return done(wordSwap(old, now, parts, facts), `«${old}»`, parts, here);
  }
  // «خل التاريخ 26 نوفمبر» بلا القديم
  const ds = dates(t); if (ds.length === 1 && day.length && /(?:خل|غير|عدل|حط|اكتب|صار|يصير|الصح|المفروض|بدل|قدم|اخر)/.test(t) && /(?:التاريخ|الموعد|تاريخ|موعد)/.test(t)) { if (day.length > 1) return pressIt('تاريخ'); const cur = ofIso(day[0].v); const far = (y) => Math.abs(Date.UTC(y, ds[0].m - 1, ds[0].d) - Date.UTC(cur.y, cur.m - 1, cur.d)), v = { y: ds[0].y || [cur.y, cur.y + 1, cur.y - 1].sort((a, b) => far(a) - far(b))[0], m: ds[0].m, d: ds[0].d }; /* بلا سنة: أقرب وحدة للتاريخ المكتوب (نوفمبر 2026 ← يناير 2027) */ if (!real(v)) return say(`${dayOf(v)} تاريخ ما هو موجود. تأكد منه وقلها مرة ثانية.`); return hits(v, cur) ? say(`التاريخ المكتوب فيها ${dayOf(day[0].v)}، وهو اللي تبيه.`) : done(dateSwap(cur, v, parts, [day[0]]), 'التاريخ', parts, here); }
  return null;
}

// ---------- أي جزء يقصد ----------
const isQ = (p) => p.label === 'سؤال' || /[؟?]\s*$/.test(p.text), isHead = (p) => /^عنوان/.test(p.label);
/** الجزء اللي طلبه يخصه: { n } لو انعرف، { many } لو فيه أكثر من واحد، null لو يقصد الشريحة */
export function target(ask, parts, here) {
  const t = F(ask).replace(/«[^»]*»/g, ' ').split(/[:\n]/)[0], has = (w) => new RegExp(`${L0}(?:و|ب|ل|ف)?(?:ال|لل)?(?:${w})(?:ه|ها)?${L1}`, 'u').test(t), i = parts.findIndex((p) => p.n === here), pick = (l) => (l.length === 1 ? { n: l[0].n } : l.length ? { many: true } : null);
  const ans = has('جواب|اجابه|رد'), qs = has('سوال|سؤال'), head = has('عنوان'), btn = has('زر'), body = has('وصف|فقره|نبذه'); if (/(?<![\p{L}])(?:كل|كلها|كله|كلهم|الباقي|الشريحه|جميع)(?![\p{L}])/u.test(t)) return null;
  if (ans) { const after = (q) => { const k = parts.indexOf(q), a = parts.slice(k + 1).find((p) => !isHead(p)); return a && !isQ(a) ? a : null; }; if (i >= 0) return isQ(parts[i]) ? pick([after(parts[i])].filter(Boolean)) : { n: here }; const list = parts.filter(isQ), ws = t.match(/\p{L}{3,}/gu) ?? [], near = list.map((q) => [q, ws.filter((w) => F(q.text).includes(w.replace(/^ال/, '')) && !/جواب|خله|غير/.test(w)).length]).filter((x) => x[1] > 1).sort((a, b) => b[1] - a[1]); return pick((near.length && near[0][1] > (near[1]?.[1] ?? 0) ? [near[0][0]] : list).map(after).filter(Boolean)); }
  if (qs) { if (i >= 0) return isQ(parts[i]) ? { n: here } : pick([parts.slice(0, i).findLast(isQ)].filter(Boolean)); return pick(parts.filter(isQ)); }
  if (head + btn + body > 1) return here ? { n: here } : null;
  if (i >= 0 && !head && !btn) return { n: here }; if (head) return i >= 0 && isHead(parts[i]) ? { n: here } : pick(parts.filter(isHead)); if (btn) return i >= 0 && /زر|رابط/.test(parts[i].label) ? { n: here } : pick(parts.filter((p) => p.label === 'زر'));
  if (body) { const l = parts.filter((p) => !isHead(p) && p.text.split(/\s+/).length > 7).sort((a, b) => b.text.length - a.text.length); return l.length === 1 || (l[1] && l[0].text.length > l[1].text.length * 1.6) ? { n: l[0].n } : l.length ? { many: true } : null; }
  return null;
}
/** كلام جاهز كتبه هو: «غيّر الجواب خله: …». ينحط حرف بحرف */
export function literal(ask) {
  const s = ask.replace(/"([^"\n]*)"/g, '«$1»').trim(), { t, at } = fold(s), V = '(?:خل(?:ه|ها|يه|يها)|خل|يصير|تصير|اكتب(?:ه|ها|لي)?|حط(?:ه|ها)?|يكون|تكون|يقول|تقول|الي|كذا|بدله|بدلها|مكانه|مكانها|النص|الجديد)';
  let m = t.match(new RegExp(`${L0}${V}\\s*(?:كذا|هذا|مكانه|بداله|(?:ال)?(?:عنوان|زر|جواب|سوال|وصف|نص|سطر|كلام))?\\s*[:：]?\\s*«([^»]{2,})»?\\s*[.!]?\\s*$`, 'u')); if (!m) { m = t.match(new RegExp(`${L0}${V}\\s*(?:كذا|هذا|النص|مكانه)?\\s*[:：]\\s*([^«»]{2,})$`, 'u')); if (m && m[1].trim().split(/\s+/).length < 4) m = null; }
  if (!m) return null; const a = m.index + m[0].indexOf(m[1]); return s.slice(at[a], at[a + m[1].length]).trim();
}

// ---------- نقل الشريحة ----------
const MOVE = /(?<!\p{L})(?:ابي|ابغي|نبي|نبغي|خل\p{L}*|حط\p{L}*|انقل\p{L}*|نقل\p{L}*|حرك\p{L}*|ارفع\p{L}*|طلع\p{L}*|نزل\p{L}*|قدم\p{L}*|اخر(?:ها|ه|وها)|ود\p{L}*|رتب\p{L}*|تكون|تصير|تجي|بدل\p{L}*)(?!\p{L})/u;
const UP = '(?:فوق|قبل|اعلي)', DOWN = '(?:تحت|بعد|اسفل|ورا)', THIS = /(?<!\p{L})(?:هذي|هاذي|هذه|هذا|هالشريحه|هالقسم|الشريحه|القسم|\p{L}{2,}(?:ها|يها))(?!\p{L})/u;
/** { order:[أرقام] } أو { say } أو null. at = رقم الشريحة الحين من 1، و0 = ما تتحرك */
export function move(ask, sections = [], at) {
  const t = F(ask).replace(/[«»"']/g, ' ').replace(/[.!،,؟?]+\s*$/, ''), m = t.match(new RegExp(`${L0}(?:(${UP})|(${DOWN})|(اول|بدايه|ببدايه)|(اخر|نهايه|بنهايه|بالاخير|الاخير))${L1}`, 'u')); if (!m || !MOVE.test(t) || sections.length < 2) return null;
  const names = sections.map((s) => F(s).replace(/[«»"']/g, ' ').trim()), bare = (w) => w.replace(/^(?:وال|بال|ال|لل)/, ''), ws = names.map((n) => n.split(/\s+/).map(bare).filter((w) => w.length > 2)), only = ws.map((l, i) => l.filter((w) => !ws.some((o, j) => j !== i && o.includes(w))));
  const find = (s) => { const x = names.map((n, i) => [i, s.indexOf(n) >= 0 ? n.length : s.includes(bare(n)) && bare(n).length > 2 ? bare(n).length : 0]).filter((y) => y[1]).sort((a, b) => b[1] - a[1])[0]; if (x) return x[0] + 1; const sw = s.split(/\s+/).map(bare), k = only.findIndex((l) => l.some((w) => sw.includes(w))); return k + 1; };
  const before = t.slice(0, m.index), after = t.slice(m.index + m[0].length).trim(), subj = find(before), left = before.replace(MOVE, ' ').replace(THIS, ' ').replace(/(?<!\p{L})(?:ابي|نبي|خل|تكون|تصير|تجي|يا ليت|ممكن|لي|شوي)(?!\p{L})/gu, ' ').trim();
  const whole = !after || /^(?:الكل|كلهم|شي|الصفحه|شريحه|وحده|قسم|الشرائح|كل شي|من كل)(?:\s|$)/.test(after), obj = whole ? 0 : find(after); if (!whole && !obj) return null; if (!subj && (left || !(THIS.test(before) || /(?<!\p{L})(?:خل|حط|نقل|انقل|حرك|ارفع|طلع|نزل|قدم|اخر|ود)\p{L}*(?:ها|ه|يها)(?!\p{L})/u.test(before)))) return null;
  const me = subj || at; if (me === undefined) return null; if (!me) return say('هذي الشريحة مكانها ثابت فوق. تقدر ترتّب اللي تحتها.'); if (obj === me) return null;
  const order = sections.map((_, i) => i + 1), name = `«${sections[me - 1]}»`, rest = order.filter((x) => x !== me), k = order.indexOf(me), up = !!m[1], down = !!m[2];
  let to = m[3] || (up && /^(?:الكل|كل شي|كلهم)/.test(after)) ? 0 : m[4] || (down && /^(?:الكل|كل شي|كلهم)/.test(after)) ? rest.length : !obj ? (up ? Math.max(0, k - 1) : Math.min(rest.length, k + 1)) : rest.indexOf(obj) + (down ? 1 : 0);
  if (obj && (up ? k < order.indexOf(obj) : down && k > order.indexOf(obj))) return say(`${name} ${up ? 'فوق' : 'تحت'} «${sections[obj - 1]}» الحين، فما غيّرت شي.`);
  rest.splice(to, 0, me); return rest.every((x, i) => x === order[i]) ? say(`${name} ${to === 0 ? 'أول' : to === rest.length - 1 ? 'آخر' : 'في مكانها'}${to === 0 || to === rest.length - 1 ? ' شريحة تقدر تتحرك' : ''} الحين، فما غيّرت شي.`) : { order: rest };
}

// ---------- الصور، والشي الجديد ----------
export const SAY = {
  toDate: 'كمّلها بالتاريخ الجديد، مثل: غيّر التاريخ إلى 26 نوفمبر.', toWord: 'كمّلها بالكلمة والجديدة، مثل: بدّل كلمة ورشة إلى لقاء.',
  image: 'الصور ما أقدر أعدلها. اضغط الصورة ثم بدّلها.', put: 'الصور ما أقدر أحطها لك. اضغط الصورة ثم بدّلها، أو حط صورة جديدة من «+».',
  link: 'الروابط ما أقدر أغيّرها. اضغط على الزر ثم «الرابط».', join: 'رابط التسجيل تحطه أنت: اضغط على تاريخ اللقاء، وتطلع لك خانته.',
  faq: 'السؤال الجديد ينزاد من «+» بين الشرائح. اكتب السؤال وتحته جوابه.', news: 'الخبر الجديد ينزاد من «+». أول سطر عنوانه، وتحته الخبر.', events: 'اللقاء الجديد ينزاد من «+». أول سطر اسمه، ومتى ووين، وتحته عن وش.', photos: 'الصور الجديدة تنزاد من «+». حطها، واكتب سطر وش فيها.', section: 'القسم الجديد ينزاد من «+» بين الشرائح. اكتب عنوانه، وتحته كلامه.',
};
const PIC = /(?<!\p{L})(?:و|ب|ل|ف|ال|بال|لل|وال|هال)*(?:صور|صوره|صورته|صورتها|بوستر|لوقو|لوجو|باركود|كيو ار|فيديو|مقطع|خلفيه|ايقونه)(?!\p{L})/u, TOUCH = /(?<!\p{L})(?:شيل|شل|احذف|امسح|غير|بدل|كبر|صغر|قص|قصها|لون|وضح|عدل|دور|لف|قرب|نظف|حسن|خل|ابي|نبي|ابغي|اقلب|ازل|استبدل|ركب|حط)\p{L}{0,3}(?!\p{L})/u, ABOUT = /(?<!\p{L})(?:ال|لل)?(?:كلام|وصف|عنوان|نص|تعليق|سطر|جمله|فقره|كلمه|اسم|رابط|زر)(?:\s|$)/u;
/** طلب على صورة؟ «اكتب وصف للصورة» كلام، فيروح للـAI */
export const wantsImage = (ask, parts) => { const t = F(ask).replace(/«[^»]*»/g, ' '), m = t.match(PIC); return !!m && TOUCH.test(t) && !ABOUT.test(t) && !(/باركود|مقطع|خلفيه/.test(m[0]) && !/صور/.test(t) && parts.some((p) => F(p.text).includes(m[0].trim()))); };
const ABOUT1 = /(?<!\p{L})(?:ال|لل)?(?:كلام|وصف|نص|تعليق|سطر|جمله|فقره|كلمه|اسم)(?:\s|$)/u;
const LINK = /(?<!\p{L})(?:حط|غير|عدل|ركب|بدل|صلح|زد|زيد|ضيف|اضف|حدث)\p{L}{0,2}\s+(?:لي\s+|هنا\s+)?(?:ال|لل)?(?:رابط|لينك|روابط)(?!\p{L})/u, FONT = /(?<!\p{L})(?:ال|بال|لل)?(?:خط|خطوط|فونت|لون|الوان|بولد|تعتيم)(?!\p{L})/u;
/** الضيف والمكان والوقت: { path } لو يبي يغيّرها، وvalue لو قال الجديد */
function field(ask, parts, facts) {
  const { t, at } = fold(ask), m = t.match(/^\s*(?:لو سمحت\s+)?(غير|عدل|بدل|صلح|خل|حط|اكتب)(?:وا|ي|لي)?\s+(?:لي\s+)?(?:اسم\s+)?ال(ضيف|مكان|وقت|موعد|تاريخ|ساعه)(?!\p{L})\s*(?:(الي|يصير|يكون|هو|[:：])\s*)?(.*)$/su); if (!m) return null;
  const path = { ضيف: 'speaker', مكان: 'place', وقت: 'time', ساعه: 'time', موعد: 'date', تاريخ: 'date' }[m[2]], l = facts.filter((f) => f.path === path), name = `ال${m[2].replace('ساعه', 'ساعة')}`; if (!l.length) return null;
  const rest = m[4].trim(), put = /^[غعبص]/.test(m[1]) ? !!m[3] : !/^(?:او|اك|اول|فوق|تحت|قبل|بعد|بال|في\s|مو\s|عند|جنب|يبان|واضح)/.test(rest) || !!m[3]; if (!rest) return l.length > 1 ? pressIt(name) : say(`${name} المكتوب الحين: ${path === 'date' ? dayOf(l[0].v) : l[0].v || 'فاضي'}. قل لي الجديد، مثل: خل ${name} ${{ date: '26 نوفمبر', time: '7:00 مساءً', place: 'قاعة صالح كامل', speaker: 'واسمه ومنصبه' }[path].replace(/^واسمه/, '(اسمه')}${path === 'speaker' ? ')' : ''}.`);
  if (path === 'date' || !put || rest.split(/\s+/).length > 14 || (path === 'time' && !/\d/.test(rest))) return null; if (l.length > 1) return pressIt(name);
  const k = t.length - m[4].length, now = ask.slice(at[k]).replace(/^[\s«"]+|[\s»".،]+$/g, ''), [f] = l, own = parts.filter((p) => F(p.text) === F(f.v ?? '')); if (!now || F(now) === F(f.v ?? '')) return now ? say('هذا المكتوب فيها الحين.') : null;
  return own.length ? (own[0].lock ? { locked: [own[0].n] } : { edits: [{ n: own[0].n, now }], facts: [] }) : { edits: [], facts: [{ aid: f.aid, t: 'text', label: f.label, was: f.v ?? null, now, show: [f.v || 'فاضي', now] }] };
}
const KINDS = [['faq', 'سوال|سؤال|سوالين|سؤالين|اسئله|سوالات'], ['news', 'خبر|خبرين|اخبار'], ['events', 'فعاليه|فعاليات|لقاء|لقائين|ورشه|دوره|جلسه'], ['photos', 'صور|صوره|صورتين|البوم'], ['section', 'قسم|شريحه|بطاقه|احصائيات|ارقام']], NEW = /^\s*(?:\p{L}+\s+)?(?:ثاني|ثانيه|جديد|جديده|اخر(?!\s+(?:شي|الشريحه|القسم|الصفحه))|اخري|زياده)(?!\p{L})/u;
/** شي جديد ينزاد؟ { kind, text: كلامه جاهز لخانة «+» }. «زد سطر» و«اكتب الجواب» مو منها */
export function addOf(ask) {
  const { t, at } = fold(ask), m = t.match(new RegExp(`(?:^|[\\s،.])(?:(زد|زيد|زود|ضيف|ضف|اضف|اضيف|نزيد|نضيف|ازيد)|(اكتب|سو|سوي|حط|ابي|نبي|ابغي|نبغي|انشر|نزل))(?:وا|لي|لنا|ي)?\\s+(?:لي\\s+|لنا\\s+|كم\\s+|كمان\\s+|بعد\\s+|هنا\\s+|\\d+\\s+|ثلاث\\p{L}*\\s+|اربع\\p{L}*\\s+)*(?:ال)?(${KINDS.map((k) => k[1]).join('|')})(?!\\p{L})`, 'u')); if (!m) return null;
  const tail = t.slice(m.index + m[0].length), isNew = tail.match(NEW); if (!m[1] && !isNew) return null; const kind = KINDS.find((k) => new RegExp(`^(?:${k[1]})$`).test(m[3]))[0]; if (m[1] && kind === 'events' && /^(?:لقاء|جلسه|دوره|ورشه)$/.test(m[3]) && /^\s*(?:في|داخل)\s/.test(tail)) return null;
  const k = m.index + m[0].length + (isNew ? isNew[0].length : 0); if (kind === 'photos' && !/^\s*(?:عن|حول|بعنوان)\s/.test(t.slice(k))) return { kind, text: '' }; let text = ask.slice(at[k]).replace(/^[\s:،,.-]+/, '').replace(/^(?:عن|حول|بعنوان|اسمها?|عنوانها?|هنا|هي|هم|فيها?|يقول|تقول)(?:\s*[:：]\s*|\s+|$)/, '').replace(/[\s.]+$/, '').trim(); text = text.replace(/^«(.*)»$/s, '$1');
  const ans = kind === 'faq' && text.match(/(?:^|[\s،,.؟?])(?:و(?:ال)?(?:جواب|إجابت|اجابت)(?:ه|ها)|(?:و?ال|و)?(?:جواب|إجابة|اجابة)\s*(?=[:：]))\s*[:：]?(?:\s+|$)/u); // «زد سؤال: … وجوابه: …»: «+» تقرا السؤال وتحته جوابه
  if (ans) { const q1 = text.slice(0, ans.index + 1).replace(/[\s،,.؟?:]+$/, '').trim(), a1 = text.slice(ans.index + ans[0].length).trim(); return { kind, text: q1 && `${q1}؟${a1 && `\n${a1}`}` }; }
  if (kind === 'faq' && text) text = text.split(/\n|[؟?]|،|,|\s+و\s*(?=(?:كيف|وش|ايش|كم|متى|متي|وين|هل|ليش|لماذا|مين|من|ما)\s)/u).map((x) => x.replace(/^[\s:-]+|[\s.]+$/g, '').replace(/^و(?=(?:كيف|وش|كم|متى|وين|هل|ليش|مين)\s)/, '')).filter(Boolean).map((x) => x + '؟').join('\n\n'); return { kind, text };
}

/** أوامر الأزرار لو كتبها بيده: «صحح الإملاء» */
export function button(ask) {
  const t = F(ask).replace(/[.!؟?،]/g, ' ').replace(/\s+/g, ' ').trim(); if (/^(?:لو سمحت )?(?:صحح|صلح|عدل|دقق|راجع)(?:ي|لي)?(?: لي)? (?:ال)?(?:املاء|اخطاء|اغلاط|غلط|كتابه)(?: الاملائيه)?(?: فيها| هنا)?$/.test(t)) return 'fix';
  if (/^(?:اكتب|حط|سو)?(?: لي)? ?(?:ال)?(?:انجليزي|انقليزي)$|^ترجم(?:ها|ه)(?: (?:للا|لل|بالا|بال)?(?:نجليزي|انجليزي|انقليزي))?$/.test(t)) return 'en'; if (wantsEnglish(ask) && t.split(' ').length < 8 && /^(?:اكتب|حط|سو|ترجم|ابي|ابغي|زد|زيد|حدث|كمل|ناقص)/.test(t)) return 'en'; if (/^(?:وش|ايش) (?:ناقص|ينقص|ناقصها|ينقصها|الناقص)(?:ها)?(?: فيها| هنا)?$/.test(t)) return 'check'; return null;
}
/** طلب إنجليزي صريح */
export const wantsEnglish = (ask) => { const t = F(ask); return /انجليز|انقليز|انجلش|انقلش|english|ترجم/.test(t) && !/(?:بلا|بدون|مو|لا)\s+(?:\p{L}+\s+)?(?:ال|بال)?(?:انجليز|انقليز)/u.test(t); };

/** كل اللي فوق بترتيبه. { edits, facts } أو { styles, choose } أو { order } أو { say, go } أو { locked } أو { literal } (المكان ما انعرف) أو null */
export function intent(ask, { parts: every, facts = [], sections = [], spot, here, pics, cards, bg, bst }) {
  const parts = every.filter((p) => !p.st?.off); // المشيول يرجع بالشكل بس
  if (/\n(?:سألتني|ما عجبه هذا|جوابي):/.test(ask)) return null; // كلام من قبل: يحتاج الـAI
  const half = F(ask).replace(/[\s:.،]+$/, ''); if (/^(?:غير|بدل|عدل|خل)\p{L}{0,2} (?:ال)?(?:تاريخ|موعد) (?:الي|ل)$/u.test(half)) return say(SAY.toDate); if (/^(?:غير|بدل|عدل)\p{L}{0,2} (?:ال)?كلمه$/u.test(half)) return say(SAY.toWord); // جملة جاهزة ضغطها وما كمّلها
  const add = addOf(ask); if (add) return say(SAY[add.kind], { go: { what: 'plus', ...add } });
  const text = literal(ask), two = text && /(?:«[^»]+»[^«]*|\sإلى\s*|\sالى\s*|\sبدل\s.*)[«"]/.test(ask) && swap(ask, { parts, facts, here }); if (two) return two; // «غيّر كذا إلى «كذا»»
  if (text) { const at = target(ask, parts, here) ?? (parts.length === 1 ? { n: parts[0].n } : null), p = at?.n && parts.find((x) => x.n === at.n); if (p?.lock) return { locked: [p.n] }; if (p) return F(p.text) === F(text) && p.text === text ? say('هذا المكتوب فيها الحين.') : { edits: [{ n: p.n, now: text }], facts: [] }; if (at?.many) return say('فيه أكثر من واحد هنا. اضغط على اللي تقصده، ثم قلها مرة ثانية.'); return { literal: text }; }
  const sw = swap(ask, { parts, facts, here }); if (sw) return sw;
  const lk = lookOf(ask, { parts: every, pics, cards, bg, bst, here, block: sections[spot - 1] }); if (lk) return lk;
  const fd = field(ask, parts, facts); if (fd) return fd;
  const mv = move(ask, sections, spot); if (mv) return mv;
  const t = F(ask).replace(/«[^»]*»/g, ' '); if (!ABOUT1.test(t)) { if (LINK.test(t)) return say(/تسجيل/.test(t) && facts.some((f) => f.path === 'date' && f.aid.startsWith('y:events/')) ? SAY.join : SAY.link); if (FONT.test(t) && /^\s*(?:كيف|شلون)/.test(t)) return say(HOW); }
  if (wantsImage(ask, parts)) return brevity(ask) ? { also: SAY.image } : say(/(?<!\p{L})(?:حط|ركب)\p{L}{0,3}(?!\p{L})/u.test(t) && !/(?:غير|بدل|شيل|بدال)/.test(t) ? SAY.put : SAY.image); return null;
}
