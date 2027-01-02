// «خل العنوان ليموني»، «كبر الخط شوي»، «شيل التعتيم»، «نزّل الزر تحت الصورة»: فهم كلام الشكل بلا ذكاء. القيم وأسماؤها من studio-style.js.
// القاعدة: كل كلمة في الطلب لازم نعرفها. كلمة وحدة غريبة («كلمة أخضر»، «ألوان الطيف») = كلام مو شكل، ويروح لغيرنا. فما يتلوّن شي بالغلط.
// part = {n,label,text,lock,st,pos}، وpic = {n,label,st,pos}. st شكله الحين (off:1 = مشيول)، وpos = {g,i,n} ترتيبه بين إخوانه اللي يتحرك معهم.
import { COLORS, FONTS, ALIGNS, RANGES, KEYS, clean, nameOfColor, plain } from './studio-style.js';

const bare = (w) => (/^ال.{2}/.test(w) ? w.slice(2) : w), key = (s) => plain(s).trim().split(' ').map(bare).join(' ');
// ألوان برّا لوحة النادي: تنفع، ومعها تنبيه
const OUT = { '#E5B800': ['أصفر', 'صفراء', 'صفرا'], '#E07A1F': ['برتقالي', 'برتقالية', 'اورنج'], '#6B4FA0': ['بنفسجي', 'بنفسجية', 'موف', 'موفي'], '#D46A92': ['وردي', 'وردية', 'زهري', 'بينك'], '#7A5230': ['بني', 'بنية'], '#B8923A': ['ذهبي', 'ذهبية', 'دهبي'], '#4FA3D1': ['سماوي', 'سماوية', 'أزرق فاتح', 'لبني'], '#E8DCC4': ['بيج', 'رملي'] };
const T = new Map(), put = (t, v, ...l) => l.forEach((w) => T.has(key(w)) || T.set(key(w), { t, v }));
for (const c of COLORS) put('color', c.k, c.name, ...c.also); for (const [h, l] of Object.entries(OUT)) put('color', h, ...l); for (const n of ['غامق', 'داكن']) { put('color', 'teal', `أزرق ${n}`); put('color', 'ink', `رمادي ${n}`); }
for (const f of FONTS) put('face', f.k, f.name, ...f.also);
put('big', -1, 'أكبر من اللازم', 'كبير زيادة', 'كبير بزيادة'); put('big', 1, 'أصغر من اللازم', 'صغير زيادة', 'صغير بزيادة');
put('bold', 'bold', 'عريض', 'عريضة', 'أعرض', 'ثقيل', 'بولد', 'bold', 'سميك', 'أثقل', 'أسمك'); put('bold', 'reg', 'رفيع', 'نحيف', 'أنحف', 'مو عريض', 'بلا عريض', 'بدون بولد'); put('bold', 'med', 'متوسط', 'وسط العرض', 'نص عريض');
put('align', 'center', 'وسط', 'بالوسط', 'بالنص', 'في النص', 'في الوسط', 'المنتصف', 'بالمنتصف', 'في المنتصف', 'سنتر', 'center', 'توسيط'); put('align', 'start', 'يمين', 'عاليمين', 'على اليمين', 'باليمين', 'جهة اليمين', 'أول السطر'); put('align', 'end', 'يسار', 'عاليسار', 'على اليسار', 'باليسار', 'جهة اليسار', 'آخر السطر');
put('amt', 1, 'شوي', 'شوية', 'شويتين', 'نتفة', 'قليل', 'بسيط'); put('amt', 2, 'مرة', 'كثير', 'حيل', 'جدا', 'بقوة', 'واجد', 'وايد'); put('step', 1, 'درجة'); put('step', 2, 'درجتين'); put('step', 0, 'درجات'); ['ثلاث', 'اربع', 'خمس', 'ست', 'سبع', 'ثمان', 'تسع', 'عشر'].forEach((w, i) => put('num', i + 3, w, w + 'ة'));
put('mul', 2, 'ضعف', 'ضعف حجمه', 'ضعف حجمها', 'الضعف', 'ضعفين', 'مرتين', 'دبل'); put('mul', 3, 'ثلاث اضعاف', '3 اضعاف'); put('mul', 0.5, 'نص حجمه', 'نص حجمها', 'نص الحجم', 'نصف حجمه', 'نصف حجمها', 'للنص', 'لنص', 'لنص حجمه', 'لنص حجمها');
put('wide', 50, 'نص العرض', 'نصف العرض', 'نص عرض القسم', 'بنص العرض'); put('wide', 100, 'كامل العرض', 'بعرض القسم', 'بالعرض كامل', 'عرض القسم', 'العرض كامل', 'عرض الشريحة', 'بعرض الشريحة'); put('wide', 33, 'ثلث العرض'); put('wide', 25, 'ربع العرض'); put('wide', 75, 'ثلاث ارباع العرض'); put('amt', 9, 'على الآخر', 'للآخر', 'لأقصى شي', 'أكبر شي', 'أصغر شي', 'أقصى شي', 'كامل', 'تماما');
put('end', -9, 'أول شي', 'فوق الكل', 'فوق كل شي', 'أول الشريحة', 'أول القسم'); put('end', 9, 'آخر شي', 'تحت الكل', 'تحت كل شي', 'آخر الشريحة', 'آخر القسم'); put('no', 0, 'ما ابي', 'ما ابيه', 'ما ابيها', 'ما نبي', 'ما نبيه', 'ما نبيها', 'ما ابغى', 'ما ابغاه', 'ما ابغاها', 'ما له داعي', 'ما لها داعي', 'ماله داعي', 'مالها داعي', 'زايد', 'زايدة', 'زايده');
put('pct', 0, 'بالمية', 'في المية', 'بالمئة', 'في المئة', 'نسبة', 'مية');
put('back', 0, 'زي أول', 'مثل أول', 'زي ما كان', 'زي ما كانت', 'مثل ما كان', 'مثل ما كانت', 'لأصله', 'لأصلها', 'الأصلي', 'الأصلية', 'زي الأصل', 'مثل الأصل', 'للأصل', 'الطبيعي', 'الطبيعية', 'زي قبل', 'مثل قبل');
put('pure', 0, 'صافية', 'صافي', 'صفّيها', 'صفّي', 'نقية', 'بدون شي', 'بلا شي'); put('all', 0, 'كل', 'كله', 'كلها', 'كلهم', 'جميع'); put('how', 0, 'كيف', 'كيفية', 'شلون');
put('none', 0, 'مائل', 'مايل', 'ايتاليك', 'تسطير', 'إطار', 'برواز', 'حدود', 'تدرج', 'متدرج', 'شفاف', 'يلمع', 'لمعة');
put('clear', 1, 'ما تبان', 'ما يبان', 'ما تنشاف', 'ما ينقرا', 'ما تنقرا', 'ما ينقري');
put('fill', 0, 'من كذا', 'من كذه', 'عن كذا');
put('this', 0, 'هذا', 'هذي', 'هاذي', 'هذه', 'هاذا');
put('fill', 1, 'أكثر'); put('fill', 0, ...'لو سمحت|ممكن|يا ليت|ياليت|تكفى|بليز|طيب|أوكي|هنا|الحين|بس|كمان|برضو|بعد|ثاني|ثانية|حق|حقت|حقه|حقها|تبع|في|من|على|عن|اللي|الي|يا|لي|عليه|عليها|فيه|فيها|منه|منها|عنه|عنها|شكرا|نوع|له|لها|ب|يعني|خلاص|يبان|تبان|يطلع|تطلع|الله يعافيك|زي|مثل'.split('|'));
const W = [ // كلمة وحدة بصيغها: [النوع، القيمة، النمط، صفة؟]
  ['wish', 0, /^(?:خل|خلي|ابي|ابغي|ابا|نبي|نبغي|حط|حطي|سو|سوي|اجعل|صير|يصير|تصير|يكون|تكون|ودي|رد)(?:ه|ها|هم|وه|وها|يه|يها|لي|لنا|وا)?$/], ['change', 0, /^(?:غير|بدل|عدل|استبدل|حول|تغيير)(?:ه|ها|هم|وه|وها|يه|وا|ي|لي)?$/],
  ['big', 1, /^(?:كبر|يكبر|تكبر|تكبير)(?:ه|ها|هم|وه|وها|يه|يها|وا|ي|لي)?$/], ['big', 1, /^(?:اكبر)$/], ['big', -1, /^(?:صغر|يصغر|تصغير)(?:ه|ها|هم|وه|وها|يه|يها|وا|ي|لي)?$/], ['big', -1, /^(?:اصغر)$/], ['big', 2, /^(?:كبير|كبيره)$/, 1], ['big', -2, /^(?:صغير|صغيره)$/, 1],
  ['dir', -1, /^(?:فوق|اعلي|قبل)(?:ه|ها)?$/], ['dir', 1, /^(?:تحت|اسفل)(?:ه|ها)?$/], ['lift', -1, /^(?:طلع|قدم|صعد)(?:ه|ها|وه|وها|وا|ي|لي)?$/], ['lift', 1, /^(?:اخر)(?:ه|ها|وه|وها)$/], ['hide', 0, /^(?:اخف|اخفي|خف|خبي|ضم)(?:ه|ها|وه|وها|يه|يها|وا)$|^(?:اخفي|خبي)$/],
  ['more', 1, /^(?:زود|زيد|زد|قوي|زياده|اقوي)(?:ه|ها|وا|ي|لي)?$/], ['more', 1, /^(?:ارفع|علي)(?:ه|ها|وا|ي|لي)?$/, 0, -1], ['more', -1, /^(?:خفف|قلل|نقص|خف|هدي|اخف|اقل|خفيف|خفيفه|تخفيف)(?:ه|ها|وا|ي|لي)?$/], ['more', -1, /^(?:نزل|انزل)(?:ه|ها|وا|ي|لي)?$/, 0, 1],
  ['off', 0, /^(?:شيل|شل|ازل|ازيل|احذف|الغ|الغي|امسح|طف|طفي|بدون|بلا|نشيل)(?:ه|ها|وا|ي|لي|وها)?$/], ['back', 0, /^(?:رجع|ارجع|يرجع|ترجع|استرجع)(?:ه|ها|وا|ي|لي|وه|وها)?$/],
  ['bold', 'bold', /^(?:عرض|ثقل|سمك)(?:ه|ها|وه|وها)$/], ['align', 'center', /^(?:وسط|سنتر)(?:ه|ها|هم|وا|لي)?$/],
  ['shade', 1, /^(?:غمق|اغمق|عتم|ظلم|اظلم)(?:ه|ها|وه|وها|وا|ي|لي)?$/], ['shade', 1, /^(?:غامق|غامقه|داكن|داكنه|مظلم|مظلمه|معتم|معتمه|ظلام)$/, 1], ['shade', -1, /^(?:فتح|افتح)(?:ه|ها|وه|وها|وا|ي|لي)?$/], ['shade', -1, /^(?:فاتح|فاتحه)$/, 1],
  ['clear', 1, /^(?:وضح|اوضح|واضح|واضحه|وضوح)(?:ه|ها|وه|وها|وا|ي|لي)?$/], ['glow', 1, /^(?:نور|ضوي|اضوي|انور|ضيي|اشرق)(?:ه|ها|وا|ي|لي)?$/], ['glow', 1, /^(?:منوره|مشرقه|مضيئه)$/],
  ['nColor', 0, /^(?:لون|الوان|لونين)(?:ه|ها|هم)?$/], ['nFont', 0, /^(?:خط|خطوط|فونت)(?:ه|ها|هم)?$/], ['nSize', 0, /^(?:حجم|مقاس|قياس)(?:ه|ها|هم)?$/], ['nBg', 0, /^(?:خلفيه|خلفيات|خلفيت|ارضيه)(?:ه|ها)?$/], ['nDim', 0, /^(?:تعتيم|عتمه|عتامه|تظليل|ظل|طبقه|سواد|ظلمه|غشاوه)(?:ه|ها)?$/], ['nLit', 0, /^(?:اضاءه|اضاءت|سطوع|اناره|انارت)(?:ه|ها)?$/], ['nLook', 0, /^(?:شكل|ستايل)(?:ه|ها)?$/],
  ['title', 0, /^(?:عنوان|عناوين|تايتل)(?:ه|ها)?$/], ['para', 1, /^(?:كلام|كتابه|نصوص)(?:ه|ها)?$/], ['para', 0, /^(?:نص|سطر)(?:ه|ها)?$/], ['para', 'par', /^(?:فقره|وصف|نبذه|شرح)(?:ه|ها)?$/], ['para', 'sent', /^جمله$/], ['btn', 0, /^(?:زر|ازرار|زرار)$/], ['link', 0, /^(?:رابط|روابط)$/], ['ques', 0, /^(?:سوال|سؤال|اسئله)$/], ['ans', 0, /^(?:جواب|اجوبه|اجابه)$/],
  ['ord', 1, /^(?:الاول|الاولي|الاولاني)$/], ['ord', 2, /^(?:الثاني|الثانيه)$/], ['ord', 3, /^(?:الثالث|الثالثه)$/], ['ord', 4, /^(?:الرابع|الرابعه)$/], ['ord', -1, /^(?:الاخير|الاخيره)$/], ['cards', 0, /^(?:بطاقات|كروت)$/], ['card', 0, /^(?:بطاقه|كرت|خبر|فعاليه|لقاء|ورشه|مقال|البوم)$/],
  ['pics', 0, /^صور$/], ['pic', 0, /^(?:صوره|صورت|بوستر|فيديو|مقطع)(?:ه|ها)?$/], ['block', 0, /^(?:قسم|شريحه|سلايد|سكشن)$/],
];
const PRE = [/^ال/, /^(?:و|ب|ل|ف|ك)?(?:ال|لل)/, /^هال/, /^لل/, /^[وفبلك]/, /^وبال/];
/** كلمة ← معناها. the: معرّفة بالـ، وjoin: قبلها واو */
function word(w) {
  for (const [i, x] of [w, ...PRE.map((re) => w.replace(re, ''))].entries()) {
    if (i && (x === w || x.length < 2)) continue; const o = !i && W.find(([t, , re]) => t === 'ord' && re.test(x.replace(/^و/, ''))); if (o) return { t: 'ord', v: o[1] }; const m = T.get(bare(x)) ?? T.get(x), at = { the: /^[وبلف]?(?:ال|لل|هال)/.test(w), al: /^ال/.test(w), join: w[0] === 'و' && i > 0 }; if (m) return { ...m, ...at };
    const r = W.find(([, , re]) => re.test(x)); if (r) return { t: r[0], v: r[1], ...(r[0] === 'dir' && /ها?$/.test(x) && { pro: 1 }), adj: !!r[3], lift: r[0] === 'lift' ? r[1] : r[4], ...at };
  } return null;
}
/** الطلب كله كلمات نعرفها، أو null. names: أسماء الأجزاء والقسم القصيرة، تنذكر بلا قوسين */
function read(ask, names) {
  const out = [], s = ask.replace(/"([^"\n]*)"/g, '«$1»').replace(/[%٪]/g, ' بالمية ').replace(/[,،;؛.!؟?\n]|(?<!\p{L})(?:ثم|بعدين|وبعدين)(?!\p{L})/gu, ' ، ');
  for (const seg of s.split(/(«[^»]*»)/)) {
    if (seg[0] === '«') { const n = names.get(key(seg)); if (!n) return null; out.push({ t: 'name', v: n }); continue; }
    const ws = seg.split(/\s+/).filter(Boolean).flatMap((w) => (w === '،' ? [w] : w.match(/#[0-9a-f]{6}(?![0-9a-f])/i) ?? plain(w).trim().split(' '))).filter(Boolean);
    for (let i = 0; i < ws.length;) {
      if (ws[i] === '،') { out.push({ t: 'sep' }); i++; continue; } if (ws[i][0] === '#') { const x = ws[i].replace(/^#(.)(.)(.)$/, '#$1$1$2$2$3$3'); if (!/^#[0-9a-f]{6}$/i.test(x)) return null; out.push({ t: 'color', v: x.toUpperCase() }); i++; continue; }
      const num = ws[i].replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 0x660); if (/^\d{1,3}$/.test(num)) { out.push({ t: 'num', v: +num }); i++; continue; }
      let hit = null; for (let n = 3; n > 1 && !hit; n--) {
        const l = ws.slice(i, i + n); if (l.length < n || l.includes('،')) continue; const k = l.map(bare).join(' '), k2 = [l[0].replace(/^(?:وب|[وبل])?(?:ال)?(?=.{2})/, ''), ...l.slice(1).map(bare)].join(' '), m = T.get(k) ?? T.get(k2); if (m) hit = [{ ...m, the: /^و?ال/.test(l[0]), join: !T.get(k) && l[0][0] === 'و' }, n];
      }
      if (!hit) { const m = word(ws[i]); if (m) hit = [m, 1]; }
      for (let n = 4; n > 0 && !hit; n--) { const l = ws.slice(i, i + n); if (l.length < n) continue; const k = l.map(bare).join(' '), m = names.get(k) ?? names.get(k.replace(/^و(?:ال)?/, '')); if (m) hit = [{ t: 'name', v: m, join: !names.get(k) }, n]; }
      if (!hit) return null; out.push(hit[0]); i += hit[1];
    }
  }
  return out;
}
const VALUE = ['color', 'face', 'big', 'more', 'bold', 'align', 'shade', 'clear', 'glow', 'pure', 'off', 'back', 'num', 'mul', 'wide', 'dir', 'lift', 'end', 'hide', 'no'], TEXTS = ['title', 'para', 'btn', 'link', 'ques', 'ans'], WHERE = [...TEXTS, 'pic', 'pics', 'card', 'cards', 'block', 'name', 'this', 'nBg', 'nDim', 'nLit'], PROP = ['nColor', 'nFont', 'nSize', 'nBg', 'nDim', 'nLit', 'nLook'];
/** «العنوان ليموني والخلفية أبيض» طلبين: الجديد يبدأ بعد ما يكمل اللي قبله */
function split(toks) {
  const out = [[]]; for (let x of toks) { const g = out.at(-1), v = g.some((y) => VALUE.includes(y.t)); if (x.t === 'fill' && x.v && !v && g.some((y) => ['nDim', 'nLit', 'nSize'].includes(y.t))) x = { t: 'more', v: 1 }; // «إضاءة أكثر» زيادة، و«أوضح أكثر» حشو
    if ((x.t === 'sep' || x.join) && v) out.push([]); if (x.t !== 'sep') out.at(-1).push(x); }
  return out.filter((g) => g.some((x) => x.t !== 'fill'));
}

// ---------- القيمة الجديدة ----------
const clamp = (v, [lo, hi]) => Math.min(hi, Math.max(lo, v)), SHADES = ['white', 'mint', 'pastel', 'citrus', 'vivid', 'green', 'emerald', 'ink'], GREEN = ['green', 'emerald', 'vivid'];
/** أصغر وأكبر قيمة يقبلها الملف المشترك، فلو وسّعها تتوسّع هنا */
const span = (k, lo, hi) => { const ok = []; for (let v = lo; v <= hi; v++) if (clean('text', { [k]: v })) ok.push(v); return [ok[0] ?? 0, ok.at(-1) ?? 0]; }, SIZE = span('s', 1, 3000), SEAT = span('o', -200, 200);
/** الحجم نسبة من أصله: «كبّره» +15% من حجمه الحين، «شوي» 8، «مرة» 40. st.px خطه الحين، وst.w عرض الصورة من عرض القسم. { s, as: وصفه لو قال رقم } أو { no } أو null */
function resize(g, st, kind, way) {
  const has = (t) => g.find((x) => x.t === t), cur = st.s ?? 100, big = has('big'), more = (has('nFont') || has('nSize')) && has('more'), num = has('num')?.v, step = has('step'), amt = has('amt')?.v, mul = has('mul'), wide = has('wide'), dir = big ? way(big) : more ? more.v : 1;
  const out = (v, as) => { const s = clamp(Math.round(v), SIZE); return { s: Math.abs(s - 100) < 3 ? null : s, as }; };
  if (wide) return kind !== 'image' ? { no: 'العرض للصورة. للكلام قل لي: «كبّره» أو «خل الخط 30».' } : st.w ? out((cur * wide.v) / st.w, () => ({ 50: 'بنص عرض القسم', 100: 'بعرض القسم كامل' })[wide.v] ?? `${wide.v}% من عرض القسم`) : { no: 'اضغط على الصورة، واكتب حجمها في خانة الحجم.' };
  if (mul) return out(cur * mul.v, (h) => (mul.v === 2 ? `ضعف حجم${h}` : mul.v === 3 ? `ثلاث أضعاف حجم${h}` : `نص حجم${h}`));
  if (num !== undefined && !(step && !step.v)) { if (has('pct')) return big && !has('wish') ? out(cur * (1 + (dir * num) / 100)) : out(num, (h) => `${num}% من حجم${h} الأصلي`); if (kind !== 'text') return out(num, (h) => `${num}% من حجم${h} الأصلي`); return st.px ? out((cur * num) / st.px, () => `بحجم ${num}`) : { no: 'اضغط على الكلام، واكتب الرقم في خانة الحجم.' }; }
  if (!big && !more) return null; const rate = step ? 0.15 * (step.v || num || 1) : ({ 1: 0.08, 2: 0.4, 9: dir > 0 ? 1 : 0.5 })[amt] ?? (big && Math.abs(big.v) === 2 ? 0.4 : 0.15); return out(cur * Math.max(0.1, 1 + dir * rate));
}
const shade = (cur, v) => { const i = SHADES.indexOf(cur); return i < 0 ? null : SHADES[clamp(i + Math.sign(v), [0, 7])]; };
function image(g, st, has, { amt, num, way, wish }) {
  const now = {}, step = { 1: 10, 2: 35, 9: 100 }[amt] ?? 20, { dim = 0, tint = 0, lit = 100 } = st, set = (k, v) => { now[k] = Math.round(clamp(v, RANGES[k])); return { now }; }, more = has('more'), big = has('big'), s = has('shade'), off = has('off'), color = has('color'), green = color && GREEN.includes(color.v), dir = more?.v ?? (big && Math.sign(big.v)) ?? (s && s.v);
  if (!has('nLit') && !has('nDim') && !green && (big || has('mul') || has('wide') || (num !== undefined && !s && !has('glow')))) { const z = resize(g, st, 'image', way); return !z || z.no ? z : { now: { s: z.s }, as: z.as }; }
  if (has('align')) return KEYS.image.includes('a') ? { now: { a: has('align').v } } : { no: 'الصورة ما تروح يمين ويسار. أقدر أرفعها أو أنزّلها أو أصغّرها.' };
  if (color && !green) return { no: 'على الصورة أخضر النادي أو ألوانها الأصلية بس. قل لي: «شيل الأخضر عن الصورة» أو «زود الأخضر على الصورة».' };
  if (has('back')) { if (has('nColor') && !green) return set('tint', 0); for (const k of has('nDim') ? ['dim'] : has('nLit') ? ['lit'] : green ? ['tint'] : ['dim', 'tint', 'lit']) now[k] = null; return { now }; }
  if (has('pure')) { set('dim', 0); set('tint', 0); return set('lit', 100); }
  if (green) return set('tint', off ? 0 : num ?? (more ? tint + more.v * step : amt === 9 ? 100 : tint + 40));
  if (has('nLit')) return off ? set('lit', 100) : num !== undefined || dir || wish ? set('lit', num ?? lit + (dir ?? 1) * step * 0.75) : null;
  if (has('nDim')) return off ? set('dim', 0) : num !== undefined || dir || has('clear') || wish ? set('dim', num ?? dim + (dir ?? (has('clear') ? -1 : 1)) * step) : null;
  if (num !== undefined) return has('glow') ? set('lit', num) : s ? set('dim', num) : null;
  if (s && way(s) > 0) return set('dim', dim + step); if (s || has('clear')) return dim > 0 ? set('dim', dim - step) : tint > 0 && has('clear') ? set('tint', tint - step * 2) : set('lit', lit + 15);
  if (has('glow')) return set('lit', lit + 15 * (more?.v ?? 1) * (amt === 2 ? 2 : 1)); return off && has('nColor') ? set('tint', 0) : null;
}
/** كلمات طلب واحد ← { now }، أو { options } لو ناقصته القيمة، أو { no: رد }، أو null */
function value(g, kind, st = {}) {
  const has = (t) => g.find((x) => x.t === t), change = has('change'), wish = has('wish') || change, amt = has('amt')?.v, num = has('num')?.v, prop = PROP.filter(has), back = has('back'), off = has('off'), c = g.filter((x) => x.t === 'color'), s = has('shade'), more = has('more');
  const way = (x) => (x.adj && !wish && !more && !has('mul') && g.some((y) => y.the) ? -Math.sign(x.v) : Math.sign(x.v)); // «الصورة غامقة مرة» شكوى، فنسوي عكسها
  if (kind === 'image') return image(g, st, has, { amt, num, way, wish }); if (c.length > 1) return null;
  if (kind === 'block') {
    const z = has('big') || has('mul') || has('nSize') || num !== undefined ? resize(g, st, kind, way) : null; if (z) return z.no ? z : { now: { s: z.s }, as: z.as }; if (has('align')) return { now: { a: has('align').v } }; if (off || back) return { now: { bg: null } }; if (c.length) return { now: { bg: c[0].v } }; if (s && shade(st.bg, s.v)) return { now: { bg: shade(st.bg, s.v) } };
    return s || wish || prop.length ? { options: (s ? (s.v > 0 ? ['emerald', 'ink'] : ['white', 'mint', 'paper']) : ['white', 'mint', 'paper', 'emerald']).filter((v) => v !== st.bg).map((v) => ({ bg: v })) } : null;
  }
  const now = {}, big = has('big'), font = has('nFont'), b = has('bold');
  if (back || off) { // «رجّع اللون زي أول»، «شيل العريض»
    const keys = [has('nColor') || c.length ? 'c' : '', font || has('face') ? 'fsw' : '', has('nSize') || big ? 's' : '', b ? 'w' : '', has('align') ? 'a' : '', has('nLook') ? 'cfswa' : ''].join('') || (back ? Object.keys(st).filter((k) => 'cfswa'.includes(k)).join('') : ''); return keys ? { now: Object.fromEntries([...new Set(keys)].map((k) => [k, null])) } : null;
  }
  const z = resize(g, st, 'text', way); if (z?.no) return z;
  const old = change && c[0]?.al && has('nColor') && c[0].v; // «غيّر اللون الأخضر»: القديم هو الأخضر، وما قال الجديد
  if (c.length && !old) now.c = c[0].v; if (has('face')) now.f = has('face').v; if (b) now.w = b.v; if (has('align')) now.a = has('align').v;
  if (z) now.s = z.s;
  if (s && !c.length) { if (font && s.v > 0) now.w = 'bold'; else if (shade(st.c, s.v)) now.c = shade(st.c, s.v); else return { options: [...(s.v > 0 && !has('nColor') ? [{ w: 'bold' }] : []), ...(s.v > 0 ? ['emerald', 'ink', 'teal'] : ['vivid', 'citrus', 'white']).map((v) => ({ c: v }))] }; }
  if (Object.keys(now).length) return { now, as: z?.as }; if (['clear', 'pure', 'glow'].some(has) || !(wish || (prop.length && !more))) return null; // «غيّر الخط»، «لون العنوان»: وش يبي؟
  return has('nSize') ? { options: [['أكبر', 1.15], ['أكبر بكثير', 1.4], ['أصغر', 0.85]].map(([l, v]) => [l, { s: clamp(Math.round((st.s ?? 100) * v), SIZE) }]) } : has('nColor') ? { options: ['citrus', 'emerald', 'green', 'ink', 'white'].filter((v) => v !== st.c && v !== old).slice(0, 4).map((v) => ({ c: v })) } : font ? { options: [{ f: 'hand' }, { f: 'din' }, { w: 'bold' }, ['أكبر', { s: clamp(Math.round((st.s ?? 100) * 1.15), SIZE) }]].filter((o) => !o.f || o.f !== st.f) } : null;
}

// ---------- المكان ----------
const cut = (s, n = 4) => { const w = String(s).replace(/[«»]/g, '').trim().split(/\s+/); return `«${w.slice(0, n).join(' ')}${w.length > n ? '…' : ''}»`; }, isHead = (p) => /^عنوان/.test(p.label), isQ = (p) => p.label === 'سؤال' || /[؟?]\s*$/.test(p.text), long = (p) => String(p.text).length, isBtn = (p) => p.label === 'زر';
const named = (p) => (isHead(p) ? 'العنوان ' : isBtn(p) ? 'الزر ' : isQ(p) ? 'السؤال ' : long(p) > 45 ? 'الفقرة ' : '') + cut(p.text);
/** أي كلام يقصد: [أجزاء]، أو { pick } لو فيه أكثر من واحد محتمل، أو { none } */
function texts(g, { parts, here }) {
  const has = (t) => g.some((x) => x.t === t), all = has('all'), me = parts.find((p) => p.n === here), name = g.filter((x) => x.t === 'name').map((x) => parts.find((p) => p.n === x.v)).filter(Boolean); if (name.length) return name;
  const IS = { title: isHead, btn: isBtn, link: (p) => p.label === 'رابط', ques: isQ, ans: (p) => !isQ(p) && !isHead(p) && !!parts[parts.indexOf(p) - 1] && isQ(parts[parts.indexOf(p) - 1]), para: (p) => !isHead(p) && !isQ(p) && !isBtn(p) && p.label !== 'رابط' }, want = TEXTS.filter(has), out = []; if (all && g.some((x) => x.t === 'para' && x.v && x.v !== 'par')) return parts; // «كل الكلام»
  if (!want.length) { if (me && !all) return [me]; if (all || parts.length === 1) return parts; const head = parts.find(isHead), body = parts.filter((p) => p !== head).sort((a, b) => long(b) - long(a))[0]; return { pick: [head, body].filter(Boolean), whole: true }; }
  for (const t of want) {
    let l = parts.filter(IS[t]); if (!l.length && t === 'btn') l = parts.filter(IS.link); if (!l.length) return { none: t }; if (all) { out.push(...l); continue; } if (me && IS[t](me) && !has('ord')) { out.push(me); continue; } if (t === 'title' && !has('ord')) { out.push(l.find((p) => p.label === 'عنوان الصفحة') ?? l[0]); continue; }
    const nth = g.find((x) => x.t === 'ord')?.v; if (nth) { const p = nth < 0 ? l.at(-1) : l[nth - 1]; if (!p) return { none: t }; out.push(p); continue; }
    const s = [...l].sort((a, b) => long(b) - long(a)); if (l.length === 1 || (t === 'para' && long(s[0]) > long(s[1]) * 1.6)) out.push(s[0]); else return { pick: l, type: t };
  }
  return out;
}

/** الشيل والنقل بلا تخمين: المختار، أو الوحيد من نوعه، وإلا { pick } ونسأله. «السطر» أي كلام، و«الفقرة» الكلام الطويل */
function sure(x, g, { parts, here }) {
  const has = (t) => g.find((y) => y.t === t), me = parts.find((p) => p.n === here), line = x.t === 'para' && x.v !== 'par', nth = has('ord')?.v, body = (p) => !isHead(p) && !isQ(p) && !isBtn(p) && p.label !== 'رابط', top = (p) => p.label === 'عنوان الصفحة', at = (l) => (nth < 0 ? l.at(-1) : l[nth - 1]); if (has('all')) return texts([x, { t: 'all' }], { parts, here });
  const q = (p) => parts.slice(0, parts.indexOf(p)).at(-1), IS = { title: isHead, btn: isBtn, link: (p) => p.label === 'رابط', ques: isQ, ans: (p) => !isQ(p) && !isHead(p) && !!q(p) && isQ(q(p)), para: line ? (p) => !isBtn(p) && p.label !== 'رابط' && !top(p) : body }[x.t]; if (me && !nth && (IS(me) || line)) return [me];
  let l = parts.filter(IS); if (!l.length && x.t === 'btn') l = parts.filter((p) => p.label === 'رابط'); if (x.v === 'par' && l.some((p) => long(p) > 45)) l = l.filter((p) => long(p) > 45); if (!l.length) return { none: x.t };
  if (nth) { const a = at(l), b = line ? at(parts.filter(body)) : a; if (!a) return { none: x.t }; return a === b ? [a] : { pick: l }; } // «السطر الثاني»: العنوان ينحسب سطر أو لا؟
  const h1 = x.t === 'title' && l.find(top); return h1 ? [h1] : l.length === 1 ? l : { pick: l };
}
const SHIFT = /(?<!\p{L})(?:شيل|شل|احذف|الغ|الغي|امسح|ازل|ازيل|نزل|انزل|ارفع|طلع|رجع)(?:ه|ها|وا|ي|لي)?(?!\p{L})/u, PIECE = '(?:سطر|نص|فقر[ةه]|جمل[ةه]|عنوان|زر|سؤال|جواب|وصف|كلام)';
/** «شيل هذا السطر: كذا» و«شيل سطر «أول كلامه»»: الاسم المكتوب يصير كلام السطر كله. يرجّع الطلب، أو { pick, full } لو في أكثر من سطر، أو { say } لو مو هنا، أو null لو يبي كلمة تنشال من وسط السطر */
function called(ask, parts) {
  if (!SHIFT.test(plain(ask))) return ask; if (/(?<!\p{L})من\s+(?:هذا\s+|هذي\s+|ها?ذه\s+)?(?:ال|هال)?(?:سطر|نص|فقر[ةه]|كلام|جمل[ةه])(?!\p{L})/u.test(ask)) return null;
  const s = ask.replace(/"([^"\n]*)"/g, '«$1»').replace(/(?<!\p{L})([آا]خر|[أا]ول)\s+(?:ال)?سطر(?!\p{L})/gu, (_, w) => `السطر ${/خر/.test(w) ? 'الأخير' : 'الأول'}`), m = s.match(new RegExp(`(?<!\\p{L})(?:ال|هال)?${PIECE}\\s*(?:هذا\\s*|هذي\\s*)?(?:«([^»]+)»|[:：]\\s*«?([^«»]+?)»?\\s*$)`, 'u')); if (!m) return s;
  const hit = (t) => { const k = key(t), same = parts.filter((p) => key(p.text) === k); return same.length ? same : k.length > 3 ? parts.filter((p) => ` ${key(p.text)} `.includes(` ${k} `)) : []; }; let t = m[1] ?? m[2], l = hit(t); if (!l.length && m[2]) { const t2 = m[2].split(/[،,.؛\n]/)[0]; if (t2 !== m[2] && hit(t2).length) { t = t2; l = hit(t2); } }
  if (!l.length) return { say: `ما لقيت «${t.trim()}» في هالشريحة. اضغط على اللي تقصده نفسه، ثم قلها مرة ثانية.` }; const i = m.index + m[0].indexOf(t), full = (p) => `${s.slice(0, i).replace(/[:：«\s]+$/, '')} «${p.text.replace(/[«»]/g, ' ')}» ${s.slice(i + t.length).replace(/^[»\s]+/, '')}`.trim();
  return new Set(l.map((p) => key(p.text))).size > 1 ? { pick: l, full } : full(l[0]);
}

// ---------- الوصف ----------
const outName = (v) => OUT[v]?.[0] ?? nameOfColor(v), of = (l, k) => l.find((x) => x.k === k)?.name, byFont = (v) => (v === 'mont' ? 'بخط مونتسيرات' : 'بخط النادي');
const fem = (name) => /^(?:ال)?(?:صورة|فقرة|بطاقة)/.test(name), steps = (n) => ['', 'درجة', 'درجتين'][n] ?? `${n} درجات`;
/** «لون «مكسب» صار ليموني، وصار عريض». st: شكله قبل */
export function sayLook(kind, name, now, st = {}) {
  const l = [], put1 = (x) => l.push(x); if (kind === 'image' && now.dim === 0 && now.tint === 0 && now.lit === 100) return `${name} صارت صافية`; if (kind === 'image' && ['dim', 'tint', 'lit'].every((k) => now[k] === null)) return `${name} ترجع لأصلها`;
  const was = (k) => (st[k] !== undefined && st[k] !== null && st[k] !== now[k] ? ` بدل ${st[k]}` : '');
  for (const [k, v] of Object.entries(now)) {
    const be = fem(name) ? 'صارت' : 'صار'; if (k === 'off') put1(v ? `${fem(name) ? 'انشالت' : 'انشال'} ${name} من الصفحة` : `${fem(name) ? 'رجعت' : 'رجع'} ${name} لمكان${fem(name) ? 'ها' : 'ه'}`); if (k === 'o') { const d = (v ?? 0) - (st.o ?? 0); put1(v === null ? `${name} ${fem(name) ? 'رجعت لمكانها' : 'رجع لمكانه'} الأول` : `${name} ${d > 0 ? 'نزل' : 'ارتفع'}${fem(name) ? 'ت' : ''} ${steps(Math.abs(d))}`); }
    if (k === 'c') put1(v === null ? `لون ${name} يرجع لأصله` : `لون ${name} صار ${outName(v)}`); if (k === 'bg') put1(kind === 'text' ? (v === null ? `لون ${name} يرجع لأصله` : `لون ${name} صار ${outName(v)}`) : v === null ? `خلفية ${name} ترجع لأصلها` : `لون خلفية ${name} صار ${outName(v)}`);
    if (k === 'f') put1(v === null ? `خط ${name} يرجع لأصله` : v === 'hand' ? `خط ${name} صار الحرف اليدوية` : `${name} صار ${byFont(v)}`); if (k === 'w') put1(v === null ? `عرض خط ${name} يرجع لأصله` : `${name} صار ${{ bold: 'عريض', med: 'متوسط العرض', reg: 'رفيع' }[v]}`);
    if (k === 's') put1(st.as ? `${name} ${be} ${st.as(fem(name) ? 'ها' : 'ه')}` : v === null ? `حجم ${name} يرجع لأصله` : `${name} ${be} ${v > (st.s ?? 100) ? 'أكبر' : 'أصغر'}`); if (k === 'a') put1(v === null ? `مكان ${name} يرجع لأصله` : `${name} ${be} ${{ center: 'في الوسط', start: 'من أول السطر', end: 'آخر السطر' }[v]}`);
    if (k === 'dim') put1(v === null ? `تعتيم ${name} يرجع لأصله` : v === 0 ? `انشال التعتيم عن ${name}` : `تعتيم ${name} صار ${v}${was(k)}`); if (k === 'tint') put1(v === null ? `الأخضر على ${name} يرجع لأصله` : v === 0 ? `انشال الأخضر عن ${name}` : `الأخضر على ${name} صار ${v}${was(k)}`); if (k === 'lit') put1(v === null ? `إضاءة ${name} ترجع لأصلها` : `إضاءة ${name} صارت ${v}${was(k)}`);
  }
  return l.map((x, i) => (i ? 'و' + (x.startsWith(`${name} `) ? x.slice(name.length + 1) : x.replace(`خط ${name} `, 'خطه ').replace(`حجم ${name} `, 'حجمه ').replace(`لون ${name} `, 'لونه ')) : x)).join('، ');
}
const short = (kind, now) => { const [[k, v]] = Object.entries(now); return k === 'c' || k === 'bg' ? outName(v) : k === 'f' ? of(FONTS, v) : k === 'w' ? { bold: 'خط عريض', med: 'متوسط', reg: 'رفيع' }[v] : of(ALIGNS, v); }, opts = (kind, l) => l.map((o) => (Array.isArray(o) ? o : [short(kind, o), o])); // [اسم الزر، القيمة]

// ---------- الشيل والنقل ----------
const LOOKY = ['color', 'face', 'big', 'bold', 'align', 'shade', 'clear', 'glow', 'pure', 'num', 'mul', 'wide', ...PROP], PAGE = 'عنوان الصفحة يبقى مكانه. أقدر أغيّر كلامه ولونه وخطه وحجمه.', CARD = 'البطاقة عليها أزرارها: اضغط على شريحتها مرتين، ثم «رتّب اللي داخلها». تشيلها وترتّبها من هناك.';
const ONE = 'قلها لي وحدة وحدة، أو اضغط على اللي تقصده ثم قلها.', WHAT = { par: 'فقرة', name: 'سطر', card: 'بطاقة', cards: 'بطاقة', pics: 'صورة', title: 'عنوان', btn: 'زر', link: 'رابط', ques: 'سؤال', ans: 'جواب', para: 'سطر', pic: 'صورة' }, label1 = (e) => (e.card ? (e.label ? `البطاقة ${cut(e.label)}` : 'البطاقة') : e.pic ? (e.label ? `صورة ${cut(e.label)}` : 'الصورة') : named(e));
const BOX = { pic: 'pic', pics: 'pic', card: 'card', cards: 'card' };
const NOUN = { pic: 'الصورة', pics: 'الصورة', card: 'البطاقة', cards: 'البطاقة', title: 'العنوان', btn: 'الزر', link: 'الرابط', ques: 'السؤال', ans: 'الجواب', para: 'الفقرة' }, nounOf = (e) => NOUN[e.pic ? 'pic' : e.card ? 'card' : isHead(e) ? 'title' : isBtn(e) ? 'btn' : isQ(e) ? 'ques' : 'para'];
/** مكان x بين إخوان القطعة اللي مكانها p: هو واحد منهم، أو داخل واحد منهم (x.in من الصفحة) */
const among = (x, p) => { const i = x.pos?.g === p.g ? x.pos.i : x.in?.[p.g]; return i === p.i && x.pos?.g !== p.g ? undefined : i; };
/** في عمود ثاني: أقرب مكان بين إخوانه يصير فيه تحت x (أو فوقه) فعلًا على الشاشة. y: [أوله، آخره] بالبكسل. يرجّع رقم أخوه، أو -1 لو هو هناك الحين، أو undefined */
function reach(e, x, all, down) {
  if (!e.y || !x.y) return undefined; const h = e.y[1] - e.y[0], ok = (top) => (down ? top >= x.y[1] - 8 : top + h <= x.y[0] + 8); if (ok(e.y[0])) return -1;
  return all.filter((s) => s.y && s.n !== e.n && s.pos?.g === e.pos.g && (down ? s.pos.i > e.pos.i : s.pos.i < e.pos.i)).sort((a, b) => Math.abs(a.pos.i - e.pos.i) - Math.abs(b.pos.i - e.pos.i)).find((s) => ok(down ? s.y[1] - h : s.y[0]))?.pos.i;
}
/** «شيل الزر»، «نزّل الزر تحت الصورة»، «رجّع الزر»: { list:[[العنصر، now، الوصف؟]] } أو { q } أو { say } أو 'section' (نقل شريحة) أو null */
function place(g, { parts, pics = [], cards, here }) {
  const has = (...l) => g.find((x) => l.includes(x.t)); if (has(...LOOKY)) return null; const lift = g.find((x) => x.lift)?.lift, off = has('off', 'hide', 'no'), dir = g.findLast((x) => x.t === 'dir'), end = has('end'), back = has('back'), moving = dir || end || lift, noun = (l) => l.filter((x, k) => !TEXTS.includes(x.t) || !((l[k + 1]?.t === 'name' && !l[k + 1].join) || (l[k - 1]?.t === 'name' && !x.join))); /* «سطر «كذا»»: المسمّى بس */ if (!off && !moving && !back) return null;
  if (has('off') && has('no')) return null; /* «شيل الكلام الزايد»: كلام داخلها */ if (has('card', 'cards') && !cards?.length) return { say: CARD }; if (!has(...TEXTS, 'pic', 'pics', 'card', 'cards') && (has('block') || g.some((x) => x.t === 'name' && x.v === 'b'))) return off || back ? { block: { off: off ? 1 : null } } : 'section';
  const i = dir ? g.lastIndexOf(dir) : g.length, want = (x) => [...TEXTS, 'pic', 'pics', 'card', 'cards', 'name'].includes(x.t), subj = noun(g.slice(0, i).filter((x) => want(x))), obj = noun(g.slice(i + 1).filter((x) => want(x))), all = [...parts.map((p) => p), ...pics.map((p) => ({ ...p, label: pics.length > 1 ? p.label : '', pic: true })), ...(cards ?? []).map((p) => ({ ...p, card: true }))], gone = all.filter((e) => e.st?.off), seen = all.filter((e) => !e.st?.off), me = all.find((e) => e.n === here);
  const pool = back ? (gone.length ? gone : all.filter((e) => e.st?.o)) : seen; if (off && subj.length > 1 && subj.some((x) => x.t === 'pic') && !subj.every((x, k) => !k || x.join)) return null; // «شيل الكلام اللي على الصورة»: داخل الصورة نفسها
  let to = [], ask1 = null; if (subj.length > 1 && subj.some((x) => x.v === 'b')) return null; const said = g.slice(0, i); if (!subj.length) { if (!me) return back || has('ord') ? null : off ? { say: 'اضغط على اللي تبي تشيله، ثم قلها مرة ثانية.' } : 'section'; if (back && !me.st?.off && !me.st?.o) return null; to = [me]; }
  else {
    for (const x of subj) {
      if (BOX[x.t]) { const t = BOX[x.t], named1 = t === 'card' && subj.find((y) => y.t === 'name'), word1 = named1 && key(parts.find((p) => p.n === named1.v)?.text ?? ''), l = pool.filter((e) => e[t] && (!word1 || key(e.label).includes(word1))), mine = l.find((e) => e.n === here), nth = has('ord')?.v; if (!l.length) return back ? null : { say: `ما لقيت ${WHAT[t]} في هالشريحة.` }; if (/s$/.test(x.t) || has('all')) to.push(...l); else if (nth) { const e = nth < 0 ? l.at(-1) : l[nth - 1]; if (!e) return { say: 'ما لقيتها. اضغط عليها نفسها، ثم قلها مرة ثانية.' }; to.push(e); } else if (mine || l.length === 1) to.push(mine ?? l[0]); else if (ask1) return { say: ONE }; else ask1 = { type: t, pick: l }; if (named1) break; continue; }
      if (x.v === 'sent' || (x.t === 'ques' && !x.the)) return null; // «خلها أسئلة»: يبي كلام جديد
      const words = pool.filter((e) => !e.pic && !e.card); if (x.t === 'name') { const p0 = parts.find((p) => p.n === x.v), l = words.filter((p) => key(p.text) === key(p0?.text)), m = l.find((p) => p.n === here); if (!l.length) return back ? null : { say: `${cut(p0?.text ?? '')} مشيول من قبل.` }; if (l.length > 1 && !m) return { say: 'هالكلام مكتوب في أكثر من مكان هنا. اضغط على اللي تقصده، ثم قلها مرة ثانية.' }; to.push(m ?? l[0]); continue; }
      const t = sure(x, said, { parts: words, here }); if (t.none) return back || ['ans', 'ques'].includes(t.none) ? null : has('ord') && x.t === 'para' ? null : { say: `ما لقيت ${WHAT[t.none]} في هالشريحة. اضغط على اللي تقصده، ثم قلها مرة ثانية.` }; if (t.pick) { if (ask1) return { say: ONE }; ask1 = { type: x.v === 'par' ? 'par' : x.t, pick: t.pick }; continue; } to.push(...t);
    }
  }
  if (!to.length && !ask1) return null; if (to.some((e) => e.label === 'عنوان الصفحة') && !back) return { say: PAGE };
  const aim = (e) => { // «تحت كذا»: اللي هو تحته من قبل ما يقصده، ولو بقى أكثر من واحد نسأل
    const k = obj[0], rest = all.filter((x) => x.n !== e.n && !x.st?.off), words = rest.filter((x) => !x.pic && !x.card), r = k.t === 'name' ? words.filter((x) => key(x.text) === key(parts.find((p) => p.n === k.v)?.text)) : BOX[k.t] ? rest.filter((x) => x[BOX[k.t]]) : sure(k, g.slice(i), { parts: words }), l = r.pick ?? (r.none ? [] : r), p = e.pos, left = l.filter((x) => { const j = p && among(x, p); return j === undefined || (dir.v > 0 ? p.i < j : p.i > j); }); return left.length ? left : l;
  };
  function run(e, near) {
    if (off) return [e, { off: 1 }]; if (back) return [e, Object.fromEntries(['off', 'o'].filter((k) => e.st?.[k]).map((k) => [k, null]))]; const p = e.pos, cur = e.st?.o ?? 0, mine = NOUN[subj[0]?.t] ?? nounOf(e), far = (k) => ({ say: `${mine} ما ${fem(mine) ? 'توصل' : 'يوصل'} ${dir.v > 0 ? 'تحت' : 'فوق'} ${NOUN[k.t] ?? 'هذا المكان'} في هذي الشريحة.${p && (dir.v > 0 ? p.i < p.n - 1 : p.i > 0) ? ` جرّب «${dir.v > 0 ? 'نزّل' : 'ارفع'} ${mine}».` : ''}` }); if (!p) return obj.length ? far(obj[0]) : { say: `${label1(e)} ما ${fem(label1(e)) ? 'تتحرك من مكانها' : 'يتحرك من مكانه'}.` };
    let d, note = ''; const there = (x) => +(dir.v > 0 ? p.i > among(x, p) : p.i < among(x, p)); /* هو تحته أو فوقه من قبل: يقصد غيره */ if (obj.length) {
      const k = obj[0], in1 = near.filter((x) => among(x, p) !== undefined).sort((a, b) => there(a) - there(b) || Math.abs(among(a, p) - p.i) - Math.abs(among(b, p) - p.i))[0], row = in1 ?? near[0], to1 = in1 ? among(in1, p) : row && reach(e, row, all, dir.v > 0); if (!near.length) return { say: `ما لقيت ${WHAT[k.t] ?? 'اللي تقصده'} في هالشريحة.` }; if (to1 === undefined) return far(k);
      const j = to1; d = j < 0 ? 0 : !in1 ? j - p.i : (dir.v > 0 ? (p.i < j ? j : j + 1) : p.i < j ? j - 1 : j) - p.i; const where = `${dir.v > 0 ? 'تحت' : 'فوق'} ${row.pic && pics.length < 2 ? 'الصورة' : label1(row)}`; if (!d || (in1 && (dir.v > 0 ? p.i === j + 1 : p.i === j - 1))) return { say: `${label1(e)} ${where} الحين.` }; note = `${label1(e)} ${fem(label1(e)) ? 'صارت' : 'صار'} ${where}`;
    } else if (end) { d = (end.v < 0 ? 0 : p.n - 1) - p.i; note = `${label1(e)} ${fem(label1(e)) ? 'صارت' : 'صار'} ${end.v < 0 ? 'أول شي' : 'آخر شي'}`; } else d = clamp((dir?.v ?? lift) * (has('amt')?.v === 2 ? 2 : has('amt')?.v === 9 ? 99 : 1), [-p.i, p.n - 1 - p.i]);
    if (!d) return { say: `${label1(e)} ${(end?.v ?? dir?.v ?? lift) < 0 ? 'أول' : 'آخر'} شي في مكانه الحين.` }; const o = clamp(cur + d, SEAT); return [e, { o: o || null }, note];
  }
  if (off || back || !dir || !obj.length) { const go1 = (e) => run(e), also = to.map(go1), bad = also.find((x) => x.say); return bad ?? (ask1 ? { q: ask1.type, list: ask1.pick.map(go1), also } : { list: also }); }
  if (to.length + (ask1 ? 1 : 0) > 1 || (ask1 && aim(ask1.pick[0]).length > 1)) return { say: ONE }; if (ask1) return { q: ask1.type, list: ask1.pick.map((e) => run(e, aim(e))) };
  const [e] = to, l = aim(e); if (l.length < 2) { const x = run(e, l); return x.say ? x : { list: [x] }; } return { q: obj[0].v === 'par' ? 'par' : obj[0].t, ask: dir.v > 0 ? 'تحت' : 'فوق', list: l.map((x) => [...[].concat(run(e, [x])), x]).filter((x) => Array.isArray(x) && !x[0].say) };
}

/** «كلام الزر»، «خلفية الزر»، «كلام القسم»: الاسم المقصود بس. inner: كلام الزر مو الزر نفسه */
function focus(g) {
  const noun = (x) => [...TEXTS, 'pic', 'pics', 'block', 'nBg'].includes(x.t), out = []; let inner = false;
  for (const x of g) { const k = noun(x) ? out.findLastIndex(noun) : -1, old = out[k]; if (k < 0 || x.join) out.push(x); else if (old.t === 'para' && ['btn', 'link', 'title', 'ques', 'ans'].includes(x.t)) { inner = x.t === 'btn'; out[k] = x; } else if (old.t === 'nBg' && ['btn', 'card', 'cards'].includes(x.t)) out[k] = x; }
  return { g: out, inner };
}

const NOT = 'هذا مو من الأشكال الموجودة. أقدر أغيّر اللون والخط والحجم والعرض والمكان، وخلفية القسم، وتعتيم الصورة وإضاءتها. وأشيل وأنقل أي شي.';
export const HOW = 'اكتب لي اللي تبيه، مثل: «خل العنوان ليموني» أو «كبّر الخط شوي». أو اضغط على المكان، ثم «الشكل».';
/**
 * { styles:[{n,now,was,say}], notes, ask?, choose?:[{label,styles}] } أو { say } أو { locked:[n] } أو null (مو شكل).
 * ctx: { parts, pics, bg, here, block: اسم الشريحة }. pics مو موجودة = الصفحة ما أرسلتها.
 */
/** «أحسها مزحومة»: النموذج يصغّر كل الكلام، فنسأله وش يخف. null لو في طلبه شي محدد */
const JAM = /مزحوم|زحمه/, FEEL = /^(?:و?(?:احس|حاس|حسيت|اشوف|شايف)(?:ها|ه|ني)?|(?:رتب|نسق)(?:ه|ها|وها)?|كان(?:ها|ه)|صار(?:ت)?|صاير(?:ه)?|طالع(?:ه)?)$/;
function jam(ask, ctx) {
  const ws = plain(ask).trim().split(' '); if (!ws.some((w) => JAM.test(w)) || !ws.every((w) => JAM.test(w) || FEEL.test(w) || ['fill', 'nLook', 'block', 'para', 'this', 'amt', 'wish', 'more', 'off'].includes(word(w)?.t))) return null;
  const pics = ctx.pics?.filter((p) => !p.st?.off) ?? [], can = [...(pics.length ? [[pics.length > 1 ? 'صغّر الصور' : 'صغّر الصورة', pics.length > 1 ? 'صغر كل الصور' : 'صغر الصورة']] : []), ...(ctx.parts ?? []).filter((p) => !p.lock && !p.st?.off && !isHead(p) && p.text.split(/\s+/).length < 5).map((p) => [`شيل ${cut(p.text)}`, `شيل «${p.text}»`])];
  const choose = can.flatMap(([label, say]) => { const l = lookOf(say, ctx)?.styles; return l?.length ? [{ label, styles: l }] : []; }).slice(0, 12); return choose.length ? { styles: [], notes: [], ask: 'وش نخفف منها؟ ولو الكلام هو الطويل، اكتب: اختصر الفقرة.', choose } : null;
}
export function lookOf(ask, { parts: every = [], pics: shots, cards, bg = null, bst = {}, here, block } = {}) {
  const busy = jam(ask, { parts: every, pics: shots, cards, bg, bst, block }); if (busy) return busy;
  const c1 = called(ask, every.filter((p) => !p.st?.off)); if (!c1 || c1.say) return c1; if (c1.pick) { const choose = c1.pick.flatMap((p) => { const l = lookOf(c1.full(p), { parts: every, pics: shots, cards, bg, bst, here: p.n, block })?.styles; return l?.length ? [{ label: cut(p.text, 8), styles: l }] : []; }).slice(0, 12); return choose.length ? { styles: [], notes: [], ask: 'هالكلام في أكثر من سطر. أي واحد تقصد؟', choose } : { say: 'هالكلام في أكثر من سطر. اضغط على اللي تقصده، ثم قلها مرة ثانية.' }; } ask = c1;
  const names = new Map(), label = block ? `«${block}»` : 'القسم'; if (block) names.set(key(block), 'b'); for (const p of [...every].reverse()) { const k = key(p.text); if (k.length > 2) names.set(k, p.n); }
  const toks = read(ask, names); if (!toks?.some((x) => VALUE.includes(x.t) || PROP.includes(x.t) || x.t === 'none')) return null; if (toks.some((x) => x.t === 'none')) return { say: NOT }; if (toks.some((x) => x.t === 'how')) return { say: HOW };
  const on = (e) => !e.st?.off, parts = every.filter(on), pics = shots?.filter(on), onPic = pics?.some((p) => p.n === here), open = parts.filter((p) => !p.lock), got = [], locked = new Set(), notes = []; let last = null, said = null, prev = null, q = null, stuck = null; // stuck: أول شي ما ينفع، والباقي يكمل
  const one = (n, kind, name, st0, r) => { const st = { ...st0, as: r.as }; const was = Object.fromEntries(Object.keys(r.now).map((k) => [k, st?.[k] ?? null])); return { n, now: r.now, was, say: sayLook(kind, name, r.now, st), full: (now, note) => { const { o, ...rest } = now; return !note ? sayLook(kind, name, now, st) : [Object.keys(rest).length && sayLook(kind, name, rest, st), note].filter(Boolean).map((x, i) => (i ? 'و' + x.replace(`${name} `, '') : x)).join('، '); }, same: Object.keys(was).every((k) => was[k] === (r.now[k] ?? null)) }; };
  const choose = (list) => list.map(([label1, l]) => ({ label: label1, styles: l.filter((x) => !x.same).map(({ same, full, note, ...x }) => x) })).filter((c, i, a) => c.styles.length && a.findIndex((d) => d.label === c.label) === i).slice(0, 12);
  for (const g0 of split(toks)) {
    let g = g0; const way = g.findLastIndex((x) => x.t === 'dir'); if (last && !(way < 0 ? g : g.slice(0, way)).some((x) => WHERE.includes(x.t))) g = [...last, ...g]; if (prev && !g.some((x) => VALUE.includes(x.t))) g = [...g, ...prev]; // «العنوان ليموني وعريض»، «كبّر العنوان والفقرة»
    last = g.filter((x, i) => WHERE.includes(x.t) && (way < 0 || i < g.findLastIndex((y) => y.t === 'dir'))); if (g.some((x) => x.pro)) { // «كبّر الصورة ونزّل الفقرة تحتها»: ها = آخر شي انذكر. و«حط سطر تحتها» كلام جديد
      const ref = said ?? (pics?.length === 1 ? { t: 'pic', v: 0, the: true } : null); if (!ref || !g.some((x) => x.lift || (x.the && WHERE.includes(x.t)))) return null; g = [...g, { ...ref, join: false }];
    }
    said = last.at(-1) ?? said; prev = g.filter((x) => VALUE.includes(x.t) || ['amt', 'wish', 'change', 'nColor', 'nFont', 'nSize'].includes(x.t));
    const pl = place(g, { parts: every, pics: shots, cards, here }), whole1 = block ? `القسم «${block}»` : 'القسم'; if (pl?.block) { const note = pl.block.off ? `انخفى ${whole1}. يبقى في الشرائح، وترجّعه متى ما تبي` : `رجع ${whole1} لمكانه`; got.push({ ...one('b', 'block', whole1, bst, { now: pl.block }), say: note, note }); continue; } if (pl === 'section') return null; if (pl?.say) { stuck ??= pl.say; notes.push(pl.say); continue; }
    if (pl) { const mk = ([e, now, note]) => { const x = one(e.n, e.pic ? 'image' : e.card ? 'card' : 'text', label1(e), e.st, { now }); return note ? { ...x, say: note, note } : x; }, l = pl.list.filter((x) => x[0]); if (pl.q) { if (!l.length) return { say: pl.list[0].say }; const free = l.filter(([e]) => !e.lock), face = (x) => (x[3] ?? x[0]), txt = (x) => String(face(x).pic || face(x).card ? face(x).label || WHAT[pl.q] : face(x).text), first = (x) => { let w = 4; while (w < 14 && free.some((y) => y !== x && txt(y) !== txt(x) && cut(txt(y), w) === cut(txt(x), w))) w += 2; return cut(txt(x), w); }, more = (pl.also ?? []).filter((x) => !x[0].lock).map(mk); q = { ask: `${pl.ask ? `${pl.ask} أي ${WHAT[pl.q]}؟` : `أي ${WHAT[pl.q]} تقصد؟`}${free.length > 12 ? ' لو مو هنا، اضغط عليه نفسه.' : ''}`, choose: choose(free.map((x) => [face(x).pic || face(x).card ? first(x).slice(1, -1) : first(x), [mk(x), ...more]])) }; } else for (const x of l) if (x[0].lock) locked.add(x[0].n); else got.push(mk(x)); continue; }
    if (g.some((x) => ['dir', 'lift', 'end', 'hide', 'no'].includes(x.t) || x.lift) && !g.some((x) => LOOKY.includes(x.t))) return null; const f = focus(g); g = f.g; const at = (...l) => g.some((x) => l.includes(x.t)), txt = at(...TEXTS) || g.some((x) => x.t === 'name' && x.v !== 'b'), onBlock = at('nBg') || (!txt && (at('block') || g.some((x) => x.t === 'name' && x.v === 'b'))), green = g.some((x) => x.t === 'color' && GREEN.includes(x.v));
    const kind = at('pic', 'pics', 'nDim', 'nLit', 'pure') ? 'image' : onBlock && !at('bold', 'face', 'nFont') ? 'block' : !txt && (onPic || (!here && green && pics?.length && at('more', 'off'))) ? 'image' : 'text';
    if (at('card', 'cards')) { // «كبّر البطاقة»، «خلفية البطاقة أبيض»: خطها وعرضه من كلامها نفسه
      if (!cards?.length) return { say: CARD }; const l = cards.filter(on), c1 = at('all', 'cards') ? l : l.filter((c) => c.n === here || l.length === 1), nc = (c) => label1({ ...c, card: true }), v1 = at('face', 'bold') ? null : value(g, 'block', (c1[0] ?? l[0])?.st); if (!v1) return null;
      if (v1.options) { const c = c1[0] ?? l[0]; q = { ask: `أي لون لـ${nc(c).replace(/^ال/, 'ل').replace(/^لل/, 'ل')}؟`, choose: choose(opts('block', v1.options).map(([l, now]) => [l, [one(c.n, 'card', nc(c), c.st, { now })]])) }; continue; }
      const mk = (c) => one(c.n, 'card', nc(c), c.st, value(g, 'block', c.st)); if (c1.length) got.push(...c1.map(mk)); else q = { ask: 'أي بطاقة تقصد؟', choose: choose(l.map((c) => [cut(c.label).slice(1, -1), [mk(c)]])) }; continue;
    }
    if (kind === 'block') { if (at('big', 'align', 'mul', 'wide', 'num', 'nSize')) { const r = value(g, kind, bst); if (!r || r.options) return null; if (r.no) return { say: r.no }; got.push(one('b', kind, whole1, bst, r)); continue; } const r = value(g, kind, { bg }); if (!r) return null; if (r.options) q = { ask: `أي لون لخلفية ${label}؟`, choose: choose(opts(kind, r.options).map(([l, now]) => [l, [one('b', kind, label, { bg }, { now })]])) }; else got.push(one('b', kind, label, { bg }, r)); continue; }
    if (kind === 'image') {
      if (!value(g, kind)) return null; if (!pics) return { say: 'اضغط على الصورة، ثم «الشكل». منه التعتيم والأخضر والإضاءة والحجم.' }; if (!pics.length) return { say: 'ما لقيت صورة في هالشريحة.' };
      const me = pics.find((p) => p.n === here), l = at('all', 'pics') ? pics : me ? [me] : pics.length === 1 ? pics : null, name = (p) => (pics.length > 1 && p.label ? `صورة ${cut(p.label)}` : 'الصورة'), r0 = value(g, kind, { ...(l ?? pics)[0].st, w: (l ?? pics)[0].w }); if (!r0) return null; if (r0.no) return { say: r0.no };
      const do1 = (p) => one(p.n, kind, name(p), p.st, value(g, kind, { ...p.st, w: p.w })); if (l) got.push(...l.map(do1)); else q = { ask: 'أي صورة تقصد؟', choose: choose([...pics.slice(0, 11).map((p, i) => [p.label ? cut(p.label).slice(1, -1) : `الصورة ${i + 1}`, [do1(p)]]), ['كل الصور', pics.map(do1)]]) }; continue;
    }
    const to = texts(g, { parts, here }); if (['ans', 'ques'].includes(to.none)) return null; if (to.none) return { say: `ما لقيت ${to.none === 'para' ? 'فقرة' : WHAT[to.none]} في هالشريحة. اضغط على الكلام نفسه، ثم قلها مرة ثانية.` };
    const cand = to.pick ?? to, can = cand.filter((p) => !p.lock), r0 = value(g, kind, { ...(can[0] ?? cand[0])?.st, px: (can[0] ?? cand[0])?.px }); if (!r0) return null; if (r0.no) return { say: r0.no }; if (!can.length) { cand.forEach((p) => locked.add(p.n)); continue; }
    const look1 = (p) => ({ ...p.st, ...(whole(p) && p.st?.bg && { c: p.st.bg }), px: p.px }), whole = (p) => isBtn(p) && !f.inner && !at('para', 'name'), fill = (p, now) => { if (!whole(p) || !('c' in now)) return now; const { c, ...o } = now; return { ...o, ...(c === null && p.st?.c && { c }), bg: c }; }, nm = (p) => (isBtn(p) ? (f.inner ? `كلام الزر ${cut(p.text)}` : `الزر ${cut(p.text)}`) : cut(p.text)), do1 = (p) => { const v = value(g, kind, look1(p)); return one(p.n, kind, nm(p), p.st, { ...v, now: fill(p, v.now) }); }; // «خل الزر ليموني» = الزر نفسه، مو كلامه
    if (r0.options) { const p = can[0]; q = { ask: r0.options.every((o) => o.c) ? `أي لون لـ${cut(p.text)}؟` : `وش تبي في ${named(p)}؟`, choose: choose(opts(kind, r0.options).map(([l, now]) => [l, [one(p.n, kind, nm(p), p.st, { now: fill(p, now) })]])) }; continue; }
    if (to.pick && can.length > 1) { q = { ask: `أي ${to.type && to.type !== 'para' ? WHAT[to.type] : 'كلام'} تقصد؟`, choose: choose([...can.map((p) => [named(p), [do1(p)]]), ...(to.whole && open.length > 2 ? [['كل الكلام', open.map(do1)]] : [])]) }; continue; }
    for (const p of can) { got.push(do1(p)); if (got.at(-1).now.f === 'hand' && !isHead(p)) notes.push('الحرف اليدوية في هوية النادي للعنوان الكبير واسم الضيف بس. متأكد؟'); } cand.forEach((p) => p.lock && locked.add(p.n));
  }
  const by = new Map(); for (const s of got) { const o = by.get(s.n); by.set(s.n, o ? { ...o, now: { ...o.now, ...s.now }, was: { ...s.was, ...o.was }, note: s.note ?? o.note, say: o.full({ ...o.now, ...s.now }, s.note ?? o.note), same: o.same && s.same } : s); }
  const styles = [...by.values()].filter((s) => !s.same).map(({ same, full, note, ...s }) => s), none = q && !q.choose.length; for (const s of styles) for (const v of [s.now.c, s.now.bg]) if (/^#/.test(v ?? '')) notes.push(`${OUT[v] ? `اللون الـ${plain(OUT[v][0]).trim().replace(/^ال/, '') && OUT[v][0]}` : 'هاللون'} برّا ألوان النادي. متأكد؟`.replace('الـأ', 'الأ'));
  if (q && !none && styles.length) { // «شيل السطر والزر»: السؤال عن السطر، والزر يمشي مع أي جواب
    const both = (l) => [...new Map([...styles, ...l].map((s, _, a) => { const t = a.filter((x) => x.n === s.n); return [s.n, t.length < 2 ? s : { ...t[0], now: { ...t[0].now, ...t[1].now }, was: { ...t[1].was, ...t[0].was }, say: `${t[0].say}، و${t[1].say}` }]; })).values()]; return { styles: [], notes: [...new Set(notes)], ask: q.ask, choose: q.choose.map((c) => ({ ...c, styles: both(c.styles) })) };
  }
  if (!styles.length && stuck && (!q || none)) return { say: stuck }; if (!styles.length && (!q || none)) return locked.size ? { locked: [...locked] } : by.size || none ? { say: 'هي كذا الحين، فما غيّرت شي.' } : null; return { styles, notes: [...new Set(notes)], ...(!styles.length && q) };
}
