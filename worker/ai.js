// الـAI داخل صفحة الشغل (POST /api/studio/ai): Workers AI المجاني، بلا مفتاح وبلا خدمة خارجية. الكلام اللي يروح له في src/lib/studio-ai.js.
// المجاني 10,000 وحدة باليوم للحساب كله، ويتصفّر 00:00 UTC (3 الفجر في جدة). نوقف قبله، فما يندفع ريال.
import { readReply } from '../src/scripts/studio/parts.js';
import { wordCount, gapsIn } from '../src/lib/studio-ai.js';
import { dayOf, fold } from '../src/lib/studio-intent.js';
import { lookOf, sayLook } from '../src/lib/studio-look.js';
import { readable, hexOf } from '../src/lib/studio-style.js';

// اختير بالتجربة على المعاينة (2 يناير 2027): يسأل لما تنقصه معلومة، ويتجاهل أمر مزروع في الصفحة، وحوالي 8 وحدات للطلب (و13 لطلب الشكل)
export const MODEL = '@cf/google/gemma-4-26b-a4b-it';
const PRICE = { in: 9091, out: 27273 }; // وحدات لكل مليون كلمة (token) داخلة وطالعة
const QUIET = { chat_template_kwargs: { enable_thinking: false } }; // التفكير شغّال من نفسه، وياكل الرصيد بلا فايدة هنا
export const units = (tin, tout) => (tin * PRICE.in + tout * PRICE.out) / 1e6;
/** تقدير عالي لعدد الكلمات من الطول، للحجز قبل الطلب وللرد اللي يجي بلا usage */
export const guess = (s) => Math.ceil(s.length / 2);
export const LIMITS = { perMember: 25, day: 8000, preview: 2000, parts: 60, chars: 8000, ask: 600, wait: 45000 };
/** أكثر شي يكتبه في كل مهمة */
export const room = (task, parts, english) => Math.min(1800, 200 + Math.ceil(parts.reduce((n, p) => n + (p.lock ? 0 : p.text.length), 0) * (english && task !== 'en' ? 0.9 : 0.6)) + (task === 'ask' ? 300 : 0));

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
const key = (w) => bare(w).toLowerCase();
/** كم حرف يفرق بين كلمتين (زيادة، نقص، تبديل، حرفين مقلوبين) */
function apart(a, b) { const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) { d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] !== b[j - 1])); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1); } return d[a.length][b.length]; }
// كلام العضو بلهجته صحيح مثل ما هو. التصحيح ما يقلبه فصحى حتى لو الفرق حرف
const DIALECT = new Set('اللي الي وش ايش ليش وين مين كيفك شي شوي زي مو مب موب عشان علشان لين الحين الان هذي هاذي هالشي كذا كذه ابي ابغي تبي تبغي يبي نبي ودك ودي بس كمان برضو حق حقت حقنا حقكم يعني مره وايد كثير اكثر لسا توه توها ماعاد معاد فيه مافي راح بتلقي بتلقون جاي جايه'.split(' '));
/** نفس الكلمة وإملاؤها تصحّح؟ «المدينه» و«المدينة» إيه، و«تلقاها» و«تجدها» لا */
function spelled(a, b) { const x = key(a), y = key(b); if (x === y) return true; if (DIALECT.has(x) || (x[0] !== 'ا' && y === x.slice(1)) || (y[0] !== 'ا' && x === y.slice(1)) || (x[0] === 'ب' && y === 'س' + x.slice(1)) || (/^هال/.test(x) && !/^هال/.test(y))) return false; if (x.replace(/ء/g, '') === y.replace(/ء/g, '')) return x.length > 2; const n = Math.max(x.length, y.length); return n > 3 && apart(x, y) <= (n > 7 ? 2 : 1); }
/** كلامه هو بالتصحيحات الإملائية بس: اللي بدّله أو زاده أو حذفه النموذج يرجع مثل ما كان. الترقيم من المصحّح */
export function spellOnly(was, now) {
  const cut = (s) => [...s.matchAll(/[\p{L}\p{M}\p{N}\u0640]+/gu)].map((m) => ({ w: m[0], i: m.index, end: m.index + m[0].length })), A = cut(was), B = cut(now), cost = Array.from({ length: A.length + 1 }, () => Array(B.length + 1).fill(Infinity)), from = cost.map((r) => r.map(() => null)); cost[0][0] = 0;
  const glue = (l, i, n) => l.slice(i, i + n).map((x) => x.w).join('');
  for (let i = 0; i <= A.length; i++) for (let j = 0; j <= B.length; j++) { const c = cost[i][j]; if (c === Infinity) continue; const to = (di, dj, v, how) => { if (i + di <= A.length && j + dj <= B.length && c + v < cost[i + di][j + dj]) { cost[i + di][j + dj] = c + v; from[i + di][j + dj] = [di, dj, how]; } };
    if (i < A.length && j < B.length) { to(1, 1, A[i].w === B[j].w ? 0 : spelled(A[i].w, B[j].w) ? 0.3 : 1.6, spelled(A[i].w, B[j].w) ? 'new' : 'old'); for (const [di, dj] of [[1, 2], [2, 1], [1, 3], [3, 1], [2, 2], [2, 3], [3, 2]]) if (i + di <= A.length && j + dj <= B.length && key(glue(A, i, di)) === key(glue(B, j, dj))) to(di, dj, 0.4, 'new'); } // «ان شاءالله» و«إن شاء الله»
    if (i && i < A.length && A[i - 1].w === A[i].w) to(1, 0, 0.9, 'cut'); else to(1, 0, 1, 'keep'); to(0, 1, 1, 'drop'); }
  const path = []; for (let i = A.length, j = B.length; i || j;) { const f = from[i][j]; path.unshift([i - f[0], j - f[1], ...f]); i -= f[0]; j -= f[1]; }
  let out = '', lost = false; const gap = (j) => now.slice(j ? B[j - 1].end : 0, B[j]?.i ?? now.length); // الفاصل قبل الكلمة j من كلام المصحّح
  for (const [i, j, di, dj, how] of path) {
    if (how === 'drop') { const g = gap(j).match(/[،.؛:!؟]/)?.[0]; if (g && out && !/[،.؛:!؟]\s*$/.test(out)) out = out.trimEnd() + g; lost = true; continue; }
    if (how === 'cut') continue; if (how === 'keep') { out += (out && !/\s$/.test(out) ? ' ' : '') + was.slice(A[i].i, A[i].end); continue; }
    const g = lost ? gap(j).replace(/[^\s،.؛:!؟«»"]/g, '') || ' ' : gap(j); lost = false; out += out && !g && !/\s$/.test(out) ? ' ' : g; out += how === 'new' ? now.slice(B[j].i, B[j + dj - 1].end) : was.slice(A[i].i, A[i + di - 1].end);
  }
  const end = gap(B.length); return (out + (/^[\s.،؛:!؟»")…]*$/.test(end) ? end : was.slice(A.at(-1)?.end ?? was.length))).replace(/[ \t]{2,}/g, ' ').replace(/ +([،,.؛:!؟])/g, '$1').trim();
}
/** علامات مربع النسخ ما توصل العضو في أي خانة */
const bareOf = (v) => (typeof v === 'string' ? v.replace(/`{3,}[a-z]*/gi, '').trim() : Array.isArray(v) ? v.map(bareOf) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, bareOf(x)])) : v);
const TAG = (w) => new RegExp(`^[^\\p{L}\\p{N}\\[]*\\[\\s*${w}\\s*[:：-]?\\s*([0-9٠-٩]{1,3}(?:\\.[0-9٠-٩]{1,3})?)?\\s*\\]\\s*(?:\\[\\s*([0-9٠-٩.]{1,7})\\s*\\])?\\s*[:：-]?\\s*(.*)$`, 'u');
const SHAPE = /^[^\p{L}\p{N}[]*\[\s*شكل\s*(?:(?:ال)?جزء\s*)?(القسم|الشريحة|الخلفية|الصور[ةه]?|[0-9٠-٩]{1,3}(?:\.[0-9٠-٩]{1,3})?)\s*\]\s*[:：-]?\s*(.+)$/u, ASK = TAG('سؤال'), DOUBT = TAG('شك'), NONE = /^[^\p{L}\p{N}[]*\[\s*ما لقيت[^\]]*\]/u;
const KINDS = 'عنوان الصفحة|عنوان|نص|رابط|زر|بند|سؤال|وصف صورة', LABEL = new RegExp(`\\s*[(\\[]\\s*(?:${KINDS}|title|heading|text|button|link|question|item)\\s*[)\\]]\\s*[:：]?\\s*`, 'giu'), PART = /(?:(?:ال|هال|لل)?جزء\s*(?:رقم\s*)?)?\[\s*([0-9٠-٩]{1,3}(?:\.[0-9٠-٩]{1,3})?)\s*\]|(?:ال|هال)?جزء\s+(?:رقم\s*)?([0-9٠-٩]{1,3})(?![0-9٠-٩])/gu;
const short = (s) => { const w = s.split(/\s+/); return `«${w.slice(0, 5).join(' ')}${w.length > 5 ? '…' : ''}»`; };
/** كلام يوصل العضو: بلا نوع الجزء ولا رقمه، ومكان الرقم أول كلمات الجزء */
const human = (s, parts) => s.replace(LABEL, ' ').replace(PART, (_, a, b) => { const p = parts.find((x) => x.n === west(a ?? b)); return p ? short(p.text) : ''; }).replace(/ {2,}/g, ' ').replace(/ +([،,.؛:!؟])/g, '$1').trim();
/**
 * الرد بعد ما ينقرا بـreadReply: { edits, order, add, left } بنفس شكلها، ومعها
 * ask سؤاله لو ناقصته معلومة، وnotes:[{n,text}] اللي شك فيه، وnone لو قال ما لقيت.
 * النموذج الصغير ممكن يخترع مهما قلنا له، فاللي ينعرف بالعد نمسكه هنا: رقم أو رابط ما هو في كلامه ولا طلبه، واختصار ما اختصر، وإنجليزي ما طلبه، وجزء ما يقصده (only)، وتصحيح بدّل كلمة بكلمة.
 */
export function readAi(raw, parts, task, known, { english = task === 'en', only = null, sections = 0, look } = {}) { // sections: كم قسم يتحرك. look: صور الشريحة وخلفيتها
  const styles = [];
  const out = { ask: null, notes: [], none: false }, rest = [], n = (x) => { const k = x && west(x); return k && parts.some((p) => p.n === k) ? k : null; };
  const note = (k, x) => { const s = human(x.replace(/`+|\*\*/g, ''), parts).slice(0, 400); if (s) out.notes.push({ n: k, text: s }); };
  for (const l of raw.split(/\n/)) {
    let m; if (NONE.test(l)) { out.none = true; continue; }
    if ((m = l.match(ASK))) { out.ask ??= human(m[3], parts).replace(/^تمام[،,.! ]*/, '').slice(0, 400) || null; continue; }
    if ((m = l.match(DOUBT))) { note(n(m[1] ?? m[2]), m[3]); continue; }
    if (look && task === 'ask' && (m = l.match(SHAPE))) { // نفس فهم كلام العضو، فما تمر قيمة ما نعرفها
      const k = west(m[1]), p = parts.find((x) => x.n === k && !x.lock), said = m[2].replace(/`+/g, ''), got = /^[0-9]/.test(k) ? p && (!only || k === only) && lookOf(said, { parts: [p], here: k }) : /^الصور/.test(k) ? lookOf(/صور/.test(said) ? said : `الصورة ${said}`, look) : lookOf(/خلفي/.test(said) ? said : `الخلفية ${said}`, look); for (const s of got?.choose ? [] : got?.styles ?? []) { if (!styles.some((x) => x.n === s.n)) styles.push(s); } for (const x of got?.notes ?? []) out.notes.push({ n: null, text: x }); continue;
    }
    rest.push(l);
  }
  const r = readReply(rest.join('\n'), parts); let { edits, left, order, add } = r;
  const has = new Set([...known, ...parts.map((p) => p.text)].flatMap((s) => [...numbers(s), ...links(s)])), strange = (s) => [...new Set([...numbers(s), ...links(s)].filter((x) => !has.has(x)))];
  edits = edits.flatMap((e) => {
    const p = parts.find((x) => x.n === e.n), off = (why, v) => { left.push({ n: e.n, why, ...(v && { v }) }); return []; }; if (only && e.n !== only) return [];
    if (p.text.includes('\n') && !p.text.includes(' / ')) for (const k of ['now', 'en']) if (e[k]) e[k] = e[k].replace(/ ?\/ /g, '\n');
    if (!english) delete e.en; else if (/[\u0621-\u064a]/.test(p.text) && !/[\u0621-\u064a]/.test(e.now)) { e.en ??= e.now; e.now = p.text; } // كتب الإنجليزي مكان العربي
    for (const k of ['now', 'en']) if (e[k] && !p.text.match(LABEL)) e[k] = e[k].replace(LABEL, (x) => (/^\s/.test(x) ? ' ' : '')).trim(); // نوع الجزء مو من كلامه
    const v = strange(`${e.now} ${e.en ?? ''}`); if (task !== 'ask' && v.length) return off('number', v);
    if (task === 'fix') { if (kept(p.text, e.now) < 0.6) return off('much'); e.now = spellOnly(p.text, e.now); }
    if (task === 'short' && wordCount(e.now) >= wordCount(p.text)) return off('long'); if (!e.now || (e.now === p.text && !e.en)) return off('same');
    return [{ ...e, ...(v.length && { doubt: v }) }];
  });
  if (task !== 'ask') { order = null; add = []; } else add = add.map((a) => { const v = strange([a.title, a.body, ...(a.items ?? []).flatMap(Object.values)].join(' ')); return v.length ? { ...a, doubt: v } : a; });
  if (order) { const full = [...new Set(order.filter((x) => x > 0 && x <= sections))]; full.push(...Array.from({ length: sections }, (_, i) => i + 1).filter((x) => !full.includes(x))); order = full.some((x, i) => x !== i + 1) ? full : (left.push({ n: null, why: 'place' }), null); } // نفس الترتيب الحالي ما ينعرض
  if (styles.length) {
    if (!look.words) edits = []; // طلب شكل: الكلام يبقى مثل ما هو
    const say = (x, p) => { x.say = sayLook('text', `${p.label === 'زر' ? 'الزر ' : ''}${short(p.text)}`, x.now, p.st); };
    if (!look.small) for (const x of styles) { const p = parts.find((y) => y.n === x.n); if (p && x.now.s < (p.st?.s ?? 100)) { delete x.now.s; delete x.was.s; say(x, p); } } // ما طلب تصغير، والكلام الأصغر أصعب
    let gone = false; for (const x of styles) if (x.now.off || x.now.o) { gone = true; delete x.now.off; delete x.now.o; const p = parts.find((y) => y.n === x.n); if (p) say(x, p); } // الشيل والنقل ما يقررهم النموذج: يا نفهمهم حنا أو يضغط على اللي يقصده
    styles.splice(0, 99, ...styles.filter((x) => Object.keys(x.now).length)); if (gone) out.notes.push({ n: null, text: 'للشيل والنقل: اضغط على اللي تقصده نفسه، ثم قلها مرة ثانية.' }); else if (!styles.length) out.notes.push({ n: null, text: 'ما لقيت شي يفرق في شكلها. قل لي وش تبي يتغيّر: اللون أو الحجم أو الصورة.' });
    const g = styles.find((x) => x.n === 'b')?.now.bg ?? look.bg; if (g) for (const x of styles) { const p = x.now.c && parts.find((y) => y.n === x.n); if (!p) continue; const v = readable(x.now.c, hexOf(g, false, true), /^عنوان/.test(p.label)); if (!v.ok) { x.now.c = v.best; say(x, p); } } // لون ما ينقرا على الخلفية: أقرب لون ينقرا
  }
  if (out.ask) { edits = []; order = null; add = []; styles.length = 0; } // ناقصته معلومة: السؤال قبل أي كتابة
  return bareOf({ edits, order, add, left, styles, ...out });
}

const twin = (a, b) => list(a).join(' ') === list(b).join(' ');
/** وش ما نفّذه: أجزاء ما قصّرها، أو رجّع نفس الكلام وهو طلب تغيير. فاضي = نفّذ */
export function missed(out, parts, task, goal, english) {
  if (out.ask || !['ask', 'short'].includes(task)) return []; const at = (n) => out.edits.find((e) => e.n === n), was = (n) => parts.find((p) => p.n === n).text;
  if (goal) return Object.keys(goal).filter((n) => { const e = at(n); return !e || twin(e.now, was(n)) || wordCount(e.now) > goal[n].max; });
  return !english && !out.order && !out.add.length && !out.styles.length && (out.edits.length ? out.edits.every((e) => twin(e.now, was(e.n))) : out.left.some((x) => x.why === 'same') || !(out.none || out.notes.length || out.left.length)) ? ['*'] : []; // ومثله رد ما فيه شي ينقرا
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

// ---------- «وش ناقصها؟»: كله من البيانات، بلا نموذج، فما يقول عن شي موجود إنه ناقص ----------
const VAGUE = /^(?:اضغط(?: هنا)?|هنا|من هنا|المزيد|رابط|الرابط|زر|اقرا|click|link|more)$/u, NEED = { date: 'متى', time: 'الساعة كم', place: 'وين' };
/**
 * { parts, files:[{file, fields:[{path,label,type,v}]}], noEn:Set, needs:[نص], asks:[{q,find}], today:'2027-01-02', label: اسم الشريحة } → notes:[{n, text:'المعيار: الجملة'}]. الأهم أول
 */
export function lacks({ parts, files = [], noEn, needs = [], asks = [], today, label }) {
  const out = [], add = (n, text) => out.push({ n, text }), f = (s) => fold(s).t, seen = new Map(), names = [label, ...parts.filter((p) => /^عنوان/.test(p.label)).map((p) => p.text)].filter((x) => x && f(x).length > 2).map(f);
  for (const t of needs) if (names.some((x) => f(t).includes(x))) add(null, `المطلوب منكم: ${t}`);
  for (const p of parts) { const g = p.text.match(/\[(?=[^\]\n]*\p{L})[^\]\n]{1,60}\]/u)?.[0]; if (g) add(p.n, `المحتوى: ${g} ينتظر الكلام الحقيقي.`); else if (/\(مثال\)/.test(p.text)) add(p.n, 'المحتوى: مكتوب عليها «مثال»، وتحتاج الكلام الحقيقي.'); }
  for (const { file, fields } of files) {
    const v = (k) => fields.find((x) => x.path === k)?.v, name = v('title') ?? v('name') ?? '', day = String(v('endDate') || v('date') || '').slice(0, 10), past = day && day < today, who = files.length > 1 && name ? ` في ${short(name)}` : '', on = parts.find((p) => name && f(p.text) === f(name))?.n ?? null;
    if (!file.startsWith('events/')) continue; if (v('registrationOpen') === true && past) add(on, `المحتوى: التسجيل مفتوح${who} ويومها راح (${dayOf(day)}).`);
    for (const [k, q] of Object.entries(NEED)) if (fields.some((x) => x.path === k) && !v(k) && (!past || k === 'place')) add(on, `المحتوى: ما انكتب ${q}${who}.`); if (day && !past && v('registrationOpen') === true && !v('registerUrl')) add(on, `الأزرار: التسجيل مفتوح${who} بلا رابط.`);
  }
  for (const x of asks) add(parts.find((p) => x.find && f(p.text).includes(f(x.find)))?.n ?? null, `سؤال ينتظرك: ${x.q}`);
  for (const p of parts) { const k = f(p.text), c = wordCount(p.text); if (noEn?.has(p.text.replace(/\s+/g, ' ').trim())) add(p.n, 'الإنجليزي: هذا الكلام ما له إنجليزي محدّث. اضغط عليه، ثم «الإنجليزي».'); if (c > 45) add(p.n, `الوضوح: فقرة طويلة، ${c} كلمة. جرّب «اختصرها».`); if (/زر|رابط/.test(p.label) && VAGUE.test(k)) add(p.n, 'الأزرار: اكتب وين يودّي الزر.'); if (c > 5 && seen.has(k)) add(p.n, 'الترتيب: نفس الجملة مكتوبة مرتين في الشريحة.'); seen.set(k, p.n); }
  return out.slice(0, 40);
}
