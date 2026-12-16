const months = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
/** 2026-05-09 → 9 مايو 2026 (أرقام لاتينية، تقويم ميلادي) */
export function arDate(d: Date | string): string {
  const x = typeof d === 'string' ? new Date(d) : d;
  return `${x.getUTCDate()} ${months[x.getUTCMonth()]} ${x.getUTCFullYear()}`;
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
