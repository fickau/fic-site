// رسم الشكل السابع «البستان»: كل شجرة لقاء، وكل ثمرة حضور واحد. الرسم ينحسب وقت البناء من محتوى الموقع.
// الشجرة ما تنرسم باليد: جذع يتفرّع، وكتل ورق فوق بعضها، وثمار موزّعة داخل الظل بلا تراكب. مساحة الظل تتبع عدد الحضور.
// لو ما تطابق عدد الثمار أو الشتلات مع المحتوى يوقف البناء. الألوان كلها من src/styles/grove.css، فالليل والنهار من نفس الرسم.
export type Pt = [number, number];
const TAU = Math.PI * 2;
const r0 = (n: number) => Math.round(n);
const r1 = (n: number) => Math.round(n * 10) / 10;
/** يختصر المسارات بلا تغيير في الرسم: المسافة قبل السالب، والصفر قبل الفاصلة. */
const slim = (svg: string) => svg.replace(/ d="[^"]*"/g, (d) => d.replace(/(?<=[\d]) -/g, '-').replace(/(?<![\d.])0\.(?=\d)/g, '.'));

/** عشوائية ثابتة: نفس اللقاء يعطي نفس الشجرة في كل بناء. */
export function seeded(seed: number) {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Blob = [number, number, number]; // مركز ونصف قطر
const inside = (bs: Blob[], x: number, y: number, pad: number) => bs.some(([cx, cy, r]) => Math.hypot(x - cx, y - cy) < r - pad);

/** حدود اتحاد الكتل من مركزها، بحواف مفصّصة مثل طرف الورق. */
function outline(bs: Blob[], ox: number, oy: number, step: number, rnd: () => number) {
  const reach = (a: number) => {
    let far = 0;
    for (const [cx, cy, r] of bs) {
      const dx = cx - ox, dy = cy - oy, along = dx * Math.cos(a) + dy * Math.sin(a), off = Math.abs(-dx * Math.sin(a) + dy * Math.cos(a));
      if (off < r) far = Math.max(far, along + Math.sqrt(r * r - off * off));
    }
    return far;
  };
  const pts: Pt[] = [];
  for (let a = rnd() * .3, end = a + TAU; a < end - .04;) {
    const d = reach(a);
    pts.push([ox + Math.cos(a) * d, oy + Math.sin(a) * d]);
    a += (step * (.75 + rnd() * .6)) / Math.max(d, 1);
  }
  return bumps(pts, true);
}
/** سلسلة أقواس بين نقاط. */
function bumps(pts: Pt[], close = false) {
  let d = `M${r0(pts[0][0])} ${r0(pts[0][1])}`, [px, py] = [r0(pts[0][0]), r0(pts[0][1])];
  const rest = close ? [...pts.slice(1), pts[0]] : pts.slice(1);
  for (const [x, y] of rest) {
    const qx = r0(x), qy = r0(y), dx = qx - px, dy = qy - py, c = Math.hypot(dx, dy);
    if (c < 1) continue;
    // قفزة بين كتلتين: نقسمها فصوصًا صغيرة بدل قوس واحد كبير
    const m = Math.max(1, Math.round(c / 17));
    for (let k = 1; k <= m; k++) { const tx = r0(px + (dx * k) / m), ty = r0(py + (dy * k) / m), sx = r0(px + (dx * (k - 1)) / m), sy = r0(py + (dy * (k - 1)) / m), r = r0(Math.hypot(tx - sx, ty - sy) * .62) || 1; d += `a${r} ${r} 0 0 1 ${tx - sx} ${ty - sy}`; }
    px = qx; py = qy;
  }
  return d + (close ? 'z' : '');
}
/** كتلة مضاءة: طرفها العلوي مفصّص، وأسفلها قوس ناعم ينغمس في الظل. */
function cap([cx, cy, r]: Blob, rnd: () => number, lean = -.35) {
  const a0 = Math.PI + .12 + lean * .6, a1 = TAU - .12 + lean * .6, n = Math.max(5, Math.round((r * Math.PI) / 12)), pts: Pt[] = [];
  for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; pts.push([cx + Math.cos(a) * r * (.96 + rnd() * .08), cy + Math.sin(a) * r * .88]); }
  const [fx, fy] = pts[0].map(r0), [lx, ly] = pts[n].map(r0);
  return `${bumps(pts)}Q${r0((fx + lx) / 2 + r * .12)} ${r0((fy + ly) / 2 + r * .62)} ${fx} ${fy}z`;
}
/** ورقة ليمون: لوزية، من نقطة وباتجاه. */
function leaf(x: number, y: number, a: number, l: number) {
  const dx = Math.cos(a) * l, dy = Math.sin(a) * l, nx = -Math.sin(a) * l * .42, ny = Math.cos(a) * l * .42, f = l > 20 ? r0 : (n: number) => Math.round(n * 2) / 2;
  return `M${r0(x)} ${r0(y)}q${f(dx * .45 + nx)} ${f(dy * .45 + ny)} ${f(dx)} ${f(dy)}q${f(-dx * .55 - nx)} ${f(-dy * .55 - ny)} ${f(-dx)} ${f(-dy)}`;
}
/** نقاط بلا تراكب داخل الكتل. العدد مطلوب بالضبط. */
function scatter(count: number, bs: Blob[], box: number[], gap: number, pad: number, rnd: () => number, ok: (x: number, y: number) => boolean = () => true) {
  const out: Pt[] = [];
  for (let g = gap; out.length < count; g *= .97) {
    for (let k = 0; k < 2600 && out.length < count; k++) {
      const x = r1(box[0] + rnd() * (box[2] - box[0])), y = r1(box[1] + rnd() * (box[3] - box[1]));
      if (inside(bs, x, y, pad) && ok(x, y) && out.every(([a, b]) => Math.hypot(a - x, b - y) >= g)) out.push([x, y]);
    }
    if (g < 10 && out.length < count) throw new Error(`grove: ما وسعت الشجرة ${count} ثمرة`);
  }
  return out;
}
/** الثمار مسار واحد: كل ثمرة نقطة «M س ص h0» برأس مدوّر، فالعدد مقروء من المسار نفسه. */
export const dots = (ps: Pt[]) => ps.map(([x, y]) => `M${x} ${y}h0`).join('');
export const countDots = (svg: string) => (svg.match(/h0/g) ?? []).length;

export interface Tree { svg: string; w: number; up: number; down: number; view: string; count: number }
// طبع كل شجرة: عرض الظل، ارتفاعه، طول الجذع، والميل
const HABIT: [number, number, number, number][] = [[1.1, .88, .52, .03], [.86, 1.1, .56, -.14], [1.26, .74, .5, .1], [.92, 1.04, .62, .1], [1.14, .82, .48, -.12], [1, .96, .56, .14], [.88, 1.08, .5, -.06], [1.3, .7, .5, -.04], [.98, .96, .6, -.16]];
export function tree(count: number, i: number): Tree {
  const rnd = seeded(i * 97 + count), [kw, kh, kt, tilt] = HABIT[i % HABIT.length];
  const R = 8.7 * Math.sqrt(count), a = R * kw, b = R * kh, th = R * kt, cx = tilt * R, cy = -(th + b * .8);
  // كتل الظل: حلقة حول المركز، وأسفلها أعرض (تنورة الحمضيات)
  const n = 8 + Math.floor(rnd() * 3), bs: Blob[] = [[cx, cy - b * .08, R * .6]];
  for (let k = 0; k < n; k++) {
    const t = (k / n) * TAU + rnd() * .35, r = R * (.3 + rnd() * .14), low = Math.sin(t) > .3 ? .54 : .64;
    bs.push([cx + Math.cos(t) * (a - r) * 1.08, cy + Math.sin(t) * (b - r) * (low / .58), r]);
  }
  const box = [cx - a * 1.1, cy - b * 1.1, cx + a * 1.1, cy + b * 1.05];
  const back = outline(bs, cx, cy, 15, rnd);
  // الجذع والفروع: ثلاث درجات سماكة
  const tw = R * .15, lean = tilt * R * .5, fork: Pt = [lean, -th * .82];
  const trunk = `M${r0(-tw * 1.25)} 2q${r1(tw * .7)} ${r0(-th * .2)} ${r1(tw * .72 + lean * .6)} ${r0(-th * 1.02)}h${r1(tw * 1.1)}q${r1(-tw * .1)} ${r0(th * .75)} ${r1(tw * .85 - lean * .6)} ${r0(th * 1.02)}q${r1(-tw * 1.3)} ${r1(tw * .25)} ${r1(-tw * 2.67)} 0z`;
  let limbs = '', twigs = '';
  const arms = 4 + (i % 2);
  for (let k = 0; k < arms; k++) {
    const t = Math.PI * (1.2 + (.6 * k) / (arms - 1)) + (rnd() - .5) * .16, l = R * (.5 + rnd() * .22) * (k % (arms - 1) ? kh * 1.15 : kw), ex = fork[0] + Math.cos(t) * l, ey = fork[1] + Math.sin(t) * l * .95;
    limbs += `M${r0(fork[0])} ${r0(fork[1] + 6)}Q${r0(fork[0] + Math.cos(t) * l * .3)} ${r0(fork[1] + Math.sin(t) * l * .7)} ${r0(ex)} ${r0(ey)}`;
    for (const s of [-1, 1]) { const u = t + s * (.45 + rnd() * .3), m = l * (.34 + rnd() * .16); twigs += `M${r0(ex)} ${r0(ey)}q${r0(Math.cos(t) * m * .5)} ${r0(Math.sin(t) * m * .5)} ${r0(Math.cos(u) * m)} ${r0(Math.sin(u) * m)}`; }
  }
  // كتل مضاءة فوق الظل
  const lit: Blob[] = [];
  for (let k = 0, tries = 0; k < 9 && tries < 400; tries++) {
    const r = R * (.24 + rnd() * .1), x = box[0] + rnd() * (box[2] - box[0]), y = box[1] + rnd() * (box[3] - box[1]);
    if (!inside(bs, x - r * .6, y - r * .6, 2) || !inside(bs, x + r * .8, y + r * .2, 2) || !inside(bs, x, y - r * .85, 2) || !inside(bs, x, y + r * .4, 6) || lit.some(([p, q, s]) => Math.hypot(p - x, q - y) < (s + r) * .78)) continue;
    lit.push([x, y, r]); k++;
  }
  lit.sort((p, q) => p[1] - q[1]);
  const mid = lit.map((c) => cap(c, rnd)).join('');
  // أوراق مفردة: على الطرف تكسر الحافة، وعلى الكتل تعطي ملمس
  let edge = '', shine = '';
  for (let k = 0; k < Math.round(R * .5); k++) {
    const [bx, by, br] = bs[1 + Math.floor(rnd() * (bs.length - 1))], t = Math.atan2(by - cy, bx - cx) + (rnd() - .5) * 2, x = bx + Math.cos(t) * br, y = by + Math.sin(t) * br;
    if (!inside(bs, x, y, 3)) edge += leaf(x - Math.cos(t) * 3, y - Math.sin(t) * 3, t + (rnd() - .5) * 1.3, 11 + rnd() * 4);
  }
  for (const [x, y, r] of lit) for (let k = 0; k < Math.round(r / 3.2); k++) { const t = Math.PI * (1.1 + rnd() * .7), d = r * (.35 + rnd() * .5); shine += leaf(x + Math.cos(t) * d, y + Math.sin(t) * d * .9, t + (rnd() - .5) * 1.6, 10 + rnd() * 4); }
  // الثمار: أربع دفعات من أسفل لأعلى، حتى تطلع موجة
  const fruit = scatter(count, bs, box, 14.6, 7.5, rnd).sort((p, q) => q[1] - p[1]);
  const part = Math.ceil(count / 4), f = [0, 1, 2, 3].map((k) => fruit.slice(k * part, (k + 1) * part)).filter((x) => x.length);
  const id = `gv-${i}`;
  const svg = slim(`<ellipse class="sh" cx="${r0(R * .1)}" cy="3" rx="${r0(a * .92)}" ry="${r0(R * .11)}"/><g class="cr"><path class="lf e" d="${edge}"/><path class="c1" d="${back}"/></g>`
    + `<g class="wd"><path class="tr" d="${trunk}"/><path class="lb" d="${limbs}" stroke-width="${r1(tw * .62)}" pathLength="1"/><path class="tg" d="${twigs}" stroke-width="${r1(tw * .32)}" pathLength="1"/></g>`
    + `<g class="cr"><path class="c2" d="${mid}"/><path class="lf s" d="${shine}"/></g>`
    + f.map((ps, k) => `<g class="fr" style="--k:${k}"><use class="ho" href="#${id}${k}"/><path id="${id}${k}" d="${dots(ps)}"/><use class="hi" href="#${id}${k}" x="-1.6" y="-1.8"/></g>`).join(''));
  if (countDots(svg) !== count) throw new Error(`grove: شجرة ${i + 1} فيها ${countDots(svg)} ثمرة والحضور ${count}`);
  const w = Math.ceil(Math.max(-box[0], box[2]) + 6), up = Math.ceil(-box[1] + 6), down = Math.ceil(R * .11 + 6);
  return { svg, w: w * 2, up, down, view: `${-w} ${-up} ${w * 2} ${up + down}`, count };
}

// ===== الأغصان والجذور: خط متناقص السماكة =====
const curve = (p: Pt[], t: number): Pt => { const u = 1 - t, c = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; return [0, 1].map((k) => p.reduce((s, q, i) => s + q[k] * c[i], 0)) as Pt; };
/** غصن مرسوم على منحنى من أربع نقاط، من سماكة لسماكة، بتعرّج خفيف. */
export function taper(p: Pt[], w0: number, w1: number, rnd: () => number, n = 12) {
  const l: Pt[] = [], r: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, [x, y] = curve(p, t), [ax, ay] = curve(p, Math.max(0, t - .02)), [bx, by] = curve(p, Math.min(1, t + .02)), h = Math.hypot(bx - ax, by - ay) || 1;
    const w = (w0 + (w1 - w0) * Math.pow(t, .8)) * (.88 + rnd() * .24) / 2, nx = (-(by - ay) / h) * w, ny = ((bx - ax) / h) * w;
    l.push([x + nx, y + ny]); r.unshift([x - nx, y - ny]);
  }
  const run = (ps: Pt[]) => ps.slice(1, -1).map(([x, y], i) => { const [q, z] = ps[i + 2]; return `Q${r1(x)} ${r1(y)} ${r1((x + q) / 2)} ${r1((y + z) / 2)}`; }).join('');
  const all = [...l, ...r];
  return `M${all[0].map(r1).join(' ')}${run(all)}L${all[all.length - 1].map(r1).join(' ')}z`;
}
/** أوراق على جانبي منحنى. */
function leaves(p: Pt[], n: number, len: number, rnd: () => number, from = .12) {
  let a = '', b = '';
  for (let i = 0; i < n; i++) {
    const t = from + ((1 - from) * (i + .5)) / n, [x, y] = curve(p, t), [qx, qy] = curve(p, Math.min(1, t + .03)), dir = Math.atan2(qy - y, qx - x), s = i % 2 ? 1 : -1;
    const d = leaf(x, y, dir + s * (.75 + rnd() * .5), len * (.8 + rnd() * .4));
    if (rnd() > .45) a += d; else b += d;
  }
  const [x, y] = curve(p, 1), [qx, qy] = curve(p, .96);
  return [a + leaf(x, y, Math.atan2(y - qy, x - qx), len), b];
}
/** غصن حمضيات لرؤوس الصفحات. fruits: عدد الثمار لو كان رقمًا حقيقيًا، وإلا صفر. */
export function sprig(seed: number, bare = false) {
  const rnd = seeded(seed), main: Pt[] = [[430, 30 + rnd() * 30], [320, 30 + rnd() * 40], [200, 130 + rnd() * 50], [30, 110 + rnd() * 60]];
  let wood = taper(main, 15, 3, rnd), a = '', b = '';
  for (const [t, dy] of [[.3, 95], [.5, -80], [.68, 80]] as const) {
    const [x, y] = curve(main, t), arm: Pt[] = [[x, y], [x - 30, y + dy * .25], [x - 60, y + dy * .8], [x - 112 - rnd() * 24, y + dy * (.85 + rnd() * .3)]];
    wood += taper(arm, 7, 2, rnd, 7);
    if (!bare) { const [p, q] = leaves(arm, 9, 34, rnd); a += p; b += q; }
    else for (const s of [-1, 1]) wood += taper([curve(arm, .55), [x - 60, y + dy * .55 + s * 12], [x - 80, y + dy * .6 + s * 26], [x - 92, y + dy * .6 + s * 40]], 3.4, 1.4, rnd, 4);
  }
  if (!bare) { const [p, q] = leaves(main, 15, 38, rnd, .2); a += p; b += q; } else { const [x, y] = curve(main, .62); a = ''; b = leaf(x, y + 3, 1.35, 34); }
  return { svg: `<path class="tr" d="${wood}"/><path class="lf e" d="${a}"/><path class="lf m" d="${b}"/>`, view: '-20 -70 460 330' };
}

// ===== المشتل: كل شتلة عضو =====
export const SPROUT = '<g id="gv-sp"><path class="sp-s" d="M0 0q1-5 0-10"/><path class="sp-l" d="M0-9q-1-8-10-8 0 8 10 8zM0-9q1-10 9-11 2 9-9 11z"/></g>';
export interface Bed { svg: string; view: string; w: number; h: number }
export function bed(count: number): Bed {
  // أقرب صفوف كاملة لشكل حوض عريض
  const want = Math.sqrt(count * 2.1), fit = Array.from({ length: count }, (_, i) => i + 1).filter((c) => count % c === 0).sort((a, b) => Math.abs(a - want) - Math.abs(b - want))[0];
  const cols = fit > 26 || (fit === 1 && count > 1) ? Math.ceil(want) : fit, rows = Math.ceil(count / cols), rnd = seeded(count + 7), CW = 23, RH = 19;
  const W = cols * CW + 14, H = rows * RH + 12, half = W / 2, far = .9;
  const at = (v: number) => half * (far + (1 - far) * v);
  let soil = `<path class="so" d="M${r0(-at(0))} 0Q0-7 ${r0(at(0))} 0L${r0(half)} ${H}Q0 ${H + 8} ${r0(-half)} ${H}z"/><path class="sd" d="M${r0(-half)} ${H}Q0 ${H + 8} ${r0(half)} ${H}v9Q0 ${H + 17} ${r0(-half)} ${H + 9}z"/>`, plants = '', n = 0;
  for (let k = 0; k < rows; k++) {
    const y = 16 + k * RH, f = at(y / H) / half, inRow = Math.min(cols, count - n);
    soil += `<path class="fu" d="M${r0(-(half - 6) * f)} ${y}Q0 ${y - 4} ${r0((half - 6) * f)} ${y}"/>`;
    for (let c = 0; c < inRow; c++, n++) { const x = (c - (inRow - 1) / 2) * CW * f + (rnd() - .5) * 3; plants += `<use href="#gv-sp" x="${r0(x)}" y="${r0(y - 1 + (rnd() - .5) * 2)}"/>`; }
  }
  const drawn = (plants.match(/#gv-sp/g) ?? []).length;
  if (drawn !== count) throw new Error(`grove: الحوض فيه ${drawn} شتلة والأعضاء ${count}`);
  return { svg: soil + plants, view: `${-Math.ceil(half) - 2} -14 ${Math.ceil(half) * 2 + 4} ${H + 32}`, w: Math.ceil(half) * 2 + 4, h: H + 32 };
}

// ===== الجذور =====
/** جذور من خط الأرض لعدد n من القيم. عرضي للكمبيوتر، وعمودي للجوال. */
export function roots(n: number) {
  const rnd = seeded(41), W = 1200;
  let wood = '', fine = '';
  const hair = (p: Pt[], k: number, len: number) => { for (let i = 0; i < k; i++) { const [x, y] = curve(p, .25 + (.7 * i) / k), s = i % 2 ? 1 : -1, dx = s * len * (.6 + rnd() * .6), dy = len * (.35 + rnd() * .6); fine += `M${r0(x)} ${r0(y)}q${r0(dx * .3)} ${r0(dy * .1)} ${r0(dx)} ${r0(dy)}`; } };
  for (let i = 0; i < n; i++) {
    const tip = W - (W * (i + .5)) / n, x0 = 600 + (tip - 600) * .16, p: Pt[] = [[x0, -6], [x0 + (tip - x0) * .15, 90], [tip - (tip - x0) * .15, 70], [tip, 205]];
    wood += taper(p, 30, 5, rnd, 16); hair(p, 9, 46);
  }
  const wide = `<path class="rh" d="${fine}"/><path class="rt" d="${wood}"/>`;
  fine = ''; let tall = '';
  const H = 200 * n, main: Pt[] = [[30, -4], [44, H * .3], [18, H * .6], [30, H - 130]];
  tall += taper(main, 15, 4, rnd, 20); hair(main, n * 5, 20);
  const tips = Array.from({ length: n }, (_, i) => 200 * i + 26).map((y) => { const p: Pt[] = [[30, y - 22], [24, y - 4], [12, y], [0, y + 4]]; tall += taper(p, 9, 3, rnd, 5); return y; });
  return { wide, tall: `<path class="rh" d="${fine}"/><path class="rt" d="${tall}"/>`, H, tips };
}

// ===== صندوق الحصاد: ثماره برقم العدد =====
export function crate(issue: number) {
  let m = 1; while ((m * (m + 1)) / 2 < issue) m++;
  m = Math.max(m, 4);
  const r = 104 / m, ps: Pt[] = [];
  for (let k = 0, left = issue; left > 0; k++) { const c = Math.min(m - k, left); for (let i = 0; i < c; i++) ps.push([r1((i - (c - 1) / 2) * r * 2), r1(-r * .55 - k * r * 1.74)]); left -= c; }
  if (ps.length !== issue) throw new Error(`grove: الصندوق فيه ${ps.length} ثمرة والعدد ${issue}`);
  const top = Math.min(...ps.map((p) => p[1])) - r, rnd = seeded(issue);
  const lv = ps.filter((_, i) => i % 3 === 0).map(([x, y]) => leaf(x, y - r * .8, -.5 - rnd() * 1.8, r * .9)).join('');
  const slat = (y: number) => `<path class="sl" d="M-124 ${y}h248v30h-248z"/>`;
  return { view: `-134 ${Math.floor(top - 22)} 268 ${Math.ceil(140 - top + 22)}`, w: 268, h: Math.ceil(140 - top + 22), svg: `<path class="bk" d="M-116-16h232v136h-232z"/><g class="fr" style="stroke-width:${r1(r * 1.92)}"><path d="${dots(ps)}"/></g><g class="fr hi" style="stroke-width:${r1(r * .5)}"><path d="${dots(ps.map(([x, y]) => [r1(x - r * .3), r1(y - r * .34)]))}"/></g><path class="lf m" d="${lv}"/>${slat(8)}${slat(46)}${slat(84)}<path class="po" d="M-128-4h20v130h-20zM108-4h20v130h-20z"/><path class="lbl" d="M-52 24h104v76h-104z"/><text x="0" y="78">${issue}</text>` };
}

// ===== بوابة البستان: غصنان يلتقيان =====
export function arch() {
  const rnd = seeded(12), L: Pt[] = [[22, 230], [20, 80], [150, 30], [408, 44]], R: Pt[] = [[778, 230], [780, 80], [650, 30], [392, 40]];
  const [a, b] = leaves(L, 40, 30, rnd, .06), [c, d] = leaves(R, 40, 30, rnd, .06);
  return { view: '-10 -14 820 246', svg: `<path class="tr" d="${taper(L, 20, 5, rnd, 16)}${taper(R, 20, 5, rnd, 16)}"/><path class="lf e" d="${a}${c}"/><path class="lf m" d="${b}${d}"/>` };
}

// ===== توزيع الأشجار على التل =====
// كل شجرة: موضعها ومقياسها كنسبة من عرض المشهد وارتفاعه، لمقاس الكمبيوتر ومقاس الجوال. الترتيب من يمين لشمال مثل القراءة.
export interface Spot { x: number; y: number; row: number }
export const WIDE = { w: 1440, h: 478, s: 1.1 }, TALL = { w: 390, h: 322, s: .6 };
const hillsWide = [(x: number) => 292 - 92 * Math.pow(Math.sin(Math.max(0, Math.min(1, (x + 60) / 1420)) * Math.PI * .5), 2), (x: number) => 372 - 26 * Math.sin(((x + 160) / 1440) * Math.PI)];
const hillsTall = [(x: number) => 172 - 40 * Math.pow(Math.sin(Math.max(0, Math.min(1, (x + 20) / 350)) * Math.PI * .5), 2), (x: number) => 228 - 8 * Math.sin((x / 390) * Math.PI), (x: number) => 312 - (x - 195) * .03];
// صفوف الجوال من الخلف للأمام: 2 ثم 3 ثم 4، والباقي على آخر صف
const rowOf = (i: number) => (i < 2 ? [0, 0, 2] : i < 5 ? [1, 2, 3] : [2, 5, 4]);
export function spots(n: number, tall: boolean): Spot[] {
  const S = tall ? TALL : WIDE, hs = tall ? hillsTall : hillsWide;
  return Array.from({ length: n }, (_, i) => {
    if (tall) {
      const [row, from, per] = rowOf(i), m = Math.min(Math.max(per, row === 2 ? n - from : 0), n - from), c = i - from;
      const x = row === 0 ? S.w - 82 - c * 158 : row === 1 ? S.w - 62 - c * 136 : S.w - 52 - (c * (S.w - 108)) / Math.max(1, m - 1);
      return { x: r1(x), y: r1(hs[row](x)), row };
    }
    const x = S.w - 158 - ((S.w - 268) * i) / Math.max(1, n - 1), row = i % 2; return { x: r1(x), y: r1(hs[row](x)), row };
  });
}
/** طبقة تل: سطحها وخطوط الحرث. */
export function hill(row: number, tall: boolean) {
  const S = tall ? TALL : WIDE, h = (tall ? hillsTall : hillsWide)[row], x0 = -S.w * .8, x1 = S.w * 1.8, up = tall ? 7 : 14;
  const line = (off: number) => Array.from({ length: 25 }, (_, i) => { const x = x0 + ((x1 - x0) * i) / 24; return `${r0(x)} ${r1(h(Math.max(-S.w * .15, Math.min(S.w * 1.15, x))) - up + off)}`; }).join('L');
  const rows = [1, 2.3, 4, 6.2].map((k) => `M${line(k * (tall ? 9 : 17))}`).join('');
  // سفوح بعيدة تذوب في السماء، خلف أول صف
  const far = row ? '' : `<path class="hf" d="M${x0} ${S.h * .5}C${r0(S.w * .1)} ${r0(S.h * .5)} ${r0(S.w * .14)} ${r0(S.h * .12)} ${r0(S.w * .36)} ${r0(S.h * .16)}S${r0(S.w * .62)} ${r0(S.h * .52)} ${r0(S.w * .8)} ${r0(S.h * .4)}S${r0(S.w * 1.2)} ${r0(S.h * .1)} ${x1} ${r0(S.h * .2)}V${S.h}H${x0}z"/>`;
  return `${far}<path class="h${row}" d="M${line(0)}L${x1} ${S.h + 400}H${x0}z"/><path class="fw" d="${rows}"/>`;
}
