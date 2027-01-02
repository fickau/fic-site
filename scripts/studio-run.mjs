// خطوات النشر من صفحة الشغل داخل GitHub Actions (.github/workflows/studio.yml): fetch ثم build ثم push.
// رقم الدفعة ومحتواها ينقرون من ملف الحدث والـblob، وما يدخل منها شي في أمر shell. والمفتاح ما يوصل لخطوة البناء.
// النتيجة وسم: studio/<الدفعة> على commit جاهز أبوه main، أو studio-fail/<الدفعة> على commit فاضي رسالته السبب. main ما ينلمس هنا أبدًا.
// السجل عام: ما ينطبع فيه كلام التعديلات.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { DEPTS } from '../src/lib/studio-depts.js';
import { apply } from './studio-apply.mjs';
import { readPages, PAGES_JSON } from './studio-lib.mjs';

const DIR = join(process.env.RUNNER_TEMP || '/tmp', 'studio'), F = (n) => join(DIR, n), step = process.argv[2];
const git = (...a) => execFileSync('git', ['-c', 'user.name=fic-studio', '-c', 'user.email=studio@users.noreply.github.com', ...a], { encoding: 'utf8', maxBuffer: 1 << 26 }).trim();
const fail = (why) => { writeFileSync(F('why'), why.slice(0, 1500)); console.log('studio: ما نزلت الدفعة'); process.exit(1); };
const WHY = { changed: 'المكان تغيّر في الموقع قبل ما يوصل تعديلك. شوف الجديد وعدّل عليه.', link: 'الرابط ما يفتح من الموقع. لازم يبدأ بـ https أو يكون صفحة موجودة.', image: 'الصورة ما انقرت. ارفعها مرة ثانية.', empty: 'فيه خانة مطلوبة فاضية.', long: 'الكلام أطول أو أقصر من المسموح هنا.', schema: 'القيمة ما تناسب هالخانة.', date: 'التاريخ مو مكتوب صح.', perm: 'هذا المكان ما يتعدل من هنا.' };
const batchId = () => { const b = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8')).client_payload ?? {}; if (!/^j[0-9a-f]{16}$/.test(b.batch) || !/^[0-9a-f]{40}$/.test(b.blob)) throw new Error('حدث شكله غلط'); return b; };

if (step === 'fetch') {
  const { batch, blob } = batchId(); mkdirSync(F('img'), { recursive: true });
  const get = async (sha, max) => { const r = await fetch(`${process.env.GITHUB_API_URL}/repos/${process.env.GITHUB_REPOSITORY}/git/blobs/${sha}`, { headers: { authorization: `Bearer ${process.env.GH_TOKEN}`, accept: 'application/vnd.github.raw+json' } }); if (!r.ok) throw new Error(`blob ${r.status}`); const b = Buffer.from(await r.arrayBuffer()); if (b.length > max) throw new Error('blob كبير'); return b; };
  const data = JSON.parse((await get(blob, 4e6)).toString('utf8')); if (data.batch !== batch) throw new Error('الدفعة غير رقمها');
  const images = Object.entries(data.images ?? {}); if (images.length > 30) throw new Error('صور كثيرة');
  for (const [id, x] of images) if (/^[0-9a-f]{32}$/.test(id) && /^[0-9a-f]{40}$/.test(x?.blob)) writeFileSync(F(`img/${id}`), await get(x.blob, 2e6));
  writeFileSync(F('batch.json'), JSON.stringify(data)); console.log(`studio: ${data.edits?.length ?? 0} تعديل و${images.length} صورة`);
}

if (step === 'build') {
  const data = JSON.parse(readFileSync(F('batch.json'), 'utf8')), r = await apply(data, F('img')), skip = new Set(r.skipped);
  console.log(`studio: انطبق ${r.applied}، وانترك ${skip.size}`);
  if (!r.applied) { // ولا واحد انطبق: لو هو تعديل واحد نقول سببه، ولو أكثر ترجع كلها لأصحابها بلا ما يتقسم الشغل
    if (data.edits.length === 1) fail(WHY[Object.values(r.why)[0]] ?? WHY.changed);
    const P = readPages(); P._done = [...(P._done ?? []), data.batch].slice(-50); writeFileSync(PAGES_JSON, JSON.stringify(P, null, 1) + '\n');
  }
  const say = () => `تعديل من صفحة الشغل: ${DEPTS[data.dept].name}` + (skip.size ? `\n\nskipped: ${[...skip].join(' ')}` : '');
  const paths = ['src/content', 'public/images/studio'].filter((p) => existsSync(p)); git('add', '--', ...paths); git('commit', '-q', '-m', say());
  // الناتج في ملف مو في السجل، وعند الفشل تطلع أسطره بلا الكلام العربي
  const run = (file, ...a) => { try { return [true, execFileSync(file, a, { encoding: 'utf8', maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, STUDIO: '1' } })]; } catch (e) { return [false, `${e.stdout ?? ''}${e.stderr ?? ''}`]; } };
  const [built, log] = run('npm', 'run', 'build'); if (!built) { console.log(log.split('\n').slice(-25).join('\n').replace(/[\u0600-\u06FF][\u0600-\u06FF\s]*/g, '… ')); fail('الموقع ما انبنى بعد هالتعديل. جرّبه مرة ثانية، ولو رجع نفس الشي غيّر التعديل.'); }
  const [fine] = run('node', 'scripts/audit.mjs', 'origin/main'); if (!fine) fail('الفحص وقف التعديل:\n' + [...readFileSync('audit-report.md', 'utf8').matchAll(/^- ✗ (.+)$/gm)].slice(0, 5).map((m) => '- ' + m[1].replace(/^فحص الموقع: /, '')).join('\n'));
  // كلام في التصميم انشال من الموقع قبل ما يوصل تعديله: يرجع لصاحبه
  const lost = new Set(JSON.parse(readFileSync('dist/studio-map.json', 'utf8')).lost ?? []); for (const e of data.edits) if (lost.has(e.aid)) skip.add(e.id);
  git('commit', '-q', '--amend', '-m', say()); writeFileSync(F('ok'), git('rev-parse', 'HEAD')); console.log('studio: جاهزة');
}

if (step === 'push') {
  const { batch } = batchId(), ok = existsSync(F('ok')) && readFileSync(F('ok'), 'utf8').trim();
  const sha = ok || git('commit-tree', 'origin/main^{tree}', '-p', 'origin/main', '-m', existsSync(F('why')) ? readFileSync(F('why'), 'utf8') : 'صار عطل وما كمل النشر. انشرها مرة ثانية.');
  const auth = process.env.GH_TOKEN ? ['-c', `http.extraheader=AUTHORIZATION: basic ${Buffer.from('x-access-token:' + process.env.GH_TOKEN).toString('base64')}`] : [];
  try { git(...auth, 'push', '-q', `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}`, `${sha}:refs/tags/${ok ? 'studio' : 'studio-fail'}/${batch}`); } catch { console.log('studio: الوسم ما ارتفع'); process.exit(1); } // رسالة الخطأ فيها أمر git كامل ومعه المفتاح
  console.log(`studio: ${ok ? 'وصلت' : 'رجعت'} ${batch}`);
}
