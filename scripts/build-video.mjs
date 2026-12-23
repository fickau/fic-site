// يبني نسخة كاملة من الموقع لكل شكل نقارنه مع الشكل 4، في نفس الرابط:
// الشكل 4 على الجذر، وشكل الفيديو (modern) تحت /video، والشكل الثالث «الورقة» (note) تحت /note، والرابع «فخم» (luxe) تحت /luxe، و«الحي» (city) تحت /city، و«الحشد» (crowd) تحت /crowd، و«السهم» (rise) تحت /rise، و«اللعبة» (game) تحت /game، و«الخط» (line) تحت /line، و«الهوية» (brand) تحت /brand.
// يشتغل آخر `npm run build` بعد بناء النسخة الأساسية. ينشال قبل الإطلاق مع شريط «نسخة أولية».
import { execSync } from 'node:child_process';
import { cpSync, existsSync, rmSync } from 'node:fs';

const VARIANTS = [
  { look: 'modern', dir: 'video', name: 'شكل الفيديو' },
  { look: 'note', dir: 'note', name: 'الورقة' },
  { look: 'luxe', dir: 'luxe', name: 'فخم' },
  // «مع الأفكار الإبداعية»: نفس الأشكال الأربعة ومعها الأفكار الجديدة (ideasOn في src/lib/looks.ts)
  { look: 'peak', dir: 'plus', name: 'قمة داكنة مع الأفكار', ideas: true },
  { look: 'modern', dir: 'plus-video', name: 'شكل الفيديو مع الأفكار', ideas: true },
  { look: 'note', dir: 'plus-note', name: 'الورقة مع الأفكار', ideas: true },
  { look: 'luxe', dir: 'plus-luxe', name: 'فخم مع الأفكار', ideas: true },
  { look: 'city', dir: 'city', name: 'الحي' },
  { look: 'crowd', dir: 'crowd', name: 'الحشد' },
  { look: 'rise', dir: 'rise', name: 'السهم' },
  { look: 'game', dir: 'game', name: 'اللعبة' },
  { look: 'line', dir: 'line', name: 'الخط' },
  { look: 'brand', dir: 'brand', name: 'الهوية' },
];
for (const v of VARIANTS) {
  const OUT = `dist-${v.dir}`;
  const env = { ...process.env, SITE_LOOK: v.look, DIST_DIR: OUT, SITE_IDEAS: v.ideas ? '1' : '' };
  const run = (cmd) => execSync(cmd, { stdio: 'inherit', env });
  rmSync(OUT, { recursive: true, force: true });
  run('npx astro build');
  for (const s of ['make-en', 'make-images', 'make-share', 'check-site']) run(`node scripts/${s}.mjs`);
  // «الهوية» تحت /brand، وهو نفسه مجلد شعارات النادي في public/brand: ننسخ فوقه وما نمسحه
  if (!existsSync(`public/${v.dir}`)) rmSync(`dist/${v.dir}`, { recursive: true, force: true });
  cpSync(OUT, `dist/${v.dir}`, { recursive: true });
  rmSync(OUT, { recursive: true, force: true });
  console.log(`${v.dir}: نسخة «${v.name}» جاهزة في dist/${v.dir}`);
}
