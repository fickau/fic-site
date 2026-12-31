// قائمة الموقع نفسها في src/layouts/Base.astro (luxeNav)، وهنا فحص القسم الحالي فقط.
import { isCurrent } from './url';

/** هل الصفحة الحالية هي القسم نفسه أو وحدة من صفحاته */
export const inGroup = (n: { t: string; sub?: { t: string }[] }, path: string) => isCurrent(n.t, path) || (n.sub ?? []).some((x) => isCurrent(x.t, path));
