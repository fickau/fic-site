// تقويم النادي كاملًا في ملف واحد. من يشترك فيه مرة تظهر عنده كل فعالية جديدة تلقائيًا بعد إضافتها من لوحة التحرير.
import type { APIRoute } from 'astro';
import { loadEvents, liveEventUrl } from '../lib/events';
import { ics } from '../lib/cal';

export const GET: APIRoute = async ({ site }) => {
  const events = (await loadEvents()).sort((a, b) => +a.date - +b.date);
  return new Response(ics(events, (x) => liveEventUrl(x.slug, site)), { headers: { 'Content-Type': 'text/calendar; charset=utf-8' } });
};
