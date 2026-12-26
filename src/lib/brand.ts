// رسم شكل «الهوية» (brand)، كله ينحسب وقت البناء:
// ١) أسهم فكرة الشعار الثلاثة (دعم، مقاومة، انطلاق) مجسّمة. حدودها مأخوذة بالبكسل من الملفات الأصلية في public/brand/logo-idea، والسماكة مضافة.
// ٢) الأسهم والسداسيات الكبيرة الشفافة في الخلفيات. ٣) خطوط التدفق في التذييل.
export type Pt = [number, number];
type V = [number, number, number?]; // نقطة، ونصف قطر الزاوية
const r1 = (n: number) => Math.round(n * 10) / 10;

/** يحوّل رؤوسًا بزوايا مدوّرة إلى نقاط متقاربة */
function smooth(vs: V[]): Pt[] {
  return vs.flatMap(([x, y, r = 0], i) => {
    if (!r) return [[x, y] as Pt];
    const a = vs[(i + vs.length - 1) % vs.length], b = vs[(i + 1) % vs.length];
    const to = (p: V): Pt => { const d = Math.hypot(p[0] - x, p[1] - y), k = Math.min(r, d / 2) / d; return [x + (p[0] - x) * k, y + (p[1] - y) * k]; };
    const A = to(a), B = to(b), n = r > 30 ? 10 : 4;
    return Array.from({ length: n + 1 }, (_, k): Pt => { const t = k / n, u = 1 - t; return [u * u * A[0] + 2 * u * t * x + t * t * B[0], u * u * A[1] + 2 * u * t * y + t * t * B[1]]; });
  });
}
const poly = (p: Pt[]) => 'M' + p.map(([x, y]) => `${r1(x)} ${r1(y)}`).join('L') + 'Z';

/** السماكة: كل ضلع يواجه العمق يصير لوحًا. u: الألواح اللي وجهها لفوق (مضيئة)، s: الجانبية (داكنة). الأبعد ينرسم أول. */
function sides(p: Pt[], [dx, dy]: Pt, up = 0.85) {
  const area = p.reduce((s, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return s + x * b - a * y; }, 0), w = area > 0 ? 1 : -1;
  const q = p.map((a, i) => { const b = p[(i + 1) % p.length], nx = w * (b[1] - a[1]), ny = -w * (b[0] - a[0]), l = Math.hypot(nx, ny) || 1; return { a, b, ny: ny / l, see: nx * dx + ny * dy > 0.01, at: (a[0] + b[0]) * dx + (a[1] + b[1]) * dy }; })
    .filter((e) => e.see).sort((m, n) => m.at - n.at)
    .map(({ a, b, ny }) => ({ c: ny < -up ? 'u' : 's', d: poly([a, b, [b[0] + dx, b[1] + dy], [a[0] + dx, a[1] + dy]]) }));
  const out: { c: string; d: string }[] = [];
  q.forEach((e) => { const l = out[out.length - 1]; if (l && l.c === e.c) l.d += e.d; else out.push({ ...e }); });
  return out.map((e) => `<path class="br-${e.c}" d="${e.d}"/>`).join('');
}

const PIECES = {
  support: { w: 497, h: 263, all: [[112, 0, 70], [327, 0], [497, 255, 6], [493, 263, 4], [317, 263, 8], [234, 148], [167, 263], [-14, 263, 52]] as V[],
    back: [[327, 0], [497, 255, 6], [493, 263, 4], [317, 263, 8], [234, 148]] as V[], lit: [[112, 0, 70], [228, 0], [72, 263], [-14, 263, 52]] as V[] },
  resistance: { w: 528, h: 444, all: [[258, 0, 64], [454, 0], [541, 444, 78], [337, 444, 16], [302, 252], [187, 444, 5], [-6, 444, 14]] as V[],
    back: [[454, 0], [541, 444, 78], [337, 444, 16], [302, 252]] as V[], lit: [[258, 0, 64], [370, 0], [103, 444], [-6, 444, 14]] as V[] },
  launch: { w: 543, h: 693, all: [[0, 693], [341, 120], [276, 81, 7], [512, 0, 7], [544, 240, 7], [481, 204], [191, 693, 72]] as V[],
    back: null, lit: [[0, 693], [341, 120], [437, 120], [100, 693]] as V[] },
};
export type PieceKey = keyof typeof PIECES;
/** سهم واحد مجسّم: الوجه والطيّة واللمعة مثل الملف الأصلي، والسماكة لليمين ولفوق */
export function piece(k: PieceKey, id: string, depth: Pt = [54, -24]) {
  const p = PIECES[k], [dx, dy] = depth, all = smooth(p.all), g = `br-${id}-${k[0]}`;
  const grad = (n: string, x1: number, y1: number, x2: number, y2: number) => `<linearGradient id="${g}${n}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop class="${n}0"/><stop offset="1" class="${n}1"/></linearGradient>`;
  const defs = k === 'launch' ? grad('l', 150, 640, 500, 40) : k === 'resistance' ? grad('r', 60, 440, 360, 20) + grad('b', 400, 40, 470, 420) : grad('f', 60, 250, 300, 10) + grad('b', 290, 30, 390, 230);
  const shine = k === 'launch' ? grad('g', 100, 640, 390, 160) : `<linearGradient id="${g}g"><stop class="g0"/></linearGradient>`;
  const face = k === 'launch' ? 'l' : k === 'resistance' ? 'r' : 'f';
  return { w: p.w + dx, h: p.h - dy, box: `0 ${dy} ${p.w + dx} ${p.h - dy}`,
    svg: `<defs>${defs}${shine}</defs>${sides(all, depth)}<path d="${poly(all)}" fill="url(#${g}${face})"/>${p.back ? `<path d="${poly(smooth(p.back))}" fill="url(#${g}b)"/>` : ''}<path fill="url(#${g}g)" d="${poly(smooth(p.lit))}"/>` };
}
/** ظل السهم المنطلق، للأسهم الكبيرة الشفافة في الخلفية */
export const launchPath = poly(smooth(PIECES.launch.all));

/** سداسي كبير مدوّر للخلفية */
export const bigHex = poly(smooth([[50, 0, 9], [98, 28, 9], [98, 84, 9], [50, 112, 9], [2, 84, 9], [2, 28, 9]]));
/** خطوط التدفق الرفيعة على خلفية الخريطة */
export const flow = Array.from({ length: 11 }, (_, i) => `M-20 ${20 + i * 13}C${180 - i * 6} ${10 + i * 24} ${300 + i * 9} ${250 - i * 12} ${640 + i * 14} ${-30 + i * 4}`).join('');

/** صورة اللقاء بكلمة من عنوانه. يستعملها شكل «النقش» فقط. */
export const PICS: [string, string][] = [['التعريفي', 'intro-meeting'], ['خطوتك الاستثمارية', 'investment-step'], ['بوصلة الاستثمار', 'investment-compass'], ['العالمي للمحاسبة', 'beyond-numbers'], ['EY', 'tax-workshop-ey'], ['غرفة جدة', 'riyadiyoon-booth']];
