import { getCollection } from 'astro:content';
// الأشخاص في صفحات «الفريق» و«مجلس الخبراء» و«شبكة الخريجين»، لكل الأشكال ما عدا «فخم» (له ملفاته PeopleLuxe وPersonDialog).
// التحميل والترتيب: loadTeam، لصفحة «الفريق» و«من نحن» مع بعض.
// البطاقة: PersonCard.astro، والنافذة: PeopleDialog.astro، والتنسيق: src/styles/people.css، والحركة: src/scripts/people.js.
export interface Person { name: string; role?: string; photo?: string; bio?: string; certs?: { title: string; issuer?: string }[]; licenses?: { title: string; issuer?: string }[] }
export interface PersonGroup { title: string; kind?: 'std' | 'exp' | 'alm'; members: Person[] }
// قائد القسم ونائبه لهم بطاقات، وأي دور ثاني سطر نصي تحتهم
export const isPair = (m: { role?: string }) => /^(القائدة?|النائبة?)$/.test(m.role ?? '');
// رقم كل شخص في النافذة، بنفس ترتيب المجموعات
export const numbered = (groups: PersonGroup[]) => {
  const at = new Map<Person, number>();
  groups.forEach((g) => g.members.forEach((m) => at.set(m, at.size)));
  return (m: Person) => at.get(m)!;
};

/** الهيكلة المعتمدة (قرار اجتماع 24 ديسمبر، كما في صفحة ربى): قيادة النادي، ثم قادة الأقسام واللجان بترتيب ثابت، ثم الخبراء والخريجون. */
export async function loadTeam() {
  const all = (await getCollection('team')).map((e) => e.data).sort((a, b) => a.order - b.order);
  const lead = all.find((u) => u.group === 'leadership')!;
  const [president, , vpFemale] = lead.members;
  const supervisor = all.find((u) => u.group === 'supervisor')?.members[0];
  // بطاقات القيادة: المشرف العام، الرئيس، نائبة الرئيس (نفس بطاقات «فخم»)
  const leaders = [supervisor, president, vpFemale].filter((m): m is NonNullable<typeof m> => Boolean(m));
  const ORDER = ['لجنة الأبحاث', 'لجنة الإدارة المالية', 'قسم العلاقات العامة', 'قسم الأنشطة والفعاليات', 'قسم الموارد البشرية', 'قسم الإعلام'];
  const rank = (u: string) => { const i = ORDER.indexOf(u); return i < 0 ? 99 : i; };
  const units = all.filter((u) => ['committee', 'students', 'female-students'].includes(u.group)).sort((x, y) => rank(x.unit) - rank(y.unit));
  const tiers = (await getCollection('membership')).map((m) => m.data);
  const boards = (await getCollection('boards')).map((b) => b.data).sort((a, b) => a.order - b.order)
    .map((b) => ({ ...b, count: tiers.find((t) => t.code === b.code)?.members, id: b.code === 'EXP' ? 'experts' : 'alumni', kind: b.code === 'EXP' ? 'exp' as const : 'alm' as const }));
  const people = [
    { title: 'قيادة النادي', members: leaders },
    ...units.map((u) => ({ title: u.unit, members: u.members.filter(isPair) })),
    ...boards.map((b) => ({ title: b.title, kind: b.kind, members: b.members })),
  ].filter((g) => g.members.length);
  return { leaders, units, boards, people, no: numbered(people) };
}
