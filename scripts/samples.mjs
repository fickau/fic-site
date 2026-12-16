// محتوى تجريبي معلَّم «(مثال)» لعرض شكل الأقسام في المعاينة فقط.
// node scripts/samples.mjs on   يضيفه   |   node scripts/samples.mjs off   يحذفه ويرجّع الإعدادات الحقيقية
import { cpSync, rmSync, readdirSync, existsSync, copyFileSync } from 'node:fs';
const on = process.argv[2] === 'on';
for (const dir of ['events', 'articles', 'programs', 'partners']) {
  for (const f of readdirSync(`src/content/${dir}`)) if (f.startsWith('zz-sample-')) rmSync(`src/content/${dir}/${f}`);
  if (on && existsSync(`samples/${dir}`)) cpSync(`samples/${dir}`, `src/content/${dir}`, { recursive: true });
}
if (on) { if (!existsSync('samples/site.real.yaml')) copyFileSync('src/content/site/index.yaml', 'samples/site.real.yaml'); copyFileSync('samples/site/index.yaml', 'src/content/site/index.yaml'); }
else if (existsSync('samples/site.real.yaml')) { copyFileSync('samples/site.real.yaml', 'src/content/site/index.yaml'); rmSync('samples/site.real.yaml'); }
console.log(on ? 'samples on' : 'samples off');
