// أنواع برامج النادي: لقاءات، دورات… هذا هو المصدر الوحيد للأنواع.
// منه خانة «النوع» للفعاليات، وقوائم الحضور في src/content/record/index.yaml، وأقسام صفحة الفعاليات (id = list).
// النوع ما يظهر في الموقع إلا لو له فعالية أو رقم حضور، فالنوع الجديد يكفيه تعبئة البيانات.
export const KINDS = [
  { key: 'meeting', list: 'meetings', title: 'اللقاءات', one: 'لقاء', two: 'لقاءين', few: 'لقاءات', many: 'لقاءً', per: 'للقاء' },
  { key: 'course', list: 'courses', title: 'البرامج', one: 'دورة', two: 'دورتين', few: 'دورات', many: 'دورة', per: 'للدورة' },
  { key: 'workshop', list: 'workshops', title: 'الورش', one: 'ورشة', two: 'ورشتين', few: 'ورش', many: 'ورشة', per: 'للورشة' },
  { key: 'initiative', list: 'initiatives', title: 'المبادرات', one: 'مبادرة', two: 'مبادرتين', few: 'مبادرات', many: 'مبادرة', per: 'للمبادرة' },
  { key: 'visit', list: 'visits', title: 'الزيارات', one: 'زيارة', two: 'زيارتين', few: 'زيارات', many: 'زيارة', per: 'للزيارة' },
] as const;
export type Kind = (typeof KINDS)[number];
export type KindKey = Kind['key'];
export const KIND_KEYS = KINDS.map((k) => k.key) as [KindKey, ...KindKey[]];
export interface Counted { title: string; count: number }
export const sumOf = (l: Counted[]) => l.reduce((s, m) => s + m.count, 0);
/** «8 لقاءات»، «دورتين»، «دورة» */
export const countOf = (k: Kind, n: number) => (n === 1 ? k.one : n === 2 ? k.two : n >= 3 && n <= 10 ? `${n} ${k.few}` : `${n} ${k.many}`);
