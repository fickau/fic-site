// القائد وأصحاب الموقع: خريطة الموقع بالألوان، والروابط الخاصة ورسالة البداية، وقاعدة النشر، وقفل الإطلاق وفحصه الأخير، وملف التسليم.
// ومعها اللي للكل داخل «المزيد»: «خل أحد يشوفها» و«اسأل».
import { S, api, h, go, sheet, toast, why, addButton, nameOf, allMine, refresh, closeSheet, few } from './core.js';
import { newCard, dropCard, hasCards } from './order.js';
import { DEPTS, deptOfPage } from '../../lib/studio-depts.js';
import { btn, kids, count, copy, ago, who, from, waButton, checks, screens, asked, probe, openMarks, openList, lookAgain, LAST } from './marks.js';
import { visit, saveFile } from './ai.js';
import { act, boss, leadOf, sentSheet } from './team.js';
import { tally, needPages } from './needs.js';

const isOwner = () => S.me?.role === 'owner';
const SAYS = { done: 'خلصوها', work: 'شغّالين عليها', new: 'ما بدأت' };

// ---------- خريطة الموقع (9، 26) ----------
function siteMap() {
  const open = mainPages, all = Object.keys(DEPTS).flatMap(open), done = all.filter((p) => S.pages[p]?.state === 'done').length;
  const tile = (p) => { const st = S.pages[p]?.state ?? 'new', notes = S.notes.filter((n) => !n.done && n.page === p).length, w = S.batches.filter((b) => b.state === 'wait' && b.page === p).length;
    return h('button', { type: 'button', class: 'st-tile', 'data-state': st, 'data-page': p, onclick: () => { s.close(); go(p); } }, h('b', {}, nameOf(p)), h('small', {}, [SAYS[st], tally(p) && `المطلوب ${tally(p)}`.replace(/ /g, '\u00a0'), w && `${count(w, 'إرسال', 'إرسالين', 'إرسالات')} بالانتظار`, notes && count(notes, 'ملاحظة', 'ملاحظتين', 'ملاحظات')].filter(Boolean).join(' · '))); };
  const s = sheet({ title: 'خريطة الموقع', cls: 'full st-long', body: kids(
    S.key && S.key !== 'ok' && h('p', { class: 'st-note warn' }, S.key === 'old' ? 'المفتاح يبي له تجديد. لين يتجدد، كل اللي ينتشر محفوظ وينتظر.' : 'مفتاح النشر ما انحط للحين. كل اللي ينتشر محفوظ وينتظر.'),
    h('div', { class: 'st-acts' }, [['الفريق وروابطه', () => team()], ['أسئلة الصفحات والمطلوب', asksSheet], ['ملف التسليم', handover], [S.frozen ? 'التعديل موقوف' : 'قفل الإطلاق', launch]].map(([t, run]) => h('button', { type: 'button', class: 'st-chip', onclick: run }, t))),
    h('p', { class: 'st-why' }, `خلصت ${done} من ${all.length} صفحة. اضغط أي صفحة وتنفتح لك.`),
    ...Object.entries(DEPTS).map(([d, { name }]) => { const under = needPages().filter((p) => deptOfPage(p) === d && !open(d).includes(p)), sum = tally(...open(d), ...under); // صفحات داخلية عليها مطلوب: مطوية تحت قسمها
      return h('section', { class: 'st-dept' }, h('h3', {}, name, sum && h('small', {}, ` · المطلوب ${sum}`)), h('div', { class: 'st-tiles' }, open(d).map(tile)), under.length ? h('details', { class: 'st-found' }, h('summary', {}, h('b', {}, 'صفحات داخلها'), h('small', {}, String(under.length))), h('div', { class: 'st-tiles' }, under.map(tile))) : ''); }),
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
/** «المطلوب» من نفس القائمة: سطر لكل صفحة { need: news, items: ["…", "…"] }. يرجّع { صفحة: [نص] } أو null لو ما فيها */
export function readNeeds(text) {
  try { const j = JSON.parse(text); return j.needs && typeof j.needs === 'object' ? j.needs : null; } catch { /* مو JSON */ }
  const out = {}; for (const l of text.split('\n')) {
    const m = l.match(/^\s*-?\s*\{\s*need\s*:\s*["']?([^"',\s]+)["']?\s*,\s*items\s*:\s*\[(.*)\]\s*\}\s*,?\s*$/); if (!m) continue;
    (out[m[1]] ??= []).push(...[...m[2].matchAll(/"((?:[^"\\]|\\.)*)"|'([^']*)'/g)].map((x) => (x[1]?.replace(/\\(.)/g, '$1') ?? x[2]).trim()));
  } return Object.keys(out).length ? out : null;
}
const BADNEED = { page: () => 'ما فيه صفحة بهذا الاسم', many: (e) => (e.page ? 'أكثر من 5 أسطر' : 'القائمة أطول من اللي تاخذه'), long: () => 'السطر طويل، اختصره', empty: () => 'فيه سطر فاضي', used: () => 'السطر مكرر' };
const needErr = (e) => `المطلوب${e.page ? ` من «${S.map.pages[e.page] ? nameOf(e.page) : e.page}»` : ''}${e.i !== undefined ? `، السطر ${e.i + 1}` : ''}: ${BADNEED[e.why]?.(e) ?? 'فيه شي ناقص'}. ما انحفظ شي.`;
function asksSheet() {
  const box = h('textarea', { class: 'st-in', rows: '8', 'aria-label': 'الأسئلة', placeholder: 'الصق القائمة هنا' }), say = h('p', { class: 'st-err', role: 'alert' });
  const lines = needPages().reduce((n, p) => n + S.needs[p].length, 0), asks1 = (n) => count(n, 'سؤال', 'سؤالين', 'أسئلة'), lines1 = (n) => count(n, 'سطر', 'سطرين', 'أسطر');
  sheet({ title: 'أسئلة الصفحات والمطلوب', body: kids(h('p', { class: 'st-why' }, `الصق القائمة كاملة. كل سؤال يطلع لصاحب صفحته على مكانه، والمطلوب يطلع فوق الصفحة. ${S.ask?.length || lines ? `الموجود الحين ${[S.ask?.length && asks1(S.ask.length), lines && `${lines1(lines)} مطلوب`].filter(Boolean).join(' و')}، والجديد ياخذ مكانها.` : ''}`), box, say), actions: [{ label: 'حطها', kind: 'main', run: async () => {
    const needs = readNeeds(box.value), read = readAsks(box.value).map((x) => ({ ...x, ...(!x.find && !x.aid && { aid: `p:${x.page}` }) })); if (!read.length && !needs) { say.textContent = 'ما لقيت فيها أسئلة ولا مطلوب. الصق القائمة كاملة.'; return false; }
    const items = read.length ? read : (S.ask ?? []).map(({ id, page, find, aid, q, why: w, src }) => ({ id, page, ...(find && { find }), ...(aid && { aid }), q, ...(w && { why: w }), ...(src && { src }) })); // لصق المطلوب بس؟ الأسئلة تبقى
    try { const j = await api('asks', { items, ...(needs && { needs }) }); await refresh(); toast(`انحط ${[read.length && asks1(j.n), needs && `${lines1(j.needs)} مطلوب`].filter(Boolean).join(' و')}.`); } catch (e) { say.textContent = e.field === 'needs' ? needErr(e) : e.i !== undefined && items[e.i] ? `السؤال رقم ${e.i + 1} فيه شي ناقص: ${items[e.i].q}` : why(e); return false; }
  } }] });
}

// ---------- قفل الإطلاق وآخر مرور (37) ----------
/** كل صفحات القوائم (بلا اللي تحتها) */
const mainPages = (d) => [...new Set([...DEPTS[d].pages, ...Object.keys(S.map.pages).filter((p) => deptOfPage(p) === d && !DEPTS[d].under.some((u) => p.startsWith(u)))])].filter((p) => S.map.pages[p]);
/** وش باقي قبل الإطلاق: أسئلة بلا جواب، وإرسال ينتظر، وشغل ما انتشر، وصفحات ما خلصت. كل سطر يودّي لمكانه */
function left() {
  const open = new Map(); for (const x of S.ask ?? []) if (!S.asks?.[x.id]) open.set(x.page, (open.get(x.page) ?? 0) + 1);
  const name = (p) => (p === '*' ? 'القائمة وآخر الصفحة' : nameOf(p)), jump = (p) => go(p === '*' ? 'index' : p), edits = (n) => count(n, 'تغيير', 'تغييرين', 'تغييرات');
  return [
    { id: 'asks', title: 'أسئلة بلا جواب', n: [...open.values()].reduce((a, b) => a + b, 0), say: (n) => count(n, 'سؤال بلا جواب', 'سؤالين بلا جواب', 'أسئلة بلا جواب').replace('جواب واحد', 'جواب'), rows: [...open].map(([p, n]) => [name(p), count(n, 'سؤال', 'سؤالين', 'أسئلة'), async () => { if (await go(p)) { await lookAgain(); openList(); } }]) },
    { id: 'waits', title: 'إرسال ينتظر اعتماد', rows: S.batches.filter((x) => x.state === 'wait').map((x) => [name(x.page), `${edits(x.n)} ${from(x.by)}`, async () => { const a = x.edits?.[0]?.aid; if (await go(x.page, a) && a) openMarks(a); }]), say: (n) => `${count(n, 'إرسال', 'إرسالين', 'إرسالات')} بانتظار اعتماد` },
    { id: 'unsent', title: 'شغل ما انتشر', rows: (S.unsent ?? []).map((x) => [name(x.page), `${edits(x.n)} ${x.by === S.me.id ? 'عندك' : `عند ${who(x.by)}`}`, () => jump(x.page)]), n: (S.unsent ?? []).reduce((a, x) => a + x.n, 0), say: (n) => `${edits(n)} ما انتشرت` },
    { id: 'open', title: 'صفحات ما انقال عنها «خلصت»', rows: Object.keys(DEPTS).flatMap(mainPages).filter((p) => S.pages[p]?.state !== 'done').map((p) => [name(p), SAYS[S.pages[p]?.state ?? 'new'], () => jump(p)]), say: (n) => `${count(n, 'صفحة', 'صفحتين', 'صفحات')} ما خلصت` },
  ].map((x) => ({ ...x, n: x.n ?? x.rows.length })).filter((x) => x.n);
}
const leftList = (l) => h('div', { class: 'st-list' }, l.map((x) => h('details', { class: 'st-found', 'data-left': x.id }, h('summary', {}, h('b', {}, x.title), h('small', {}, String(x.n))), x.rows.map(([t, d, run]) => h('button', { type: 'button', class: 'st-item', onclick: run }, h('span', {}, t), h('small', {}, d))))));
const leftSay = (l) => (l.length ? `باقي قبل الإطلاق: ${l.map((x) => x.say(x.n)).join('، ')}.` : 'ولا شي ينتظر من الفريق.');
const reopen = { label: 'افتح التعديل', run: async () => !!(await act('freeze', { on: false }, 'انفتح التعديل للكل.')) };
let walk = 0;
async function launch() {
  if (S.frozen) return sheet({ title: 'التعديل موقوف', body: kids(h('p', {}, `موقوف من ${ago(S.frozen.at)}. الملاحظات والأسئلة شغّالة.`)), actions: [{ ...reopen, kind: 'main' }, { label: 'مر على الصفحات مرة ثانية', run: () => { lastPass(); return false; } }] });
  await refresh().catch(() => {}); const l = left();
  sheet({ title: 'قفل الإطلاق', body: kids(h('p', {}, 'يوقف التعديل على الموقع كله، ويمر على كل الصفحات مرة أخيرة ويعطيك اللي لقاه.'), h('p', { class: 'st-q' }, leftSay(l)), leftList(l), h('p', { class: 'st-why' }, 'شغل الفريق اللي ما انتشر يبقى محفوظ، وتقدر تفتح التعديل متى ما بغيت.')), actions: [{ label: 'اقفل وابدأ المرور', kind: 'warn', run: async () => { if (await act('freeze', { on: true })) lastPass(); return false; } }, { label: 'مو الحين', run: () => {} }] });
}
async function lastPass(pages = allMine()) {
  const my = ++walk, now = h('p', { class: 'st-why', role: 'status' }), bar = h('progress', { max: String(pages.length), value: '0', 'aria-label': 'المرور على الصفحات' }), l = left(), out = h('div', { class: 'st-list' });
  sheet({ title: 'آخر مرور على الموقع', cls: 'full st-long', body: kids(h('p', { class: 'st-q' }, leftSay(l)), leftList(l), now, bar, out), actions: S.frozen ? [reopen] : [], onclose: () => { walk++; } }); let n = 0;
  for (const [i, page] of pages.entries()) {
    now.textContent = `أمر على الصفحات: ${nameOf(page)}، ${i + 1} من ${pages.length}`; let list = null;
    // سؤال قالوا «إيه» وكلامه باقي مثل ما هو يطلع هنا. واللي بلا جواب محسوب فوق
    try { list = await probe(page, async (L, f) => [...asked(L).filter((m) => S.asks?.[m.id]?.v === 'yes'), ...(await checks(L)), ...(await screens(L, f))]); } catch { /* تنكتب تحت إنها ما انفتحت */ }
    if (my !== walk) return; bar.value = i + 1; if (list && !list.length) continue; n += list?.length ?? 0;
    out.append(h('details', { class: 'st-found', 'data-page': page }, h('summary', {}, h('b', {}, nameOf(page)), h('small', {}, list ? count(list.length, 'سؤال', 'سؤالين', 'أسئلة') : 'ما انفتحت معي')), (list ?? []).map((m) => h('button', { type: 'button', class: 'st-item', onclick: async () => { await go(page, m.aid); openMarks(m.aid); } }, h('span', {}, m.q), (m.spot || m.why) && h('small', {}, m.spot || m.why)))));
  }
  now.textContent = `مريت على ${count(pages.length, 'صفحة', 'صفحتين', 'صفحات')}، وطلع في كلامها وشكلها ${n ? count(n, 'سؤال', 'سؤالين', 'أسئلة') : 'ولا سؤال'}.`; out.append(h('p', { class: 'st-last' }, LAST));
}
async function handover() { try { const j = await api('handover'); saveFile('ملف تسليم الموقع.md', j.text); sheet({ title: 'ملف التسليم', body: kids(h('p', {}, 'نزل في جهازك. فيه مين ماسك وش، ووين وصلت كل صفحة، والقرارات، وكيف يتعدّل الموقع.'), h('div', { class: 'st-acts' }, btn('انسخه', () => copy(j.text), 'main'))) }); } catch (e) { toast(why(e)); } }

// ---------- خل أحد يشوفها (20، 50) ----------
function someone() {
  const page = S.page, got = S.friends.filter((f) => f.page === page).flatMap((f) => f.answers ?? []), hold = h('div', { class: 'st-acts' });
  hold.append(btn('سوّ رابط لصديق', async (e) => { e.target.disabled = true; try { const { f } = await api('friend', { page }), url = `${location.origin}/look#f=${f}`, text = `شوف هذي الصفحة وقل لي وش فهمت منها، دقيقة وحدة بس:\n${url}`; hold.replaceChildren(waButton('أرسله واتساب', text), btn('انسخ الرابط', () => copy(url))); } catch (x) { toast(why(x)); e.target.disabled = false; } }, 'main'));
  sheet({ title: 'خل أحد يشوفها', body: kids(
    h('section', { class: 'st-step' }, h('h3', {}, 'صديق ما يعرف الموقع'), h('p', { class: 'st-why' }, 'يشوفها مثل ما تشوفها أنت الحين، ومعها تعديلك اللي ما نشرته. يكتب وش فهم منها، ويضغط على المكان اللي ضاع فيه. والرابط يوقف بعد أسبوعين.'), hold),
    h('section', { class: 'st-step' }, h('h3', {}, 'أو الـAI كأنه زائر'), h('div', { class: 'st-acts' }, btn('طالب مستجد', () => visit('new')), btn('شركة', () => visit('company')), btn('خريج', () => visit('alumni')))),
    got.length && h('section', { class: 'st-step' }, h('h3', {}, 'وش فهموا منها'), h('div', { class: 'st-thread' }, got.map((a) => h('p', {}, h('small', {}, `${a.who || 'زائر'} · ${ago(a.at)}${a.marks?.length ? ` · ${count(a.marks.length, 'مكان', 'مكانين', 'أماكن')} ما كانت واضحة` : ''}`), a.answer || '—')))),
  ) });
}

// ---------- اسأل (42) ----------
const FAQ = [
  ['كيف أغيّر كلام؟', 'اضغط عليه واكتب. ينحفظ لحاله.'], ['كيف أزيد شي؟', 'اضغط «+»، واكتب اللي تبيه أو الصقه، أو حط صورة. والصفحة ترتّبه لك.'], ['كيف أبدّل صورة؟', 'اضغط على الصورة، ثم «بدّلها».'], ['وين راح تعديلي؟', 'محفوظ لك. يبان للزوار بعد ما تضغط «انشر».'], ['كيف أرجّع تعديل؟', 'اضغط على المكان، ثم «رجّعه».'], ['كيف أرجّع الصفحة مثل أمس؟', '«المزيد»، ثم «نسخ الصفحة»، واختر اليوم.'],
  ['متى يبان اللي نشرته؟', 'لك على طول، وللزوار خلال 10 دقايق تقريبًا.'], ['المكان مقفول، وش أسوي؟', 'قائدك اعتمده. اضغط عليه واختر «اطلب فتحه».'], ['كيف أرتّب الصفحة؟', 'اسحب الشريحة لمكانها. وفي الجوال اضغط عليها مطوّل ثم اسحبها.'], ['كيف أخفي قسم؟', 'اضغط على شريحته مرتين، ثم «اخفها». وترجع من نفس المكان.'], ['كيف أشوفها مثل الزائر؟', 'اضغط «اعرضها». والسهم أو السحب يودّيك للشريحة الجاية.'],
  ['كيف أضيف خبر؟', 'اكتب العنوان أول سطر، وتحته الخبر، وحط صورته لو تبي. وبعدها اضغط أي كلمة فيه وغيّرها.', ['زد خبر', () => newCard('news'), () => hasCards('news')]], ['كيف أحذف خبر؟', 'كل خبر عليه «شيلها»، وترجع لو ندمت.', ['شيل خبر', () => dropCard('news'), () => hasCards('news')]],
  ['كيف أضيف فعالية؟', 'اكتب اسمها أول سطر، ومتى ووين، وتحته عن وش. والناقص أسألك عنه.', ['زد فعالية', () => newCard('events'), () => hasCards('events')]], ['كيف أضيف صورة؟', 'حط صورة وحدة أو أكثر، واكتب سطر وش فيها.', ['زد صورة', () => newCard('photos'), () => hasCards('photos')]],
  ['أبي قسم جديد', 'اضغط «+» بين قسمين واكتب. سؤال وتحته جوابه يصير أسئلة وأجوبة، ورقم وكلمة بعده يصير أرقام، والصور تصير معرض.'], ['كيف أحجز مكان لشي بيجي؟', '«المزيد»، ثم «أشياء ثانية»، ثم «أحجز مكان».'], ['ما عندي وقت أكمّل', 'اضغط على المكان، ثم «أشياء ثانية»، ثم «أرسلها لواحد»، واختر «كمّلها عني».'], ['كيف يساعدني الـAI؟', () => S.ai ? 'اضغط على الشريحة، واكتب له وش تبي أو قلها بصوتك. يورّيك على الصفحة، وما ينحط شي إلا لو أخذته. ولو خلص رصيد اليوم: «المزيد»، ثم «أشياء ثانية»، ثم «ملف القسم»، والصقه في الذكاء حقك.' : 'اضغط على المكان، ثم «للـAI». الصقه في الـAI حقك، والصق رده هنا. ولو كتب لك شي جديد، الصقه في «+».'], ['أحد ثاني يشوف شغلي؟', 'لا، لين تنشر. ولو تبي قسمك يشوفه وأنت تكتب: «المزيد»، ثم «أشياء ثانية»، ثم «نشتغل عليها سوا».'],
  ['العلامة الخضراء على الصفحة وش هي؟', 'سؤال أو ملاحظة أو تغيير. اضغطها. ولو هي سؤال وما فيها مشكلة اختر «لا، خلها».'], ['رابطي ضاع', 'افتحه من الواتساب. ولو ما لقيته قائدك يسوي لك واحد جديد.'],
];
const plain = (s) => s.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[\u064b-\u0652«»؟،.]/g, '');
function askMe() {
  const box = h('input', { class: 'st-in', type: 'search', 'aria-label': 'سؤالك', placeholder: 'اكتب سؤالك', oninput: () => draw() }), list = h('div', { class: 'st-faq' }), lead = leadOf();
  const send = async () => { const text = box.value.trim(); if (!text) { box.focus(); return toast('اكتب سؤالك فوق أول.'); } const aid = `p:${S.page}`; if (await act('note', { page: S.page, aid, text, ...(lead && { to: lead.id }) })) sentSheet(lead?.id, text, aid, 'وصل سؤالك'); };
  const draw = () => { const words = plain(box.value).split(/\s+/).filter((w) => w.length > 2).map((w) => w.replace(/^(ال|كيف|وش|ابي|ليش)/, '')).filter((w) => w.length > 1), hit = FAQ.filter((f) => !f[2] || f[2][2]()).map((f) => [f, words.filter((w) => plain(f[0] + ' ' + f[1]).includes(w)).length]).filter(([, n]) => !words.length || n).sort((a, b) => b[1] - a[1]);
    list.replaceChildren(...few(hit.map(([[q, a, b]], i) => h('details', { open: words.length > 0 && i === 0 }, h('summary', {}, q), h('p', {}, a), b && btn(b[0], () => { closeSheet(); b[1](); }, 'main')))), h('div', { class: 'st-acts' }, h('p', { class: 'st-why' }, hit.length ? 'ما لقيت جوابك؟' : 'ما عندي جواب له.'), btn(lead ? `اسأل ${who(lead.id)}` : 'اكتبه للقسم', send))); };
  draw(); sheet({ title: 'اسأل', body: kids(box, list) });
}

export function start() {
  addButton('more', { id: 'someone', group: 'page', label: 'خل أحد يشوفها', hint: 'صديق، أو الـAI كأنه زائر', order: 20, run: someone });
  addButton('more', { id: 'team', group: 'team', label: 'الفريق وروابطه', hint: 'رابط لكل واحد، ومتى ينزل شغلهم', order: 70, when: () => boss() && S.dept !== 'all', run: () => team() });
  addButton('more', { id: 'map', group: 'team', label: 'خريطة الموقع', hint: 'كل صفحة وين وصلت، والفريق، وقفل الإطلاق', order: 5, when: () => S.dept === 'all', run: siteMap });
  addButton('more', { id: 'ask', group: 'help', label: 'اسأل', order: 99, run: askMe });
}
