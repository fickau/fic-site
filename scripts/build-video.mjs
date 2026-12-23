// يبني نسخة كاملة من الموقع لكل شكل نقارنه مع الشكل 4، في نفس الرابط:
// الشكل 4 على الجذر، وشكل الفيديو (modern) تحت /video، والشكل الثالث «الورقة» (note) تحت /note، والرابع «فخم» (luxe) تحت /luxe، والسابع «البستان» (grove) تحت /grove.
// يشتغل آخر `npm run build` بعد بناء النسخة الأساسية. ينشال قبل الإطلاق مع شريط «نسخة أولية».
import { execSync } from 'node:child_process';
import { cpSync, rmSync } from 'node:fs';

const VARIANTS = [
  { look: 'modern', dir: 'video', name: 'شكل الفيديو' },
  { look: 'note', dir: 'note', name: 'الورقة' },
  { look: 'luxe', dir: 'luxe', name: 'فخم' },
  { look: 'grove', dir: 'grove', name: 'البستان' },
];
for (const v of VARIANTS) {
  const OUT = `dist-${v.dir}`;
  const env = { ...process.env, SITE_LOOK: v.look, DIST_DIR: OUT };
  const run = (cmd) => execSync(cmd, { stdio: 'inherit', env });
  rmSync(OUT, { recursive: true, force: true });
  run('npx astro build');
  for (const s of ['make-en', 'make-images', 'make-share', 'check-site']) run(`node scripts/${s}.mjs`);
  rmSync(`dist/${v.dir}`, { recursive: true, force: true });
  cpSync(OUT, `dist/${v.dir}`, { recursive: true });
  rmSync(OUT, { recursive: true, force: true });
  console.log(`${v.dir}: نسخة «${v.name}» جاهزة في dist/${v.dir}`);
}
