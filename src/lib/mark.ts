// تظليل العبارات الأساسية في قصة التأسيس (storyMarks)، لـ«من نحن» وصفحة القصة.
// الحرف الملتصق بالعبارة («بـ» في «بالأستاذ») يدخل معها في التظليل، وبينه وبين الكلمة كشيدة ظاهرة (طلب حازم: «كيف تنربط؟ نضيف هذي الطويلة»).
// الكشيدة للعين فقط، مثل عناوين الصفحات: النص الحقيقي يبقى «بالأستاذ» بلا كشيدة وبلا لون فوقها، فيقرأه قارئ الشاشة ويتحدد وينسخ وينلقى في البحث. التنسيق ‎.mk-w في global.css.
const AR = '\\u0621-\\u064A\\u064B-\\u0652', KASHIDA = '\u0640\u0640\u0640\u0640';
// العبارة تدخل داخل data-k="…"، فعلامة " تنهرب مع غيرها: بدونها كلام المحرر يصير خاصية في الوسم
const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const re = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const markText = (text: string, marks: string[] = []) =>
  marks.reduce((h, m) => h.replace(new RegExp(`([${AR}]*)(${re(esc(m))})`, 'g'), (_, pre: string, phrase: string) => {
    if (!pre) return `<mark>${phrase}</mark>`;
    const [word, ...rest] = phrase.split(' ');
    return `<mark><span class="mk-w" data-k="${pre}${KASHIDA}${word}"><span>${pre}${word}</span></span>${rest.length ? ' ' + rest.join(' ') : ''}</mark>`;
  }), esc(text));
