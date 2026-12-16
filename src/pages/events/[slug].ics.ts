// ملف تقويم لكل فعالية: يفتحه تقويم آبل وأوتلوك ويضيف الموعد مباشرة.
import type { APIRoute } from 'astro';
import { loadEvents, liveEventUrl, type EventItem } from '../../lib/events';
import { ics } from '../../lib/cal';

export async function getStaticPaths() {
  return (await loadEvents()).map((e) => ({ params: { slug: e.slug }, props: { e } }));
}

export const GET: APIRoute = ({ props, site }) => {
  const e = props.e as EventItem;
  return new Response(ics([e], (x) => liveEventUrl(x.slug, site)), { headers: { 'Content-Type': 'text/calendar; charset=utf-8' } });
};
