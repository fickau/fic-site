// تظليل العبارات الأساسية في قصة التأسيس (storyMarks)، لـ«من نحن» وصفحة القصة.
// الحرف الملتصق بالعبارة يدخل معها: «بالأستاذ» كلمة واحدة موصولة، والتظليل يشملها (ملاحظة حازم). لو بقيت الباء برّا الوسم انفصلت عن الألف.
const AR = '[\\u0621-\\u064A\\u064B-\\u0652]*';
const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const re = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const markText = (text: string, marks: string[] = []) =>
  marks.reduce((h, m) => h.replace(new RegExp(AR + re(esc(m)) + AR, 'g'), (w) => `<mark>${w}</mark>`), esc(text));
