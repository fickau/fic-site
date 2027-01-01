// تصغير الصور تلقائيًا بعد البناء. المحرر يرفع الصورة كما هي (حتى لو من الجوال بحجم كبير)، وهذا السكربت:
// 1) يصنع منها نسخًا بصيغة WebP بعدة مقاسات (480، 800، 1200، 1600 بكسل عرضًا) بجانب الأصل في dist،
// 2) يعدّل وسم الصورة في كل صفحة ليختار المتصفح المقاس المناسب للشاشة (srcset)،
// 3) ويجعل رابط التكبير (نافذة الصور) يفتح نسخة لا تتجاوز 1600 بكسل بدل الملف الأصلي.
// 4) والصورة داخل رسم SVG (<image href> في مشهد «قصة التأسيس») تأخذ نسخة واحدة، 480 بكسل، لأن SVG ما فيه srcset.
// الملف الأصلي يبقى في مكانه (تستخدمه صورة المشاركة وقوقل). ملفات SVG لا تُمسّ، والصورة التي لا يصغر حجمها تُترك كما هي.
// صورة لا تريدها أن تتغيّر: أضف data-raw إلى وسمها.
import { readFileSync, writeFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname, resolve, extname, basename } from 'node:path';
import sharp from 'sharp';

const DIST = process.env.DIST_DIR || 'dist', WIDTHS = [480, 800, 1200, 1600], SIZES = '(min-width: 900px) 50vw, 100vw';
const SITE = process.env.SITE_URL, BASE = SITE ? new URL(SITE).pathname.replace(/\/?$/, '/') : null;
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
const unesc = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"');
const attr = (tag, name) => { const m = tag.match(new RegExp(`\\s${name}="([^"]*)"`)); return m ? unesc(m[1]) : null; };
const local = (u) => u && !/^([a-z][a-z0-9+.-]*:|#|\/\/)/i.test(u);
const locate = (u, file) => (BASE && u.startsWith(BASE) ? join(DIST, u.slice(BASE.length)) : u.startsWith('/') ? resolve(DIST, u.slice(1)) : resolve(dirname(file), u));

// نسخ كل صورة تُصنع مرة واحدة مهما تكرر ظهورها في الصفحات
const cache = new Map();
let made = 0, saved = 0;
async function variants(file) {
  if (cache.has(file)) return cache.get(file);
  let out = [];
  try {
    const size = statSync(file).size, meta = await sharp(file).metadata();
    // صور الجوال قد تكون مخزّنة مقلوبة مع علامة اتجاه (EXIF): العرض الحقيقي هو الارتفاع المخزّن
    const full = (meta.orientation ?? 1) >= 5 ? meta.height : meta.width;
    const png = meta.format === 'png', top = Math.min(full, 1600);
    // الصور الصغيرة (شعارات): نسخة بالمقاس الكامل، ومعها نسختان أصغر إذا كان العرض 300 بكسل فأكثر (تُعرض غالبًا أصغر من مقاسها)
    const widths = full >= 700 ? [...WIDTHS.filter((w) => w < top * 0.92), top] : full >= 300 ? [Math.round(full / 2), Math.round(full * 0.75), full] : [full];
    for (const w of widths) {
      const name = `${basename(file, extname(file))}.${w}.webp`, target = join(dirname(file), name);
      const buf = await sharp(file).rotate().resize({ width: w, withoutEnlargement: true }).webp(png ? { quality: 92, alphaQuality: 100, smartSubsample: true, effort: 6 } : { quality: 76, effort: 5 }).toBuffer();
      // النسخة بالمقاس الكامل لا تُعتمد إلا إذا صغرت فعلًا عن الأصل (الشعارات PNG تُحفظ بجودة عالية جدًا)
      if (w === full && buf.length > size * 0.9) continue;
      writeFileSync(target, buf); made++;
      out.push({ w, name, bytes: buf.length });
    }
    if (out.length) saved += Math.max(0, size - out[out.length - 1].bytes);
  } catch (e) { out = []; }
  cache.set(file, out);
  return out;
}

let pages = 0, tags = 0;
for (const file of walk(DIST).filter((f) => f.endsWith('.html'))) {
  const html = readFileSync(file, 'utf8');
  const jobs = [...html.matchAll(/<img\b[^>]*>|<image\b[^>]*>|<a\b[^>]*\sdata-lb="[^"]*"[^>]*>/g)].map((m) => m[0]);
  const swap = new Map();
  for (const tag of new Set(jobs)) {
    const isSvg = tag.startsWith('<image'), isImg = tag.startsWith('<img'), key = isImg ? 'src' : 'href', u = attr(tag, key);
    if (!local(u) || /\sdata-raw\b/.test(tag) || !/\.(jpe?g|png)$/i.test(u) || /\ssrcset=/.test(tag)) continue;
    const src = locate(decodeURI(u), file);
    if (!existsSync(src)) continue;
    const v = await variants(src);
    if (!v.length) continue;
    const url = (name) => u.replace(/[^/]+$/, name), best = (isSvg && v.find((x) => x.w >= 480)) || v[v.length - 1];
    let next = tag.replace(`${key}="${u.replace(/&/g, '&amp;')}"`, `${key}="${url(best.name)}"`);
    // الصور الصغيرة تُضاف لها المقاسات فقط إذا ذكر الوسم عرضها على الشاشة (sizes)، وإلا تأخذ النسخة الكاملة
    const small = best.w < 700, hasSizes = /\ssizes=/.test(tag);
    if (isImg && v.length > 1 && (!small || hasSizes)) next = next.replace(/^<img/, `<img srcset="${v.map((x) => `${url(x.name)} ${x.w}w`).join(', ')}"${hasSizes ? '' : ` sizes="${SIZES}"`}`);
    if (next !== tag) { swap.set(tag, next); tags++; }
  }
  if (!swap.size) continue;
  let res = html;
  for (const [a, b] of swap) res = res.split(a).join(b);
  writeFileSync(file, res); pages++;
}
console.log(`images: ${made} smaller copies written, ${tags} image tags updated in ${pages} pages` + (saved ? ` (largest copies save ${Math.round(saved / 1024)} KB against the originals)` : ''));
