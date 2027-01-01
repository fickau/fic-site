// صفحات البحث: ترتيبها، وكلمات يكتبها الزائر وهي ليست في عنوان الصفحة ولا وصفها (بالعربية ثم الإنجليزية).
// العنوان والوصف يُقرآن من الصفحة نفسها بعد البناء (scripts/make-en.mjs)، فأي صفحة جديدة تدخل البحث وحدها ولو لم تُكتب هنا.
// أول ست صفحات هنا هي المقترحة قبل الكتابة وعند غياب النتائج.
export const SEARCH_PAGES = [
  ['events', 'فعاليات لقاءات ورش دورات مواعيد تقويم', 'events sessions workshops courses calendar'],
  ['membership', 'انضم انضمام التحق تسجيل تقديم اشتراك عضو', 'join apply register sign up member'],
  ['team', 'قيادة رئيس أعضاء أقسام لجان هيكلة', 'leadership president members departments committees'],
  ['knowledge', 'بحوث تقارير مقالات معرفة', 'papers reports articles studies'],
  ['newsletter', 'أسواق تاسي أسهم', 'markets tasi stocks'],
  ['contact', 'تواصل بريد إيميل رعاية شراكة تعاون', 'email sponsor sponsorship partner partnership'],
  ['about', 'رؤية رسالة قيم أهداف تأسيس', 'vision mission values goals story founding'],
  ['news', 'إعلانات مستجدات', 'announcements updates'],
  ['experts', 'خبير ممارس', 'expert practitioner'],
  ['alumni', 'خريج', 'graduate graduates'],
  ['albums', 'صور صورة ألبوم', 'photos pictures gallery'],
  ['quiz', 'اختبار أسئلة استثمار', 'test questions investor'],
];
export const SUGGESTED = 6;
// صفحات لا تدخل البحث مع أنها منشورة: القصة نفسها داخل «من نحن»، ولا رابط في الموقع يوصل لصفحتها القديمة
export const SEARCH_SKIP = ['story'];
