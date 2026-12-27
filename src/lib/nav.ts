// أقسام الموقع مجموعة (اقتراح ربى، 23 ديسمبر): اللي يخص شي يدخل معه. الصفحات نفسها وروابطها ما تغيّرت.
// هذا المصدر الوحيد لثلاثة أشياء: قوائم كل الأشكال (كل مجموعة قائمة منسدلة، src/scripts/drop.js)، وصف التبويبات تحت رأس الصفحة (src/components/GroupTabs.astro)، وروابط التذييل.
// «فخم» (luxe) له قائمته الخاصة في Base.astro وما ياخذ شي من هنا.
import { getCollection } from 'astro:content';
import { page, isCurrent } from './url';

/** h: مكان داخل الصفحة (مثل #meetings). all: اسم صفحة القسم نفسه داخل قائمته المنسدلة، لو يختلف عن اسم القسم */
export type NavLink = { t: string; l: string; h?: string; all?: string; tag?: string };
export type NavItem = NavLink & { sub: NavLink[] };

const HOME: NavLink = { t: '', l: 'الرئيسية' };
/** «وين أنت على الخط؟»: آخر قائمة الجوال والتذييل، وما هي قسم رئيسي */
export const quizLink: NavLink = { t: 'quiz', l: 'أين أنت على الخط؟' };
// اسم صفحتي الفعاليات والمعرفة في كل الأشكال «برامجنا والأخبار» و«الأبحاث» مثل «فخم» (قرار المالك 27 ديسمبر)
// أول رابط في كل مجموعة هو الأب، والباقي داخله. القسم اللي ما فيه محتوى ما يظهر، ولو كان الأب ياخذ مكانه أول واحد بعده.
const GROUPS: NavLink[][] = [
  [HOME],
  [{ t: 'about', l: 'من نحن' }, { t: 'team', l: 'الفريق' }, { t: 'story', l: 'قصة التأسيس' }],
  [{ t: 'events', l: 'برامجنا والأخبار', all: 'كل الفعاليات' }, { t: 'events', h: '#meetings', l: 'اللقاءات' }, { t: 'events', h: '#programs', l: 'البرامج' }, { t: 'news', l: 'الأخبار' }, { t: 'albums', l: 'الألبومات' }],
  [{ t: 'knowledge', l: 'الأبحاث' }, { t: 'newsletter', l: 'النشرة الأسبوعية' }],
  [{ t: 'membership', l: 'العضويات' }],
  [{ t: 'contact', l: 'التواصل والشراكات' }],
];
// أسماء القائمة الجانبية في «قمة داكنة» و«الورقة» حرفيًا من مواصفة الشكل
export const SIDE_NAMES: Record<string, string> = { knowledge: 'مكتبة المعرفة', team: 'الهيكل التنظيمي' };

/** وسم بند «العضويات»: «مغلق» ما دامت العضوية الأساسية مغلقة. البند نفسه يبقى في مكانه دائمًا */
async function tagOf(): Promise<(n: NavLink) => NavLink> {
  const open = (await getCollection('membership')).some((m) => m.data.code === 'STD' && m.data.open);
  return (n) => (n.t === 'membership' && !n.h && !open ? { ...n, tag: 'مغلق' } : n);
}

async function filled() {
  const [events, news, articles] = await Promise.all([getCollection('events'), getCollection('news'), getCollection('articles')]);
  const has: Record<string, boolean> = { events: events.length > 0, news: news.length > 0, knowledge: articles.length > 0 };
  return (n: NavLink) => has[n.t] ?? true;
}

/** القائمة المجموعة: الأقسام الرئيسية، وداخل كل واحد صفحاته. names: أسماء خاصة بشكل معيّن */
export async function siteNav(names: Record<string, string> = {}): Promise<NavItem[]> {
  const shown = await filled(), tag = await tagOf();
  return GROUPS.flatMap((g) => {
    const [top, ...sub] = g.filter(shown).map((n) => tag({ ...n, l: names[n.t] ?? n.l }));
    return top ? [{ ...top, sub }] : [];
  });
}

/** كل الصفحات بلا تجميع، لتذييل الأشكال اللي لها شريط علوي */
export async function flatNav(): Promise<NavLink[]> {
  const shown = await filled();
  const all = GROUPS.flat();
  return ['', 'about', 'team', 'events', 'albums', 'news', 'knowledge', 'newsletter', 'membership', 'story', 'quiz', 'contact']
    .map((t) => (t === 'quiz' ? quizLink : all.find((n) => n.t === t)!)).filter(shown);
}

export const href = (n: NavLink, path: string) => page(n.t, path) + (n.h ?? '');
/** الصفحة الحالية نفسها. الرابط لمكان داخل صفحة ما ينحسب صفحة */
export const isHere = (n: NavLink, path: string) => !n.h && isCurrent(n.t, path);
/** هل الصفحة الحالية هي القسم نفسه أو وحدة من صفحاته */
export const inGroup = (n: { t: string; sub?: { t: string }[] }, path: string) => isCurrent(n.t, path) || (n.sub ?? []).some((x) => isCurrent(x.t, path));
