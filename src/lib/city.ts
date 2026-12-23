// هندسة الشكل السادس «الحي»: رسم متساوي القياس (isometric) بنسبة 2:1 صحيحة، ينحسب وقت البناء من محتوى الموقع.
// الوحدة = خانة شباك وحدة. الشاشة: X = (x − y) × 12، و Y = (x + y) × 6 − z. فكل ميل في الرسم نصف عرضه بالضبط.
// كل برج لقاء من src/content/record/index.yaml: ثمان نوافذ في الدور، فارتفاعه يساوي حضوره، وعدد نوافذه يساوي الحضور حرفيًا
// (الباقي بعد آخر دور كامل يصير غرفة فوق السطح). لو ما تطابق العدد يوقف البناء.
// الأصناف (l وجه يسار، r وجه يمين، t سطح…) تلوّنها src/styles/city.css، فالليل والنهار من نفس الرسم.
const U = 12, FL = 16, LOBBY = 24, PER = 8, P = 9;
export type Pt = [number, number];
export type Box = [number, number, number, number]; // يسار، أعلى، يمين، أسفل
const r1 = (n: number) => Math.round(n * 10) / 10;
export const at = (x: number, y: number, z = 0): Pt => [r1((x - y) * U), r1(((x + y) * U) / 2 - z)];
const poly = (ps: Pt[], close = true) => `M${ps.map((p) => p.join(' ')).join('L')}${close ? 'z' : ''}`;
const el = (cls: string, d: string, more = '') => `<path class="${cls}" d="${d}"${more}/>`;

/** صندوق: الوجه اليسار (y1)، الوجه اليمين (x1)، والسطح. */
const faces = (x0: number, y0: number, x1: number, y1: number, z0: number, z1: number) => ({
  l: poly([at(x0, y1, z0), at(x1, y1, z0), at(x1, y1, z1), at(x0, y1, z1)]),
  r: poly([at(x1, y1, z0), at(x1, y0, z0), at(x1, y0, z1), at(x1, y1, z1)]),
  t: poly([at(x0, y0, z1), at(x1, y0, z1), at(x1, y1, z1), at(x0, y1, z1)]),
});
const box = (x0: number, y0: number, x1: number, y1: number, z0: number, z1: number, c = '') => {
  const f = faces(x0, y0, x1, y1, z0, z1);
  return el(`l${c}`, f.l) + el(`r${c}`, f.r) + el(`t${c}`, f.t);
};
const flat = (cls: string, x0: number, y0: number, x1: number, y1: number, z = 0) => el(cls, poly([at(x0, y0, z), at(x1, y0, z), at(x1, y1, z), at(x0, y1, z)]));

// ===== الأبراج =====
// a خانات الوجه اليسار، و 8 − a خانات اليمين. w شكل الشباك.
type Shape = 'arch' | 'tall' | 'wide' | 'sq';
const MASS: { a: number; w: Shape }[] = [
  { a: 4, w: 'arch' }, { a: 3, w: 'wide' }, { a: 5, w: 'tall' }, { a: 3, w: 'sq' }, { a: 4, w: 'wide' }, { a: 5, w: 'arch' }, { a: 3, w: 'tall' }, { a: 5, w: 'sq' }, { a: 4, w: 'tall' },
];
// بداية الشباك من طرف خانته ومساره: على الوجه اليسار الأرض تنزل يمينًا، وعلى اليمين تطلع.
const WIN: Record<Shape, [number, number, string, string]> = {
  arch: [3, 3, 'v-6q0-2.5 3-2 3 1 3 5v6z', 'v-6q0-4 3-5 3-1 3 2v6z'],
  tall: [4, 2, 'v-11l4 2v11z', 'v-11l4-2v11z'],
  wide: [2, 4, 'v-7l8 4v7z', 'v-7l8-4v7z'],
  sq: [3, 4, 'v-7l6 3v7z', 'v-7l6-3v7z'],
};
const winL = (w: Shape, x: number, y: number, z: number) => { const [dx, up, d] = WIN[w], [sx, sy] = at(x, y, z); return `M${sx + dx} ${sy + dx / 2 - up}${d}`; };
const winR = (w: Shape, x: number, y: number, z: number) => { const [dx, up, , d] = WIN[w], [sx, sy] = at(x, y, z); return `M${sx + dx} ${sy - dx / 2 - up}${d}`; };

export interface Tower { svg: string; top: Pt; foot: Pt; box: Box; floors: number; }
export function tower(count: number, i: number, cx: number, cy: number, uid = 'a'): Tower {
  const { a: A, w } = MASS[i % MASS.length], B = PER - A;
  const x0 = cx - A / 2, x1 = cx + A / 2, y0 = cy - B / 2, y1 = cy + B / 2;
  const full = Math.floor(count / PER), rest = count - full * PER;
  const roof = LOBBY + full * FL;
  let d = '', n = 0;
  for (let f = 0; f < full; f++) {
    const z = LOBBY + f * FL;
    for (let k = 0; k < A; k++) { d += winL(w, x0 + k, y1, z); n++; }
    for (let k = 0; k < B; k++) { d += winR(w, x1, y1 - k, z); n++; }
  }
  // الغرفة فوق السطح: فيها النوافذ الباقية بالعدد
  let crown = '', cz = roof;
  if (rest) {
    const ca = Math.min(A, Math.max(rest > B ? rest - B : 0, Math.ceil(rest / 2))), cb = rest - ca;
    const cw = Math.max(1, ca), cd = Math.max(1, cb), mx = (A - cw) / 2, my = (B - cd) / 2;
    const kx1 = x1 - mx, ky1 = y1 - my;
    cz = roof + FL + 5;
    crown = box(kx1 - cw, ky1 - cd, kx1, ky1, roof, cz);
    for (let k = 0; k < ca; k++) { d += winL(w, kx1 - cw + k, ky1, roof + 1); n++; }
    for (let k = 0; k < cb; k++) { d += winR(w, kx1, ky1 - k, roof + 1); n++; }
  } else {
    // حديقة سطح ومظلة خشبية بدل الغرفة
    crown = flat('g', x0 + .5, y0 + .5, x1 - .5, y1 - .5, roof) + palms([[x0 + 1, y0 + 1, 13], [x1 - .9, y1 - .9, 11]].map((v) => v)).replace(/M(-?[\d.]+) (-?[\d.]+)/g, (_, a, b) => `M${a} ${r1(+b - roof)}`);
    cz = roof + 16;
  }
  if (n !== count) throw new Error(`city: برج «${i + 1}» فيه ${n} نافذة والحضور ${count}`);
  // خطوط الأدوار: شعرة عند كل رابع دور
  let slabs = '';
  for (let f = 0; f <= full; f += 4) { const z = LOBBY + f * FL; slabs += poly([at(x0, y1, z), at(x1, y1, z), at(x1, y0, z)], false); }
  // المدخل: رواق بأعمدة، بلا نوافذ (كل نافذة = حضور)
  let door = '';
  for (let k = 0; k < A; k++) door += poly([at(x0 + k + .18, y1, 0), at(x0 + k + .82, y1, 0), at(x0 + k + .82, y1, 17), at(x0 + k + .18, y1, 17)]);
  for (let k = 0; k < B; k++) door += poly([at(x1, y1 - k - .18, 0), at(x1, y1 - k - .82, 0), at(x1, y1 - k - .82, 17), at(x1, y1 - k - .18, 17)]);
  const rim = poly([at(x0 + .3, y0 + .3, roof), at(x1 - .3, y0 + .3, roof), at(x1 - .3, y1 - .3, roof), at(x0 + .3, y1 - .3, roof)]);
  const [L] = at(x0, y1), [R] = at(x1, y0), T = at(x0, y0, cz)[1], F = at(x1, y1)[1];
  const id = `ct-${uid}${i}`;
  // المصعد الضوئي: قصّة على شكل سهم بنفس ميل الأدوار، ترتفع دورًا دورًا (الحركة في city.css)
  const [fx, fy] = at(x1, y1), H = roof + FL * 2;
  const clip = `<clipPath id="${id}c"><path class="lift" style="--h:${H}px;--f:${full + 2}" d="M${fx} ${fy - H - 10}L${R + 4} ${r1(fy - H - 10 - (R + 4 - fx) / 2)}V${fy + 4}H${L - 4}V${r1(fy - H - 10 - (fx - L + 4) / 2)}z"/></clipPath>`;
  const svg = `<g class="tw" style="--t:${i}" data-t="${i}"><path class="sh" d="${poly([at(x0, y1), at(x1, y1), at(x1, y1 + 2.2), at(x0 + 1.4, y1 + 2.2)])}"/>`
    + box(x0, y0, x1, y1, 0, roof) + el('rim', rim) + crown + el('sl', slabs) + el('do', door)
    + `<defs><path id="${id}" d="${d}"/>${clip}</defs><use href="#${id}" class="wo"/><use href="#${id}" class="wi" clip-path="url(#${id}c)"/></g>`;
  return { svg, top: [at(cx, cy)[0], T], foot: [fx, fy], box: [L, T, R, F], floors: full };
}

// ===== تفاصيل هادية: نخل، إنارة =====
const palm = (x: number, y: number, h = 26) => {
  const [a, b] = at(x, y), t = b - h;
  return { k: `M${a} ${b}q1.5 ${-h / 2} 0 ${-h}`, f: [[-11, 3], [-9, -4], [-4, -8], [3, -8], [9, -4], [11, 3], [-6, 7], [6, 7]].map(([u, v]) => `M${a} ${t}q${u * .55} ${v < 0 ? v : -4} ${u} ${v}`).join('') };
};
export const palms = (ps: number[][]) => { const q = ps.map(([x, y, h]) => palm(x, y, h)); return el('pk', q.map((p) => p.k).join('')) + el('pf', q.map((p) => p.f).join('')); };

// ===== البوابات: بلاط الممر أمام كل بوابة = عدد أعضاء المسار =====
export interface Gate { code: string; n: number }
export function gate(x0: number, y1: number, w: number, h: number, n: number, cols: number, pc = .68) {
  const th = 1.3, i = w * .2, sp = h * .52, ap = h * .8, c = w / 2;
  const F = (u: number, z: number) => at(x0 + u, y1, z).join(' ');
  const hole = `M${F(i, 0)}L${F(i, sp)}Q${F(i, sp + (ap - sp) * .75)} ${F(c, ap)}Q${F(w - i, sp + (ap - sp) * .75)} ${F(w - i, sp)}L${F(w - i, 0)}z`;
  const f = faces(x0, y1 - th, x0 + w, y1, 0, h);
  let tiles = '', done = 0;
  const px = x0 + c - (cols * pc) / 2, g = pc * .1;
  for (let r = 0; done < n; r++) for (let k = 0; k < cols && done < n; k++, done++) {
    const X = px + k * pc, Y = y1 + .35 + r * pc;
    tiles += poly([at(X + g, Y + g), at(X + pc - g, Y + g), at(X + pc - g, Y + pc - g), at(X + g, Y + pc - g)]);
  }
  const jamb = poly([at(x0 + i, y1, 0), at(x0 + i, y1 - th, 0), at(x0 + i, y1 - th, sp + 4), at(x0 + i, y1, sp)]);
  const frame = `M${F(i * .5, 0)}V${r1(at(x0 + i * .5, y1, h * .9)[1])}L${F(w - i * .5, h * .9)}V${at(x0 + w - i * .5, y1, 0)[1]}`;
  return el('tile', tiles) + el('r', jamb) + el('l', f.l + hole, ' fill-rule="evenodd"') + el('r', f.r) + el('t', f.t) + el('sl', frame + hole);
}

// ===== الساحة: أربع قواعد للقيم، وخط الاختبار مرصوف على الأرض =====
export function square(x0: number, y0: number, s: number, plinths = 4) {
  let grid = ''; const step = s / 12;
  for (let k = 1; k < 12; k++) grid += poly([at(x0 + k * step, y0), at(x0 + k * step, y0 + s)], false) + poly([at(x0, y0 + k * step), at(x0 + s, y0 + k * step)], false);
  const q = (u: number, v: number) => at(x0 + u * s, y0 + v * s);
  const pts = [[.06, .84], [.26, .64], [.36, .72], [.55, .37], [.63, .45], [.85, .05]].map(([u, v]) => q(u, v));
  const stops = [[.06, .84], [.26, .64], [.55, .37], [.85, .05]].map(([u, v]) => q(u, v));
  const pl = [[.14, .42], [.42, .14], [.64, .94], [.94, .64]].slice(0, plinths).sort((a, b) => a[0] + a[1] - b[0] - b[1]);
  return flat('pz', x0, y0, x0 + s, y0 + s) + el('gr', grid) + el('zg', poly(pts, false))
    + stops.map(([a, b], k) => `<ellipse class="zs${k === 3 ? ' on' : ''}" cx="${a}" cy="${b}" rx="9" ry="4.5"/>`).join('')
    + pl.map(([u, v], k) => { const X = x0 + u * s, Y = y0 + v * s, h = [64, 64, 30, 30][k]; return flat('sh', X - 1, Y + 1, X + 1.3, Y + 2.4) + box(X - 1.3, Y - 1.3, X + 1.3, Y + 1.3, 0, 5, ' p') + box(X - .9, Y - .9, X + .9, Y + .9, 5, h) + box(X - 1.1, Y - 1.1, X + 1.1, Y + 1.1, h, h + 4, ' c'); }).join('');
}

// ===== الكشك =====
export function kiosk(cx: number, cy: number, label = '') {
  const x0 = cx - 2.8, x1 = cx + 2.8, y0 = cy - 1.8, y1 = cy + 1.4, h = 34;
  const wall = (u0: number, u1: number, z0: number, z1: number) => poly([at(x0 + u0, y1, z0), at(x0 + u1, y1, z0), at(x0 + u1, y1, z1), at(x0 + u0, y1, z1)]);
  let aw = ''; const n = 8, w = 5.6 / n;
  for (let k = 0; k < n; k++) aw += el(k % 2 ? 'aw' : 'aw b', poly([at(x0 + k * w, y1, 33), at(x0 + (k + 1) * w, y1, 33), at(x0 + (k + 1) * w, y1 + 1.5, 24), at(x0 + k * w, y1 + 1.5, 24)]) + poly([at(x0 + k * w, y1 + 1.5, 24), at(x0 + (k + 1) * w, y1 + 1.5, 24), at(x0 + (k + 1) * w, y1 + 1.5, 20), at(x0 + k * w, y1 + 1.5, 20)]));
  const side = el('aw', poly([at(x1, y1, 33), at(x1, y1 + 1.5, 24), at(x1, y1 + 1.5, 20), at(x1, y1, 20)]));
  // رف الصحف قدام الكشك
  let papers = ''; for (let k = 0; k < 6; k++) papers += poly([at(x0 + .35 + k * .85, y1, 5), at(x0 + 1 + k * .85, y1, 5), at(x0 + 1 + k * .85, y1, 15), at(x0 + .35 + k * .85, y1, 15)]);
  const sx0 = cx - 2.3, sw = 4.6, sy = cy + .4, z = h + 6, sh = 30;
  const [tx, ty] = at(sx0 + sw / 2, sy, z + 6);
  return el('sh', poly([at(x0, y1), at(x1, y1), at(x1, y1 + 2.4), at(x0 + 1, y1 + 2.4)])) + box(x0, y0, x1, y1, 0, h) + el('do', wall(.3, 5.3, 4, 19)) + el('pp', papers)
    + el('ln', [.6, 4].map((u) => poly([at(sx0 + u, sy, h), at(sx0 + u, sy, z)], false)).join('')) + box(sx0, sy - .35, sx0 + sw, sy, z, z + sh, ' s') + aw + side
    + (label ? `<text class="num" transform="matrix(1 .5 0 1 ${tx} ${ty})" text-anchor="middle">${label}</text>` : '');
}

// ===== الجسر والقناة =====
export function bridge(x0: number, x1: number, y0: number, y1: number) {
  const N = 20, up = (t: number) => 30 * Math.sin(Math.PI * t), y = (t: number) => y0 + (y1 - y0) * t;
  const T = Array.from({ length: N + 1 }, (_, k) => k / N);
  const edge = (x: number, z = 0) => T.map((t) => at(x, y(t), up(t) + z));
  // جنب الجسر: قوس واحد مفتوح فوق الماء
  const under = T.filter((t) => t >= .16 && t <= .84).map((t) => at(x1, y(t), Math.max(0, 20 * Math.sin((Math.PI * (t - .16)) / .68))));
  const side = poly([...edge(x1), ...[...under].reverse()]);
  const rail = (x: number) => poly(edge(x, 9), false) + T.filter((_, k) => k % 2 === 0).map((t) => poly([at(x, y(t), up(t)), at(x, y(t), up(t) + 9)], false)).join('');
  const mid = (x0 + x1) / 2;
  return el('rl', rail(x0)) + el('t w', poly([...edge(x0), ...edge(x1).reverse()])) + el('gr', poly(edge(mid), false)) + el('r', side) + el('rl', rail(x1));
}
const boat = (x: number, y: number) => {
  const [a, b] = at(x, y);
  return `<g class="bo"><path class="l" d="M${a - 17} ${b - 7}q14 12 32 14l5-12q-20 4-37-2z"/><path class="ln" d="M${a - 1} ${b - 4}v-40"/><path class="sa" d="M${a - 1} ${b - 47}q19 14 16 38-9 3-16 2z"/></g>`;
};

// ===== المكتبة، والأرض الفاضية (رؤوس الصفحات الداخلية) =====
/** المكتبة: كتب مرصوصة، كل كتاب دور. */
export function library(cx: number, cy: number) {
  const lay: [number, number, number, number, string][] = [[-3.6, -2.6, 7, 13, ''], [-3, -2.2, 6.2, 11, ' p'], [-3.4, -2.4, 6.4, 14, ''], [-2.6, -2, 5.6, 10, ' s'], [-3, -2.2, 5.8, 12, '']];
  let z = 0, s = flat('sh', cx - 3.4, cy + 1.6, cx + 3.6, cy + 4.4);
  for (const [dx, dy, w, h, c] of lay) {
    const x0 = cx + dx, y0 = cy + dy, x1 = x0 + w, y1 = y0 + 5;
    s += box(x0, y0, x1, y1, z, z + h, c);
    // حافة الورق على الوجه اليمين
    s += el('pp', poly([at(x1, y1 - .2, z + 2.5), at(x1, y0 + .1, z + 2.5), at(x1, y0 + .1, z + h - 2.5), at(x1, y1 - .2, z + h - 2.5)]));
    s += el('sl', poly([at(x0 + 1, y1, z), at(x0 + 1, y1, z + h)], false) + poly([at(x1 - 1, y1, z), at(x1 - 1, y1, z + h)], false));
    z += h;
  }
  return s;
}
/** أرض مسوّرة بلا مبنى: صفحة الخطأ. */
export function emptyPlot(cx: number, cy: number) {
  const s = 4.4, H = 118, x0 = cx - s, x1 = cx + s, y0 = cy - s, y1 = cy + s;
  const post = (x: number, y: number) => poly([at(x, y), at(x, y, 13)], false);
  let f = ''; for (let k = 0; k <= 8; k++) { const u = (k / 8) * s * 2; f += post(x0 + u, y0) + post(x0, y0 + u); }
  let g = ''; for (let k = 0; k <= 8; k++) { const u = (k / 8) * s * 2; if (k < 3 || k > 5) g += post(x0 + u, y1); g += post(x1, y0 + u); }
  const b = 2.4, ghost = faces(cx - b, cy - b, cx + b, cy + b, 0, H);
  return flat('pz', x0, y0, x1, y1) + el('rl', f + poly([at(x0, y1, 13), at(x0, y0, 13), at(x1, y0, 13)], false)) + el('gh', ghost.l + ghost.r + ghost.t)
    + el('rl', g + poly([at(x1, y0, 13), at(x1, y1, 13), at(cx + 1.7, y1, 13)], false) + poly([at(x0, y1, 13), at(cx - 1.7, y1, 13)], false));
}

// ===== الحي كامل =====
const rnd = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
export interface City { view: Box; svg: string; towers: Tower[]; spots: Record<string, Pt>; stops: Record<string, Box>; gates: Pt[]; route: Record<string, Pt[]>; }
export function city(counts: number[], gates: number[], issue: string): City {
  const N = counts.length;
  // العمود c = i − j مكانه الأفقي، و d = i + j عمقه. كل برج في عمود لحاله، فما يغطي برج نوافذ برج. الأول يمين.
  const deep = [0, 1, 2, 1, 0, 1, 2, 1, 0];
  const spot = counts.map((_, i) => { const c = (N - 1) / 2 - i, d = deep[i % 9] - (N > 9 ? 1 : 0); return { c, d, x: ((d + c) / 2) * P, y: ((d - c) / 2) * P }; });
  const towers = counts.map((n, i) => tower(n, i, spot[i].x, spot[i].y));
  const taken = new Set(spot.map((s) => `${s.c},${s.d}`));
  const cell = (i: number, j: number) => `${i - j},${i + j}`;
  const zone = (is: number[], js: number[]) => is.forEach((i) => js.forEach((j) => taken.add(cell(i, j))));
  zone([4, 5], [-1, 0]); zone([2, 3], [1, 2]); zone([0], [3]);
  // حدائق منخفضة قدام طريق العربة وقدام الأبراج، حتى ما يغطي شي على شي
  const park = new Set([[4, 1], [5, 1], [4, 2], [1, 3], [2, 3], [3, 3], [1, 4], [1, 2], [4, 3], [0, 2], [6, 0], [6, 1], [7, 0], [7, 1], [0, 4], [-1, 4], [-1, 3]].map(([i, j]) => cell(i, j)));
  const W0 = 41, W1 = 49.5; // ضفتا القناة على محور y
  const plate: string[] = [], rows = new Map<number, string>();
  const add = (d: number, s: string) => rows.set(d, (rows.get(d) ?? '') + s);
  for (let d = -5; d <= 19; d++) {
    // طبقتان: الخلفي من الصف ثم الأمامي، حتى ما تبان خطوط صندوق من خلف صندوق
    const lay = [['', '', ''], ['', '', '']], gp: number[][] = [];
    for (let c = -13; c <= 13; c++) {
      if ((c + d) % 2 || (d > 10 && (c > 4 || c < 4 - d))) continue;
      const i = (d + c) / 2, j = (d - c) / 2, X = i * P, Y = j * P, key = `${c},${d}`;
      if (Y > W0 - 5 && Y < W1 + 1) continue;
      const Yy = Y > W1 ? Y + 1.5 : Y, big = 3.3;
      const inZone = taken.has(key) && !spot.some((s) => s.c === c && s.d === d);
      if (!inZone) plate.push(`<path class="pl" style="--d:${d}" d="${poly([at(X - big, Yy - big), at(X + big, Yy - big), at(X + big, Yy + big), at(X - big, Yy + big)])}"/>`);
      if (taken.has(key)) continue;
      const h = rnd(i, j);
      if (park.has(key) || (h < .2 && d > -2)) { [[-2, -1.6], [.4, -2.2], [2.2, .4], [-1.4, 1.8], [1.2, 2.2]].forEach(([u, v], k) => { if (rnd(i + k, j) > .5) gp.push([X + u, Yy + v, 18 + 12 * rnd(j, i + k)]); }); continue; }
      const cap = d < -1 ? 78 : d < 1 ? 40 : 26;
      const cut = h > .6 ? [[-3, -3, .2, 3], [.8, -3, 3, 3]] : h > .4 ? [[-3, -3, 3, -.4], [-3, .3, 3, 3]] : [[-2.8, -2.8, 2.8, 2.8]];
      cut.forEach(([a, b, e, f], k) => { const z = 10 + (cap - 10) * rnd(i * 3 + k, j * 5), q = faces(X + a, Yy + b, X + e, Yy + f, 0, r1(z)); lay[k][0] += q.l; lay[k][1] += q.r; lay[k][2] += q.t; });
    }
    add(d, `<g class="cx" style="--d:${d}">${lay.map(([l, r, t]) => (l ? el('l', l) + el('r', r) + el('t', t) : '')).join('')}${gp.length ? palms(gp) : ''}</g>`);
  }
  // القناة والضفتان
  const far = 150, wave: string[] = [];
  for (let k = 0; k < 46; k++) { const x = -70 + k * 4.1 + 2 * rnd(k, 3), y = W0 + 1.4 + (W1 - W0 - 2.6) * rnd(k, 7), n = 1 + 1.6 * rnd(k, 9); wave.push(poly([at(x, y), at(x + n, y)], false)); }
  const canal = flat('wa', -far, W0, far, W1) + el('wl', poly([at(-far, W0), at(far, W0)], false) + poly([at(-far, W1), at(far, W1)], false)) + el('wv', wave.join(''));
  spot.forEach((s, i) => add(s.d, towers[i].svg));
  // البوابات: صف واحد على محور x، الأكبر للمسار الأكبر
  const GY = -8.6, gs: [number, number, number, number][] = [[31.9, 7.4, 104, 8], [41, 4.4, 72, 2], [46.6, 3.6, 60, 1]];
  const order = gates.map((n, k) => ({ n, g: gs[k] })).filter((x) => x.g);
  const gp: Pt[] = order.map(({ g }) => at(g[0] + g[1] / 2, GY - .6, g[2]));
  add(3, order.map(({ n, g }) => gate(g[0], GY, g[1], g[2], n, g[3])).join('') + palms([[40.2, -1, 24], [45.4, -3, 28], [49, 0, 24], [41, 2.6, 26]]));
  add(3.5, square(14.6, 5.6, 15.8) + palms([[13.2, 21.8, 22], [30.8, 21.6, 26], [30.6, 5.4, 24]]));
  add(4, `<g>${flat('pl z', -3.3, 23.7, 3.3, 30.3)}${kiosk(0, 26.8, issue)}</g>`);
  add(7.5, canalDetail());
  function canalDetail() { return boat(8, 45.6) + bridge(-6.2, -2.8, W0 - 1.2, W1 + 1.2); }
  const svg = `<g class="gd">${plate.join('')}${canal}</g>` + [...rows].sort((a, b) => a[0] - b[0]).map(([, s]) => s).join('');
  const c0 = towers.reduce<Box>((b, t) => [Math.min(b[0], t.box[0]), Math.min(b[1], t.box[1]), Math.max(b[2], t.box[2]), Math.max(b[3], t.box[3])], [1e9, 1e9, -1e9, -1e9]);
  const sq = at(22.5, 13.5), ks = at(0, 26.8), br = at(-4.5, 45);
  return {
    view: [-1500, -620, 3000, 1800], svg, towers, gates: gp,
    spots: { events: [at(...([spot[Math.floor(N / 2)].x, spot[Math.floor(N / 2)].y] as const))[0], towers[Math.floor(N / 2)].top[1]], membership: [gp[0][0], gp[0][1]], square: [sq[0], sq[1] - 74], newsletter: [ks[0] + 5, ks[1] - 74], contact: [br[0], br[1] - 40] },
    stops: { hero: [c0[0] - 70, c0[1], Math.max(c0[2], 640) + 20, 285], gates: [410, 40, 760, 330], square: [sq[0] - 215, sq[1] - 120, sq[0] + 215, sq[1] + 110], kiosk: [ks[0] - 135, ks[1] - 100, ks[0] + 135, ks[1] + 70], bridge: [br[0] - 190, br[1] - 110, br[0] + 230, br[1] + 90] },
    // طريق العربة: على الشوارع فقط، زاوية بزاوية
    route: { hero: [at(13.5, 4.5)], towers: [at(4.5, 4.5)], gates: [at(31.5, 4.5), at(40, 4.5)], square: [at(32, 4.5), at(32, 14)], kiosk: [at(32, 22.7), at(4.9, 22.7)], bridge: [at(4.9, 31.5), at(-4.5, 31.5), at(-4.5, 39)] },
  };
}
/** العربة: زائر الحي. صندوق صغير يمشي مع الأقسام. */
export const cart = () => flat('sh', -1.1, .6, 1.2, 1.5) + box(-1, -.6, 1, .6, 2, 12, ' c') + el('do', poly([at(-.8, .6, 6), at(.8, .6, 6), at(.8, .6, 10), at(-.8, .6, 10)]) + poly([at(1, .4, 6), at(1, -.4, 6), at(1, -.4, 10), at(1, .4, 10)]));
