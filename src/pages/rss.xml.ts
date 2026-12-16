// خلاصة RSS لما ينشره النادي: أعداد النشرة، الأبحاث والمقالات، والأخبار. يقرأها من يتابع بقارئ خلاصات، وتستخدمها بعض محركات البحث.
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const GET: APIRoute = async ({ site }) => {
  const abs = (p: string) => new URL(p, site).href;
  const items = [
    ...(await getCollection('newsletter')).map((e) => ({ title: `النشرة الأسبوعية، العدد ${e.data.issue}: ${e.data.title}`, link: abs(`newsletter/${e.data.issue}`), date: e.data.date, text: e.data.summary })),
    ...(await getCollection('articles')).map((e) => ({ title: `${e.data.kind}: ${e.data.title}`, link: abs(`knowledge/${e.id}`), date: e.data.date, text: e.data.summary })),
    ...(await getCollection('news')).map((e) => ({ title: e.data.title, link: abs('news'), date: e.data.date, text: e.data.summary, list: true })),
  ].sort((a, b) => +b.date - +a.date).slice(0, 40);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>نادي التمويل والاستثمار</title>
<link>${abs('')}</link>
<description>جديد نادي التمويل والاستثمار بجامعة الملك عبدالعزيز: النشرة الأسبوعية، الأبحاث والمقالات، والأخبار.</description>
<language>ar</language>
<atom:link href="${abs('rss.xml')}" rel="self" type="application/rss+xml" />
${items.map((i) => `<item><title>${esc(i.title)}</title><link>${i.link}</link><guid isPermaLink="${'list' in i ? 'false' : 'true'}">${'list' in i ? esc(i.link + '#' + i.title) : i.link}</guid><pubDate>${i.date.toUTCString()}</pubDate><description>${esc(i.text)}</description></item>`).join('\n')}
</channel>
</rss>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
