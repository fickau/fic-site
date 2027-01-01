// تقويم الفعاليات: ملف ICS لكل فعالية، ملف واحد لكل الفعاليات يشترك فيه الزائر، ورابط تقويم Google.
// وقت الفعالية يُقرأ من الخانة النصية «الوقت» (مثل: 7:00 مساءً، أو 1:15 – 2:15 مساءً).
// إذا ما انفهم النص تُضاف الفعالية للتقويم «طوال اليوم» بدل وقت خاطئ.

export interface CalEvent { slug: string; title: string; date: Date; endDate?: Date | null; time?: string; place?: string; summary?: string; mapUrl?: string; registrationOpen?: boolean; registerUrl?: string; }

type HM = [number, number];
const DIGITS = '٠١٢٣٤٥٦٧٨٩';
const clean = (s: string) =>
  s.replace(/[\u064B-\u0652\u0640]/g, '')
    .replace(/[٠-٩]/g, (d) => String(DIGITS.indexOf(d)))
    .replace(/[–—−]/g, '-')
    .replace(/\s(إلى|الى|حتى)\s/g, ' - ')
    .trim();

function mark(text: string): 'am' | 'pm' | null {
  const t = text.trim();
  if (!t) return null;
  if (/عصر|ظهر|مسا|ليل|مغرب|عشا/.test(t)) return 'pm';
  if (/صبا|فجر|ضحى/.test(t)) return 'am';
  if (t === 'م' || /^pm$/i.test(t)) return 'pm';
  if (t === 'ص' || /^am$/i.test(t)) return 'am';
  return null;
}
const to24 = (h: number, m: 'am' | 'pm') => (h % 12) + (m === 'pm' ? 12 : 0);

/** يرجّع بداية ونهاية الفعالية بتوقيت الرياض، أو null إذا النص غير واضح. */
export function parseTime(raw?: string): { start: HM; end: HM } | null {
  if (!raw) return null;
  const parts = clean(raw).split('-').map((p) => p.trim()).filter(Boolean);
  if (parts.length < 1 || parts.length > 2) return null;
  const parsed = parts.map((p) => {
    const m = p.match(/^(\d{1,2})(?::(\d{2}))?\s*(.*)$/);
    if (!m) return null;
    const h = +m[1], min = m[2] ? +m[2] : 0;
    if (min > 59 || h > 23) return null;
    return { h, min, rest: m[3], mk: mark(m[3]) };
  });
  if (parsed.some((x) => !x)) return null;
  const [a, b] = parsed as { h: number; min: number; rest: string; mk: 'am' | 'pm' | null }[];
  // كلام غير مفهوم بعد الوقت (غير صباحًا ومساءً): لا نخمّن.
  if ([a, b].some((x) => x && x.rest.trim() && !x.mk)) return null;
  const mins = (h: number, m: number) => h * 60 + m;
  const solo = (x: typeof a, fallback: 'am' | 'pm' | null): number | null => {
    const mk = x.mk ?? fallback;
    if (mk) return x.h >= 1 && x.h <= 12 ? mins(to24(x.h, mk), x.min) : null;
    return x.h >= 13 ? mins(x.h, x.min) : null; // بلا صباحًا أو مساءً: نقبل صيغة 24 ساعة فقط
  };
  let s = solo(a, b?.mk ?? null);
  if (s === null) return null;
  let e: number | null = b ? solo(b, a.mk) : null;
  if (b && e === null) return null;
  // «11:00 – 1:00 مساءً»: البداية قبل الظهر والنهاية بعده.
  if (e !== null && e <= s && !a.mk && b?.mk === 'pm' && a.h >= 1 && a.h <= 12) s = mins(to24(a.h, 'am'), a.min);
  if (e === null || e <= s) e = Math.min(s + 60, 23 * 60 + 59);
  return { start: [Math.floor(s / 60), s % 60], end: [Math.floor(e / 60), e % 60] };
}

const pad = (n: number) => String(n).padStart(2, '0');
const ymd = (d: Date) => `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}`;
// الرياض UTC+3 بلا توقيت صيفي.
const utcStamp = (date: Date, [h, m]: HM) => {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), h - 3, m));
  return `${ymd(d)}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`;
};
const nextDay = (date: Date) => new Date(date.getTime() + 86400000);

/** تاريخ البداية والنهاية بصيغة التقويم. */
export function span(e: CalEvent): { allDay: boolean; start: string; end: string } {
  const t = parseTime(e.time);
  if (!t) return { allDay: true, start: ymd(e.date), end: ymd(nextDay(e.endDate ?? e.date)) };
  return { allDay: false, start: utcStamp(e.date, t.start), end: utcStamp(e.date, t.end) };
}

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
// سطر ICS لا يتجاوز 75 بايت، والتكملة تبدأ بمسافة.
function fold(line: string): string {
  const enc = new TextEncoder();
  let out = '', cur = '', size = 0;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (size + n > 73) { out += cur + '\r\n '; cur = ''; size = 1; }
    cur += ch; size += n;
  }
  return out + cur;
}

function vevent(e: CalEvent, url?: string): string[] {
  const s = span(e);
  // رابط التسجيل داخل الموعد نفسه (طلب الاجتماع): من يشترك في تقويم النادي يسجّل في الفعالية من تقويم جواله مباشرة
  const reg = e.registrationOpen && e.registerUrl ? `التسجيل: ${e.registerUrl}` : '';
  const desc = [e.summary, e.time && s.allDay ? `الوقت: ${e.time}` : '', reg, url ? `التفاصيل: ${url}` : ''].filter(Boolean).join('\n');
  return [
    'BEGIN:VEVENT',
    `UID:${e.slug}@fic-kau`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
    s.allDay ? `DTSTART;VALUE=DATE:${s.start}` : `DTSTART:${s.start}`,
    s.allDay ? `DTEND;VALUE=DATE:${s.end}` : `DTEND:${s.end}`,
    `SUMMARY:${esc(e.title)}`,
    e.place ? `LOCATION:${esc(e.place)}` : '',
    desc ? `DESCRIPTION:${esc(desc)}` : '',
    url ? `URL:${url}` : '',
    'END:VEVENT',
  ].filter(Boolean);
}

/** ملف تقويم لفعالية واحدة أو لعدة فعاليات. urlOf يرجّع رابط صفحة الفعالية إن كان الدومين مربوطًا. */
export function ics(events: CalEvent[], urlOf: (e: CalEvent) => string | undefined = () => undefined): string {
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//FIC KAU//Events//AR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'X-WR-CALNAME:فعاليات نادي التمويل والاستثمار', 'X-WR-TIMEZONE:Asia/Riyadh',
    ...events.flatMap((e) => vevent(e, urlOf(e))),
    'END:VCALENDAR',
  ];
  return lines.map(fold).join('\r\n') + '\r\n';
}

/** رابط الاشتراك في تقويم النادي (webcal): تقويم الجوال يحدّث نفسه، بدل ملف ينزل مرة. site: عنوان الموقع من astro.config.mjs (الحالي، ثم الدومين) */
export const calFeed = (site: URL | undefined) => new URL('events.ics', site).href.replace(/^https?:/, 'webcal:');

/** رابط «أضف إلى تقويم Google» */
export function gcal(e: CalEvent): string {
  const s = span(e);
  const q = new URLSearchParams({ action: 'TEMPLATE', text: e.title, dates: `${s.start}/${s.end}` });
  if (e.place) q.set('location', e.place);
  if (e.summary) q.set('details', e.summary);
  return `https://calendar.google.com/calendar/render?${q.toString()}`;
}

/** «اليوم»، «غدًا»، «بعد 9 أيام» */
export function inDays(date: Date, today: Date): string {
  const n = Math.round((+date - +today) / 86400000);
  if (n <= 0) return 'اليوم';
  if (n === 1) return 'غدًا';
  if (n === 2) return 'بعد يومين';
  return n <= 10 ? `بعد ${n} أيام` : `بعد ${n} يومًا`;
}
