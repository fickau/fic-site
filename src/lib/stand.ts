// حشد الأعضاء (src/components/TeamCrowd.astro): أماكن الوقوف تنحسب مرة وحدة وقت البناء.
// نفس معادلة حشد واجهة الرئيسية في شكل «الحشد» القديم حرفيًا (دالة standing، طلب عبدالرحمن 31 ديسمبر: «ابي نفس ما كانوا موجودين»): صفوف متبادلة، القريب أكبر، والأطراف أعلى قليلًا.
export interface Place { x: number; y: number; s: number }
export interface Stand { w: number; h: number; places: Place[] }
// عشوائية ثابتة: نفس الشكل في كل بناء
const rng = (seed: number) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** n مكانًا في لوحة w×h. x وy عند القدم، وs حجم المجسم (رسمته 24×40). lead أول من في القائمة وسط الصف الأمامي، والباقي من الأمام للخلف. */
export function stand(n: number, o: { w: number; h: number; rows: number; back: number; front: number; dy: number; lift: number; lead: number }): Stand {
  const rand = rng(7), base = Math.floor(n / o.rows), rows: Place[][] = [];
  let left = n - base * o.rows;
  for (let r = 0; r < o.rows; r++) {
    const c = base + (left-- > 0 ? 1 : 0), t = r / (o.rows - 1), step = o.w / c;
    rows.push(Array.from({ length: c }, (_, i) => {
      const x = (i + (r % 2 ? 0.75 : 0.25)) * step + (rand() - 0.5) * step * 0.3, u = (x - o.w / 2) / (o.w / 2);
      return { x, y: o.h - 10 - (o.rows - 1 - r) * o.dy - (1 - t) * o.lift * u * u + (rand() - 0.5) * o.dy * 0.35, s: o.back + (o.front - o.back) * t };
    }));
  }
  // الصف الأمامي أول، ووسطه للقيادة بترتيبها من اليمين
  const seq = rows.reverse().map((row) => row.sort((a, b) => b.x - a.x)), first = seq[0], at = Math.max(0, Math.floor((first.length - o.lead) / 2));
  const places = [...first.splice(at, o.lead), ...first.map((p) => ({ p, d: Math.abs(p.x - o.w / 2) })).sort((a, b) => a.d - b.d).map((q) => q.p), ...seq.slice(1).flat()];
  const r1 = (v: number, k = 100) => Math.round(v * k) / k;
  return { w: o.w, h: o.h, places: places.map((p) => ({ x: r1((p.x / o.w) * 100), y: r1((p.y / o.h) * 100), s: r1((p.s / o.w) * 100, 1000) })) };
}
/** طول كل عضو ودرجة لونه: فروق بسيطة ثابتة، فكل واحد يبان عن جاره. */
export const build = (i: number) => ({ tall: Math.round((0.94 + ((i * 37) % 13) / 100) * 100) / 100, shade: (i * 7) % 3 });
