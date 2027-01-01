// مرساة ثابتة لاسم شخص، مثل «m-1k2j3h»: يوصل لها رابط نتيجة البحث بلا كتابة الاسم في الرابط. تبقى نفسها ما دام الاسم بنفس كتابته.
export function anchor(kind: 'm' | 'p', name: string): string {
  let h = 2166136261;
  for (const c of name.trim()) h = Math.imul(h ^ c.codePointAt(0)!, 16777619) >>> 0;
  return `${kind}-${h.toString(36)}`;
}
