// @ts-check
import { readFileSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import markdoc from '@astrojs/markdoc';
import keystatic from '@keystatic/astro';
import sitemap from '@astrojs/sitemap';

// لوحة التحرير (Keystatic) تشتغل في وضع التطوير فقط: npm run dev ثم /keystatic
// البناء للنشر يطلع موقعًا ثابتًا بلا لوحة.
const withCms = process.env.ASTRO_ENABLE_KEYSTATIC === 'true';

// كل صفحة تنزل معها تنسيقات شكلها بس. الشكل الحالي ينحسب مثل lookOf في src/lib/looks.ts: متغير البيئة SITE_LOOK، وبدونه «شكل الموقع» في الإعدادات.
// - تنسيقات الأشكال السبعة الجديدة: كل ملف ينزل مع شكله فقط.
// - «الحي» و«السهم» و«الهوية» و«النقش» ما يستخدمون تنسيقات «الورقة» و«فخم»، فما تنزل معهم. باقي الأشكال ما يتغير فيها شي.
// - تنسيقات «مع الأفكار الإبداعية» (luxe-ideas.css، والجزء بين ideas-only و ideas-end في looks وpeak وnote) تنزل مع SITE_IDEAS=1 فقط. كلها تحت html.ideas.
const look = process.env.SITE_LOOK || readFileSync(new URL('./src/content/site/index.yaml', import.meta.url), 'utf8').match(/^look:\s*["']?(\w+)/m)?.[1] || 'peak';
const OWN_CSS = ['city', 'crowd', 'rise', 'game', 'line', 'brand', 'mint'];
const NO_NOTE_LUXE = ['city', 'rise', 'brand', 'mint'];
const ideas = process.env.SITE_IDEAS === '1';
const lookCss = {
  name: 'look-css', enforce: /** @type {'pre'} */ ('pre'),
  /** @param {string} id */
  load(id) {
    const css = id.match(/\/src\/styles\/([\w-]+)\.css$/)?.[1];
    if (!css) return;
    if (OWN_CSS.includes(css) && css !== look) return '';
    if ((css === 'note' || css === 'luxe') && NO_NOTE_LUXE.includes(look)) return '';
    if (css === 'groups' && look === 'luxe') return ''; // تجميع الأقسام (src/lib/nav.ts) ما يلمس «فخم»
    if (ideas) return;
    if (css === 'luxe-ideas') return '';
    if (['looks', 'peak', 'note'].includes(css)) return readFileSync(id, 'utf8').replace(/\/\* ideas-only[\s\S]*?\/\* ideas-end \*\/\n?/g, '');
  },
};

export default defineConfig({
  // يتغيّر بعد شراء الدومين. منه تُحسب الروابط الأساسية وخريطة الموقع.
  site: process.env.SITE_URL || 'https://fic.example',
  output: 'static',
  // نسخة «شكل الفيديو» تُبنى في مجلد ثاني (scripts/build-video.mjs)، والأساسية في dist.
  outDir: process.env.DIST_DIR || 'dist',
  build: { format: 'file', inlineStylesheets: 'always' },
  vite: { plugins: [lookCss] },
  integrations: [
    ...(withCms ? [react(), markdoc(), keystatic()] : []),
    ...(process.env.SITE_URL ? [sitemap({ filter: (page) => !/\/(404|requests)(\.html)?\/?$/.test(page) })] : []),
  ],
});
