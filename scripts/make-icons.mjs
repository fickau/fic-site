// أيقونات الموقع للشاشة الرئيسية (آيفون وأندرويد). تُشغَّل يدويًا مرة واحدة، والصور الناتجة تُحفظ مع الكود:
//   node scripts/make-icons.mjs
// تأخذ علامة النادي (السهم الصاعد) من public/brand/arrow_mark_large.png وتضعها بألوانها على خلفية بيضاء مربعة.
// شغّلها من جديد فقط إذا تغيّر شعار النادي.
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';

const SRC = 'public/brand/arrow_mark_large.png', OUT = 'public/brand/icons';
mkdirSync(OUT, { recursive: true });
// ratio: عرض العلامة من عرض الأيقونة. نسخة maskable أصغر لأن أندرويد يقصّ أطرافها بشكل دائري أو مستدير.
async function icon(name, size, ratio) {
  const mark = await sharp(SRC).resize({ width: Math.round(size * ratio) }).png().toBuffer();
  const merged = await sharp({ create: { width: size, height: size, channels: 4, background: '#FFFFFF' } })
    .composite([{ input: mark, gravity: 'centre' }])
    .png()
    .toBuffer();
  // بلا قناة شفافية إطلاقًا: آيفون يعبّئ الشفاف بالأسود
  await sharp(merged).flatten({ background: '#FFFFFF' }).removeAlpha().png({ compressionLevel: 9 }).toFile(`${OUT}/${name}.png`);
  console.log(`${OUT}/${name}.png`);
}
await icon('icon-192', 192, 0.74);
await icon('icon-512', 512, 0.74);
await icon('maskable-512', 512, 0.56);
await icon('apple-180', 180, 0.72);
