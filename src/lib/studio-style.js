// «الشكل»: لون وخط وحجم وعرض ومحاذاة للكلام، وخلفية للقسم، وتعتيم وأخضر وإضاءة للصورة.
// ملف واحد لصفحة الشغل والخادم والنشر، وكله دوال صافية: القيم وأسماؤها، والفحص، والتباين، والأصناف ومتغيراتها.
// القيم من الجداول تحت بس: لا خاصية CSS حرة ولا نص حر. ولا يستورد شي من الصفحة ولا من node.

// ---------- الجداول ----------
/** light وdark: لونه ككلام في الوضعين. bg: لونه كخلفية قسم [فاتح، داكن]. also: أسماء ثانية يقولها العضو. القيم من global.css */
export const COLORS = [
  { k: 'white', name: 'أبيض', light: '#FFFFFF', dark: '#FFFFFF', bg: ['#FFFFFF', '#193326'], also: ['بيضاء', 'بيضا', 'white'] },
  { k: 'ink', name: 'أسود النادي', light: '#12261B', dark: '#EAF2EC', bg: ['#12261B', '#0D2318'], also: ['أسود', 'سوداء', 'سودا', 'black'] },
  { k: 'muted', name: 'رمادي', light: '#3D5548', dark: '#B8CEC0', bg: ['#3D5548', '#31523F'], also: ['رمادية', 'رصاصي', 'سكني', 'gray', 'grey'] },
  { k: 'emerald', name: 'أخضر غامق', light: '#055934', dark: '#99DCAF', bg: ['#055934', '#055934'], also: ['أخضر داكن', 'خضراء غامقة', 'زمردي', 'زيتي', 'dark green'] },
  { k: 'green', name: 'أخضر النادي', light: '#017F55', dark: '#6ECF8B', bg: ['#017F55', '#01704B'], also: ['أخضر', 'خضراء', 'خضرا', 'green'] },
  { k: 'vivid', name: 'أخضر فاتح', light: '#208D44', dark: '#7FD898', bg: ['#208D44', '#1C7C3C'], also: ['خضراء فاتحة', 'light green'] },
  { k: 'citrus', name: 'ليموني', light: '#86C242', dark: '#86C242', bg: ['#86C242', '#86C242'], also: ['ليمونية', 'ليمون', 'لايم', 'فسفوري', 'lime'] },
  { k: 'pastel', name: 'أخضر باهت', light: '#D3E6BE', dark: '#D3E6BE', bg: ['#D3E6BE', '#31523F'], also: ['باهت', 'فستقي'] },
  { k: 'mint', name: 'نعناعي', light: '#E8F3DE', dark: '#E8F3DE', bg: ['#E8F3DE', '#294837'], also: ['نعناعية', 'نعناع', 'mint'] },
  { k: 'paper', name: 'ورقي', light: '#F7FAF3', dark: '#F7FAF3', bg: ['#F7FAF3', '#142B1F'], also: ['ورقية', 'أوف وايت', 'سكري', 'كريمي'] },
  { k: 'slate', name: 'رمادي مخضر', light: '#2C5444', dark: '#A9C7B8', bg: ['#2C5444', '#2C5444'], also: ['أخضر رمادي'] },
  { k: 'teal', name: 'أزرق النادي', light: '#0A353E', dark: '#8CC4D1', bg: ['#0A353E', '#0A353E'], also: ['أزرق', 'زرقاء', 'زرقا', 'كحلي', 'blue'] },
  { k: 'down', name: 'أحمر', light: '#B8372A', dark: '#FFA79C', bg: ['#B8372A', '#9C2F24'], also: ['حمراء', 'حمرا', 'red'] },
];
export const FONTS = [
  { k: 'din', name: 'خط النادي', family: 'var(--text)', also: ['خط الموقع', 'الخط العادي', 'دين', 'din'] },
  { k: 'hand', name: 'الحرف اليدوية', family: 'var(--display)', also: ['الحرف اليدوي', 'حرف يدوي', 'خط اليد', 'اليدوي', 'يدوي', 'handicrafts'] },
  { k: 'mont', name: 'مونتسيرات', family: 'var(--latin)', also: ['الخط الإنجليزي', 'خط الأرقام', 'montserrat'] },
];
export const WEIGHTS = [{ k: 'reg', name: 'عادي', v: 400, also: ['خفيف', 'رفيع', 'نحيف'] }, { k: 'med', name: 'متوسط', v: 500, also: ['وسط'] }, { k: 'bold', name: 'عريض', v: 700, also: ['ثقيل', 'بولد', 'سميك', 'bold'] }];
export const ALIGNS = [{ k: 'start', name: 'أول السطر', also: ['البداية'] }, { k: 'center', name: 'الوسط', also: ['بالوسط', 'بالنص', 'المنتصف'] }, { k: 'end', name: 'آخر السطر', also: ['النهاية'] }];
/** الحجم s: نسبة حرة بالمية من حجمه الأصلي (100 = الأصل) مثل البوربوينت، ونفسها على كل جهاز. الطرفين حماية تقنية بس.
    الكلام يلتف، والصورة توقف عند طرف الشاشة، وما يطلع عرض زايد */
export const SCALE = { min: 10, max: 1000 };
export const RANGES = { dim: [0, 100], tint: [0, 100], lit: [0, 300] };
/** d: لون الكلام في الداكن (مفتاح أو لون)، تحسبه الصفحة من خلفيته بـdarkFor وترسله مع c. العضو ما يشوفه */
export const KEYS = { text: ['c', 'd', 'bg', 'f', 's', 'w', 'a', 'o', 'off'], image: ['dim', 'tint', 'lit', 's', 'a', 'o', 'off'], card: ['bg', 's', 'a', 'o', 'off'], block: ['bg', 's', 'a'] }; // bg للزر بس. o: كم ينتقل بين إخوانه من مكانه الأصلي، وoff: انشال
export const LABEL = { c: 'اللون', f: 'الخط', s: 'الحجم', w: 'العرض', a: 'المحاذاة', bg: 'لون الخلفية', dim: 'التعتيم', tint: 'الأخضر', lit: 'الإضاءة', o: 'المكان', off: 'انشال' };
const of = (list, k) => list.find((x) => x.k === k), HEX = /^#[0-9a-f]{6}$/i;

// ---------- الفحص والدمج ----------
/** نوع المكان من aid: 'text' أو 'image' أو 'card' أو 'block'، أو null. كلمة ولي العهد ما لها شكل أبدًا (AGENTS.md، قاعدة 9) */
export function kindOf(aid) {
  const s = String(aid ?? ''); if (/^[bt]:[^:]+:leader(:|$)/.test(s) || /^y:about\/index\.yaml#leader\b/.test(s)) return null;
  return /^b:/.test(s) ? 'block' : /^c:/.test(s) ? 'card' : /^i:/.test(s) ? 'image' : /^t:/.test(s) ? 'text' : /^y:/.test(s) ? (/[#.](image|wide|photo|logo)$/.test(s) ? 'image' : 'text') : null;
}
const color = (v) => (typeof v === 'string' ? (of(COLORS, v) ? v : HEX.test(v) ? v.toUpperCase() : undefined) : undefined), one = (list) => (v) => of(list, v)?.k;
const OK = { c: color, d: color, bg: color, f: one(FONTS), w: one(WEIGHTS), a: one(ALIGNS), s: (v) => (Number.isInteger(v) && v >= SCALE.min && v <= SCALE.max ? (v === 100 ? null : v) : undefined), o: (v) => (Number.isInteger(v) && v && Math.abs(v) <= 99 ? v : undefined), off: (v) => (v === 1 ? 1 : undefined), ...Object.fromEntries(Object.entries(RANGES).map(([k, [lo, hi]]) => [k, (v) => (typeof v === 'number' && v >= lo && v <= hi ? Math.round(v) : undefined)])) };
/** أول مفتاح غلط في القيمة، أو '' لو كلها سليمة */
export function wrong(kind, now) { if (!Object.hasOwn(KEYS, kind) || !now || typeof now !== 'object' || Array.isArray(now)) return 'now'; return Object.keys(now).find((k) => !KEYS[kind].includes(k) || (now[k] !== null && OK[k](now[k], kind) === undefined)) ?? ''; }
/** كائن نظيف بمفاتيح النوع وبترتيبها، أو null لو فيه غلط أو فاضي. null لمفتاح: يرجع لأصله */
export function clean(kind, now) { if (wrong(kind, now)) return null; const l = KEYS[kind].filter((k) => k in now).map((k) => [k, now[k] === null ? null : OK[k](now[k], kind)]); return l.length ? Object.fromEntries(l) : null; }
/** now رقعة فوق اللي قبلها، مفتاح مفتاح. null كلها = رجوع كل شي. يرجّع القيمة الكاملة بلا null، أو null لو ما بقي شي */
export function merge(old, now) { if (!now) return null; const o = { ...old, ...now }; if ('c' in now && !('d' in now)) delete o.d; if (!o.c) delete o.d; const l = Object.entries(o).filter(([, v]) => v !== null && v !== undefined); return l.length ? Object.fromEntries(l) : null; }

// ---------- الألوان والتباين ----------
const rgb = (x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16)), hex = (a) => '#' + a.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('').toUpperCase();
/** مفتاح أو #rrggbb ← #RRGGBB. bg: كخلفية قسم */
export const hexOf = (v, dark = false, bg = false) => { const p = of(COLORS, v); return p ? (bg ? p.bg[+dark] : dark ? p.dark : p.light) : String(v).toUpperCase(); };
export const nameOfColor = (v) => of(COLORS, v)?.name ?? v;
const lum = (x) => rgb(x).map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
/** التباين بين لونين #rrggbb: من 1 إلى 21 */
export const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
export const isDark = (x) => contrast(x, '#FFFFFF') > contrast(x, '#000000');
const mix = (a, b, t) => hex(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * t)), far = (a, b) => rgb(a).reduce((s, v, i) => s + (v - rgb(b)[i]) ** 2, 0);
/** نفس اللون، أفتح أو أغمق لين ينقرا */
const pull = (x, ground, min = 4.5) => { if (contrast(x, ground) >= min) return x; const to = isDark(ground) ? '#FFFFFF' : '#000000'; for (let t = .05; t < 1; t += .05) { const y = mix(x, to, t); if (contrast(y, ground) >= min) return y; } return to; };
/** ينقرا fg (مفتاح أو لون) على bg (#rrggbb)؟ { ok, ratio, best } وbest مفتاح أقرب لون من اللوحة ينقرا. big: عنوان كبير (24 بكسل، أو 19 عريض) */
export function readable(fg, bg, big = false, dark = false) {
  const min = big ? 3 : 4.5, x = hexOf(fg, dark), ratio = contrast(x, bg), l = COLORS.map((p) => [p.k, hexOf(p.k, dark)]).filter(([k, v]) => k !== 'down' && contrast(v, bg) >= min).sort((a, b) => far(a[1], x) - far(b[1], x));
  return { ok: ratio >= min, ratio, best: l[0]?.[0] ?? (isDark(bg) ? 'white' : 'ink') };
}
/** لون الكلام في الداكن على خلفيته هناك (#rrggbb): مقابله لو ينقرا، وإلا لونه نفسه، وإلا درجة منه. ينرسل في d */
export function darkFor(c, bg, big = false) { const min = big ? 3 : 4.5, a = hexOf(c, true), b = hexOf(c); return [a, b].find((x) => contrast(x, bg) >= min) ?? pull(a, bg, min); }

// ---------- الكلام المكتوب ----------
export const plain = (s) => ` ${String(s ?? '').toLowerCase().replace(/[\u064b-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[^\p{L}\p{N}#]+/gu, ' ').trim()} `;
const said = (list) => list.flatMap((p) => [p.name, ...p.also].map((w) => [new RegExp(`[ ](?:و|ب|ل|لل|ال|بال|وال)?${plain(w).trim().split(' ').map((x) => x.replace(/^ال(?=.{3})/, '(?:ال)?')).join(' (?:ال)?')}[ ]`), p.k, w.length])).sort((a, b) => b[2] - a[2]);
const COLOR_SAID = said(COLORS), FONT_SAID = said(FONTS), find = (t, l) => { const s = plain(t); return l.find(([re]) => re.test(s))?.[1] ?? null; };
/** اللون في كلامه: مفتاحه أو #RRGGBB، وإلا null. الأطول أول: «أخضر غامق» قبل «أخضر» */
export const findColor = (t) => String(t).match(/#[0-9a-f]{6}\b/i)?.[0].toUpperCase() ?? find(t, COLOR_SAID);
export const findFont = (t) => find(t, FONT_SAID);
/** للعضو: [{ k, label, value, dot? }] لكل مفتاح تغيّر. null = «مثل الأصل» */
export const say = (now) => Object.entries(now ?? {}).filter(([k]) => k !== 'd').map(([k, v]) => ({ k, label: LABEL[k], value: v === null ? (k === 'off' ? 'رجع' : 'مثل الأصل') : k === 'off' ? 'من الصفحة' : k === 'o' ? `${v < 0 ? 'فوق' : 'تحت'} ${v * v === 1 ? 'خطوة' : v * v === 4 ? 'خطوتين' : `${Math.abs(v)} خطوات`}` : k === 'c' || k === 'bg' ? nameOfColor(v) : k === 'f' ? of(FONTS, v).name : k === 'w' ? of(WEIGHTS, v).name : k === 'a' ? of(ALIGNS, v).name : k === 's' ? `${v}%` : `${v}%`, ...((k === 'c' || k === 'bg') && v && { dot: hexOf(v, false, k === 'bg') }) }));

// ---------- وين ينحط الصنف ----------
// T: نفس قارئ الشجرة في studio-walk.js { kids, tag, attr, up }
const INLINE = /^(a|abbr|b|bdi|em|i|label|mark|small|span|strong|sub|sup|time|u)$/;
const is = (n, c, T) => (' ' + (T.attr(n, 'class') ?? '') + ' ').includes(` ${c} `), inIt = (n, c, T) => { for (let e = T.up(n); e; e = T.up(e)) if (is(e, c, T)) return e; return null; };
const deep = (n, f, T, d = 5) => { for (const k of d ? T.kids(n) : []) { if (!T.tag(k)) continue; const x = f(k) ? k : deep(k, f, T, d - 1); if (x) return x; } return null; };
// الصور اللي التصميم يحط فوقها شي (انقاست في كل الصفحات). at: العنصر اللي ينحط عليه الصنف، as: صنف الطبقة، now: شكلها الحين.
//   veil: ستارة الرئيسية فوق الفيديو والصورة · head: أول الصفحة، تذوب في الأخضر من تحت · duo: ومعه لون أخضر فوقها · gray: رمادية من التصميم
const FRAMES = [
  { as: 'veil', now: { dim: 45 }, at: (n, T) => inIt(n, 'lx-hero', T) && inIt(n, 'lx-pin', T) },
  { as: 'duo', now: { dim: 40, tint: 100 }, at: (n, T) => inIt(n, 'tint', T) && inIt(n, 'lx-ahero', T) && inIt(n, 'pic', T) },
  { as: 'head', now: { dim: 40 }, at: (n, T) => inIt(n, 'lx-ahero', T) && n },
  { as: 'gray', now: { dim: 30, gray: 1 }, at: (n, T) => inIt(n, 'lx-film', T) && inIt(n, 'reel', T) && n },
  { as: 'gray', now: { gray: 1 }, at: (n, T) => inIt(n, 'lx-people', T) && !inIt(n, 'lx-board', T) && inIt(n, 'ph', T) && n },
  { as: 'clip', now: {}, at: (n, T) => { const u = T.up(n); return u && T.kids(u).some((k) => T.tag(k) === 'video' && is(k, 'clip', T)) && u; } }, // فوقها مقطع قصير: ياخذ نفس الشكل
];
const frame = (el, T) => { for (const f of FRAMES) { const at = f.at(el, T); if (at) return { ...f, at }; } return null; };
const PANELS = ['sp-p', 'tc', 'grow']; // قسم كله لوح واحد: الخلفية للّوح نفسه
/** العنصر اللي تنحط عليه أصناف look. el: عنصر الكلام، أو img، أو [data-sb]. kind 'align': الصندوق اللي يتحاذى الكلام داخله (له صنف align لحاله) */
export function hostOf(el, T, kind = 'text') {
  if (kind === 'image') return frame(el, T)?.at ?? el; if (kind === 'box') return boxOf(el, T).at; if (kind === 'card') return el; if (kind === 'block') return deep(el, (k) => PANELS.some((c) => is(k, c, T)), T) ?? el;
  const b = buttonOf(el, T); if (kind !== 'align') return b ?? whole(el, T); let e = b ? T.up(b) : el; while (INLINE.test(T.tag(e)) && T.up(e)) e = T.up(e); return e;
}
/** كلمة داخل فقرة: الفقرة كلها. ورابط وسط سطر يبقى لحاله */
const whole = (el, T) => { let e = el; while (INLINE.test(T.tag(e)) && T.tag(e) !== 'a' && T.up(e) && bare(T.up(e), T)) e = T.up(e); return e; };
// انقاست في كل الصفحات: اللي له خلفية أو إطار، والروابط اللي شكلها زر (LINKS). وأزرار البطاقات الكبيرة مو أزرار
const LINKS = ['lx-more', 'nw-go', 'hm-go', 'cmp-go', 'hero-go', 'evlink'], BTN = new RegExp(`(^|\\s)(btn|notify|board-btn|mkt-b|sp-b|rd-dl|${LINKS.join('|')})(\\s|$)`), NOT = /(^|\s)(lx-pc|lx-fl|lx-mc|tc-m|rd-z)(\s|$)/;
/** الزر اللي داخله الكلام، أو null. رابط وسط سطر مو زر */
export function buttonOf(el, T) { for (let e = el, i = 0; e && i < 4; e = T.up(e), i++) { const c = T.attr(e, 'class') ?? ''; if (NOT.test(c) || T.attr(e, 'data-sc') !== null) return null; if (T.tag(e) === 'button' || (T.tag(e) === 'a' && (BTN.test(c) || (T.up(e) && is(T.up(e), 'ml-b', T))))) return e; if (!INLINE.test(T.tag(e))) return null; } return null; }

// ---------- شيله، وفوق وتحت ----------
const SHOW = (k, T) => T.tag(k) && !/^(svg|i|script|style|template|canvas|noscript|video|dialog|link|br|wbr|hr)$/.test(T.tag(k)) && T.attr(k, 'aria-hidden') !== 'true' && !is(k, 'vh', T);
const SHUT = /^(leader|nav|dock|foot|jump|people)$/, bare = (n, T) => T.kids(n).some((k) => !T.tag(k) && /\S/.test(T.text(k) ?? ''));
function* line(n, T) { for (let e = n; e; e = T.up(e)) yield e; }
/**
 * القطعة اللي تنشال أو تنتقل لما يضغط على كلام أو زر أو صورة أو بطاقة. لو هي لحالها داخل صندوق، نطلع للصندوق اللي له إخوان، داخل نفس القسم ونفس البطاقة:
 * { el, off: ينشال؟, list: إخوانها اللي تتبدل معهم بترتيبهم (وهي منهم، وفاضية لو ما تنتقل), i: رقمها بينهم, why, btn: زر؟, size: يتغيّر حجمه؟, grow: يكبر؟ }
 * why لو ما تنتقل: 'h1' عنوان الصفحة · 'fixed' مكان ثابت (ولي العهد، القائمة، التذييل، التبويبات، النماذج، الجداول) · 'list' بطاقة في قائمة: تنتقل وتنشال بطريقة البطاقات · 'block' بطاقة هي نفسها قسم: بطريقة الأقسام · 'alone' ما له إخوان
 */
export function pieceOf(el, T, kind = 'text') {
  const img = kind === 'image', btn = kind === 'text' ? buttonOf(el, T) : null, as = img ? frame(el, T)?.as : '', e0 = img ? hostOf(el, T, 'image') : hostOf(el, T, kind), b = img && boxOf(el, T);
  const out = { el: e0, off: false, list: [], i: -1, why: 'fixed', btn: !!btn, size: as !== 'veil', grow: !img || (as !== 'veil' && b.fit !== 'full') }, mark = (n) => ['data-sb', 'data-sc'].some((a) => T.attr(n, a) !== null), h1 = (n) => T.tag(n) === 'h1' || !!deep(n, (k) => T.tag(k) === 'h1', T);
  if ([...line(e0, T)].some((x) => T.tag(x) === 'h1') || h1(e0)) return { ...out, why: 'h1' };
  if (as === 'veil' || (btn && (T.attr(btn, 'role') === 'tab' || T.attr(btn, 'aria-controls') !== null)) || [...line(e0, T)].some((x) => /^(form|dialog|nav|table)$/.test(T.tag(x)) || SHUT.test(T.attr(x, 'data-sb') ?? ''))) return out;
  if (kind === 'card' && T.attr(e0, 'data-sb') !== null) return { ...out, why: 'block' }; if (kind === 'card' && T.attr(T.up(e0), 'data-sl') !== null) return { ...out, why: 'list' };
  let e = b && !as && b.fit !== 'panel' ? b.at : e0; const kids = (p) => T.kids(p).filter((k) => SHOW(k, T));
  for (let p = T.up(e); p && !/^(main|body)$/.test(T.tag(p)) && !mark(p) && (e === e0 || !mark(e)); p = T.up(e)) { if (!(/^d[td]$/.test(T.tag(e)) && T.tag(p) === 'div') && (bare(p, T) || kids(p).length !== 1)) break; e = p; }
  out.el = e; if (/^(d[td]|summary)$/.test(T.tag(e)) || (mark(e) && kind !== 'card')) return out; out.off = true; out.why = 'alone';
  const p = T.up(e), all = p && T.tag(p) !== 'main' && !bare(p, T) ? kids(p) : []; if (all.some((k) => k !== e && mark(k))) return out;
  const l = all.filter((k) => !h1(k)), i = l.indexOf(e); if (l.length > 1 && i >= 0) Object.assign(out, { list: l, i, why: '' }); return out;
}
// صندوق الصورة للحجم والمحاذاة { at, fit, r? }. الحجم نسبة من عرضها، ولين طرف الشاشة. fit: وش يصير لو كبرت:
//   crop وtall: مالية عرض بطاقتها، فتطول وينقص من جنبها (r مقاسها الحين) · flat: رأس الصفحة، عرضه الشاشة دايم · panel: عمودها جوّا اللوح يوسع والكلام جنبها يضيق
//   wide: توسع لين طرف الشاشة · full: واصلة أقصى عرضها (صفحات الأبحاث، وصور الركن المتراصة)
const RATIO = { ph: 4 / 5, im: 16 / 9, fr: 16 / 9, 'bk-cv': .707 };
function boxOf(el, T) {
  if (inIt(el, 'lx-ahero', T)) return { at: el, fit: 'flat', r: 2400 / 633 }; const u = T.up(el), c = u && Object.keys(RATIO).find((k) => is(u, k, T)), up = u && T.up(u); if (c) return { at: u, fit: 'crop', r: RATIO[c] };
  if (u && is(u, 'alb', T)) return { at: el, fit: 'crop', r: 4 / 3 }; if (u && T.tag(u) === 'figure' && up && T.up(up) && is(T.up(up), 'photos', T)) return { at: el, fit: 'crop', r: 16 / 9 };
  if (u && is(u, 'nw-t', T)) return { at: el, fit: 'tall' }; if (u && is(u, 'sp-i', T)) return { at: inIt(el, 'sp-p', T) ?? el, fit: 'panel' }; if (u && is(u, 'evzoom', T)) return { at: inIt(el, 'evpage', T) ?? el, fit: 'panel' };
  if (u && (is(u, 'rd-p', T) || inIt(el, 'sp-g', T) || inIt(el, 'reel', T))) return { at: el, fit: 'full' }; if (u && is(u, 'evreel', T)) return { at: u, fit: 'wide' };
  const w = +T.attr(el, 'width'), h = +T.attr(el, 'height'); return [...line(el, T)].some((e) => T.attr(e, 'data-sc') !== null) && w && h ? { at: el, fit: 'crop', r: w / h } : { at: el, fit: 'wide' };
}
/** الترتيب الجديد لإخوان عددهم n: moves = [[رقمه الأصلي, o], …]. يرجّع أرقامهم الأصلية بترتيبها الجديد. نفسه في البناء والمعاينة */
export function reorder(n, moves) { const l = Array.from({ length: n }, (_, i) => i); for (const [i, o] of [...moves].sort((a, b) => a[0] - b[0])) { const at = l.indexOf(i); if (at < 0) continue; l.splice(at, 1); l.splice(Math.min(l.length, Math.max(0, at + o)), 0, i); } return l; }
/** الأصل قبل أي تغيير، ويروح لـlook مثل ما هو. صورة: { dim, tint, lit, as, gray?, fit, r? } ومنه تبدأ الشرايط. كلام: { btn } */
export const baseOf = (el, T, kind = 'image') => { if (kind !== 'image') return { btn: !!buttonOf(el, T) }; const f = frame(el, T); const { r, fit } = boxOf(el, T); return { dim: 0, tint: 0, lit: 100, as: f?.as ?? '', ...f?.now, ...(r && { r }), fit }; };

// ---------- الأصناف ومتغيراتها ----------
/** ألوان القسم فوق خلفيته g: كلها تنقرا عليها */
function ground(g) {
  const d = isDark(g), up = (t) => { const c = mix(g, '#FFFFFF', t); return contrast(ink, c) >= 4.8 ? c : mix(g, '#000000', t); }, ink = pull(d ? '#EAF2EC' : '#12261B', g, 7), link = pull(d ? '#99DCAF' : '#017F55', g);
  return { b: g, i: ink, m: pull(d ? '#B8CEC0' : '#3D5548', g, 5), h: pull(d ? '#DCEFCB' : '#055934', g), l: link, x: pull(d ? '#86C242' : '#00754E', g), r: pull(d ? '#FFA79C' : '#B8372A', g), n: mix(g, ink, .32), k: up(d ? .08 : .72), p: up(d ? .13 : .45) };
}
/** now الكاملة (من merge) ← { cls, vars, align, box }. cls وvars على hostOf(el, T, kind)، وalign (لو فيه) صنف على hostOf(…, 'align')، وbox للصورة (حجمها ومحاذاتها) على hostOf(…, 'box'). base: من baseOf */
export function look(kind, now, base = {}) {
  const cls = [], vars = {}, box = { cls: [], vars: {} }; let align = ''; if (!now) return { cls, vars, align, box };
  const size = () => { cls.push('sx-s', now.s < 100 ? 'sx-sd' : 'sx-su'); vars['--sx-z'] = String(now.s / 100); };
  if (kind === 'text') {
    if (now.c) { cls.push('sx-c'); vars['--sx-c'] = hexOf(now.c); vars['--sx-cd'] = hexOf(now.d ?? now.c, true); }
    if (base.btn) cls.push('sx-bt');
    if (base.btn && now.bg) { cls.push('sx-bb'); if (!now.c) cls.push('sx-bq'); for (const d of [false, true]) { const g = hexOf(now.bg, d, true); vars[d ? '--sx-pd' : '--sx-p'] = g; if (!now.c) vars[d ? '--sx-qd' : '--sx-q'] = pull(isDark(g) ? '#FFFFFF' : '#03381F', g); } }
    if (now.f) cls.push('sx-f-' + now.f); if (now.s) size(); if (now.w) cls.push('sx-w-' + now.w); if (now.a) align = 'sx-a-' + now.a;
  } else if (kind === 'block' || kind === 'card') {
    if (now.s) { size(); cls.push('sx-x'); } if (now.a) cls.push('sx-a-' + now.a, 'sx-ab'); if (now.bg) { cls.push('sx-b'); if (kind === 'card') cls.push('sx-bk'); for (const [dark, pre] of [[false, '--sx-l-'], [true, '--sx-d-']]) for (const [k, v] of Object.entries(ground(hexOf(now.bg, dark, true)))) vars[pre + k] = v; }
  } else if (kind === 'image' && ['dim', 'tint', 'lit'].some((k) => now[k] !== undefined)) {
    const b = { dim: 0, tint: 0, lit: 100, as: '', ...base }, v = { ...b, ...now }, less = Math.min(1, b.dim ? v.dim / b.dim : 1), more = Math.max(0, (v.dim - b.dim) / (100 - b.dim)), num = (x) => String(+x.toFixed(3)), soft = b.as === 'gray' && b.dim; // الفيلم تعتيمه إضاءة أقل، مو طبقة
    cls.push('sx-i'); if (b.as) cls.push('sx-i-' + b.as); if (b.gray && now.tint === undefined) cls.push('sx-i-keep'); if (b.as && b.dim && !soft && v.dim < b.dim) cls.push('sx-i-low'); if (v.tint && b.as !== 'duo') cls.push('sx-i-tint');
    vars['--sx-br'] = num((soft ? (100 - v.dim) / 100 : b.as === 'veil' ? 1 : 1 - more) * (v.lit / 100)); vars['--sx-t'] = num(v.tint / 100); vars['--sx-v'] = num(less); vars['--sx-e'] = num(more);
  }
  if (kind === 'image') {
    const f = now.s && now.s / 100, put = (c, v) => { box.cls.push(c); Object.assign(box.vars, v); }, ratio = () => ({ '--sx-r': String(+(base.r / f).toFixed(3)), '--sx-f': String(f) });
    if (!f) { /* حجمها الأصلي */ } else if (base.fit === 'flat') put('sx-rh', ratio()); else if (base.fit === 'panel') put('sx-sp', { '--sx-f': String(f) });
    else if (f < 1) put('sx-z', { '--sx-w': now.s + '%' }); else if (base.fit === 'crop') put('sx-r', ratio()); else if (base.fit === 'tall') put('sx-t', { '--sx-f': String(f) }); else if (base.fit === 'wide') put('sx-wd', { '--sx-f': String(f) });
    if (now.a) box.cls.push('sx-g-' + now.a);
  }
  return { cls, vars, align, box }; // o وoff على القطعة (pieceOf)، مو هنا: في الموقع تنتقل وتنشال من الصفحة نفسها، وفي المعاينة صنف sx-off
}
/** كل الأصناف اللي ممكن look يحطها: للتنظيف قبل ما يرجع لأصله */
export const ALL = /^sx-/;
// له خلفيته هو داخل القسم، وكلامه مكتوب لها
const OWN = ['.btn', '.sx-bb', '.sp-b', '.nw-t', '.tag', '[role=tab]', '.sx-b', '.sp-p', '.sp-k', '.ml', '.mc.solid', '.cmp-panel', '.cmp-w', '.callout', '.st-motto', '.ph-n', 'figcaption', '.badge:not(.done)', '.g-r span', '.g-try button'].map((c) => '.sx-b ' + c);
const TOK = { '--lx-bg': 'b', '--ink': 'i', '--muted': 'm', '--head': 'h', '--link': 'l', '--vivid': 'l', '--up-text': 'l', '--down': 'r', '--card': 'k', '--mint': 'p', '--paper': 'k', '--info': 'p', '--bandc': 'p', '--strip': 'n', '--line': 'n', '--lx-line': 'n', '--lx-ln': 'n', '--lx-fg': 'i', '--lx-fg2': 'm', '--lx-ac': 'x' };
const blockCss = (pre) => `background:var(${pre}b)!important;color:var(${pre}i)!important;${Object.entries(TOK).map(([k, v]) => `${k}:var(${pre}${v})!important`).join(';')}`;
const X = (c) => `.${c}`.repeat(6), inside = (c, m = '') => `html${m} ${X(c)},html${m} ${X(c)} :is(span,b,strong,em,i,mark,small,bdi,time,a):not([class*="sx-"])`, tone = (v) => `color:var(${v})!important;-webkit-text-fill-color:var(${v})!important`;
// الأخضر فوق صورة عادية: رمادي ثم أخضر النادي، وبالتدريج (ألوانها الباقية ما تتلخبط لأن الدوران يرجع)
const GREEN = 'hue-rotate(-95deg) grayscale(var(--sx-t)) sepia(calc(var(--sx-t)*.75)) hue-rotate(95deg) brightness(calc(1 - var(--sx-t)*.14))', BR = 'brightness(var(--sx-br))', filter = (f) => `{filter:${f}!important}`, I = X('sx-i');
const fade = (from) => { const g = `linear-gradient(to bottom,#000 ${from}%,rgba(0,0,0,calc(1 - var(--sx-v))) 100%)`; return `{-webkit-mask-image:${g}!important;mask-image:${g}!important}`; }, clear = 'text-shadow:0 1px 2px rgba(4,19,12,.55),0 2px 22px rgba(4,19,12,.6)';
/** كل الأصناف. ينحط مرة وحدة في الصفحة اللي فيها شكل بس، وفي إطار صفحة الشغل */
export const CSS = [
  `${inside('sx-c')}{${tone('--sx-c')}}${inside('sx-c', '.dm')}{${tone('--sx-cd')}}`,
  `${inside('sx-f-hand')}{font-weight:700!important}`, ...FONTS.map((f) => `${inside('sx-f-' + f.k)}{font-family:${f.family}!important}`), ...WEIGHTS.map((w) => `${inside('sx-w-' + w.k)}{font-weight:${w.v}!important}`),
  // الحجم: zoom يكبّر الكلام ومسافاته، والكلام يلتف داخل مكانه. والقسم والبطاقة ما يطلع منهم شي برّا
  `html ${X('sx-s')}{zoom:var(--sx-z);max-width:100%;overflow-wrap:anywhere}html ${X('sx-s')}.sx-su{white-space:normal!important}html ${X('sx-x')}{min-width:0;overflow-x:clip}html ${X('sx-x')}.sx-su :is(div,ul,ol,li,p,h2,h3,h4,img,figure,table,dl,a,button,svg){min-width:0;max-width:100%}html ${X('sx-s')} :is(h1,h2,h3,h4,p,span,a,b,li,dd,dt){min-width:0;overflow-wrap:anywhere}`,
  ...ALIGNS.map((a) => `html ${X('sx-a-' + a.k)}{text-align:${a.k}!important;align-self:stretch;justify-self:stretch}`),
  // الزر: يكبر كله، وما ينزل عن 44 بكسل. ولون خلفيته ومعه كلام ينقرا
  `html ${X('sx-bt')}.sx-sd{min-height:calc(44px/var(--sx-z));display:inline-flex;align-items:center;justify-content:center;gap:.5rem}`,
  `html ${X('sx-bb')}{background:var(--sx-p)!important;border-color:var(--sx-p)!important}html.dm ${X('sx-bb')}{background:var(--sx-pd)!important;border-color:var(--sx-pd)!important}html ${X('sx-bb')}:is(${LINKS.map((c) => '.' + c).join(',')}){padding:.6rem 1.35rem;border-radius:99px;text-decoration:none}html ${X('sx-bb')}:hover{filter:brightness(1.08)}`, `${inside('sx-bq')}{${tone('--sx-q')}}${inside('sx-bq', '.dm')}{${tone('--sx-qd')}}`,
  ...ALIGNS.map((a) => { const f = a.k === 'center' ? 'center' : 'flex-' + a.k; return `html ${X('sx-a-' + a.k)}:not(.sx-ab){justify-content:${f};justify-items:${a.k}}html ${X('sx-a-' + a.k)}>.sx-bt{align-self:${f}!important;justify-self:${a.k}!important}`; }),
  `html .sx-ab :is(h2,h3,h4,p,ul,.tx){text-align:inherit}`,
  'html .sx-r,html :is(.ph,.im,.fr,.bk-cv)[class*="sx-g-"]{width:100%}',
  `html ${X('sx-r')}{aspect-ratio:var(--sx-r)!important;height:auto!important;object-fit:cover}html ${X('sx-r')}>img{width:100%;height:100%!important;object-fit:cover}html ${X('sx-t')}{zoom:var(--sx-f)}html ${X('sx-rh')}{aspect-ratio:var(--sx-r)!important;min-height:calc(15rem*var(--sx-f))!important;height:auto!important}`,
  `html ${X('sx-wd')}{--sx-wide:min(calc(var(--sx-own,100%)*var(--sx-f)),calc(100vw - 2rem));width:var(--sx-wide)!important;max-width:none!important;height:auto;margin-inline:calc((100% - var(--sx-wide))/2)!important}html .evreel.sx-wd{--sx-own:min(100%,60rem)}`,
  `html .sp-p${X('sx-sp')}{grid-template-columns:minmax(11rem,1fr) minmax(0,calc(25rem*var(--sx-f)))}html .evpage${X('sx-sp')}{grid-template-columns:minmax(0,calc(58.8%*var(--sx-f))) minmax(14rem,1fr)}@media(max-width:860px){html .sp-p${X('sx-sp')},html .evpage${X('sx-sp')}{grid-template-columns:minmax(0,1fr)}html .sp-p${X('sx-sp')} .sp-ad{width:min(100%,calc(24rem*var(--sx-f)))}html .evpage${X('sx-sp')} .evzoom{width:min(100%,calc(100%*var(--sx-f)));margin-inline:auto}}`,
  `html ${X('sx-z')}{width:var(--sx-w)!important;height:auto!important;margin-inline:auto}`, ...ALIGNS.map((a) => `html ${X('sx-g-' + a.k)}{margin-inline:${{ start: '0 auto', center: 'auto', end: 'auto 0' }[a.k]};justify-self:${a.k}}`), `html ${X('sx-off')}{display:none!important}`,
  // القسم: خلفيته وكل ألوان الكلام اللي داخله. اللي مو بعرض الصفحة ياخذ مسافة حوله
  `html ${X('sx-b')}{${blockCss('--sx-l-')}}html.dm ${X('sx-b')}{${blockCss('--sx-d-')}}`,
  // كلام لونه مكتوب في التصميم (أخضر غامق على أخضر غامق): ياخذ لون القسم، إلا اللي داخل شي له خلفيته هو
  ...[['', 'l'], ['.dm', 'd']].map(([m, p]) => `html${m} ${X('sx-b')} :is(h1,h2,h3,h4,p,li,td,th,caption,dt,dd,small,em,b,strong,span,time,a,summary,figcaption,i,mark,button):not(${OWN.map((c) => `${c},${c} *`).join(',')}):not([class*="sx-"]){color:var(--sx-${p}-i)!important}`), `html ${X('sx-b')} :is(.mt,.lx-gl li){background:var(--card)!important}`, `html ${X('sx-b')}:not(.sx-bk):not(main > *):not(.lx-over > *):not(${PANELS.map((c) => '.' + c).join(',')}){padding:clamp(1rem,3vw,2rem);border-radius:16px}`,
  // الصورة العادية، والرمادية من التصميم لين يلمس «الأخضر»، واللي فوقها مقطع
  `html ${I}${filter(BR)}html ${I}.sx-i-tint${filter(`${GREEN} ${BR}`)}html ${I}.sx-i-keep${filter(`grayscale(1) contrast(1.05) ${BR}`)}html.dm .lx-people ${I}.sx-i-keep${filter(`grayscale(1) contrast(1.05) ${BR} brightness(.85)`)}html .reel a:is([aria-selected="true"],:hover,:focus-visible) ${I}.sx-i-keep${filter('none')}`,
  `html ${I}.sx-i-clip{filter:none!important}html ${I}.sx-i-clip>:is(img,video)${filter(BR)}html ${I}.sx-i-clip.sx-i-tint>:is(img,video)${filter(`${GREEN} ${BR}`)}`,
  // أول الصفحة: التعتيم هو ذوبانها في الأخضر تحت، و0 = الصورة كاملة صافية
  `html ${I}.sx-i-head${fade(70)}html ${I}.sx-i-duo${fade(62)}html ${I}.sx-i-duo{filter:none!important}html ${I}.sx-i-duo img${filter(`grayscale(var(--sx-t)) contrast(calc(1 + var(--sx-t)*.05)) brightness(calc(1 + var(--sx-t)*.12)) ${BR}`)}html ${I}.sx-i-duo::after{opacity:var(--sx-t)!important}`,
  // الرئيسية: الستارة تخف أو تغمق، والأخضر والإضاءة على الصورة والفيديو
  `html ${I}.sx-i-veil{filter:none!important}html ${I}.sx-i-veil .lx-veil{opacity:var(--sx-v)!important;background-color:rgba(4,19,12,var(--sx-e))!important}html ${I}.sx-i-veil .lx-media${filter(BR)}html ${I}.sx-i-veil.sx-i-tint .lx-media${filter(`${GREEN} ${BR}`)}`,
  // خفّ التعتيم والكلام فوق الصورة: ظل خفيف ورا الكلام نفسه، بلا طبقة على الصورة
  `html .lx-ahero:has(.sx-i-low) :is(h1,p,.crumbs),html .sx-i-low :is(h1,p){${clear}}`,
].join('\n');
