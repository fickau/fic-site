// أماكن مجسمات «الحشد» في كل تشكيل، تنحسب مرة وحدة وقت البناء (src/components/HomeCrowd.astro و CrowdPose.astro).
// كل مجسم له نقطة وقوف (x، y عند قدمه) وحجم s. المجسم نفسه مرسوم في src/components/CrowdSprite.astro بمقاس 24×40.
// أول عناصر القائمة هم أعضاء العضوية الأساسية، ثم الخريجون، ثم الخبراء: كل عضو يحتفظ بلونه في كل التشكيلات.
export interface Spot { x: number; y: number; s: number; r?: number; k?: Kind; i?: number }
export type Kind = 'std' | 'alm' | 'exp';
export interface Formation { w: number; h: number; spots: Spot[] }

// عشوائية ثابتة: نفس الشكل في كل بناء
const rng = (seed: number) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const r1 = (n: number) => Math.round(n * 10) / 10;
const clean = (spots: Spot[]) => spots.map((p) => ({ ...p, x: r1(p.x), y: r1(p.y), s: Math.round(p.s * 100) / 100 }));

/** يوزّع المسارات على التشكيل: الخبراء ثم الخريجون، كل واحد أبعد ما يكون عن اللي قبله، فيبقون متفرقين وواضحين. الترتيب: أساسية، خريجون، خبراء. */
export function mixKinds(f: Formation, counts: Record<Kind, number>): Formation {
  const n = f.spots.length, kinds: Kind[] = Array(n).fill('std'), rand = rng(n + Math.round(f.w)), sx = 1000 / f.w, sy = 1000 / Math.max(f.h, f.w * 0.45);
  const cand = Array.from({ length: 60 }, () => Math.floor(rand() * n)), taken: number[] = [];
  const gap = (i: number, js: number[]) => Math.min(...js.map((j) => Math.hypot((f.spots[i].x - f.spots[j].x) * sx, (f.spots[i].y - f.spots[j].y) * sy)), 1e9);
  const rim = (i: number) => Math.min(f.spots[i].x * sx, 1000 - f.spots[i].x * sx) * 1.6 + 60; // لا يتجمعون على الأطراف
  const put = (k: Kind, c: number) => { const own: number[] = []; for (let m = 0; m < c; m++) { let b = -1, bd = -1; for (const i of cand.concat(f.spots.map((_, j) => j))) { if (kinds[i] !== 'std') continue; const d = Math.min(gap(i, own), gap(i, taken) * 1.35, rim(i)); if (d > bd) { bd = d; b = i; } } kinds[b] = k; own.push(b); taken.push(b); } };
  put('exp', counts.exp); put('alm', counts.alm);
  const by = (k: Kind) => f.spots.map((p, i) => ({ ...p, k: kinds[i] })).filter((p) => p.k === k);
  return { ...f, spots: [...by('std'), ...by('alm'), ...by('exp')] };
}

/** أقصر توزيع بين نقطتين لنفس العدد (الطريقة الهنغارية): cost[i][j] ← لكل i مكانه j. */
function assign(cost: number[][]): number[] {
  const n = cost.length, u = Array(n + 1).fill(0), v = Array(n + 1).fill(0), p = Array(n + 1).fill(0), way = Array(n + 1).fill(0);
  for (let i = 1; i <= n; i++) {
    p[0] = i; let j0 = 0; const minv = Array(n + 1).fill(Infinity), used = Array(n + 1).fill(false);
    do {
      used[j0] = true; const i0 = p[j0]; let d = Infinity, j1 = 0;
      for (let j = 1; j <= n; j++) if (!used[j]) { const c = cost[i0 - 1][j - 1] - u[i0] - v[j]; if (c < minv[j]) { minv[j] = c; way[j] = j0; } if (minv[j] < d) { d = minv[j]; j1 = j; } }
      for (let j = 0; j <= n; j++) if (used[j]) { u[p[j]] += d; v[j] -= d; } else minv[j] -= d;
      j0 = j1;
    } while (p[j0] !== 0);
    do { const j1 = way[j0]; p[j0] = p[j1]; j0 = j1; } while (j0);
  }
  const out = Array(n); for (let j = 1; j <= n; j++) out[p[j] - 1] = j - 1; return out;
}
/** يعطي كل عضو رقمًا ثابتًا (i) في كل التشكيلات، ويختار له أقرب مكان من مكانه السابق، فالكل يمشي أقصر طريق وما أحد يبدّل مساره. */
export function follow(from: Formation, to: Formation): Formation {
  const norm = (f: Formation, p: Spot) => [((p.x - f.w / 2) / f.w) * 1000, ((p.y - f.h / 2) / f.w) * 1000];
  const out: Spot[] = [];
  for (const k of ['std', 'alm', 'exp'] as Kind[]) {
    const a = from.spots.filter((p) => p.k === k), b = to.spots.filter((p) => p.k === k); if (a.length !== b.length) throw new Error(`crowd: ${k} ${a.length} ≠ ${b.length}`);
    const A = a.map((p) => norm(from, p)), B = b.map((p) => norm(to, p));
    assign(A.map(([x, y]) => B.map(([c, d]) => (x - c) ** 2 + (y - d) ** 2))).forEach((j, i) => out.push({ ...b[j], i: a[i].i }));
  }
  return { ...to, spots: out };
}
/** التشكيل الأول: الأرقام من 0. */
export const first = (f: Formation): Formation => ({ ...f, spots: f.spots.map((p, i) => ({ ...p, i })) });
/** طول كل عضو ودرجة لونه حسب رقمه: فروق بسيطة ثابتة، فكل واحد يبقى هو نفسه في كل الصفحة. نفس المعادلة في src/scripts/crowd.js. */
export const build = (i: number) => ({ tall: 0.94 + ((i * 37) % 13) / 100, shade: (i * 7) % 3 });

/** الحشد الواقف: صفوف متبادلة، القريب أكبر، والأطراف أعلى قليلًا فيحضن العنوان. */
export function standing(n: number, o: { w: number; h: number; rows: number; back: number; front: number; dy: number; lift: number; seed?: number }): Formation {
  const rand = rng(o.seed ?? 7), spots: Spot[] = [], base = Math.floor(n / o.rows);
  let left = n - base * o.rows;
  for (let r = 0; r < o.rows; r++) {
    const c = base + (left-- > 0 ? 1 : 0), t = r / (o.rows - 1), step = o.w / c;
    for (let i = 0; i < c; i++) {
      const x = (i + (r % 2 ? 0.75 : 0.25)) * step + (rand() - 0.5) * step * 0.3, u = (x - o.w / 2) / (o.w / 2);
      spots.push({ x, y: o.h - 10 - (o.rows - 1 - r) * o.dy - (1 - t) * o.lift * u * u + (rand() - 0.5) * o.dy * 0.35, s: o.back + (o.front - o.back) * t });
    }
  }
  return { w: o.w, h: o.h, spots: clean(spots) };
}

/** مثلث صفوف: 1 ثم 2 ثم 3… (136 = 16 صفًا و10 = 4 صفوف بالضبط). ما زاد يكمل الصف الأمامي. */
export function wedge(n: number, o: { gap: number; dy: number; s: number }): Formation {
  const rows: number[] = [];
  let left = n, k = 1;
  while (left > 0) { const c = Math.min(k, left); rows.push(c); left -= c; k++; }
  if (rows.length > 1 && rows[rows.length - 1] < rows[rows.length - 2]) rows.sort((a, b) => a - b);
  const wide = Math.max(...rows), w = wide * o.gap + 24 * o.s * 0.3, h = 40 * o.s + (rows.length - 1) * o.dy + 6;
  const spots = rows.flatMap((c, r) => Array.from({ length: c }, (_, i) => ({ x: w / 2 + (i - (c - 1) / 2) * o.gap, y: 40 * o.s + r * o.dy + 2, s: o.s })));
  return { w: r1(w), h: r1(h), spots: clean(spots) };
}

type Pt = [number, number];
type Shape = Pt[][]; // حدود الشكل: حد خارجي، ومعه حدود الفراغات إن وُجدت
const inside = ([x, y]: Pt, shape: Shape) => { let c = 0; for (const poly of shape) for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [d, e] = poly[j]; if (b > y !== e > y && x < ((d - a) * (y - b)) / (e - b) + a) c += b > e ? 1 : -1; } return c !== 0; };
const len = (poly: Pt[]) => poly.reduce((s, p, i) => { const q = poly[(i + 1) % poly.length]; return s + Math.hypot(q[0] - p[0], q[1] - p[1]); }, 0);
const along = (poly: Pt[], n: number): Pt[] => {
  const seg = poly.map((p, i) => { const q = poly[(i + 1) % poly.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]); }), all = seg.reduce((a, b) => a + b, 0), out: Pt[] = [];
  for (let i = 0; i < n; i++) { let d = (i / n) * all, j = 0; while (d > seg[j]) d -= seg[j++]; const p = poly[j], q = poly[(j + 1) % poly.length], t = d / seg[j]; out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
  return out;
};
/** مثل along، لكن كل زاوية حادة يقف عندها واحد، فالحروف والسهم تبان حوافها. */
const corners = (raw: Pt[], n: number): Pt[] => {
  const poly: Pt[] = []; for (const p of raw) { const q = poly.at(-1); if (q && Math.hypot(p[0] - q[0], p[1] - q[1]) < 9) poly[poly.length - 1] = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; else poly.push(p); }
  const m = poly.length, turn = (i: number) => { const a = poly[(i + m - 1) % m], b = poly[i], c = poly[(i + 1) % m]; const t = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]); return Math.abs(Math.atan2(Math.sin(t), Math.cos(t))); };
  const sharp = poly.map((_, i) => i).filter((i) => turn(i) > 0.75); if (sharp.length < 2) return along(raw, n);
  const runs = sharp.map((a, k) => { const b = sharp[(k + 1) % sharp.length], pts: Pt[] = [poly[a]]; for (let i = a; i !== b; ) { i = (i + 1) % m; pts.push(poly[i]); } return { pts, l: pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0), c: 1 }; });
  for (let left = n - runs.length; left > 0; left--) runs.reduce((x, y) => (y.l / y.c > x.l / x.c ? y : x)).c++;
  return runs.flatMap(({ pts, l, c }) => Array.from({ length: c }, (_, i) => { let d = (i / c) * l, j = 0; for (;;) { const a = pts[j], b = pts[j + 1], g = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d <= g || j === pts.length - 2) return [a[0] + ((b[0] - a[0]) * d) / g, a[1] + ((b[1] - a[1]) * d) / g] as Pt; d -= g; j++; } }));
};
/** يملأ أي شكل مغلق بعدد محدد: صف على الحد يرسم الشكل (edge)، والباقي يتوزع بالتساوي داخله. */
function fill(shape: Shape, n: number, edge: number, step = 7, rimOf = along): Pt[] {
  const total = shape.reduce((s, p) => s + len(p), 0); let left = edge;
  const rim = shape.flatMap((p, i) => { const c = i === shape.length - 1 ? left : Math.round((len(p) / total) * edge); left -= c; return rimOf(p, c); });
  const xs = shape.flat().map((p) => p[0]), ys = shape.flat().map((p) => p[1]), rand = rng(11), grid: Pt[] = [];
  for (let x = Math.min(...xs) + step / 2; x <= Math.max(...xs); x += step) for (let y = Math.min(...ys) + step / 2; y <= Math.max(...ys); y += step) if (inside([x, y], shape)) grid.push([x, y]);
  let pts = Array.from({ length: n - edge }, () => grid[Math.floor(rand() * grid.length)]);
  for (let it = 0; it < 60; it++) {
    const all = [...pts, ...rim], sum = all.map(() => [0, 0, 0]);
    for (const g of grid) { let b = 0, bd = Infinity; for (let i = 0; i < all.length; i++) { const d = (all[i][0] - g[0]) ** 2 + (all[i][1] - g[1]) ** 2; if (d < bd) { bd = d; b = i; } } sum[b][0] += g[0]; sum[b][1] += g[1]; sum[b][2]++; }
    pts = pts.map((p, i) => (sum[i][2] ? [sum[i][0] / sum[i][2], sum[i][1] / sum[i][2]] : p) as Pt);
  }
  return [...rim, ...pts];
}

// رمز النادي (السهم الصاعد المتعرج): حدّه مأخوذ من ملف الشعار نفسه public/brand/arrow_mark_large.png (840×481) بتتبّع آلي، بلا رسم من الذاكرة.
const MARK: Pt[] = [[818,2],[812,1],[658,55],[660,60],[699,84],[561,315],[533,173],[419,173],[401,180],[385,195],[277,374],[225,298],[121,298],[103,302],[86,312],[74,326],[0,453],[2,468],[9,476],[18,480],[114,480],[158,406],[163,401],[216,475],[222,480],[346,480],[427,349],[451,470],[457,479],[571,480],[590,474],[609,456],[795,142],[798,141],[834,163],[838,162]];
// حدود الأرقام من خط الموقع Montserrat بوزن 500، بارتفاع 300: [العرض، الحدود]. العدد نفسه ينكتب من بيانات العضويات.
const DIGIT: Record<string, [number, Shape]> = {
  0: [286,[[[143,303],[126,302],[110,299],[95,293],[80,285],[67,275],[55,263],[45,249],[37,233],[30,215],[25,195],[22,173],[21,150],[22,127],[25,105],[30,85],[37,67],[45,51],[55,37],[67,25],[80,15],[95,7],[110,1],[126,-2],[143,-3],[160,-2],[176,1],[191,7],[206,15],[219,25],[230,37],[241,51],[249,67],[256,85],[261,105],[264,127],[265,150],[264,173],[261,195],[256,215],[249,233],[241,249],[230,263],[219,275],[206,285],[191,293],[176,299],[160,302]],[[143,265],[154,264],[165,262],[175,258],[185,252],[193,245],[200,236],[207,226],[212,214],[217,200],[222,168],[222,150],[222,132],[217,100],[212,86],[207,74],[200,64],[193,55],[185,48],[175,42],[165,38],[154,36],[143,35],[132,36],[121,38],[111,42],[102,48],[93,55],[86,64],[79,74],[74,86],[69,100],[64,132],[64,150],[64,168],[69,200],[74,214],[79,226],[86,236],[93,245],[102,252],[111,258],[121,262],[132,264]]]],
  1: [159,[[[113,300],[71,300],[71,17],[90,37],[4,37],[4,0],[113,0]]]],
  2: [246,[[[16,300],[16,271],[152,139],[162,126],[171,109],[174,99],[176,85],[175,73],[172,64],[167,55],[160,48],[150,42],[140,38],[127,36],[112,35],[89,37],[78,39],[59,47],[50,53],[35,67],[6,42],[15,32],[26,23],[38,15],[52,8],[67,3],[82,0],[99,-3],[131,-3],[158,2],[181,12],[191,19],[199,27],[206,36],[212,45],[215,56],[218,68],[218,87],[215,109],[209,124],[194,147],[179,165],[60,279],[50,263],[231,263],[231,300]]]],
  3: [245,[[[12,275],[2,267],[22,233],[30,240],[50,251],[73,260],[99,265],[128,264],[142,262],[154,257],[164,251],[173,243],[178,234],[182,224],[183,212],[182,201],[179,191],[173,182],[165,174],[155,168],[142,164],[127,161],[85,160],[85,130],[174,20],[180,37],[16,37],[16,0],[214,0],[214,29],[125,139],[103,125],[143,127],[165,131],[183,139],[199,150],[211,163],[219,177],[224,194],[226,212],[225,224],[223,236],[219,247],[213,258],[206,268],[198,277],[188,284],[176,291],[162,297],[147,300],[131,303],[112,303],[97,303],[66,298],[37,288]]]],
  4: [287,[[[16,226],[16,196],[170,0],[216,0],[64,196],[42,189],[281,189],[281,226]],[[183,300],[184,124],[225,124],[225,300]]]],
  5: [246,[[[17,275],[7,267],[27,233],[35,240],[55,251],[78,260],[104,265],[133,264],[147,262],[159,257],[170,251],[178,243],[184,234],[187,223],[188,212],[186,196],[180,183],[169,172],[152,164],[128,158],[114,157],[29,157],[45,0],[214,0],[214,37],[61,37],[83,16],[71,140],[48,119],[128,120],[147,122],[164,126],[179,131],[191,137],[202,145],[211,153],[219,163],[224,173],[228,185],[230,197],[230,222],[228,235],[224,246],[219,257],[212,267],[203,276],[193,284],[181,291],[168,296],[153,300],[136,303],[118,303],[102,303],[71,298],[42,288]]]],
  6: [264,[[[109,299],[93,294],[78,286],[65,276],[53,264],[43,251],[35,235],[29,217],[24,198],[21,177],[21,154],[22,129],[25,107],[31,86],[39,68],[49,51],[60,37],[74,25],[89,15],[105,7],[123,1],[142,-2],[162,-3],[193,-1],[221,6],[237,14],[221,48],[201,38],[187,35],[171,33],[141,35],[122,40],[105,49],[90,62],[79,78],[70,97],[65,120],[64,147],[65,174],[68,193],[54,178],[62,160],[74,145],[90,133],[108,124],[128,119],[150,118],[165,118],[191,124],[203,129],[214,135],[224,142],[232,151],[239,161],[245,171],[249,183],[252,195],[253,209],[252,223],[249,236],[245,248],[239,259],[231,269],[222,278],[212,285],[201,292],[188,297],[161,303],[147,303],[127,302]],[[172,265],[186,257],[198,247],[206,234],[209,227],[211,211],[210,198],[207,187],[201,177],[193,168],[183,161],[171,157],[158,154],[143,153],[124,155],[107,160],[93,169],[82,181],[79,188],[74,203],[74,211],[76,226],[82,239],[86,246],[92,251],[106,261],[124,267],[145,269],[154,268]]]],
  7: [256,[[[72,300],[200,18],[211,37],[32,37],[54,16],[54,91],[13,91],[13,0],[239,0],[239,29],[118,300]]]],
  8: [276,[[[27,252],[22,240],[20,228],[19,215],[20,202],[22,191],[27,180],[33,170],[41,161],[50,154],[61,147],[73,142],[87,137],[120,132],[156,132],[188,137],[202,142],[215,147],[226,154],[235,161],[243,170],[249,180],[254,191],[256,202],[257,215],[256,228],[254,240],[249,252],[243,262],[234,271],[225,280],[214,287],[201,293],[187,297],[155,303],[138,303],[120,303],[88,297],[75,293],[62,287],[51,280],[41,271],[33,262]],[[67,237],[73,246],[82,254],[93,260],[106,265],[121,268],[138,269],[155,268],[170,265],[183,260],[194,254],[203,246],[209,237],[213,226],[214,214],[213,202],[209,192],[203,182],[194,175],[183,168],[170,164],[155,161],[138,160],[121,161],[106,164],[93,168],[82,175],[73,182],[67,192],[63,202],[62,214],[63,226]],[[82,108],[89,115],[99,120],[110,124],[123,127],[138,128],[152,127],[166,124],[177,120],[187,115],[194,108],[200,100],[203,90],[204,80],[203,69],[200,60],[194,51],[186,44],[176,39],[165,35],[152,32],[123,32],[111,35],[99,39],[90,44],[82,51],[76,59],[73,69],[72,80],[73,90],[76,100]],[[50,128],[42,120],[37,110],[33,100],[30,90],[30,78],[30,66],[33,55],[37,44],[43,35],[50,26],[59,18],[81,6],[107,-1],[122,-3],[153,-3],[182,2],[206,12],[216,18],[225,26],[233,35],[239,44],[243,55],[246,66],[247,78],[246,90],[243,100],[239,110],[234,120],[227,128],[218,135],[196,146],[169,153],[154,155],[121,155],[106,153],[79,146],[68,141],[58,135]]]],
  9: [264,[[[52,297],[43,294],[27,286],[44,252],[56,259],[78,265],[101,267],[123,265],[142,260],[159,251],[174,238],[186,222],[194,203],[199,180],[201,153],[199,120],[196,107],[210,122],[202,140],[190,155],[175,167],[157,176],[137,181],[114,182],[86,180],[74,176],[62,171],[51,165],[41,158],[32,149],[25,139],[19,129],[15,117],[13,105],[12,91],[13,77],[15,64],[20,52],[26,41],[34,31],[42,22],[53,15],[64,8],[77,3],[103,-3],[118,-3],[137,-2],[155,1],[172,6],[186,14],[200,24],[211,36],[221,49],[229,65],[236,82],[240,102],[243,123],[244,146],[243,171],[239,193],[234,214],[226,232],[216,249],[204,263],[191,275],[176,285],[160,293],[142,299],[123,302],[102,303],[71,301]],[[150,143],[158,140],[172,131],[182,119],[189,105],[190,97],[190,81],[186,67],[178,54],[166,44],[159,39],[141,33],[120,31],[101,33],[85,39],[72,47],[62,59],[58,65],[54,81],[55,102],[58,113],[64,123],[72,132],[82,139],[93,143],[107,146],[122,147],[132,147]]]],
};
// علامة الاستفهام العربية من خط الموقع DIN Next Bold، بارتفاع 520.
const ASK: Shape = [[[145,375],[141,371],[140,351],[138,338],[131,321],[122,308],[58,229],[45,209],[39,196],[32,175],[29,160],[28,144],[31,115],[35,101],[46,75],[62,52],[83,33],[109,18],[138,6],[172,1],[207,1],[238,6],[253,10],[279,22],[302,38],[320,57],[336,81],[342,94],[350,122],[353,140],[350,144],[347,145],[259,158],[254,155],[245,127],[233,109],[215,98],[192,95],[180,96],[170,99],[160,103],[152,109],[145,117],[140,127],[137,137],[137,157],[141,173],[157,198],[226,284],[235,299],[241,315],[243,324],[245,368],[243,374],[237,376]],[[244,518],[238,520],[146,520],[140,518],[138,512],[138,424],[140,418],[146,416],[238,416],[244,418],[246,424],[246,512]]];

/** شعار النادي. */
export function mark(n: number): Formation {
  const s = 0.94; return { w: 880, h: 530, spots: clean(fill([MARK.map(([x, y]) => [x + 20, y + 40] as Pt)], n, Math.round(n * 0.6), 6, corners).map(([x, y]) => ({ x, y, s }))) };
}
/** عدد الأعضاء مكتوبًا بالأعضاء أنفسهم: كل خانة تأخذ من الناس بقدر مساحتها. الارتفاع ممدود عشان تبقى الفراغات بين الخطوط واضحة. */
export function digits(n: number): Formation {
  const gap = 38, k = 1.5, parts: Shape[] = []; let x = 24;
  for (const d of String(n)) { const [w, sh] = DIGIT[d]; parts.push(sh.map((p) => p.map(([a, b]) => [a + x, b * k + 40] as Pt))); x += w + gap; }
  const area = parts.map((sh) => { let c = 0; const xs = sh.flat().map((p) => p[0]); for (let a = Math.min(...xs); a < Math.max(...xs); a += 5) for (let b = 20; b < 320 * k + 40; b += 5) if (inside([a, b], sh)) c++; return c; }), sum = area.reduce((a, b) => a + b, 0);
  let left = n; const pts = parts.flatMap((sh, i) => { const c = i === parts.length - 1 ? left : Math.round((area[i] / sum) * n); left -= c; return fill(sh, c, Math.round(c * 0.94), 5, corners); });
  return { w: x - gap + 24, h: 300 * k + 60, spots: clean(pts.map(([a, b]) => ({ x: a, y: b + 10, s: 0.95 }))) };
}
/** علامة الاستفهام. */
export function ask(n: number): Formation {
  const dot = Math.round(n * 0.13);
  return { w: 440, h: 600, spots: clean([...fill([ASK[0]], n - dot, Math.round((n - dot) * 0.62), 5, corners), ...fill([ASK[1]], dot, Math.round(dot * 0.6), 4, corners)].map(([x, y]) => ({ x: x + 32, y: y + 62, s: 0.92 }))) };
}
const VS = 1.18; // حجم المجسم في أشكال القيم
const box = (pts: Pt[]): Formation => ({ w: 640, h: 620, spots: clean(pts.map(([x, y]) => ({ x, y, s: VS }))) });

/** النزاهة: درع. */
export function shield(n: number): Formation {
  const half: Pt[] = [];
  for (let i = 0; i <= 24; i++) { const t = i / 24; half.push([320 + 215 * (1 - t) ** 1 * (1 + 1.05 * t) * (t < 1 ? 1 : 0), 330 + 265 * t]); }
  const poly: Pt[] = [[320, 72], [430, 112], [535, 118], ...half, ...half.slice(0, -1).reverse().map(([x, y]) => [640 - x, y] as Pt), [105, 118], [210, 112]];
  return box(fill([poly], n, Math.round(n * 0.37)));
}
/** صناعة الأثر: نقطة وحولها دوائر تتوسع (1 + 10 + 20 + 30 + 40 + 50 = 151). */
export function ripples(n: number): Formation {
  const pts: Pt[] = [[320, 335]], rings = 5, unit = (n - 1) / ((rings * (rings + 1)) / 2);
  let used = 1;
  for (let r = 1; r <= rings; r++) { const c = r === rings ? n - used : Math.round(unit * r), R = 54 * r + (r - 1) * 1.5; for (let i = 0; i < c; i++) { const a = (i / c) * 2 * Math.PI + r * 0.3; pts.push([320 + R * Math.cos(a), 335 + R * 0.94 * Math.sin(a)]); } used += c; }
  return box(pts);
}
/** التميز: نجمة. */
export function star(n: number): Formation {
  const poly: Pt[] = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, R = i % 2 ? 142 : 300; return [320 + R * Math.cos(a), 356 + R * 0.98 * Math.sin(a)]; });
  return box(fill([poly], n, Math.round(n / 10) * 5));
}
/** العمل المشترك: حلقتان متداخلتان. */
export function links(n: number): Formation {
  const a = Math.ceil(n / 2), pts: Pt[] = [];
  [[218, a], [422, n - a]].forEach(([cx, c], k) => { const out = Math.round(c * 0.56); [[196, out], [152, c - out]].forEach(([R, m]) => { for (let i = 0; i < m; i++) { const t = (i / m) * 2 * Math.PI + (k ? 0.11 : 0.04); pts.push([cx + R * Math.cos(t), 335 + R * 1.08 * Math.sin(t)]); } }); });
  return box(pts);
}
/** الدائرة الأخيرة: حلقات متوازية، ومكان واحد فاضي في مقدمة الحلقة الداخلية. */
export function circle(n: number, o: { w: number; h: number; s: number; rings: [number, number][]; cy: number }): Formation & { gap: Spot } {
  const total = n + 1, per = o.rings.map(([a, b]) => Math.sqrt((a * a + b * b) / 2)), sum = per.reduce((a, b) => a + b, 0), spots: Spot[] = [];
  let used = 0, gap: Spot = { x: 0, y: 0, s: o.s };
  o.rings.forEach(([rx, ry], r) => {
    const last = r === o.rings.length - 1, c = last ? total - used : Math.round((per[r] / sum) * total); used += c;
    // نقاط متساوية المسافة على البيضاوي، تبدأ من المقدمة
    const pts = along(Array.from({ length: 360 }, (_, i) => { const a = Math.PI / 2 + (i / 180) * Math.PI; return [o.w / 2 + rx * Math.cos(a), o.cy + ry * Math.sin(a)] as Pt; }), c);
    pts.forEach(([x, y], i) => { if (last && i === 0) gap = { x: r1(x), y: r1(y), s: o.s }; else spots.push({ x, y, s: o.s }); });
  });
  return { w: o.w, h: o.h, spots: clean(spots), gap };
}

// وقفات رؤوس الصفحات الداخلية: عدد قليل من المجسمات يشرح الصفحة. اللوحة 520×190 والأرض عند y=180.
export type Pose = 'group' | 'pyramid' | 'queue' | 'frame' | 'read' | 'circle' | 'tracks' | 'talk' | 'stairs' | 'grow' | 'speak' | 'fallen';
const G = 180;
const row = (xs: number[], s = 2.2, y = G): Spot[] => xs.map((x) => ({ x, y, s }));
export const poses: Record<Pose, { spots: Spot[]; props?: string }> = {
  group: { spots: [...row([150, 215, 305, 370], 2, 146), ...row([115, 180, 260, 340, 405], 2.3), ] },
  pyramid: { spots: [...row([260], 2, 96), ...row([225, 295], 2.1, 124), ...row([190, 260, 330], 2.2, 152), ...row([155, 225, 295, 365], 2.3)] },
  queue: { spots: row([60, 122, 184, 246, 308, 370], 2.5), props: 'M432 180V62h64v118h-14V76h-36v104Z' },
  frame: { spots: [...row([185, 235, 285, 335], 1.7, 138), ...row([160, 210, 260, 310, 360], 1.9, 166)], props: 'M96 18h34v10h-24v24H96ZM424 18h-34v10h24v24h10ZM96 184h34v-10h-24v-24H96ZM424 184h-34v-10h24v-24h10Z' },
  read: { spots: row([110, 260, 410], 2.9), props: [110, 260, 410].map((x) => `M${x} 134l-34-13v26l34 13 34-13v-26Z`).join('') },
  circle: { spots: Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * 2 * Math.PI + 0.2; return { x: 260 + 190 * Math.cos(a), y: 134 + 44 * Math.sin(a), s: 1.8 }; }) },
  tracks: { spots: [...row([70, 118, 166], 1.9, 150), ...row([46, 94, 142, 190], 2.1), ...row([290], 1.9, 150).map((p) => ({ ...p, k: 'alm' as Kind })), ...row([266, 314], 2.1).map((p) => ({ ...p, k: 'alm' as Kind })), ...row([420], 2.1).map((p) => ({ ...p, k: 'exp' as Kind }))] },
  talk: { spots: [{ x: 175, y: G, s: 3.1, r: 6 }, { x: 345, y: G, s: 3.1, r: -6, k: 'alm' }], props: 'M206 26h108v44h-38l-16 18v-18h-54Z' },
  stairs: { spots: [{ x: 95, y: 158, s: 2 }, { x: 205, y: 132, s: 2 }, { x: 315, y: 106, s: 2 }, { x: 425, y: 80, s: 2, k: 'exp' }], props: 'M40 180v-22h110v-26h110v-26h110V80h110v100Z' },
  grow: { spots: [{ x: 70, y: G, s: 1.5 }, ...row([150, 190], 1.8), ...row([275, 320], 2.1, 156), ...row([255, 298, 341], 2.2), ...row([420, 470], 2.3, 150), ...row([400, 447, 494], 2.5)] },
  speak: { spots: [{ x: 420, y: 146, s: 2.4, k: 'exp' }, ...row([70, 130, 190, 250], 1.9, 156), ...row([100, 160, 220, 280], 2.1)], props: 'M372 180v-34h96v34Z' },
  fallen: { spots: [...row([60, 108, 156, 204], 2.2), { x: 272, y: 166, s: 2.2, r: 90, k: 'exp' }, ...row([428, 476], 2.2)] },
};
/** وقفة كل صفحة ولون شريطها. الصفحات الفرعية تأخذ وقفة قسمها. */
export const pageBand: Record<string, { pose: Pose; band: 'citrus' | 'pastel' | 'green' | 'emerald' }> = {
  about: { pose: 'circle', band: 'citrus' }, team: { pose: 'pyramid', band: 'pastel' }, events: { pose: 'queue', band: 'citrus' }, albums: { pose: 'frame', band: 'pastel' },
  knowledge: { pose: 'read', band: 'emerald' }, newsletter: { pose: 'read', band: 'pastel' }, news: { pose: 'speak', band: 'citrus' }, membership: { pose: 'tracks', band: 'green' },
  contact: { pose: 'talk', band: 'citrus' }, quiz: { pose: 'stairs', band: 'green' }, story: { pose: 'grow', band: 'emerald' }, behind: { pose: 'group', band: 'pastel' },
  alumni: { pose: 'group', band: 'pastel' }, experts: { pose: 'group', band: 'pastel' }, 404: { pose: 'fallen', band: 'citrus' },
};
