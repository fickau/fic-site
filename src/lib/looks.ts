// شكلا الموقع للمقارنة. الأشكال القديمة (صورة، شاشة التداول، رسمي، عادي) انحذفت 22 ديسمبر، وهي محفوظة في تاريخ المستودع.
// المفتاح يُحفظ في «إعدادات الموقع» (look) ويصير صنفًا على html: look-<key>. كل شكل غير «فيديو» يأخذ معه الصنف lk-alt.
// الأسماء القصيرة هي اللي تظهر في شريط المعاينة، بكلمات حازم نفسه.
export const LOOKS = [
  { key: 'peak', label: 'قمة داكنة', name: 'قمة داكنة (المعتمد)', about: 'الشكل 4 المعتمد: قائمة جانبية يمين، قمة داكنة أعلى الرئيسية فقط، والباقي فاتح.' },
  { key: 'modern', label: 'فيديو', name: 'فيديو (العصري)', about: 'لوحة خضراء بزوايا مقصوصة، فيديو خافت في الواجهة، وحركة كاملة.' },
] as const;
export type LookKey = (typeof LOOKS)[number]['key'];
// SITE_LOOK (متغير بيئة وقت البناء) يغلب الإعداد: به تُبنى نسخة «شكل الفيديو» في /video للمقارنة.
export const lookOf = (v?: string | null): LookKey => {
  const env = typeof process !== 'undefined' ? process.env.SITE_LOOK : undefined;
  const k = env || v;
  return (LOOKS.find((l) => l.key === k)?.key ?? 'peak') as LookKey;
};
