// كلام الـAI رايح وجاي، بلا أي اعتماد على الصفحة: يكتب المنسوخ، ويقرأ الرد مثل ما يجي من الجوال فعلًا
// (داخل مربع نسخ أو بدونه، نقاط بدل أرقام، أرقام عربية، كلام زيادة، جدول، أسطر ملزوقة في سطر).
// الجزء = { n:'2' أو '3.14', label:'عنوان', text:'الكلام الحالي', lock:true لو «لا تلمس هذا», en:true لو باقي إنجليزيه }

const HIDDEN = /[\u00ad\u061c\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff\ufe0f]/g;
const west = (s) => s.replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, (d) => d.charCodeAt(0) - 0x6f0);
const D = '[0-9٠-٩۰-۹]{1,3}', NUM = `${D}(?:[._/٫]${D})?`, EN = 'en|eng|english|الإنجليزي|إنجليزي|الانجليزي|انجليزي';
// [2] و[٢] و[2-en] وen[2] و**[2]:**
const LABEL = new RegExp(`^[^\\p{L}\\p{N}\\[]*(?:${D}[.)-]\\s*)?(?:(${EN})\\s*)?\\[\\s*(?:رقم|جزء|الجزء)?\\s*(${NUM})\\s*[-–_:،,\\s]*(${EN})?\\s*\\]\\s*(?:\\(?(${EN})\\)?\\s*(?=[:：]))?[*_\`]*\\s*[:：|=–-]*\\s*(.*)$`, 'iu');
const INLINE = new RegExp(`[ \\t]+(?=(?:(?:${EN})\\s*)?\\[\\s*${NUM}\\s*[-–_\\s]*(?:${EN})?\\s*\\])`, 'giu');
// بلا أقواس: «2. كلام» أو «(2) كلام» أو «| 2 | كلام |» أو «الجزء 2: كلام»
const LOOSE = new RegExp(`^[\\s>*•·#_|-]*(?:الجزء|جزء|رقم)?\\s*\\(?(${D})\\)?\\s*(?:[-–]?\\s*(${EN}))?[*_]*\\s*[.):|–-]+[*_]*\\s*(.+)$`, 'iu');
const END = /^[^\p{L}\p{N}]*(?:انتهى|النهاية|خلص|end)[^\p{L}\p{N}]*$/iu;
const KINDS = [['faq', /سؤال|أسئلة|اسئلة|شائعة/], ['photos', /صور|ألبوم|البوم/], ['stats', /أرقام|ارقام/], ['text', /نص|كلام|فقرة/]];
const ORDER = /^[^\p{L}\p{N}\[]*\[?\s*(?:ال)?ترتيب(?:\s+الجديد)?\s*\]?[*_]*\s*[:：]?\s*(.*)$/u;
const ADD = /^[^\p{L}\p{N}\[]*\[\s*(?:\+|قسم\s+جديد|جديد)\s*[:：-]?\s*([^\]]*)\]\s*[:：]?\s*(.*)$/u;

const blocksOf = (raw) => { // المكتوب داخل مربعات النسخ، لو فيها أجزاء
  const out = []; let cur = null;
  for (const l of raw.split('\n')) { if (/^\s*(?:>\s*)?(?:```|~~~)/.test(l)) { if (cur) { out.push(cur.join('\n')); cur = null; } else cur = []; } else if (cur) cur.push(l); }
  if (cur) out.push(cur.join('\n'));
  return out.filter((b) => b.split('\n').some((l) => LABEL.test(l) || ORDER.test(l) || ADD.test(l) || LOOSE.test(l)));
};
const trimQ = (s, was) => { const m = s.match(/^(?:«([^«»]*)»|"([^"]*)"|“([^“”]*)”|'([^']*)')[.،]?$/); return m && !/^[«"“']/.test(was) ? (m[1] ?? m[2] ?? m[3] ?? m[4]) : s; };
const ECHO = /^(?:النص الجديد|الكلام الجديد|النص المقترح|الجديد|المقترح|بعد|النص|نص|new)\s*[:：]\s*/i;
// «تبي أعدّل شي ثاني؟» بعد آخر جزء: تروح حتى لو لزقت في الكلام نفسه
const CHAT = '(?:تبي(?:ني|ه|ها)?|تحب|تبغى|هل (?:تبي|تحب|تريد|ترغب|أعدل|أعدّل)|لو (?:تبي|حاب|حبيت|بغيت|عندك|فيه)|إذا (?:تبي|حاب|حبيت|كان|أردت)|اذا (?:تبي|حاب)|أقدر|اقدر|خبرني|قل لي|قول لي|بلغني|أي (?:تعديل|شي) ثاني|تمام كذا|let me know|would you|want me|do you want|feel free|if you)';
const CHAT_LINE = new RegExp(`^[^\\p{L}]*${CHAT}(?![\\p{L}])`, 'iu'), CHAT_TAIL = new RegExp(`(?<=[.؟?!…»")\\]]|^.{12,}?)\\s+${CHAT}(?![\\p{L}])[^.؟?!]*[؟?]\\s*[\\p{Extended_Pictographic}]*\\s*$`, 'iu');
function dropChat(lines, was) { const ls = [...lines]; while (ls.length > 1 && (!ls.at(-1).trim() || (CHAT_LINE.test(ls.at(-1)) && !CHAT_LINE.test(was.split('\n').at(-1))))) ls.pop(); if (ls.length && !CHAT_TAIL.test(was)) ls.push(ls.pop().replace(CHAT_TAIL, '')); return ls; }
/** ينظف كلام جزء واحد من زيادات الـAI */
function tidy(lines, part, whole) {
  let ls = lines.map((l) => l.replace(/\s*\|\s*$/, '').replace(/^\s*\|\s*/, '').trimEnd());
  while (ls.length && !ls[0].trim()) ls.shift();
  const multi = part.text.includes('\n');
  if (!whole && !multi) { const i = ls.findIndex((l) => !l.trim()); if (i >= 0) ls = ls.slice(0, i); } // بلا علامة نهاية: أول فقرة بس، والباقي سوالف
  const bare = (l) => l.replace(/\*\*|__|`/g, '').replace(/^\s*(?:[*•·>]|[-–](?=\s))\s*/, '').trim();
  ls = ls.map(bare).filter((l) => l || multi);
  const i = ls.findIndex((l) => ECHO.test(l)); if (i > 0 && /^(?:القديم|قبل|الحالي|old)\s*[:：]/i.test(ls[0])) ls = ls.slice(i);
  let s = ls.join(multi ? '\n' : ' ').replace(/[ \t]+/g, ' ').trim();
  if (part.label) { const e = s.match(/^\(([^)]{1,20})\)\s*[:：]?\s*/); if (e && e[1] === part.label) s = s.slice(e[0].length); else if (s.startsWith(part.label + ':')) s = s.slice(part.label.length + 1).trim(); }
  if (!ECHO.test(part.text)) s = s.replace(ECHO, '');
  const ar = s.split(/\s*(?:→|=>|⟵|⇐|←)\s*/); if (ar.length === 2 && plain(ar[0]) === plain(part.text)) s = ar[1];
  return trimQ(s.trim(), part.text).trim();
}
const plain = (s) => String(s ?? '').replace(/[«»"“”'\s]+/g, ' ').trim();

/** يقرأ الرد. يرجّع { edits:[{n,now,en}], order:[أرقام الأقسام], add:[{kind,title,items|body}], left:[{n,why}], mine:لو لصق اللي نسخه هو مو الرد } */
export function readReply(raw, parts, { marks = false } = {}) {
  let text = String(raw ?? '').replace(/\r\n?/g, '\n').replace(HIDDEN, '').replace(/\u00a0/g, ' ').replace(/([0-9])\u20e3/g, '[$1]').replace(/\\([[\]_*.()-])/g, '$1').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  if (/الكلام الجديد بالعربي|^أنت تساعد (?:طالب|قسم)/m.test(text)) return { edits: [], order: null, add: [], left: [], mine: true };
  const fenced = blocksOf(text), whole0 = fenced.length > 0; if (whole0) text = fenced.join('\n');
  const by = new Map(parts.map((p) => [p.n, p])), key = (s) => west(s).replace(/[_/٫]/g, '.');
  const lines = text.replace(INLINE, '\n').replace(/[ \t]+(?=\[\s*انتهى\s*\])/g, '\n').split('\n'), strict = lines.some((l) => { const m = l.match(LABEL); return m && by.has(key(m[2])); });
  const ended = lines.some((l) => END.test(l)), got = new Map(), add = []; let order = null, cur = null, stop = false;
  for (const l of lines) {
    if (END.test(l)) { cur = null; if (got.size || order || add.length) stop = true; continue; }
    if (stop) continue;
    let m;
    if ((m = l.match(ADD)) && KINDS.some(([, re]) => re.test(m[1]))) { const k = KINDS.find(([, re]) => re.test(m[1]))[0]; cur = { lines: [], add: { kind: k, title: m[2].replace(/\*\*/g, '').trim() } }; add.push(cur); continue; }
    if ((m = l.match(ORDER)) && /[0-9٠-٩]/.test(m[1])) { order = [...west(m[1]).matchAll(/\d+/g)].map((x) => +x[0]); cur = null; continue; }
    if ((m = l.match(LABEL)) && by.has(key(m[2]))) { cur = { lines: [m[5]] }; got.set(key(m[2]) + (m[1] || m[3] || m[4] ? 'e' : ''), cur); continue; }
    if (!strict && !cur?.add && (m = l.match(LOOSE)) && by.has(west(m[1]))) { cur = { lines: [m[3]] }; got.set(west(m[1]) + (m[2] ? 'e' : ''), cur); continue; }
    cur?.lines.push(l);
  }
  const tail = [...got.values()].findLast((x) => x.lines.length); // آخر جزء في الرد هو اللي تلزق فيه السوالف
  const whole = whole0 || ended, edits = [], left = [];
  for (const p of parts) {
    const a = got.get(p.n), e = got.get(p.n + 'e'); if (!a && !e) continue; if (!whole) for (const x of [a, e]) if (x && x === tail) x.lines = dropChat(x.lines, x === a ? p.text : '');
    const now = a ? tidy(a.lines, p, whole) : '', en = e ? tidy(e.lines, { text: '' }, whole) : '';
    if (marks) { if (now) edits.push({ n: p.n, now }); continue; }
    if (p.lock) { left.push({ n: p.n, why: 'lock' }); continue; }
    if (now && plain(now) !== plain(p.text)) edits.push({ n: p.n, now, ...(en && { en }) });
    else if (en) edits.push({ n: p.n, now: p.text, en });
    else if (now) left.push({ n: p.n, why: 'same' });
  }
  return { edits, order, add: add.map(readAdd).filter(Boolean), left };
}
function readAdd({ add, lines }) {
  const ls = lines.map((l) => l.replace(/\*\*|`/g, '').replace(/^\s*[*•·-]\s+/, '').trim()).filter(Boolean);
  if (!add.title && ls.length && !/^(?:س|ج)\s*[:：]/.test(ls[0])) add.title = ls.shift();
  if (add.kind === 'faq') {
    const items = []; for (const l of ls) { const m = l.match(/^(س|ج|سؤال|جواب|السؤال|الجواب)\s*\d*\s*[:：.-]\s*(.+)$/); if (!m) { if (items.length && items.at(-1).a) items.at(-1).a += ' ' + l; continue; } if (/س/.test(m[1])) items.push({ q: m[2], a: '' }); else if (items.length) items.at(-1).a = m[2]; }
    return items.some((x) => x.a) ? { ...add, items: items.filter((x) => x.a) } : null;
  }
  if (add.kind === 'stats') { const items = ls.map((l) => l.split(/\s*[|:：]\s*/)).filter((x) => x.length > 1 && x[0]).map(([value, ...l]) => ({ value, label: l.join(' ') })); return items.length ? { ...add, items } : null; }
  if (add.kind === 'photos') return { ...add, items: [] };
  return ls.length ? { ...add, body: ls.join('\n') } : null;
}

// ---------- المنسوخ ----------
const RULES = `القواعد:
- اكتب بلهجته هو وأسلوبه. غيّر اللي يطلبه بس، وفي الباقي صحّح الإملاء لو فيه غلط.
- لا تخترع اسم ولا رقم ولا تاريخ ولا اقتباس. الناقص اسأله عنه، أو اكتبه بين قوسين مثل [سنة التأسيس].
- لو شفت معلومة شكلها غلط، اسأله «هل فيها مشكلة؟» وهو يقرر.
- كل جزء طوله قريب من طوله الحين، عشان شكل الصفحة ما يتغيّر.
- جمل قصيرة وواضحة، وبلا رموز زينة.
- كلّمه بكلام بسيط بلا أي كلمة تقنية، ولا تقول له إن الصفحة «تمام».`;
const shape = (ex) => `لما تجهز، اكتب ردك داخل مربع نسخ واحد بهذا الشكل، عشان يلصقه في الصفحة:
\`\`\`
[${ex}] الكلام الجديد بالعربي
[${ex}-en] The same text in English
[انتهى]
\`\`\`
اكتب الأجزاء اللي تغيّرت بس، وكل جزء برقمه نفسه وفي سطر واحد. واكتب الإنجليزي لكل جزء غيّرته.`;
const line = (p) => `[${p.n}] ${p.label ? `(${p.label}) ` : ''}${p.lock ? 'لا تلمس هذا: ' : ''}${p.text.replace(/\n+/g, ' / ')}`;
export const numbered = (parts) => parts.map(line).join('\n');
const sectionsText = (secs) => secs?.length > 1 ? `\nأقسام الصفحة بترتيبها الحين: ${secs.map((s, i) => `(${i + 1}) ${s}`).join('، ')}\nلو طلب يغيّر ترتيبها، زد سطر مثل: [ترتيب] 2، 1، 3\nولو طلب قسم جديد، زد واحد من هذي:\n[قسم جديد: أسئلة] العنوان\nس: السؤال\nج: الجواب\n[قسم جديد: أرقام] العنوان\n129 | وش يعني الرقم\n[قسم جديد: نص] العنوان\nالكلام` : '';

// شي جديد كامل (خبر، فعالية، قسم): يكتبه بشكل تفهمه خانة «+» (guess.js)
const FRESH = 'لو طلب شي جديد ينزاد (خبر أو فعالية أو قسم)، اكتبه له لحاله في مربع نسخ بلا أرقام، وقل له يلصقه في «+» على الصفحة: أول سطر العنوان، وتحته الكلام. وللخبر أو الفعالية سطر «التاريخ: »، وللفعالية سطر «المكان: » بعد. وللأسئلة كل سؤال وتحته جوابه.';
/** «للـAI» على مكان واحد */
export const placePrompt = ({ page, place, q, here, parts, sections }) => `أنت تساعد طالب متطوع يشتغل على صفحة في موقع نادي التمويل والاستثمار بجامعة الملك عبدالعزيز.
أول رد لك سؤال واحد بس: «وش تبي تسوي؟» وانتظر جوابه. لا تقترح ولا تكتب شي قبله.

الصفحة: ${page}${q ? `\nالسؤال اللي تجاوبه الصفحة: ${q}` : ''}
المكان: ${place}${here ? `\nهو ضغط على الجزء [${here}]` : ''}

الكلام الحين:
${numbered(parts)}
${sectionsText(sections)}
${parts.some((p) => p.lock) ? 'الأجزاء المكتوب عليها «لا تلمس هذا» عاجبته. اشتغل على الباقي وخلها مثل ما هي.\n' : ''}
${RULES}

${shape(here || parts.find((p) => !p.lock)?.n || '1')}

${FRESH}`;

/** «ألهمني»: يدوّر أمثلة لنفس النوع، وبعدها نفس الطريق */
export const inspirePrompt = (o, sites) => `أنت تساعد طالب متطوع من «${o.dept}» يبي فكرة لقسم «${o.place}» في صفحة «${o.page}» من موقع نادي طلابي للتمويل والاستثمار.
ورّه أمثلة حلوة لنفس النوع من القسم في مواقع ثانية، وركّز على: ${o.seek}. وقل له في كل مثال وش الحلو فيه بسطر. ابدأ بهذي: ${sites.join('، ')}. لو ما تقدر تفتح موقع قل له، ولا تخمّن وش فيه.
بعدها اسأله: «أي فكرة عجبتك؟» واكتبها له بكلام ناديه هو، مو منقولة.

الكلام الحين:
${numbered(o.parts)}
${sectionsText(o.sections)}

${RULES}

${shape(o.parts.find((p) => !p.lock)?.n || '1')}`;

/** عنوان الصفحة ووصفها في قوقل */
export const googlePrompt = ({ page, q, parts, body }) => `اكتب عنوان ووصف صفحة «${page}» من موقع نادي التمويل والاستثمار بجامعة الملك عبدالعزيز، مثل ما بيطلعون في قوقل.
اللي يقراهم طالب يدوّر وما يعرف النادي.${q ? `\nالسؤال اللي تجاوبه الصفحة: ${q}` : ''}

الحين:
${numbered(parts)}

كلام الصفحة:
${body.map((t) => '- ' + t.replace(/\n+/g, ' / ')).join('\n')}

- العنوان 50 حرف بالكثير، وبلا اسم النادي لأنه ينضاف لحاله.
- الوصف بين 50 و150 حرف، ويقول وش يلقى في الصفحة.
- من كلام الصفحة بس. لا تزيد اسم ولا رقم ولا وعد ما هو فيها.

اكتب ردك داخل مربع نسخ واحد بهذا الشكل:
\`\`\`
[1] العنوان
[1-en] Title in English
[2] الوصف
[2-en] Description in English
[انتهى]
\`\`\``;

/** «انسخ السبب للـAI» على أي شي ما نزل */
export const failPrompt = ({ page, why, parts }) => `طالب متطوع عدّل صفحة «${page}» في موقع النادي، والتعديل ما نزل. صلّحه له، ولا تشرح له شي تقني.

السبب مثل ما وصلنا: ${why}

اللي كتبه:
${numbered(parts)}

صلّح اللي وقّفه بس، وخل كلامه مثل ما هو.
${RULES}

${shape(parts[0]?.n || '1')}`;

/** الإنجليزي الناقص لصفحة وحدة */
export const englishPrompt = ({ page, parts }) => `هذي أجزاء من صفحة «${page}» في موقع نادي التمويل والاستثمار بجامعة الملك عبدالعزيز (Finance & Investment Club, King Abdulaziz University). اكتب إنجليزي كل جزء: بسيط وواضح ويقراه طالب. الأسماء والأرقام تبقى مثل ما هي، ولا تزيد معلومة.

${numbered(parts)}

اكتب ردك داخل مربع نسخ واحد بهذا الشكل:
\`\`\`
[${parts[0]?.n || '1'}-en] English text
[انتهى]
\`\`\``;

export const VISITORS = { new: ['طالب مستجد', 'أول أسبوع له في الجامعة. ما يعرف النادي ولا يعرف كلام المال. يبي يعرف: هذا لي؟ وكيف أدخل؟'], company: ['شركة', 'موظف في شركة يفكر يتعاون مع النادي. وقته دقيقتين. يبي يعرف: مين أنتم، ووش أستفيد، ومين أكلّم؟'], alumni: ['خريج', 'تخرج قبل كم سنة ويشتغل. يبي يعرف: لي مكان هنا؟ ووش المطلوب مني؟'] };
const markShape = (n, a, b) => `اكتبها داخل مربع نسخ واحد، كل سطر برقم الجزء:
\`\`\`
[${n}] ${a}
[انتهى]
\`\`\`
${b}`;
const LAST = 'هذا اللي لقيته، والباقي مرّ عليه بنفسك';
/** الزائر التمثيلي */
export const visitPrompt = ({ page, parts, who }) => `امش صفحة «${page}» من موقع نادي التمويل والاستثمار كأنك ${VISITORS[who][0]}: ${VISITORS[who][1]}

الصفحة من فوق لتحت:
${numbered(parts)}

أول شي قل بسطرين وش فهمت من الصفحة. وبعدها الأماكن اللي ضعت فيها أو ما فهمتها، 7 بالكثير، وليش.
${markShape(parts[0]?.n || '1', 'ضعت هنا لأن…', `لا تصحّح كلامهم ولا تكتب بديل، بس قل وين ضعت. ولا تقول عن شي إنه «تمام». آخر سطر بعد المربع: «${LAST}».`)}`;

/** الملف الكامل: كل صفحات القسم بكلامها. والفحص الأول نفسه ومعه طلب محدد */
export const fullFile = ({ dept, pages, check }) => `أنت تساعد قسم «${dept}» في نادي التمويل والاستثمار بجامعة الملك عبدالعزيز يطوّر صفحاته في موقع النادي. هم متطوعين ومو مبرمجين.

${check ? `ابدأ بالفحص لحالك بلا أسئلة. لو عندك من محادثاته السابقة شي يخص النادي بس، قارنه بالصفحات، ولو اختلفوا اعرض الاثنين وهو يختار. لا تذكر أي شي ثاني عنه.
اكتب له ثلاث خانات: «مخالف» و«يبيله تعديل» و«مو متأكد»، ومع كل شي السبب ومن وين جبته. لا تكتب خانة للأشياء الزينة، ولا تقول عن شي إنه «تمام».
بعدها ${markShape(pages[0]?.parts[0]?.n || '1.1', 'يبيله تعديل: السبب', `آخر سطر دايمًا: «${LAST}».`)}` : `أول رد لك سؤال واحد بس: «وش تبي تسوي في صفحتك؟» وانتظر جوابه.
وبعدها امش معه صفحة صفحة، وشي واحد كل مرة بهالترتيب: هل الزائر يفهم الصفحة من أولها، ثم الأزرار والروابط، ثم الكلام والمعلومات، ثم الشكل والترتيب، ثم نظرة أخيرة. اعرف وين وصلتوا وكمّل من عنده، ولا تسمّي له خطوات.`}

${RULES}
- كل قسم بصفحاته. لا تقترح زر أو رابط لصفحة قسم ثاني.
${check ? '' : `\n${shape(pages[0]?.parts[0]?.n || '1.1')}\n\n${FRESH}\n`}
${pages.map((p, i) => `====== ${i + 1}. صفحة «${p.title}»${p.q ? `\nالسؤال اللي تجاوبه: ${p.q}` : ''}\n${p.sections?.length > 1 ? `أقسامها: ${p.sections.join('، ')}\n` : ''}${numbered(p.parts)}`).join('\n\n')}
`;
