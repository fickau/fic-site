// أسماء الأعضاء اللي تظهر في حشد صفحة الفريق وشريط الأعضاء في «فخم».
// من له بطاقة في الهيكلة (src/content/team) ما يتكرر هنا: اسمه يُستثنى تلقائيًا بمطابقة الاسم الأول والأخير.
// لو تشابه اسمان مختلفان (مثل «باسل حسن الغامدي» و«باسل محمد الغامدي») ما يُستثنى أحد تلقائيًا، ويُكتب المقصود في خانة hide.
import { getCollection, getEntry } from 'astro:content';

const key = (s: string) => {
  const t = s.replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').trim().replace(/^(ا\.د\.|د\.|ا\.|م\.)\s*/, '');
  return t.split(/\s+/).filter((w) => w && !['بن', 'بنت', 'ابن', 'ال'].includes(w)).map((w) => (w.length > 3 ? w.replace(/^ال/, '') : w));
};
const same = (a: string[], b: string[]) => a.every((w) => b.includes(w)) || b.every((w) => a.includes(w));

export async function memberNames() {
  const data = (await getEntry('members', 'index'))?.data;
  const all = (data?.names ?? []).map((n) => n.trim()).filter(Boolean).map((n) => ({ n, k: key(n) }));
  const out = new Set<string>();
  let people = 0; // كم شخصًا من الهيكلة موجود في الكشف
  for (const unit of await getCollection('team')) for (const m of unit.data.members) {
    const s = key(m.name);
    const hit = all.filter((x) => x.k.length > 0 && s.length > 0 && x.k[0] === s[0] && x.k.at(-1) === s.at(-1) && same(x.k, s));
    if (hit.length === 0 || !hit.every((a) => hit.every((b) => same(a.k, b.k)))) continue;
    people++; hit.forEach((x) => out.add(x.n));
  }
  for (const h of data?.hide ?? []) if (all.some((x) => x.n === h) && !out.has(h)) { out.add(h); people++; }
  return { names: all.map((x) => x.n).filter((n) => !out.has(n)), inTeam: people };
}
