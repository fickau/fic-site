// «شيله» من صفحة الشغل على خبر أو فعالية أو صورة أو بحث: يختفي من الموقع كله (القوائم، «جديد النادي»، البحث، rss، llms، التقويم، الروابط)، وملفه يبقى فيرجع بضغطة.
// القائمة في src/content/studio/pages.json تحت "_off" (مثل "news/x")، ومحمّل المحتوى (src/content.config.ts) ما يقرأ ملفاتها أصلًا. وصور الفعالية المخفية تختفي معها.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import yaml from 'js-yaml';
const DIR = 'src/content';
/** مفاتيح المحتوى المخفي: Set { 'news/x', 'photos/y' } */
export function hiddenKeys() {
  const f = `${DIR}/studio/pages.json`, out = new Set(existsSync(f) ? JSON.parse(readFileSync(f, 'utf8'))._off ?? [] : []);
  if (![...out].some((k) => k.startsWith('events/'))) return out;
  for (const p of readdirSync(`${DIR}/photos`)) if (/^[^_].*\.yaml$/.test(p) && out.has(`events/${yaml.load(readFileSync(`${DIR}/photos/${p}`, 'utf8'))?.event}`)) out.add(`photos/${p.slice(0, -5)}`);
  return out;
}
const PAGE = { events: 'events', knowledge: 'articles', newsletter: 'newsletter' };
/** رابط مكتوب في خبر أو إعلان وصفحته مخفية: ما يظهر */
export const linkShown = (link) => { const m = String(link ?? '').match(/^(events|knowledge|newsletter)\/([^#/]+)/); return !!link && !(m && hiddenKeys().has(`${PAGE[m[1]]}/${m[2]}`)); };
