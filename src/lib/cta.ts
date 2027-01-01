// الزر الرئيسي في الرأس والواجهة: يتبع حالة النادي بدل ما يكون ثابتًا على «انضم للنادي».
// - لو العضوية الأساسية مفتوحة للتقديم (الخريجون والخبراء متاحون طوال السنة، فما ينحسبون): «انضم للنادي» إلى صفحة العضويات (null هنا = الزر الافتراضي).
// - لو الأساسية مقفلة وفيه فعالية قادمة: «سجّل في الفعالية» (أو «الفعالية القادمة» لو تسجيلها ما فتح) إلى صفحة الفعالية.
// - غير ذلك: الافتراضي.
// الموقع ثابت، فالفعالية ممكن يمر تاريخها قبل البناء التالي: الزر يحمل data-cta-date، وسكربت صغير في Base
// يرجّعه لـ«انضم للنادي» بعد مرور التاريخ (نفس فكرة Dated.astro).
import { getCollection } from 'astro:content';
import { loadEvents } from './events';
import { todayRiyadh, iso } from './format';

export interface MainCta { label: string; to: string; date: string; title: string }

export async function mainCta(): Promise<MainCta | null> {
  const open = (await getCollection('membership')).some((t) => t.data.code === 'STD' && t.data.open);
  if (open) return null;
  const t = +todayRiyadh();
  const next = (await loadEvents()).filter((e) => +e.date >= t).sort((a, b) => +a.date - +b.date)[0];
  if (!next) return null;
  const canRegister = next.registrationOpen && !!next.registerUrl;
  return { label: canRegister ? 'سجّل في الفعالية' : 'الفعالية القادمة', to: `events/${next.slug}`, date: iso(next.date), title: next.title };
}

/** رابط عضوية الخبراء (EXP) أو الخريجين (ALM) في صفحات الأشخاص. يتبع خانتي open وformUrl في src/content/membership:
 *  المفتوحة «قدّم على عضوية …»، والمغلقة «عن عضوية …». to مكان العضوية في صفحة العضويات، وform رابط النموذج والتقديم مفتوح. */
export async function trackCta(code: string): Promise<{ label: string; to: string; form?: string } | null> {
  const t = (await getCollection('membership')).map((m) => m.data).find((x) => x.code === code);
  if (!t) return null;
  const form = t.open ? t.formUrl ?? undefined : undefined;
  return { label: `${form ? 'قدّم على' : 'عن'} ${t.name}`, to: `#track-${t.code}`, form };
}
