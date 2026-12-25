// بيانات الصفحة الرئيسية، مشتركة بين أشكال التصميم المقترحة.
import { getCollection, getEntry } from 'astro:content';
import { todayRiyadh } from './format';
import { loadEvents } from './events';

export const months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
export const ordinals = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع'];

export async function loadHome() {
  const about = (await getEntry('about', 'index'))!.data;
  const issues = (await getCollection('newsletter')).sort((a, b) => b.data.issue - a.data.issue), latest = issues[0]?.data;
  const settings = (await getEntry('site', 'index'))?.data;
  const t = +todayRiyadh();
  const events = await loadEvents();
  const nextEvent = events.filter((e) => +e.date >= t).sort((a, b) => +a.date - +b.date)[0];
  const pastEvents = events.filter((e) => +e.date < t).sort((a, b) => +b.date - +a.date);
  const programs = (await getCollection('programs')).map((e) => e.data).sort((a, b) => a.order - b.order);
  const partners = (await getCollection('partners')).map((e) => e.data).sort((a, b) => a.order - b.order);
  const articles = (await getCollection('articles')).sort((a, b) => +b.data.date - +a.data.date).slice(0, 2);
  const tracks = (await getCollection('membership')).map((e) => e.data).sort((a, b) => a.order - b.order);
  // تغيّر الأسواق الأسبوعي من جدول العدد (عمود «الأسبوع»)، لرسم أعمدة صغيرة.
  const table = latest?.tables.find((x) => x.columns.includes('الأسبوع'));
  const col = table ? table.columns.indexOf('الأسبوع') : -1;
  const weekly = table ? table.rows.map((r) => ({ name: r[0], text: r[col], pct: parseFloat(r[col]) })).filter((r) => Number.isFinite(r.pct)) : [];
  const weeklyMax = Math.max(0.01, ...weekly.map((r) => Math.abs(r.pct)));
  const rec = (await getEntry('record', 'index'))?.data;
  const meetCount = rec?.meetings.length ?? 0;
  const attendAvg = meetCount ? Math.round(rec!.meetings.reduce((s, m) => s + m.count, 0) / meetCount) : 0;
  const plural = (n: number, few: string, many: string) => (n >= 3 && n <= 10 ? few : many);
  const offers = [
    { title: 'فعاليات ولقاءات', line: meetCount ? `${meetCount} ${plural(meetCount, 'لقاءات', 'لقاءً')} في ${rec!.year}، بمتوسط ${attendAvg} حاضرًا للقاء.` : 'لقاءات وورش مع جهات ومختصين في المال والاستثمار.', href: 'events', hash: '', cta: 'كل الفعاليات', big: meetCount ? String(attendAvg) : '', bigLabel: 'متوسط الحضور للقاء', icons: meetCount ? [] : ['calendar'] },
    ...(latest ? [{ title: 'النشرة الأسبوعية', line: 'قراءة أسبوعية للأسواق يعدّها قسم الأبحاث.', href: `newsletter/${latest.issue}`, hash: '', cta: `اقرأ العدد ${latest.issue}`, big: String(issues.length), bigLabel: `${issues.length === 1 ? 'عدد صدر' : plural(issues.length, 'أعداد صدرت', 'عددًا صدر')} من النشرة`, icons: [] as string[] }] : []),
    ...(programs.length ? [{ title: 'برامج النادي', line: programs.map((x) => x.name).join('، ') + '.', href: 'events', hash: '#programs', cta: 'تفاصيل البرامج', big: '', bigLabel: '', icons: programs.map((x) => iconFor(x.name)) }] : []),
  ];
  return { about, latest, settings, nextEvent, pastEvents, programs, partners, articles, tracks, weekly, weeklyMax, offers };
}

// أيقونة لكل مجال أو قناة أو برنامج حسب كلمة في عنوانه. عنوان جديد بلا كلمة معروفة يأخذ سهم النادي.
const iconMap: [string, string][] = [
  ['الوعي', 'bulb'], ['البحث', 'search'], ['الادخار', 'coins'], ['الاستثمار', 'trend'], ['الشركات', 'building'], ['التقنية', 'chip'],
  ['الزيارات', 'route'], ['المختبرات', 'flask'], ['المحاكاة', 'bars'], ['الخبراء', 'mic'],
  ['أسبوع', 'calendar'], ['الربوعية', 'mic'], ['الاستضافات', 'users'],
];
export const iconFor = (title: string) => iconMap.find(([k]) => title.includes(k))?.[1] ?? 'up-right';
export const two = (n: number) => String(n).padStart(2, '0');

// خط صاعد ثابت الشكل (ليس بيانات سوق): رمز السهم في شعار النادي.
const steps = [0, 6, 3, 9, 7, 14, 11, 12, 19, 16, 22, 20, 27, 24, 26, 33, 30, 37, 35, 42, 39, 44, 50, 47, 54, 52, 58, 62, 60, 66];
const riseY = (v: number, h: number) => Math.round(h - 70 - (v * (h - 130)) / 66);
const riseX = (i: number, w: number) => Math.round(20 + (i * (w - 70)) / (steps.length - 1));
export const risePoints = (w = 1200, h = 400) => steps.map((s, i) => `${riseX(i, w)},${riseY(s, h)}`).join(' ');
// خطّان خافتان خلف الخط الأساسي: زخرفة من نفس الشكل، ليست بيانات سوق.
export const ghostPoints = (k = 0, w = 1200, h = 400) =>
  steps.map((s, i) => `${riseX(i, w)},${riseY(k === 0 ? s * 0.74 + 4 * Math.sin(i * 0.8) + 2 : s * 0.5 + 5 * Math.cos(i * 0.6) + 6, h)}`).join(' ');
// موضع كل نقطة على الخط كنسبة من اللوحة (يسار٪، أعلى٪).
export const riseSpots = steps.map((s, i) => [riseX(i, 1200) / 12, riseY(s, 400) / 4]);
// النقطة الجارية تمشي على الخط بسرعة أفقية ثابتة بين 4٪ و82٪ من زمن الدورة، ثم تختفي وتعيد.
export const riseAt = (i: number) => 4 + (i / (steps.length - 1)) * 78;
export const runKeyframes = () => {
  const at = ([x, y]: number[]) => `transform:translate3d(${x.toFixed(2)}%,${y.toFixed(2)}%,0)`;
  return `@keyframes rise-run{0%{${at(riseSpots[0])}}${riseSpots.map((p, i) => `${riseAt(i).toFixed(2)}%{${at(p)}}`).join('')}100%{${at(riseSpots[riseSpots.length - 1])}}}`;
};
