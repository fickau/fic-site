// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import markdoc from '@astrojs/markdoc';
import keystatic from '@keystatic/astro';
import sitemap from '@astrojs/sitemap';

// لوحة التحرير (Keystatic) تشتغل في وضع التطوير فقط: npm run dev ثم /keystatic
// البناء للنشر يطلع موقعًا ثابتًا بلا لوحة.
const withCms = process.env.ASTRO_ENABLE_KEYSTATIC === 'true';

// نسخة «السهم» ما تستخدم تنسيقات «الورقة» و«فخم» (كل أصنافها محصورة فيهما)، فما تنزل مع صفحاتها. باقي النسخ ما يتغير فيها شي.
const riseOnly = {
  name: 'rise-css', enforce: /** @type {'pre'} */ ('pre'),
  /** @param {string} id */
  load(id) { if (process.env.SITE_LOOK === 'rise' && /\/styles\/(note|luxe)\.css$/.test(id)) return ''; },
};

export default defineConfig({
  // يتغيّر بعد شراء الدومين. منه تُحسب الروابط الأساسية وخريطة الموقع.
  site: process.env.SITE_URL || 'https://fic.example',
  output: 'static',
  // نسخة «شكل الفيديو» تُبنى في مجلد ثاني (scripts/build-video.mjs)، والأساسية في dist.
  outDir: process.env.DIST_DIR || 'dist',
  build: { format: 'file', inlineStylesheets: 'always' },
  vite: { plugins: [riseOnly] },
  integrations: [
    ...(withCms ? [react(), markdoc(), keystatic()] : []),
    ...(process.env.SITE_URL ? [sitemap({ filter: (page) => !/\/(404|requests)(\.html)?\/?$/.test(page) })] : []),
  ],
});
