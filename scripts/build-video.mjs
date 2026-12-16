// يبني نسخة كاملة من الموقع بـ«شكل الفيديو» (modern) ويحطها في dist/video،
// عشان نقارن الشكلين المعتمدين في نفس الرابط: الشكل 4 على الجذر، وشكل الفيديو تحت /video.
// يشتغل آخر `npm run build` بعد بناء النسخة الأساسية. ينشال قبل الإطلاق مع شريط «نسخة أولية».
import { execSync } from 'node:child_process';
import { cpSync, rmSync } from 'node:fs';

const OUT = 'dist-video';
const env = { ...process.env, SITE_LOOK: 'modern', DIST_DIR: OUT };
const run = (cmd) => execSync(cmd, { stdio: 'inherit', env });

rmSync(OUT, { recursive: true, force: true });
run('npx astro build');
run('node scripts/make-en.mjs');
run('node scripts/make-images.mjs');
run('node scripts/make-share.mjs');
run('node scripts/check-site.mjs');

rmSync('dist/video', { recursive: true, force: true });
cpSync(OUT, 'dist/video', { recursive: true });
rmSync(OUT, { recursive: true, force: true });
console.log('video: نسخة «شكل الفيديو» جاهزة في dist/video');
