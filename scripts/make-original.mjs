// يجهّز «النسخة الأصلية» داخل نفس رابط المعاينة العام، تحت مجلد original/.
// الاستعمال: node scripts/make-original.mjs [مجلد المعاينة] [مجلد الإخراج]
// المعاينة نفسها (مساحة العمل) تُبنى بـ make-preview.mjs، وهذا السكربت ينسخها كما هي لـ original/
// ويضيف شارة صغيرة «النسخة الأصلية» ورابط للرجوع لمساحة العمل. يُشغَّل فقط لما عضو يكتب «اعتمد».
import { cpSync, readFileSync, writeFileSync, rmSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const src = process.argv[2] || 'preview-new';
const out = process.argv[3] || 'preview-original';
rmSync(out, { recursive: true, force: true });
cpSync(src, join(out, 'original'), { recursive: true });

// الصفحة الرئيسية في المعاينة مختصرة لشكل منصة المعاينة؛ داخل original/ نرجّعها صفحة كاملة من dist.
const full = readFileSync('dist/index.html', 'utf8')
  .replace(/<a([^>]*?)\shref="[^"]*\.ics"([^>]*)>([^<]*)<\/a>/g, (_, a, b, t) => `<span${a}${b} style="opacity:.7;cursor:default">${t} (بعد ربط الدومين)</span>`)
  .replace(/<a([^>]*?)\shref="[^"]*\.pdf"([^>]*)>([^<]*)<\/a>/g, (_, a, b, t) => `<span${a}${b} style="opacity:.7;cursor:default">${t} (يفتح بعد ربط الدومين)</span>`);
writeFileSync(join(out, 'original', 'index.html'), full);

const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
let n = 0;
for (const f of walk(join(out, 'original'))) {
  if (!f.endsWith('.html')) continue;
  const depth = f.split('/').length - out.split('/').length - 2; // عمق الملف داخل original/
  const back = '../'.repeat(depth + 1) + 'index.html';
  const badge = `<a href="${back}" style="position:fixed;inset-inline-start:12px;bottom:12px;z-index:9999;background:#055934;color:#fff;font:600 13px/1.2 'DIN Next',sans-serif;padding:8px 12px;border-radius:8px;text-decoration:none;box-shadow:0 2px 8px rgba(0,0,0,.25)">النسخة الأصلية · ارجع لمساحة العمل</a>`;
  const html = readFileSync(f, 'utf8');
  const next = html.includes('</body>') ? html.replace('</body>', `${badge}</body>`) : html + badge;
  writeFileSync(f, next); n++;
}
console.log(`original ready in ${out}/original (${n} pages)`);
