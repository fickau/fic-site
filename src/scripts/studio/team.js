// الشغل سوا: ملاحظة على المكان ورد عليها وواتساب، ومين هنا الحين ومؤشره، واللي تغيّر وقديمه، واعتماد وقفل، ووش صار وأنت غايب، ورجوع لأي يوم.
// الأسماء تجي بلا فعل («تغيير من فلان»)، لأننا ما نعرف نخاطب كل واحد كيف.
import { S, api, on, h, keep, go, show, find, sheet, closeSheet, toast, why, addButton, addStyle, overlay, paint, send, refresh, redraw, resolve, currentLayer, nameOf, icon, select, selected, mineDrafts } from './core.js';
import { changed } from './change.js';
import { stillOpen, fold, tally } from './needs.js';
import { setMarks, openMarks, btn, kids, who, from, count, ago, placeName, placeLink, pageOf, waButton } from './marks.js';

export const boss = () => S.me?.role === 'lead' || S.me?.role === 'owner';
const others = () => S.members.filter((m) => m.id !== S.me.id && m.on !== false);
/** قائد قسمي، وإلا صاحب الموقع */
export const leadOf = () => { const on1 = others(); return on1.find((m) => m.role === 'lead' && m.dept === S.dept) ?? on1.find((m) => m.role === 'owner'); };
/** يرسل للخادم ثم يحدّث الصفحة. يرجّع false لو ما مشت، واللوح يبقى مفتوح */
export async function act(path, body, said) { try { const j = await api(path, body); await refresh(); if (said) toast(said); return j ?? true; } catch (e) { toast(why(e)); return false; } }

// ---------- أرسلها لواحد (13، 24، 29، 32، 57) ----------
export function sendTo(r) {
  let to = null; const say = h('p', { class: 'st-err', role: 'alert' }), box = h('textarea', { class: 'st-in', rows: '3', 'aria-label': 'الملاحظة', placeholder: 'اكتب ملاحظتك' });
  const fill = () => { if (!/^كمّلها عني/.test(box.value)) box.value = `كمّلها عني${box.value.trim() ? '، ' + box.value.trim() : '، باقي فيها: '}`; box.focus(); };
  const pick = (v, label) => h('label', {}, h('input', { type: 'radio', name: 'st-to', value: v ?? '', checked: v === null, onchange: () => { to = v; } }), h('span', {}, label));
  const s = sheet({ title: 'أرسلها لواحد', body: kids(
    h('p', { class: 'st-why' }, `المكان: ${placeName(r.aid)}`), h('fieldset', { class: 'st-pick' }, h('legend', {}, 'لمين؟'), pick(null, 'القسم كله'), others().map((m) => pick(m.id, m.role === 'lead' ? `${m.name} (القائد)` : m.name))),
    h('div', { class: 'st-acts' }, h('button', { type: 'button', class: 'st-chip', onclick: fill }, 'كمّلها عني')), box, say,
  ), actions: [{ label: 'أرسلها', kind: 'main', run: async () => {
    const text = box.value.trim(); if (!text) { say.textContent = 'اكتب ملاحظتك أول.'; box.focus(); return false; }
    if (await act('note', { page: r.page, aid: r.aid, text, ...(to && { to }) })) sentSheet(to, `${to ? who(to) + '، ' : ''}${text}`, r.aid); return false;
  } }] });
  return s;
}
/** انحفظت على الصفحة، والواتساب عشان يعرف الحين */
export const sentSheet = (to, text, aid, title = 'وصلت على الصفحة') => sheet({ title, body: kids(h('p', {}, to ? `${who(to)} بيلقاها على المكان نفسه.` : 'القسم كله بيلقاها على المكان نفسه.'), waButton('أرسلها واتساب', waText(text, aid))) });
const waText = (text, aid) => `${text}\n\nصفحة ${nameOf(pageOf(aid))}، المكان: ${placeName(aid)}\n${placeLink(aid)}`;

// ملاحظة أو طلب فتح أو رد لي وما شفته. يتعلّم عليه «انشاف» أول ما ينفتح على مكانه
const noteKey = (n) => `${n.id}:${n.replies?.length ?? 0}`, lastBy = (n) => n.replies?.at(-1)?.by ?? n.by;
const unread = () => { const seen1 = keep.get('notes') ?? []; return S.notes.filter((n) => !n.done && lastBy(n) !== S.me.id && (n.kind === 'open' ? boss() : forMe(n)) && !seen1.includes(noteKey(n))); };
const read = (n) => { const k = noteKey(n), l = keep.get('notes') ?? []; if (!l.includes(k)) { keep.set('notes', [...l, k].slice(-300)); setTimeout(redraw); } };
const openNote = async (n) => { await go(n.page, n.aid); openMarks(n.aid); read(n); };
const forMe = (n) => !n.to || n.to === S.me.id || n.by === S.me.id;
function noteMark(n) {
  if (n.kind === 'open') return !boss() && n.by !== S.me.id ? null : { id: 'note:' + n.id, aid: n.aid, face: '…', q: `${who(n.by)}: افتح لي هذا المكان`, why: n.text, body: () => { read(n); return null; }, acts: boss() ? [
    { label: 'افتحه', kind: 'main', run: async (close) => { if (await act('lock', { aid: n.aid, on: false }, 'انفتح.')) { close(); api('notedone', { id: n.id }).then(refresh, () => {}); } } }, { label: 'خله مقفول', run: async (close) => { if (await act('notedone', { id: n.id })) close(); } }] : [] };
  const box = h('textarea', { class: 'st-in', rows: '2', 'aria-label': 'ردك', placeholder: 'اكتب ردك' }), last = n.replies?.at(-1);
  return { id: `note:${n.id}:${n.replies?.length ?? 0}`, aid: n.aid, face: '…', q: n.text, why: `${from(n.by)}${n.to ? (n.to === S.me.id ? ' لك' : ` لـ${who(n.to)}`) : ''} · ${ago(n.at)}`,
    body: (close) => (read(n), h('div', { class: 'st-thread' }, (n.replies ?? []).map((x) => h('p', {}, h('small', {}, `${who(x.by)} · ${ago(x.at)}`), x.text)), box, h('div', { class: 'st-acts' },
      btn('رد', async () => { const text = box.value.trim(); if (!text) return box.focus(); if (await act('note', { page: n.page, aid: n.aid, reply: n.id, text })) sentSheet(n.by === S.me.id ? n.to : n.by, text, n.aid, 'وصل ردك'); }, 'main'), btn('خلصت', async () => { if (await act('notedone', { id: n.id }, 'راحت من الصفحة.')) close(); }), !last && n.by === S.me.id && waButton('واتساب', waText(n.text, n.aid))))) };
}

// ---------- وش تغيّر، والقديم والجديد (14، 23، 28، 30، 31) ----------
/** قديم شي ظهر خلاص: الخادم يحسبه بلا ما يرجّع شي */
function old(aid) { const box = h('div', {}, h('p', { class: 'st-why' }, 'لحظة…')); api('revert', { aid, dry: true }).then(({ edits }) => box.replaceChildren(changed(edits.map((e) => ({ ...e, was: e.now, now: e.was })))), () => box.replaceChildren()); return box; }
/** كل تعديلات المكان الواحد مع بعض: [[aid, [تعديلات]]] */
const byPlace = (list, split) => { const m = new Map(); for (const e of list) { const k = split && e.t === 'item' && e.now?.add ? `${e.aid}|${e.id}` : e.aid; m.set(k, [...(m.get(k) ?? []), e]); } return [...m]; };
const seen = () => keep.get('seen') ?? {}, saw = (e) => { const s = seen(); s[e.aid] = e.when; keep.set('seen', Object.fromEntries(Object.entries(s).slice(-300))); drawTeam(); };
const waits = () => S.batches.filter((b) => b.state === 'wait');
const isLocked = (aid) => S.locks.some((l) => l.aid === aid);
function changeMarks() {
  const out = [], mine = seen();
  for (const b of waits()) for (const [key, list] of byPlace(b.edits ?? [], b.by === S.me.id)) {
    const own = b.by === S.me.id, aid = list[0].aid, rest = b.n - list.length;
    out.push({ id: `wait:${b.id}:${key}`, aid, ...(key !== aid && { key, find: () => currentLayer()?.doc.querySelector(`[data-item="${list[0].at?.id ?? list[0].id}"]`) }), change: true, box: true, face: own ? 'ينتظر قائدك' : '✎', q: own ? 'ينتظر قائدك' : `تغيير من ${who(b.by)} ينتظرك`, why: `${ago(b.at)}${rest > 0 ? ` · معه ${count(rest, 'تغيير', 'تغييرين', 'تغييرات')} في نفس الإرسال` : ''}`, body: (close) => h('div', {}, changed(list), rest > 0 && boss() && !own && h('p', { class: 'st-why' }, 'الأزرار تحت لهذا المكان بس.')), more: rest > 0 && boss() && !own ? [{ label: ALL(b.n), run: async (close) => { if (await nod(b)) close(); } }, { label: 'ورّني الباقي', run: () => theRest(b, key) }] : null, acts: boss() && !own ? [
      { label: 'انشره', kind: 'main', run: async (close) => { if (await nod(b, list)) close(); } },
      { label: 'انشره واقفله', run: async (close) => { if (await nod(b, list, true)) close(); } },
      { label: 'ردّه بملاحظة', run: () => back(b, list) }] : [] });
  }
  // المنشور اللي ما ظهر معه قديمه، واللي ظهر وأنا غايب نجيب قديمه وقت الضغط
  const live = byPlace(S.live.filter((e) => e.t !== 'makers' && e.by !== S.me.id)), have = new Set(S.live.map((e) => e.aid));
  const fresh = [...live.map(([aid, list]) => { const last = list.reduce((a, b) => (a.when > b.when ? a : b)); return { aid, list, by: last.by, when: last.when }; }), ...(S.since?.items ?? []).filter((e) => !have.has(e.aid) && e.by !== S.me.id).map((e) => ({ aid: e.aid, by: e.by, when: e.at }))];
  for (const e of fresh) if (mine[e.aid] !== e.when && !(boss() && isLocked(e.aid))) out.push({ id: `live:${e.aid}:${e.when}`, aid: e.aid, change: true, box: true, face: '✎', q: `تغيير من ${who(e.by)}`, why: ago(e.when), body: () => (e.list ? changed(e.list) : old(e.aid)), acts: [
    { label: 'شفته', kind: 'main', run: (close) => { close(); saw(e); } }, boss() && { label: 'اعتمده واقفله', run: async (close) => { if (await act('lock', { aid: e.aid, on: true }, 'انقفل. اللي يبي يغيّره يطلب منك.')) { close(); saw(e); } } },
    { label: 'رجّع القديم', run: async (close) => { if (await act('revert', { aid: e.aid }, 'رجع مثل ما كان.')) { close(); saw(e); } } }, { label: 'اكتب ملاحظة', run: () => { closeSheet(); sendTo({ aid: e.aid, page: pageOf(e.aid) }); } }].filter(Boolean) });
  return out;
}
/** «انشر الثلاثة كلها» */
const ALL = (n) => (n === 2 ? 'انشر الثنتين' : `انشر ${['الثلاثة', 'الأربعة', 'الخمسة', 'الستة', 'السبعة', 'الثمانية', 'التسعة', 'العشرة'][n - 3] ?? `الـ${n}`} كلها`);
/** الخادم يقول لو نزل معه شي ثاني: ترتيب أو كلام داخل قسم جديد ينزل معه القسم نفسه */
const plus1 = (j, sent, verb) => (sent && j.edits > sent ? ` و${verb} معه ${count(j.edits - sent, 'تغيير', 'تغييرين', 'تغييرات')} ما يمشي بلاها.` : ''), still = (j) => (j.left ? ` وباقي ${count(j.left, 'تغيير', 'تغييرين', 'تغييرات')}.` : ''), nOf = (v) => (Array.isArray(v) ? v.length : +v || 0);
/** القائد ينشر اللي قدامه بس (list)، أو الإرسال كله */
async function nod(b, list, lock = false) {
  let j; try { j = await api('approve', { batch: b.id, lock, ...(list && { edits: list.map((e) => e.id) }) }); } catch (e) { if (e.error === 'state') { await refresh(); toast('صاحبها غيّرها بعد ما فتحتها. شوفها من جديد.'); return true; } toast(why(e)); return false; }
  await refresh(); j = { left: nOf(j.left), edits: nOf(j.edits) }; const next = waits().find((x) => x.id === b.id); toast(`راح للنشر${lock ? ' وانقفل' : ''}.${plus1(j, list?.length, 'نزل')}${still(j)}`, j.left && next ? { label: 'ورّني الباقي', run: () => theRest(next), ms: 10000 } : {}); return true;
}
/** كل اللي في نفس الإرسال، كل مكان بقديمه وجديده، وكل واحد له زره */
function theRest(b, but) {
  const now = waits().find((x) => x.id === b.id) ?? b, rows = byPlace(now.edits ?? [], false).filter(([k]) => k !== but), s = sheet({ title: `${but ? 'الباقي من' : 'اللي أرسله'} ${who(b.by)}`, cls: 'full st-long', body: h('div', { class: 'st-cards' }, rows.map(([, list]) => h('article', { class: 'st-card' }, h('p', { class: 'st-q' }, placeName(list[0].aid)), changed(list), h('div', { class: 'st-acts' },
    btn('انشره', async () => { if (await nod(now, list)) { s.close(); const next = waits().find((x) => x.id === b.id); if (next) theRest(next); } }, 'main'), btn('ردّه بملاحظة', () => back(now, list)), btn('شوفه في الصفحة', async () => { s.close(); if (await go(now.page, list[0].aid)) openMarks(list[0].aid); }))))), actions: [{ label: now.n > 1 ? ALL(now.n) : 'انشر الباقي', run: () => nod(now) }] }); return s;
}
function back(b, list) {
  const e = list[0], box = h('textarea', { class: 'st-in', rows: '3', 'aria-label': 'الملاحظة', placeholder: 'وش تبيه يتغيّر؟' });
  sheet({ title: 'ردّه بملاحظة', body: kids(h('p', { class: 'st-why' }, `يرجع لـ${who(b.by)} مع ملاحظتك، والصفحة تبقى مثل ما هي.`), box), actions: [{ label: 'ردّه', kind: 'main', run: async () => { const note = box.value.trim(); if (!note) { box.focus(); return false; } if (await act('reject', { batch: b.id, note, edits: list.map((x) => x.id) })) sentSheet(b.by, `${who(b.by)}، ${note}`, e.aid, 'رجع لصاحبه'); return false; } }] });
}
/** ضغط مكان مقفول: العضو يطلب فتحه، والقائد أو المالك يفتحه من هنا */
function locked(r) {
  const l = r.locked ?? S.locks.find((x) => x.aid === r.aid); if (!boss()) return askOpen(r);
  sheet({ title: 'هذا مقفول', body: h('p', {}, `${!l ? 'معتمد' : l.by === S.me.id ? `اعتمدته أنت ${ago(l.at)}` : `اعتماد من ${who(l.by)} ${ago(l.at)}`}. الفريق ما يقدر يغيّره لين تفتحه.`), actions: [
    { label: 'افتح القفل', kind: 'main', run: async () => { if (!await act('lock', { aid: l?.aid ?? r.aid, on: false }, 'انفتح. تقدر تعدّل عليه.')) return false; setTimeout(() => select(r.aid), 60); } }, { label: 'خله مقفول', run: () => {} }] });
}
function askOpen(r) {
  const box = h('textarea', { class: 'st-in', rows: '2', 'aria-label': 'السبب', placeholder: 'ليش تبيه ينفتح؟' }), lead = leadOf();
  sheet({ title: 'هذا معتمد ومقفول', body: kids(h('p', { class: 'st-why' }, 'قائدك اعتمده. تبي تغيّره؟ اكتب له السبب.'), box), actions: [{ label: 'اطلب فتحه', kind: 'main', run: async () => { const text = box.value.trim(); if (!text) { box.focus(); return false; } if (await act('askopen', { page: r.page, aid: r.aid, why: text })) sentSheet(lead?.id, `افتح لي هذا المكان لو سمحت: ${text}`, r.aid, 'وصل طلبك'); return false; } }] });
}
function friendMarks() {
  const gone = keep.get('friend') ?? [];
  return S.friends.flatMap((f) => (f.answers ?? []).flatMap((a, i) => (a.marks ?? []).map((m, j) => ({ id: `friend:${f.f}:${a.at ?? i}:${j}`, aid: near(m, f.page), site: true, q: 'هذا ما كان واضح للزائر. هل فيها مشكلة؟', why: [a.who && `من ${a.who}`, m.text && `«${m.text}»`].filter(Boolean).join(' · '), acts: [
    { label: 'إيه', kind: 'main', run: async (close) => { close(); await go(f.page, near(m, f.page)); toast('اضغط على الكلام وعدّله'); } }, { label: 'لا، خلها', run: (close) => { keep.set('friend', [...(keep.get('friend') ?? []), `friend:${f.f}:${a.at ?? i}:${j}`].slice(-200)); close(); drawTeam(); } }] })))).filter((m) => !gone.includes(m.id));
}
// الصديق يعلّم قسم وكلام: نلصقها على الكلام نفسه لو الصفحة مفتوحة
function near(m, page) { const L = currentLayer(), b = L?.page === page && find(m.aid); return (b && m.text && L.idx.units.find((u) => b.contains(u.el) && u.kind === 'text' && m.text.startsWith(u.base.slice(0, 60)))?.aid) || m.aid; }
function drawTeam() { setMarks('team', [...changeMarks(), ...S.notes.filter((n) => !n.done && forMe(n)).map(noteMark).filter(Boolean), ...friendMarks()]); }

// ---------- خلصت صفحة (22): يوصل أصحاب الموقع بالاسم ----------
const doneSay = (p, v) => `خلصت صفحة ${nameOf(p)} · ${who(v.doneBy)}`, donePages = () => (S.dept === 'all' ? Object.entries(S.pages).filter(([, v]) => v.state === 'done' && v.doneBy !== S.me.id) : []);
const doneNews = () => donePages().filter(([, v]) => v.doneAt > (S.since?.at ?? '')).sort(([, a], [, b]) => (a.doneAt < b.doneAt ? 1 : -1)); // الأحدث أول
let known = null; // اللي وصلني وأنا فاتح: تنبيه له زر يودّي للمكان، من أي صفحة
function arrived() {
  const now = new Map([...unread().map((n) => ['n' + noteKey(n), { text: n.kind === 'open' ? `${who(n.by)}: افتح لي مكان في ${nameOf(n.page)}` : `ملاحظة من ${who(lastBy(n))}: ${n.replies?.at(-1)?.text ?? n.text}`, run: () => openNote(n) }]), ...donePages().map(([p, v]) => ['d' + p + v.doneAt, { text: doneSay(p, v), run: () => go(p) }]),
    ...(boss() ? waits().filter((b) => b.by !== S.me.id).flatMap((b) => (b.edits ?? []).map((e) => ['w' + e.id, { text: `${who(b.by)} أرسل لك ${count(b.n, 'تعديل', 'تعديلين', 'تعديلات')}.`, label: b.n > 1 ? 'راجعها' : 'راجعه', run: async () => { const a = b.edits[0].aid; await go(b.page, a); openMarks(a); } }])) : [])]);
  const fresh = known && [...now].filter(([k]) => !known.has(k)).at(-1)?.[1]; known = new Set([...(known ?? []), ...now.keys()]); if (fresh) toast(fresh.text.length > 90 ? fresh.text.slice(0, 88) + '…' : fresh.text, { label: fresh.label ?? 'افتحها', run: fresh.run, ms: 12000 });
}
/** اللي أرسلته لقائدي ونزل وأنا فاتح: يعرف على طول. واللي رجع له توصله ملاحظته (arrived) */
let sent1 = null;
function passed() {
  const now = new Set(S.batches.filter((b) => b.by === S.me.id && b.state === 'wait').flatMap((b) => (b.edits ?? []).map((e) => e.id))), mine1 = new Set(mineDrafts(true).map((d) => d.id)), back1 = new Set(S.batches.filter((b) => b.by === S.me.id && b.state === 'back').flatMap((b) => (b.edits ?? []).map((e) => e.id)));
  const gone = [...(sent1 ?? [])].filter((id) => !now.has(id) && !mine1.has(id) && !back1.has(id)).length; sent1 = now; if (gone) toast(gone === 1 ? 'قائدك نشر تعديلك.' : `قائدك نشر ${now.size ? `${count(gone, 'تعديل', 'تعديلين', 'تعديلات')} من اللي أرسلتها` : 'تعديلاتك'}.`, { ms: 8000 });
}
/** النشر واقف أو التعديل موقوف، وله شغل ينتظر: سطر هادي يبقى */
const held = () => { const q = S.batches.some((b) => b.by === S.me.id && (b.state === 'queue' || b.state === 'going')); return S.frozen && mineDrafts().some((d) => d.stuck) ? 'التعديل موقوف. آخر كلامك باقي في جهازك بس' : S.frozen && (q || mineDrafts().length) ? 'التعديل موقوف. شغلك محفوظ وينتظر' : !S.canPublish && !S.demo && q ? 'تعديلك محفوظ وينتظر' : ''; };

// ---------- علامة القفل (31) ----------
let locks = [];
addStyle(`.st-ov .st-lk{position:absolute;width:24px;height:24px;display:grid;place-items:center;border-radius:50%;background:#03381F;color:#fff;border:2px solid #fff;box-sizing:border-box;pointer-events:none;z-index:1}.st-ov .st-lk[hidden]{display:none}.st-ov .st-lk svg{width:13px;height:13px;fill:none;stroke:currentColor;stroke-width:2.6}`);
const LOCK = 'M6 11h12v9H6zM8.5 11V7.5a3.5 3.5 0 0 1 7 0V11';
function drawLocks() { locks.forEach((l) => l.it.remove()); locks = S.locks.filter((l) => pageOf(l.aid) === S.page && find(l.aid)).map((l) => ({ aid: l.aid, it: overlay(l.aid, { at: 'free', el: h('span', { class: 'st-lk', role: 'img', 'aria-label': 'مقفول' }, icon(LOCK)) }) })); sitLocks(); }
function sitLocks() { const L = currentLayer(); for (const { aid, it } of locks) { const r = find(aid)?.getBoundingClientRect(); if (!r) continue; it.el.style.left = Math.max(r.left + L.win.scrollX - 14, 2) + 'px'; it.el.style.top = r.top + L.win.scrollY - 12 + 'px'; } }

// ---------- وش صار وأنت غايب (33): سطرين، وتروح لحالها ----------
const forBoss = () => (boss() ? waits().filter((b) => b.by !== S.me.id) : []), waitSay = (w) => `ينتظرك ${count(w.reduce((s, b) => s + b.n, 0), 'تغيير', 'تغييرين', 'تغييرات')} في ${nameOf(w[0].page)}`;
/** خلص اللي ينتظره؟ السطر يروح، ولو باقي شي يقول كم باقي */
function sinceNow() { const box = document.querySelector('.st-since'), b = box?.querySelector('[data-w]'); if (!b) return; const w = forBoss(); if (w.length) return void (b.textContent = waitSay(w)); b.remove(); if (!box.querySelector('div > button')) box.remove(); }
function since() {
  const groups = new Map(); for (const x of S.since?.items ?? []) { if (x.by === S.me.id) continue; const k = x.by + x.page, g = groups.get(k) ?? { ...x, n: 0 }; g.n++; groups.set(k, g); }
  const lines = [], note = S.notes.filter((n) => !n.done && n.by !== S.me.id && forMe(n) && (!S.since?.at || n.at > S.since.at)).at(-1), w = forBoss(), ret = S.batches.filter((b) => b.by === S.me.id && b.state === 'back').at(-1);
  if (w.length) lines.push([waitSay(w), w[0].page, w[0].edits?.[0]?.aid, 1]);
  for (const [p, v] of doneNews()) lines.push([doneSay(p, v), p]);
  if (note) lines.push([`ملاحظة من ${who(note.by)}: ${note.text}`, note.page, note.aid]); if (ret && !note) lines.push(['رجع لك تعديل مع ملاحظة', ret.page]);
  for (const g of [...groups.values()].sort((a, b) => b.n - a.n)) lines.push([`${count(g.n, 'تغيير', 'تغييرين', 'تغييرات')} من ${who(g.by)} في ${nameOf(g.page)}`, g.page, g.aid]);
  if (!lines.length) return; document.querySelector('.st-since')?.remove();
  const box = h('aside', { class: 'st-since', 'aria-label': 'وش صار وأنت غايب' }, h('div', {}, lines.slice(0, 2).map(([t, p, a, w1]) => h('button', { type: 'button', 'data-w': w1 ? '' : null, onclick: async () => { const b = w1 && forBoss()[0], to = b ? [b.page, b.edits?.[0]?.aid] : [p, a]; box.remove(); await go(...to); if (to[1]) openMarks(to[1]); } }, t))), h('button', { type: 'button', class: 'st-x', 'aria-label': 'إغلاق', onclick: () => box.remove() }, '×'));
  document.querySelector('.st-main').append(box);
}

// ---------- سوا: مين هنا ومؤشره (25، 71) ----------
const peers = new Map(), INK = ['--emerald', '--exp', '--alm', '--teal', '--slate', '--vivid']; let pings = {};
addStyle(`.st-pt{position:absolute;display:flex;align-items:flex-start;gap:2px;direction:ltr;pointer-events:none;z-index:6;color:var(--emerald)}
.st-pt[hidden]{display:none}.st-pt svg{width:16px;height:20px;fill:currentColor;stroke:#fff;stroke-width:1.5;flex:none}
.st-pt span{box-shadow:0 0 0 1.5px #fff;margin-top:12px;padding:3px 10px;border-radius:3px 12px 12px 12px;background:currentColor;font:700 13px/1.5 var(--text);white-space:nowrap}.st-pt b{color:#fff;font-weight:700}
@media (prefers-reduced-motion:no-preference){.st-pt{transition:top .35s ease-out,left .35s ease-out}}`);
const colorOf = (id) => INK[Math.max(0, S.members.findIndex((m) => m.id === id)) % INK.length];
const with1 = (p = S.page) => !!S.with?.includes(p), inMakers = () => !!S.pages[S.page]?.makers?.some((m) => m.id === S.me.id);
const near1 = () => [...peers.values()].filter((p) => p.page === S.page);
function cursor(p) {
  p.it?.remove(); p.it = null; if (p.page !== S.page || !p.aid || !find(p.aid)) return;
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), d = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '0 0 16 20'); s.setAttribute('aria-hidden', 'true'); d.setAttribute('d', 'M2 2l12 9-6 1-3 6z'); s.append(d);
  p.it = overlay(p.aid, { at: 'free', el: h('div', { class: 'st-pt', style: `color:var(${colorOf(p.by)})`, 'data-peer': p.by }, s, h('span', {}, h('b', {}, p.typing ? `${p.name ?? who(p.by)} · كتابة` : p.name ?? who(p.by)))) }); sit(p);
}
function sit(p) { const t = p.it && find(p.aid), L = currentLayer(); if (!t) return; const r = t.getBoundingClientRect(), vw = L.doc.documentElement.clientWidth; p.it.el.hidden = !(r.width || r.height); p.it.el.style.left = Math.min(Math.max(r.left + L.win.scrollX + r.width * (p.x ?? .5), 4), vw - 90) + 'px'; p.it.el.style.top = r.top + L.win.scrollY + r.height * (p.y ?? .6) + 'px'; }
function heard(m) {
  const by = m.id; if (!by || by === S.me.id) return; const p = peers.get(by) ?? { by }, fresh = !peers.has(by) || p.page !== (m.page ?? p.page), moved = p.aid !== m.aid || p.typing !== (m.k === 'typing');
  Object.assign(p, { name: m.name ?? p.name, page: m.page ?? p.page, aid: m.aid ?? p.aid, t: Date.now(), typing: m.k === 'typing' }, m.x !== undefined && { x: m.x, y: m.y }); peers.set(by, p);
  if (fresh) hello(); if (m.k === 'typing') { clearTimeout(p.end); p.end = setTimeout(() => { p.typing = false; if (p.painted) paint(p.painted); p.painted = null; cursor(p); }, 4000); if (typeof m.text === 'string' && p.page === S.page && selected()?.aid !== m.aid) { paint(m.aid, m.text); p.painted = m.aid; } }
  if (moved || !p.it) cursor(p); else sit(p); if (fresh) redraw();
}
function left(by) { const p = peers.get(by); if (!p) return; p.it?.remove(); if (p.painted) paint(p.painted); peers.delete(by); redraw(); }
function hello() { clearTimeout(pings.hi); pings.hi = setTimeout(() => S.page && send('at', { page: S.page, aid: selected()?.aid ?? `p:${S.page}`, x: .02, y: .9 }), 200); }
/** مرة كل 400ms، وبس لو فيه أحد ثاني في نفس الصفحة (الحصة المجانية مشتركة مع التسجيل) */
function every(k, data) { pings[k + 'd'] = data; if (pings[k]) return; pings[k] = setTimeout(() => { pings[k] = 0; if (near1().length) send(k, pings[k + 'd']); }, 400); }
function pointer(doc) {
  const say = (e) => { if (!near1().length) return; const r = resolve(e.target); if (!r || r.t === 'block' && !r.el) return; const b = r.el.getBoundingClientRect(); every('at', { page: S.page, aid: r.aid, x: +((e.clientX - b.left) / (b.width || 1)).toFixed(3), y: +((e.clientY - b.top) / (b.height || 1)).toFixed(3) }); };
  doc.addEventListener('pointermove', say, { passive: true }); doc.addEventListener('pointerdown', say, { passive: true });
}
const crowd = () => { const p = near1(); return p.length ? `${p.slice(0, 2).map((x) => x.name ?? who(x.by)).join(' و')}${p.length > 2 ? ` و${p.length - 2} غيرهم` : ''} هنا الحين` : ''; };

// ---------- سؤال الصفحة (49)، وخلصت صفحتي (22)، وصنّاعها (36) ----------
function askPage() {
  const p = S.page, box = h('input', { class: 'st-in', type: 'text', maxlength: '120', value: S.pages[p]?.q ?? '', 'aria-label': 'سؤال الصفحة', placeholder: 'مثل: كيف أنضم؟' });
  sheet({ title: 'وش السؤال اللي تجاوبه هالصفحة؟', body: kids(h('p', { class: 'st-why' }, 'سؤال واحد في بال الزائر. يبقى فوق الصفحة وأنتم تشتغلون، والزائر ما يشوفه.'), box), actions: [{ label: 'احفظه', kind: 'main', run: async () => !!(await act('question', { page: p, q: box.value.trim() })) }] });
}
async function done() {
  const p = S.page, on1 = S.pages[p]?.state !== 'done';
  if (!on1) { if (await act('done', { page: p, on: false }, 'رجعت مفتوحة.')) redraw(); return; }
  sheet({ title: `خلصت ${nameOf(p)}؟`, body: kids(stillOpen(p), h('p', {}, 'يوصل لأصحاب الموقع إنها جاهزة. وتقدر تكمّل عليها بعدها عادي.')), actions: [{ label: 'خلصت', kind: 'main', run: async () => !!(await act('done', { page: p, on: true }, 'وصلهم إنك خلصت. يعطيك العافية')) }, { label: 'باقي لي', run: () => { if (tally(p)) setTimeout(() => fold(true), 200); } }] });
}

export function start() {
  addButton('bar', { id: 'send', label: 'أرسلها لواحد', order: 30, when: (r) => !r.item, run: sendTo });
  addButton('bar', { id: 'lock', label: (r) => (r.locked ? 'افتح القفل' : 'اعتمده واقفله'), order: 70, when: (r) => boss() && r.mine && !r.item && r.t !== 'block', run: (r) => act('lock', { aid: r.locked?.aid ?? r.aid, on: !r.locked }, r.locked ? 'انفتح.' : 'انقفل. اللي يبي يغيّره يطلب منك.') });
  addButton('page', { id: 'crowd', label: crowd, order: 5, when: () => near1().length > 0, run: () => { const p = near1().find((x) => x.aid && find(x.aid)); if (p) show(p.aid); } });
  addButton('page', { id: 'held', order: 1, when: () => !!held(), el: () => h('p', { class: 'st-held', role: 'status' }, held()) });
  addButton('page', { id: 'inbox', order: 3, when: () => unread().length > 0, el: () => { const l = unread(), n = l.at(-1); return h('button', { type: 'button', class: 'st-chip on', onclick: () => openNote(n) }, l.length > 1 ? `لك ${count(l.length, 'ملاحظة', 'ملاحظتين', 'ملاحظات')}` : `لك ملاحظة في ${nameOf(n.page)}`); } });
  addButton('more', { id: 'dots', group: 'help', order: 1, el: () => h('p', { class: 'st-legend' }, 'النقطة جنب اسم الصفحة:', h('span', { class: 'work' }, 'شغّالين عليها'), h('span', { class: 'done' }, 'خلصت')) });
  // فوق الصفحة يبقى سؤالها بس، لو انكتب. والباقي في «المزيد»، فما تزحم أول الشاشة
  addButton('page', { id: 'q', label: (p) => `سؤالها: ${S.pages[p].q}`, order: 10, when: (p) => !!S.pages[p]?.q, run: askPage });
  addButton('more', { id: 'q', group: 'page', label: 'سؤال الصفحة', hint: 'سؤال واحد تجاوبه للزائر، ويبقى فوقها وأنتم تشتغلون', order: 25, when: () => !S.pages[S.page]?.q, run: askPage });
  addButton('more', { id: 'done', group: 'page', label: () => (S.pages[S.page]?.state === 'done' ? 'خلصانة' : 'خلصت صفحتي'), hint: () => (S.pages[S.page]?.state === 'done' ? 'اضغطها لو رجعت تشتغل عليها' : 'يوصل لأصحاب الموقع إنها جاهزة'), order: 15, when: () => boss(), run: done });
  addButton('more', { id: 'with', group: 'team', label: () => (with1() ? 'وقّف «سوا» في هالصفحة' : 'نشتغل عليها سوا'), hint: 'قسمك يشوف تعديلك وأنت تكتب', order: 50, run: () => act('with', { page: S.page, on: !with1() }, with1() ? 'رجع شغلك لك بس.' : 'صار قسمك يشوفك وأنت تكتب.') });
  addButton('more', { id: 'maker', group: 'team', label: () => (inMakers() ? 'شيل اسمي من صنّاع الصفحة' : 'حط اسمي مع صنّاع الصفحة'), hint: 'سطر شكر آخر الصفحة، للي يوافق', order: 80, run: () => { const on1 = !inMakers(); act('maker', { page: S.page, on: on1 }, on1 ? 'انضاف اسمك. يطلع مع أول نشر.' : 'انشال اسمك.'); } });
  on('state', () => { for (const p of peers.values()) if (p.painted) { paint(p.painted); p.painted = null; } drawTeam(); drawLocks(); arrived(); passed(); sinceNow(); }); on('page', ({ doc }) => { pointer(doc); for (const p of peers.values()) { p.it?.remove(); p.it = null; } drawTeam(); drawLocks(); hello(); setTimeout(() => near1().forEach(cursor), 300); });
  on('open', since); on('leave', () => document.querySelector('.st-since')?.remove()); on('locked', locked); on('place', () => { near1().forEach(sit); sitLocks(); }); on('select', (r) => { if (near1().length) send('at', { page: S.page, aid: r.aid, x: .02, y: .9 }); });
  on('typing', ({ aid, text }) => every('typing', { page: S.page, aid, ...(with1() && { text }) }));
  on('socket:hi', (m) => { for (const p of m.here ?? []) heard({ k: 'at', ...p }); hello(); }); on('socket:at', heard); on('socket:typing', heard); on('socket:bye', (m) => left(m.id)); on('socket:close', () => [...peers.keys()].forEach(left));
}
