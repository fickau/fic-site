// ملف تطبيق الويب (الإنجليزي). انظر src/lib/manifest.ts
import type { APIRoute } from 'astro';
import { manifest } from '../lib/manifest';
export const GET: APIRoute = () => new Response(JSON.stringify(manifest('en'), null, 2), { headers: { 'Content-Type': 'application/manifest+json; charset=utf-8' } });
