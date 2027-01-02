// الـAI داخل صفحة الشغل (POST /api/studio/ai): Workers AI المجاني، بلا مفتاح وبلا خدمة خارجية. الكلام اللي يروح له في src/lib/studio-ai.js.
// المجاني 10,000 وحدة باليوم للحساب كله، ويتصفّر 00:00 UTC (3 الفجر في جدة). نوقف قبله، فما يندفع ريال.
import { readReply } from '../src/scripts/studio/parts.js';

export const MODEL = '@cf/google/gemma-4-26b-a4b-it';
const QUIET = { chat_template_kwargs: { enable_thinking: false } }; // التفكير شغّال من نفسه، وياكل الرصيد بلا فايدة هنا
// الوحدات لكل مليون كلمة (token): داخل، طالع. سعر الافتراضي من مواصفة المالك. الباقي للمقارنة في المعاينة بس، وسعرها سقف عالي مو السعر الفعلي
const HIGH = { in: 20000, out: 40000 };
export const MODELS = {
  [MODEL]: { in: 9091, out: 27273, set: QUIET },
  '@cf/qwen/qwen3-30b-a3b-fp8': { ...HIGH, tail: ' /no_think' },
  '@cf/zai-org/glm-4.7-flash': { ...HIGH, set: QUIET },
  '@cf/openai/gpt-oss-20b': { ...HIGH, set: { reasoning_effort: 'low' }, more: 600 }, // تفكيره ما ينطفي، فله مساحة زيادة
};
export const units = (model, tin, tout) => (tin * MODELS[model].in + tout * MODELS[model].out) / 1e6;
/** تقدير عالي لعدد الكلمات من الطول، للحجز قبل الطلب وللرد اللي يجي بلا usage */
export const guess = (s) => Math.ceil(s.length / 2);
export const LIMITS = { perMember: 25, day: 8000, preview: 2000, parts: 60, chars: 8000, ask: 600, wait: 45000 };
/** أكثر شي يكتبه في كل مهمة */
export const room = (task, parts, model) => (task === 'check' ? 500 : Math.min(1800, 200 + Math.ceil(parts.reduce((n, p) => n + (p.lock ? 0 : p.text.length), 0) * (task === 'ask' || task === 'short' ? 0.9 : 0.6)) + (task === 'ask' ? 300 : 0))) + (MODELS[model].more ?? 0);

/** يكلّم النموذج ويرجّع { text, tin, tout }. الأنواع لها شكلين رد: choices أو response */
export async function run(ai, model, messages, max) {
  const { set, tail } = MODELS[model], msgs = tail ? [...messages.slice(0, -1), { ...messages.at(-1), content: messages.at(-1).content + tail }] : messages; let timer;
  const r = await Promise.race([ai.run(model, { messages: msgs, max_tokens: max, temperature: 0.2, ...set }), new Promise((_, no) => { timer = setTimeout(() => no(new Error('wait')), LIMITS.wait); })]).finally(() => clearTimeout(timer));
  const t = typeof r === 'string' ? r : r?.choices?.[0]?.message?.content ?? r?.response, text = typeof t === 'string' ? t.replace(/<think>[\s\S]*?(?:<\/think>|$)/g, '').trim() : '', u = r?.usage;
  return { text, tin: u?.prompt_tokens ?? guess(msgs.map((m) => m.content).join('')), tout: u?.completion_tokens ?? guess(text) };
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
const PRAISE = /(?<!\p{L})(?:تمام|ممتاز[ةه]?|(?:ما فيه|ما فيها|لا يوجد|ليس (?:فيه|هناك)) (?:أي |شي |شيء )?(?:نقص|ناقص|مشكل[ةه])|(?:ما|لا) ينقص(?:ه|ها)?(?: أي)?(?: شيء?)?\s*[.،!]?\s*$|ما ناقصها? شي)(?!\p{L})/u; // مدح أو «ما ينقصها شي». «ما فيه تاريخ» نقص حقيقي ويبقى
const TAG = (w) => new RegExp(`^[^\\p{L}\\p{N}\\[]*\\[\\s*${w}\\s*[:：-]?\\s*([0-9٠-٩]{1,3}(?:\\.[0-9٠-٩]{1,3})?)?\\s*\\]\\s*(?:\\[\\s*([0-9٠-٩.]{1,7})\\s*\\])?\\s*[:：-]?\\s*(.*)$`, 'u');
const ASK = TAG('سؤال'), DOUBT = TAG('شك'), ALL = TAG('عام'), NONE = /^[^\p{L}\p{N}[]*\[\s*ما لقيت[^\]]*\]/u;
/**
 * الرد بعد ما ينقرا بـreadReply: { edits, order, add, left } بنفس شكلها، ومعها
 * ask سؤاله لو ناقصته معلومة، وnotes:[{n,text}] اللي شك فيه، وnone لو قال ما لقيت.
 * النموذج الصغير ممكن يخترع مهما قلنا له، فاللي ينعرف بالعد نمسكه هنا: رقم أو رابط ما هو في كلامه ولا طلبه، وتصحيح غيّر أسلوبه، واختصار ما اختصر.
 */
export function readAi(raw, parts, task, known) {
  const out = { ask: null, notes: [], none: false }, rest = [], n = (x) => { const k = x && west(x); return k && parts.some((p) => p.n === k) ? k : null; };
  for (const l of raw.split(/\n/)) {
    let m; if (NONE.test(l)) { out.none = true; continue; }
    if ((m = l.match(ASK))) { out.ask ??= m[3].trim().replace(/^تمام[،,.! ]*/, '').slice(0, 400) || null; continue; }
    if ((m = l.match(DOUBT)) || (m = l.match(ALL))) { const s = m[3].trim().slice(0, 400); if (s && !PRAISE.test(s)) out.notes.push({ n: n(m[1] ?? m[2]), text: s }); continue; }
    rest.push(l);
  }
  const r = readReply(rest.join('\n'), parts, { marks: task === 'check' }); let { edits, left, order, add } = r;
  if (task === 'check') { edits = edits.filter((e) => !PRAISE.test(e.now)).map((e) => ({ n: e.n, now: e.now.slice(0, 400) })).slice(0, 8); out.notes = out.notes.slice(0, 3); left = []; order = null; add = []; }
  else {
    const has = new Set([...known, ...parts.map((p) => p.text)].flatMap((s) => [...numbers(s), ...links(s)])), strange = (s) => [...new Set([...numbers(s), ...links(s)].filter((x) => !has.has(x)))];
    edits = edits.flatMap((e) => {
      const p = parts.find((x) => x.n === e.n); if (p.text.includes('\n') && !p.text.includes(' / ')) for (const k of ['now', 'en']) if (e[k]) e[k] = e[k].replace(/ ?\/ /g, '\n');
      const v = strange(`${e.now} ${e.en ?? ''}`), why = task !== 'ask' && v.length ? 'number' : task === 'fix' && kept(p.text, e.now) < 0.6 ? 'much' : task === 'short' && e.now.length >= p.text.length ? 'long' : task === 'en' && !e.en ? 'same' : null;
      if (why) { left.push({ n: e.n, why, ...(why === 'number' && { v }) }); return []; }
      return [{ ...e, ...(v.length && { doubt: v }) }];
    });
    if (task !== 'ask') { order = null; add = []; } else add = add.map((a) => { const v = strange([a.title, a.body, ...(a.items ?? []).flatMap(Object.values)].join(' ')); return v.length ? { ...a, doubt: v } : a; });
    if (out.ask) { edits = []; order = null; add = []; } // ناقصته معلومة: السؤال قبل أي كتابة
  }
  return { edits, order, add, left, ...out };
}
