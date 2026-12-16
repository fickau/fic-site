// يجهّز نسخة المعاينة: نفس مخرجات البناء، مع تحويل الصفحة الرئيسية إلى الشكل اللي تطلبه منصة المعاينة.
import { cpSync, readFileSync, writeFileSync, rmSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
// node scripts/make-preview.mjs [مجلد الإخراج] [عنوان بديل للمعاينة]
const out = process.argv[2] || 'preview';
const altTitle = process.argv[3];
rmSync(out, { recursive: true, force: true });
cpSync('dist', out, { recursive: true });
const html = readFileSync('dist/index.html', 'utf8');
const title = altTitle ? `<title>${altTitle}</title>` : html.match(/<title>[\s\S]*?<\/title>/)[0];
const styles = [...html.matchAll(/<style[^>]*>[\s\S]*?<\/style>/g)].map((m) => m[0]).join('\n');
const body = html.match(/<body[^>]*>([\s\S]*)<\/body>/)[1];
writeFileSync(`${out}/index.html`, `${title}\n<meta name="claude:viewport-fit-sides" content="cover">\n${styles}\n${body}\n`);

// منصة المعاينة لا تستضيف ملفات التقويم (.ics). في المعاينة فقط: الرابط يتحول إلى نص «بعد ربط الدومين»، والملفات تُحذف من نسخة المعاينة.
// على الدومين الحقيقي الملفات تشتغل كما هي من مجلد dist.
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
let swapped = 0, pdfs = 0;
for (const f of walk(out)) {
  if (f.endsWith('.ics')) { rmSync(f); continue; }
  if (!f.endsWith('.html')) continue;
  const src = readFileSync(f, 'utf8');
  const next = src
    .replace(/<a([^>]*?)\shref="[^"]*\.ics"([^>]*)>([^<]*)<\/a>/g, (_, a, b, text) => { swapped++; return `<span${a}${b} style="opacity:.7;cursor:default">${text} (بعد ربط الدومين)</span>`; })
    // ملفات PDF موجودة في الموقع وتفتح على الدومين الحقيقي، لكن منصة المعاينة لا تعرضها داخل إطارها.
    .replace(/<a([^>]*?)\shref="[^"]*\.pdf"([^>]*)>([^<]*)<\/a>/g, (_, a, b, text) => { pdfs++; return `<span${a}${b} style="opacity:.7;cursor:default">${text} (يفتح بعد ربط الدومين)</span>`; });
  if (next !== src) writeFileSync(f, next);
}
// رابط صغير في رئيسية المعاينة يفتح «النسخة الأصلية» (مجلد original/ داخل نفس الرابط، يجهّزه make-original.mjs).
writeFileSync(`${out}/index.html`, readFileSync(`${out}/index.html`, 'utf8') + `<a href="./original/index.html" style="position:fixed;inset-inline-start:12px;bottom:12px;z-index:9999;background:#86C242;color:#0A353E;font:600 13px/1.2 'DIN Next',sans-serif;padding:8px 12px;border-radius:8px;text-decoration:none;box-shadow:0 2px 8px rgba(0,0,0,.25)">مساحة العمل · افتح النسخة الأصلية</a>\n`);
console.log(`preview ready (${swapped} calendar-file links and ${pdfs} PDF links marked)`);
