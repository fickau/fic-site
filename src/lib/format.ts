const months = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
/** 2026-05-09 → 9 مايو 2026 (أرقام لاتينية، تقويم ميلادي) */
export function arDate(d: Date | string): string {
  const x = typeof d === 'string' ? new Date(d) : d;
  return `${x.getUTCDate()} ${months[x.getUTCMonth()]} ${x.getUTCFullYear()}`;
}

/** تاريخ الفعالية. لو امتدت أكثر من يوم (endDate): «16 و17 نوفمبر 2026» ليومين متتاليين، و«16 – 18 نوفمبر 2026» لأكثر، و«30 نوفمبر 2026 – 2 ديسمبر 2026» بين شهرين */
export function evDate(e: { date: Date; endDate?: Date | null }): string {
  const a = e.date, b = e.endDate;
  if (!b || +b <= +a) return arDate(a);
  if (a.getUTCMonth() !== b.getUTCMonth() || a.getUTCFullYear() !== b.getUTCFullYear()) return `${arDate(a)} – ${arDate(b)}`;
  return `${a.getUTCDate()}${b.getUTCDate() - a.getUTCDate() === 1 ? ' و' : ' – '}${arDate(b)}`;
}

/** بداية اليوم بتوقيت الرياض، للمقارنة مع تواريخ الفعاليات */
export function todayRiyadh(): Date {
  const now = new Date(Date.now() + 3 * 3600 * 1000);
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}
export const iso = (d: Date) => d.toISOString().slice(0, 10);
/** «5 دقائق قراءة»، «12 دقيقة قراءة» */
export const minutesWord = (n: number) => (n >= 3 && n <= 10 ? 'دقائق قراءة' : n === 2 ? 'دقيقتا قراءة' : 'دقيقة قراءة');
export const minutesRead = (n: number) => (n === 1 ? 'دقيقة قراءة واحدة' : n === 2 ? 'دقيقتا قراءة' : `${n} ${minutesWord(n)}`);
/** «7 صفحات»، «13 صفحة» */
export const pagesCount = (n: number) => (n === 1 ? 'صفحة واحدة' : n === 2 ? 'صفحتان' : `${n} ${n % 100 >= 3 && n % 100 <= 10 ? 'صفحات' : 'صفحة'}`);
