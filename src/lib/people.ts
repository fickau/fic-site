// الأشخاص في صفحات «الفريق» و«مجلس الخبراء» و«شبكة الخريجين»، لكل الأشكال ما عدا «فخم» (له ملفاته PeopleLuxe وPersonDialog).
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
