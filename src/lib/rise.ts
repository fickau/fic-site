// هندسة شكل «السهم»: سهم النادي شريط مطوي عملاق يصعد وينزل فوق الحي، مرسوم متساوي القياس (isometric) بنسبة 2:1، وينحسب وقت البناء من محتوى الموقع.
// الشاشة: X = (x − y) × 12، و Y = (x + y) × 6 − z.
// كل طيّة في الشريط لقاء، من الأقدم إلى الأحدث، والصعود الأخير طريق العضو من «وعي» إلى «ازدهار». الارتفاعات زخرفة مأخوذة من سجل اللقاءات (heights) حتى يبقى الشكل حيًّا، ولا يُكتب منها أي رقم على الشاشة (قرار اجتماع 24 ديسمبر: لا إحصائيات). لو ما تطابق العدد يوقف البناء. الأصناف تلوّنها src/styles/rise.css.
const U = 12, FL = 15, PER = 4, K = 4, P = 9, BASE = 16; // K بكسل لكل حضور، و BASE قاعدة موحّدة تحت كل الأبراج
export const CAP = 9; // أكثر عدد لقاءات ينرسم
/** ارتفاعات n طيّات: شكل السهم من السجل، ويتكرر لو زادت اللقاءات عنه. */
export const heights = (rec: { count: number }[], n: number): number[] => { const base = rec.length ? rec.map((m) => m.count) : [100, 70, 80]; return Array.from({ length: n }, (_, i) => base[i % base.length]); };
export type Pt = [number, number];
export type Box = [number, number, number, number]; // يسار، أعلى، يمين، أسفل
const r1 = (n: number) => Math.round(n * 10) / 10;
export const at = (x: number, y: number, z = 0): Pt => [r1((x - y) * U), r1(((x + y) * U) / 2 - z)];
const poly = (ps: Pt[], close = true) => `M${ps.map((p) => p.join(' ')).join('L')}${close ? 'z' : ''}`;
const add = (a: Pt, b: Pt, k = 1): Pt => [r1(a[0] + b[0] * k), r1(a[1] + b[1] * k)];
const mid = (a: Pt, b: Pt, t = .5): Pt => [r1(a[0] + (b[0] - a[0]) * t), r1(a[1] + (b[1] - a[1]) * t)];
// يختصر المسار (يبدأ بـ m صغيرة، حتى تبقى النقاط بعدها نسبية): إحداثيات نسبية بخانة عشرية وحدة، بلا حروف مكررة ولا فواصل زايدة. الشكل نفسه (أقصى فرق 0.05 بكسل)، والملف أخف كثير.
export function tight(d: string): string {
  const tk = d.match(/[a-zA-Z]|-?\d*\.?\d+/g) ?? [], ARGS: Record<string, number> = { m: 2, l: 2, h: 1, v: 1, q: 4, c: 6, z: 0 };
  let i = 0, cmd = '', x = 0, y = 0, sx = 0, sy = 0, px = 0, py = 0, out = '', last = '';
  const num = (n: number) => { const r = Math.round(n * 10) / 10; return Object.is(r, -0) || r === 0 ? '0' : String(r).replace(/^(-?)0\./, '$1.'); };
  // x,y النقطة الدقيقة، و px,py آخر نقطة مكتوبة (بعد التقريب)، حتى ما يتراكم الفرق
  const put = (c: string, ns: string[]) => {
    let t = ''; ns.forEach((n, k) => { t += (k === 0 ? (c === last ? (n[0] === '-' ? '' : ' ') : '') : n[0] === '-' ? '' : ' ') + n; });
    out += (c === last ? '' : c) + t; last = c === 'm' ? 'l' : c;
  };
  while (i < tk.length) {
    if (/[a-zA-Z]/.test(tk[i])) cmd = tk[i++];
    const c = cmd.toLowerCase(), rel = cmd === c, n = ARGS[c];
    if (c === 'z') { out += 'z'; last = 'z'; x = sx; y = sy; px = Math.round(sx * 10) / 10; py = Math.round(sy * 10) / 10; continue; }
    const a = tk.slice(i, i + n).map(Number); i += n;
    const X = (v: number) => (rel ? x + v : v), Y = (v: number) => (rel ? y + v : v);
    if (c === 'h' || c === 'v') {
      if (c === 'h') x = X(a[0]); else y = Y(a[0]);
      const t = num(c === 'h' ? x - px : y - py); put(c, [t]); if (c === 'h') px += +t; else py += +t;
      continue;
    }
    const pts: number[] = a.map((v, k) => (k % 2 ? Y(v) : X(v))), ns = pts.map((v, k) => num(v - (k % 2 ? py : px)));
    x = pts[n - 2]; y = pts[n - 1];
    put(c, ns); px += +ns[n - 2]; py += +ns[n - 1];
    px = Math.round(px * 10) / 10; py = Math.round(py * 10) / 10;
    if (c === 'm') { sx = x; sy = y; cmd = rel ? 'l' : 'L'; }
  }
  return out;
}
const el = (cls: string, d: string, more = '') => (d ? `<path class="${cls}" d="${tight(d)}"${more}/>` : '');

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

// ===== نخل =====
const FROND = [[-11, 3], [-9, -4], [-4, -8], [3, -8], [9, -4], [11, 3], [-6, 7], [6, 7]];
const palm = (x: number, y: number, h = 26, z = 0) => {
  const [a, b] = at(x, y, z), t = b - h;
  return { k: `M${a} ${b}q1.5 ${-h / 2} 0 ${-h}`, f: FROND.map(([u, v]) => `M${a} ${t}q${u * .55} ${v < 0 ? v : -4} ${u} ${v}`).join('') };
};
export const palms = (ps: number[][], z = 0) => { const q = ps.map(([x, y, h]) => palm(x, y, h, z)); return el('pk', q.map((p) => p.k).join('')) + el('pf', q.map((p) => p.f).join('')); };
// نخل الحدائق: ستة أطوال مرسومة مرة وحدة، وكل نخلة نسخة منها (use)
const SIZES = [18, 20, 22, 24, 26, 28, 30];
const size = (h: number) => SIZES.reduce((a, b) => (Math.abs(b - h) < Math.abs(a - h) ? b : a));
const palmDefs = () => `<defs>${SIZES.map((h) => { const p = palm(0, 0, h); return `<g id="rs-p${h}">${el('rs-pk', p.k)}${el('rs-pf', p.f)}</g>`; }).join('')}</defs>`;
const grove = (ps: number[][]) => (ps.length ? `<g class="gv">${ps.map(([x, y, h]) => { const [a, b] = at(x, y); return `<use href="#rs-p${size(h)}" x="${a}" y="${b}"/>`; }).join('')}</g>` : '');

// ===== كشك النشرة =====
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
    + (label ? `<text class="num" transform="matrix(1 .5 0 1 ${tx} ${ty})" text-anchor="middle">${label}</text>` : el('ln', `M${tx - 17} ${ty - 14}l34 17M${tx - 17} ${ty - 6}l34 17M${tx - 17} ${ty + 2}l20 10`));
}

// ===== الشريط =====
// عرض الشريط على محور x (يمين تحت). الضربة الصاعدة وجهها مضيء، والنازلة نشوف ظهرها: داكنة، مثل سهم الشعار.
const WX = 11, W: Pt = [WX * U, (WX * U) / 2], T = 8;
/** زاوية مدوّرة عند b، بين النقطة a قبلها و c بعدها. */
const bend = (a: Pt, b: Pt, c: Pt, r: number) => {
  const cut = (p: Pt) => { const l = Math.hypot(p[0] - b[0], p[1] - b[1]); return mid(b, p, Math.min(.5, r / l)); };
  return `${cut(a).join(' ')}Q${b.join(' ')} ${cut(c).join(' ')}`;
};
let uid = 0;
const grad = (a: Pt, b: Pt, c: string) => { const id = `rs-g${++uid}`; return { id, def: `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"><stop class="${c}0"/><stop offset="1" class="${c}1"/></linearGradient>` }; };
export interface Leg { a: Pt; b: Pt; tl?: number; br?: number; bl?: number; last?: boolean }
const lit = ({ a, b }: Leg) => (b[0] - a[0]) * W[1] - (b[1] - a[1]) * W[0] > 0;
/** ضربة وحدة من a إلى b (طرفها اليسار). الصاعدة نصفان بلونين وحافة ليمونية، والنازلة ظهر داكن. */
function leg(l: Leg, i: number): { svg: string; edge: string } {
  const { a, b, tl = 0, br = 0, bl = 0 } = l, aw = add(a, W), bw = add(b, W), am = add(a, W, .5), bm = add(b, W, .5);
  if (!lit(l)) {
    const g = grad(a, b, 'd');
    return { svg: `<g class="lg dn" style="--i:${i}">${g.def}<path d="${poly([am, aw, bw, b])}" fill="url(#${g.id})"/>${el('dl', poly([aw, bw], false))}</g>`, edge: '' };
  }
  const g1 = grad(a, b, l.last ? 'e' : 'a'), g2 = grad(a, b, l.last ? 'f' : 'b'); // الصعود الأخير يغمق صوب الرأس، مثل الشعار
  const A = bl ? bend(am, a, b, bl) : a.join(' '), B = tl ? bend(a, b, bm, tl) : b.join(' '), C = br ? bend(bw, aw, am, br) : aw.join(' ');
  const left = `M${A}L${B}L${bm.join(' ')}L${am.join(' ')}z`, right = `M${am.join(' ')}L${bm.join(' ')}L${bw.join(' ')}L${C}z`;
  const all = `M${A}L${B}L${bw.join(' ')}L${C}z`;
  return {
    svg: `<g class="lg up" style="--i:${i}">${g1.def}${g2.def}<path class="ed" d="${all}" transform="translate(0 ${T})"/><path d="${all}" fill="url(#${g2.id})"/><path d="${left}" fill="url(#${g1.id})"/></g>`,
    edge: `M${bw.join(' ')}L${br > 14 ? `${C}L${am.join(' ')}` : aw.join(' ')}`,
  };
}
/** رأس السهم في نهاية الضربة الأخيرة: مثلث قاعدته على عرض الشريط. */
function head(a: Pt, b: Pt, i: number) {
  const m = add(b, W, .5), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), w = Math.hypot(...W);
  const u: Pt = [dx / L, dy / L], tip = add(m, u, w * 1.17), p = add(m, W, -.925), q = add(m, W, .925), r = 11;
  const d = `M${bend(q, p, tip, r)}L${bend(p, tip, q, r)}L${bend(tip, q, p, r)}z`, g = grad(m, tip, 'h');
  const half = `M${bend(q, p, tip, r)}L${tip.join(' ')}L${m.join(' ')}z`;
  return { tip, svg: `<g class="lg hd2" style="--i:${i}">${g.def}<path class="ed" d="${d}" transform="translate(0 ${T})"/><path d="${d}" fill="url(#${g.id})"/><path class="hl" d="${half}"/></g>`, edge: `M${bend(q, p, tip, r)}L${bend(p, tip, q, r)}L${bend(tip, q, p, r)}L${add(m, W, .5).join(' ')}` };
}

// ===== الأبراج: كل النوافذ على الوجه اليمين، لأن الشريط ما يغطيه =====
const winR: Record<string, [number, number, string]> = { arch: [2, 3, 'v-6q0-3 2.5-4 2.5-.6 2.5 1.5v6z'], tall: [2.5, 2, 'v-9l4-2v9z'], wide: [1.5, 3, 'v-6l6-3v6z'], sq: [2, 3, 'v-7l5-2.500v7z'] };
const SHAPE = ['arch', 'wide', 'tall', 'sq', 'wide', 'arch', 'tall', 'sq', 'tall'];
const TA = 2.4, WU = .75, TB = PER * WU; // خانة الشباك 0.75 وحدة
export interface Tower { svg: string; halo: string; top: Pt; box: Box; h: number }
export function tower(count: number, i: number, cx: number, cy: number, id: string, no = 0): Tower {
  const x0 = cx - TA / 2, x1 = cx + TA / 2, y0 = cy - TB / 2, y1 = cy + TB / 2, h = BASE + count * K, z0 = BASE + 5;
  const w = winR[SHAPE[i % 9]], floors = Math.ceil(count / PER), fl = Math.min(FL, (h - z0 + 6) / floors); // لقاء حضوره قليل: أدواره أقصر شوي حتى تكفي كل نوافذه
  let d = '', n = 0;
  // من فوق لتحت: الدور الناقص هو الأخير تحت
  for (let f = 0; f < floors; f++) for (let k = 0; k < PER && n < count; k++, n++) {
    const [sx, sy] = at(x1, y1 - k * WU, h - (f + 1) * fl - 1); d += `M${sx + w[0]} ${sy - w[0] / 2 - w[1]}${w[2]}`;
  }
  if (n !== count) throw new Error(`rise: برج «${i + 1}» فيه ${n} نافذة والحضور ${count}`);
  if (h - floors * fl < z0 - 6.01) throw new Error(`rise: نوافذ برج «${i + 1}» أطول من ارتفاعه`);
  let slab = '', fin = '';
  for (let f = 4; f < floors; f += 4) slab += poly([at(x1, y1, h - f * fl), at(x1, y0, h - f * fl)], false);
  for (let k = 1; k < 4; k++) fin += poly([at(x0 + k * .6, y1, BASE), at(x0 + k * .6, y1, h)], false);
  const [tx, ty] = at(cx, y1 + 1.1, 1);
  const sign = no ? box(cx - .95, y1 + .8, cx + .95, y1 + 1.1, 0, 22, ' s') + `<text class="num no" transform="matrix(1 .5 0 1 ${tx} ${ty - 3})" text-anchor="middle">${no}</text>` : '';
  const shell = el('sh', poly([at(x0 - .6, y1 + .6), at(x1 + .6, y1 + .6), at(x1 + .6, y1 + 3), at(x0 + 1, y1 + 3)])) + box(x0 - .5, y0 - .5, x1 + .5, y1 + .5, 0, BASE - 6, ' s') + box(x0, y0, x1, y1, BASE - 6, h) + el('sl', slab + fin) + sign;
  const L = at(x0, y1)[0], R = at(x1, y0)[0], F = at(x1, y1)[1], Tt = at(x0, y0, h)[1];
  const [fx] = at(x1, y1), H = Math.round(h + 40);
  const clip = `<clipPath id="${id}c"><path class="lift" style="--h:${H}px;--f:${floors};--t:${i}" d="M${fx - 2} ${F + 6}V${r1(F - H)}L${R + 2} ${r1(F - H - (R - fx) / 2)}V${F + 6}z"/></clipPath>`;
  return {
    svg: `<g class="tw" data-t="${i}">${shell}<defs><path id="${id}" d="${tight(d)}"/>${clip}</defs><use href="#${id}" class="wo"/><use href="#${id}" class="wi" clip-path="url(#${id}c)"/></g>`,
    halo: `<g class="tw" data-t="${i}"><use href="#${id}" class="ha"/></g>`,
    top: at(cx, cy, h), box: [L, Tt, R, F], h,
  };
}
const flagAt = ([px, py]: Pt) => { const t = r1(py - 66); return el('ln', `M${px} ${py}V${t}`) + `<path class="fg" d="M${px} ${t}q8 5 16 2.500t18 1v18q-10 -4 -18 -1t-16 -2z"/>`; };

// ===== الأدراج: ثلاثة تطلع لمنصة ذيل السهم =====
function stairs(x0: number, y: number, w: number, h: number, n = 9, s = 1) {
  let a = '';
  for (let k = 0; k < n; k++) a += box(x0, y + k * s, x0 + w, y + (k + 1) * s, 0, r1(h - ((k + 1) * h) / (n + 1)));
  return a;
}
/** زائر واقف: رأس وجسم. */
export const walker = () => '<ellipse class="sh" cx="2" cy=".5" rx="6" ry="2.6"/><path class="bdy" d="M-3.6 0v-9q0-4 3.6-4t3.6 4v9z"/><circle class="hd" cy="-16.5" r="3.1"/>';
/** مكان فاضي: حدود زائر بلا زائر. */
export const seat = () => '<ellipse class="se" rx="15" ry="7.5"/><path class="se" d="M-9 0v-22q0-10 9-10t9 10v22z"/><circle class="se" cy="-42" r="7.8"/>';
/** العربة: صندوق مفتوح على الشريط، وفيه راكب. */
export const cart = () => flat('sh', -1.7, .9, 1.9, 2.4) + box(-1.6, -1.1, 1.6, 1.1, 2, 6, ' s') + '<g transform="translate(0 -8)scale(1.25)">' + walker().replace(/<ellipse[^>]*>/, '') + '</g>'
  + el('l c', faces(-1.6, -1.1, 1.6, 1.1, 5, 16).l) + el('r c', faces(-1.6, -1.1, 1.6, 1.1, 5, 16).r) + el('do', poly([at(-1.2, 1.1, 8), at(1.2, 1.1, 8), at(1.2, 1.1, 12), at(-1.2, 1.1, 12)]) + poly([at(1.6, .8, 8), at(1.6, -.8, 8), at(1.6, -.8, 12), at(1.6, .8, 12)]));

// ===== المشهد كامل =====
const rnd = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
/** أماكن الأبراج: النزول يمشي يمين تحت، والصعود يمين فوق، فتبان طيّات الشريط. */
const DOWN: Pt = [12, -3], EASE: Pt = [8, -6], UP: Pt = [0, -10]; // EASE نزول بسيط (أقل من 8): ميل بلا طيّة
const plan = (counts: number[]) => { const p: Pt[] = [[0, 0]]; for (let i = 1; i < counts.length; i++) p.push(add(p[i - 1], counts[i] > counts[i - 1] ? UP : counts[i - 1] - counts[i] < 8 ? EASE : DOWN)); return p; };
const TX = TA / 2 - TB / 2, TAIL = 15.5, TZ = 30, UPY = 25, UPZ = 420; // الذيل والصعود الأخير
const foldOf = (x: number, y: number, z: number): Pt => at(x + TX - WX, y, z);

/** السهم وأبراجه: من البعيد للقريب، والضربات الصاعدة فوق النازلة مثل الشعار. */
export function arrow(counts: number[], pre: string, labels = true) {
  if (counts.length > CAP) throw new Error(`rise: ${counts.length} لقاء في الرسم والحد ${CAP}`);
  const N = counts.length, pl = plan(counts), best = counts.indexOf(Math.max(...counts));
  const ts = counts.map((n, i) => tower(n, i, pl[i][0], pl[i][1], `${pre}${i}`, labels ? i + 1 : 0));
  const drawn = counts.reduce((a, b) => a + b, 0), wins = ts.reduce((s, t) => s + (t.svg.match(/ id="[^"]+" d="([^"]*)"/)![1].match(/z/g) ?? []).length, 0);
  if (wins !== drawn) throw new Error(`rise: النوافذ ${wins} والحضور ${drawn}`);
  const f = [foldOf(0, TAIL, TZ), ...pl.map(([x, y], i) => foldOf(x, y, ts[i].h))], [ex, ey] = pl[N - 1];
  f.push(foldOf(ex, ey - UPY, ts[N - 1].h + UPZ));
  // ارتفاع كل نقطة لازم يساوي الحضور
  counts.forEach((n, i) => { if (Math.abs(ts[i].h - BASE - n * K) > .01) throw new Error('rise: ارتفاع نقطة ما يطابق الحضور'); });
  const z = [TZ, ...ts.map((t) => t.h), ts[N - 1].h + UPZ];
  const legs = f.slice(1).map((b, i): Leg => {
    const up = z[i + 1] >= z[i], peak = i + 2 < z.length && z[i + 1] - z[i + 2] > 8 * K, low = i > 0 && z[i - 1] > z[i];
    return { a: f[i], b, tl: up && peak ? 34 : 0, br: up && low ? (i === N ? 40 : 16) : i === 0 ? 14 : 0, bl: i === 0 ? 18 : 0, last: i === N };
  });
  const parts = legs.map((l, i) => leg(l, i)), hd = head(f[N], f[N + 1], N + 1);
  // الترتيب من البعيد للقريب، إلا أن الضربة الصاعدة ترسم فوق النازلة قبلها، مثل الشعار
  let svg = '';
  const down = (i: number) => z[i + 1] < z[i];
  for (let i = N - 1; i >= 0; i--) {
    svg += ts[i].svg;
    if (i > 0 && down(i)) svg += parts[i].svg;
    if (!down(i + 1)) svg += parts[i + 1].svg + (i === N - 1 ? hd.svg : '');
  }
  svg += parts[0].svg;
  const ctr = f.map((p) => add(p, W, .5));
  return { svg, ts, f, ctr, tip: hd.tip, best, flag: flagAt(add(f[best + 1], W, .93)), edge: parts.map((p) => p.edge).join('') + hd.edge, pl, end: [ex, ey] as Pt };
}

const KP: Pt = [49, -13];
export interface Rise { view: Box; ground: string; svg: string; halo: string; towers: Tower[]; route: Pt[]; rungs: Pt[]; seat: Pt; spots: Record<string, Pt>; stops: Record<string, Box>; gates: Pt[]; walks: Pt[][]; piers: Pt[]; folds: Pt[] }
export function rise(counts: number[], gates: number, issue: string, values: number, levels: number): Rise {
  uid = 0;
  const N = counts.length, A = arrow(counts, 'rs-w', false), [ex, ey] = A.end, hN = A.ts[N - 1].h;
  const foot: Pt[] = [[0, TAIL], ...A.pl, [ex, ey - UPY]];
  // خط الأرض تحت الشريط: عمق السهم عند كل عمود، والمسافة عنه (الساحة المرصوفة حوله)
  const line = (c: number) => { const q = foot.map(([x, y]) => [(x - y) / P, (x + y) / P]); if (c <= q[0][0]) return q[0][1]; for (let k = 1; k < q.length; k++) if (c <= q[k][0]) return q[k - 1][1] + ((q[k][1] - q[k - 1][1]) * (c - q[k - 1][0])) / (q[k][0] - q[k - 1][0]); return q[q.length - 1][1]; };
  const away = (X: number, Y: number) => { let m = 1e9; for (let k = 1; k < foot.length; k++) for (let t = 0; t <= 1; t += .1) for (const o of [-9, -4.5, 0]) m = Math.min(m, Math.hypot(foot[k - 1][0] + (foot[k][0] - foot[k - 1][0]) * t + o - X, foot[k - 1][1] + (foot[k][1] - foot[k - 1][1]) * t - Y)); return m; };
  let paved = '';
  const back: string[] = [], front: string[] = [], plates: Map<number, string> = new Map(), pal = { b: [] as number[][], f: [] as number[][] };
  const fade = (d: number) => (d <= -6 ? ' f1' : d === -5 ? ' f2' : d === -4 ? ' f3' : '');
  for (let d = -7; d <= 13; d++) {
    const lay = { b: [['', '', ''], ['', '', '']], f: [['', '', ''], ['', '', '']] };
    for (let c = -16; c <= 27; c++) {
      if ((c + d) % 2) continue;
      const i = (d + c) / 2, j = (d - c) / 2, X = i * P, Y = j * P, big = 3.6, h = rnd(i, j), isF = d > line(c);
      const m = away(X, Y), st = Math.hypot(X + 4, Y - 25) < 12, near = m < 7.5 || st, park = m < 13 && isF;
      const cellD = poly([at(X - big, Y - big), at(X + big, Y - big), at(X + big, Y + big), at(X - big, Y + big)]);
      if (near) { paved += poly([at(X - P / 2, Y - P / 2), at(X + P / 2, Y - P / 2), at(X + P / 2, Y + P / 2), at(X - P / 2, Y + P / 2)]); continue; }
      plates.set(d, (plates.get(d) ?? '') + cellD);
      const kioskCell = Math.hypot(X - KP[0], Y - KP[1]) < 8;
      if (kioskCell || park || h < .17) {
        if (!kioskCell) [[-2, -1.6], [.4, -2.2], [2.2, .4], [-1.4, 1.8], [1.2, 2.2]].forEach(([u, v], k) => { if (rnd(i + k, j) > .55) pal[isF ? 'f' : 'b'].push([X + u, Y + v, 18 + 12 * rnd(j, i + k), d]); });
        continue;
      }
      const cap = d <= -3 ? 150 : d < 0 ? 70 : 26;
      const cut = h > .6 ? [[-3, -3, .2, 3], [.8, -3, 3, 3]] : h > .4 ? [[-3, -3, 3, -.4], [-3, .3, 3, 3]] : [[-2.8, -2.8, 2.8, 2.8]];
      const L = lay[isF ? 'f' : 'b'];
      cut.forEach(([a, b, e, g], k) => { const z = Math.round(10 + (cap - 10) * rnd(i * 3 + k, j * 5) ** 1.6), q = faces(X + a, Y + b, X + e, Y + g, 0, z); L[k][0] += q.l; L[k][1] += q.r; L[k][2] += q.t; });
    }
    (['b', 'f'] as const).forEach((s) => { const t = lay[s].map(([l, r, tt]) => (l ? el('l', l) + el('r', r) + el('t', tt) : '')).join('') + grove(pal[s].filter((p) => p[3] === d)); if (t) (s === 'b' ? back : front).push(`<g class="cx${fade(d)}">${t}</g>`); });
  }
  // أربع قواعد تحمل الصعود الأخير: قاعدة لكل قيمة
  const piers: Pt[] = []; let pier = '';
  for (let k = values - 1; k >= 0; k--) {
    const y = ey - 6.2 - k * 5.1, x = ex - 3.4, zt = hN + (UPZ * (ey - y - 1.1)) / UPY - T;
    pier += flat('sh', x - 2.4, y + 2.2, x + 2.6, y + 4) + box(x - 2.4, y - 2.1, x + 2.1, y + 2.1, 0, 34) + box(x - 2.6, y - 2.3, x + 2.3, y + 2.3, 34, 40, ' c') + box(x - 1.2, y - 1.1, x + 1.6, y + 1.1, 40, zt, ' p');
    piers.unshift(at(x, y + 2.1, 40));
  }
  // منصة الذيل وأدراجها
  const X0 = TX - WX - 1, py = TAIL - 1.6, ph = TZ, sw = [5, 3.4, 2.4].slice(0, gates); let x = X0 + .4, st = '';
  const gp: Pt[] = [], walks: Pt[][] = [];
  sw.forEach((w) => { st += stairs(x, py + 5, w, ph); gp.push(at(x + w / 2, py + 14.6)); walks.push([at(x + w / 2, py + 17), at(x + w / 2, py + 3.4, ph)]); x += w + 1.7; }); x -= 1.1;
  const plat = flat('sh', X0, py + 5, x + 1.4, py + 7) + box(X0, py, x, py + 5, 0, ph - 4) + box(X0 - .2, py - .2, x + .2, py + 5.2, ph - 4, ph, ' s') + st;
  const seg = (t: number) => mid(A.ctr[N], A.ctr[N + 1], t);
  // محطات الاختبار: خطوط بعرض الشريط على الصعود الأخير
  const rungs: Pt[] = []; let rg = '';
  for (let k = 0; k < levels; k++) { const t = .16 + k * (.64 / Math.max(1, levels - 1)), a = mid(A.f[N], A.f[N + 1], t), b = mid(A.f[N], A.f[N + 1], t + .018); rg += poly([add(a, W, .08), add(a, W, .92), add(b, W, .92), add(b, W, .08)]); rungs.push(add(mid(A.f[N], A.f[N + 1], t), W, .92)); }
  const K0 = KP, ks = at(...K0);
  const ground = palmDefs() + `<g class="gd">${[...plates].map(([d, s]) => `<path class="pl${fade(d)}" d="${tight(s)}"/>`).join('')}${el('pz', paved)}${el('sh', foot.slice(1).map((b, i) => { const a = foot[i], o = TX - WX + 1.5, e = TX + 1.5; return poly([at(a[0] + o, a[1] + 1.5), at(a[0] + e, a[1] + 1.5), at(b[0] + e, b[1] + 1.5), at(b[0] + o, b[1] + 1.5)]); }).join(''))}</g>` + back.join('') + front.join('');
  const svg = pier + `<g class="aw0">${A.svg}${el('rg', rg)}</g>` + plat + kiosk(K0[0], K0[1], issue) + grove([[K0[0] + 5, K0[1] - 1, 28], [K0[0] - 4, K0[1] + 4, 24]]) + A.flag;
  const e0 = A.ts.reduce<Box>((b, t) => [Math.min(b[0], t.box[0]), Math.min(b[1], t.box[1]), Math.max(b[2], t.box[2]), Math.max(b[3], t.box[3])], [1e9, 1e9, -1e9, -1e9]);
  const tipX = A.tip[0], hx = add(A.ctr[N + 1], W, .5)[0], gx = at(X0, py + 14)[0], g1 = at(x, py + 5);
  return {
    view: [-1900, -1300, 4700, 2000], ground, svg, towers: A.ts, route: A.ctr, rungs, seat: seg(.925), gates: gp, walks, piers,
    folds: A.f.slice(1, N + 1).map((p) => add(p, W, .04)), halo: el('eg', A.edge) + A.ts.map((t) => t.halo).join(''),
    spots: { seat: mid(A.f[N], A.f[N + 1], .87), kiosk: [ks[0] + 5, ks[1] - 76] },
    stops: {
      hero: [A.f[0][0] - 24, A.tip[1] - 8, Math.max(tipX, hx + 60) + 10, e0[3] + 40],
      gates: [gx - 30, at(X0, py, 150)[1], g1[0] + 60, at(x, py + 14)[1] + 60],
      square: [(piers[0]?.[0] ?? 0) - 66, (piers[values - 1]?.[1] ?? 0) - 66, (piers[values - 1]?.[0] ?? 0) + 66, (piers[0]?.[1] ?? 0) + 52],
      kiosk: [ks[0] - 150, ks[1] - 120, ks[0] + 150, ks[1] + 80],
      line: [A.ctr[N][0] - 90, seg(.86)[1], seg(.86)[0] + 175, A.ctr[N][1] + 60],
      head: [seg(.7)[0] - 150, A.tip[1] - 40, tipX + 130, seg(.7)[1] + 40],
    },
  };
}

// ===== رؤوس الصفحات الداخلية =====
const G = (x: number, y: number, z: number) => foldOf(x, y, z);
const bbox = (ps: Pt[], m = 14): Box => [Math.min(...ps.map((p) => p[0])) - m, Math.min(...ps.map((p) => p[1])) - m, Math.max(...ps.map((p) => p[0])) + m, Math.max(...ps.map((p) => p[1])) + m];
const post = (x: number, y: number, z: number) => flat('sh', x - 1.2, y + 1.4, x + 1.8, y + 3) + box(x - 1.6, y - 1.6, x + 1.6, y + 1.6, 0, 12) + box(x - 1.8, y - 1.8, x + 1.8, y + 1.8, 12, 16, ' c') + box(x - .9, y - .9, x + .9, y + .9, 16, z, ' p');
const spot = (x: number, y: number, g: string, z = 0) => { const [a, b] = at(x, y, z); return `<g transform="translate(${a} ${b})scale(1.7)">${g}</g>`; };
const crew = (ps: number[][]) => ps.map(([x, y, z = 0]) => spot(x, y, walker(), z)).join('');
/** مشهد كل صفحة في الساحة قدّام الشريط: الفريق ناس واقفون، والنشرة كشك، والعضويات درج، والمعرفة رفّ كتب… */
const SCENE: Record<string, () => string> = {
  about: () => crew([[15, 9]]), story: () => spot(13, 9, cart()), news: () => crew([[14, 7], [16, 10]]), albums: () => crew([[15.5, 9]]),
  team: () => crew([[4, 5], [8, 4], [12, 3], [6, 9], [10, 8], [14, 7], [9, 12], [13, 11]]),
  knowledge: () => box(12, 5, 18, 10, 0, 9, ' s') + box(12.4, 5.3, 17.7, 9.8, 9, 17) + box(12, 5.2, 17.4, 9.6, 17, 23, ' c') + box(12.6, 5.4, 17.8, 9.7, 23, 33, ' s') + box(12.9, 5.6, 17.3, 9.4, 33, 41),
  newsletter: () => kiosk(11, 7) + crew([[6, 13], [15.4, 11.5]]),
  membership: () => box(4, 1.5, 12, 4, 0, 40) + box(3.8, 1.3, 12.2, 4.2, 40, 44, ' s') + stairs(4.6, 4, 6.8, 40, 9, .9) + crew([[7, 14.2]]) + spot(9.5, 2.8, seat(), 44),
  contact: () => crew([[13.5, 9], [16.5, 7.5]]), quiz: () => crew([[15, 9]]),
};
/** قطعة قصيرة من الشريط: طيّة ثم صعود برأس السهم، وقدامها مشهد القسم ولافتته. gap: قطعة ناقصة من الصعود (صفحة الخطأ). */
export function piece(icon: string, gap = false, key = ''): { svg: string; box: Box } {
  uid = 0;
  const f = [G(0, 8, 14), G(0, 0, 118), G(12, -3, 74), G(12, -17, 236)], cut = (t: number) => mid(f[2], f[3], t);
  const l0 = leg({ a: f[0], b: f[1], tl: 34, bl: 14, br: 14 }, 0), l1 = leg({ a: f[1], b: f[2] }, 1), l2 = leg({ a: f[2], b: gap ? cut(.2) : f[3], br: 16, last: !gap }, 2), l3 = gap ? leg({ a: cut(.78), b: f[3], last: true }, 3).svg : '', hd = head(f[2], f[3], 3);
  const lost = gap ? `<path class="gh" d="${poly([cut(.24), cut(.7), add(cut(.7), W), add(cut(.24), W)])}"/>` : '';
  const X = 6.5, Y = 11, w = 7.6, z = 16, h = 92, [tx, ty] = at(X + w / 2, Y, z + h / 2);
  const sign = icon ? flat('sh', X, Y, X + w, Y + 1.8) + el('ln', poly([at(X + 1, Y), at(X + 1, Y, z)], false) + poly([at(X + w - 1, Y), at(X + w - 1, Y, z)], false)) + box(X, Y - .7, X + w, Y, z, z + h, ' s') + `<path class="ic" transform="matrix(1 .5 0 1 ${tx} ${ty})scale(2.9)translate(-12 -12)" d="${icon}"/>` : '';
  // محطات الصعود الأربع على صفحة الاختبار
  const rungs = key === 'quiz' ? el('rg', [.2, .4, .6, .8].map((t) => { const a = mid(f[2], f[3], t), b = mid(f[2], f[3], t + .035); return poly([add(a, W, .08), add(a, W, .92), add(b, W, .92), add(b, W, .08)]); }).join('')) : '';
  const back = `<g class="cx">${[[-9, -19, 14, 60], [-3, -20, 10, 96], [15, -19, 8, 44], [15, -11, 6, 26]].map(([x, y, , h]) => box(x, y, x + 4.6, y + 5, 0, h)).join('')}</g>`;
  const own = SCENE[key] && ['newsletter', 'membership', 'team'].includes(key), scene = own || !SCENE[key] ? '' : SCENE[key]();
  return { svg: flat('pl', -15, -23, 21, 16) + flat('pz', -12, -14, 18, 13) + back + palms([[-13, -10, 26], [19, -2, 24], [-13.5, 14, 22], [19.5, 14, 26]]) + post(9, -13, gap ? 40 : 176) + post(9.5, -3, 66) + l1.svg + l2.svg + lost + l3 + rungs + hd.svg + post(-3.5, 0, 108) + l0.svg + (own ? SCENE[key]() : sign) + scene, box: bbox([...f, ...f.map((p) => add(p, W)), hd.tip, at(-15, 16), at(21, -23), at(21, 16)], 8) };
}
/** السهم كامل بأبراجه (صفحة الفعاليات). */
export function whole(counts: number[]): { svg: string; box: Box } {
  uid = 0; const A = arrow(counts, 'rs-e', false), t = A.ts.map((x) => x.box);
  return { svg: A.svg + A.flag, box: bbox([...A.f, ...A.f.map((p) => add(p, W)), A.tip, ...t.map((b): Pt => [b[0], b[1]]), ...t.map((b): Pt => [b[2], b[3]])], 12) };
}
/** طيّة لقاء واحد وبرجها، والسهم صاعد منها (صفحة فعالية). */
export function stop(count: number, i: number): { svg: string; box: Box } {
  uid = 0; const t = tower(count, i, 0, 0, 'rs-s'), f = [G(0, 9, t.h - 60), G(0, 0, t.h), G(0, -8, t.h + 96)], hd = head(f[1], f[2], 2);
  return { svg: flat('pl', -16, -14, 16, 14) + flat('pz', -8, -9, 8, 10) + `<g class="cx">${box(-14, -12, -9, -6, 0, 52) + box(10, -12, 14.5, -7, 0, 74) + box(10, -3, 14.5, 2, 0, 34)}</g>` + palms([[-13, 2, 26], [-12, 11, 24], [13, 10, 28]]) + t.svg + leg({ a: f[1], b: f[2], last: true }, 1).svg + hd.svg + leg({ a: f[0], b: f[1], bl: 14, br: 14 }, 0).svg, box: bbox([...f, ...f.map((p) => add(p, W)), hd.tip, at(-16, 14), at(16, -14), at(16, 14)], 8) };
}
