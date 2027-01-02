// الـAI داخل صفحة الشغل (POST /api/studio/ai): Workers AI المجاني، بلا مفتاح وبلا خدمة خارجية. الكلام اللي يروح له في src/lib/studio-ai.js.
// المجاني 10,000 وحدة باليوم للحساب كله، ويتصفّر 00:00 UTC (3 الفجر في جدة). نوقف قبله، فما يندفع ريال.
import { readReply } from '../src/scripts/studio/parts.js';
import { wordCount, gapsIn } from '../src/lib/studio-ai.js';

// اختير بالتجربة على المعاينة (2 يناير 2027): يسأل لما تنقصه معلومة، ويتجاهل أمر مزروع في الصفحة، وحوالي 8 وحدات للطلب
export const MODEL = '@cf/google/gemma-4-26b-a4b-it';
const PRICE = { in: 9091, out: 27273 }; // وحدات لكل مليون كلمة (token) داخلة وطالعة
const QUIET = { chat_template_kwargs: { enable_thinking: false } }; // التفكير شغّال من نفسه، وياكل الرصيد بلا فايدة هنا
export const units = (tin, tout) => (tin * PRICE.in + tout * PRICE.out) / 1e6;
/** تقدير عالي لعدد الكلمات من الطول، للحجز قبل الطلب وللرد اللي يجي بلا usage */
export const guess = (s) => Math.ceil(s.length / 2);
export const LIMITS = { perMember: 25, day: 8000, preview: 2000, parts: 60, chars: 8000, ask: 600, wait: 45000 };
/** أكثر شي يكتبه في كل مهمة */
export const room = (task, parts) => (task === 'check' ? 500 : Math.min(1800, 200 + Math.ceil(parts.reduce((n, p) => n + (p.lock ? 0 : p.text.length), 0) * (task === 'ask' || task === 'short' ? 0.9 : 0.6)) + (task === 'ask' ? 300 : 0)));

/** يكلّم النموذج ويرجّع { text, tin, tout }. الرد له شكلين: choices أو response */
export async function run(ai, messages, max) {
  let timer; const late = new Promise((_, no) => { timer = setTimeout(() => no(new Error('wait')), LIMITS.wait); });
  const r = await Promise.race([ai.run(MODEL, { messages, max_tokens: max, temperature: 0.2, ...QUIET }), late]).finally(() => clearTimeout(timer));
  const t = typeof r === 'string' ? r : r?.choices?.[0]?.message?.content ?? r?.response, text = typeof t === 'string' ? t.replace(/<think>[\s\S]*?(?:<\/think>|$)/g, '').trim() : '', u = r?.usage;
  return { text, tin: u?.prompt_tokens ?? guess(messages.map((m) => m.content).join('')), tout: u?.completion_tokens ?? guess(text) };
}
/** الحساب خلص رصيده من Cloudflare نفسه؟ (استعمال من برّا عدّادنا) */
export const spent = (e) => /\b(?:3036|4006)\b|neurons|daily free|quota/i.test(String(e?.message ?? e));

// ---------- قراية الرد ----------
const west = (s) => String(s ?? '').replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, (d) => d.charCodeAt(0) - 0x6f0).replace(/(\d)[,٬](?=\d{3})/g, '$1');
const numbers = (s) => (west(s).match(/\d+/g) ?? []).map((n) => n.replace(/^0+/, '')).filter(Boolean), links = (s) => (String(s ?? '').match(/(?:https?:\/\/|www\.)[^\s)»"]+|[\w.+-]+@[\w-]+\.[\w.-]+/gi) ?? []).map((x) => x.toLowerCase());
const bare = (w) => w.replace(/[\u064b-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[ؤئ]/g, 'ء'), list = (s) => (String(s).match(/[\p{L}\p{M}\p{N}]+/gu) ?? []).map(bare);
/** كم بقي من كلامه بعد التصحيح (من 0 إلى 1). حرف واحد يفرق ينحسب نفس الكلمة */
function kept(was, now) {
  const a = list(was), b = list(now); if (a.length < 4) return 1; const near = (x, y) => x === y || (Math.abs(x.length - y.length) < 2 && x.length > 2 && [...x].filter((c) => y.includes(c)).length >= x.length - 1);
  return a.filter((x) => { const i = b.findIndex((y) => near(x, y)); if (i >= 0) b.splice(i, 1); return i >= 0; }).length / a.length;
}
/** علامات مربع النسخ ما توصل العضو في أي خانة */
const bareOf = (v) => (typeof v === 'string' ? v.replace(/`{3,}[a-z]*/gi, '').trim() : Array.isArray(v) ? v.map(bareOf) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, bareOf(x)])) : v);
const PRAISE = /(?<!\p{L})(?:تمام|ممتاز[ةه]?|(?:ما فيه|ما فيها|لا يوجد|ليس (?:فيه|هناك)) (?:أي |شي |شيء )?(?:نقص|ناقص|مشكل[ةه])|(?:ما|لا) ينقص(?:ه|ها)?(?: أي)?(?: شيء?)?\s*[.،!]?\s*$|ما ناقصها? شي)(?!\p{L})/u; // مدح أو «ما ينقصها شي». «ما فيه تاريخ» نقص حقيقي ويبقى
const TAG = (w) => new RegExp(`^[^\\p{L}\\p{N}\\[]*\\[\\s*${w}\\s*[:：-]?\\s*([0-9٠-٩]{1,3}(?:\\.[0-9٠-٩]{1,3})?)?\\s*\\]\\s*(?:\\[\\s*([0-9٠-٩.]{1,7})\\s*\\])?\\s*[:：-]?\\s*(.*)$`, 'u');
const ASK = TAG('سؤال'), DOUBT = TAG('شك'), LACK = /^[^\p{L}\p{N}[]*\[\s*(عام|[0-9٠-٩]{1,3}(?:\.[0-9٠-٩]{1,3})?)\s*\]\s*[*_]*\s*[:：-]?\s*(.+)$/u, NONE = /^[^\p{L}\p{N}[]*\[\s*ما لقيت[^\]]*\]/u;
/**
 * الرد بعد ما ينقرا بـreadReply: { edits, order, add, left } بنفس شكلها، ومعها
 * ask سؤاله لو ناقصته معلومة، وnotes:[{n,text}] اللي شك فيه، وnone لو قال ما لقيت.
 * في check كل شي ملاحظة (notes) ومعها رقم جزئها، وedits فاضية دايمًا: الملاحظة ما تنحط مكان كلام العضو.
 * النموذج الصغير ممكن يخترع مهما قلنا له، فاللي ينعرف بالعد نمسكه هنا: رقم أو رابط ما هو في كلامه ولا طلبه، وتصحيح غيّر أسلوبه، واختصار ما اختصر.
 */
export function readAi(raw, parts, task, known) {
  const out = { ask: null, notes: [], none: false }, rest = [], n = (x) => { const k = x && west(x); return k && parts.some((p) => p.n === k) ? k : null; };
  const note = (k, x) => { const p = parts.find((y) => y.n === k), m = x.match(/^\(([^)]{1,40})\)\s*/), s = (m && p?.label.startsWith(m[1]) ? x.slice(m[0].length) : x).replace(/`+|\*\*/g, '').trim().slice(0, 400); if (s && !PRAISE.test(s)) out.notes.push({ n: k, text: s }); };
  for (const l of raw.split(/\n/)) {
    let m; if (NONE.test(l)) { out.none = true; continue; }
    if ((m = l.match(ASK))) { out.ask ??= m[3].trim().replace(/^تمام[،,.! ]*/, '').slice(0, 400) || null; continue; }
    if ((m = l.match(DOUBT))) { note(n(m[1] ?? m[2]), m[3]); continue; }
    if (task === 'check' && (m = l.match(LACK))) { note(n(m[1]), m[2]); continue; }
    rest.push(l);
  }
  const r = readReply(rest.join('\n'), parts, { marks: task === 'check' }); let { edits, left, order, add } = r;
  if (task === 'check') { if (!out.notes.length) edits.forEach((e) => note(e.n, e.now)); /* كتبها بلا أقواس */ if (out.ask) { note(null, out.ask); out.ask = null; } out.notes = out.notes.slice(0, 8); edits = []; left = []; order = null; add = []; }
  else {
    const has = new Set([...known, ...parts.map((p) => p.text)].flatMap((s) => [...numbers(s), ...links(s)])), strange = (s) => [...new Set([...numbers(s), ...links(s)].filter((x) => !has.has(x)))];
    edits = edits.flatMap((e) => {
      const p = parts.find((x) => x.n === e.n); if (p.text.includes('\n') && !p.text.includes(' / ')) for (const k of ['now', 'en']) if (e[k]) e[k] = e[k].replace(/ ?\/ /g, '\n');
      if (e.en) e.en = e.en.replace(/^\((?:title|heading|text|button|link|question|item)\)\s*/i, ''); // يترجم اسم الجزء ويحطه قبل الكلام
      const v = strange(`${e.now} ${e.en ?? ''}`), why = task !== 'ask' && v.length ? 'number' : task === 'fix' && kept(p.text, e.now) < 0.6 ? 'much' : task === 'short' && wordCount(e.now) >= wordCount(p.text) ? 'long' : task === 'en' && !e.en ? 'same' : null;
      if (why) { left.push({ n: e.n, why, ...(why === 'number' && { v }) }); return []; }
      return [{ ...e, ...(v.length && { doubt: v }) }];
    });
    if (task !== 'ask') { order = null; add = []; } else add = add.map((a) => { const v = strange([a.title, a.body, ...(a.items ?? []).flatMap(Object.values)].join(' ')); return v.length ? { ...a, doubt: v } : a; });
    if (out.ask) { edits = []; order = null; add = []; } // ناقصته معلومة: السؤال قبل أي كتابة
  }
  return bareOf({ edits, order, add, left, ...out });
}

const twin = (a, b) => list(a).join(' ') === list(b).join(' ');
/** وش ما نفّذه: أجزاء ما قصّرها، أو رجّع نفس الكلام وهو طلب تغيير. فاضي = نفّذ */
export function missed(out, parts, task, goal, english) {
  if (out.ask || !['ask', 'short'].includes(task)) return []; const at = (n) => out.edits.find((e) => e.n === n), was = (n) => parts.find((p) => p.n === n).text;
  if (goal) return Object.keys(goal).filter((n) => { const e = at(n); return !e || twin(e.now, was(n)) || wordCount(e.now) > goal[n].max; });
  return !english && !out.order && !out.add.length && (out.edits.length ? out.edits.every((e) => twin(e.now, was(e.n))) : out.left.some((x) => x.why === 'same')) ? ['*'] : [];
}
/** يجمع المحاولتين: الأقصر من كل جزء مطلوب. واللي بقي نفس الكلام ما يطلع للعضو أبدًا، ومعه السبب: long ما قدر يقصّرها، same رجّع نفس الكلام */
export function settle(one, two, parts, goal, english) {
  const out = { ...(two ?? one), left: [...(two ?? one).left] }, was = (n) => parts.find((p) => p.n === n).text, drop = (n, why) => { out.left = [...out.left.filter((x) => x.n !== n), { n, why }]; };
  if (two?.ask) return out; let edits = [...out.edits];
  for (const n of Object.keys(goal ?? {})) {
    const best = [one, two].flatMap((r) => r?.edits.filter((e) => e.n === n) ?? []).filter((e) => !twin(e.now, was(n))).sort((a, b) => wordCount(a.now) - wordCount(b.now))[0]; edits = edits.filter((e) => e.n !== n);
    if (best && wordCount(best.now) <= Math.max(goal[n].max + 2, Math.floor(goal[n].was * 0.75))) { edits.push(best); out.left = out.left.filter((x) => x.n !== n); } else drop(n, 'long');
  }
  if (!english) edits = edits.filter((e) => !twin(e.now, was(e.n)) || (drop(e.n, 'same'), false));
  return { ...out, edits: edits.sort((a, b) => a.n - b.n) };
}
/** [عدد] وأخواتها: ما اخترع، بس العضو لازم يكمّلها */
export function gaps(out, parts) {
  const notes = [], mark = (x, was, n) => { const g = gapsIn([x.now, x.title, x.body, x.items], was); if (!g.length) return x; notes.push({ n, text: `ناقصها ${g.join(' و')}. كمّلها أنت قبل ما تنشر.` }); return { ...x, gaps: g }; };
  const edits = out.edits.map((e) => mark(e, parts.find((p) => p.n === e.n).text, e.n)), add = out.add.map((a) => mark(a, '', null)); return { ...out, edits, add, notes: [...notes, ...out.notes] };
}
