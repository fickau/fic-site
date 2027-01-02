// llms.txt: فهرس نصّي مختصر للموقع تقرؤه مساعدات الذكاء الاصطناعي (llmstxt.org). يُبنى من المحتوى نفسه.
import type { APIRoute } from 'astro';
import { getCollection, getEntry } from 'astro:content';
import { loadEvents } from '../lib/events';
import { evDate } from '../lib/format';
import { KINDS } from '../lib/kinds';
export const GET: APIRoute = async ({ site }) => {
  const abs = (p: string) => new URL(p, site).href;
  const about = (await getEntry('about', 'index'))!.data;
  const certificates = !!(await getEntry('site', 'index'))?.data.certificatesOpen; // مثل التذييل والبحث: لين تتفعّل الشهادات ما ينذكر رابطها
  const issues = (await getCollection('newsletter')).sort((a, b) => b.data.issue - a.data.issue).slice(0, 12);
  const articles = (await getCollection('articles')).sort((a, b) => +b.data.date - +a.data.date).slice(0, 20);
  const events = (await loadEvents()).sort((a, b) => +b.date - +a.date).slice(0, 20);
  const line = (t: string, u: string, d: string) => `- [${t}](${u}): ${d.replace(/\s+/g, ' ').trim()}`;
  const body = [
    '# نادي التمويل والاستثمار (Finance & Investment Club)',
    '',
    `> ${(about.intro || about.vision).replace(/\s+/g, ' ').trim()}`,
    '',
    'نادي التمويل والاستثمار بجامعة الملك عبدالعزيز في جدة. المحتوى تعليمي وتوعوي، وليس توصية أو مشورة استثمارية.',
    '',
    '## الصفحات',
    line('من نحن', abs('about'), 'الرؤية والرسالة والأهداف ومجالات النادي وبرامجه.'),
    line('الفريق', abs('team'), 'الهيكلة الإدارية: القيادة واللجان والأقسام.'),
    line('البرامج والأخبار', abs('events'), 'اللقاءات والورش والدورات، القادمة والسابقة.'),
    line('النشرة الأسبوعية', abs('newsletter'), 'قراءة أسبوعية للأسواق تعدّها لجنة الأبحاث.'),
    line('الأبحاث', abs('knowledge'), 'أبحاث وتقارير ومقالات يكتبها أعضاء النادي.'),
    line('العضويات', abs('membership'), 'مسارات العضوية للطلبة والخريجين والخبراء وطريقة التقديم.'),
    line('التواصل والشراكات', abs('contact'), 'للجهات الراغبة في التعاون مع النادي.'),
    line('اختبار: أين أنت على الخط؟', abs('quiz'), 'خمسة أسئلة تحدد محطة الزائر بين الوعي والازدهار.'),
    ...(certificates ? [line('التحقق من الشهادة', abs('verify'), 'يتأكد الزائر برمز الشهادة أنها صادرة عن النادي.')] : []),
    line('English', abs('en'), 'English version of the website.'),
    ...(issues.length ? ['', '## النشرة الأسبوعية', ...issues.map((e) => line(e.data.title, abs(`newsletter/${e.data.issue}`), e.data.summary))] : []),
    ...(articles.length ? ['', '## الأبحاث والمقالات', ...articles.map((e) => line(e.data.title, abs(`knowledge/${e.id}`), e.data.summary))] : []),
    ...KINDS.map((k) => ({ k, l: events.filter((e) => e.kind === k.key) })).flatMap(({ k, l }) => l.length ? ['', `## ${k.title}`, ...l.map((e) => line(`${e.title} (${evDate(e)})`, abs(`events/${e.slug}`), e.summary))] : []),
    '',
  ].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
