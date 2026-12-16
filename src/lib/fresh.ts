// «جديد النادي»: عناوين تُجمع تلقائيًا من محتوى الموقع نفسه (الأخبار، الفعاليات، النشرة، المعرفة).
// لا يحتاج أحد أن يكتبها: أي خبر أو فعالية أو عدد جديد يُضاف من لوحة التحرير يظهر هنا وحده.
import { getCollection } from 'astro:content';
import { arDate, todayRiyadh } from './format';
import { loadEvents } from './events';

export interface FreshItem { tag: string; text: string; href?: string }

export async function loadFresh(skipEventSlug?: string): Promise<FreshItem[]> {
  const t = +todayRiyadh();
  const events = await loadEvents();
  const news = (await getCollection('news')).map((e) => e.data).sort((a, b) => +b.date - +a.date).slice(0, 3);
  const issues = (await getCollection('newsletter')).map((e) => e.data).sort((a, b) => b.issue - a.issue).slice(0, 1);
  const articles = (await getCollection('articles')).sort((a, b) => +b.data.date - +a.data.date).slice(0, 2);
  const upcoming = events.filter((e) => +e.date >= t && e.slug !== skipEventSlug).sort((a, b) => +a.date - +b.date).slice(0, 2);
  const past = events.filter((e) => +e.date < t).sort((a, b) => +b.date - +a.date).slice(0, 3);
  return [
    ...news.map((n) => ({ tag: 'إعلان', text: n.title, href: 'news' })),
    ...upcoming.map((e) => ({ tag: 'فعالية قادمة', text: `${e.title}، ${arDate(e.date)}`, href: `events/${e.slug}` })),
    ...issues.map((n) => ({ tag: 'النشرة', text: `العدد ${n.issue}: ${n.title}`, href: `newsletter/${n.issue}` })),
    ...past.map((e) => ({ tag: 'أقيمت', text: `${e.title}، ${arDate(e.date)}`, href: `events/${e.slug}` })),
    ...articles.map((a) => ({ tag: a.data.kind, text: a.data.title, href: `knowledge/${a.id}` })),
  ];
}
