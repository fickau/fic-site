// فهرس البحث: ملف واحد يُحمَّل أول ما يفتح الزائر البحث (src/scripts/search.js). النسخة النهائية يكمّلها scripts/make-en.mjs.
import type { APIRoute } from 'astro';
import { searchIndex } from '../lib/search';

export const GET: APIRoute = async () => new Response(JSON.stringify(await searchIndex()), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
