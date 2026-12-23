// llms.txt: فهرس نصّي مختصر للموقع تقرؤه مساعدات الذكاء الاصطناعي (llmstxt.org). يُبنى من المحتوى نفسه.
import type { APIRoute } from 'astro';
import { getCollection, getEntry } from 'astro:content';
import { loadEvents } from '../lib/events';
import { arDate } from '../lib/format';
export const GET: APIRoute = async ({ site }) => {
  const abs = (p: string) => new URL(p, site).href;
  const about = (await getEntry('about', 'index'))!.data;
  const issues = (await getCollection('newsletter')).sort((a, b) => b.data.issue - a.data.issue).slice(0, 12);
  const articles = (await getCollection('articles')).sort((a, b) => +b.data.date - +a.data.date).slice(0, 20);
  const events = (await loadEvents()).sort((a, b) => +b.date - +a.date).slice(0, 20);
  const line = (t: string, u: string, d: string) => `- [${t}](${u}): ${d.replace(/\s+/g, ' ').trim()}`;
  const body = [
    '# نادي التمويل والاستثمار (Finance & Investment Club)',
    '',
    `> ${about.intro.replace(/\s+/g, ' ').trim()}`,
    '',
    'نادٍ طلابي بجامعة الملك عبدالعزيز في جدة. المحتوى تعليمي وتوعوي، وليس توصية أو مشورة استثمارية.',
    '',
    '## الصفحات',
    line('من نحن', abs('about'), 'الرؤية والرسالة والأهداف ومجالات النادي وبرامجه.'),
    line('الفريق', abs('team'), 'الهيكلة الإدارية: القيادة واللجان والأقسام.'),
    line('الفعاليات', abs('events'), 'اللقاءات والورش القادمة والسابقة.'),
    line('النشرة الأسبوعية', abs('newsletter'), 'قراءة أسبوعية للأسواق يعدّها قسم الأبحاث.'),
    line('المعرفة', abs('knowledge'), 'أبحاث وتقارير ومقالات يكتبها أعضاء النادي.'),
    line('العضويات', abs('membership'), 'مسارات العضوية للطلبة والخريجين والخبراء وطريقة التقديم.'),
    line('التواصل والشراكات', abs('contact'), 'للجهات الراغبة في التعاون مع النادي.'),
    line('اختبار: وين أنت على الخط؟', abs('quiz'), 'ثمانية أسئلة تحدد محطة الزائر بين الوعي والازدهار، وتقترح القسم الأقرب له في النادي.'),
    line('English', abs('en'), 'English version of the website.'),
    ...(issues.length ? ['', '## أعداد النشرة', ...issues.map((e) => line(`العدد ${e.data.issue}: ${e.data.title}`, abs(`newsletter/${e.data.issue}`), e.data.summary))] : []),
    ...(articles.length ? ['', '## الأبحاث والمقالات', ...articles.map((e) => line(e.data.title, abs(`knowledge/${e.id}`), e.data.summary))] : []),
    ...(events.length ? ['', '## الفعاليات', ...events.map((e) => line(`${e.title} (${arDate(e.date)})`, abs(`events/${e.slug}`), e.summary))] : []),
    '',
  ].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
