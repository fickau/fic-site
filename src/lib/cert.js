// رموز شهادات النادي: الحروف المسموحة، والأنواع الستة، وقراءة الرمز كما يكتبه الزائر.
// يقرأ منه الخادم (worker/index.js) وصفحتا التحقق والإصدار، فلا يُكتب نوع أو حرف في مكان ثانٍ.
// المرجع: ورقة «رموز الشهادات» من رئيس النادي (1 يناير 2027).

/** 31 حرفًا ورقمًا. بلا 0 O 1 I L حتى لا يلتبس الرمز */
export const CHARS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

/** حرف النوع: متى تُستعمل (use) واسم الشهادة المكتوب عليها (name) */
export const KINDS = {
  T: { use: 'نهاية الفصل', name: 'شهادة شكر وتقدير' },
  E: { use: 'فعالية', name: 'شهادة حضور' },
  M: { use: 'حدث كبير', name: 'شهادة مشاركة' },
  C: { use: 'دورة', name: 'شهادة إتمام' },
  H: { use: 'تكريم', name: 'شهادة تكريم' },
  G: { use: 'ضيف أو شريك', name: 'شهادة شكر' },
};

/** يحوّل ما كتبه الزائر إلى رمز كامل { code }، أو يقول وش الناقص { bad }. يقبل الحروف الصغيرة، والشرطات وبدونها، والأرقام العربية، ورابط التحقق كاملًا. */
export function readCode(raw) {
  let s = String(raw ?? '').slice(0, 300);
  const link = s.match(/[?&]c=([^&#\s]+)/i);
  if (link) { try { s = decodeURIComponent(link[1]); } catch { s = link[1]; } }
  s = s.replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, (d) => d.charCodeAt(0) - 0x6f0)
    .toUpperCase().replace(/[^\p{L}\p{N}]/gu, '').replace(/^(رمزالشهادة)?(CREDENTIALID)?/, '');
  if (!s) return { bad: 'empty' };
  const odd = [...s].find((c) => !CHARS.includes(c));
  if (odd) return { bad: /[0O1IL]/.test(odd) ? 'like' : 'char', at: odd };
  if (!KINDS[s[0]]) return { bad: 'kind' };
  if (s.length !== 9) return { bad: s.length < 9 ? 'short' : 'long', n: s.length };
  return { code: `${s[0]}-${s.slice(1, 5)}-${s.slice(5)}` };
}

/** رمز جديد عشوائي. ما زاد عن 248 (‎31×8‎) يُرمى حتى تتساوى فرصة كل حرف */
export function newCode(kind) {
  let s = '';
  while (s.length < 8) for (const b of crypto.getRandomValues(new Uint8Array(16))) if (b < 248 && s.length < 8) s += CHARS[b % 31];
  return `${kind}-${s.slice(0, 4)}-${s.slice(4)}`;
}
