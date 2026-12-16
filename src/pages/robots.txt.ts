// robots.txt: قبل ربط الدومين (نسخة معاينة) يمنع محركات البحث كلها. بعد ضبط SITE_URL يسمح ويشير لخريطة الموقع.
import type { APIRoute } from 'astro';
export const GET: APIRoute = ({ site }) => {
  const live = Boolean(process.env.SITE_URL) && site;
  const body = live ? `User-agent: *\nAllow: /\n\nSitemap: ${new URL('sitemap-index.xml', site).href}\n` : 'User-agent: *\nDisallow: /\n';
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
