// عنوان ثابت لكل مكان في الموقع (aid): تمسكه الملاحظات والأقفال والأسئلة والمسودات، ويبقى نفسه بعد النشر.
//   y:<ملف>#<مسار>      كلام من ملف محتوى (events/x.yaml#title)
//   y:<ملف>#<مسار>~<سطر>  سطر واحد من قيمة متعددة الأسطر (من 0)
//   t:<صفحة>:<قسم>:<بصمة>:<n>  كلام داخل التصميم. البصمة للنص الأصلي قبل أي تعديل، وn ترتيب تكراره داخل القسم (من 0)، فنقل الأقسام ما يغيّره
//   i:<صفحة>:<srcKey>      صورة داخل التصميم · b:<صفحة>:<قسم> قسم كامل · c:<صفحة>:<data-sc> بطاقة (للشكل بس) · p:<صفحة> الصفحة كلها
/** يضم المسافات ويشيل الكشيدة: العنوان المكتوب «أخبـــار» هو نفسه «أخبار» */
export const norm = (s) => String(s ?? '').replace(/\u0640/g, '').replace(/\s+/g, ' ').trim();
/** الكلام بحروفه كلها (1448هـ تبقى 1448هـ)، والمسافات بس تنضم. norm للمقارنة، وهذي للحفظ */
export const words = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
/** عنوان ممطوط للزينة («أخبـــار») بلا المط، وهاء التاريخ تبقى */
export const unstretch = (s) => words(s).replace(/\u0640+(?=[\u0621-\u064a\u064b-\u0652])/g, '');
/** اسم الصورة الثابت: نفسه للأصل وللنسخ المصغّرة (image.jpg وimage.800.webp) ومن أي عمق */
export const srcKey = (s) => String(s ?? '').split(/[?#]/)[0].replace(/^(?:\.{0,2}\/)+/, '').replace(/(?:\.\d+)?\.(?:webp|jpe?g|png)$/i, '');
/** بصمة نص قصيرة (cyrb53)، نفسها في المتصفح وNode والخادم */
export function hash(s) {
  const t = norm(s); let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(16).padStart(14, '0').slice(-12);
}
export const aid = {
  yaml: (file, path, line) => `y:${file}#${path}` + (line === undefined ? '' : `~${line}`),
  text: (page, block, original, n = 0) => `t:${page}:${block}:${hash(original)}:${n}`,
  image: (page, src) => `i:${page}:${srcKey(src)}`,
  block: (page, key) => `b:${page}:${key}`,
  card: (page, key) => `c:${page}:${key}`,
  page: (page) => `p:${page}`,
};
/** يفك aid لأجزائه، أو null لو شكله غلط */
export function parseAid(s) {
  if (typeof s !== 'string' || s.length > 400) return null;
  let m;
  if ((m = s.match(/^y:([a-z]+\/[A-Za-z0-9._-]+\.yaml)#([^~]+)(?:~(\d{1,3}))?$/))) return { k: 'yaml', file: m[1], path: m[2], ...(m[3] !== undefined && { line: +m[3] }) };
  if ((m = s.match(/^t:([a-z0-9/-]+|\*):([\w.-]{1,60}):([0-9a-f]{12}):(\d{1,3})$/))) return { k: 'text', page: m[1], block: m[2], h: m[3], n: +m[4] };
  if ((m = s.match(/^i:([a-z0-9/-]+):(.+)$/))) return { k: 'image', page: m[1], src: m[2] };
  if ((m = s.match(/^b:([a-z0-9/-]+):([\w.-]{1,60})$/))) return { k: 'block', page: m[1], block: m[2] };
  if ((m = s.match(/^c:([a-z0-9/-]+):([\w./-]{1,120}(?:#[\w.]{1,40}(?:\[\d{1,3}\])?(?:\.\w{1,40})?)?|[\w.]{1,40}\[\d{1,3}\])$/))) return { k: 'card', page: m[1], key: m[2] };
  if ((m = s.match(/^p:([a-z0-9/-]+)$/))) return { k: 'page', page: m[1] };
  return null;
}
// مسارات YAML: items[2].title ⇄ ['items', 2, 'title']
// __proto__ وأخواتها ممنوعة: المسار يجي من المتصفح
export const toPath = (s) => (typeof s === 'string' && !/__|constructor|prototype/.test(s) && /^[A-Za-z_]\w*(\[\d{1,3}\]|\.[A-Za-z_]\w*)*$/.test(s) ? s.match(/[A-Za-z_]\w*|\d+/g).map((p) => (/^\d+$/.test(p) ? +p : p)) : null);
export const fromPath = (a) => a.map((p, i) => (typeof p === 'number' ? `[${p}]` : (i ? '.' : '') + p)).join('');
