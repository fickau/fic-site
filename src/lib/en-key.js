// مفتاح الترجمة في src/content/i18n/en.json: الأرقام والتواريخ والأوقات مكانها {} في العربي، و{1} و{2} بترتيبها في الإنجليزي.
// مصدر واحد لـ make-en.mjs وصفحة الشغل (السكربتات والمتصفح)، فالتعديل يلقى ترجمته بنفس القاعدة اللي تبني الصفحة الإنجليزية.
export const AR = /[\u0600-\u06FF]/;
export const MONTHS = { يناير: 'January', فبراير: 'February', مارس: 'March', أبريل: 'April', مايو: 'May', يونيو: 'June', يوليو: 'July', أغسطس: 'August', سبتمبر: 'September', أكتوبر: 'October', نوفمبر: 'November', ديسمبر: 'December' };
const MON = Object.keys(MONTHS).join('|');
const DATE = new RegExp(`(\\d{1,2}) (${MON}) (\\d{4})`, 'g');
export const normEn = (s) => s.replace(/\s+/g, ' ').trim();
/** النص العربي ← { key, vals }. vals: اللي انشال من الأرقام والتواريخ، بالإنجليزي وبترتيبه */
export function enKey(raw) {
  const vals = [];
  const key = normEn(raw)
    .replace(DATE, (_, d, m, y) => { vals.push(`${d} ${MONTHS[m]} ${y}`); return '{}'; })
    .replace(/(\d{1,2}:\d{2}(?: [–-] \d{1,2}:\d{2})?) (مساءً|صباحًا)/g, (_, t, p) => { vals.push(`${t} ${p === 'مساءً' ? 'PM' : 'AM'}`); return '{}'; })
    .replace(/[+\-−]?\d[\d,.]*%?/g, (n) => { vals.push(n); return '{}'; });
  return { key, vals };
}
/** الترجمة المحفوظة ← النص الإنجليزي كما يظهر */
export const enFill = (en, vals) => en.replace(/\{(\d+)\}/g, (_, i) => vals[i - 1] ?? '');
/** إنجليزي كتبه العضو بأرقامه ← صيغة الملف ({1} مكان كل رقم له مقابل في العربي) */
export function enBack(text, vals) {
  let out = normEn(text).replace(/[{}]/g, '');
  const slots = [];
  vals.forEach((v, i) => { const at = out.search(new RegExp(`(?<![\\d.,\\uE000])${v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\d\\uE001])`)); if (at >= 0) { slots.push(i + 1); out = out.slice(0, at) + `\uE000${i + 1}\uE001` + out.slice(at + v.length); } });
  return out.replace(/\uE000(\d+)\uE001/g, '{$1}');
}
/** أرقام يحتاجها الإنجليزي وما هي في العربي الجديد: ترجمته القديمة ما تصلح له */
export const enFits = (en, vals) => [...en.matchAll(/\{(\d+)\}/g)].every((m) => +m[1] <= vals.length);
