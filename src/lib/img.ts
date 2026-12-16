// مقاس الصورة من ملفها في مجلد public، حتى يحجز المتصفح مكانها قبل تحميلها ولا تتحرك الصفحة.
// يُستخدم مع الصور التي يرفعها المحرر (شعارات الجهات، صور الفعاليات) لأن مقاسها غير معروف مسبقًا.
import sharp from 'sharp';
import { join } from 'node:path';

const cache = new Map<string, { width?: number; height?: number }>();
export async function dims(file?: string | null): Promise<{ width?: number; height?: number }> {
  if (!file) return {};
  if (!cache.has(file)) {
    try {
      const m = await sharp(join('public', file.replace(/^\/+/, ''))).metadata();
      // صور الجوال المخزّنة مقلوبة (علامة الاتجاه في EXIF من 5 إلى 8): العرض والارتفاع يتبادلان
      const turned = (m.orientation ?? 1) >= 5;
      cache.set(file, { width: turned ? m.height : m.width, height: turned ? m.width : m.height });
    } catch {
      cache.set(file, {});
    }
  }
  return cache.get(file)!;
}
