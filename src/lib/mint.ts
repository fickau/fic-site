// رسم شكل «النقش» (mint)، كله ينحسب وقت البناء وبنفس النتيجة كل مرة:
// ١) الميدالية: حلقات سداسية متتابعة، سماكة كل خط تكبر وتصغر فيطلع منها نصل مطوي مثل طيّات سهم الشعار (نقش محفور، مو دانتيل).
//    الرسم سُدس دائرة واحد ويتكرر ست مرات بـ <use>، وهي ثلاث طبقات منفصلة تدور على بعض (src/scripts/mint.js و src/styles/mint.css).
// ٢) الشريط: سهم الشعار المطوي ممتد، وجه ثم طيّة ثم وجه.
// ٣) نقش الأرقام الكبيرة وأعمدة الحضور المخططة.
const T = Math.PI / 180;
const r1 = (n: number) => Math.round(n * 10) / 10;
const mod = (a: number, b: number) => ((a % b) + b) % b;
export const CAP = 9; // الكعوب لآخر 9 لقاءات، والمجاميع من كل البيانات

/** سداسي بزوايا مدوّرة: h صفر دائرة، وواحد سداسي كامل */
const hexr = (d: number, k: number) => { let s = 0; for (let i = 0; i < 6; i++) { const c = Math.cos((d - i * 60 - 30) * T); if (c > 0) s += c ** (k * 2); } return s ** (-1 / (k * 2)); };
const H = (d: number, h: number, k = 9) => 1 + h * (hexr(d, k) - 1);
// الإحداثيات أرقام صحيحة على مقياس مضاعف 5 مرات، وفرق كل نقطة عن اللي قبلها، حتى يبقى الرسم خفيفًا
type P = [number, number];
const S = 5, pt = (r: number, d: number): P => [Math.round(S * r * Math.cos(d * T)), Math.round(S * r * Math.sin(d * T))];
const poly = (p: P[]) => { let [x, y] = p[0], o = `M${x} ${y}l`; const ds: string[] = []; for (const [a, b] of p.slice(1)) { if (a === x && b === y) continue; ds.push(`${a - x}${b - y < 0 ? '' : ' '}${b - y}`); x = a; y = b; } ds.forEach((d, i) => { o += (i && d[0] !== '-' ? ' ' : '') + d; }); return o + 'z'; };
/** محيط سداسي مدوّر كامل */
export const hexPath = (R: number, h = 1, k = 9, step = 3) => poly(Array.from({ length: 360 / step }, (_, i) => pt(R * H(i * step, h, k), i * step)));

type Tone = (d: number, t: number) => number;
interface Ring { n: number; r0: number; r1: number; h0: number; h1: number; lo: number; hi: number; tone: Tone; off?: number }
/** سُدس من الحلقات. tone: صفر خط رفيع وواحد خط سميك. عند حافة النصل نقطتان في نفس المكان حتى تبقى الحافة حادة */
function sector({ n, r0, r1: R, h0, h1, lo, hi, tone, off = 0 }: Ring) {
  const gap = (R - r0) / n; let out = '';
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5 + off) / n, rho = r0 + (R - r0) * t, h = h0 + (h1 - h0) * t, A: P[] = [], B: P[] = [];
    const at = (d: number, z: number) => { const w = gap * (lo + (hi - lo) * z), r = rho * H(d, h); A.push(pt(r - w / 2, d)); B.push(pt(r + w / 2, d)); };
    let pd = 0; at(0, tone(0, t));
    for (let d = 3; d <= 60; d += 3) {
      if (Math.abs(tone(d, t) - tone(pd, t)) > 0.2) { let a = pd, b = d; const za = tone(a, t), zb = tone(b, t); for (let j = 0; j < 9; j++) { const m = (a + b) / 2, z = tone(m, t); if (Math.abs(z - za) < Math.abs(z - zb)) a = m; else b = m; } at(a, tone(a, t)); at(b, tone(b, t)); }
      at(d, tone(d, t)); pd = d;
    }
    out += poly(A.concat(B.reverse()));
  }
  return out;
}
const six = (id: string, d: string) => `<path id="${id}" d="${d}"/>` + [60, 120, 180, 240, 300].map((a) => `<use href="#${id}" transform="rotate(${a})"/>`).join('');

// لكل ميدالية نصولها: ستة أنصال للورقة الرئيسية، واثنا عشر للأساسية، وأشرطة مطوية للخريجين، وأوجه مستقيمة للخبراء
const FORMS: Record<string, { tone: Tone; n: number; h1: number }> = {
  main: { tone: (d, t) => mod(d + 60 * t, 60) / 60, n: 24, h1: 0.5 },
  STD: { tone: (d, t) => mod(d + 40 * t, 30) / 30, n: 20, h1: 0.4 },
  ALM: { tone: (d, t) => { const u = mod(d + 80 * t, 60) / 60; return u < 0.5 ? 1 - u * 0.6 : 0.05 + (u - 0.5) * 0.4; }, n: 20, h1: 0.6 },
  EXP: { tone: (d, t) => { const u = mod(d + 60 * Math.abs(t - 0.5), 60) / 60; return u < 0.5 ? 0.08 + u * 0.7 : 1 - (u - 0.5) * 0.7; }, n: 20, h1: 0.9 },
};
export const MEDAL_BOX = '-1580 -1580 3160 3160';
/** طبقات الميدالية: base اللوح المصمت، a النصول المحفورة، b خطوط بين الحلقات، c درجات السهم على الحافة، eye وسطها الفاضي للشعار */
export function medal(form: string, id: string) {
  const f = FORMS[form] ?? FORMS.STD, r0 = 116, R = 262, g = { n: f.n, r0, r1: R, h0: 1, h1: f.h1 };
  let steps = ''; // على الحافة: درجة مائلة بميل السهم، عشرون في كل سُدس
  for (let i = 0; i < 20; i++) { const d = i * 3; steps += poly([[279, 0], [279, 1.1], [295, 2.7], [295, 1.6]].map(([r, a]) => pt(r * H(d + a, f.h1), d + a))); }
  return {
    base: `<path class="mt-m0" d="${hexPath(306, f.h1)}"/><path class="mt-m1" d="${hexPath(268.5, f.h1)}"/>`,
    a: six(`${id}a`, sector({ ...g, lo: 0.1, hi: 0.84, tone: f.tone })),
    b: six(`${id}b`, sector({ ...g, n: f.n - 1, r0: r0 + (R - r0) / f.n / 2, r1: R - (R - r0) / f.n / 2, lo: 0.2, hi: 0.2, tone: () => 0 })),
    c: six(`${id}c`, steps),
    eye: `<path class="mt-m2" d="${hexPath(114, 1)}"/>`,
  };
}

/** شريط السهم المطوي: بلاطة 36×28. f وجه، s طيّة، l خط محفور */
export const BAND = { w: 36, h: 28, svg: '<path class="s" d="M16 0H30L50 28H36ZM-20 0H-6L14 28H0Z"/><path class="f" d="M0 28 16 0H30L14 28ZM36 28 52 0H66L50 28Z"/><path class="l" d="M5 28 21 0M9.500 28 25.500 0"/>' };

/** نقش الأرقام الكبيرة: خطوط متموجة سماكتها تتغير، بلاطة تتكرر */
export function wavePattern(w = 72, h = 9) {
  const top: string[] = [], bot: string[] = [];
  for (let x = 0; x <= w; x += 6) { const y = h / 2 + 1.5 * Math.sin((x / w) * 2 * Math.PI), k = 1.5 + 1.5 * Math.cos((x / w) * 2 * Math.PI) ** 2; top.push(`${x} ${r1(y - k)}`); bot.push(`${x} ${r1(y + k)}`); }
  return { w, h, d: 'M' + top.concat(bot.reverse()).join('L') + 'Z' };
}

/** عمود حضور مخطط: خطوط مائلة بميل السهم داخل مستطيل ارتفاعه بنسبة العدد */
export const barHeight = (n: number, max: number, top: number) => Math.round((n / max) * top);

/** المجموع المرسوم لازم يساوي البيانات */
export function same(drawn: number, data: number, what: string) { if (drawn !== data) throw new Error(`شكل «النقش»: ${what} المرسوم ${drawn} وفي البيانات ${data}`); return drawn; }
export const few = (n: number, a: string, b: string) => (n >= 3 && n <= 10 ? a : b);
