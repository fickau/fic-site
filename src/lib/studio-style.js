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
/** الحجم: كم ضعف حجمه الأصلي [لابتوب، جوال]. الكبير أقل على الجوال عشان ما يطلع عن الشاشة */
export const SIZES = { '-2': [0.78, 0.84], '-1': [0.89, 0.92], 1: [1.13, 1.08], 2: [1.28, 1.16], 3: [1.45, 1.25] };
export const RANGES = { dim: [0, 90], tint: [0, 100], lit: [60, 150] };
/** d: لون الكلام في الداكن (مفتاح أو لون)، تحسبه الصفحة من خلفيته بـdarkFor وترسله مع c. العضو ما يشوفه */
export const KEYS = { text: ['c', 'd', 'f', 's', 'w', 'a'], block: ['bg'], image: ['dim', 'tint', 'lit'] };
export const LABEL = { c: 'اللون', f: 'الخط', s: 'الحجم', w: 'العرض', a: 'المحاذاة', bg: 'لون الخلفية', dim: 'التعتيم', tint: 'الأخضر', lit: 'الإضاءة' };
const of = (list, k) => list.find((x) => x.k === k), HEX = /^#[0-9a-f]{6}$/i;

// ---------- الفحص والدمج ----------
/** نوع المكان من aid: 'text' أو 'image' أو 'block'، أو null. كلمة ولي العهد ما لها شكل أبدًا (AGENTS.md، قاعدة 9) */
export function kindOf(aid) {
  const s = String(aid ?? ''); if (/^[bt]:[^:]+:leader(:|$)/.test(s) || /^y:about\/index\.yaml#leader\b/.test(s)) return null;
  return /^b:/.test(s) ? 'block' : /^i:/.test(s) ? 'image' : /^t:/.test(s) ? 'text' : /^y:/.test(s) ? (/[#.](image|wide|photo|logo)$/.test(s) ? 'image' : 'text') : null;
}
const color = (v) => (typeof v === 'string' ? (of(COLORS, v) ? v : HEX.test(v) ? v.toUpperCase() : undefined) : undefined), one = (list) => (v) => of(list, v)?.k;
const OK = { c: color, d: color, bg: color, f: one(FONTS), w: one(WEIGHTS), a: one(ALIGNS), s: (v) => (Number.isInteger(v) && Object.hasOwn(SIZES, v) ? v : undefined), ...Object.fromEntries(Object.entries(RANGES).map(([k, [lo, hi]]) => [k, (v) => (typeof v === 'number' && v >= lo && v <= hi ? Math.round(v) : undefined)])) };
/** أول مفتاح غلط في القيمة، أو '' لو كلها سليمة */
export function wrong(kind, now) { if (!Object.hasOwn(KEYS, kind) || !now || typeof now !== 'object' || Array.isArray(now)) return 'now'; return Object.keys(now).find((k) => !KEYS[kind].includes(k) || (now[k] !== null && OK[k](now[k]) === undefined)) ?? ''; }
/** كائن نظيف بمفاتيح النوع وبترتيبها، أو null لو فيه غلط أو فاضي. null لمفتاح: يرجع لأصله */
export function clean(kind, now) { if (wrong(kind, now)) return null; const l = KEYS[kind].filter((k) => k in now).map((k) => [k, now[k] === null ? null : OK[k](now[k])]); return l.length ? Object.fromEntries(l) : null; }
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
  const min = big ? 3 : 4.5, x = hexOf(fg, dark), ratio = contrast(x, bg), l = COLORS.map((p) => [p.k, hexOf(p.k, dark)]).filter(([, v]) => contrast(v, bg) >= min).sort((a, b) => far(a[1], x) - far(b[1], x));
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
export const say = (now) => Object.entries(now ?? {}).filter(([k]) => k !== 'd').map(([k, v]) => ({ k, label: LABEL[k], value: v === null ? 'مثل الأصل' : k === 'c' || k === 'bg' ? nameOfColor(v) : k === 'f' ? of(FONTS, v).name : k === 'w' ? of(WEIGHTS, v).name : k === 'a' ? of(ALIGNS, v).name : k === 's' ? `${v > 0 ? 'أكبر' : 'أصغر'} ${['', 'بدرجة', 'بدرجتين', 'بثلاث درجات'][Math.abs(v)]}` : `${v}%`, ...((k === 'c' || k === 'bg') && v && { dot: hexOf(v, false, k === 'bg') }) }));

// ---------- وين ينحط الصنف ----------
// T: نفس قارئ الشجرة في studio-walk.js { kids, tag, attr, up }
const INLINE = /^(a|abbr|b|bdi|em|i|label|mark|small|span|strong|sub|sup|time|u)$/;
const is = (n, c, T) => (' ' + (T.attr(n, 'class') ?? '') + ' ').includes(` ${c} `);
// صور فوقها طبقة من التصميم: [صنف الإطار اللي عليه الطبقة، شرط، وش عليها الحين]. غيرها صورة عادية، والصنف على img نفسها
const FRAMES = [
  ['pic', (n, T) => { for (let e = T.up(n); e; e = T.up(e)) if (is(e, 'lx-ahero', T)) return is(e, 'tint', T); return false; }, { dim: 0, tint: 100, lit: 100 }],
];
function frame(el, T) { for (let e = T.up(el), i = 0; e && i < 4; e = T.up(e), i++) for (const f of FRAMES) if (is(e, f[0], T) && f[1](e, T)) return [e, f[2]]; return null; }
/** العنصر اللي تنحط عليه أصناف look. kind 'align': الصندوق اللي يتحاذى الكلام داخله (له صنف sx-a لحاله). el: عنصر الكلام، أو img، أو [data-sb] */
export function hostOf(el, T, kind = 'text') { if (kind === 'image') return frame(el, T)?.[0] ?? el; if (kind !== 'align') return el; let e = el; while (INLINE.test(T.tag(e)) && T.up(e)) e = T.up(e); return e; }
/** شكل الصورة الحين قبل أي تغيير: منه تبدأ الشرايط */
export const baseOf = (el, T) => ({ dim: 0, tint: 0, lit: 100, ...frame(el, T)?.[1] });

// ---------- الأصناف ومتغيراتها ----------
/** ألوان القسم فوق خلفيته g: كلها تنقرا عليها */
function ground(g) {
  const d = isDark(g), up = (t) => { const c = mix(g, '#FFFFFF', t); return contrast(ink, c) >= 4.8 ? c : mix(g, '#000000', t); }, ink = pull(d ? '#EAF2EC' : '#12261B', g, 7), link = pull(d ? '#99DCAF' : '#017F55', g);
  return { b: g, i: ink, m: pull(d ? '#B8CEC0' : '#3D5548', g, 5), h: pull(d ? '#DCEFCB' : '#055934', g), l: link, x: pull(d ? '#86C242' : '#00754E', g, 3), r: pull(d ? '#FFA79C' : '#B8372A', g), n: mix(g, ink, .32), k: up(d ? .08 : .72), p: up(d ? .13 : .45) };
}
/** now الكاملة (من merge) ← { cls, vars, align }. cls وvars على hostOf، وalign (لو فيه) صنف على hostOf(…, 'align'). base: من baseOf، للصورة بس */
export function look(kind, now, base = {}) {
  const cls = [], vars = {}; let align = ''; if (!now) return { cls, vars, align };
  if (kind === 'text') {
    if (now.c) { cls.push('sx-c'); vars['--sx-c'] = hexOf(now.c); vars['--sx-cd'] = hexOf(now.d ?? now.c, true); }
    if (now.f) cls.push('sx-f-' + now.f); if (now.s) cls.push('sx-s' + String(now.s).replace('-', 'm')); if (now.w) cls.push('sx-w-' + now.w); if (now.a) align = 'sx-a-' + now.a;
  } else if (kind === 'block' && now.bg) { cls.push('sx-b'); for (const [dark, pre] of [[false, '--sx-l-'], [true, '--sx-d-']]) for (const [k, v] of Object.entries(ground(hexOf(now.bg, dark, true)))) vars[pre + k] = v; }
  else if (kind === 'image') { const v = { dim: 0, tint: 0, lit: 100, ...base, ...now }; cls.push('sx-i'); vars['--sx-br'] = String(+(((100 - v.dim) / 100) * (v.lit / 100)).toFixed(3)); vars['--sx-t'] = String(v.tint / 100); }
  return { cls, vars, align };
}
/** كل الأصناف اللي ممكن look يحطها: للتنظيف قبل ما يرجع لأصله */
export const ALL = /^sx-/;
const TOK = { '--lx-bg': 'b', '--ink': 'i', '--muted': 'm', '--head': 'h', '--link': 'l', '--vivid': 'l', '--up-text': 'l', '--down': 'r', '--card': 'k', '--mint': 'p', '--paper': 'k', '--info': 'p', '--bandc': 'p', '--strip': 'n', '--line': 'n', '--lx-line': 'n', '--lx-ln': 'n', '--lx-fg': 'i', '--lx-fg2': 'm', '--lx-ac': 'x' };
const blockCss = (pre) => `background:var(${pre}b)!important;color:var(${pre}i)!important;${Object.entries(TOK).map(([k, v]) => `${k}:var(${pre}${v})!important`).join(';')}`;
const X = (c) => `.${c}.${c}.${c}`, inside = (c, m = '') => `html${m} ${X(c)},html${m} ${X(c)} :is(span,b,strong,em,i,mark,small,bdi,time,a):not([class*="sx-"])`, tone = (v) => `color:var(${v})!important;-webkit-text-fill-color:var(${v})!important`;
/** كل الأصناف. ينحط مرة وحدة في الصفحة اللي فيها شكل بس، وفي إطار صفحة الشغل */
export const CSS = [
  `${inside('sx-c')}{${tone('--sx-c')}}${inside('sx-c', '.dm')}{${tone('--sx-cd')}}`,
  `${inside('sx-f-hand')}{font-weight:700!important}`, ...FONTS.map((f) => `${inside('sx-f-' + f.k)}{font-family:${f.family}!important}`), ...WEIGHTS.map((w) => `${inside('sx-w-' + w.k)}{font-weight:${w.v}!important}`),
  ...Object.entries(SIZES).map(([k, [a]]) => `html ${X('sx-s' + k.replace('-', 'm'))}{zoom:${a}}`), `@media(max-width:699px){${Object.entries(SIZES).map(([k, [, b]]) => `html ${X('sx-s' + k.replace('-', 'm'))}{zoom:${b}}`).join('')}}`,
  ...ALIGNS.map((a) => `html ${X('sx-a-' + a.k)}{text-align:${a.k}!important;align-self:stretch;justify-self:stretch}`),
  `html ${X('sx-b')}{${blockCss('--sx-l-')}}html.dm ${X('sx-b')}{${blockCss('--sx-d-')}}`,
  `html img${X('sx-i')}{filter:grayscale(var(--sx-t)) sepia(calc(var(--sx-t)*.6)) hue-rotate(calc(var(--sx-t)*72deg)) brightness(var(--sx-br))!important}`,
  `html .pic${X('sx-i')} img{filter:grayscale(var(--sx-t)) brightness(var(--sx-br))!important}html .pic${X('sx-i')}::after{opacity:var(--sx-t)!important}`,
].join('\n');
