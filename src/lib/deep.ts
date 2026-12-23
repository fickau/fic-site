// رسم شكل «الأعماق»: ينحسب وقت البناء من محتوى الموقع، ولا رقم مكتوب هنا.
// - سرب لكل لقاء من src/content/record/index.yaml: عدد السمك = عدد الحضور حرفيًا (لو اختلف يوقف البناء).
// - محار لكل مسار عضوية: عدد اللؤلؤ = عدد الأعضاء حرفيًا.
// - معالم الشعاب (قائمة الموقع) وكائنات القيم: أقواس ودوائر بس، بنفس السماكات. الألوان كلها في src/styles/deep.css.
type Pt = [number, number];
const r = Math.round, r1 = (n: number) => Math.round(n * 10) / 10;
const p = (cls: string, d: string, more = '') => `<path class="${cls}" d="${d}"${more}/>`;
const c = (cls: string, x: number, y: number, q: number) => `<circle class="${cls}" cx="${r1(x)}" cy="${r1(y)}" r="${r1(q)}"/>`;
const e = (cls: string, x: number, y: number, a: number, b: number) => `<ellipse class="${cls}" cx="${r1(x)}" cy="${r1(y)}" rx="${r1(a)}" ry="${r1(b)}"/>`;
/** مولّد عشوائي ببذرة ثابتة: نفس الرسم في كل بناء. */
const seeded = (s: number) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// ===== الأسراب =====
// كل تشكيل: عمود فقري (منحنى من الرأس للذيل) وعرض على طوله. المساحة لكل سمكة ثابتة في كل الأسراب، فمساحة السرب تساوي حضوره.
export const STEP = 41, LANE = 20; // بين سمكة وسمكة على الطول، وبين صف وصف
interface Form { at: (t: number) => Pt; w: (t: number) => number; ratio: number }
const { sin, cos, PI, pow, sqrt, max, min, hypot, atan2, abs } = Math;
const leaf = (a: number, b: number) => (t: number) => pow(t, a) * pow(1 - t, b) / (pow(a / (a + b), a) * pow(b / (a + b), b));
const arc = (from: number, to: number) => (t: number): Pt => { const a = ((from + (to - from) * t) * PI) / 180; return [cos(a), sin(a)]; };
const FORMS: Form[] = [
  { at: (t) => [t * 2.5, .2 * sin(t * 4.4)], w: leaf(.42, .8), ratio: .43 }, // السرب الكبير: مقدمة عريضة وذيل يستدق
  { at: (t) => [t * 2.5, .34 * sin(t * PI * 1.9)], w: leaf(.35, .4), ratio: .19 }, // شريط متموّج
  { at: arc(200, 372), w: leaf(.5, .6), ratio: .34 }, // هلال
  { at: (t) => [t * 2.2, -.5 * t * t], w: leaf(.6, .5), ratio: .3 }, // صاعد
  { at: arc(-80, 236), w: leaf(.3, .35), ratio: .3 }, // دوّامة
  { at: (t) => [t * 2.4, .3 * cos(t * PI * 1.2)], w: leaf(.34, .75), ratio: .31 }, // موجة
  { at: arc(170, 20), w: leaf(.45, .55), ratio: .27 }, // قوس تحت
  { at: (t) => [t * 2.3, .52 * t], w: leaf(.36, .95), ratio: .34 }, // نازل
  { at: (t) => [t * 2.4, -.3 * sin(t * PI)], w: leaf(.5, .5), ratio: .25 }, // قنطرة
];
export interface School { n: number; w: number; h: number; layers: string[] }
export function school(n: number, i: number, flip = false): School {
  const f = FORMS[i % FORMS.length], rnd = seeded(100 + i * 17), S = 600;
  const raw = Array.from({ length: S + 1 }, (_, k) => f.at(k / S));
  const len = [0]; for (let k = 1; k <= S; k++) len.push(len[k - 1] + hypot(raw[k][0] - raw[k - 1][0], raw[k][1] - raw[k - 1][1]));
  const fill = (K: number) => {
    const out: { x: number; y: number; a: number; t: number }[] = [], lanes = Math.ceil((f.ratio * K) / LANE);
    // كل صف يمشي على منحناه هو، فالمسافة بين السمك ثابتة حتى في اللفّات، والصفوف متخالفة مثل الطوب
    for (let j = -lanes; j <= lanes; j++) {
      const o = j * LANE, off = (k: number): Pt => { const [ax, ay] = raw[k], [bx, by] = raw[min(S, k + 1)], [cx, cy] = raw[max(0, k - 1)], a = atan2(by - cy, bx - cx); return [ax * K - sin(a) * o, ay * K + cos(a) * o]; };
      let run = (abs(j) % 2 ? .5 : 0) * STEP, last = off(0);
      for (let k = 1; k < S; k++) {
        const q = off(k), t = len[k] / len[S]; run += hypot(q[0] - last[0], q[1] - last[1]); const dx = q[0] - last[0], dy = q[1] - last[1]; last = q;
        if (run < STEP) continue; run -= STEP;
        if (abs(o) <= f.w(t) * f.ratio * K) out.push({ x: q[0], y: q[1], a: atan2(dy, dx), t });
      }
    }
    out.sort((a, b) => a.t - b.t);
    return out;
  };
  let K = 60, fish = fill(K); while (fish.length < n) { K += 1.5; fish = fill(K); }
  fish = fish.slice(0, n); // الزايد ينشال من آخر الذيل
  if (fish.length !== n) throw new Error(`deep: سرب «${i + 1}» فيه ${fish.length} سمكة والحضور ${n}`);
  const pts = fish.map((q) => {
    // الرأس عند بداية المنحنى: الاتجاه عكس المشي على العمود الفقري
    let x = q.x + (rnd() - .5) * 7, y = q.y + (rnd() - .5) * 5, dx = -cos(q.a), dy = -sin(q.a);
    if (flip) { x = -x; dx = -dx; }
    const left = dx < 0, deg = (atan2(dy, dx) * 180) / PI, turn = r((left ? deg - 180 : deg) + (rnd() - .5) * 8);
    return { x, y, turn: ((turn + 540) % 360) - 180, id: (left ? 'l' : 'r') + (rnd() < .3 ? 's' : ''), t: q.t };
  });
  const pad = 26, x0 = min(...pts.map((q) => q.x)) - pad, y0 = min(...pts.map((q) => q.y)) - pad;
  const cut = [.24, .62, 9], layers = ['', '', ''];
  let drawn = 0;
  for (const q of pts) {
    const k = cut.findIndex((v) => q.t < v);
    layers[k] += `<use href="#${q.id}" transform="translate(${r(q.x - x0)} ${r(q.y - y0)})rotate(${q.turn})"/>`; drawn++;
  }
  if (drawn !== n) throw new Error('deep: عدد السمك المرسوم غير مطابق');
  return { n, w: r(max(...pts.map((q) => q.x)) - x0 + pad), h: r(max(...pts.map((q) => q.y)) - y0 + pad), layers };
}
/** رموز السمكة: عدسة من قوسين وذيل مثلث، ظهر فاتح وبطن أغمق. l تسبح يسار، r يمين، و s الأصغر. */
export const fishDefs = () => {
  const one = (m: number, s: number) => {
    const X = (n: number) => r1(n * m * s), Y = (n: number) => r1(n * s);
    return p('fb', `M${X(-19)} 0Q${X(-4)} ${Y(11.5)} ${X(10)} 0z`) + p('fa', `M${X(-19)} 0Q${X(-4)} ${Y(-11.5)} ${X(10)} 0zM${X(8)} 0L${X(20)} ${Y(-7.5)} ${X(16)} 0 ${X(20)} ${Y(7.5)}z`) + `<circle class="fe" cx="${X(-11.5)}" cy="${Y(-1.4)}" r="${r1(1.5 * s)}"/>`;
  };
  return ([['l', 1, 1], ['r', -1, 1], ['ls', 1, .8], ['rs', -1, .8]] as const).map(([id, m, s]) => `<g id="${id}">${one(m, s)}</g>`).join('');
};

// ===== القارب: سنبوك خشبي بشراع مثلث، ماشي يسار حتى يطلع الشراع مع سهم الشعار =====
export const BOAT = { w: 660, h: 540, water: 418, logo: [330, 178, 186] as [number, number, number] };
export const boat = () => {
  const rope = 'M296 92L34 312M296 92L596 300M516 44L596 300';
  const hull = 'M22 306C86 350 188 374 300 374C404 374 496 350 560 306L612 292C614 350 598 424 566 478L214 484C146 462 66 396 22 306z';
  return p('bl', rope)
    // الشراع الخلفي ثم الصاري والشراع الكبير
    + p('bs2', 'M462 300Q560 190 640 92Q636 210 604 286Q530 306 462 300z') + p('bm', 'M548 330L560 150')
    + p('bm', 'M318 380L294 82')
    + p('bs', 'M74 318Q300 190 520 26Q528 190 474 340Q270 372 74 318z') + p('bf', 'M414 100Q420 230 384 350M300 178Q304 266 286 350M186 247Q190 300 182 340')
    + p('by', 'M56 330Q300 196 536 12') + p('by', 'M452 310Q560 194 650 80') + p('bp', 'M294 82l-46 9 46 13z')
    + p('bh', hull) + p('bh2', 'M300 374C404 374 496 350 560 306L612 292C614 350 598 424 566 478L400 481C420 440 400 400 300 374z')
    + p('bw', 'M36 326C98 366 196 390 300 390C408 390 502 364 566 322L611 310') + p('bt', 'M62 356C130 400 210 412 304 412C416 412 520 390 602 352M104 398C170 436 230 442 304 442C410 442 510 428 586 402')
    + p('bg', 'M528 356v-13q8-10 16 0v9zM560 342v-13q8-10 16 0v9z') + p('bh', 'M566 478L604 384 632 392 604 486z');
};

// ===== المحار واللؤلؤ =====
/** مروحة محارة: حافتها أقواس متساوية وأضلاعها من المفصل. cy المفصل، وتنفتح لفوق (up) أو لتحت. */
export function fan(cx: number, cy: number, rx: number, ry: number, ribs: number, up = true, cls = 's') {
  const m = up ? -1 : 1, P = Array.from({ length: ribs + 1 }, (_, k) => { const a = PI * (1 - k / ribs); return [r1(cx + cos(a) * rx), r1(cy + m * sin(a) * ry)] as Pt; });
  const q = r1((PI * rx) / ribs / 2 * 1.02);
  const edge = P.map(([x, y], k) => (k ? `A${q} ${r1(q * min(1.15, ry / rx + .35))} 0 0 ${up ? 1 : 0} ${x} ${y}` : `M${x} ${y}`)).join('');
  const base = `L${r1(cx + rx * .16)} ${r1(cy - m * ry * .06)}H${r1(cx - rx * .16)}z`;
  return p(cls, edge + base) + p(cls + 'r', P.slice(1, -1).map(([x, y]) => `M${r1(cx + (x - cx) * .12)} ${r1(cy + (y - cy) * .1)}L${r1(cx + (x - cx) * .94)} ${r1(cy + (y - cy) * .94)}`).join(''));
}
export interface Bed { n: number; w: number; h: number; back: string; pearls: string; front: string; hinge: Pt }
const D = 25; // قطر اللؤلؤة: واحد في المحارات الثلاث
export function bed(n: number, i: number): Bed {
  // كومة: كل صف أقل من اللي تحته بوحدة، والصف الأعلى ياخذ الباقي
  const rows: number[] = []; let base = 1; const depth = n > 60 ? 7 : 4;
  while (Array.from({ length: depth }, (_, k) => max(0, base - k)).reduce((a, b) => a + b, 0) < n) base++;
  for (let left = n, k = 0; left > 0; k++) { const q = min(left, base - k); rows.push(q); left -= q; }
  const rnd = seeded(7 + i), heap = base * D, R = max(98, heap / 2 + 46), H = rows.length * D * .87, bowl = R * .3, W = R * 2 + 36, back = max(H + 42, R * .66);
  const cx = W / 2, floor = back + 30 + bowl * .3, h = r(floor + bowl + 14);
  let pearls = '', drawn = 0;
  rows.forEach((q, k) => { const y = floor - D * .5 - 13 - k * D * .87; for (let j = 0; j < q; j++, drawn++) pearls += `<use href="#p${rnd() < .16 ? 'c' : ''}" x="${r1(cx + (j - (q - 1) / 2) * D)}" y="${r1(y)}"/>`; });
  if (drawn !== n) throw new Error(`deep: محارة ${i + 1} فيها ${drawn} لؤلؤة والأعضاء ${n}`);
  const ribs = n > 60 ? 15 : 9;
  return { n, w: r(W), h, hinge: [cx, floor], back: fan(cx, floor, R, back, ribs, true, 's'), pearls, front: fan(cx, floor - 6, R * 1.02, bowl, ribs, false, 'f') + e('lip', cx, floor - 6, R * 1.02, 7) };
}
export const pearlDefs = () => ['p', 'pc'].map((id) => `<g id="${id}">${c(id === 'p' ? 'pa' : 'pa k', 0, 0, D / 2 - .6)}${p('ps', 'M-9 7.6A11.8 11.8 0 0 0 9.6 -6.8A13.500 13.500 0 0 1 -9 7.6z')}${c('ph', -3.6, -4, 2.7)}</g>`).join('');
/** المحارة الفاضية: مكان الزائر. */
export const emptyShell = () => ({ w: 560, h: 420, back: fan(280, 292, 236, 250, 13, true, 's'), front: fan(280, 288, 244, 92, 13, false, 'f') + e('lip', 280, 288, 244, 15), spot: `<circle class="spot" cx="280" cy="236" r="32"/>` });

// ===== معالم الشعاب: كل واحد واقف على الأرض عند y=220 في لوحة 240×220 =====
const tier = (cx: number, y: number, w: number, h: number) => p('a', `M${cx - w} ${y}Q${cx - w * .86} ${y + h} ${cx} ${y + h}T${cx + w} ${y}z`) + e('c', cx, y, w, h * .3) + p('l', [-.62, -.3, 0, .3, .62].map((k) => `M${r1(cx + k * w)} ${r1(y + h * .34)}v${r1(h * (.62 - abs(k) * .55))}`).join(''));
const tube = (x: number, top: number, w: number, k = '') => p('a', `M${x - w} ${top}V220H${x + w}V${top}z`) + p('b', `M${r1(x + w * .2)} ${top}V220H${x + w}V${top}z`) + e(k || 'c', x, top, w, w * .42) + e('o', x, top, w * .6, w * .22);
function seaFan(cx: number, cy: number) {
  let a = '', b = '', k = ''; 
  const grow = (x: number, y: number, ang: number, L: number, d: number) => {
    const X = x + cos(ang) * L, Y = y + sin(ang) * L; if (d > 2) a += `M${r1(x)} ${r1(y)}L${r1(X)} ${r1(Y)}`; else b += `M${r1(x)} ${r1(y)}L${r1(X)} ${r1(Y)}`;
    if (!d) { k += c('k', X, Y, 3.4); return; }
    grow(X, Y, ang - .36 - .02 * d, L * .81, d - 1); grow(X, Y, ang + .36 + .02 * d, L * .81, d - 1);
  };
  grow(cx, cy, -PI / 2, 52, 5);
  return p('tw', a) + p('tn', b) + k;
}
export const bottle = (label = '') => `<g class="btl">${p('gl', 'M-44 78V-6Q-44 -34 -18 -44V-84H18V-44Q44 -34 44 -6V78Q44 92 30 92H-30Q-44 92 -44 78z')}${p('pp', 'M-27 78V-10H27V78z')}${p('l2', label ? 'M-16 40H16M-16 52H16M-16 64H6' : 'M-16 6H16M-16 20H16M-16 34H16M-16 48H6')}${p('gh', 'M-34 70V-2Q-34 -24 -14 -34')}${p('k', 'M-13 -84V-104Q0 -110 13 -104V-84z')}${p('c', 'M-22 -90H22V-80H-22z')}${label ? `<text class="num" x="0" y="26" text-anchor="middle">${label}</text>` : ''}</g>`;
export const LAND: Record<string, () => string> = {
  // مرجان الطاولة: طبقات فوق بعض، لقاء بعد لقاء
  events: () => p('b', 'M106 220Q114 150 110 60H130Q126 150 136 220z') + tier(120, 146, 104, 38) + tier(112, 96, 78, 32) + tier(126, 52, 50, 26),
  // مرجان الأنابيب: مستعمرة وحدة من وحدات كثيرة
  team: () => ([[74, 104, 17], [166, 88, 18], [120, 40, 20], [44, 152, 15], [198, 146, 15], [98, 118, 16], [143, 132, 17]] as const).map(([x, y, w], k) => tube(x, y, w, k === 2 ? 'k' : '')).join(''),
  // مروحة البحر: تتفرع من أصل واحد
  knowledge: () => seaFan(120, 222),
  newsletter: () => `<g transform="translate(122 124) rotate(16) scale(.98)">${bottle()}</g>`,
  // إسفنج بفتحات مدورة: كل فتحة إطار
  albums: () => p('a', 'M22 220V120A98 98 0 0 1 218 120V220z') + p('b', 'M150 27A98 98 0 0 1 218 120V220H182V120Q182 60 150 27z') + ([[92, 92, 34], [158, 84, 20], [152, 146, 28], [82, 166, 22], [44, 130, 12], [196, 184, 13], [118, 204, 9]] as const).map(([x, y, q]) => c('c', x, y, q) + c('o', x + 2, y + 2, q * .74)).join(''),
  membership: () => `<g>${fan(120, 176, 98, 128, 11, true, 's')}${fan(120, 174, 102, 40, 11, false, 'f')}${e('lip', 120, 174, 102, 9)}</g>`,
  // مرساة وحبلها طالع: وصلة للسطح
  contact: () => p('rp', 'M120 30Q176 -8 150 -60') + p('st', 'M120 66V196M84 92H156M50 146Q56 196 120 200Q184 196 190 146') + `<circle class="rg" cx="120" cy="48" r="17"/>` + p('k', 'M34 158L46 126 70 150zM206 158L194 126 170 150z'),
};

// ===== كائنات القيم في لوحة 320×320 =====
const wave = (x: number, y: number, h: number, a: number) => { let d = `M${x} ${y}`; for (let k = 0; k < 4; k++) d += `q${k % 2 ? -a : a} ${r1(h / 8)} 0 ${r1(h / 4)}`; return d; };
export const VALUE: (() => string)[] = [
  // النزاهة: قنديل شفاف، كل ما بداخله يبان
  () => p('tn', [78, 112, 146, 174, 208, 242].map((x, k) => wave(x, 158, [96, 128, 146, 146, 128, 96][k], 13)).join('')) + p('g', 'M44 154A116 116 0 0 1 276 154Q257 176 237.500 154Q218 176 198.500 154Q179 176 160 154Q141 176 121.500 154Q102 176 82.500 154Q63 176 44 154z') + p('st', 'M44 154A116 116 0 0 1 276 154Q257 176 237.500 154Q218 176 198.500 154Q179 176 160 154Q141 176 121.500 154Q102 176 82.500 154Q63 176 44 154z') + [[126, 104], [194, 104], [160, 76], [160, 126]].map(([x, y]) => `<circle class="rg k" cx="${x}" cy="${y}" r="15"/>`).join('') + p('gh', 'M70 122Q84 82 118 64'),
  // صناعة الأثر: مانتا تترك وراها دوائر تكبر
  () => [58, 92, 126, 160].map((q, k) => p('st', `M${r1(204 - q * .82)} ${r1(196 + q * .52)}A${q} ${q} 0 0 0 ${r1(204 + q * .52)} ${r1(196 + q * .0) + r1(q * .2)}`, ` style="opacity:${[1, .75, .5, .3][k]}"`)).join('') + `<g transform="rotate(-38 160 150)">${p('a', 'M160 64Q196 74 214 112Q256 118 306 176Q246 160 206 190Q180 208 160 212z')}${p('b', 'M160 64Q124 74 106 112Q64 118 14 176Q74 160 114 190Q140 208 160 212z')}${p('st', 'M160 210Q156 262 172 304')}${p('k', 'M138 74Q128 50 138 34Q150 52 152 68zM182 74Q192 50 182 34Q170 52 168 68z')}${p('l', 'M136 128h18M138 142h16M140 156h14M166 128h18M166 142h16M166 156h14')}</g>`,
  // التميز: نوتيلوس، كل حجرة أكبر من اللي قبلها بنفس النسبة
  () => {
    const A = 7.2, B = .1745, cx = 172, cy = 166, at = (th: number): Pt => { const q = A * Math.exp(B * th); return [r1(cx + q * cos(th)), r1(cy + q * sin(th))]; };
    const T = PI * 5.75, pts = Array.from({ length: 150 }, (_, k) => at((T * k) / 149)), inn = Array.from({ length: 50 }, (_, k) => at(T - 2 * PI + (2 * PI * k) / 49 - 0)).slice(0, 1);
    const sh = p('a', `M${pts.slice(78).map((q) => q.join(' ')).join('L')}L${inn[0].join(' ')}z`);
    let ch = ''; for (let k = 0; k < 19; k++) { const th = T - .62 - k * .4; if (th < 2 * PI) break; const [x, y] = at(th), [u, v] = at(th - 2 * PI), mx = (x + u) / 2, my = (y + v) / 2; ch += `M${x} ${y}Q${r1(mx + (y - v) * .28)} ${r1(my - (x - u) * .28)} ${u} ${v}`; }
    return sh + p('st', ch) + p('sk', `M${pts.map((q) => q.join(' ')).join('L')}`) + c('k', cx, cy, 6);
  },
  // العمل المشترك: سلسلة سالب، كائنات كثيرة مشبوكة تتحرك كأنها واحد
  () => { let s = '', link = 'M'; const n = 9; const P = Array.from({ length: n }, (_, k) => { const a = PI * (1.12 - (k / (n - 1)) * 1.62); return { x: 150 + 112 * cos(a), y: 164 - 112 * sin(a), a: 90 - (a * 180) / PI, q: 1 - abs(k - 3) * .035 }; });
    link += P.map((q) => `${r1(q.x)} ${r1(q.y)}`).join('L');
    P.forEach((q, k) => { s += `<g transform="translate(${r1(q.x)} ${r1(q.y)}) rotate(${r1(q.a)}) scale(${r1(q.q * 100) / 100})">${p('g', 'M-17 -34Q-17 -44 0 -44Q17 -44 17 -34V34Q17 44 0 44Q-17 44 -17 34z')}${p('st', 'M-17 -34Q-17 -44 0 -44Q17 -44 17 -34V34Q17 44 0 44Q-17 44 -17 34z')}${c(k % 2 ? 'c' : 'k', 0, 12, 7.5)}${p('l', 'M-10 -22H10M-10 -12H10')}</g>`; });
    return p('st', link) + s; },
];

// ===== البوصلة وشبكة الصيد =====
export const dial = () => `<circle class="a" cx="160" cy="160" r="150"/><circle class="st" cx="160" cy="160" r="128"/>` + p('l', Array.from({ length: 60 }, (_, k) => { const a = (k / 60) * 2 * PI, q = k % 5 ? 120 : 110; return `M${r1(160 + cos(a) * 128)} ${r1(160 + sin(a) * 128)}L${r1(160 + cos(a) * q)} ${r1(160 + sin(a) * q)}`; }).join('')) + p('b', Array.from({ length: 4 }, (_, k) => { const a = (k / 4) * 2 * PI + PI / 4, u = a - PI / 4, v = a + PI / 4, f = (z: number, q: number) => `${r1(160 + cos(z) * q)} ${r1(160 + sin(z) * q)}`; return `M${f(a, 78)}L${f(u, 26)}L${f(v, 26)}z`; }).join(''));
export const needle = () => p('k', 'M160 46L178 160H142z') + p('c', 'M160 274L178 160H142z') + c('o', 160, 160, 9);
export function net() {
  // شبكة فاضية معلّقة من طوق: خيوطها تنزل وتتقابل
  const cx = 160, R = 118, top = 40, H = 170, half = (v: number) => R * sqrt(max(0, 1 - pow(v, 2.4))); let d = ''; const n = 9;
  for (let k = 0; k < n; k++) for (const s of [1, -1]) { for (let j = 0; j <= 12; j++) { const v = j / 12, u = -1 + (2 * k) / (n - 1) + s * v * 1.0, w = u > 1 ? 2 - u : u < -1 ? -2 - u : u; d += `${j ? 'L' : 'M'}${r1(cx + w * half(v))} ${r1(top + v * H + (1 - w * w) * 14 * (1 - v))}`; } }
  return p('st', 'M160 -40V-6M160 -6L42 40M160 -6L278 40') + `<g class="nt">${p('l', d)}</g>` + e('rim', cx, top, R, 15);
}
export const total = (a: number[]) => a.reduce((x, y) => x + y, 0);
