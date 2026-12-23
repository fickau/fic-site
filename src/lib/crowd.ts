// أماكن مجسمات «الحشد» في كل تشكيل، تنحسب مرة وحدة وقت البناء (src/components/HomeCrowd.astro و CrowdPose.astro).
// كل مجسم له نقطة وقوف (x، y عند قدمه) وحجم s. المجسم نفسه مرسوم في src/components/CrowdSprite.astro بمقاس 24×40.
// أول عناصر القائمة هم أعضاء العضوية الأساسية، ثم الخريجون، ثم الخبراء: كل عضو يحتفظ بلونه في كل التشكيلات.
export interface Spot { x: number; y: number; s: number; r?: number; k?: Kind; flip?: boolean }
export type Kind = 'std' | 'alm' | 'exp';
export interface Formation { w: number; h: number; spots: Spot[] }

// عشوائية ثابتة: نفس الشكل في كل بناء
const rng = (seed: number) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const r1 = (n: number) => Math.round(n * 10) / 10;
const clean = (spots: Spot[]) => spots.map((p) => ({ ...p, x: r1(p.x), y: r1(p.y), s: Math.round(p.s * 100) / 100 }));

/** يوزّع ألوان المسارات على التشكيل: الخريجون والخبراء متفرقون بين الناس بمسافات متقاربة، وليسوا كتلة. */
export function mixKinds(f: Formation, counts: Record<Kind, number>): Formation {
  const n = f.spots.length, order = f.spots.map((_, i) => i).sort((a, b) => f.spots[a].x - f.spots[b].x || a - b);
  const kinds: Kind[] = Array(n).fill('std');
  const put = (k: Kind, c: number, shift: number) => { for (let i = 0; i < c; i++) { let j = Math.floor(((i + shift) / c) * n) % n; while (kinds[order[j]] !== 'std') j = (j + 1) % n; kinds[order[j]] = k; } };
  put('exp', counts.exp, 0.5); put('alm', counts.alm, 0.28);
  const by = (k: Kind) => order.filter((i) => kinds[i] === k).map((i) => ({ ...f.spots[i], k }));
  return { ...f, spots: [...by('std'), ...by('alm'), ...by('exp')] };
}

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
const inside = ([x, y]: Pt, poly: Pt[]) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [d, e] = poly[j]; if (b > y !== e > y && x < ((d - a) * (y - b)) / (e - b) + a) c = !c; } return c; };
const along = (poly: Pt[], n: number): Pt[] => {
  const seg = poly.map((p, i) => { const q = poly[(i + 1) % poly.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]); }), len = seg.reduce((a, b) => a + b, 0), out: Pt[] = [];
  for (let i = 0; i < n; i++) { let d = (i / n) * len, j = 0; while (d > seg[j]) d -= seg[j++]; const p = poly[j], q = poly[(j + 1) % poly.length], t = d / seg[j]; out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
  return out;
};
/** يملأ أي شكل مغلق بعدد محدد: صف على الحد يرسم الشكل، والباقي يتوزع بالتساوي داخله. */
function fill(poly: Pt[], n: number, edge: number): Pt[] {
  const rim = along(poly, edge), xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]), rand = rng(11), grid: Pt[] = [];
  for (let x = Math.min(...xs); x <= Math.max(...xs); x += 7) for (let y = Math.min(...ys); y <= Math.max(...ys); y += 7) if (inside([x, y], poly)) grid.push([x, y]);
  let pts = Array.from({ length: n - edge }, () => grid[Math.floor(rand() * grid.length)]);
  for (let it = 0; it < 60; it++) {
    const all = [...pts, ...rim], sum = all.map(() => [0, 0, 0]);
    for (const g of grid) { let b = 0, bd = Infinity; for (let i = 0; i < all.length; i++) { const d = (all[i][0] - g[0]) ** 2 + (all[i][1] - g[1]) ** 2; if (d < bd) { bd = d; b = i; } } sum[b][0] += g[0]; sum[b][1] += g[1]; sum[b][2]++; }
    pts = pts.map((p, i) => (sum[i][2] ? [sum[i][0] / sum[i][2], sum[i][1] / sum[i][2]] : p) as Pt);
  }
  return [...rim, ...pts];
}
const VS = 1.18; // حجم المجسم في أشكال القيم
const box = (pts: Pt[]): Formation => ({ w: 640, h: 620, spots: clean(pts.map(([x, y]) => ({ x, y, s: VS }))) });

/** النزاهة: درع. */
export function shield(n: number): Formation {
  const half: Pt[] = [];
  for (let i = 0; i <= 24; i++) { const t = i / 24; half.push([320 + 215 * (1 - t) ** 1 * (1 + 1.05 * t) * (t < 1 ? 1 : 0), 330 + 265 * t]); }
  const poly: Pt[] = [[320, 72], [430, 112], [535, 118], ...half, ...half.slice(0, -1).reverse().map(([x, y]) => [640 - x, y] as Pt), [105, 118], [210, 112]];
  return box(fill(poly, n, Math.round(n * 0.37)));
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
  return box(fill(poly, n, Math.round(n / 10) * 5));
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
  fallen: { spots: [...row([60, 108, 156, 204], 2.2), { x: 330, y: 168, s: 2.2, r: 90, k: 'exp' }, ...row([428, 476], 2.2)] },
};
/** وقفة كل صفحة ولون شريطها. الصفحات الفرعية تأخذ وقفة قسمها. */
export const pageBand: Record<string, { pose: Pose; band: 'citrus' | 'pastel' | 'green' | 'emerald' }> = {
  about: { pose: 'circle', band: 'citrus' }, team: { pose: 'pyramid', band: 'pastel' }, events: { pose: 'queue', band: 'citrus' }, albums: { pose: 'frame', band: 'pastel' },
  knowledge: { pose: 'read', band: 'emerald' }, newsletter: { pose: 'read', band: 'pastel' }, news: { pose: 'speak', band: 'citrus' }, membership: { pose: 'tracks', band: 'green' },
  contact: { pose: 'talk', band: 'citrus' }, quiz: { pose: 'stairs', band: 'green' }, story: { pose: 'grow', band: 'emerald' }, behind: { pose: 'group', band: 'pastel' },
  alumni: { pose: 'group', band: 'pastel' }, experts: { pose: 'group', band: 'pastel' }, 404: { pose: 'fallen', band: 'citrus' },
};
