// يقرا اللي كتبه العضو في خانة «+» ويفهم وش هو بلا ما يسأله: خبر، أسئلة وأجوبة، أرقام، صور، أو كلام. بلا أي اعتماد على الصفحة.
import { readReply } from './parts.js';

export const west = (s) => String(s).replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, (d) => d.charCodeAt(0) - 0x6f0);
const two = (n) => String(n).padStart(2, '0'), DAY = 864e5, utc = (iso) => Date.parse(iso + 'T00:00:00Z'), isoOf = (t) => new Date(t).toISOString().slice(0, 10);
const real = (y, m, d) => { const s = `${y}-${two(m)}-${two(d)}`; return m >= 1 && m <= 12 && d >= 1 && !isNaN(utc(s)) && isoOf(utc(s)) === s ? s : null; };

// ---------- التاريخ بأي شكل يكتبه ----------
const MON = ['يناير', 'فبراير', 'مارس', '[أاإ]بريل', 'مايو', 'يوني[وه]', 'يولي[وه]', '[أا]غسطس', 'سبتمبر', '[أا]كتوبر', 'نوفمبر', 'ديسمبر'];
const HIJ = ['محرم', 'صفر', 'ربيع ال[أا]ول', 'ربيع (?:الثاني|ال[آأا]خر)', 'جماد[ىي] ال[أا]ول[ىي]?', 'جماد[ىي] (?:الثاني[ةه]?|ال[آأا]خر[ةه]?)', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذ[وي] القعد[ةه]', 'ذ[وي] الحج[ةه]'];
const WEEK = ['ال[أا]حد', 'ال[إا]ثنين', 'الثلاثاء?', 'ال[أا]ربعاء?', 'الخميس', 'الجمع[ةه]', 'السبت'], NEXT = '(?:الجاي[ةه]?|القادم[ةه]?|المقبل[ةه]?|اللي جاي[ةه]?)', LAST = '(?:الماضي[ةه]?|الفائت[ةه]?|اللي فات(?:ت)?|اللي راح(?:ت)?)';
const B = '(?<![\\u0621-\\u064a0-9])', E = '(?![\\u0621-\\u064a0-9])', which = (list, s) => list.findIndex((x) => new RegExp(`^${x}$`).test(s)) + 1;
/** سنة ما انكتبت: أقرب وحدة لليوم */
const near = (m, d, today) => { const y = +today.slice(0, 4), t = utc(today); return [y - 1, y, y + 1].map((x) => real(x, m, d)).filter(Boolean).sort((a, b) => Math.abs(utc(a) - t) - Math.abs(utc(b) - t))[0] ?? null; };
let hijri = null;
function fromHijri(y, m, d, today) {
  try { hijri ??= new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' }); } catch { return null; }
  const mid = y ? Date.UTC(622, 6, 19) + Math.round((y - 1) * 354.36707 + (m - 1) * 29.5306 + d - 1) * DAY : utc(today), span = y ? 6 : 190;
  for (let i = 0; i <= span; i++) for (const t of i ? [mid - i * DAY, mid + i * DAY] : [mid]) { const p = Object.fromEntries(hijri.formatToParts(t).map((x) => [x.type, x.value])); if (+p.day === d && +p.month === m && (!y || parseInt(p.year, 10) === y)) return isoOf(t); } return null;
}
/** { iso, hit } أول تاريخ في الكلام، أو null. alone: السطر كله عن الموعد، فـ«اليوم» و«الخميس» تنحسب */
export function findDate(raw, today, alone = false) {
  const s = west(raw), at = (re) => s.match(new RegExp(re)), out = (iso, m) => (iso ? { iso, hit: raw.slice(m.index, m.index + m[0].length) } : null); let m, r;
  if ((m = at('(20\\d\\d)[-/.](\\d{1,2})[-/.](\\d{1,2})')) && (r = out(real(+m[1], +m[2], +m[3]), m))) return r;
  if ((m = at('(?<!\\d)(\\d{1,2})\\s*[-/.]\\s*(\\d{1,2})\\s*[-/.]\\s*(20\\d\\d|\\d\\d)(?!\\d)'))) { const y = +m[3] < 100 ? 2000 + +m[3] : +m[3]; if ((r = out(real(y, +m[2], +m[1]) ?? real(y, +m[1], +m[2]), m))) return r; }
  if ((m = at(`(?<!\\d)(\\d{1,2})(?:\\s*(?:و|-|–|إلى|الى)\\s*\\d{1,2})?\\s+(?:من\\s+)?(${MON.join('|')})${E}(?:\\s*[،,]?\\s*(20\\d\\d))?(?:\\s*م${E})?`))) { const mo = which(MON, m[2]); if ((r = out(m[3] ? real(+m[3], mo, +m[1]) : near(mo, +m[1], today), m))) return r; }
  if ((m = at(`(?<!\\d)(\\d{1,2})\\s+(?:من\\s+)?(${HIJ.join('|')})${E}(?:\\s*[،,]?\\s*(1[34]\\d\\d))?(?:\\s*هـ?${E})?`)) && (r = out(fromHijri(m[3] ? +m[3] : null, which(HIJ, m[2]), +m[1], today), m))) return r;
  const t = utc(today), dow = new Date(t).getUTCDay();
  if ((m = at(`${B}(?:يوم\\s+)?(${WEEK.join('|')})\\s+(${NEXT}|${LAST})${E}`))) { const w = which(WEEK, m[1]) - 1, fwd = new RegExp(`^${NEXT}$`).test(m[2]); return out(isoOf(t + (fwd ? ((w - dow + 7) % 7 || 7) : -((dow - w + 7) % 7 || 7)) * DAY), m); }
  if ((m = at(`${B}(بعد\\s+بكر[ةه]|بكر[ةه]|غد[اًا]*|أمس|امس)${E}`))) return out(isoOf(t + (/^بعد/.test(m[1]) ? 2 : /مس$/.test(m[1]) ? -1 : 1) * DAY), m);
  if (alone && (m = at(`${B}(?:يوم\\s+)?(${WEEK.join('|')})${E}`))) { const w = which(WEEK, m[1]) - 1; return out(isoOf(t + ((w - dow + 7) % 7) * DAY), m); }
  if (alone && (m = at(`${B}اليوم${E}`))) return out(today, m);
  if (alone && (m = at('(?<!\\d)(\\d{1,2})\\s*[-/]\\s*(\\d{1,2})(?!\\d)')) && (r = out(near(+m[2], +m[1], today) ?? near(+m[1], +m[2], today), m))) return r;
  return null;
}

// ---------- أسطر الكلام ----------
const bare = (l) => l.replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, '').replace(/\*\*|__|^#{1,4}\s+/g, '').replace(/^\s*(?:[•●▪◦*]|[-–—](?=\s))\s*/, '').replace(/[ \t\u00a0]+/g, ' ').trim();
/** لو لصق رد الـAI بسوالفه: اللي داخل مربع النسخ بس */
const unwrap = (t) => { const s = String(t ?? '').replace(/\r\n?/g, '\n'), m = [...s.matchAll(/^[ \t]*(?:```|~~~)[^\n]*\n([\s\S]*?)(?:^[ \t]*(?:```|~~~)[ \t]*$|$(?![\s\S]))/gm)].map((x) => x[1]); return (m.length ? m.join('\n') : s).replace(/^\s*\[\s*انتهى\s*\]\s*$/gm, ''); };
export const linesOf = (text) => unwrap(text).split('\n').map(bare).filter(Boolean);
/** رد الـAI على كلام موجود بأرقامه، مو شي جديد: مكانه «للـAI» */
export const isReply = (text) => /^\s*(?:\*\*)?\[\s*[\d٠-٩]+(?:\.[\d٠-٩]+)?\s*(?:-\s*en)?\s*\]/m.test(String(text ?? ''));
const TITLE = 90, short = (l) => l.length <= TITLE, strip = (l) => l.replace(/\s*[:：]$/, '');
const isQ = (l) => /[؟?]$/.test(l);

/** أسئلة وأجوبة: سطر ينتهي بـ«؟» وتحته جوابه، أو «س:» و«ج:». وأسئلة بلا أجوبة كذلك (a فاضي، و«+» تسأله عنه). { title, items } أو null */
export function faqOf(lines) {
  const ls = lines.map((l) => l.match(/^(س|ج|سؤال|جواب|السؤال|الجواب)\s*\d*\s*[:：.-]\s*(.+)$/)).map((m, i) => (m ? { q: /س/.test(m[1]), t: m[2] } : { q: isQ(lines[i]), t: lines[i].replace(/^\d{1,2}\s*[.)-]\s+/, '') }));
  const from = ls.findIndex((x) => x.q); if (from < 0 || from > 1 || (from === 1 && !short(ls[0].t))) return null;
  const items = []; for (const x of ls.slice(from)) if (x.q) items.push({ q: x.t, a: [] }); else items.at(-1).a.push(x.t);
  return items.some((x) => x.a.length) || (items.length === ls.length - from && (!from || items.length > 1)) ? { title: from ? strip(ls[0].t) : '', items: items.map((x) => ({ q: x.q, a: x.a.join('\n') })) } : null;
}
/** أوله سؤال وتحته جوابه، أو أكثر من سؤال: أسئلة في أي صفحة، حتى صفحة الفعاليات والأخبار. ومعه صورة أو خانة باسمها (التاريخ:) ممكن يكون خبر عنوانه سؤال */
export function isFaq(text, pics = []) { const ls = linesOf(text), f = faqOf(ls); return !!f && !pics.length && !ls.some((l) => /^(?:التاريخ|الموعد|الوقت|المكان|الضيف)\s*[:：]/.test(l)) && (!f.title || f.items.length > 1 || ls.some((l) => /^(?:س|سؤال|السؤال)\s*\d*\s*[:：]/.test(l))); }
const NUM = '[+~≈]?\\s*\\d[\\d.,٫٬]*\\s*[%٪+]?(?:\\s*(?:ألف|الف|مليون|مليار)(?![\\u0621-\\u064a]))?';
/** أرقام: كل سطر رقم وكم كلمة بعده («151 عضو») أو «عدد الأعضاء: 151». { title, items } أو null */
export function statsOf(lines, today = '2027-01-01') {
  const one = (l) => { const w = west(l); if (findDate(l, today)) return null; let m = w.match(new RegExp(`^(${NUM})\\s*[|:：–-]?\\s+(\\D.*)$`)); if (m && m[2].split(' ').length <= 7 && !/^[.)]/.test(m[2]) && !/^\d{1,2}\s*[.)-]\s/.test(w)) return { value: m[1].trim(), label: m[2].trim() }; m = w.match(new RegExp(`^(.{2,60}?)\\s*[:：|]\\s*(${NUM})$`)); return m ? { value: m[2].trim(), label: m[1].trim() } : null; };
  const got = lines.map(one), from = got[0] ? 0 : 1, items = got.slice(from); if (!items.length || items.some((x) => !x) || items.some((x) => x.value.length > 20 || x.label.length > 80) || (from && !short(lines[0]))) return null;
  return { title: from ? strip(lines[0]) : '', items };
}
/** عنوان وكلام: أول سطر قصير عنوان والباقي تحته. سطر واحد = كلام بلا عنوان */
export function textOf(lines) { return lines.length > 1 && short(lines[0]) ? { title: strip(lines[0]), body: lines.slice(1).join('\n') } : { title: '', body: lines.join('\n') }; }
/** الأقسام اللي تنفع لكلامه، الأنسب أول: [{ id, adds:[قيم القسم] }]. الصور تنحط بعد الكلام */
export function sectionsOf(text, pics = [], today) {
  if (/\[\s*(?:\+|قسم\s+جديد|جديد\s*[:：])/.test(text)) { const r = readReply(text, []); const adds = r.add.filter((a) => a.kind !== 'photos'); if (adds.length) return [{ id: 'ai', adds }]; } // رد الـAI بأقسامه، لصقه هنا
  const lines = linesOf(text), ph = pics.map((p) => ({ img: p.img, alt: p.alt ?? '' })), out = []; if (!lines.length) return pics.length ? [{ id: 'photos', adds: [{ kind: 'photos', title: '', items: ph }] }] : [];
  const faq = faqOf(lines), stats = !faq && statsOf(lines, today), plus = (x) => [x, ...(ph.length ? [{ kind: 'photos', title: '', items: ph }] : [])];
  if (faq) out.push({ id: 'faq', adds: plus({ kind: 'faq', ...faq }) }); if (stats) out.push({ id: 'stats', adds: plus({ kind: 'stats', ...stats }) });
  out.push(ph.length && lines.length === 1 && short(lines[0]) ? { id: 'photos', adds: [{ kind: 'photos', title: strip(lines[0]), items: ph.map((p) => ({ ...p, alt: p.alt || strip(lines[0]) })) }] } : { id: 'text', adds: plus({ kind: 'text', ...textOf(lines) }) });
  return out;
}

// ---------- بطاقة في قائمة: خبر، فعالية، عضو… ----------
const LAB = { date: 'التاريخ|تاريخ|اليوم|متى|الموعد', time: 'الوقت|وقت|الساعة', place: 'المكان|مكان|وين|الموقع', speaker: 'الضيف|ضيف|المتحدث|يقدمها|يقدمه|تقديم', title: 'العنوان|عنوان', name: 'الاسم|اسم', role: 'المنصب|الدور|الصفة', summary: 'الخبر|الوصف|التفاصيل|النص|الوصف القصير', body: 'الكلام|النص|التفاصيل', bio: 'النبذة|نبذة|السيرة', caption: 'وصف الصورة|الوصف', registerUrl: 'رابط التسجيل|التسجيل|للتسجيل', link: 'الرابط|رابط|حساب لينكدإن|لينكدإن', url: 'الرابط|رابط|حساب الكاتب' };
const URL1 = /(?:https?:\/\/|www\.)[^\s<>"']+/i, CLOCK = /(?:الساع[ةه]\s*)?\d{1,2}(?::\d\d)?(?:\s*(?:-|–|إلى|الى)\s*\d{1,2}(?::\d\d)?)?\s*(?:مساءً|مساء|صباحًا|صباحا|ظهرًا|ظهرا|عصرًا|عصرا|م|ص)(?![\u0621-\u064a])/;
const PLACE = /^(?:في\s+|ب)?((?:ال)?(?:قاعة|قاعه|مجمع|مركز|مسرح|مكتبة|مبنى|فندق|كلية|حديقة|صالة|معرض|غرفة|بهو|مدرج|معمل)(?![\u0621-\u064a]).*|عن\s+ب[ُ]?عد.*|أونلاين.*|اونلاين.*|زوم.*|zoom.*|teams.*)$/i;
const KIND = [['workshop', /ورش[ةه]/], ['course', /دور[ةه]/], ['visit', /زيار[ةه]/], ['initiative', /مبادر[ةه]/], ['meeting', /لقاء|جلس[ةه]|محاضر[ةه]|ندو[ةه]/]];
/** نوع الفعالية من كلامه، أو '' */
export const eventKind = (text) => KIND.find(([, re]) => re.test(linesOf(text)[0] ?? ''))?.[0] ?? KIND.find(([, re]) => re.test(text))?.[0] ?? '';
// كلمات ما تجي في اسم واحد: عنوان قسم أو جملة ما ينحسبون عضو جديد
const NOTNAME = /(?:^|\s)(?:عن|في|من|على|إلى|الى|هذا|هذي|هذه|مع|كل|كيف|وش|ليش|اللي|قسم|لجنة|فريق|نبذة|عنوان|أعضاء|الأعضاء|النادي|نادي|برنامج|ورشة|لقاء|جديد|شروط|خطوات)(?=\s|$)|[\u0621-\u064a]{3,}\.$/;
const personName = (l) => !NOTNAME.test(l) && l.length <= 50 && /^[\u0621-\u064a\u064b-\u0652ـA-Za-z.'’ -]+$/.test(l) && l.trim().split(/\s+/).length >= 2 && l.trim().split(/\s+/).length <= 7;
const keysOf = (spec) => new Map(spec.map((f) => [f.k, f]));
/** ينفع يصير من هالنوع؟ */
export function fits(spec, text, pics = []) {
  const K = keysOf(spec), ls = linesOf(text); if (K.has('caption')) return pics.length > 0; if (K.has('value') && K.has('label')) return !!statsOf(ls); if (!ls.length) return false;
  if (K.has('')) return spec[0].type === 'long' || ls.every((l) => personName(l.replace(/^\d{1,2}\s*[.)-]\s+/, ''))); if (K.has('name') && !K.has('bio') && (ls.filter((l) => !URL1.test(l)).length > 2 || (ls[1] ?? '').length > 45 || /[\u0621-\u064a]{3,}\.$/.test(ls[1] ?? ''))) return false; if (K.has('name')) return personName(ls[0].split(/\s*(?:[،,|:]|\s[-–]\s)\s*/)[0].replace(new RegExp(`^(?:${LAB.name})$`), 'اسم الشخص')); return true;
}
/** { adds:[خانات كل بطاقة], miss:[الخانات الناقصة بترتيب سؤالها] } */
export function cardsOf(spec, text, pics = [], { today, now = false, ask = [] } = {}) {
  const K = keysOf(spec), raw = linesOf(text), pic = spec.find((f) => f.type === 'image')?.k, ph = (i, alt) => (pics[i] ? { [pic]: { img: pics[i].img, alt: pics[i].alt || alt || '' } } : {});
  if (K.has('')) return { adds: raw.map((l) => ({ body: l.replace(/^\d{1,2}\s*[.)-]\s+/, '') })), miss: [] }; // كل سطر بند
  if (K.has('value') && K.has('label')) return { adds: (statsOf(raw, today)?.items ?? []), miss: [] };
  if (K.has('caption')) { const each = raw.length === pics.length; return { adds: pics.map((_, i) => ({ ...ph(i, each ? raw[i] : raw[0]), ...(raw.length && { caption: (each ? raw[i] : raw.join(' ')).slice(0, 200) }) })), miss: raw.length ? [] : ['caption'] }; }
  const a = {}, rest = [], long = ['summary', 'body', 'bio'].find((k) => K.has(k)), head = K.has('name') ? 'name' : 'title', urlKey = ['registerUrl', 'link', 'url'].find((k) => K.has(k)); let open = null;
  const setDate = (d) => { if (d && !a.date) a.date = d.iso; };
  for (let l of raw) {
    const lab = [...K.keys()].filter((k) => LAB[k]).map((k) => [k, l.match(new RegExp(`^(?:${LAB[k]})\\s*[:：]\\s*(.+)$`))]).find(([k, m]) => m && a[k] === undefined);
    if (lab) { const [k, m] = lab, v = m[1].trim(); open = null; if (k === 'date') { const d = findDate(v, today, true); if (d) { setDate(d); const t = K.has('time') && !a.time && v.replace(d.hit, '').match(CLOCK); if (t) a.time = t[0].trim(); continue; } } else if (/url|link/i.test(k)) { const u = v.match(URL1); if (u) { a[k] = u[0]; continue; } } else { a[k] = v; if (k === long) open = k; continue; } }
    if (urlKey && !a[urlKey] && URL1.test(l) && l.replace(URL1, '').replace(/[:：\s]/g, '').length < 18) { a[urlKey] = l.match(URL1)[0]; continue; }
    if (K.has('date') && l.length <= 90) { // سطر عن الموعد والمكان بس: يروح لخاناته وما يبقى في الكلام
      const d = findDate(l, today, l.split(' ').length <= 3), t = K.has('time') ? l.replace(d?.hit ?? '\0', ' ').match(CLOCK) : null; let left = l.replace(d?.hit ?? '\0', ' '); if (t) left = left.replace(t[0], ' ');
      left = left.replace(new RegExp(`${B}(?:يوم|بتاريخ|الموافق|${WEEK.join('|')})${E}`, 'g'), ' ').replace(/^[\s،,.\-–|()]+|[\s،,.\-–|()]+$/g, '').replace(/\s+/g, ' ').trim(); const p = K.has('place') && !a.place && left.match(PLACE);
      if ((d || t || p) && (!left || (p && left.length <= 70))) { setDate(d); if (t && !a.time) a.time = t[0].trim(); if (p) a.place = p[1].trim(); continue; }
    }
    if (open) a[open] += '\n' + l; else rest.push(l);
  }
  if (K.has('date') && !a.date) setDate(findDate(rest.join('\n'), today));
  if (!a[head] && rest.length) {
    if (head === 'name' && rest.length === 1) { const [n, ...r] = rest[0].split(/\s*(?:[،,|:]|\s[-–]\s)\s*/); a.name = n; if (r.length && K.has('role')) a.role = r.join('، '); rest.shift(); }
    else if (short(rest[0])) a[head] = strip(rest.shift()); else { const m = rest[0].match(/^(.{8,90}?[.!؟])\s+(\S[\s\S]*)$/); if (m) { a[head] = m[1].replace(/\.$/, ''); rest[0] = m[2]; } }
  }
  if (head === 'name' && K.has('role') && !a.role && rest.length) a.role = rest.shift();
  if (long && rest.length) a[long] = [a[long], ...rest].filter(Boolean).join('\n');
  if (K.has('kind')) { const k = eventKind(text); if (k && K.get('kind').options?.some((o) => o[0] === k)) a.kind = k; }
  if (now && K.has('date') && !a.date) a.date = today; if (K.has('registrationOpen') && a.registerUrl && a.date >= today) a.registrationOpen = true; if (a[urlKey] && /^www\./i.test(a[urlKey])) a[urlKey] = 'https://' + a[urlKey];
  if (pic) Object.assign(a, ph(0, a[head]));
  const order = [head, 'date', 'place', 'role', long, ...K.keys()].filter((k, i, l) => K.has(k) && l.indexOf(k) === i);
  return { adds: [a], miss: order.filter((k) => a[k] === undefined && (K.get(k).req || ask.includes(k))) };
}
