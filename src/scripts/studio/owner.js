// القائد وأصحاب الموقع: خريطة الموقع بالألوان، والروابط الخاصة ورسالة البداية، وقاعدة النشر، وقفل الإطلاق وفحصه الأخير، وملف التسليم.
// ومعها اللي للكل داخل «المزيد»: «خل أحد يشوفها» و«اسأل».
import { S, api, h, go, sheet, toast, why, addButton, nameOf, allMine, refresh } from './core.js';
import { DEPTS, deptOfPage } from '../../lib/studio-depts.js';
import { btn, kids, count, copy, ago, who, waButton, checks, screens, probe, openMarks, LAST } from './marks.js';
import { visit, saveFile } from './ai.js';
import { act, boss, sentSheet } from './team.js';

const isOwner = () => S.me?.role === 'owner';
const SAYS = { done: 'خلصوها', work: 'شغّالين عليها', new: 'ما بدأت' };

// ---------- خريطة الموقع (9، 26) ----------
function siteMap() {
  const open = (d) => [...new Set([...DEPTS[d].pages, ...Object.keys(S.map.pages).filter((p) => deptOfPage(p) === d && !DEPTS[d].under.some((u) => p.startsWith(u)))])].filter((p) => S.map.pages[p]), all = Object.keys(DEPTS).flatMap(open), done = all.filter((p) => S.pages[p]?.state === 'done').length;
  const tile = (p) => { const st = S.pages[p]?.state ?? 'new', notes = S.notes.filter((n) => !n.done && n.page === p).length, w = S.batches.filter((b) => b.state === 'wait' && b.page === p).length;
    return h('button', { type: 'button', class: 'st-tile', 'data-state': st, 'data-page': p, onclick: () => { s.close(); go(p); } }, h('b', {}, nameOf(p)), h('small', {}, [SAYS[st], w && count(w, 'إرسال ينتظر', 'إرسالين تنتظر', 'إرسالات تنتظر'), notes && count(notes, 'ملاحظة', 'ملاحظتين', 'ملاحظات')].filter(Boolean).join(' · '))); };
  const s = sheet({ title: 'خريطة الموقع', cls: 'full', body: kids(
    S.key && S.key !== 'ok' && h('p', { class: 'st-note warn' }, S.key === 'old' ? 'المفتاح يبي له تجديد. لين يتجدد، كل اللي ينتشر محفوظ وينتظر.' : 'مفتاح النشر ما انحط للحين. كل اللي ينتشر محفوظ وينتظر.'),
    h('div', { class: 'st-acts' }, [['الفريق وروابطه', () => team()], ['أسئلة الصفحات', asksSheet], ['ملف التسليم', handover], [S.frozen ? 'التعديل موقوف' : 'قفل الإطلاق', launch]].map(([t, run]) => h('button', { type: 'button', class: 'st-chip', onclick: run }, t))),
    h('p', { class: 'st-why' }, `خلصت ${done} من ${all.length} صفحة. اضغط أي صفحة وتنفتح لك.`),
    ...Object.entries(DEPTS).map(([d, { name }]) => h('section', { class: 'st-dept' }, h('h3', {}, name), h('div', { class: 'st-tiles' }, open(d).map(tile)))),
  ) });
}

// ---------- الفريق والروابط (5، 43) وقاعدة النشر (4) ----------
const startText = (name, dept, role, k) => `هلا ${name}، هذا رابطك لصفحات ${DEPTS[dept].name} في موقع النادي:\n${location.origin}/studio#k=${k}\n\nافتحه من جوالك، واضغط على أي شي تبي تغيّره واكتب. ولما يعجبك اضغط «انشر».${role === 'lead' ? '\nومن «المزيد» تسوي روابط لفريقك.' : ''}\nالرابط لك بس، لا ترسله لأحد.`;
function linkReady(m, k) {
  const text = startText(m.name, m.dept, m.role, k);
  sheet({ title: `رابط ${m.name} جاهز`, body: kids(h('p', { class: 'st-why' }, 'الرابط يطلع مرة وحدة. لو ضاع سوّ له واحد جديد، والقديم يوقف.'), h('pre', { class: 'st-msg' }, text), h('div', { class: 'st-acts' }, waButton('أرسلها واتساب', text, true), btn('انسخ الرسالة', () => copy(text)))), actions: [{ label: 'رجوع للفريق', run: () => { team(m.dept); return false; } }] });
}
async function newLink(body, m, path = 'member') { try { const j = await api(path, body); linkReady(m, j.k); } catch (e) { toast(e.field === 'name' ? 'اكتب الاسم بحروف، بلا أرقام.' : why(e)); } }
function sure(title, text, label, run) { sheet({ title, body: h('p', {}, text), actions: [{ label, kind: 'warn', run }, { label: 'لا', run: () => { team(); return false; } }] }); }
let dept = null;
function team(d = dept ?? (S.dept === 'all' ? 'events' : S.dept)) {
  dept = d; const mine = S.members.filter((m) => m.dept === d && m.on), rule = S.dept === 'all' ? S.rules?.[d] : S.rule;
  const name = h('input', { class: 'st-in', type: 'text', maxlength: '40', autocomplete: 'off', 'aria-label': 'الاسم', placeholder: 'الاسم' }); let role = isOwner() && d !== 'all' && !mine.some((m) => m.role === 'lead') ? 'lead' : d === 'all' ? 'owner' : 'member';
  const pick = (n, v, label, cur, run) => h('label', {}, h('input', { type: 'radio', name: n, value: v, checked: v === cur, onchange: run }), h('span', {}, label));
  const row = (m) => h('li', {}, h('div', { class: 'tx' }, h('b', {}, m.name), h('small', {}, m.id === S.me.id ? 'أنت' : m.role === 'lead' ? 'القائد' : m.role === 'owner' ? 'الموقع كامل' : 'عضو')), m.id !== S.me.id && (isOwner() || m.role === 'member') && [btn('رابط جديد', () => sure(`رابط جديد لـ${m.name}؟`, 'رابطه الحالي يوقف، ويشتغل الجديد بس.', 'سوّ الجديد', async () => { await newLink({ id: m.id }, m, 'member-link'); return false; })), btn('وقّفه', () => sure(`توقّف رابط ${m.name}؟`, 'ما يقدر يدخل بعدها. شغله اللي نزل يبقى مثل ما هو.', 'وقّفه', async () => { if (await act('member-off', { id: m.id }, 'وقف رابطه.')) team(); return false; }))]);
  sheet({ title: 'الفريق وروابطه', body: kids(
    S.dept === 'all' && h('fieldset', { class: 'st-pick' }, h('legend', {}, 'القسم'), Object.entries(DEPTS).map(([k, v]) => pick('st-dept', k, v.name, d, () => team(k)))),
    h('form', { class: 'st-set', onsubmit: (e) => { e.preventDefault(); const n = name.value.trim(); if (!n) return name.focus(); newLink({ name: n, role, dept: d }, { name: n, role, dept: d }); } }, h('label', { class: 'st-f' }, 'رابط لواحد جديد', name),
      isOwner() && d !== 'all' && h('fieldset', { class: 'st-pick' }, h('legend', {}, 'هو'), pick('st-role', 'lead', 'القائد', role, () => { role = 'lead'; }), pick('st-role', 'member', 'عضو', role, () => { role = 'member'; })), h('button', { type: 'submit', class: 'st-btn main' }, 'سوّ رابطه')),
    h('ul', { class: 'st-list st-people' }, mine.map(row)),
    d !== 'all' && h('fieldset', { class: 'st-pick st-rule' }, h('legend', {}, 'لما ينشر عضو'), pick('st-rule', 'direct', 'ينزل على طول', rule, () => act('rule', { v: 'direct', dept: d }, 'صار ينزل على طول.')), pick('st-rule', 'lead', 'يمر على القائد أول', rule, () => act('rule', { v: 'lead', dept: d }, 'صار يمر على القائد أول.'))),
  ) });
}

// ---------- أسئلة الصفحات: تنلصق مرة وحدة، وما تدخل ملفات الموقع ----------
/** يقرأ القائمة مثل ما تجي: سطر لكل سؤال { id: x, page: y, q: "…" }، أو JSON */
export function readAsks(text) {
  try { const j = JSON.parse(text); return (Array.isArray(j) ? j : j.items).filter((x) => x?.id); } catch { /* مو JSON */ }
  return text.split('\n').map((l) => l.match(/^\s*-?\s*\{(.*)\}\s*,?\s*$/)?.[1]).filter(Boolean).map((l) => Object.fromEntries([...l.matchAll(/([a-z]+)\s*:\s*(?:"((?:[^"\\]|\\.)*)"|'([^']*)'|([^,]+?))\s*(?=,\s*[a-z]+\s*:|$)/g)].map((m) => [m[1], (m[2]?.replace(/\\(.)/g, '$1') ?? m[3] ?? m[4]).trim()]))).filter((x) => x.id && x.page && x.q);
}
function asksSheet() {
  const box = h('textarea', { class: 'st-in', rows: '8', 'aria-label': 'الأسئلة', placeholder: 'الصق القائمة هنا' }), say = h('p', { class: 'st-err', role: 'alert' });
  sheet({ title: 'أسئلة الصفحات', body: kids(h('p', { class: 'st-why' }, `كل سؤال يطلع لصاحب صفحته بس، على مكانه. ${S.ask?.length ? `الموجود الحين ${count(S.ask.length, 'سؤال', 'سؤالين', 'أسئلة')}، والجديد ياخذ مكانها.` : ''}`), box, say), actions: [{ label: 'حطها', kind: 'main', run: async () => {
    const items = readAsks(box.value).map((x) => ({ ...x, ...(!x.find && !x.aid && { aid: `p:${x.page}` }) })); if (!items.length) { say.textContent = 'ما لقيت فيها أسئلة. الصق القائمة كاملة.'; return false; }
    try { const j = await api('asks', { items }); await refresh(); toast(`انحطت ${count(j.n, 'سؤال', 'سؤالين', 'أسئلة')}.`); } catch (e) { say.textContent = e.i !== undefined ? `السؤال رقم ${e.i + 1} فيه شي ناقص: ${items[e.i].q}` : why(e); return false; }
  } }] });
}

// ---------- قفل الإطلاق وآخر مرور (37) ----------
let walk = 0;
function launch() {
  if (S.frozen) return sheet({ title: 'التعديل موقوف', body: kids(h('p', {}, `موقوف من ${ago(S.frozen.at)}. الملاحظات والأسئلة شغّالة.`)), actions: [{ label: 'افتح التعديل', kind: 'main', run: async () => !!(await act('freeze', { on: false }, 'انفتح التعديل للكل.')) }, { label: 'مر على الصفحات مرة ثانية', run: () => { lastPass(); return false; } }] });
  sheet({ title: 'قفل الإطلاق', body: kids(h('p', {}, 'يوقف التعديل على الموقع كله، ويمر على كل الصفحات مرة أخيرة ويعطيك اللي لقاه.'), h('p', { class: 'st-why' }, 'شغل الفريق اللي ما انتشر يبقى محفوظ، وتقدر تفتح التعديل متى ما بغيت.')), actions: [{ label: 'اقفل وابدأ المرور', kind: 'warn', run: async () => { if (await act('freeze', { on: true })) lastPass(); return false; } }, { label: 'مو الحين', run: () => {} }] });
}
async function lastPass(pages = allMine()) {
  const my = ++walk, now = h('p', { class: 'st-why', role: 'status' }), bar = h('progress', { max: String(pages.length), value: '0', 'aria-label': 'المرور على الصفحات' }), out = h('div', { class: 'st-list' });
  sheet({ title: 'آخر مرور على الموقع', cls: 'full', body: kids(now, bar, out), onclose: () => { walk++; } }); const all = [];
  for (const [i, page] of pages.entries()) {
    now.textContent = `${nameOf(page)}، ${i + 1} من ${pages.length}`; let list = null;
    try { list = await probe(page, async (L, f) => [...(await checks(L)), ...(await screens(L, f))]); } catch { /* تنكتب تحت إنها ما انفتحت */ }
    if (my !== walk) return; bar.value = i + 1; if (list && !list.length) continue; all.push(...(list ?? []).map((m) => ({ ...m, page })));
    out.append(h('details', { class: 'st-found', 'data-page': page }, h('summary', {}, h('b', {}, nameOf(page)), h('small', {}, list ? count(list.length, 'سؤال', 'سؤالين', 'أسئلة') : 'ما انفتحت معي')), (list ?? []).map((m) => h('button', { type: 'button', class: 'st-item', onclick: async () => { await go(page, m.aid); openMarks(m.aid); } }, h('span', {}, m.q), m.why && h('small', {}, m.why)))));
  }
  now.textContent = `مريت على ${count(pages.length, 'صفحة', 'صفحتين', 'صفحات')}، وطلع عندي ${all.length ? count(all.length, 'سؤال', 'سؤالين', 'أسئلة') : 'ولا سؤال'}.`; out.append(h('p', { class: 'st-last' }, LAST));
}
async function handover() { try { const j = await api('handover'); saveFile('ملف تسليم الموقع.md', j.text); sheet({ title: 'ملف التسليم', body: kids(h('p', {}, 'نزل في جهازك. فيه مين ماسك وش، ووين وصلت كل صفحة، والقرارات، وكيف يتعدّل الموقع.'), h('div', { class: 'st-acts' }, btn('انسخه', () => copy(j.text), 'main'))) }); } catch (e) { toast(why(e)); } }

// ---------- خل أحد يشوفها (20، 50) ----------
function someone() {
  const page = S.page, got = S.friends.filter((f) => f.page === page).flatMap((f) => f.answers ?? []), hold = h('div', { class: 'st-acts' });
  hold.append(btn('سوّ رابط لصديق', async (e) => { e.target.disabled = true; try { const { f } = await api('friend', { page }), url = `${location.origin}/look#f=${f}`, text = `شوف هذي الصفحة وقل لي وش فهمت منها، دقيقة وحدة بس:\n${url}`; hold.replaceChildren(waButton('أرسله واتساب', text), btn('انسخ الرابط', () => copy(url))); } catch (x) { toast(why(x)); e.target.disabled = false; } }, 'main'));
  sheet({ title: 'خل أحد يشوفها', body: kids(
    h('section', { class: 'st-step' }, h('h3', {}, 'صديق ما يعرف الموقع'), h('p', { class: 'st-why' }, 'يفتحها من جواله، ويكتب وش فهم منها، ويضغط على المكان اللي ضاع فيه. والرابط يوقف بعد أسبوعين.'), hold),
    h('section', { class: 'st-step' }, h('h3', {}, 'أو الـAI كأنه زائر'), h('div', { class: 'st-acts' }, btn('طالب مستجد', () => visit('new')), btn('شركة', () => visit('company')), btn('خريج', () => visit('alumni')))),
    got.length && h('section', { class: 'st-step' }, h('h3', {}, 'وش فهموا منها'), h('div', { class: 'st-thread' }, got.map((a) => h('p', {}, h('small', {}, `${a.who || 'زائر'} · ${ago(a.at)}${a.marks?.length ? ` · ${count(a.marks.length, 'مكان', 'مكانين', 'أماكن')} ما كانت واضحة` : ''}`), a.answer || '—')))),
  ) });
}

// ---------- اسأل (42) ----------
const FAQ = [
  ['كيف أغيّر كلام؟', 'اضغط عليه واكتب. ينحفظ لحاله.'], ['وين راح تعديلي؟', 'محفوظ لك. يبان للزوار بعد ما تضغط «انشر».'], ['كيف أرجّع تعديل؟', 'اضغط على المكان، ثم «رجّعه».'], ['كيف أرجّع الصفحة مثل أمس؟', '«المزيد»، ثم «نسخ الصفحة»، واختر اليوم.'],
  ['متى يبان اللي نشرته؟', 'لك على طول، وللزوار خلال 10 دقايق تقريبًا.'], ['المكان مقفول، وش أسوي؟', 'قائدك اعتمده. اضغط عليه واختر «اطلب فتحه».'], ['كيف أبدّل صورة؟', 'اضغط على الصورة واختر وحدة من جوالك.'], ['كيف أرتّب الصفحة؟', 'اضغط مطوّل على القسم واسحبه، أو «المزيد» ثم «رتّب».'],
  ['أبي قسم جديد', 'اضغط «+» بين قسمين واختر نوعه.'], ['ما عندي وقت أكمّل', 'اضغط على المكان، ثم «أرسلها لواحد»، واختر «كمّلها عني».'], ['كيف يساعدني الـAI؟', 'اضغط على المكان، ثم «للـAI». الصقه في الـAI حقك، والصق رده هنا.'], ['أحد ثاني يشوف شغلي؟', 'لا، لين تنشر. ولو تبي قسمك يشوفه وأنت تكتب: «المزيد»، ثم «نشتغل عليها سوا».'],
  ['العلامة الخضراء على الصفحة وش هي؟', 'سؤال أو ملاحظة أو تغيير. اضغطها. ولو هي سؤال وما فيها مشكلة اختر «لا، خلها».'], ['رابطي ضاع', 'افتحه من الواتساب. ولو ما لقيته قائدك يسوي لك واحد جديد.'],
];
const plain = (s) => s.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[\u064b-\u0652«»؟،.]/g, '');
function askMe() {
  const box = h('input', { class: 'st-in', type: 'search', 'aria-label': 'سؤالك', placeholder: 'اكتب سؤالك', oninput: () => draw() }), list = h('div', { class: 'st-faq' }), lead = S.members.find((m) => m.role === 'lead' && m.on && m.id !== S.me.id) ?? S.members.find((m) => m.role === 'owner' && m.on && m.id !== S.me.id);
  const send = async () => { const text = box.value.trim(); if (!text) { box.focus(); return toast('اكتب سؤالك فوق أول.'); } const aid = `p:${S.page}`; if (await act('note', { page: S.page, aid, text, ...(lead && { to: lead.id }) })) sentSheet(lead?.id, text, aid, 'وصل سؤالك'); };
  const draw = () => { const words = plain(box.value).split(/\s+/).filter((w) => w.length > 2).map((w) => w.replace(/^(ال|كيف|وش|ابي|ليش)/, '')).filter((w) => w.length > 1), hit = FAQ.map((f) => [f, words.filter((w) => plain(f.join(' ')).includes(w)).length]).filter(([, n]) => !words.length || n).sort((a, b) => b[1] - a[1]);
    list.replaceChildren(...hit.map(([[q, a]], i) => h('details', { open: words.length > 0 && i === 0 }, h('summary', {}, q), h('p', {}, a))), h('div', { class: 'st-acts' }, h('p', { class: 'st-why' }, hit.length ? 'ما لقيت جوابك؟' : 'ما عندي جواب له.'), btn(lead ? `اسأل ${who(lead.id)}` : 'اكتبه للقسم', send))); };
  draw(); sheet({ title: 'اسأل', body: kids(box, list) });
}

export function start() {
  addButton('more', { id: 'someone', group: 'page', label: 'خل أحد يشوفها', hint: 'صديق، أو الـAI كأنه زائر', order: 20, run: someone });
  addButton('more', { id: 'team', group: 'team', label: 'الفريق وروابطه', hint: 'رابط لكل واحد، ومتى ينزل شغلهم', order: 70, when: () => boss() && S.dept !== 'all', run: () => team() });
  addButton('more', { id: 'map', group: 'team', label: 'خريطة الموقع', hint: 'كل صفحة وين وصلت، والفريق، وقفل الإطلاق', order: 5, when: () => S.dept === 'all', run: siteMap });
  addButton('more', { id: 'ask', group: 'help', label: 'اسأل', order: 99, run: askMe });
}
