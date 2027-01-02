import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { KINDS, KIND_KEYS } from './lib/kinds';
import { siteLoader } from './lib/site-loader';
import { hiddenKeys } from './lib/studio-hidden.js';

// المشال من صفحة الشغل ما ينقرأ، فما يظهر في أي مكان (src/lib/studio-hidden.js)
const hidden = [...hiddenKeys()];
const yaml = (dir: string) => glob({ base: `./src/content/${dir}`, pattern: ['**/[^_]*.yaml', ...hidden.filter((k) => k.startsWith(dir + '/')).map((k) => `!${k.slice(dir.length + 1)}.yaml`)] });

const trend = z.enum(['up', 'down', 'flat']).default('flat');

const newsletter = defineCollection({
  loader: yaml('newsletter'),
  schema: z.object({
    issue: z.number(),
    date: z.coerce.date(),
    title: z.string().min(5).max(120),
    summary: z.string().min(15).max(200),
    pdf: z.string().optional(),
    shareImage: z.string().optional(),
    stats: z.array(z.object({ label: z.string(), value: z.string(), note: z.string().optional(), trend })).default([]),
    highlight: z.object({ value: z.string(), title: z.string(), why: z.string() }).optional(),
    sections: z.array(z.object({
      heading: z.string(),
      items: z.array(z.object({ title: z.string().optional(), body: z.string() })),
    })).default([]),
    tables: z.array(z.object({
      heading: z.string(),
      caption: z.string().optional(),
      columns: z.array(z.string()),
      rows: z.array(z.array(z.string())),
      note: z.string().optional(),
    })).default([]),
    question: z.string().optional(),
  }),
});

const team = defineCollection({
  loader: yaml('team'),
  schema: z.object({
    unit: z.string(),
    group: z.enum(['supervisor', 'leadership', 'committee', 'students', 'female-students']),
    mandate: z.string().optional(),
    order: z.number().default(0),
    // photo: صورة معتمدة اختيارية (تظهر في بطاقة الشخص بكل الأشكال)، ولا تنرفع إلا بموافقة صاحبها
    // bio: نبذة قصيرة تظهر في نافذة الشخص لما يضغط الزائر على صورته
    // link: رابط حساب لينكدإن، cv: ملف السيرة الذاتية (PDF) — اختياريان
    // headline: سطر تعريفي، sections: أقسام السيرة (المناصب، الخبرات، التعليم…). الحقول المنتهية بـ En (وen للعنوان) نصها الإنجليزي كما كتبه صاحبها، ويغلب ملف الترجمة
    members: z.array(z.object({ role: z.string(), name: z.string(), photo: z.string().optional(), bio: z.string().optional(), link: z.string().url().optional(), cv: z.string().optional(),
      headline: z.string().optional(), headlineEn: z.string().optional(), bioEn: z.string().optional(),
      sections: z.array(z.object({ title: z.string(), en: z.string().optional(), items: z.array(z.object({ title: z.string(), org: z.string().optional(), note: z.string().optional(), titleEn: z.string().optional(), orgEn: z.string().optional(), noteEn: z.string().optional() })).default([]) })).default([]) })),
  }),
});

// مجلس الخبراء وشبكة الخريجين: بطاقات أعضاء عضويتَي الخبراء والخريجين (صفحتا /experts و /alumni).
// الأسماء من النادي فقط، والصورة اختيارية وبموافقة صاحبها.
const boards = defineCollection({
  loader: yaml('boards'),
  schema: z.object({
    title: z.string(),
    code: z.enum(['EXP', 'ALM']),
    lead: z.string().optional(),
    order: z.number().default(0),
    // bio: نبذة تظهر لما يضغط الزائر على البطاقة. certs و licenses: الشهادات والتراخيص المهنية (العنوان والجهة المانحة)
    members: z.array(z.object({
      name: z.string(), role: z.string().optional(), photo: z.string().optional(), bio: z.string().optional(), link: z.string().url().optional(),
      certs: z.array(z.object({ title: z.string(), issuer: z.string().optional() })).default([]),
      licenses: z.array(z.object({ title: z.string(), issuer: z.string().optional() })).default([]),
    })).default([]),
  }),
});

const membership = defineCollection({
  loader: yaml('membership'),
  schema: z.object({
    name: z.string(),
    code: z.string(),
    order: z.number().default(0),
    audience: z.string(),
    points: z.array(z.string()),
    open: z.boolean().default(false),
    formUrl: z.string().url().optional(),
    members: z.number().optional(),
  }),
});

const about = defineCollection({
  loader: yaml('about'),
  schema: z.object({
    intro: z.string(),
    // «لماذا تنضم إلينا؟» في صفحة من نحن، بعد النبذة (طلب سنا، صاحبة الصفحة). يختفي لو القائمة فاضية.
    whyJoin: z.array(z.object({ title: z.string(), body: z.string() })).default([]),
    // قصة التأسيس (شكل «فخم»): العنوان والعنوان الفرعي والنص
    storyTitle: z.string().optional(), storySub: z.string().optional(), story: z.string().optional(), storyLabels: z.array(z.string()).optional(), storyMarks: z.array(z.string()).optional(),
    // صورة تظهر في مشهد القصة عند أول فقرة فيها هذا الاسم
    storyPhotos: z.array(z.object({ find: z.string(), photo: z.string() })).optional(),
    storyBy: z.string().optional(), storyRole: z.string().optional(),
    tagline: z.string().optional(),
    base: z.string().optional(),
    // سنة التأسيس كما تُعرض في صفحة القصة. فارغة = خانة معلّمة
    founded: z.coerce.string().optional(),
    milestones: z.array(z.string()).default([]),
    vision: z.string(),
    mission: z.string(),
    goals: z.array(z.string()),
    fields: z.array(z.object({ title: z.string(), body: z.string() })),
    // كلمة ولي العهد في الرئيسية (src/components/Leader.astro). mark: الكلمات المميزة داخل النص.
    leader: z.object({ quote: z.string(), mark: z.string().optional(), name: z.string(), role: z.string(), image: z.string().optional() }).optional(),
    values: z.array(z.object({ title: z.string(), body: z.string() })).default([]),
    channels: z.array(z.object({ title: z.string(), body: z.string() })),
    // «يحصل العضو على»: ما يقدمه النادي فعلًا لأعضائه، سطر قصير لكل ميزة (صفحة العضويات والرئيسية).
    memberGets: z.array(z.string()).default([]),
    partnerValue: z.array(z.object({ title: z.string(), body: z.string() })),
    series: z.array(z.string()).default([]),
    strategy: z.object({
      period: z.string(),
      intro: z.string().optional(),
      figures: z.array(z.object({ value: z.string(), label: z.string() })).default([]),
      pillars: z.array(z.object({ title: z.string(), body: z.string(), goal: z.string().optional(), programs: z.array(z.string()).default([]) })).default([]),
    }).optional(),
    partnerTypes: z.array(z.string()).default([]),
    partnerSectors: z.array(z.object({ title: z.string(), body: z.string() })).default([]),
    partnerSteps: z.array(z.string()).default([]),
    faq: z.array(z.object({ q: z.string(), a: z.string() })).default([]),
  }),
});
// حضور البرامج: قائمة لكل نوع (meetings و courses…) من src/lib/kinds.ts. اللقاءات هي اللي تنرسم في الأشكال.
const counted = z.array(z.object({ title: z.string(), count: z.number() })).default([]);
const record = defineCollection({
  loader: yaml('record'),
  schema: z.object({
    year: z.number(),
    ...(Object.fromEntries(KINDS.map((k) => [k.list, counted])) as Record<(typeof KINDS)[number]['list'], typeof counted>),
  }),
});

const news = defineCollection({
  loader: yaml('news'),
  // link: الصفحة التي يتكلم عنها الخبر (اختياري): اسم صفحة في الموقع مثل knowledge/bonus-shares-2026 أو رابط كامل. linkLabel: نص الرابط، وبدونه يُختار من نوع الصفحة (src/pages/news.astro)
  schema: z.object({ title: z.string(), date: z.coerce.date(), summary: z.string(), body: z.string().optional(), image: z.string().optional(), link: z.string().nullish(), linkLabel: z.string().nullish() }),
});

const events = defineCollection({
  loader: yaml('events'),
  schema: z.object({
    title: z.string(),
    kind: z.enum(KIND_KEYS).default('meeting'), // نوع البرنامج، وقسمه في صفحة الفعاليات
    date: z.coerce.date(),
    endDate: z.coerce.date().nullish(), // آخر يوم، للفعالية اللي تمتد أكثر من يوم
    time: z.string().optional(),
    place: z.string().optional(),
    section: z.enum(['الطلاب', 'الطالبات', 'الجميع']).optional(),
    summary: z.string(),
    speaker: z.string().optional(),
    image: z.string().optional(),
    wide: z.string().nullish(), // نسخة عرضية من إعلان طولي: تظهر في البطاقات والألبوم، والإعلان الكامل في صفحة الفعالية
    clip: z.string().nullish(),
    feature: z.number().int().positive().nullish(), // برنامج بارز في صفحة «البرامج والأخبار»: الذي له series أولها، وغيره (ركن النادي) آخرها
    series: z.string().nullish(), // اسم البرنامج أو السلسلة، مثل «مكسب»
    seriesAbout: z.string().nullish(), // وش هي السلسلة
    low: z.boolean().default(false), // ينزل آخر قسمه فلا يظهر في الواجهة
    registrationOpen: z.boolean().default(false),
    registerUrl: z.string().optional(),
    shareImage: z.string().optional(),
    mapUrl: z.string().optional(),
    details: z.string().optional(),
    audience: z.string().optional(),
    rules: z.string().optional(),
  }),
});

const articles = defineCollection({
  loader: yaml('articles'),
  schema: z.object({
    title: z.string().min(5).max(120),
    kind: z.enum(['بحث', 'تقرير', 'مقال']).default('مقال'),
    // typeLine: سطر النوع كما هو مطبوع على الغلاف (اختياري)، يظهر على غلاف البحث في شكل «فخم»
    typeLine: z.string().optional(),
    date: z.coerce.date(),
    author: z.string().optional(),
    // طلب رئيس النادي (12 ديسمبر): روابط لحسابات كتّاب البحث، وخانة لقادة النادي.
    authors: z.array(z.object({ name: z.string(), url: z.string().nullish() })).default([]),
    supervisors: z.array(z.object({ name: z.string(), url: z.string().nullish() })).default([]),
    leaders: z.array(z.object({ name: z.string(), role: z.string(), url: z.string().nullish(), word: z.string().nullish() })).default([]),
    summary: z.string().min(15).max(200),
    readingMinutes: z.number().optional(),
    pdf: z.string().optional(),
    body: z.string().optional(),
  }),
});

const partners = defineCollection({
  loader: yaml('partners'),
  schema: z.object({
    name: z.string(),
    order: z.number().default(0),
    relation: z.string().optional(),
    logo: z.string().optional(),
    showName: z.boolean().default(false),
    url: z.string().optional(),
  }),
});

const site = defineCollection({
  loader: siteLoader,
  schema: z.object({
    certificatesOpen: z.boolean().default(false), // رابط «التحقق من الشهادة» في التذييل والبحث: يُفتح بعد ما يعتمد رئيس النادي السجل وتصدر أول شهادة
    preview: z.boolean().default(false), // نسخة المعاينة: شريط المؤشرات يظهر حتى لو العدد قديم (Market.astro)
    social: z.object({ x: z.string().optional(), instagram: z.string().optional(), tiktok: z.string().optional(), linkedin: z.string().optional() }).default({}),
    newsletterSignupUrl: z.string().optional(),
    contactFormUrl: z.string().optional(),
    notifyUrl: z.string().optional(),
    // from: الرقم من سجل اللقاءات (عددها، أو حضورها)، ينحسب في src/lib/site-loader.ts
    stats: z.array(z.object({ from: z.enum(['text', 'meetings', 'attendance']).default('text'), value: z.string(), label: z.string(), labelEn: z.string().nullish() })).default([]),
  }),
});

// إعلانات الواجهة: تنكتب مرة وحدة وتظهر في «فخم» (قسم تحت «نفهم المال…») وفي نسخ «مع الأفكار الإبداعية» (شريط أعلى الرئيسية).
// link: اسم صفحة في الموقع أو رابط كامل. active: يخفي الإعلان بلا حذف. from/until اختياريان: لو انكتبا يظهر الإعلان في أيامه فقط.
const announcements = defineCollection({
  loader: yaml('announcements'),
  schema: z.object({
    title: z.string(), text: z.string().nullish(), link: z.string().nullish(), linkLabel: z.string().nullish(), image: z.string().nullish(),
    order: z.number().default(1), active: z.boolean().default(true),
    from: z.coerce.date().nullish(), until: z.coerce.date().nullish(),
  }).refine((d) => !d.from || !d.until || d.until >= d.from, { message: 'تاريخ النهاية قبل تاريخ البداية' }),
});
const photos = defineCollection({
  loader: yaml('photos'),
  schema: z.object({
    caption: z.string(),
    image: z.string(),
    order: z.number().default(0),
    event: z.string().nullish(),
    clip: z.string().nullish(),
  }),
});

// أسماء أعضاء النادي (صفحة الفريق في شكل «فخم»): كل اسم في سطر. لا تُضاف إلا بموافقة أصحابها، والمستودع عام.
// وهي فاضية يظهر مثال معلّم.
const members = defineCollection({
  loader: yaml('members'),
  schema: z.object({
    names: z.union([z.string(), z.array(z.string())]).nullish().transform((v) => (Array.isArray(v) ? v : (v ?? '').split('\n')).map((n) => n.trim()).filter(Boolean)),
    // عضوات شطر الطالبات: مجسمهن بحجاب وعباءة. من كشف الشطرين فقط، ولا يُقدَّر من الاسم
    women: z.union([z.string(), z.array(z.string())]).nullish().transform((v) => (Array.isArray(v) ? v : (v ?? '').split('\n')).map((n) => n.trim()).filter(Boolean)),
    // أسماء من الكشف لها بطاقة في الهيكلة وما انطابقت تلقائيًا (تشابه أسماء): تُستثنى من الحشد. انظر src/lib/members.ts
    hide: z.union([z.string(), z.array(z.string())]).nullish().transform((v) => (Array.isArray(v) ? v : (v ?? '').split('\n')).map((n) => n.trim()).filter(Boolean)),
  }),
});

// «قالوا عن النادي»: كلام حقيقي فقط، ولا يظهر إلا بموافقة صاحبه (consent).
const quotes = defineCollection({
  loader: yaml('quotes'),
  schema: z.object({
    quote: z.string().min(10).max(320),
    name: z.string(),
    role: z.string().nullish(),
    event: z.string().nullish(),
    consent: z.boolean().default(false),
    order: z.number().default(0),
  }),
});

// اختبار «وين أنت على الخط؟»: الأسئلة، والمحطات الأربع، والخطوة التالية لكل محطة.
export const quizTargets = ['newsletter', 'events', 'knowledge', 'programs', 'membership', 'team', 'calc', 'contact'] as const;
const quiz = defineCollection({
  loader: yaml('quiz'),
  schema: z.object({
    title: z.string(),
    lead: z.string(),
    note: z.string().optional(),
    questions: z.array(z.object({ text: z.string(), options: z.array(z.object({ text: z.string(), points: z.number().min(0) })).min(2) })).min(1),
    levels: z.array(z.object({
      word: z.string(), title: z.string(), text: z.string(), about: z.string(),
      steps: z.array(z.object({ label: z.string(), to: z.enum(quizTargets) })).default([]),
    })).length(4),
  }),
});

// «لوحة الشهر»: عضو أو قائد الشهر. يظهر في الرئيسية طول شهره بس (month بصيغة 2026-12). الصورة ما تظهر إلا بموافقة صاحبها (consent).
const honors = defineCollection({
  loader: yaml('honors'),
  schema: z.object({
    month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'الشهر بهذا الشكل: 2026-12'),
    kind: z.enum(['member', 'leader']).default('member'),
    name: z.string().min(2),
    unit: z.string().min(2),
    why: z.string().max(140).nullish(),
    photo: z.string().nullish(),
    consent: z.boolean().default(false),
  }),
});

export const collections = { announcements, members, newsletter, team, boards, membership, about, record, news, events, articles, partners, photos, quotes, site, quiz, honors };
