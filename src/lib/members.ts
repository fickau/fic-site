// أسماء الأعضاء اللي تظهر في حشد صفحة الفريق وشريط الأعضاء في «فخم».
// من له بطاقة في الهيكلة (src/content/team) ما يتكرر هنا: اسمه يُستثنى تلقائيًا بمطابقة الاسم الأول والأخير.
// لو تشابه اسمان مختلفان (مثل «باسل حسن الغامدي» و«باسل محمد الغامدي») ما يُستثنى أحد تلقائيًا، ويُكتب المقصود في خانة hide.
import { getCollection, getEntry } from 'astro:content';
import { figOf, type Fig } from './figure';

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

export interface InList { name: string; role?: string; fig: Fig }
/** قائمة أعضاء النادي كاملة بترتيبها (ملاحظة حازم، 29 ديسمبر: القيادة تنضاف للقائمة): القيادة، ثم قادة الأقسام واللجان، ثم الأعضاء أبجديًا، ومعهم الخريجون والخبراء. */
export async function roster(): Promise<{ lead: InList[]; heads: InList[]; rest: InList[] }> {
  const { names } = await memberNames();
  const units = (await getCollection('team')).map((e) => e.data).sort((a, b) => a.order - b.order);
  const boards = (await getCollection('boards')).map((e) => e.data).sort((a, b) => a.order - b.order);
  const of = (g: string) => units.filter((u) => u.group === g).flatMap((u) => u.members);
  const top = of('leadership');
  const card = (m: { name: string; role?: string }): InList => ({ name: m.name, role: m.role, fig: figOf(m.role) });
  // المجسم من المنصب المكتوب أو من قائمتي الشطرين، ولا يُختار من الاسم (src/lib/figure.ts)
  const d = (await getEntry('members', 'index'))?.data, women = new Set(d?.women), men = new Set(d?.men);
  const figBy = (name: string): Fig => (women.has(name) ? 'f' : men.has(name) ? 'm' : 'n');
  // الصف الأول نفس بطاقات القيادة: المشرف العام، الرئيس، نائبة الرئيس. والنائب الثاني اسمه مع الأعضاء (بطاقته مشالة بطلب ربى)
  const lead = [...of('supervisor').slice(0, 1), top[0], top[2]].filter(Boolean).map(card);
  const heads = units.filter((u) => !['supervisor', 'leadership'].includes(u.group)).flatMap((u) => u.members.map((m) => ({ name: m.name, role: m.role ? `${m.role}، ${u.unit}` : u.unit, fig: figOf(m.role) })));
  const all = [...names.map((name): InList => ({ name, fig: figBy(name) })), ...top.filter((m) => !lead.some((l) => l.name === m.name)).map((m) => ({ name: m.name, fig: figOf(m.role) })), ...boards.flatMap((b) => b.members.map((m) => ({ name: m.name, role: b.title, fig: figBy(m.name) })))];
  const seen = new Set<string>(), sortBy = (n: string) => key(n).join(' ');
  const rest = all.filter((m) => { const k = sortBy(m.name); if (seen.has(k)) return false; seen.add(k); return true; }).sort((a, b) => sortBy(a.name).localeCompare(sortBy(b.name), 'ar'));
  return { lead, heads, rest };
}
