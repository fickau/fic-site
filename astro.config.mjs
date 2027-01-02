// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import markdoc from '@astrojs/markdoc';
import keystatic from '@keystatic/astro';
import sitemap from '@astrojs/sitemap';

// لوحة التحرير (Keystatic) تشتغل في وضع التطوير فقط: npm run dev ثم /keystatic
// البناء للنشر يطلع موقعًا ثابتًا بلا لوحة.
const withCms = process.env.ASTRO_ENABLE_KEYSTATIC === 'true';

export default defineConfig({
  // عنوان الموقع الحالي، ويتبدّل لحاله بالدومين بعد ضبط SITE_URL. منه تُحسب الروابط الكاملة: rss.xml وllms.txt والاشتراك في التقويم.
  // هذا العنوان وحده ما يفتح الموقع لقوقل: الفهرسة (noindex وrobots.txt وخريطة الموقع) تتبع SITE_URL فقط.
  site: process.env.SITE_URL || 'https://fic-kau.fin-inv-clubkau.workers.dev',
  output: 'static',
  outDir: process.env.DIST_DIR || 'dist',
  build: { format: 'file', inlineStylesheets: 'always' },
  integrations: [
    ...(withCms ? [react(), markdoc(), keystatic()] : []),
    ...(process.env.SITE_URL ? [sitemap({ filter: (page) => !/\/(404|requests|certificates)(\.html)?\/?$/.test(page) })] : []),
  ],
});
