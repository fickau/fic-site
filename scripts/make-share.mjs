// صور المشاركة (اللي تظهر مع الرابط في واتساب و X ولينكدإن): صورة لكل صفحة تُولَّد تلقائيًا بعد البناء.
// فيها عنوان الصفحة، سطر صغير فوقه (مثل «فعالية»)، سطر تحته (مثل التاريخ والمكان)، شعار النادي وخطه الصاعد.
// الصفحة التي رفع لها المحرر «صورة المشاركة» من لوحة التحرير تبقى على صورته ولا يُولَّد لها شيء.
//
// يشتغل بعد make-en.mjs (حتى تأخذ الصفحات الإنجليزية صورها بالإنجليزية). القالب يترك في كل صفحة وسمًا مؤقتًا
// <meta name="fic:share" …> فيه نصوص الصورة، وهذا السكربت يقرأه، يرسم الصورة في dist/images/share/، ثم يحذف الوسم.
// الخطوط في scripts/fonts (نسخ TTF من خطوط الموقع نفسها).
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { join, posix } from 'node:path';
import sharp from 'sharp';

const DIST = process.env.DIST_DIR || 'dist', OUT = 'images/share', W = 1200, H = 630, PAD = 72;
const FONT = (f) => join('scripts', 'fonts', f);
const FACE = {
  title: { ar: { font: 'The Year of Handicrafts Bold', file: 'handicrafts-bold.ttf' }, en: { font: 'Montserrat SemiBold', file: 'montserrat-semibold.ttf' } },
  text: { font: 'DIN Next LT Arabic', file: 'din-Regular.ttf' },
  bold: { font: 'DIN Next LT Arabic Bold', file: 'din-Bold.ttf' },
};
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
const unesc = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const attr = (tag, name) => { const m = tag.match(new RegExp(`\\s${name}="([^"]*)"`)); return m ? unesc(m[1]).trim() : ''; };

// الخط الصاعد: نفس شكل خط الموقع، يُقرأ من الصفحة الرئيسية المبنية ويُرسم في الثلث السفلي من الصورة
function riseLine() {
  const m = readFileSync(join(DIST, 'index.html'), 'utf8').match(/class="rise-stroke"[^>]*\spoints="([^"]+)"/) || readFileSync(join(DIST, 'index.html'), 'utf8').match(/points="([^"]+)"[^>]*class="rise-stroke"/);
  if (!m) return [];
  const pts = m[1].trim().split(/\s+/).map((p) => p.split(',').map(Number));
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const top = 452, bottom = 598;
  return pts.map(([x, y]) => [PAD + ((x - x0) / (x1 - x0)) * (W - 2 * PAD), bottom - ((y1 - y) / (y1 - y0)) * (bottom - top)]);
}
const LINE = riseLine();

function backdrop() {
  const pts = LINE.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ');
  const end = LINE[LINE.length - 1];
  const line = LINE.length
    ? `<polygon points="${PAD},${H} ${pts} ${W - PAD},${H}" fill="url(#a)"/>
       <polyline points="${pts}" fill="none" stroke="#86C242" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>
       <circle cx="${end[0]}" cy="${end[1]}" r="20" fill="#86C242" fill-opacity=".25"/><circle cx="${end[0]}" cy="${end[1]}" r="9" fill="#86C242"/>`
    : '';
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    <defs>
      <radialGradient id="g" cx="50%" cy="-12%" r="115%"><stop offset="0" stop-color="#0B7F52"/><stop offset=".52" stop-color="#055934"/><stop offset="1" stop-color="#03381F"/></radialGradient>
      <linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#86C242" stop-opacity=".28"/><stop offset="1" stop-color="#86C242" stop-opacity="0"/></linearGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#g)"/>${line}</svg>`);
}

// نص يُرسم بخط من ملفات scripts/fonts، مع تشكيل الحروف العربية واتجاهها. يرجّع الصورة ومقاسها.
async function text(str, face, size, color, width) {
  const markup = `<span foreground="${color}" size="${size}pt">${esc(str)}</span>`;
  const { data, info } = await sharp({ text: { text: markup, font: face.font, fontfile: FONT(face.file), rgba: true, dpi: 72, width, spacing: Math.round(size * 0.12), align: 'left' } }).png().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
}
// يصغّر الخط حتى يدخل النص في الارتفاع المتاح، وآخر حل يقصّ الكلمات ويضع «…»
async function fit(str, face, sizes, color, width, maxH) {
  for (const size of sizes) { const t = await text(str, face, size, color, width); if (t.h <= maxH(size)) return t; }
  const size = sizes[sizes.length - 1], words = str.split(/\s+/);
  for (let n = words.length - 1; n > 0; n--) { const t = await text(words.slice(0, n).join(' ').replace(/[،,.:؛]$/, '') + '…', face, size, color, width); if (t.h <= maxH(size)) return t; }
  return text(words[0], face, size, color, width);
}

async function card({ title, kicker, line, lang }) {
  const rtl = lang !== 'en', maxW = W - 2 * PAD - 40;
  const logo = await sharp(join(DIST, 'brand/club_horizontal_white.png')).resize({ width: 250 }).png().toBuffer({ resolveWithObject: true });
  // مكان العنصر أفقيًا: من اليمين في العربي ومن اليسار في الإنجليزي. inset: إزاحة عن الحافة.
  const X = (w, inset = 0) => (rtl ? W - PAD - inset - w : PAD + inset);
  const layers = [{ input: logo.data, left: X(logo.info.width), top: 48 }];
  let y = kicker ? 150 : 166;
  if (kicker) { const k = await text(kicker, FACE.bold, 27, '#A6D96A', maxW); layers.push({ input: k.data, left: X(k.w, 40), top: y }); y += k.h + 16; }
  const ar = rtl || /[\u0600-\u06FF]/.test(title); // عنوان بقي عربيًا في صفحة إنجليزية يُرسم بالخط العربي
  const t = await fit(title, ar ? FACE.title.ar : FACE.title.en, ar ? [68, 60, 52, 46] : [60, 52, 46, 40], '#FFFFFF', maxW, (s) => s * 2.7);
  // الشرطة المائلة قبل العنوان (من ميل سهم الشعار)
  const bar = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="22" height="58"><polygon points="8,0 22,0 14,58 0,58" fill="#86C242"/></svg>`);
  layers.push({ input: bar, left: X(22), top: y + 8 }, { input: t.data, left: X(t.w, 40), top: y });
  y += t.h + 20;
  // السطر تحت العنوان: سطران إن كفى المكان، وسطر واحد إن طال العنوان
  const room = Math.min(100, 448 - y);
  if (line && room >= 36) {
    const l = await fit(line, FACE.text, [29], '#D3E6BE', maxW - 60, () => room);
    if (l.h <= room) layers.push({ input: l.data, left: X(l.w, 40), top: y });
  }
  return sharp(backdrop()).composite(layers).jpeg({ quality: 84, mozjpeg: true }).toBuffer();
}

mkdirSync(join(DIST, OUT), { recursive: true });
let made = 0, skipped = 0;
for (const file of walk(DIST).filter((f) => f.endsWith('.html'))) {
  const page = file.slice(DIST.length + 1).split('\\').join('/');
  let html = readFileSync(file, 'utf8');
  const tag = html.match(/<meta name="fic:share"[^>]*>/);
  if (!tag) { skipped++; continue; }
  const lang = (html.match(/<html[^>]*\slang="([a-z-]+)"/) || [])[1] || 'ar';
  const name = `${page.replace(/\.html$/, '').replace(/\//g, '-')}.jpg`;
  const title = attr(tag[0], 'content'), kicker = attr(tag[0], 'data-kicker');
  const line = [attr(tag[0], 'data-line'), attr(tag[0], 'data-line2')].filter(Boolean).join(lang === 'en' ? ', ' : '، ');
  writeFileSync(join(DIST, OUT, name), await card({ title, kicker, line, lang }));
  // رابط الصورة في الصفحة: كامل بعد ربط الدومين (يُعرف من الرابط الأساسي للصفحة)، ونسبي قبله
  const site = process.env.SITE_URL;
  const url = site ? new URL(`${OUT}/${name}`, new URL(new URL(site).pathname.replace(/\/?$/, '/'), site)).href : posix.relative(posix.dirname(page), `${OUT}/${name}`).replace(/^(?!\.)/, './');
  const old = (html.match(/<meta property="og:image" content="([^"]*)"/) || [])[1];
  html = html.replace(tag[0], '');
  if (old && old !== url) html = html.split(old).join(url);
  writeFileSync(file, html);
  made++;
}
console.log(`share images: ${made} written to ${DIST}/${OUT}` + (skipped ? ` (${skipped} pages kept their own image or need none)` : ''));
