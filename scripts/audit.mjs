// المراجع الآلي: يفحص كل طلب دمج قبل ما يوصل لعبدالرحمن.
// يشتغل في GitHub Actions بعد `npm run build` (.github/workflows/audit.yml)، ويقدر أي أحد يشغّله على جهازه:
//   npm run build && node scripts/audit.mjs origin/main
// يقارن الفرع بالنسخة الأصلية، ويفحص الأسطر المضافة بس:
//   ✗ أخطاء توقف الطلب: لون من برّا الهوية، خط من برّا الهوية، شي يشبه كلمة مرور أو مفتاح، نص عربي جديد بلا ترجمة، مشاكل البناء والروابط.
//   ! تنبيهات ما توقف: صنف جديد في peak.css ما يبدأ بـ pk-، محتوى «(مثال)» جديد.
// يكتب التقرير في audit-report.md ويطلع برمز 1 لو فيه أخطاء.
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const BASE = process.argv[2] || 'origin/main';
const sh = (c) => execSync(c, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const errors = [], warns = [];

// الأسطر المضافة في كل ملف (بدون مجلدات البناء والصور)
const diff = sh(`git diff --unified=0 ${BASE}...HEAD -- . ':(exclude)package-lock.json' ':(exclude)public' ':(exclude)dist' ':(exclude).claude/skills'`); // السكيلز المضافة من برّا (مثل سكيل الذوق) ما تنفحص بقواعد الهوية
const added = []; let file = null, line = 0;
for (const l of diff.split('\n')) {
  if (l.startsWith('+++ ')) { file = l.slice(6); continue; }
  const h = l.match(/^@@ -\d+(?:,\d+)? \+(\d+)/); if (h) { line = +h[1]; continue; }
  if (l.startsWith('+') && !l.startsWith('+++')) { added.push({ file, line, text: l.slice(1) }); line++; }
}
const styleFile = (f) => /\.(css|astro)$/.test(f || '');
const at = (a) => `\`${a.file}:${a.line}\``;

// ١. الألوان: كل لون hex لازم يكون من ألوان الهوية المعرّفة في global.css
const palette = new Set((readFileSync('src/styles/global.css', 'utf8').match(/#[0-9a-fA-F]{3,8}\b/g) || []).map((c) => c.toLowerCase()));
['#fff', '#ffffff', '#000', '#000000'].forEach((c) => palette.add(c));
for (const a of added) {
  if (!styleFile(a.file) || a.file === 'src/styles/global.css') continue;
  for (const c of a.text.match(/#[0-9a-fA-F]{3,8}\b/g) || []) {
    if (/&#|href=|id=/.test(a.text)) continue;
    if (!palette.has(c.toLowerCase())) errors.push(`لون من برّا الهوية ${c} في ${at(a)}. استخدم متغيرات الهوية مثل var(--green) أو var(--citrus).`);
  }
}

// ٢. الخطوط: من خطوط الهوية بس
const okFont = /var\(--(text|display|latin|mono)\)|DIN Next|Handicrafts|Montserrat|inherit/;
for (const a of added) {
  if (!styleFile(a.file)) continue;
  const m = a.text.match(/font-family\s*:\s*([^;"}]+)/);
  if (m && !okFont.test(m[1])) errors.push(`خط من برّا الهوية «${m[1].trim()}» في ${at(a)}. استخدم var(--text) أو var(--display) أو var(--latin).`);
}

// ٣. أسرار
const secret = /(api[_-]?key|secret|password|passwd|token|private[_-]?key)\s*["']?\s*[:=]\s*["'][^"']{8,}["']|-----BEGIN [A-Z ]*PRIVATE KEY-----|ghp_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9]{20,}/i;
for (const a of added) if (secret.test(a.text)) errors.push(`شي يشبه كلمة مرور أو مفتاح في ${at(a)}. المستودع عام: شيله فورًا.`);

// ٤. الترجمة: نص عربي جديد بلا ترجمة في src/content/i18n/en.json
if (existsSync('dist')) {
  // صفحات عربية فقط (نفس قائمة SKIP في make-en.mjs)، ما تحتاج ترجمة
  const ARONLY = /^src\/(pages\/(newsletter|knowledge|news|albums|behind|story|requests)|content\/(newsletter|articles|news))/;
  let missing = [];
  try { missing = JSON.parse(sh('node scripts/make-en.mjs --missing')); } catch { missing = []; }
  const newText = added.filter((a) => /^src\//.test(a.file) && !a.file.endsWith('en.json') && !ARONLY.test(a.file)).map((a) => a.text).join('\n');
  // النص ناقص الترجمة ويخص هذا الطلب: كل أجزائه (بين أماكن الأرقام {}) موجودة في الأسطر المضافة
  const miss = missing.filter((ar) => { const parts = ar.split('{}').map((s) => s.trim()).filter((s) => s.length > 1); return parts.length && parts.every((p) => newText.includes(p)); });
  for (const ar of miss.slice(0, 30)) errors.push(`نص عربي جديد بلا ترجمة: «${ar}». أضف ترجمته في src/content/i18n/en.json.`);
} else warns.push('ما لقيت مجلد dist، فما فحصت الترجمة. شغّل npm run build قبل الفحص.');

// ٥. البناء والروابط والصور
if (existsSync('dist')) {
  // كل شكل يتفحص لحاله: شكل الفيديو في dist، وكل شكل ثانٍ في مجلده
  const runs = [['شكل الفيديو', 'node scripts/check-site.mjs || true', (l) => !/(luxe|crowd|rise|line|identity)\//.test(l)]];
  if (existsSync('dist/video')) runs.push(['شكل الفيديو', 'DIST_DIR=dist/video node scripts/check-site.mjs || true', () => true]);
  if (existsSync('dist/note')) runs.push(['شكل الورقة', 'DIST_DIR=dist/note node scripts/check-site.mjs || true', () => true]);
  if (existsSync('dist/luxe')) runs.push(['شكل فخم', 'DIST_DIR=dist/luxe node scripts/check-site.mjs || true', () => true]);
  if (existsSync('dist/city')) runs.push(['شكل الحي', 'DIST_DIR=dist/city node scripts/check-site.mjs || true', () => true]);
  if (existsSync('dist/crowd')) runs.push(['شكل الحشد', 'DIST_DIR=dist/crowd node scripts/check-site.mjs || true', () => true]);
  if (existsSync('dist/rise')) runs.push(['شكل السهم', 'DIST_DIR=dist/rise node scripts/check-site.mjs || true', () => true]);
  if (existsSync('dist/game')) runs.push(['شكل اللعبة', 'DIST_DIR=dist/game node scripts/check-site.mjs || true', () => true]);
  for (const d of ['plus', 'plus-video', 'plus-note', 'plus-luxe']) if (existsSync(`dist/${d}`)) runs.push([`الأفكار الإبداعية (${d})`, `DIST_DIR=dist/${d} node scripts/check-site.mjs || true`, () => true]);
  if (existsSync('dist/line')) runs.push(['شكل الخط', 'DIST_DIR=dist/line node scripts/check-site.mjs || true', () => true]);
  if (existsSync('dist/mint')) runs.push(['شكل النقش', 'DIST_DIR=dist/mint node scripts/check-site.mjs || true', () => true]);
  if (existsSync('dist/identity')) runs.push(['شكل الهوية', 'DIST_DIR=dist/identity node scripts/check-site.mjs || true', () => true]);
  for (const [name, cmd, keep] of runs) {
    const probs = sh(cmd).split('\n').filter((l) => l.includes('✗') && keep(l));
    for (const p of probs.slice(0, 20)) errors.push(`فحص ${name}: ${p.replace('✗', '').trim()}`);
  }
}

// تنبيهات
const basePeak = (() => { try { return sh(`git show ${BASE}:src/styles/peak.css`); } catch { return ''; } })();
// الصنف المستخدم أصلًا في أي مكان بالموقع مو جديد
const seen = new Set();
const known = (c) => { if (seen.has(c) || basePeak.includes('.' + c)) return true; seen.add(c); try { sh(`git grep -qwF -- '${c}' ${BASE} -- src`); return true; } catch { return false; } };
for (const a of added) {
  if (a.file === 'src/styles/peak.css') {
    for (const m of a.text.matchAll(/(^|[\s,>+~(])\.([a-zA-Z][\w-]*)/g)) {
      const cls = m[2];
      if (!cls.startsWith('pk-') && !known(cls)) warns.push(`صنف جديد \`.${cls}\` في peak.css ما يبدأ بـ pk- (${at(a)}). ممكن يتعارض مع أصناف قديمة.`);
    }
  }
  if (/^src\/content\//.test(a.file || '') && a.text.includes('(مثال)')) warns.push(`محتوى تجريبي «(مثال)» جديد في ${at(a)}. يتبدّل بالحقيقي قبل الإطلاق.`);
}

const uniq = (xs) => [...new Set(xs)];
const E = uniq(errors), W = uniq(warns);
const report = [
  '<!-- fic-audit -->',
  E.length ? `## ✗ المراجع الآلي: ${E.length} شي لازم يتصلّح` : '## ✓ المراجع الآلي: كل شي سليم',
  '',
  E.length ? E.map((e) => `- ✗ ${e}`).join('\n') : 'الهوية والخطوط والترجمة والروابط سليمة، وما فيه أسرار.',
  W.length ? `\n### تنبيهات (ما توقف الطلب)\n${W.map((w) => `- ! ${w}`).join('\n')}` : '',
  '',
  E.length ? '> اكتب لأداة الذكاء حقتك: «صلّح ملاحظات المراجع الآلي في طلب الدمج» وارفع.' : '',
].join('\n');
writeFileSync('audit-report.md', report);
console.log(report);
process.exit(E.length ? 1 : 0);
