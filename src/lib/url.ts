// روابط الموقع، بصيغتين:
// قبل ربط الدومين (نسخة المعاينة): روابط نسبية بامتداد .html، حتى يشتغل الموقع من أي مسار أو مجلد أو رابط معاينة.
// بعد ربط الدومين (SITE_URL مضبوط وقت البناء): روابط من جذر الموقع وبلا .html (مثل /about و /events/اسم-الفعالية).
// هذه هي الصيغة التي تخدمها الاستضافة (Cloudflare) مباشرة بلا تحويل، وتصلح من صفحة الخطأ مهما كان مسارها.
const SITE = process.env.SITE_URL;
/** مسار جذر الموقع بعد ربط الدومين (غالبًا "/")، و null قبله. */
export const base: string | null = SITE ? new URL(SITE).pathname.replace(/\/?$/, '/') : null;

function depth(pathname: string): number {
  const clean = pathname.replace(/^\/+|\/+$/g, '').replace(/\.html$/, '');
  if (!clean) return 0;
  return Math.max(0, clean.split('/').length - 1);
}
// صفحة الخطأ تُعرض على أي رابط غلط مهما كان عمقه (مثل /events/nothing)، فروابطها من جذر الموقع دائمًا. ونفس القاعدة للإنجليزية في scripts/make-en.mjs.
const isError = (pathname: string) => /^\/?404(\.html)?\/?$/.test(pathname);
export function prefix(pathname: string): string {
  if (base) return base;
  if (isError(pathname)) return '/';
  const d = depth(pathname);
  return d === 0 ? './' : '../'.repeat(d);
}
/** رابط صفحة: page('', path) للرئيسية، page('about', path) لصفحة من نحن */
export function page(target: string, pathname: string): string {
  // مكان داخل الصفحة (about#vision): الامتداد قبله لا بعده
  const [p, h] = target.split('#'), t = p.replace(/^\/+|\/+$/g, ''), at = h ? '#' + h : '';
  if (base) return base + t + at;
  return prefix(pathname) + (t ? `${t}.html` : 'index.html') + at;
}
/** رابط ملف من مجلد public */
export function asset(file: string, pathname: string): string {
  return prefix(pathname) + file.replace(/^\/+/, '');
}
/** الرابط الكامل لصفحة بعد ربط الدومين: pageUrl('events/x', Astro.site). الرئيسية: pageUrl('', site) */
export function pageUrl(target: string, site: URL | undefined): string {
  return new URL(target.replace(/^\/+|\/+$/g, ''), site).href;
}
export function isCurrent(target: string, pathname: string): boolean {
  const clean = pathname.replace(/^\/+|\/+$/g, '').replace(/\.html$/, '').replace(/^index$/, '');
  const t = target.replace(/^\/+|\/+$/g, '');
  return t === '' ? clean === '' : clean === t || clean.startsWith(t + '/');
}
