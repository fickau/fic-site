// حشد الأعضاء (src/components/TeamCrowd.astro): أماكن الوقوف تنحسب مرة وحدة وقت البناء.
// صفوف متبادلة: القريب أكبر، والأطراف أعلى قليلًا، ومعها فرق بسيط ثابت في مكان كل واحد (نفس حشد الرئيسية الأول، طلب عبدالرحمن 31 ديسمبر).
export interface Place { x: number; y: number; s: number }
export interface Stand { w: number; h: number; places: Place[] }
// عشوائية ثابتة: نفس الشكل في كل بناء
const rng = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** n مكانًا في لوحة عرضها w: rows صفوف، وs من back في الخلف إلى front في الأمام. lead أول من في القائمة يقفون وسط الصف الأمامي، والباقي من الأمام للخلف. */
export function stand(n: number, o: { w: number; rows: number; back: number; front: number; dy: number; lift: number; lead: number }): Stand {
  const rand = rng(7), base = Math.floor(n / o.rows), extra = n - base * o.rows, top = o.lift + 25 * o.back + o.dy * 0.2;
  const h = top + (o.rows - 1) * o.dy, rows: Place[][] = [];
  for (let r = 0; r < o.rows; r++) {
    const c = base + (r >= o.rows - extra ? 1 : 0), t = r / (o.rows - 1), step = o.w / (c + 0.5), front = r === o.rows - 1;
    rows.push(Array.from({ length: c }, (_, i) => {
      const x = (i + (r % 2 ? 0.75 : 0.5)) * step + (rand() - 0.5) * step * 0.24, u = (x - o.w / 2) / (o.w / 2);
      return { x, y: h - (o.rows - 1 - r) * o.dy - (1 - t) * o.lift * u * u + (front ? 0 : (rand() - 0.5) * o.dy * 0.3), s: o.back + (o.front - o.back) * t };
    }));
  }
  // الصف الأمامي أول، ووسطه للقيادة بترتيبها من اليمين
  const seq = rows.reverse().map((row) => row.sort((a, b) => b.x - a.x)), first = seq[0], at = Math.max(0, Math.floor((first.length - o.lead) / 2));
  const places = [...first.splice(at, o.lead), ...first.map((p) => ({ p, d: Math.abs(p.x - o.w / 2) })).sort((a, b) => a.d - b.d).map((q) => q.p), ...seq.slice(1).flat()];
  const r1 = (v: number, k = 100) => Math.round(v * k) / k;
  return { w: o.w, h: r1(h), places: places.map((p) => ({ x: r1((p.x / o.w) * 100), y: r1((p.y / h) * 100), s: r1((p.s / o.w) * 100, 1000) })) };
}
