// فهرس البحث داخل الموقع (من مكوّن Command في shadcn/ui، اقتراح رسيل). يُبنى وقت البناء من محتوى النادي نفسه،
// فأي فعالية أو عدد أو مقال جديد يدخل البحث تلقائيًا. الرابط (u) مسار من جذر الموقع بلا امتداد، والصفحة تكمّله.
import { getCollection, getEntry } from 'astro:content';
import { arDate } from './format';

export type Hit = { k: string; t: string; d: string; u: string };
const cut = (s = '', n = 110) => (s.length > n ? s.slice(0, n - 1).trim() + '…' : s);

export async function searchIndex(): Promise<Hit[]> {
  const out: Hit[] = [
    { k: 'صفحة', t: 'الرئيسية', d: 'نادي التمويل والاستثمار بجامعة الملك عبدالعزيز', u: '' },
    { k: 'صفحة', t: 'من نحن', d: 'نبذة النادي، الرؤية والرسالة والأهداف، والمقر والمشرف', u: 'about' },
    { k: 'صفحة', t: 'العضويات', d: 'مسارات العضوية، وطريقة التقديم في كل مسار', u: 'membership' },
    { k: 'صفحة', t: 'الفعاليات', d: 'الفعاليات القادمة والسابقة، وإضافتها إلى تقويمك', u: 'events' },
    { k: 'صفحة', t: 'فريق النادي', d: 'الهيكلة الإدارية وأسماء الفريق', u: 'team' },
    { k: 'صفحة', t: 'المعرفة', d: 'أبحاث وتقارير ومقالات النادي', u: 'knowledge' },
    { k: 'صفحة', t: 'النشرة', d: 'أعداد نشرة النادي', u: 'newsletter' },
    { k: 'صفحة', t: 'التواصل والشراكات', d: 'حسابات النادي، وأنواع الشراكة وخطواتها', u: 'contact' },
    { k: 'صفحة', t: 'اختبار المستثمر', d: 'أسئلة قصيرة تعرف منها أين أنت في رحلة الاستثمار', u: 'quiz' },
    { k: 'صفحة', t: 'كم ينمو ريالك؟', d: 'حاسبة الادخار والنمو في الرئيسية', u: '#calc' },
  ];
  const a = (await getEntry('about', 'index'))?.data;
  if (a) {
    out.push({ k: 'من نحن', t: 'رؤية النادي', d: cut(a.vision), u: 'about#vision' }, { k: 'من نحن', t: 'رسالة النادي', d: cut(a.mission), u: 'about#mission' });
    if (a.goals.length) out.push({ k: 'من نحن', t: 'أهداف النادي', d: cut(a.goals.join('، ')), u: 'about#goals' });
    if (a.strategy?.pillars?.length) out.push({ k: 'من نحن', t: `استراتيجية ${a.strategy.period}`, d: cut(a.strategy.intro || ''), u: 'about#strategy' });
    a.fields.forEach((x) => out.push({ k: 'مجال', t: x.title, d: cut(x.body), u: 'about#fields' }));
    a.channels.forEach((x) => out.push({ k: 'قناة تنفيذ', t: x.title, d: cut(x.body), u: 'about#channels' }));
    a.faq.forEach((x) => out.push({ k: 'سؤال شائع', t: x.q, d: cut(x.a), u: '#faq' }));
  }
  (await getCollection('programs')).forEach((e) => out.push({ k: 'برنامج', t: e.data.name, d: cut(e.data.summary), u: 'events#programs' }));
  (await getCollection('membership')).sort((x, y) => x.data.order - y.data.order).forEach((e) => out.push({ k: 'عضوية', t: e.data.name, d: cut(e.data.audience), u: `membership#track-${e.data.code}` }));
  (await getCollection('events')).sort((x, y) => +y.data.date - +x.data.date).forEach((e) => out.push({ k: 'فعالية', t: e.data.title, d: cut(`${arDate(e.data.date)}${e.data.speaker ? '، ' + e.data.speaker : ''}. ${e.data.summary}`), u: `events/${e.id}` }));
  (await getCollection('articles')).forEach((e) => out.push({ k: e.data.kind, t: e.data.title, d: cut(e.data.summary), u: `knowledge/${e.id}` }));
  (await getCollection('newsletter')).forEach((e) => out.push({ k: 'النشرة', t: `العدد ${e.data.issue}: ${e.data.title}`, d: cut(e.data.summary), u: `newsletter/${e.id}` }));
  (await getCollection('team')).forEach((e) => e.data.members.forEach((m) => out.push({ k: 'الفريق', t: m.name, d: `${m.role}، ${e.data.unit}`, u: 'team' })));
  return out;
}
