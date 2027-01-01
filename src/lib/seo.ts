// بيانات منظّمة (JSON-LD) يقرأها قوقل: الفعالية بتاريخها ومكانها، والمقال بتاريخه وكاتبه.
// القالب (Base.astro) يكمل الباقي: رابط الصفحة، صورة المشاركة، والجهة المنظِّمة أو الناشرة (النادي).
import { parseTime } from './cal';
import { iso } from './format';

const pad = (n: number) => String(n).padStart(2, '0');
// الرياض UTC+3 بلا توقيت صيفي
const stamp = (day: string, [h, m]: [number, number]) => `${day}T${pad(h)}:${pad(m)}:00+03:00`;
const online = /عن ?بُ?عد|أونلاين|اونلاين|افتراضي|online|zoom|teams|زوم|تيمز/i;

export interface LdEvent { title: string; date: Date; endDate?: Date | null; time?: string; place?: string; summary: string; image?: string; registerUrl?: string; }

export function eventLd(e: LdEvent) {
  const day = iso(e.date), t = parseTime(e.time);
  // وقت النهاية يُذكر فقط إذا كتبه المحرر صريحًا («1:15 – 2:15 مساءً»)، لا إذا قُدِّر تقديرًا
  const hasEnd = Boolean(t && e.time && /[-–—−]|إلى|الى|حتى/.test(e.time));
  const isOnline = Boolean(e.place && online.test(e.place));
  return {
    '@type': 'Event',
    name: e.title,
    description: e.summary,
    startDate: t ? stamp(day, t.start) : day,
    ...(hasEnd && t ? { endDate: stamp(iso(e.endDate ?? e.date), t.end) } : e.endDate ? { endDate: iso(e.endDate) } : {}),
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: `https://schema.org/${isOnline ? 'Online' : 'Offline'}EventAttendanceMode`,
    ...(e.place && !isOnline ? { location: { '@type': 'Place', name: e.place, address: e.place } } : {}),
    ...(isOnline ? { location: { '@type': 'VirtualLocation', ...(e.registerUrl ? { url: e.registerUrl } : {}) } } : {}),
    inLanguage: 'ar',
    ...(e.image ? { _image: e.image } : {}),
  };
}

export interface LdArticle { title: string; date: Date; summary: string; author?: string; authors?: { name: string; url?: string | null }[]; }

export function articleLd(a: LdArticle) {
  // كتّاب البحث أشخاص بأسمائهم، و«لجنة الأبحاث» جهة وليست شخصًا
  const by = [
    ...(a.authors ?? []).map((p) => ({ '@type': 'Person', name: p.name, ...(p.url ? { url: p.url } : {}) })),
    ...(a.author ? [{ '@type': /^(لجنة|قسم|نادي) /.test(a.author) ? 'Organization' : 'Person', name: a.author }] : []),
  ];
  return {
    '@type': 'Article',
    headline: a.title,
    description: a.summary,
    datePublished: iso(a.date),
    inLanguage: 'ar',
    ...(by.length ? { author: by.length > 1 ? by : by[0] } : {}),
  };
}
