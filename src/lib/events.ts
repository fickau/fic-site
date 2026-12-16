// الفعاليات مع اسم الرابط (اسم الملف) لكل فعالية، حتى يكون لكل واحدة صفحة وملف تقويم.
import { getCollection } from 'astro:content';

export async function loadEvents() {
  return (await getCollection('events')).map((e) => ({ ...e.data, slug: e.id }));
}
export type EventItem = Awaited<ReturnType<typeof loadEvents>>[number];

/** رابط صفحة الفعالية على الدومين الحقيقي، ويبقى فاضيًا قبل ربط الدومين. */
export function liveEventUrl(slug: string, site?: URL): string | undefined {
  return process.env.SITE_URL && site ? new URL(`events/${slug}`, site).href : undefined;
}
