// أسماء الأشياء بكلام العضو: «خبر»، «فعالية»، «صورة»… بدل «بطاقة» و«بند». ومنها وصف أي تعديل في سطر.
import { S, valueFor, parseAid, words, cut, asDay, nameOf } from './core.js';

// [الواحد، الكل، مؤنث؟]
const N = {
  news: ['خبر', 'الأخبار'], events: ['فعالية', 'الفعاليات', 1], meeting: ['لقاء', 'اللقاءات'], photos: ['صورة', 'الصور', 1], articles: ['بحث', 'الأبحاث'], newsletter: ['عدد', 'الأعداد'], team: ['قسم', 'الأقسام'], social: ['حساب', 'الحسابات'],
  members: ['عضو', 'الأعضاء'], names: ['عضو', 'الأعضاء'], experts: ['خبير', 'الخبراء'], alumni: ['خريج', 'الخريجين'], authors: ['كاتب', 'الكتّاب'], supervisors: ['مشرف', 'المشرفين'], leaders: ['قائد', 'القادة'], membership: ['عضوية', 'العضويات', 1],
  goals: ['هدف', 'الأهداف'], values: ['قيمة', 'القيم', 1], partnerSectors: ['قطاع', 'القطاعات'], partnerTypes: ['نوع', 'الأنواع'], partnerSteps: ['خطوة', 'الخطوات', 1], partnerValue: ['نقطة', 'النقاط', 1], points: ['نقطة', 'النقاط', 1], stats: ['رقم', 'الأرقام'], items: ['نقطة', 'النقاط', 1], sections: ['فقرة', 'الفقرات', 1],
};
/** مفتاح النوع من مصدر قائمة (news أو team/hr.yaml#members) أو من مفتاح بطاقة (news/x أو goals[0]) */
export function kindOf(src) {
  const [w, q = ''] = String(src ?? '').replace(/\[\d+\]/g, '').split('?'), [f, p = ''] = w.split('#'), c = f.split('/')[0]; if (!w) return '';
  if (/kind=meeting/.test(q)) return 'meeting'; if (c === 'boards') return f.split('/')[1].replace(/\.yaml$/, ''); if (!f.includes('/') && !N[c]) return c; return p ? p.split('.').reverse().find((x) => N[x]) ?? p.split('.')[0] : c;
}
/** { one, all, f } أو null لو ما له اسم معروف */
export const noun = (src) => { const n = N[kindOf(src)]; return n ? { one: n[0], all: n[1], f: !!n[2] } : null; };
export const fresh = (n) => `${n.one} ${n.f ? 'جديدة' : 'جديد'}`;
export const block = (k, page = S.page) => S.map.pages[page]?.blocks?.find((b) => b.k === k);

let strs = null;
const str = (file, path) => { strs ??= new Map((S.map.strings ?? []).map(([f, p, v]) => [f + '#' + p, v])); return strs.get(file + '#' + path); };
const TITLE = ['title', 'caption', 'name', 'label', 'q', 'body', ''];
/** اسم البطاقة من كلامها: عنوان الخبر، أو اسم العضو */
export function cardName(k, page = S.page, b) {
  const [f, sub = ''] = k.includes('/') ? k.split('#') : [(block(b, page)?.src ?? '').split(/[?#]/)[0].replace(/\.yaml$/, ''), k], file = f + '.yaml', fs = S.map.fields?.[file] ?? [];
  for (const t of TITLE) { const p = [sub, t].filter(Boolean).join('.'), v = fs.find((x) => x.path === p)?.value ?? str(file, p); if (typeof v === 'string' && v && !/^https?:/.test(v)) return words(valueFor(`y:${file}#${p}`, v, 'text')); } return '';
}
const q = (s, n = 46) => (s ? ` «${cut(words(s), n)}»` : '');
const addName = (a) => TITLE.map((k) => a?.[k]).find((v) => typeof v === 'string' && v) ?? '';
const card = (k, page, b) => (noun(k)?.one ?? 'بطاقة') + q(cardName(k, page, b));
/** «خبر «…»» للملف اللي فيه الصورة أو الخانة، أو اسم القسم */
function place(d) {
  const p = parseAid(d.aid); if (p?.k === 'yaml') { const arr = p.path.match(/^(.*\])(\.|$)/)?.[1], k = p.file.replace(/\.yaml$/, '') + (arr ? '#' + arr : ''), name = cardName(k, d.page); if (name || noun(k)) return { of: (noun(k)?.one ?? '') + q(name) }; }
  const l = block(d.block ?? p?.block, d.page)?.label; return { at: l ? q(l, 40).trim() : `صفحة ${nameOf(d.page)}` };
}
const KIND = { faq: 'أسئلة وأجوبة', photos: 'صور', stats: 'أرقام', text: 'كلام', hold: 'مكان محجوز' };
const ME = { off: 'شلت', on: 'رجّعت', edit: 'عدّلت', big: 'كبّرت', small: 'صغّرت', hold: 'حجزت' }, ANY = { off: 'شيل', on: 'رجوع', edit: 'تعديل', big: 'تكبير', small: 'تصغير', hold: 'حجز' };
/** سطر بسيط يوصف أي تعديل باسمه: { now, was?, same? }. any: بلا «شلت» و«عدّلت» (لشغل غيره، أو لشي بيصير) */
export function tell(d, any) {
  const V = any ? ANY : ME;
  const f = d.at?.file && S.map.fields?.[d.at.file]?.find((x) => x.path === d.at.path), page = d.page, b = d.at?.cards ?? d.block;
  if (d.t === 'text') return { now: cut(String(d.now), 90), was: d.now === d.was ? 'الإنجليزي حقه' : cut(String(d.was ?? ''), 70), same: d.now === d.was };
  if (d.t === 'field') { const say = (v) => (v === true ? 'إيه' : v === false ? 'لا' : f?.options?.find((o) => o[0] === v)?.[1] ?? (asDay(v) || 'فاضي')), o = place(d).of; return { now: `${f?.label ?? 'خانة'}${o ? ` (${o})` : ''}: ${say(d.now)}`, was: typeof d.was === 'boolean' || d.was === null || d.was === undefined || d.was === '' ? '' : say(d.was) }; }
  if (d.t === 'add') { const a = d.now ?? d.was, name = q(a?.title) || (KIND[a?.kind] ? `: ${KIND[a.kind]}` : ''); return { now: (!d.now ? V.off + ' قسم' : d.was ? V.edit + ' قسم' : a.kind === 'hold' ? V.hold + ' مكان' : 'قسم جديد') + name }; }
  if (d.t === 'item') {
    if (d.at?.blocks) return { now: `${any ? (d.now?.off ? 'إخفاء' : 'رجوع') : d.now?.off ? 'خفيت' : 'رجّعت'} قسم${q(block(d.at.key ?? b, page)?.label, 40)}` };
    const k = d.now?.off ?? d.now?.on; if (k) return { now: `${d.now.off ? V.off : V.on} ${card(k, page, b)}` };
    const n = noun(block(b, page)?.src) ?? { one: 'بطاقة', f: true }, name = q(addName(d.now?.add ?? d.was?.add)); return { now: !d.now ? `${V.off} ${n.one}${name}` : d.was?.add ? `${V.edit} ${n.one}${name}` : fresh(n) + name };
  }
  if (d.t === 'image' || d.t === 'pos') { const o = place(d); return { now: d.t === 'image' ? (o.of ? `صورة جديدة ل${o.of}` : `صورة جديدة في ${o.at}`) : o.of ? `مكان صورة ${o.of} داخل إطارها` : `مكان الصورة داخل إطارها في ${o.at}` }; }
  if (d.t === 'size') return { now: `${d.now === 2 ? V.big : V.small} ${d.at?.key ? card(d.at.key, page, b) : 'بطاقة'}` };
  if (d.t === 'move') { const i = d.at?.cards && block(d.at.cards, page); return { now: i ? `ترتيب ${noun(i.src)?.all ?? 'بطاقات' + q(i.label, 30)}` : 'ترتيب أقسام الصفحة' }; }
  if (d.t === 'link') return { now: 'رابط جديد' + (d.at?.text ? q(d.at.text, 40) : q(place(d).of, 60)) };
  return { now: d.t === 'seo' ? 'عنوان الصفحة في قوقل' : 'تعديل' };
}
