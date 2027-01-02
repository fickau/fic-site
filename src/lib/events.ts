// الفعاليات مع اسم الرابط (اسم الملف) لكل فعالية، حتى يكون لكل واحدة صفحة وملف تقويم.
import { getCollection } from 'astro:content';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

// نسخة أخف من المقطع (عرض 480) للقوائم التي تعرض مقاطع كثيرة معًا: clip-sm.mp4 بجانب clip.mp4. وبلا نسخة خفيفة يُستعمل المقطع نفسه
const light = (clip?: string | null) => { const sm = clip?.replace(/\.mp4$/i, '-sm.mp4'); return sm && sm !== clip && existsSync(join('public', sm)) ? sm : clip; };

// image: الصورة العرضية لكل القوائم والبطاقات. full: الإعلان كاملًا كما نزل (يختلف عنها فقط لو كان طوليًا وله نسخة عرضية wide)
export async function loadEvents() {
  return (await getCollection('events')).map((e) => ({ ...e.data, image: e.data.wide ?? e.data.image, full: e.data.image, clipSm: light(e.data.clip), slug: e.id }));
}
export type EventItem = Awaited<ReturnType<typeof loadEvents>>[number];

/** رابط صفحة الفعالية على الدومين الحقيقي، ويبقى فاضيًا قبل ربط الدومين. */
export function liveEventUrl(slug: string, site?: URL): string | undefined {
  return process.env.SITE_URL && site ? new URL(`events/${slug}`, site).href : undefined;
}
