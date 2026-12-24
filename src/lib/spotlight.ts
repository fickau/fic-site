// «لوحة الشهر» و«إعلان الواجهة»: فكرتا ربى للرئيسية. تظهران في نسخ «مع الأفكار الإبداعية» فقط.
// وقت البناء ننزّل المنتهي بس. الجاي ينكتب في الصفحة مخفيًا، و src/scripts/spot.js يظهره ويخفيه في يومه بتوقيت الرياض بلا بناء جديد.
import { getCollection } from 'astro:content';
import { arDate, iso, todayRiyadh } from './format';
import { months } from './home';
import type { LookKey } from './looks';

/** بادئة الأصناف لكل شكل: كل شكل له تصميمه في ملفه */
export const prefixOf: Record<LookKey, string> = { peak: 'pk', modern: 'm', note: 'nt', luxe: 'lx' };

export interface Honor { kind: 'member' | 'leader'; name: string; unit: string; why?: string; photo?: string }
export interface Board { id: string; month: string; year: string; from?: string; until?: string; now: boolean; sample: boolean; people: Honor[] }

export async function loadHonors(): Promise<Board[]> {
  const all = await getCollection('honors');
  if (!all.length) {
    const one = (kind: Honor['kind']): Honor => ({ kind, name: kind === 'leader' ? '[اسم القائد]' : '[اسم العضو]', unit: '[القسم أو اللجنة]', why: '[سبب الاختيار في سطر]' });
    const t = todayRiyadh();
    return [{ id: 'sample', month: months[t.getUTCMonth()], year: String(t.getUTCFullYear()), now: true, sample: true, people: [one('leader'), one('leader'), one('member'), one('member'), one('member')] }];
  }
  const current = iso(todayRiyadh()).slice(0, 7);
  const keys = [...new Set(all.map((e) => e.data.month))].filter((m) => m >= current).sort();
  return keys.map((m) => ({
    id: m, month: months[Number(m.slice(5)) - 1], year: m.slice(0, 4), from: `${m}-01`, until: `${m}-31`, now: m === current, sample: false,
    people: all.filter((e) => e.data.month === m)
      .sort((a, b) => Number(b.data.kind === 'leader') - Number(a.data.kind === 'leader') || a.id.localeCompare(b.id))
      // الصورة ما تطلع إلا بعلامة موافقة صاحبها
      .map(({ data: d }) => ({ kind: d.kind, name: d.name, unit: d.unit, why: d.why || undefined, photo: d.consent && d.photo ? d.photo : undefined })),
  }));
}

export interface Notice { title: string; text?: string; linkTo?: string; linkLabel: string; till?: string; from?: string; until?: string; now: boolean; sample: boolean }

// نفس مجموعة «إعلانات الواجهة» اللي تقرأ منها «فخم»: الخانات title/text/link/linkLabel/order/active، والتاريخ (from/until) اختياري
export async function loadNotices(): Promise<Notice[]> {
  const all = (await getCollection('announcements')).map((e) => e.data).filter((d) => d.active);
  if (!all.length) return [{ title: '[عنوان الإعلان]', text: '[سطر يشرح الإعلان]', linkTo: 'membership', linkLabel: '[نص الزر]', till: 'حتى [تاريخ الانتهاء]', now: true, sample: true }];
  const today = iso(todayRiyadh());
  let taken = false;
  // اللي له تاريخ: الأحدث أولًا. واللي بلا تاريخ بترتيبه. أول واحد ساري هو اللي يظهر
  return all.filter((d) => !d.until || iso(d.until) >= today).sort((a, b) => +(b.from ?? 0) - +(a.from ?? 0) || a.order - b.order).map((d) => {
    const now = !taken && (!d.from || iso(d.from) <= today);
    taken ||= now;
    const dated = Boolean(d.from || d.until);
    return {
      title: d.title, text: d.text || undefined, linkTo: d.link || undefined, linkLabel: d.linkLabel || 'التفاصيل',
      till: d.until ? `حتى ${arDate(d.until)}` : undefined,
      from: dated ? (d.from ? iso(d.from) : '0000-01-01') : undefined, until: dated ? (d.until ? iso(d.until) : '9999-12-31') : undefined,
      now, sample: false,
    };
  });
}
