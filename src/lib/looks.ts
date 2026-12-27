// الأشكال الستة التي اعتمدها اجتماع 24 ديسمبر 2026: الفيديو، فخم، الحشد، السهم، الخط، الهوية. الأشكال التسعة الباقية انحذفت من الرابط، وهي محفوظة في تاريخ المستودع.
// المفتاح يُحفظ في «إعدادات الموقع» (look) ويصير صنفًا على html: look-<key>. كل شكل غير «فيديو» يأخذ معه الصنف lk-alt.
export const LOOKS = [
  { key: 'modern', label: 'فيديو', name: 'فيديو (العصري)', about: 'لوحة خضراء بزوايا مقصوصة، فيديو خافت في الواجهة، وحركة كاملة.' },
  { key: 'luxe', label: 'فخم', name: 'فخم', about: 'الشكل الرابع (ربى): واجهة سينمائية بمشاهد تتبدّل مع التمرير، تمرير ناعم بثقل خفيف على الكمبيوتر، رأس شفاف وقائمة تغطي الشاشة. مستوحى من srmg.com.' },
  { key: 'crowd', label: 'الحشد', name: 'الحشد', about: 'الشكل السادس: مجسم هندسي لكل عضو، يمشون مع الزائر ويعيدون ترتيب أنفسهم ليشرحوا كل قسم، وآخرهم دائرة فيها مكان شاغر له. ألوان مسطحة جريئة وخط ثقيل، وشريط علوي بدل القائمة الجانبية.' },
  { key: 'rise', label: 'السهم', name: 'السهم', about: 'فكرة المالك: سهم النادي شريط مطوي عملاق فوق حي مرسوم. صعوده ونزوله هو حضور اللقاءات بالترتيب، وتحت كل نقطة برج نوافذه المضيئة بعدد الحضور. الكاميرا تسير معه من ذيله إلى رأسه مع التمرير.' },
  { key: 'line', label: 'الخط', name: 'الخط', about: 'الشكل الخامس: الموقع كله مرسوم بخط واحد متصل، خط النادي الصاعد. يمشي مع التمرير، ويصير رسمًا بيانيًا وحبلًا للصور وفروعًا للعضويات، وينتهي سهمًا عند «انضم للنادي». هادئ، بلا صناديق، وشريط علوي بدل القائمة الجانبية.' },
  { key: 'brand', label: 'الهوية', name: 'الهوية', about: 'الموقع من هوية النادي نفسها: أسهم الشعار الثلاثة مجسّمة، والأشرطة المائلة تحت الكلام، وبطاقة بوست الفعالية، وخلفيات النادي (فاتحة، وأسهم، وسداسيات، وخريطة). كل حركة هي حركة عنصر من الهوية، واللقاءات رسم بحجم ثابت يتبدّل بالضغط.' },
] as const;
export type LookKey = (typeof LOOKS)[number]['key'];
// «مع الأفكار الإبداعية» (طلب 23 ديسمبر): نسخة ثانية من كل شكل تُبنى مع SITE_IDEAS=1 تحت /plus و/plus-video و/plus-note و/plus-luxe.
// فيها الأفكار الجديدة بهوية كل شكل، والأشكال الأصلية تبقى كما هي للمقارنة. أي فكرة جديدة تظهر فقط لما ideasOn() صحيحة،
// وتنسيقها تحت html.ideas. لما تنعتمد الفكرة ينشال الشرط.
export const ideasOn = (): boolean => typeof process !== 'undefined' && process.env.SITE_IDEAS === '1';
// الشكلان المدمجان (طلب ربى، 27 ديسمبر): أساسهما «فخم» (فيقرأ lookOf «luxe») ويُبنيان بـ SITE_LOOK=duo أو all.
export const MIXES = [{ key: 'duo', label: 'الفيديو × فخم' }, { key: 'all', label: 'الدمج الكلي' }] as const;
export const mixOf = (): (typeof MIXES)[number]['key'] | undefined => MIXES.find((m) => typeof process !== 'undefined' && m.key === process.env.SITE_LOOK)?.key;
// شريط المقارنة الأخضر (Base.astro): صف واحد في رابط واحد. dir: مجلد النسخة (scripts/build-video.mjs)، وشكل الفيديو على الجذر.
const DIRS: Partial<Record<LookKey, string>> = { modern: '', brand: 'identity' };
export const BAR: { title: string; ideas: boolean; items: { look: LookKey; mix?: string; label: string; dir: string }[] }[] = [
  { title: 'الأشكال:', ideas: false, items: LOOKS.map((l): { look: LookKey; mix?: string; label: string; dir: string } => ({ look: l.key, label: l.key === 'modern' ? 'شكل الفيديو' : l.label, dir: DIRS[l.key] ?? l.key })).concat(MIXES.map((m) => ({ look: 'luxe' as const, mix: m.key, label: m.label, dir: m.key }))) },
];
// SITE_LOOK (متغير بيئة وقت البناء) يغلب الإعداد: به تُبنى نسخة «شكل الفيديو» في /video للمقارنة.
export const lookOf = (v?: string | null): LookKey => {
  const env = typeof process !== 'undefined' ? process.env.SITE_LOOK : undefined;
  if (mixOf()) return 'luxe';
  const k = env || v;
  return (LOOKS.find((l) => l.key === k)?.key ?? 'modern') as LookKey;
};
