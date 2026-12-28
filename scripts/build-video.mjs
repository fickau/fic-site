// يبني نسخة كاملة من الموقع لكل شكل من الأشكال الستة المعتمدة، في نفس الرابط:
// شكل الفيديو (modern) على الجذر، و«فخم» تحت /luxe، و«الحشد» تحت /crowd، و«السهم» تحت /rise، و«الخط» تحت /line، و«الهوية» تحت /identity.
// يشتغل آخر `npm run build` بعد بناء النسخة الأساسية. ينشال قبل الإطلاق مع شريط «نسخة أولية».
import { execSync } from 'node:child_process';
import { cpSync, rmSync } from 'node:fs';

const VARIANTS = [
  { look: 'luxe', dir: 'luxe', name: 'فخم' },
  { look: 'crowd', dir: 'crowd', name: 'الحشد' },
  { look: 'rise', dir: 'rise', name: 'السهم' },
  { look: 'line', dir: 'line', name: 'الخط' },
  { look: 'brand', dir: 'identity', name: 'الهوية' },
  { look: 'duo', dir: 'duo', name: 'الفيديو × فخم' },
  { look: 'all', dir: 'all', name: 'الدمج الكلي' },
];
for (const v of VARIANTS) {
  const OUT = `dist-${v.dir}`;
  const env = { ...process.env, SITE_LOOK: v.look, DIST_DIR: OUT, SITE_IDEAS: v.ideas ? '1' : '' };
  const run = (cmd) => execSync(cmd, { stdio: 'inherit', env });
  rmSync(OUT, { recursive: true, force: true });
  run('npx astro build');
  for (const s of ['make-en', 'make-images', 'make-share', 'check-site']) run(`node scripts/${s}.mjs`);
  rmSync(`dist/${v.dir}`, { recursive: true, force: true });
  cpSync(OUT, `dist/${v.dir}`, { recursive: true });
  rmSync(`dist/${v.dir}/_redirects`, { force: true }); // التحويلات تُقرأ من جذر الموقع فقط
  rmSync(OUT, { recursive: true, force: true });
  console.log(`${v.dir}: نسخة «${v.name}» جاهزة في dist/${v.dir}`);
}
