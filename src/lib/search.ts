// فهرس البحث (src/pages/search.json.ts): يُحسب وقت البناء من محتوى الموقع نفسه، فأي لقاء أو خبر أو بحث أو عدد أو اسم جديد يدخل البحث وحده.
// هنا المحتوى فقط. الصفحات والنسخة الإنجليزية (search-en.json) يضيفها scripts/make-en.mjs بعد البناء.
import { getCollection, getEntry } from 'astro:content';
import { anchor } from './anchor';
import { arDate, evDate } from './format';
import { KINDS } from './kinds';
import { roster } from './members';
import { page } from './url';

/** k رقم النوع في kinds. d أجزاء السطر الموضّح. u الرابط من مكان ملف الفهرس (ويبدأ بـ# لمكان في نفس الصفحة). x كلمات يُبحث فيها ولا تظهر. h اسم شخص. s صفحة مقترحة */
export interface Hit { k: number; t: string; d?: string[]; u: string; x?: string[]; h?: 1; s?: 1 }
/** كل نوع: اسمه، وسطر موضّح لمن ليس له سطر */
export interface SearchIndex { kinds: [string, string?][]; items: Hit[] }

const plain = (md = '') => md.replace(/[#*_>`|\[\]()]/g, ' ').replace(/\s+/g, ' ').trim();
const words = (...s: (string | null | undefined)[]) => { const l = s.filter((x): x is string => !!x); return l.length ? l : undefined; };

export async function searchIndex(): Promise<SearchIndex> {
  const kinds: SearchIndex['kinds'] = [['صفحة']], items: Hit[] = [];
  const kind = (label: string, line?: string) => { let i = kinds.findIndex((x) => x[0] === label); if (i < 0) i = kinds.push(line ? [label, line] : [label]) - 1; return i; };
  const add = (label: string, t: string, d: (string | undefined)[], u: string, x?: string[]) => items.push({ k: kind(label), t, d: d.filter(Boolean) as string[], u: u[0] === '#' ? u : page(u.split('#')[0], '/') + (u.includes('#') ? '#' + u.split('#')[1] : ''), x });
  const newest = (a: { data: { date: Date } }, b: { data: { date: Date } }) => +b.data.date - +a.data.date;

  for (const { id, data: e } of (await getCollection('events')).sort(newest))
    add(e.feature && !e.series ? 'فعالية' : KINDS.find((k) => k.key === e.kind)!.one, e.title, [evDate(e), e.summary], `events/${id}`, words(e.speaker, e.place, e.series, e.seriesAbout));
  for (const { id, data: n } of (await getCollection('news')).sort(newest)) add('خبر', n.title, [arDate(n.date), n.summary], `news#n-${id}`);
  for (const { id, data: a } of (await getCollection('articles')).sort(newest))
    add(a.kind, a.title, [a.summary], `knowledge/${id}`, words(a.author, ...[...a.authors, ...a.supervisors].map((p) => p.name), a.typeLine, plain(a.body).slice(0, 500)));
  for (const { data: n } of (await getCollection('newsletter')).sort(newest))
    add('النشرة', n.title, [arDate(n.date), n.summary], `newsletter/${n.issue}`, words(...n.sections.flatMap((s) => [s.heading, ...s.items.map((i) => i.title)]), ...n.tables.map((t) => t.heading)));

  const a = (await getEntry('about', 'index'))!.data;
  a.faq.forEach((x, i) => add('سؤال شائع', x.q, [x.a], `#faq-${i + 1}`));
  for (const { data: m } of (await getCollection('membership')).sort((x, y) => x.data.order - y.data.order)) add('عضوية', m.name, [m.audience], `membership#track-${m.code}`);
  add('من نحن', 'الرؤية', [a.vision], 'about#vision');
  add('من نحن', 'الرسالة', [a.mission], 'about#vision');
  if (a.goals.length) add('من نحن', 'الأهداف', a.goals.slice(0, 2), 'about#goals', words(...a.goals.slice(2)));
  if (a.values.length) add('من نحن', 'القيم', a.values.map((v) => v.title), 'about#values', words(...a.values.map((v) => v.body)));
  if (a.story && a.storyTitle) add('من نحن', a.storyTitle, [a.storySub], 'about#intro', words(a.storyBy));

  // كلمة ولي العهد في الرئيسية. نصها يُبحث فيه بأجزائه حول العبارة المميزة (كما تُعرض وتُترجم في Leader.astro)
  const l = a.leader;
  if (l) items.push({ k: kind('الرئيسية'), t: 'كلمة ولي العهد', d: [l.name], u: `${page('', '/')}#leader`, x: words(l.role, ...(l.mark ? [...l.quote.split(l.mark), l.mark] : [l.quote]).map((s) => s.trim())) });

  // الأشخاص: نفس قائمة صفحة الفريق (src/lib/members.ts)، الأسماء والمناصب المنشورة فيها فقط
  const person = (k: number, t: string, d: (string | undefined)[], u: string) => items.push({ k, t, d: d.some(Boolean) ? (d.filter(Boolean) as string[]) : undefined, u, h: 1 });
  const { lead, heads, rest } = await roster(), team = page('team', '/');
  for (const p of lead) person(kind('قيادة النادي'), p.name, [p.role], `${team}#${anchor('p', p.name)}`);
  for (const p of heads) person(kind('قادة الأقسام واللجان'), p.name, (p.role ?? '').split('، '), `${team}#${anchor('p', p.name)}`);
  for (const { data: b } of (await getCollection('boards')).sort((x, y) => x.data.order - y.data.order))
    for (const p of b.members) person(kind(b.title), p.name, [p.role, p.bio], `${page(b.code === 'EXP' ? 'experts' : 'alumni', '/')}#${anchor('p', p.name)}`);
  const member = kind('أعضاء النادي', 'الاسم بين أعضاء النادي في صفحة الفريق');
  for (const p of rest) if (!p.kind) person(member, p.name, [], `${team}#${anchor('m', p.name)}`);
  return { kinds, items };
}
