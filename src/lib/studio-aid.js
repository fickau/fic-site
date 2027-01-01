// عنوان ثابت لكل مكان في الموقع (aid): تمسكه الملاحظات والأقفال والأسئلة والمسودات، ويبقى نفسه بعد النشر.
//   y:<ملف>#<مسار>      كلام من ملف محتوى (events/x.yaml#title)
//   t:<صفحة>:<بصمة>:<n>  كلام داخل التصميم. البصمة للنص الأصلي قبل أي تعديل، وn ترتيب تكراره في الصفحة (من 0)
//   i:<صفحة>:<src>      صورة داخل التصميم · b:<صفحة>:<قسم> قسم كامل · p:<صفحة> الصفحة كلها
export const norm = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
/** بصمة نص قصيرة (cyrb53)، نفسها في المتصفح وNode والخادم */
export function hash(s) {
  const t = norm(s); let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(16).padStart(14, '0').slice(-12);
}
export const aid = {
  yaml: (file, path) => `y:${file}#${path}`,
  text: (page, original, n = 0) => `t:${page}:${hash(original)}:${n}`,
  image: (page, src) => `i:${page}:${src}`,
  block: (page, key) => `b:${page}:${key}`,
  page: (page) => `p:${page}`,
};
/** يفك aid لأجزائه، أو null لو شكله غلط */
export function parseAid(s) {
  if (typeof s !== 'string' || s.length > 400) return null;
  let m;
  if ((m = s.match(/^y:([a-z]+\/[A-Za-z0-9._-]+\.yaml)#(.+)$/))) return { k: 'yaml', file: m[1], path: m[2] };
  if ((m = s.match(/^t:([a-z0-9/-]+):([0-9a-f]{12}):(\d{1,3})$/))) return { k: 'text', page: m[1], h: m[2], n: +m[3] };
  if ((m = s.match(/^i:([a-z0-9/-]+):(.+)$/))) return { k: 'image', page: m[1], src: m[2] };
  if ((m = s.match(/^b:([a-z0-9/-]+):([\w:.-]{1,60})$/))) return { k: 'block', page: m[1], block: m[2] };
  if ((m = s.match(/^p:([a-z0-9/-]+)$/))) return { k: 'page', page: m[1] };
  return null;
}
// مسارات YAML: items[2].title ⇄ ['items', 2, 'title']
// __proto__ وأخواتها ممنوعة: المسار يجي من المتصفح
export const toPath = (s) => (typeof s === 'string' && !/__|constructor|prototype/.test(s) && /^[A-Za-z_]\w*(\[\d{1,3}\]|\.[A-Za-z_]\w*)*$/.test(s) ? s.match(/[A-Za-z_]\w*|\d+/g).map((p) => (/^\d+$/.test(p) ? +p : p)) : null);
export const fromPath = (a) => a.map((p, i) => (typeof p === 'number' ? `[${p}]` : (i ? '.' : '') + p)).join('');
