// ملف «تطبيق الويب»: يخلّي المتصفح يعرض خيار «إضافة إلى الشاشة الرئيسية» بأيقونة النادي واسمه، ويفتح الموقع بلا شريط المتصفح.
// نسختان: عربية للموقع كله، وإنجليزية لصفحات /en. الروابط نسبية لمكان الملف (جذر الموقع).
import { base } from './url';

export function manifest(lang: 'ar' | 'en') {
  const en = lang === 'en';
  return {
    name: en ? 'Finance & Investment Club' : 'نادي التمويل والاستثمار',
    short_name: en ? 'Finance Club' : 'نادي التمويل',
    lang,
    dir: en ? 'ltr' : 'rtl',
    start_url: base ? base + (en ? 'en' : '') : en ? './en.html' : './index.html',
    scope: base ?? './',
    display: 'standalone',
    background_color: '#F2F1F0',
    theme_color: '#055934',
    icons: [
      { src: 'brand/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: 'brand/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: 'brand/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
