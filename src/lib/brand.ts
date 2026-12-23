// رسم شكل «الهوية» (brand)، كله ينحسب وقت البناء:
// ١) أسهم فكرة الشعار الثلاثة (دعم، مقاومة، انطلاق) مجسّمة. حدودها مأخوذة بالبكسل من الملفات الأصلية في public/brand/logo-idea، والسماكة مضافة.
// ٢) سهم لكل لقاء ارتفاعه بالحضور. ٣) خلية لكل عضو. ٤) سهم كبير خلاياه بعدد حالات الحضور.
export type Pt = [number, number];
type V = [number, number, number?]; // نقطة، ونصف قطر الزاوية
const r1 = (n: number) => Math.round(n * 10) / 10;
export const CAP = 9; // الرسم لآخر 9 لقاءات، والمجاميع من كل البيانات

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

/** سهم لقاء: واقف على الأرض، ارتفاعه من القاعدة للرأس بنسبة الحضور. top: ارتفاع أعلى سهم */
export function bar(count: number, max: number, top = 232) {
  const h = Math.round((count / max) * top), D: Pt = [9, -5], cx = 25.5, head = 25;
  const p = smooth([[cx - 11.5, 0], [cx - 11.5, -(h - head)], [cx - 21, -(h - head), 2], [cx, -h, 2], [cx + 21, -(h - head), 2], [cx + 11.5, -(h - head)], [cx + 11.5, 0]]);
  return { h, w: 60, box: `0 ${-(h + 8)} 60 ${h + 8}`, svg: `${sides(p, D, 0.5)}<path class="f" d="${poly(p)}"/><path class="g" d="M${cx - 11.5} 0V${-(h - head)}H${cx - 21}L${cx} ${-h}V0Z"/>` };
}

// بأرقام صحيحة على مقياس مضاعف، حتى يبقى الرسم خفيفًا
const hex = (x: number, y: number, r: number) => { const w = Math.round(r * 1.732), q = Math.round(r), X = Math.round(x * 2), Y = Math.round((y - r) * 2); return `M${X} ${Y}l${w} ${q}v${2 * q}l-${w} ${q}-${w}-${q}v-${2 * q}z`; };
/** خلية لكل عضو، من الوسط لبرا. groups: عدد كل مسار بالترتيب، والأصغر في الوسط */
export function comb(groups: { code: string; n: number }[], r = 10) {
  const n = groups.reduce((s, g) => s + g.n, 0), cells: Pt[] = [], dirs = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]];
  const put = (q: number, s: number) => cells.push([r * 1.732 * (q + s / 2), r * 1.5 * s]);
  if (n) put(0, 0);
  for (let ring = 1; cells.length < n; ring++) { let q = 0, s = -ring; for (const [a, b] of dirs) for (let k = 0; k < ring && cells.length < n; k++) { put(q, s); q += a; s += b; } }
  if (cells.length !== n) throw new Error(`شكل «الهوية»: خلايا الأعضاء ${cells.length} والأعضاء ${n}`);
  const m = Math.max(1, ...cells.map(([x, y]) => Math.max(Math.abs(x), Math.abs(y)))) + r + 1;
  let i = 0; const inner = [...groups].sort((a, b) => a.n - b.n);
  // على دفعات، حتى تمتلي من الوسط
  const parts = inner.flatMap((g) => { const own = cells.slice(i, (i += g.n)), step = Math.ceil(own.length / Math.max(1, Math.round(own.length / 24))) || 1; return Array.from({ length: Math.ceil(own.length / step) }, (_, k) => ({ c: g.code, l: own.slice(k * step, (k + 1) * step) })); });
  return { box: `${Math.floor(-m * 2)} ${Math.floor(-m * 2)} ${Math.ceil(m * 4)} ${Math.ceil(m * 4)}`, svg: parts.map((p, k) => `<path class="p c-${p.c}" style="--i:${k}" d="${p.l.map(([x, y]) => hex(x, y, r * 0.88)).join('')}"/>`).join('') };
}

const inside = (p: Pt[], x: number, y: number) => { let on = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) on = !on; return on; };
/** السهم المنطلق من خلايا: خلية لكل حالة حضور، مرتبة من القاعدة للرأس لقاءً بعد لقاء. فوق 2000 تصير الخلية بعشر حالات. */
export function swarm(counts: number[]) {
  const total = counts.reduce((a, b) => a + b, 0), unit = total > 2000 ? 10 : 1, n = Math.ceil(total / unit);
  // سهم أعرض من سهم الشعار حتى تبان الخلايا
  const shape: Pt[] = [[0, 600], [262, 158], [150, 92], [520, 0], [560, 372], [452, 308], [279, 600]], ax = 0.51, ay = -0.86;
  const lay = (r: number) => { const out: Pt[] = []; for (let j = 0, y = r; y < 600; j++, y += r * 1.5) for (let x = (j % 2) * r * 0.866; x < 562; x += r * 1.732) if (inside(shape, x, y)) out.push([x, y]); return out; };
  let lo = 2, hi = 80; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (lay(m).length >= n) lo = m; else hi = m; }
  const r = lo, cells = lay(r).sort((a, b) => a[0] * ax + a[1] * ay - (b[0] * ax + b[1] * ay)); cells.splice(0, cells.length - n);
  if (cells.length !== n) throw new Error(`شكل «الهوية»: خلايا الحضور ${cells.length} والمطلوب ${n}`);
  // دفعة لكل لقاء، ولو كثرت اللقاءات تنجمع في 9 دفعات
  const per = Math.ceil(counts.length / CAP), cuts: number[] = []; let s = 0;
  counts.forEach((c, i) => { s += c; if ((i + 1) % per === 0 || i === counts.length - 1) cuts.push(Math.round((s / total) * n)); });
  const svg = cuts.map((c, i) => `<path class="p${i % 2 ? ' o' : ''}" style="--i:${i}" d="${cells.slice(cuts[i - 1] ?? 0, c).map(([x, y]) => hex(x, y, r * 0.84)).join('')}"/>`).join('');
  return { unit, each: per === 1, box: '-16 -16 1152 1232', svg };
}
/** سهم صغير لكل لقاء، صفوف في مساحة ثابتة */
export function flock(n: number) {
  const cols = Math.max(3, Math.ceil(Math.sqrt(n))), rows = Math.ceil(n / cols), s = 60;
  return { box: `0 -8 ${cols * s + 8} ${Math.max(rows, cols) * s + 8}`, svg: Array.from({ length: n }, (_, i) => {
    const x = (i % cols) * s + 4, y = (Math.max(rows, cols) - Math.floor(i / cols)) * s - 6, p: Pt[] = [[x, y], [x + 16, y - 27], [x + 8, y - 32], [x + 44, y - 46], [x + 48, y - 8], [x + 40, y - 13], [x + 32, y]];
    return `<g class="p" style="--i:${Math.round((i * 8) / Math.max(8, n - 1))}">${sides(p, [6, -4])}<path class="f" d="${poly(p)}"/></g>`;
  }).join('') };
}
/** سداسي كبير مدوّر للخلفية */
export const bigHex = poly(smooth([[50, 0, 9], [98, 28, 9], [98, 84, 9], [50, 112, 9], [2, 84, 9], [2, 28, 9]]));
/** خطوط التدفق الرفيعة على خلفية الخريطة */
export const flow = Array.from({ length: 11 }, (_, i) => `M-20 ${20 + i * 13}C${180 - i * 6} ${10 + i * 24} ${300 + i * 9} ${250 - i * 12} ${640 + i * 14} ${-30 + i * 4}`).join('');

/** صورة اللقاء: بكلمة من عنوانه (نفس مطابقة «الحي» و«السهم»). وما ينقص ما ينكتب. */
export const PICS: [string, string][] = [['التعريفي', 'intro-meeting'], ['خطوتك الاستثمارية', 'investment-step'], ['بوصلة الاستثمار', 'investment-compass'], ['العالمي للمحاسبة', 'beyond-numbers'], ['EY', 'tax-workshop-ey'], ['غرفة جدة', 'riyadiyoon-booth']];
