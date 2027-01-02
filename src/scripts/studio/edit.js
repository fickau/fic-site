// التعديل نفسه: يضغط الكلام ويكتب فوقه، والرابط، والتاريخ والمكان، والإنجليزي، والصورة ومكانها، والمايك، ورجّعه، ودوّر وبدّل، وانشر.
import { gapsIn } from '../../lib/studio-ai.js';
import { S, api, on, emit, has, h, icon, sheet, toast, addButton, redraw, draft, undraft, go, show, select, deselect, selected, resolve, press, pageOf, nameOf, allMine, pageDoc, mineAid, ownerOf, draftOf, liveOf, lockOf, mineDrafts, valueFor, settled, refresh, paint, paintAll, keep, why, frame, currentLayer, place, linkAid, atOf, parseAid, cut, closeSheet, reveal, shutLock, sawLock, firstId, newSet, redraft, edits, reselect, few } from './core.js';
import { enKey, enFill } from '../../lib/en-key.js';
import { peek, open as openDevices, english as enUrl } from './devices.js';
import { tell } from './names.js';
import { copy } from './marks.js';
import { styleLines } from './change.js';
import { canMove, restyle, tinyIn, tinyOk } from './style.js';
export { tell };

// المتغير الوحيد بين طريقتين: false الكتابة في مكانها، وtrue خانة فوق الكيبورد والكلام يتغير في مكانه (لو الآيفون ما فتح الكيبورد داخل الصفحة)
const box = () => keep.get('box') === true;
const $ = (q) => document.querySelector(q);
const one = (s) => s.replace(/[\u200b\ufeff]/g, '').replace(/\s+/g, ' ').trim();
const ar = (s) => /[\u0621-\u064a]/.test(s);

// ---------- الحدود: نفس اللي يوقف عليها الموقع ----------
function limitOf(aid) { const p = parseAid(aid); if (p?.k !== 'yaml' || p.line !== undefined) return null; return S.map.limits?.[p.file.split('/')[0]]?.[p.path.replace(/\[\d+\]/g, '[]')] ?? null; }
/** '' لو الكلام يمشي، أو سبب بسيط */
export function tooMuch(aid, v) { const l = limitOf(aid), n = v.length; if (!l) return n > 6000 ? `زاد ${n - 6000} حرف` : ''; if (l[1] && n > l[1]) return `زاد ${n - l[1]} حرف عن مكانه`; if (v && n < l[0]) return `ناقص ${l[0] - n} حرف`; return ''; }

// ---------- الكتابة ----------
let ed = null;
const lineX = () => $('.st-line-x');
const textNow = () => one(ed.area ? ed.area.value : ed.span.textContent);
function begin(r) {
  const u = r.unit, doc = u.el.ownerDocument; u.busy = true; ed = { r, u, start: r.value, now: r.value, t: 0 };
  if (box()) {
    ed.area = h('textarea', { class: 'st-in', rows: 2, 'aria-label': 'اكتب هنا', value: r.value, oninput: typed, onkeydown: keys, onblur: () => setTimeout(() => ed?.area && !lineX().contains(document.activeElement) && finish(), 0) });
    lineX().replaceChildren(ed.area); ed.area.focus(); ed.area.setSelectionRange(r.value.length, r.value.length);
  } else {
    const s = (ed.span = doc.createElement('span')); s.dataset.stW = ''; s.setAttribute('role', 'textbox'); s.setAttribute('aria-label', 'اكتب هنا'); s.textContent = r.value;
    try { s.contentEditable = 'plaintext-only'; } catch { s.contentEditable = 'true'; }
    if (u.node) u.node.replaceWith(s); else u.el.replaceChildren(s);
    s.addEventListener('input', typed); s.addEventListener('keydown', keys); s.addEventListener('blur', () => finish());
    s.addEventListener('paste', (e) => { e.preventDefault(); put(one(e.clipboardData.getData('text/plain'))); });
    s.focus({ preventScroll: true }); caret(r.event);
  }
  count(); redraw(); emit('edit', r); setTimeout(above, 60); setTimeout(above, 380); // الكيبورد ياخذ وقته لين يطلع
}
// المؤشر مكان الإصبع بالضبط، وإلا آخر الكلام
function caret(ev) {
  const d = ed.span.ownerDocument, s = d.getSelection(); let r = null;
  if (ev?.clientX) { r = d.caretRangeFromPoint?.(ev.clientX, ev.clientY) ?? null; if (!r && d.caretPositionFromPoint) { const p = d.caretPositionFromPoint(ev.clientX, ev.clientY); if (p) { r = d.createRange(); r.setStart(p.offsetNode, p.offset); } } }
  if (!r || !ed.span.contains(r.startContainer)) { r = d.createRange(); r.selectNodeContents(ed.span); r.collapse(false); } s.removeAllRanges(); s.addRange(r);
}
/** يحط كلام مكان المؤشر (لصق أو مايك) */
function put(t) { if (!ed || !t) return; if (ed.area) { const a = ed.area; a.setRangeText(t, a.selectionStart, a.selectionEnd, 'end'); a.dispatchEvent(new Event('input')); } else { ed.span.focus({ preventScroll: true }); if (!ed.span.ownerDocument.execCommand('insertText', false, t)) { ed.span.append(t); typed(); } } }
function keys(e) {
  e.stopPropagation(); // مفاتيح الموقع نفسه (مثل / للبحث) ما تشتغل وهو يكتب
  if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); finish(); }
  else if (e.key === ' ' && ed?.span?.closest('button,summary,label,[role="tab"]')) { e.preventDefault(); put(' '); } // المسافة داخل زر تضغطه
}
function typed() {
  const v = (ed.now = textNow()), { u, r } = ed;
  for (const x of currentLayer().idx.byAid.get(r.aid) ?? []) if (x !== u && x.kind === 'text') paintOther(x, v); // نفس الكلام في أماكن ثانية من الصفحة
  if (ed.area) { if (r.item) u.el.textContent = v; else { u.busy = false; paint(r.aid, v); u.busy = true; } } else if (u.h1) { u.el.setAttribute('aria-label', v); if (u.crumb) { u.crumb0 ??= u.crumb.textContent; u.crumb.textContent = v; } }
  count(); redraw(); if (!r.item) emit('typing', { aid: r.aid, text: v, page: r.page }); clearTimeout(ed.t); ed.t = setTimeout(save, 800); above(true);
}
const paintOther = (x, v) => { if (x.node) x.node.data = x.raw.match(/^\s*/)[0] + v + x.raw.match(/\s*$/)[0]; else if (!x.h1) x.el.textContent = v; };
function count() {
  const l = limitOf(ed.r.aid), bad = ed.now && tooMuch(ed.r.aid, ed.now), left = l?.[1] ? l[1] - ed.now.length : 99; let p = lineX().querySelector('.cnt'); const t = bad || (left <= 25 ? `باقي ${left} حرف` : '');
  if (!t) return p?.remove(); if (!p) lineX().append((p = h('p', { class: 'cnt', role: 'status' }))); p.textContent = t; p.className = 'cnt' + (bad ? ' over' : '');
}
// شي انزاد وما وصل الموقع: كل كلمة فيه تنكتب في مكانها مثل غيرها، وتنحفظ في إضافته نفسها
export const typingNew = () => !!ed?.r.item;
const newOf = (r) => edits().find((e) => (e.t === 'item' || e.t === 'add') && firstId(e) === r.item);
function writeNew(r, v) { const e = newOf(r); if (e) redraft(e, newSet(e, r.field, v)); }
/** التاريخ ومعه المكان والوقت لو هم في نفس السطر: لوح صغير */
function newDay(r) {
  const e = newOf(r), also = (r.el.dataset.also ?? '').split(',').filter(Boolean), spec = S.map.pages[r.page]?.blocks.find((b) => b.k === r.block)?.add ?? [], add = e.now.add, L = (k) => spec.find((f) => f.k === k)?.label ?? k;
  const day = h('input', { class: 'st-in', type: 'date', value: String(add.date ?? '').slice(0, 10) }), rest = also.map((k) => [k, h('input', { class: 'st-in', value: add[k] ?? '' })]);
  sheet({ title: also.length ? 'متى ووين؟' : 'متى؟', body: [h('label', { class: 'st-f' }, L('date'), day), ...rest.map(([k, i]) => h('label', { class: 'st-f' }, L(k), i))], actions: [{ label: 'حفظ', kind: 'main', run: () => { if (!day.value) { toast('اختر اليوم.'); return false; } const now = { ...newOf(r).now.add, date: day.value }; for (const [k, i] of rest) { const v = one(i.value); if (v) now[k] = v; else delete now[k]; } redraft(newOf(r), { add: now }); } }] });
}
function save() { if (!ed) return; const v = ed.now; if (!v || tooMuch(ed.r.aid, v)) return; if (ed.r.item) { if (v !== (ed.kept ?? ed.start)) { ed.kept = v; writeNew(ed.r, v); } return; } if (v !== (draftOf(ed.r.aid, 'text')?.now ?? ed.start)) draft({ aid: ed.r.aid, t: 'text', now: v, at: ed.r.at, block: ed.r.block, page: ed.r.page }); }
/** يخلّص الكتابة ويحفظ. back: يرجع الكلام مثل ما كان قبل الضغطة */
export function finish(back) {
  if (!ed) return; const { r, u, start, now: v, span, area } = ed, bad = v && tooMuch(r.aid, v); clearTimeout(ed.t); stopMic();
  if (!back && v && !bad) save(); ed = null; u.busy = false;
  if (span) { if (u.node) { if (span.isConnected) span.replaceWith(u.node); } else u.el.replaceChildren(...(u.h1 ? u.kids.map((k) => k[0]) : u.kids)); }
  if (area) { if (r.item) u.el.replaceChildren(...u.kids); else paint(r.aid); area.remove(); } lineX().querySelector('.cnt')?.remove(); paintAll(); if (r.item) reselect(); pad(0);
  if (!v) toast('ما ينفع يبقى فاضي، فرجع مثل ما كان.'); else if (bad) toast(`ما انحفظ: ${bad}.`);
  else if (!back && v !== start && !r.item) { emit('edited', { r, was: start, now: v }); elsewhere(r.aid, start, v); }
}
const pad = (px) => currentLayer()?.doc.documentElement.style.setProperty('--st-pad', px ? px + 'px' : '');
// المكان اللي يكتب فيه يبقى باين فوق السطر
function above(soft) {
  if (!ed) return; const f = frame(); if (!f) return; const v = window.visualViewport, bottom = (v ? v.offsetTop + v.height : innerHeight) - $('.st-line').offsetHeight - 24, top = (v?.offsetTop ?? 0) + (v && v.offsetTop > 40 ? 12 : 72);
  const r = f.rect(ed.span ?? ed.u.el), low = Math.min(r.bottom, r.top + 160); if (soft && low < bottom && r.top > top) return;
  if (low > bottom || r.top < top) { pad(Math.round(innerHeight * 0.75)); f.win.scrollBy(0, low > bottom ? low - bottom : r.top - top); }
}
on('sit', () => above(true));

// ---------- الضغط ----------
function picked(r) {
  if (r.event?.look || $('.st-app.fmt')) return; // مثال لـ«ورّني وين»، أو لوح «الشكل» مفتوح: الضغطة تنقله للمكان الجديد، وما تفتح الكتابة
  if (r.el.closest?.('a.lang')) return setTimeout(() => { deselect(); enUrl() ? openDevices({ en: true }) : toast('هذي الصفحة بالعربي بس.'); }, 0); // زر EN: نسختها الإنجليزية
  lineX().replaceChildren();
  if (r.t === 'block' || (r.t === 'item' && !S.frozen)) return;
  if (!r.mine) return toast(r.file || r.page !== S.page ? ownerOf(r.aid) === DEPTS.all.name ? 'هذا الكلام يعدّله مالك الموقع.' : `هذا الكلام عند ${ownerOf(r.aid)}.` : 'هذا مو من صفحات قسمك.');
  const d = draftOf(r.aid); if (d && (d.stuck || shutLock(d))) return stuckSheet([d]);
  if (r.item && r.mine && !S.frozen && !r.locked) return r.t === 'text' ? (r.field === 'date' ? newDay(r) : begin(r)) : undefined;
  if (S.frozen) return toast(S.me.role === 'owner' ? 'التعديل موقوف. افتحه من «خريطة الموقع».' : 'التعديل موقوف الحين قبل الإطلاق.');
  if (r.locked) { if (!has('locked')) toast('هذا اعتمده قائدك ومقفول.'); return emit('locked', r); }
  if (r.auto === 'fields') return fields(r);
  if (r.auto) return toast('هذا ينحسب لحاله، فما ينكتب باليد.');
  if (r.unit.attr) return rename(r);
  if (r.t === 'text') { begin(r); if (enOpen) english(r); }
}

// ---------- انقفل أو توقف وهو يكتب ----------
const words1 = (ds) => ds.map((d) => d.now).filter((v) => typeof v === 'string').join('\n');
/** كلامه باقي عنده: يقول له ليش ما نزل، وينسخه، ويطلب فتحه */
function stuckSheet(ds) {
  const ice = ds.some((d) => d.stuck === 'frozen') || (S.frozen && !ds.some((d) => d.stuck === 'locked')), one1 = ds.length === 1, l = !ice && one1 && shutLock(ds[0]), text = words1(ds), local = ds.some((d) => d.stuck);
  sheet({ title: ice ? 'التعديل توقف' : one1 ? 'هذا المكان انقفل' : 'هذي الأماكن انقفلت', body: [
    h('p', { text: ice ? 'مالك الموقع وقّف التعديل قبل الإطلاق.' : 'قائدك اعتمده وقفله.' }),
    h('p', { text: local ? 'آخر كلامك ما وصل الموقع، بس باقي هنا في جهازك. وينحفظ لحاله لو انفتح.' : 'تعديلك محفوظ عندك، وما ينزل لين ينفتح.' }),
    h('div', { class: 'st-note' }, ds.map((d) => h('p', { text: tell(d).now })))], actions: [
    l && { label: 'اطلب فتحه', kind: 'main', run: () => { emit('locked', { aid: ds[0].aid, page: ds[0].page, locked: l }); } },
    text && { label: 'انسخ كلامي', kind: l ? 'quiet' : 'main', run: async () => { await copy(text); return false; } },
    l ? { label: 'امسح تعديلي', run: () => { ds.forEach((d) => undraft(d.id)); toast('رجع مثل ما كان.'); } } : { label: 'طيب' }].filter(Boolean) });
}
let jams = [], jamT = 0;
// كم مكان ينرفض سوا (لصق رد الـAI مثلًا): لوح واحد يجمعها
function jammed(d) { deselect(); jams.push(d.id); clearTimeout(jamT); jamT = setTimeout(() => { const ds = mineDrafts().filter((x) => jams.includes(x.id)); jams = []; if (ds.length) stuckSheet(ds); }, 250); }
/** القفل وصل وهو يكتب: يوقف الكتابة على طول، فما يكمّل على الفاضي */
function halt() { if (!ed) return; const { r } = ed; if (!S.frozen && !(S.me.role === 'member' && lockOf(r.aid, r.block, r.page))) return; const same = ed.now === ed.start && !draftOf(r.aid); deselect(); if (same) toast(S.frozen ? 'التعديل توقف الحين قبل الإطلاق.' : 'قائدك اعتمد هذا المكان وقفله.'); }

// اسم على مجسم: ما له كلام ينكتب فوقه، فيتعدل من لوح صغير
function rename(r) {
  const ar0 = h('input', { class: 'st-in', value: r.value, maxlength: 80, autofocus: true }), en0 = draftOf(r.aid, 'text')?.en ?? enNow(r.base), en = h('input', { class: 'st-in', dir: 'ltr', lang: 'en', value: en0 });
  sheet({ title: 'الاسم', key: r.aid, body: [h('label', { class: 'st-f' }, 'بالعربي', ar0), h('label', { class: 'st-f' }, 'بالإنجليزي، لو تعرفه', en)], actions: [{ label: 'حفظ', kind: 'main', run: () => { const v = one(ar0.value), e = one(en.value); if (!v) { toast('ما ينفع يبقى فاضي.'); return false; } draft({ aid: r.aid, t: 'text', at: r.at, block: r.block, page: r.page, now: v, ...(e && e !== en0 && { en: e }) }); } }] });
}

// ---------- سطر المكان ----------
const editable = (r) => r.mine && !r.locked && r.t !== 'block' && r.t !== 'item' && !S.frozen;
export const hasBack = (r) => (r.item ? ed?.r.item === r.item && ed.now !== ed.start : hadBack(r));
const hadBack = (r) => S.drafts.some((d) => d.aid === r.aid && (!d.by || d.by === S.me.id)) || (ed?.r.aid === r.aid && ed.now !== ed.start) || !!liveOf(r.aid) || !!waiting(r.aid);
/** أرسله لقائده وما اعتمده للحين */
const waiting = (aid) => S.batches.find((b) => b.state === 'wait' && b.by === S.me.id && b.edits?.some((e) => e.aid === aid));
export const toLead = () => S.rule === 'lead' && S.me.role === 'member';
/** رجّعه: يشيل مسودتي، ولو ما فيه مسودة يرجّع آخر شي نزل */
export async function back(aid) {
  const typing = ed?.r.aid === aid && ed.now !== ed.start; if (ed?.r.aid === aid) finish(true);
  const mine = mineDrafts().filter((d) => d.aid === aid); if (mine.length) { mine.forEach((d) => undraft(d.id)); return toast('رجع مثل ما كان.'); }
  if (typing) return; const w = waiting(aid), l = liveOf(aid); if (!l && !w) return; const t = l && !w ? tell({ ...l, now: l.was, was: l.now }) : null;
  sheet({ title: w ? 'تسحبه من عند قائدك؟' : 'ترجّعه مثل ما كان؟', body: [h('p', { text: w ? 'للحين ما نزل. لو سحبته ما يوصل للزوار.' : toLead() ? 'هذا منشور. طلبك يروح لقائدك، وإذا وافق يرجع.' : 'هذا منشور، فيرجع عند الزوار خلال 10 دقايق تقريبًا.' }), t && l.t === 'text' ? h('p', { class: 'st-note', text: t.now }) : ''], actions: [
    { label: w ? 'اسحبه' : toLead() ? 'اطلبها من قائدك' : 'رجّعه', kind: 'main', run: async () => { const j = await api('revert', { aid, ...(l?.t === 'style' && !w && { t: 'style', page: l.page }) }); await refresh(); reverted(j); } }, { label: 'خله' }] });
}
/** بعد أي رجوع لشي منشور: يقول وش صار فعلًا */
export function reverted(j) { toast(j.batches?.some((b) => b.state === 'wait') ? 'وصلت لقائدك. إذا وافق يرجع، والحين ما تغيّر شي عند الزوار.' : j.batches?.length ? (S.demo ? 'رجع في نسخة التجربة.' : 'رجع. يبان للزوار خلال 10 دقايق.') : 'انسحب، وما نزل للزوار.'); }
const linkEl = (r) => r.el.closest('a[href]');
/** اللي اختاره هو الزر أو الرابط نفسه، مو كلام جوّا بطاقة تنضغط */
const isLink = (r) => r.t === 'text' && linkEl(r)?.textContent.trim() === r.el.textContent.trim();
const opens = (r) => r.item ? null : r.el.closest('a[href],button,summary,[role="tab"],[data-lx-open]') ?? (r.t === 'block' ? null : r.el.closest('li,figure,article')?.querySelector('a.open,a[href]'));
/** «افتحها»: صفحة من صفحاتي تنفتح هنا، ونافذة أو تبويب ينفتح في مكانه، واللي برّا القسم ما يفتح */
function open(r) {
  const e = opens(r), href = e?.getAttribute('href'); if (!e) return; finish();
  if (e.tagName !== 'A' || e.getAttribute('role') === 'tab' || e.hasAttribute('data-lb')) { deselect(); return press(e); }
  if (href.startsWith('#')) { deselect(); return frame().doc.getElementById(href.slice(1))?.scrollIntoView({ block: 'start' }); }
  const p = pageOf(e.href); if (!p) return toast('هذا رابط برّا الموقع. يفتح عند الزوار، مو من هنا.'); if (!allMine().includes(p)) return toast('هذي الصفحة عند قسم ثاني، فما تفتح من هنا.');
  const at = e.hash?.slice(1); go(p).then((ok) => ok && at && frame().doc.getElementById(at)?.scrollIntoView({ block: 'start' }));
}

// ---------- الرابط ----------
const site = (v) => S.map.pages[v] && v;
/** '' لو الرابط يمشي: https أو mailto أو اسم صفحة أو #مكان */
export function badLink(v) { if (/^https:\/\/[^\s/\\]+\.[^\s\\]+$/.test(v) || /^mailto:[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v) || /^#[\w-]+$/.test(v) || site(v.split('#')[0])) return ''; return /^http:/.test(v) ? 'لازم يبدأ بـ https' : 'الرابط مو صحيح. انسخه كامل من المتصفح.'; }
const tidy = (v) => { const s = v.trim().replace(/[\u200e\u200f]/g, ''); if (!s) return s; if (/^www\.|^[\w-]+(\.[\w-]+)+(\/|$)/i.test(s) && !/@/.test(s)) return 'https://' + s; if (/^[^\s@:/]+@[^\s@]+\.[a-z]+$/i.test(s)) return 'mailto:' + s; return s; };
function linkBox(value, name = 'وين يودّي؟') {
  const pages = allMine(), cur = site(value?.split('#')[0]) ? value : '';
  const inp = h('input', { class: 'st-in', type: 'url', dir: 'ltr', inputmode: 'url', placeholder: 'https://', value: cur ? '' : value ?? '', oninput: () => { if (inp.value) sel.value = ''; } });
  const sel = h('select', { class: 'st-in', onchange: () => { if (sel.value) inp.value = ''; } }, h('option', { value: '', text: 'رابط من برّا' }), cur && !pages.includes(cur) ? h('option', { value: cur, text: nameOf(cur.split('#')[0]) }) : '', pages.map((p) => h('option', { value: p, text: nameOf(p) }))); sel.value = cur;
  return { el: h('div', { class: 'st-set' }, h('label', { class: 'st-f' }, name, sel), h('label', { class: 'st-f' }, 'أو الصق رابط', inp)), get: () => sel.value || tidy(inp.value) };
}
function linkSheet(r) {
  const l = linkAid(r); if (!l) return; finish(); const b = linkBox(l.value);
  sheet({ title: 'الرابط', key: 'link:' + l.aid, body: [h('p', {}, 'لما الزائر يضغط ', h('b', { text: `«${cut(r.value, 40)}»` })), b.el], actions: [{ label: 'حفظ', kind: 'main', run: () => { const v = b.get(), bad = badLink(v); if (bad) { toast(bad); return false; } draft({ aid: l.aid, t: 'link', at: l.at, now: v, was: l.base, block: r.block }); toast('تغيّر الرابط.'); } }, { label: 'جرّبه', run: () => { const v = b.get(); if (badLink(v)) toast(badLink(v)); else if (site(v.split('#')[0])) toast('هذي صفحة من الموقع: ' + nameOf(v.split('#')[0])); else window.open(v, '_blank', 'noopener'); return false; } }] });
}

// ---------- لوح الخانات: تاريخ الفعالية والخبر ومكانه ورابطه ----------
const fileOf = (r) => r.file ?? (r.card && S.map.fields?.[r.card.split('#')[0] + '.yaml'] ? r.card.split('#')[0] + '.yaml' : null);
const fieldsOf = (r) => { const f = fileOf(r); return f && S.map.fields?.[f]?.length && mineAid(`y:${f}#${S.map.fields[f][0].path}`) ? f : null; };
function fields(r) {
  const file = fieldsOf(r); if (!file) return toast('هذا يتحدث لحاله من مكان ثاني.'); finish();
  const only = r.card?.includes('#') ? r.card.split('#')[1] : null; // بطاقة شخص داخل ملف فيه ناس غيره: خاناته بس
  const FIRST = ['date', 'time', 'place', 'speaker', 'link', 'registerUrl'], rank = (f) => { const i = FIRST.indexOf(f.path); return i < 0 ? 99 : i; }; // العنوان والكلام يتعدلون في مكانهم، فاللي ما يبان في الصفحة أول
  const rows = S.map.fields[file].filter((f) => f.type !== 'image' && (!only || f.path === only || f.path.startsWith(only + '.'))).sort((a, b) => rank(a) - rank(b)).map((f) => {
    const aid = `y:${file}#${f.path}`, words = f.type === 'text' || f.type === 'long', t = words ? 'text' : 'field', base = f.value ?? (f.type === 'bool' ? false : ''), now = valueFor(aid, base, t), lim = limitOf(aid);
    if (f.type === 'url') { const b = linkBox(now || '', f.label); return { f, aid, t, base, el: b.el, get: b.get, bad: (v) => (v ? badLink(v) : '') }; }
    const type = { date: 'date', bool: 'checkbox' }[f.type] ?? 'text', v = type === 'date' ? String(now).slice(0, 10) : now;
    const inp = f.type === 'select' ? h('select', { class: 'st-in' }, [...(f.req ? [] : [['', 'بدون']]), ...(f.options ?? [])].map(([o, l]) => h('option', { value: o, text: l }))) : f.type === 'long' || String(now).length > 60 ? h('textarea', { class: 'st-in', rows: 3 }) : h('input', { class: type === 'checkbox' ? '' : 'st-in', type, checked: type === 'checkbox' ? !!now : undefined });
    if (type !== 'checkbox') inp.value = v ?? ''; const note = h('small', {}); const bad = (x) => (type === 'checkbox' ? '' : !x ? (f.req ? 'ما ينفع يبقى فاضي' : '') : f.type === 'number' ? (isNaN(x) ? 'اكتب رقم بس' : '') : words ? tooMuch(aid, x) : '');
    const get = () => (type === 'checkbox' ? inp.checked : f.type === 'long' ? inp.value.replace(/[ \t]+/g, ' ').trim() : one(inp.value)); inp.addEventListener('input', () => { const b = bad(get()); note.textContent = b; note.className = b ? 'over' : ''; });
    return { f, aid, t, base, get, bad, same: v ?? '', el: h('label', { class: 'st-f' + (type === 'checkbox' ? ' sw' : '') }, f.label, inp, note) };
  });
  sheet({ title: cut((r.card && S.map.fields[file].find((f) => f.path === (only ? only + '.name' : 'title'))?.value) || (rows.length === 1 ? rows[0].f.label : 'التاريخ والمكان والرابط'), 44), key: `fields:${file}:${only ?? ''}`, body: few(rows.map((x) => x.el)), actions: [{ label: 'حفظ', kind: 'main', run: () => {
    const wrong = rows.find((x) => x.bad(x.get())); if (wrong) { toast(`${wrong.f.label}: ${wrong.bad(wrong.get())}`); return false; }
    let n = 0; for (const x of rows) { const v = x.get(), before = valueFor(x.aid, x.base, x.t); if (v === before || (x.same !== undefined && v === x.same && String(before).startsWith(String(v)))) continue; if (lockOf(x.aid)) continue; draft({ aid: x.aid, t: x.t, at: { file, path: x.f.path }, now: v, was: x.base, block: r.block }); n++; }
    toast(n ? 'محفوظ. وكل أماكنها تتغيّر بعد النشر.' : 'ما تغيّر شي.');
  } }] }); deselect();
}

// ---------- الإنجليزي ----------
let enOpen = false;
const enNow = (v) => { const { key, vals } = enKey(v), e = S.en[key]; return e ? enFill(e, vals) : ''; };
function english(r) {
  lineX().querySelector('.en')?.remove(); if (!ar(r.base ?? '')) return; let t = 0;
  const d = draftOf(r.aid, 'text'), inp = h('textarea', { class: 'st-in', rows: (d?.en ?? enNow(r.base)).length > 42 ? 3 : 1, dir: 'ltr', lang: 'en', autocomplete: 'off', placeholder: 'English (optional)', value: d?.en ?? enNow(r.base), onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); } }, oninput: () => { clearTimeout(t); t = setTimeout(keepEn, 800); }, onblur: () => { clearTimeout(t); keepEn(); } });
  const first = inp.value, keepEn = () => { const en = one(inp.value); if (!en || en === (draftOf(r.aid, 'text')?.en ?? first)) return; draft({ aid: r.aid, t: 'text', at: r.at, block: r.block, page: r.page, now: valueFor(r.aid, r.base, 'text'), en }); };
  lineX().append(h('label', { class: 'en' }, 'الإنجليزي، لو تعرفه', inp)); count2(r);
}
const count2 = () => { if (ed) count(); };

// ---------- المايك ----------
const Rec = window.SpeechRecognition ?? window.webkitSpeechRecognition; let rec = null;
export const listening = () => !!rec;
function stopMic() { if (rec) { const x = rec; rec = null; x.stop(); redraw(); } }
function mic() {
  if (rec) return stopMic(); if (!ed) { const r = selected(); if (r?.t !== 'text') return; select(r.item ? r : r.aid); if (!ed) return; } /* من «أشياء ثانية»: يرجع للكتابة ثم يسمع */ const m = (rec = new Rec()); m.lang = 'ar-SA'; m.continuous = true; m.interimResults = false;
  m.onresult = (e) => { for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) put((ed?.now && !/\s$/.test(ed.now) ? ' ' : '') + e.results[i][0].transcript.trim()); };
  m.onerror = (e) => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') toast('اسمح للمايك من إعدادات المتصفح، وجرّب مرة ثانية.'); else if (e.error !== 'aborted' && e.error !== 'no-speech') toast('ما سمعتك. جرّب مرة ثانية.'); };
  m.onend = () => { if (rec === m) { rec = null; redraw(); } }; try { m.start(); } catch { rec = null; } redraw();
}

// ---------- الصورة ----------
// سؤال الموافقة مرة لكل دفعة، ويرجع بعد النشر. ينحفظ في الجهاز، ومعه رقم كل صورة قال عنها «إيه»: فما ينسأل عنها مرة ثانية لو قفل الصفحة، ولا وقت «انشر»
let okd = null; const yes = () => { if (!okd) okd = keep.get('okpics'); return okd?.who === S.me?.id ? okd : { who: S.me?.id, at: 0, ids: [] }; }, agreed = () => yes().at > Date.now() - 864e5;
const agree = (on1, ids = []) => { const o = yes(); okd = { who: S.me?.id, at: on1 ? o.at || Date.now() : 0, ids: [...new Set([...o.ids, ...ids])].slice(-200) }; keep.set('okpics', okd); };
const isImg = (r) => r.t === 'image';
/** يسأل عن الموافقة مرة وحدة، ثم يكمّل */
export function okPhotos(run, off) {
  if (agreed()) return run();
  sheet({ title: 'اللي في الصور موافقين تنزل في الموقع؟', over: true, body: h('p', { text: 'نسألك مرة وحدة عن كل الصور اللي بتحطها الحين. ولو ما فيها أحد، اختر إيه.' }), actions: [{ label: 'إيه', kind: 'main', run: () => { agree(true); run(); } }, { label: 'لا', run: () => { off?.(); toast('خذ موافقتهم أول، وارجع حطها.'); } }] });
}
/** يرفع صورة كاملة بلا قص (المكان نفسه يقصّها، و«حرّكها» تختار اللي يبان). { img, alt, url, small, shaky } */
export async function takePhoto(file) { let b; try { b = await decode(file); } catch { throw Object.assign(new Error('img'), { say: 'ما قدرت أفتح هذي الصورة. جرّب صورة ثانية.' }); } const [w, h0] = size(b); let id; try { id = await upload(b, w / h0); } catch (e) { throw Object.assign(e, { say: e.status === 413 ? 'الصورة كبيرة مرة. جرّب غيرها.' : why(e) }); } return { img: id, alt: '', url: URL.createObjectURL(file), small: Math.min(w, h0) < 600, shaky: sharpness(b) < 45 }; }
/** صورة بطاقة انزادت: تتبدّل أو تنحط */
function swapNew(r) { const e0 = newOf(r), k = r.t === 'image' ? r.field : S.map.pages[r.page]?.blocks.find((b) => b.k === r.block)?.add?.find((f) => f.type === 'image')?.k; if (!e0 || !k) return; pickPhotos(async ([f]) => { toast('ترفع…'); try { const p = await takePhoto(f), e = newOf(r), old = k.split('.').reduce((x, y) => x?.[y], e.t === 'item' ? e.now.add : e.now); redraft(e, newSet(e, k, { img: p.img, alt: old?.alt ?? '' })); reselect(); toast(old ? 'تبدّلت الصورة.' : 'انحطت الصورة.'); } catch (x) { toast(x.say ?? why(x)); } }); }
/** يسأل عن الموافقة مرة، ثم يفتح الصور. fn(files) */
export function pickPhotos(fn, multiple = false) {
  const inp = h('input', { type: 'file', accept: 'image/*', multiple, hidden: true, onchange: () => { const f = [...inp.files]; inp.remove(); if (f.length) fn(f); } }); $('.st-app').append(inp);
  okPhotos(() => inp.click(), () => inp.remove());
}
async function decode(file) { try { return await createImageBitmap(file); } catch { const i = new Image(); i.src = URL.createObjectURL(file); try { await i.decode(); return i; } catch { throw Object.assign(new Error('img'), { error: 'img' }); } } }
const size = (b) => [b.naturalWidth ?? b.width, b.naturalHeight ?? b.height];
/** مهزوزة؟ تباين الحواف في نسخة صغيرة (Laplacian) */
export function sharpness(b) {
  const [w, h0] = size(b), W = 320, H = Math.max(8, Math.round((h0 / w) * W)), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(b, 0, 0, W, H);
  const d = x.getImageData(0, 0, W, H).data, g = new Float32Array(W * H); for (let i = 0; i < g.length; i++) g[i] = d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114;
  let s = 0, q = 0, n = 0; for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { const k = j * W + i, v = 4 * g[k] - g[k - 1] - g[k + 1] - g[k - W] - g[k + W]; s += v; q += v * v; n++; } return q / n - (s / n) ** 2;
}
/** ترفع صورة بعد القص على المقاس ratio، وترجّع { img, alt }. px/py: مكان القص 0–100 */
async function upload(b, ratio, px = 50, py = 50) {
  const [w, h0] = size(b), cw = Math.min(w, h0 * ratio), ch = cw / ratio, k = Math.min(1, 1600 / cw, 1600 / ch), c = document.createElement('canvas'); c.width = Math.round(cw * k); c.height = Math.round(ch * k);
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, ((w - cw) * px) / 100, ((h0 - ch) * py) / 100, cw, ch, 0, 0, c.width, c.height);
  let blob = null; for (const q of [0.86, 0.75, 0.6, 0.45]) { blob = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', q)); if (blob.size < 1400000) break; }
  const { id } = await api('image', blob); if (agreed()) agree(true, [id]); return id;
}
// يسحب داخل الإطار: كم يزيد من الصورة عن إطارها، ومنها نسبة المكان
function drags(boxEl, natural, get, set) {
  let p = null; boxEl.addEventListener('pointerdown', (e) => { p = { x: e.clientX, y: e.clientY, at: get() }; boxEl.setPointerCapture(e.pointerId); });
  boxEl.addEventListener('pointermove', (e) => { if (!p) return; const r = boxEl.getBoundingClientRect(), [w, h0] = natural(), k = Math.max(r.width / w, r.height / h0), ox = w * k - r.width, oy = h0 * k - r.height, c = (v) => Math.round(Math.min(100, Math.max(0, v)) * 10) / 10; set(ox > 1 ? c(p.at[0] - ((e.clientX - p.x) / ox) * 100) : 50, oy > 1 ? c(p.at[1] - ((e.clientY - p.y) / oy) * 100) : 50); });
  for (const k of ['pointerup', 'pointercancel']) boxEl.addEventListener(k, () => { p = null; });
  boxEl.tabIndex = 0; boxEl.addEventListener('keydown', (e) => { const d = { ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, -4], ArrowDown: [0, 4] }[e.key]; if (!d) return; e.preventDefault(); const [x, y] = get(), c = (v) => Math.min(100, Math.max(0, v)); set(c(x + d[0]), c(y + d[1])); });
}
/** لوح الصورة الجديدة: يسحبها داخل مقاس مكانها، وينبّهه لو صغيرة أو مهزوزة. done({ img, alt }, at).
    live: مكان يقصّها الموقع بنفسه (يغطي الإطار): { try(url) يحطها في الصفحة ويرجّع مقاس المكان، show(at), stop(), at }. وقتها تنرفع كاملة، والسحب يختار اللي يبان */
export async function cropSheet(file, ratio, alt, done, live) {
  let b; try { b = await decode(file); } catch { return toast('ما قدرت أفتح هذي الصورة. جرّب صورة ثانية.'); }
  const [w, h0] = size(b), url = URL.createObjectURL(file), img = h('img', { src: url, alt: '' }), frameBox = h('div', { class: 'st-crop', 'aria-label': 'اسحب الصورة داخل الإطار', role: 'img' }, img); let at = live?.at ?? [50, 50], moved = false;
  const hint = h('small', { text: 'اسحبها لين يبان اللي تبيه.' }), fit = (x) => { ratio = x; frameBox.style.aspectRatio = String(x); frameBox.style.maxWidth = `calc(46vh * ${x})`; hint.hidden = Math.abs(w / h0 - x) / x < 0.03; }, put2 = (x, y) => { at = [x, y]; img.style.objectPosition = `${x}% ${y}%`; }; put2(...at); fit(ratio);
  drags(frameBox, () => [w, h0], () => at, (x, y) => { moved = true; put2(x, y); live?.show(url, at); });
  const small = Math.min(w, h0 * ratio) < 800, shaky = sharpness(b) < 45, inp = h('input', { class: 'st-in', value: alt ?? '', maxlength: 250, placeholder: 'مثال: حضور اللقاء في القاعة' }); let ok = false;
  const s = sheet({ title: 'الصورة الجديدة', over: true, ...(live && { onopen: () => live.try(url, at).then((x) => x && s.el.isConnected && fit(x)), onclose: () => { if (!ok) live.stop(); } }), body: [frameBox, hint, small ? h('p', { class: 'st-note warn', text: 'هذي الصورة صغيرة، وممكن تطلع مو واضحة في اللابتوب.' }) : '', shaky ? h('p', { class: 'st-note warn', text: 'هذي الصورة شكلها مهزوزة. عندك أوضح منها؟' }) : '', h('label', { class: 'st-f' }, 'وش في الصورة؟', inp, h('small', { text: 'سطر يوصفها للي ما يقدر يشوفها.' }))],
    actions: [{ label: 'حطها', kind: 'main', run: async () => { let id; try { id = live ? await upload(b, w / h0) : await upload(b, ratio, ...at); } catch (e) { toast(e.status === 413 ? 'الصورة كبيرة مرة. جرّب غيرها.' : why(e)); return false; } ok = true; live?.stop(); await done({ img: id, alt: one(inp.value) }, moved ? at : null); } }, { label: 'غيرها', run: () => { pickPhotos(([f]) => cropSheet(f, ratio, inp.value, done, live)); } }] });
}
const ratioOf = (r) => { const i = r.el, a = i.naturalWidth && i.naturalHeight ? i.naturalWidth / i.naturalHeight : i.clientWidth / i.clientHeight; return Math.min(3.8, Math.max(0.5, a || 16 / 9)); };
const quad = ([x, y]) => ({ x, y, mx: x, my: y });
function swap(r) {
  const alt = draftOf(r.aid, 'image')?.now?.alt ?? r.el.getAttribute('alt') ?? '', i = r.el, fills = i.ownerDocument.defaultView.getComputedStyle(i).objectFit === 'cover' && i.clientWidth > 0, start = posOf(i);
  const live = fills && { at: start, stop: () => paint(r.aid), show: (url, at) => paint(r.aid, { url, pos: quad(at) }, 'image'), async try(url, at) { this.show(url, at); try { await i.decode(); } catch {} return i.clientWidth && i.clientHeight ? i.clientWidth / i.clientHeight : 0; } };
  pickPhotos(([f]) => cropSheet(f, fills ? i.clientWidth / i.clientHeight : ratioOf(r), alt, (now, at) => {
    const p = draftOf(r.aid, 'pos'); if (p) undraft(p.id); draft({ aid: r.aid, t: 'image', at: r.at, now, was: r.base, block: r.block, page: r.page });
    if (at) draft({ aid: r.aid, t: 'pos', now: quad(at), was: quad(start), block: r.block, page: r.page }); clipped(r) ? toast('تبدّلت الصورة. المقطع القديم انشال، تبي ترجّعه؟', { label: 'رجّع المقطع', ms: 12000, run: () => keepClip(r) }) : toast('تبدّلت الصورة.');
  }, live || undefined));
}
// بطاقة فوق صورتها مقطع قصير (clip): المقطع مصوّر للصورة القديمة، فينشال معها. وله يرجّعه، من التنبيه أو من زر المكان
const clipped = (r) => { const p = parseAid(r.aid); return p?.k === 'yaml' && /^(image|wide)$/.test(p.path) && S.map.clips?.includes(p.file); };
const swapped = (r) => isImg(r) && !r.item && clipped(r) && draftOf(r.aid, 'image')?.now?.img && draftOf(r.aid, 'image');
function keepClip(r) { const d = draftOf(r.aid, 'image'); if (!d?.now?.img) return; const { clip, ...now } = d.now; draft({ aid: r.aid, t: 'image', at: r.at, now: clip ? now : { ...now, clip: true }, was: d.was, block: r.block, page: r.page }); toast(clip ? 'انشال المقطع.' : 'رجع المقطع فوق الصورة.'); }

// مكان الصورة: إطار الجوال وإطار اللابتوب، كل واحد بمقاس مكانه الحقيقي
const covers = (i) => { if (i.ownerDocument.defaultView.getComputedStyle(i).objectFit !== 'cover' || !i.naturalWidth) return false; const a = i.naturalWidth / i.naturalHeight, b = i.clientWidth / i.clientHeight; return Math.abs(a - b) / a > 0.03; };
const posOf = (i) => i.ownerDocument.defaultView.getComputedStyle(i).objectPosition.split(' ').map((v) => (v.endsWith('%') ? parseFloat(v) : 50));
async function move(r) {
  const img = r.el, here = frame().win.innerWidth <= 720 ? 'm' : 'd', src = img.currentSrc || img.src, old = draftOf(r.aid, 'pos') ?? liveOf(r.aid, 'pos'), cur = posOf(img), nat = [img.naturalWidth, img.naturalHeight];
  const p = old ? { ...old.now } : { x: cur[0], y: cur[1], mx: cur[0], my: cur[1] }, was = { ...p }, ratios = { [here]: img.clientWidth / img.clientHeight };
  const make = (k, name) => { const [a, c] = k === 'm' ? ['mx', 'my'] : ['x', 'y'], i = h('img', { src, alt: '' }), b = h('div', { class: 'st-crop', role: 'img', 'aria-label': `اسحب الصورة في ${name}` }, i), draw = () => { i.style.objectPosition = `${p[a]}% ${p[c]}%`; }; drags(b, () => nat, () => [p[a], p[c]], (x, y) => { p[a] = x; p[c] = y; draw(); paint(r.aid, p, 'pos'); }); draw(); return { b, fig: h('figure', {}, b, h('figcaption', { text: name })) }; };
  const m = make('m', 'الجوال'), d = make('d', 'اللابتوب'), fit = () => { m.b.style.aspectRatio = String(ratios.m ?? 1); d.b.style.aspectRatio = String(ratios.d ?? 1.6); }; fit(); let ok = false;
  sheet({ title: 'حرّك الصورة داخل إطارها', onclose: () => { if (!ok) paint(r.aid); }, body: [h('div', { class: 'st-pos' }, m.fig, d.fig), h('small', { text: 'اسحب كل وحدة لين يبان اللي تبيه.' })], actions: [{ label: 'حفظ', kind: 'main', run: () => { ok = true; paint(r.aid); draft({ aid: r.aid, t: 'pos', now: { ...p }, was: old ? old.was : was, block: r.block, page: r.page }); } }, { label: 'خلها بالوسط', run: () => { Object.assign(p, { x: 50, y: 50, mx: 50, my: 50 }); m.b.firstChild.style.objectPosition = d.b.firstChild.style.objectPosition = '50% 50%'; paint(r.aid, p, 'pos'); return false; } }] });
  const other = here === 'm' ? 'd' : 'm'; try { await peek(r.page, other === 'm' ? 390 : 1280, (L) => { const x = (L.idx.byAid.get(r.aid) ?? []).map((u) => u.el).find((e) => e.clientWidth); if (x) ratios[other] = x.clientWidth / x.clientHeight; }); fit(); } catch {}
}

const places = (n, more = '') => (n === 1 ? `${more ? 'مكان ثاني' : 'مكان واحد'}` : n === 2 ? `مكانين${more ? ' ثانيين' : ''}` : n <= 10 ? `${n} أماكن${more ? ' ثانية' : ''}` : `${n} مكان${more ? ' ثاني' : ''}`);

// ---------- دوّر وبدّل ----------
// نفس الطول دايمًا، فمكان الكلمة نفسه في الأصل: الهمزات والتاء المربوطة ما تفرق في البحث
const fold = (s) => s.replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase();
const all = (s, q) => { const a = fold(s), b = fold(q), out = []; for (let i = a.indexOf(b); i >= 0; i = a.indexOf(b, i + b.length)) out.push(i); return out; };
export const swapIn = (s, q, to) => { let out = s; for (const i of all(s, q).reverse()) out = out.slice(0, i) + to + out.slice(i + q.length); return out; };
async function findAll(q, tick) {
  const seen = new Set(), out = []; for (const page of allMine()) { const { idx } = await pageDoc(page); tick?.(nameOf(page)); for (const u of idx.units) { if (u.kind !== 'text' || seen.has(u.aid) || u.auto || !mineAid(u.aid, page) || lockOf(u.aid, u.block, page)) continue; const v = valueFor(u.aid, u.base, 'text'); if (all(v, q).length) { seen.add(u.aid); out.push({ page, u, v }); } } } return out;
}
function findSheet(q0 = '', to0 = '') {
  finish(); let hits = []; const q = h('input', { class: 'st-in', type: 'search', value: q0, autofocus: !q0, enterkeyhint: 'search', autocomplete: 'off' }), to = h('input', { class: 'st-in', value: to0, autocomplete: 'off' }), list = h('ul', { class: 'st-list' }), note = h('p', { role: 'status' }); let run = 0;
  const look = async () => { const s = one(q.value), my = ++run; hits = []; list.replaceChildren(); if (s.length < 2) { note.textContent = 'اكتب كلمة أو اسم.'; return; } note.textContent = 'أدوّر في صفحاتك…'; try { hits = await findAll(s, () => {}); } catch (e) { note.textContent = why(e); return; } if (my !== run) return;
    note.textContent = hits.length ? `لقيتها في ${places(hits.length)}.` : 'ما لقيتها في صفحاتك.';
    list.replaceChildren(...hits.map((x) => { const i = all(x.v, s)[0], a = Math.max(0, i - 24); x.box = h('input', { type: 'checkbox', checked: true, 'aria-label': 'بدّلها هنا' }); return h('li', {}, x.box, h('button', { type: 'button', class: 'tx', onclick: () => { closeSheet(); go(x.page, x.u.aid).then(() => select(x.u.aid)); } }, h('span', {}, (a ? '…' : '') + x.v.slice(a, i), h('mark', { text: x.v.slice(i, i + s.length) }), cut(x.v.slice(i + s.length), 40)), h('small', { text: nameOf(x.page) }))); })); };
  let t = 0; q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(look, 450); });
  sheet({ title: 'دوّر وبدّل', body: [h('label', { class: 'st-f' }, 'دوّر عن', q), h('label', { class: 'st-f' }, 'وبدّلها بـ', to), note, list], actions: [{ label: 'بدّل المختار', kind: 'main', run: () => {
    const s = one(q.value), b = one(to.value), on2 = hits.filter((x) => x.box.checked); if (!on2.length) { toast('اختر مكان واحد على الأقل.'); return false; } if (!b) { toast('اكتب الكلمة الجديدة.'); return false; }
    let n = 0, no = 0; for (const x of on2) { const now = one(swapIn(x.v, s, b)); if (!now || tooMuch(x.u.aid, now)) { no++; continue; } const d = draftOf(x.u.aid, 'text'); draft({ aid: x.u.aid, t: 'text', now, page: x.page, block: x.u.block, at: d?.at ?? atOf(x.u.aid, 'text', x.u), was: d?.was ?? liveOf(x.u.aid, 'text')?.now ?? x.u.base }); n++; }
    toast(`تبدّلت في ${places(n)}${no ? `، و${no} ما يكفيها مكانها` : ''}.`);
  } }] }); if (q0) look(); else note.textContent = 'اكتب كلمة أو اسم.';
}
// غيّر اسم وهو موجود في أماكن ثانية من ملفات قسمه: نقوله، وهو يقرر
function elsewhere(aid, was, now) {
  if (was.length < 6 || was.split(' ').length < 2) return; const n = (S.map.strings ?? []).filter(([f, p, v]) => { const a = `y:${f}#${p}`; return a !== aid && !aid.startsWith(a + '~') && typeof v === 'string' && v.includes(was) && mineAid(a) && String(valueFor(a, v, 'text')).includes(was); }).length;
  if (n) toast(`«${cut(was, 24)}» مكتوبة في ${places(n, true)}.`, { label: 'شوفها', run: () => findSheet(was, now) });
}

// ---------- عنوان الصفحة في قوقل ----------
function seo() {
  const page = S.page, P = S.map.pages[page], aid = 'p:' + page, base = { title: P.title, desc: P.desc ?? '' }, cur = valueFor(aid, base, 'seo');
  const t = h('input', { class: 'st-in', value: cur.title, maxlength: 70 }), d = h('textarea', { class: 'st-in', rows: 4, value: cur.desc, maxlength: 200 }), n = h('small', {}), c = () => { n.textContent = `${d.value.trim().length} حرف. الأحسن بين 50 و160.`; }; d.addEventListener('input', c); c();
  sheet({ title: `«${nameOf(page)}» في قوقل`, key: 'seo:' + page, body: [h('label', { class: 'st-f' }, 'العنوان', t, page === 'index' ? '' : h('small', { text: 'اسم النادي ينضاف بعده لحاله.' })), h('label', { class: 'st-f' }, 'الوصف', d, n)], actions: [{ label: 'حفظ', kind: 'main', run: () => { const now = { title: one(t.value), desc: one(d.value) }; if (!now.title || !now.desc) { toast('اكتب العنوان والوصف.'); return false; } draft({ aid, t: 'seo', at: {}, now, was: base, page }); } }] });
}

// ---------- انشر ----------
const word = (n) => (n === 1 ? 'تعديل واحد' : n === 2 ? 'تعديلين' : n <= 10 ? `${n} تعديلات` : `${n} تعديل`);
/** يوديه لمكان التعديل نفسه، والبطاقة المضافة لنفسها */
async function visit(d) { const ok = await go(d.page, d.t === 'item' || d.t === 'add' ? null : d.aid); if (!ok || (d.t !== 'item' && d.t !== 'add')) return; const doc = currentLayer().doc, k = firstId(d), el = doc.querySelector(`[data-item="${k}"],[data-add="${k}"]`); el ? reveal(el) : show(d.aid); }
export function publishSheet() {
  finish(); const every = mineDrafts(), shut = every.filter(shutLock), ds = every.filter((d) => !shutLock(d)); if (!every.length) return toast('ما فيه شي جديد تنشره.');
  const pages = [...new Set(ds.map((d) => d.page))], lead = toLead(), here = S.page, count = (p) => mineDrafts().filter((d) => !shutLock(d) && (!p || d.page === p)).length;
  const row = (d) => { const t = tell(d); return h('li', {}, h('button', { type: 'button', class: 'tx', onclick: () => { s.close(); visit(d).then(() => shutLock(d) && stuckSheet([d])); } }, d.t === 'style' ? styleLines(d) : h('b', { text: t.now }), t.was ? (t.same ? h('small', { text: t.was }) : h('del', { text: t.was })) : ''), h('button', { type: 'button', class: 'st-chip', onclick: (e) => { undraft(d.id); const li = e.currentTarget.closest('li'), sec = li.closest('section'); li.remove(); if (!sec.querySelector('li')) sec.remove(); if (!mineDrafts().length) s.close(); else label(); } }, h('span', { text: 'رجّعه' }))); };
  const some = pages.length > 1 && pages.includes(here), send = lead ? 'أرسلها لقائدك' : 'انشر', each = lead ? 'أرسل' : 'انشر';
  const locked = shut.length ? h('section', {}, h('small', { text: 'مقفولة، تبقى عندك وما تنزل الحين' }), h('ul', { class: 'st-list' }, shut.map(row))) : '';
  const s = sheet({ title: !ds.length ? 'ما تنزل الحين' : lead ? 'تروح لقائدك' : 'بينزل للزوار', cls: 'pub', body: [...pages.map((p) => h('section', {}, h('small', { text: nameOf(p) }), h('ul', { class: 'st-list' }, ds.filter((d) => d.page === p).map(row)))), locked], actions: !ds.length ? [{ label: 'طيب' }] : [{ label: send, kind: 'main', run: () => publish(s) }, ...(some ? [{ label: 'هالصفحة بس', run: () => publish(s, here) }] : []), { label: 'أكمل شغلي' }] });
  const [all, one1] = s.el.querySelectorAll('.st-sheet-f .st-btn'), label = () => { if (!some) return; all.textContent = `${each} الكل (${count()})`; one1.textContent = `هالصفحة بس (${count(here)})`; one1.hidden = !count(here) || count(here) === count(); }; label();
}
// سؤال داخل اللوح المفتوح، وكل جواب له زر: [[النص, القيمة, رئيسي؟]]
const ask = (s, body, opts) => new Promise((ok) => { const b = s.el.querySelector('.st-sheet-b'), foot = s.el.querySelector('.st-sheet-f'); foot.hidden = true; const end = (v) => { box.remove(); foot.hidden = false; ok(v); }, box = h('div', { class: 'st-note', role: 'group' }, body, h('div', { class: 'st-two-b' }, opts.map(([t, v, main]) => h('button', { type: 'button', class: 'st-btn' + (main ? ' main' : ''), text: t, onclick: () => end(v) })))); b.append(box); box.scrollIntoView({ block: 'nearest' }); box.querySelector('button').focus({ preventScroll: true }); });
const imgs = (v) => [...JSON.stringify(v ?? null).matchAll(/"img":"(x?[0-9a-f]{32})"/g)].map((m) => m[1]), hasPic = (d) => { const old = imgs(d.was); return imgs(d.now).some((i) => !old.includes(i)); }; // صورة جديدة، مو اللي انتشرت قبل ووافقوا عليها
/** يشيل الصور من مسوداته ويخلي الباقي: الخبر ينزل بلا صورته، والصور اللي ما لها معنى بلا صورة تنشال */
function noPics(ds) {
  for (const d of ds.filter(hasPic)) {
    if (d.t === 'item') { const spec = S.map.pages[d.page]?.blocks.find((b) => b.k === d.at?.cards)?.add ?? [], add = Object.fromEntries(Object.entries(d.now.add).filter(([, v]) => !v?.img)); if (spec.every((f) => f.type !== 'image' || !f.req) && Object.keys(add).length) { draft({ ...d, now: { add } }); continue; } }
    undraft(d.id); for (const p of mineDrafts(true)) if (p.t === 'pos' && p.aid === d.aid) undraft(p.id);
  }
}
async function publish(s, page) {
  const mine = () => mineDrafts(true).filter((d) => (!page || d.page === page) && !d.stuck && !shutLock(d)), safe = async () => (await settled()) || (toast('باقي ما انحفظ كله. تأكد من النت وجرّب مرة ثانية.'), false); if (!(await safe())) return false;
  let ds = mine(), j; const holes = ds.map((d) => [d, gapsIn([d.now, d.en], d.was)]).filter(([, g]) => g.length); // [عدد] كتبها الـAI مكان معلومة ما يعرفها
  if (holes.length) { const at1 = await ask(s, [h('p', { text: 'فيه كلام ناقص بين قوسين، وبيشوفه الزوار كذا:' }), h('ul', {}, holes.map(([d, g]) => h('li', { text: `${g.join(' و')} في «${cut(tell(d).now, 50)}»` })))], [['أكمّلها أول', 'go', true], ['انشرها كذا', 'on']]); if (at1 === 'go') { s.close(); visit(holes[0][0]); return true; } }
  const small = tinyIn(ds); if (small.length) { // صغّره لين صار ما ينقرا، وما قال «خله كذا»
    const one = small.length === 1, back1 = await ask(s, [h('p', { text: one ? 'هذا صار صغير، وما ينقرا على الجوال:' : 'هذي صارت صغيرة، وما تنقرا على الجوال:' }), h('ul', {}, small.map((d) => h('li', {}, styleLines(d))))], [[one ? 'رجّع حجمه' : 'رجّع حجمها', true, true], ['خله كذا', false]]);
    if (back1) { small.forEach((d) => restyle({ aid: d.aid, page: d.page, block: d.block, at: d.at }, { s: null })); if (!(await safe())) return false; ds = mine(); if (!ds.length) { toast('رجع حجمه، وما باقي شي تنشره.'); return true; } } else tinyOk(small);
  }
  const fresh = (d) => imgs(d.now).filter((i) => !imgs(d.was).includes(i) && !yes().ids.includes(i)); let pics = ds.filter((d) => fresh(d).length); const shown = mineDrafts().filter((d) => pics.includes(d));
  if (pics.length) {
    if (await ask(s, h('p', { text: 'اللي في الصور موافقين تنزل في الموقع؟' }), [['إيه', true, true], ['لا', false]])) agree(true, pics.flatMap(fresh));
    else {
      const many = shown.length > 1, rest = mineDrafts().filter((d) => (!page || d.page === page) && !shutLock(d) && !pics.includes(d) && !(d.t === 'pos' && pics.some((x) => x.aid === d.aid))).length + pics.filter((d) => d.t === 'item').length;
      const go1 = await ask(s, [h('p', { text: many ? 'هذي الصور ما تنزل بلا موافقتهم:' : 'هذي الصورة ما تنزل بلا موافقتهم:' }), h('ul', {}, shown.map((d) => h('li', { text: tell(d).now })))], [[`شيل ${many ? 'الصور' : 'الصورة'}${rest ? ' وانشر الباقي' : ''}`, true, true], ['خلها، وأنشر بعدين', false]]);
      if (!go1) return true; noPics(ds); if (!(await safe())) return false; ds = mine(); pics = []; if (!ds.length) { toast('انشالت، وما باقي شي تنشره.'); return true; }
    }
  }
  try { j = await api('publish', { ids: ds.map((d) => d.id), ...(ds.some((d) => imgs(d.now).length) && { consent: true }), ...(holes.length && { gaps: true }) }); } catch (e) { const d = e.status === 409 && S.drafts.find((x) => x.id === e.id); if (d) { s.close(); conflictOf(d, e); return true; }
    if (e.status === 423 && e.items?.length) { e.items.forEach((x) => sawLock(x.id, x)); if (mine().length) return publish(s, page); s.close(); publishSheet(); return true; } throw e; } // المقفول يبقى مسودة عنده، والباقي ينزل
  agree(false); await refresh(); emit('published', j); const st = j.batches?.[0]?.state, shut = mineDrafts().filter((d) => shutLock(d) && (!page || d.page === page)), left = mineDrafts().filter((d) => !shutLock(d)).length, t1 = shut[0] && tell(shut[0]).now;
  toast((st === 'wait' ? 'وصلت لقائدك. إذا اعتمدها تنزل لحالها.' : S.demo ? 'نزل في نسخة التجربة.' : !S.canPublish ? 'انحفظت. تنزل لحالها أول ما يرجع النشر.' : 'وصل. يبان للزوار خلال 10 دقايق.') + (left ? ` وباقي ${word(left)}.` : '') + (!shut.length ? '' : shut.length === 1 ? ` وباقي عندك ${shut[0].t === 'text' ? `«${cut(t1, 36)}»` : cut(t1, 46)}، لأن مكانه مقفول.` : ` وباقي عندك ${word(shut.length)} أماكنها مقفولة.`), shut.length ? { label: 'شوفها', run: () => (shut.length === 1 ? stuckSheet(shut) : publishSheet()) } : {});
}
import { conflict as conflictOf, DEPTS } from './core.js';
const states = new Map();
function watch() { for (const b of S.batches ?? []) { const old = states.get(b.id); if (b.by === S.me.id && old && old !== 'on' && old !== 'wait' && b.state === 'on') toast('يبان للكل الحين.'); states.set(b.id, b.state); } }

export function start() {
  addEventListener('pagehide', () => finish()); on('select', picked); on('deselect', () => { finish(); lineX().replaceChildren(); }); on('leave', () => finish()); on('state', watch); on('state', halt); on('stuck', jammed); on('seo', (p) => (p && p !== S.page ? go(p).then(seo) : seo()));
  addButton('bar', { id: 'undo', label: 'رجّعه', order: 10, icon: 'undo', when: (r) => editable(r) && (hasBack(r) || (!isImg(r) && !canMove(r))), off: (r) => !hasBack(r), run: (r) => { if (!r.item) return back(r.aid).catch((e) => toast(why(e))); const { start, kept } = ed ?? {}; finish(true); if (kept !== undefined) writeNew(r, start); reselect(); } });
  addButton('bar', { id: 'swap', label: 'بدّلها', order: 9.5, when: (r) => isImg(r) && editable(r), run: (r) => (r.item ? swapNew(r) : swap(r)) });
  addButton('bar', { id: 'clip', label: (r) => (swapped(r)?.now.clip ? 'شيل المقطع' : 'رجّع المقطع'), order: 12, when: (r) => !!swapped(r) && editable(r), run: keepClip });
  addButton('bar', { id: 'newpic', label: 'حط صورة', order: 14, when: (r) => { const e = r.item && r.t !== 'image' && r.mine && !S.frozen && newOf(r), f = e?.t === 'item' && S.map.pages[r.page]?.blocks.find((b) => b.k === r.block)?.add?.find((x) => x.type === 'image'); return !!f && !e.now?.add?.[f.k]; }, run: swapNew });
  addButton('bar', { id: 'pos', label: 'حرّكها', order: 11.5, when: (r) => isImg(r) && !r.item && editable(r) && covers(r.el), run: move });
  if (Rec) addButton('bar', { id: 'mic', label: () => (rec ? 'أسمعك…' : 'قلها بصوتك'), order: 25, must: () => !!rec, icon: 'mic', when: () => !!ed, run: mic });
  addButton('bar', { id: 'en', label: 'الإنجليزي', order: 50, when: (r) => r.t === 'text' && !r.item && editable(r) && !r.auto && S.map.pages[r.page]?.en !== false && ar(r.base ?? ''), run: (r) => { enOpen = !lineX().querySelector('.en'); if (enOpen) { english(r); lineX().querySelector('.en .st-in').focus(); } else lineX().querySelector('.en').remove(); } });
  addButton('bar', { id: 'fields', label: (r) => ({ events: 'التاريخ والمكان', news: 'التاريخ والرابط' })[fieldsOf(r).split('/')[0]] ?? 'كل خاناتها', order: 45, when: (r) => !!fieldsOf(r), run: fields });
  addButton('bar', { id: 'link', label: 'الرابط', order: 55, at: (r) => (isLink(r) ? 11.75 : 55), must: isLink, when: (r) => editable(r) && !!linkAid(r) && !!linkEl(r), run: linkSheet });
  addButton('bar', { id: 'open', label: 'افتحها', order: 60, when: (r) => !!opens(r), run: open });
  addButton('more', { id: 'find', group: 'page', label: 'دوّر وبدّل', hint: 'كلمة أو اسم في كل صفحاتك، مرة وحدة', order: 20, run: () => findSheet() });
  addButton('more', { id: 'seo', group: 'page', label: 'عنوان الصفحة في قوقل', hint: 'السطرين اللي يشوفهم اللي يدوّر', order: 70, run: seo });
  addButton('more', { id: 'box', group: 'help', label: () => (box() ? 'رجّع الكتابة فوق الكلام نفسه' : 'الكيبورد ما يفتح معك؟'), hint: box() ? '' : 'نحط لك خانة تكتب فيها تحت', order: 95, run: () => { keep.set('box', box() ? null : true); toast(box() ? 'الحين اضغط أي كلام، وتطلع لك خانة تكتب فيها.' : 'رجعت الكتابة فوق الكلام نفسه.'); } });
  // الضغط على أزرار السطر ما يقفل الكيبورد
  $('.st-line').addEventListener('pointerdown', (e) => { if (!e.target.closest('input,textarea')) e.preventDefault(); }); $('.st-line').addEventListener('mousedown', (e) => { if (!e.target.closest('input,textarea')) e.preventDefault(); });
  $('.st-done').onclick = () => deselect();
  $('[data-do="publish"]').onclick = publishSheet;
}
