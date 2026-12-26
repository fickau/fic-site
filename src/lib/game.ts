// هندسة شكل «اللعبة»: ترم النادي مشهد جانبي قصير يمشيه الزائر: كومة عملات لكل لقاء، ثم البوابات. طوله ثابت مهما زادت اللقاءات (CAP). كل الرسم ينحسب هنا وقت البناء من محتوى الموقع.
// الوحدة u (في game.css) تتبع ارتفاع الشاشة. x يزيد مع اتجاه المشي، والأرض عند y = 0 وفوقها سالب. في العربي ينقلب الرسم كله فيمشي الطالب يسارًا.
// كل عملة حالة حضور واحدة من src/content/record/index.yaml. لو عدد العملات المرسومة ما طابق البيانات يوقف البناء.
const r1 = (n: number) => Math.round(n * 10) / 10;
export type P = [number, number]; // x، والارتفاع فوق الأرض
export const CAP = 9; // الرسم لآخر 9 لقاءات بالكثير، والأقدم منها يتلخص نصًا على لافتة المجموع
const Q = 12, FIT: P = [124, 200]; // المسافة بين مركزي عملتين، وأكبر مقاس للكومة (عرض، ارتفاع)

/** سهم النادي الصاعد: حدود الشعار مأخوذة من قناة الشفافية في public/brand/arrow_mark_large.png (840×481)، مو مرسومة باليد. */
const MARK_PTS: P[] = [[818, 2], [658, 55], [699, 84], [561, 315], [533, 173], [419, 173], [385, 195], [277, 374], [225, 298], [103, 298], [74, 326], [4, 444], [2, 468], [18, 480], [114, 480], [163, 401], [222, 480], [346, 480], [427, 349], [457, 479], [571, 480], [590, 474], [609, 456], [795, 142], [838, 162]];

/** سهم الشعار بمقاس العملة، محسوب جاهزًا بلا transform (تحويل لكل عملة يثقّل التمرير). flip للنسخة العربية لأن الرسم كله ينقلب فيها. */
export const mark = (scale: number, dx: number, dy: number, flip = 1) => MARK_PTS.map(([x, y], i) => `${i ? 'L' : 'M'}${Math.round(flip * (dx + x * scale) * 100) / 100} ${Math.round((dy + y * scale) * 100) / 100}`).join('') + 'z';

// ===== تشكيلات العملات: كل دالة ترجع العدد المطلوب بالضبط =====
const triSide = (n: number) => { let k = 1; while ((k * (k + 1)) / 2 < n) k++; return k; };
// أعمدة ارتفاعاتها 1..k، والناقص عن العدد ينشال من أطول الأعمدة
const triCols = (n: number) => { const k = triSide(n), h = Array.from({ length: k }, (_, i) => i + 1); let d = (k * (k + 1)) / 2 - n; for (let i = k - 1; d > 0; d--, i = i > 0 ? i - 1 : k - 1) h[i]--; return h; };
// قوس من صفوف متوازية على ساقين: R نصف القطر الخارجي، و max أكثر عدد صفوف
const archOf = (n: number, R: number, max: number): P[] => {
  const len = (i: number) => Math.round((Math.PI * (R - i * Q)) / Q) + 1; let m = 0, used = 0;
  while (m < max && R - m * Q > 3 && used + len(m) <= n) used += len(m++);
  if (!m) return Array.from({ length: n }, (_, k): P => [k * Q, 7]);
  const legs = n - used, rows = Math.ceil(legs / (m * 2)), base = 7 + rows * Q, out: P[] = [];
  for (let k = 0; k < legs; k++) { const c = k % (m * 2), i = c >> 1; out.push([R + (c % 2 ? 1 : -1) * (R - i * Q), base - (Math.floor(k / (m * 2)) + 1) * Q]); }
  for (let i = 0; i < m; i++) for (let k = 0, c = len(i); k < c; k++) { const g = (Math.PI * k) / (c - 1); out.push([R - (R - i * Q) * Math.cos(g), base + (R - i * Q) * Math.sin(g)]); }
  return out;
};

const SHAPES: Record<string, (n: number) => P[]> = {
  // قوس استقبال
  arch: (n) => archOf(n, 56, 4),
  // درج: كل عمود أعلى من اللي قبله بعملة
  stairs: (n) => triCols(n).flatMap((c, i) => Array.from({ length: c }, (_, k): P => [i * Q, 7 + k * Q])),
  // موجة كلام
  wave(n) {
    const rows = 10, cols = Math.ceil(n / rows);
    return Array.from({ length: n }, (_, k): P => { const c = Math.floor(k / rows), last = c === cols - 1 ? (rows - (n - c * rows)) / 2 : 0; return [c * Q, 52 + (k % rows + last) * Q + 20 * Math.sin((c / Math.max(1, cols - 1)) * Math.PI * 3 - Math.PI / 2)]; });
  },
  // معيّن مثل وردة البوصلة، يمتلئ من الوسط
  rose(n) {
    const m = Math.ceil(Math.sqrt(n)), c = (m - 1) / 2, cells: { x: number; y: number; d: number }[] = [];
    for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) cells.push({ x: (i - j) * 8.5, y: (i + j) * 8.5, d: Math.max(Math.abs(i - c), Math.abs(j - c)) });
    return cells.sort((a, b) => a.d - b.d || a.x - b.x).slice(0, n).map((p): P => [p.x + (m - 1) * 8.5, 8 + p.y]);
  },
  // معداد: عشرة أسلاك، والعملات خرزه
  abacus(n) {
    const rows = 10, cols = Math.ceil(n / rows);
    return Array.from({ length: n }, (_, k): P => { const r = k % rows, c = Math.floor(k / rows), full = Math.floor((n - 1 - r) / rows) + 1, cut = [4, 7, 3, 6, 5][r % 5]; return [c * Q + (c >= Math.min(cut, full - 2) ? 20 + (cols - full) * Q : 0), 20 + r * 17]; });
  },
  // هرم
  pyramid(n) { const h = triCols(n).reverse(), k = h.length; return h.flatMap((c, r) => Array.from({ length: c }, (_, i): P => [((k - c) / 2 + i) * Q, 7 + r * Q])); },
  // ثلاث أقواس، كل واحد على درجة أعلى من اللي قبله
  hops(n) { const out: P[] = []; for (let a = 0, left = n; a < 3; a++) { const c = Math.ceil(left / (3 - a)); left -= c; out.push(...archOf(c, 17, 2).map(([x, y]): P => [x + a * 46, y + a * 26])); } return out; },
  // رزم جنب بعض، كل رزمتين بنفس الارتفاع
  stacks(n) {
    const w = [5, 8, 11, 7, 9], W = w.reduce((a, b) => a + b, 0) * 2, h = w.flatMap((x) => [Math.floor((x * n) / W), Math.floor((x * n) / W)]);
    let d = n - h.reduce((a, b) => a + b, 0); for (let i = 0; d > 0; d--, i = (i + 1) % h.length) h[i]++;
    return h.flatMap((c, i) => Array.from({ length: c }, (_, k): P => [i * Q + Math.floor(i / 2) * 4, 7 + k * Q]));
  },
  // شريط يصعد وينزل ثم يصعد، بنفس حركة سهم الشعار
  climb(n) {
    const rows = 8, cols = Math.ceil(n / rows), pts: P[] = [[0, 12], [.26, 64], [.42, 36], [.72, 94], [.8, 82], [1, 104]];
    const y = (t: number) => { const i = Math.max(1, pts.findIndex((p) => p[0] >= t)); const [a, b] = [pts[i - 1], pts[i]]; return a[1] + ((b[1] - a[1]) * (t - a[0])) / (b[0] - a[0]); };
    return Array.from({ length: n }, (_, k): P => { const c = Math.floor(k / rows); return [c * Q, y(c / Math.max(1, cols - 1)) + (k % rows) * Q]; });
  },
};
// درجات الأرض تحت كل تشكيلة: [بداية، نهاية، ارتفاع] بالنسبة لعرضها
const ORDER: [string, [number, number, number][]][] = [
  ['arch', []], ['stairs', []], ['rose', []], ['abacus', []], ['pyramid', []],
  ['hops', [[.335, .665, 26], [.665, .95, 52]]], ['stacks', []], ['climb', [[.6, .95, 34]]], ['wave', [[.24, .76, 22]]],
];

// ===== أدوات الرسم المسطح: بلا خطوط خارجية، ودرجتين من كل لون =====
const p = (c: string, d: string) => `<path class="${c}" d="${d}"/>`;
const rect = (c: string, x: number, y: number, w: number, h: number, r = 0) => `<rect class="${c}" x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}"${r ? ` rx="${r}"` : ''}/>`;
const circ = (c: string, x: number, y: number, r: number) => `<circle class="${c}" cx="${r1(x)}" cy="${r1(y)}" r="${r}"/>`;
// قطعة أرض بزاويتين مدورتين من فوق
const block = (c: string, x: number, h: number, w: number, r = 10, down = 0) => p(c, `M${r1(x)} ${down}V${-h + r}q0 ${-r} ${r} ${-r}H${r1(x + w - r)}q${r} 0 ${r} ${r}V${down}z`);
export const step = (x: number, w: number, h: number) => rect('k1', x, -h + 10, w, h - 8) + p('k2', `M${r1(x)} ${-h + 16}V${-h + 10}q0-10 10-10H${r1(x + w - 10)}q10 0 10 10v6z`);
export const palm = (x: number, h: number, s = 1) => p('t1', `M${x - 4 * s} 0 ${x - 2.5 * s} ${-h}h${5 * s}L${x + 4 * s} 0z`) + p('t2', [-1, 1].map((d) => `M${x} ${-h + 6}q${d * 10 * s} ${-30 * s} ${d * 40 * s} ${-14 * s}q${-d * 6 * s} ${22 * s} ${-d * 22 * s} ${16 * s}zM${x} ${-h + 6}q${d * 2 * s} ${-40 * s} ${d * 26 * s} ${-46 * s}q${d * 6 * s} ${26 * s} ${-d * 8 * s} ${36 * s}z`).join(''));
const bush = (x: number, r: number) => p('t2', `M${x - r * 1.7} 0a${r} ${r} 0 0 1 ${r}-${r}a${r * .9} ${r * 1.1} 0 0 1 ${r * 1.5}-${r * .1}a${r * .8} ${r * .8} 0 0 1 ${r * .9} ${r * 1.1}z`);

// رمز كل لقاء على لافتته. الأصل عند (0،0) والعرض 130 تقريبًا
export const PROPS: string[] = [
  // استقبال: منصة ترحيب وأعلام صغيرة
  rect('p1', 6, -132, 7, 132, 3) + rect('p1', 117, -132, 7, 132, 3) + p('p2', 'M10-130q55 46 110 0v6q-55 46-110 0z') + [[24, -116], [46, -106], [68, -106], [90, -115]].map(([x, y], i) => p(i % 2 ? 'p3' : 'p1', `M${x} ${y}h16l-8 22z`)).join('') + block('p2', 34, 50, 62, 6) + rect('p1', 28, -58, 74, 10, 5),
  // الخطوة: درج وباب مفتوح
  block('p2', 40, 128, 78, 39) + block('p3', 54, 112, 50, 25) + rect('p1', 0, -14, 130, 14, 4) + rect('p1', 16, -28, 114, 15, 4) + rect('p1', 32, -42, 98, 15, 4),
  // البوصلة
  rect('p1', 60, -70, 10, 70, 3) + circ('p1', 65, -104, 54) + circ('p3', 65, -104, 43) + p('p2', 'M95-134 74-95 56-113z') + p('p1', 'M35-74 56-113 74-95z') + circ('p3', 65, -104, 5) + block('p2', 34, 12, 62, 5),
  // المحاسبة: دفاتر فوق بعض
  rect('p1', 8, -26, 112, 26, 5) + rect('p3', 16, -20, 104, 14, 2) + rect('p2', 20, -52, 98, 26, 5) + rect('p3', 20, -46, 90, 14, 2) + rect('p1', 14, -78, 90, 26, 5) + rect('p3', 22, -72, 82, 14, 2) + p('p2', 'M30-142 100-124 82-78H12z') + p('p3', 'M40-130 88-118M36-116 82-104M31-102 74-91'),
  // الضريبة: مبنى بأعمدة
  p('p1', 'M65-150 134-112H-4z') + rect('p2', 2, -112, 126, 12) + [10, 38, 66, 94].map((x) => rect('p2', x + 2, -100, 18, 84, 2)).join('') + rect('p1', -4, -16, 138, 16, 3) + circ('p3', 65, -124, 8),
  // الاستشارة: كرسيان وإضاءة
  block('p2', 0, 74, 20, 9) + rect('p2', 0, -38, 52, 26, 8) + rect('p1', 6, -14, 6, 14) + rect('p1', 40, -14, 6, 14) + block('p2', 110, 74, 20, 9) + rect('p2', 78, -38, 52, 26, 8) + rect('p1', 84, -14, 6, 14) + rect('p1', 118, -14, 6, 14) + rect('p1', 62, -150, 6, 150, 3) + p('p3', 'M48-150h34l12 34H36z'),
  // غرفة جدة: ركن بمظلة
  rect('p1', 8, -108, 7, 108) + rect('p1', 115, -108, 7, 108) + block('p2', 4, 44, 122, 6) + rect('p1', 0, -52, 130, 10, 5) + [0, 1, 2, 3, 4].map((i) => p(i % 2 ? 'p3' : 'p1', `M${i * 26} -132h26v26a13 13 0 0 1-26 0z`)).join('') + rect('p1', 0, -140, 130, 12, 5),
  // المحفزات: مراوح طاقة
  ([[38, 118, 44], [98, 84, 32]] as const).map(([x, h, r], i) => p('p1', `M${x - 5} 0 ${x - 2.5} ${-h}h5L${x + 5} 0z`) + p(i ? 'p2' : 'p3', [20, 140, 260].map((a) => { const q = (d: number, l: number) => `${r1(x + l * Math.cos(((a + d) * Math.PI) / 180))} ${r1(-h + l * Math.sin(((a + d) * Math.PI) / 180))}`; return `M${x} ${-h}L${q(14, r * .4)} ${q(0, r)}z`; }).join('')) + circ('p1', x, -h, 5)).join(''),
  // حوار: فقاعتا كلام
  p('p2', 'M14-150h70a14 14 0 0 1 14 14v34a14 14 0 0 1-14 14H44L26-70v-18H14A14 14 0 0 1 0-102v-34a14 14 0 0 1 14-14z') + p('p1', 'M62-84h54a14 14 0 0 1 14 14v26a14 14 0 0 1-14 14v18L98-30H62a14 14 0 0 1-14-14v-26a14 14 0 0 1 14-14z') + rect('p3', 18, -134, 60, 8, 4) + rect('p3', 18, -116, 40, 8, 4) + rect('p2', 64, -62, 48, 8, 4),
];

export interface Pile { x: number; w: number; h: number; k: number; svg: string }
export interface Term { w: number; svg: string; piles: Pile[]; steps: P3[] }
type P3 = [number, number, number];
/** المشهد كامل: كومة لكل لقاء من اللقاءات المعطاة (CAP بالكثير)، وبعدها مكان لافتة المجموع. البعد بين كومتين ثابت، فالطول ما يتبع العدد. */
export function term(counts: number[]): Term {
  if (counts.length > CAP) throw new Error(`game: ${counts.length} لقاء في المشهد والحد ${CAP}`);
  const LEAD = 34, SLOT = 154, POST = 236, steps: P3[] = [], w = LEAD + counts.length * SLOT + POST;
  const piles = counts.map((count, i): Pile => {
    const [name, ground] = ORDER[i % ORDER.length], x0 = LEAD + i * SLOT;
    let pts = SHAPES[name](count);
    if (pts.length !== count) throw new Error(`game: كومة ${i + 1} فيها ${pts.length} عملة والحضور ${count}`);
    const l = Math.min(...pts.map((q) => q[0])), W = Math.max(...pts.map((q) => q[0])) - l, H = Math.max(...pts.map((q) => q[1])), k = Math.min(1, FIT[0] / (W + Q), FIT[1] / H);
    const off = (FIT[0] - W * k) / 2, top = H * k;
    pts = pts.map(([x, y]) => [off + (x - l) * k, y * k]);
    const e = off - (Q * k) / 2, F = (W + Q) * k, mine = ground.map(([a, b, h]): P3 => [e + a * F, e + b * F, h * k]);
    mine.forEach(([a, b, h]) => steps.push([r1(x0 + a), r1(x0 + b), r1(h)]));
    const bins = new Map<number, P[]>();
    for (const q of pts) { const c = Math.round(q[0] / Q); bins.set(c, [...(bins.get(c) ?? []), q]); }
    let drawn = 0;
    const cols = [...bins.entries()].sort((a, b) => a[0] - b[0]).map(([c, qs]) => { drawn += qs.length; return `<g data-x="${c * Q}">${qs.sort((a, b) => a[1] - b[1]).map(([x, y]) => `<use href="#gm-d" x="${r1(x / k)}" y="${r1(-y / k)}"/>`).join('')}</g>`; }).join('');
    if (drawn !== count) throw new Error(`game: انرسمت ${drawn} عملة والحضور ${count}`);
    const rails = name === 'abacus' ? Array.from({ length: 10 }, (_, r) => rect('p2', 1, -(20 + r * 17) * k - 1, FIT[0] - 2, 2)).join('') + rect('p1', -5, -188 * k, 7, 188 * k, 3) + rect('p1', FIT[0] - 2, -188 * k, 7, 188 * k, 3) + rect('p1', -5, -188 * k, FIT[0] + 10, 7, 3) : '';
    const c = FIT[0] / 2, f = top + 52; // الراية ورا الكومة، وترتفع فوقها لما تنجمع عملاتها
    const flag = rect('fl', c - 2, -f, 4, f, 2) + circ('fc', c, -f - 2, 5) + `<g class="fg">${p('fc', `M${c + 2} ${r1(-f + 6)}h44l-10 13 10 13h-44z`)}</g>`;
    return { x: x0, w: FIT[0], h: Math.round(top + 12), k: Math.round(k * 1000) / 1000, svg: flag + mine.map(([a, b, h]) => step(a, b - a, h)).join('') + rails + `<g class="gm-cn"${k < 1 ? ` transform="scale(${Math.round(k * 1000) / 1000})"` : ''}>${cols}</g>` };
  });
  const last = LEAD + counts.length * SLOT;
  const svg = [0, 1].map((k) => `<use class="mid" href="#gm-m" x="${k * MID_W}"/>`).join('') + earth(w, 1) + [[LEAD - 14, 128], ...counts.map((_, i) => [LEAD + i * SLOT + 139, [96, 0, 118, 0, 104][i % 5]])].filter((q) => q[1]).map(([x, h]) => palm(x, h, .72)).join('') + bush(last + 206, 20);
  return { w, svg, piles, steps };
}
/** الأرض: شريط عشب وتحته تربة فيها طبقات هادية. */
export const earth = (w: number, i = 0) => rect('k1', -1, 14, w + 2, 200) + rect('k2', -2, 0, w + 4, 16) + p('k3', Array.from({ length: Math.ceil(w / 170) }, (_, k) => { const x = 30 + k * 170 + ((k * 53 + i * 37) % 60), y = 40 + ((k * 31 + i * 17) % 3) * 24, l = 40 + ((k * 29 + i * 11) % 4) * 14; return x + l < w ? `M${x} ${y}h${l}a5 5 0 0 1 0 10h-${l}a5 5 0 0 1 0-10z` : ''; }).join(''));
export const flagArt = (x: number) => rect('fl', x - 3, -196, 6, 196, 3) + circ('fc', x, -198, 7) + `<g class="fg">${p('fc', `M${x + 3}-186h62l-15 20 15 20h-62z`)}</g>` + block('fl', x - 16, 10, 32, 5);

/** تلال قريبة وتلال بعيدة: بلاطة تتكرر بلا فاصل، فالطبقة صغيرة مهما طالت المرحلة. */
export const MID_W = 1200, FAR_W = 900;
const hump = (c: string, x: number, w: number, h: number) => p(c, `M${x} 0C${x + w * .16} 0 ${x + w * .2} ${-h} ${x + w / 2} ${-h}S${x + w * .84} 0 ${x + w} 0z`);
export const mid = () => hump('m2', -60, 520, 150) + hump('m1', 250, 460, 104) + hump('m2', 600, 640, 182) + hump('m1', 960, 300, 88) + hump('m1', -240, 300, 88)
  + [[120, 172], [164, 140], [806, 214], [1010, 168]].map(([x, h]) => palm(x, h, .8)).join('');
export const far = () => hump('f1', -240, 620, 270) + hump('f1', 660, 620, 270) + hump('f2', 120, 720, 340) + rect('cl', 90, -470, 150, 26, 13) + rect('cl', 128, -492, 78, 30, 15) + rect('cl', 560, -408, 118, 22, 11) + rect('cl', 590, -426, 60, 26, 13) + rect('cl', 780, -520, 96, 20, 10);

// ===== الطالب =====
// الأصل بين القدمين. العقد (data-l) يحركها src/scripts/game.js مع التمرير: ساقان بركبتين، وذراعان، والجسم.
const leg = (n: number, c: string) => `<g data-l="t${n}" class="lg"><path class="${c}" d="M-7-3h14l-1 27h-12z"/><circle class="${c}" cy="24" r="6"/><g data-l="s${n}" class="ln"><path class="${c}" d="M-6 0H6L5 20H-5z"/><path class="sh" d="M-7 18H6q9 1 9 8H-7z"/></g></g>`;
const arm = (n: number, c: string) => `<g data-l="a${n}" class="ar"><path class="${c}" d="M-5-2a5 5 0 0 1 10 0V22a5 5 0 0 1-10 0z"/><circle class="fa" cy="27" r="5"/></g>`;
export const HERO = `<ellipse class="gs" cy="1" rx="30" ry="4"/><g data-l="b">${arm(2, 'h2')}${leg(2, 'l2')}${leg(1, 'l1')}<path class="bg" d="M-34-86a8 8 0 0 1 8-8h12v40h-14a8 8 0 0 1-8-8z"/><path class="bg2" d="M-36-72h18v14h-14a4 4 0 0 1-4-4z"/><path class="h1" d="M-15-84q0-16 16-16t16 16l1 34a4 4 0 0 1-4 4h-28a4 4 0 0 1-4-4z"/><path class="h2" d="M-9-99h7v24q0 8-8 8h-8v-6h4q5 0 5-5z"/>${arm(1, 'h3')}<circle class="fa" cx="6" cy="-116" r="17"/><path class="hr" d="M-14-108q-8-32 20-32 17 0 19 15-18 3-23-2-2 9-6 11 1 7-3 10z"/></g>`;
/** نسخة صغيرة ثابتة للأعضاء عند البوابات: نفس الطالب ببساطة. */
export const MINI = '<path class="l1" d="M-7-14h6V0h-6zM2-14h6V0H2z"/><rect class="bg" x="-13" y="-32" width="9" height="15" rx="3"/><path class="mb" d="M-8-28q0-7 8-7t8 7v15H-8z"/><circle class="fa" cx="1" cy="-42" r="7.5"/><path class="hr" d="M-7-39q-3-14 8-14 8 0 9 7-8 1-11-1-1 6-3 8z"/>';

// ===== البوابات: كل مجسم صغير عضو =====
export interface Gate { w: number; svg: string; at: number }
export function gate(n: number): Gate {
  const rows = n > 30 ? 8 : n > 6 ? 2 : 1, cols = Math.ceil(n / rows), sx = rows > 1 ? 23 : 26, seat = 25, L = 14;
  const bw = cols * sx + 26, gx = L + bw + 20, w = gx + 168; let tiers = '', done = 0; const people: string[] = [];
  for (let r = rows - 1; r >= 0; r--) {
    if (r) tiers += block(r % 2 ? 'g1' : 'g2', L, r * seat, bw, 8, 1);
    let row = '';
    for (let c = 0; c < cols && done < n; c++, done++) row += `<use href="#gm-p" class="n${(c * 2 + r) % 3}" x="${r1(L + 13 + sx / 2 + c * sx - (r % 2 ? 3 : -3))}" y="${-r * seat}"/>`;
    people.push(row); tiers += row;
  }
  if (done !== n) throw new Error(`game: عند البوابة ${done} مجسم والأعضاء ${n}`);
  const arch = p('ga', `M${gx} 0V-150a75 75 0 0 1 150 0V0h-34V-146a41 41 0 0 0-82 0V0z`) + p('gd', `M${gx + 34} 0V-146a41 41 0 0 1 82 0V0z`) + rect('gb', gx - 8, -14, 50, 14, 4) + rect('gb', gx + 108, -14, 50, 14, 4) + `<g class="gk" transform="translate(${gx + 75} -198)"><path class="fc ma" d="${mark(.05, -21, -12)}"/><path class="fc mb2" d="${mark(.05, -21, -12, -1)}"/></g>`;
  return { w, svg: earth(w, n) + tiers + arch, at: gx + 75 };
}

/** القواعد المقيّدة بشكل الموقع ما توصل لداخل نسخ <use>، فألوان الرموز تنكتب عليها مباشرة من متغيرات game.css. */
const PAINT: Record<string, string> = { m1: '--gm-m1', m2: '--gm-m2', f1: '--gm-f1', f2: '--gm-f2', cl: '--gm-cl', t1: '--gm-mt', t2: '--gm-mt', l1: '--gm-leg', bg: '--citrus', mb: '--gm-mb', fa: '--gm-face', hr: '--gm-hair' };
export const paint = (svg: string) => svg.replace(/ class="(\w+)"/g, (all, c) => (PAINT[c] ? ` style="fill:var(${PAINT[c]})"` : ''));
