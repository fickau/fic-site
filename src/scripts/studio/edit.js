// التعديل نفسه: يضغط الكلام ويكتب فوقه، والرابط، والتاريخ والمكان، والإنجليزي، والصورة ومكانها، والمايك، ورجّعه، ودوّر وبدّل، وانشر.
import { S, api, on, emit, has, h, icon, sheet, toast, addButton, redraw, draft, undraft, go, show, select, deselect, selected, resolve, press, pageOf, nameOf, allMine, pageDoc, mineAid, ownerOf, draftOf, liveOf, lockOf, mineDrafts, valueFor, settled, refresh, paint, paintAll, keep, why, frame, currentLayer, place, linkAid, atOf, norm, parseAid, cut, closeSheet } from './core.js';
import { enKey, enFill } from '../../lib/en-key.js';
import { peek } from './devices.js';

// المتغير الوحيد بين طريقتين: false الكتابة في مكانها، وtrue خانة فوق الكيبورد والكلام يتغير في مكانه (لو الآيفون ما فتح الكيبورد داخل الصفحة)
const box = () => keep.get('box') === true;
const $ = (q) => document.querySelector(q);
const one = (s) => s.replace(/[\u200b\ufeff]/g, '').replace(/\s+/g, ' ').trim();
const ar = (s) => /[\u0621-\u064a]/.test(s);

// ---------- الحدود: نفس اللي يوقف عليها الموقع ----------
function limitOf(aid) { const p = parseAid(aid); if (p?.k !== 'yaml' || p.line !== undefined) return null; return S.map.limits?.[p.file.split('/')[0]]?.[p.path.replace(/\[\d+\]/g, '[]')] ?? null; }
/** '' لو الكلام يمشي، أو سبب بسيط */
export function tooMuch(aid, v) { const l = limitOf(aid), n = v.length; if (!l) return n > 4000 ? `زاد ${n - 4000} حرف` : ''; if (l[1] && n > l[1]) return `زاد ${n - l[1]} حرف عن مكانه`; if (v && n < l[0]) return `ناقص ${l[0] - n} حرف`; return ''; }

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
  if (ed.area) { u.busy = false; paint(r.aid, v); u.busy = true; } else if (u.h1) { u.el.setAttribute('aria-label', v); if (u.crumb) { u.crumb0 ??= u.crumb.textContent; u.crumb.textContent = v; } }
  count(); emit('typing', { aid: r.aid, text: v, page: r.page }); clearTimeout(ed.t); ed.t = setTimeout(save, 800); above(true);
}
const paintOther = (x, v) => { if (x.node) x.node.data = x.raw.match(/^\s*/)[0] + v + x.raw.match(/\s*$/)[0]; else if (!x.h1) x.el.textContent = v; };
function count() {
  const l = limitOf(ed.r.aid), bad = ed.now && tooMuch(ed.r.aid, ed.now), left = l?.[1] ? l[1] - ed.now.length : 99; let p = lineX().querySelector('.cnt'); const t = bad || (left <= 25 ? `باقي ${left} حرف` : '');
  if (!t) return p?.remove(); if (!p) lineX().append((p = h('p', { class: 'cnt', role: 'status' }))); p.textContent = t; p.className = 'cnt' + (bad ? ' over' : '');
}
function save() { if (!ed) return; const v = ed.now; if (!v || tooMuch(ed.r.aid, v)) return; if (v !== (draftOf(ed.r.aid, 'text')?.now ?? ed.start)) draft({ aid: ed.r.aid, t: 'text', now: v, at: ed.r.at, block: ed.r.block, page: ed.r.page }); }
/** يخلّص الكتابة ويحفظ. back: يرجع الكلام مثل ما كان قبل الضغطة */
export function finish(back) {
  if (!ed) return; const { r, u, start, now: v, span, area } = ed, bad = v && tooMuch(r.aid, v); clearTimeout(ed.t); stopMic();
  if (!back && v && !bad) save(); ed = null; u.busy = false;
  if (span) { if (u.node) { if (span.isConnected) span.replaceWith(u.node); } else u.el.replaceChildren(...(u.h1 ? u.kids.map((k) => k[0]) : u.kids)); }
  if (area) { paint(r.aid); area.remove(); } lineX().querySelector('.cnt')?.remove(); paintAll(); pad(0);
  if (!v) toast('ما ينفع يبقى فاضي، فرجع مثل ما كان.'); else if (bad) toast(`ما انحفظ: ${bad}.`);
  else if (!back && v !== start) { emit('edited', { r, was: start, now: v }); elsewhere(r.aid, start, v); }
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
  lineX().replaceChildren();
  if (r.t === 'block') return;
  if (!r.mine) return toast(r.file || r.page !== S.page ? `هذا الكلام عند ${ownerOf(r.aid)}.` : 'هذا مو من صفحات قسمك.');
  if (S.frozen && S.me.role !== 'owner') return toast('التعديل موقوف الحين قبل الإطلاق.');
  if (r.locked) { if (!has('locked')) toast('هذا اعتمده قائدك ومقفول.'); return emit('locked', r); }
  if (r.auto === 'fields') return fields(r);
  if (r.auto) return toast('هذا ينحسب لحاله، فما ينكتب باليد.');
  if (r.unit.attr) return rename(r);
  if (r.t === 'text') { begin(r); if (enOpen) english(r); }
}

// اسم على مجسم: ما له كلام ينكتب فوقه، فيتعدل من لوح صغير
function rename(r) {
  const ar0 = h('input', { class: 'st-in', value: r.value, maxlength: 80, autofocus: true }), en0 = draftOf(r.aid, 'text')?.en ?? enNow(r.base), en = h('input', { class: 'st-in', dir: 'ltr', lang: 'en', value: en0 });
  sheet({ title: 'الاسم', body: [h('label', { class: 'st-f' }, 'بالعربي', ar0), h('label', { class: 'st-f' }, 'بالإنجليزي، لو تعرفه', en)], actions: [{ label: 'حفظ', kind: 'main', run: () => { const v = one(ar0.value), e = one(en.value); if (!v) { toast('ما ينفع يبقى فاضي.'); return false; } draft({ aid: r.aid, t: 'text', at: r.at, block: r.block, page: r.page, now: v, ...(e && e !== en0 && { en: e }) }); } }] });
}

// ---------- سطر المكان ----------
const editable = (r) => r.mine && !r.locked && r.t !== 'block' && !(S.frozen && S.me.role !== 'owner');
const hasBack = (r) => S.drafts.some((d) => d.aid === r.aid && (!d.by || d.by === S.me.id)) || (ed?.r.aid === r.aid && ed.now !== ed.start) || !!liveOf(r.aid);
/** رجّعه: يشيل مسودتي، ولو ما فيه مسودة يرجّع آخر شي نزل */
export async function back(aid) {
  const typing = ed?.r.aid === aid && ed.now !== ed.start; if (ed?.r.aid === aid) finish(true);
  const mine = mineDrafts().filter((d) => d.aid === aid); if (mine.length) { mine.forEach((d) => undraft(d.id)); return toast('رجع مثل ما كان.'); }
  if (typing) return; const l = liveOf(aid); if (!l) return;
  await api('revert', { aid }); await refresh(); toast('رجع مثل ما كان قبل.');
}
const linkEl = (r) => r.el.closest('a[href]');
const opens = (r) => r.el.closest('a[href],button,summary,[role="tab"],[data-lx-open]') ?? (r.t === 'block' ? null : r.el.closest('li,figure,article')?.querySelector('a.open,a[href]'));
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
  sheet({ title: 'الرابط', body: [h('p', {}, 'لما الزائر يضغط ', h('b', { text: `«${cut(r.value, 40)}»` })), b.el], actions: [{ label: 'حفظ', kind: 'main', run: () => { const v = b.get(), bad = badLink(v); if (bad) { toast(bad); return false; } draft({ aid: l.aid, t: 'link', at: l.at, now: v, was: l.base, block: r.block }); toast('تغيّر الرابط.'); } }, { label: 'جرّبه', run: () => { const v = b.get(); if (badLink(v)) toast(badLink(v)); else if (site(v.split('#')[0])) toast('هذي صفحة من الموقع: ' + nameOf(v.split('#')[0])); else window.open(v, '_blank', 'noopener'); return false; } }] });
}

// ---------- لوح الخانات: تاريخ الفعالية والخبر ومكانه ورابطه ----------
const fileOf = (r) => r.file ?? (r.card && S.map.fields?.[r.card.split('#')[0] + '.yaml'] ? r.card.split('#')[0] + '.yaml' : null);
const fieldsOf = (r) => { const f = fileOf(r); return f && S.map.fields?.[f]?.length && mineAid(`y:${f}#${S.map.fields[f][0].path}`) ? f : null; };
function fields(r) {
  const file = fieldsOf(r); if (!file) return toast('هذا يتحدث لحاله من مكان ثاني.'); finish();
  const only = r.card?.includes('#') ? r.card.split('#')[1] : null; // بطاقة شخص داخل ملف فيه ناس غيره: خاناته بس
  const rows = S.map.fields[file].filter((f) => f.type !== 'image' && (!only || f.path === only || f.path.startsWith(only + '.'))).map((f) => {
    const aid = `y:${file}#${f.path}`, words = f.type === 'text' || f.type === 'long', t = words ? 'text' : 'field', base = f.value ?? (f.type === 'bool' ? false : ''), now = valueFor(aid, base, t), lim = limitOf(aid);
    if (f.type === 'url') { const b = linkBox(now || '', f.label); return { f, aid, t, base, el: b.el, get: b.get, bad: (v) => (v ? badLink(v) : '') }; }
    const type = { date: 'date', bool: 'checkbox' }[f.type] ?? 'text', v = type === 'date' ? String(now).slice(0, 10) : now;
    const inp = f.type === 'select' ? h('select', { class: 'st-in' }, [...(f.req ? [] : [['', 'بدون']]), ...(f.options ?? [])].map(([o, l]) => h('option', { value: o, text: l }))) : f.type === 'long' || String(now).length > 60 ? h('textarea', { class: 'st-in', rows: 3 }) : h('input', { class: type === 'checkbox' ? '' : 'st-in', type, checked: type === 'checkbox' ? !!now : undefined });
    if (type !== 'checkbox') inp.value = v ?? ''; const note = h('small', {}); const bad = (x) => (type === 'checkbox' ? '' : !x ? (f.req ? 'ما ينفع يبقى فاضي' : '') : f.type === 'number' ? (isNaN(x) ? 'اكتب رقم بس' : '') : words ? tooMuch(aid, x) : '');
    const get = () => (type === 'checkbox' ? inp.checked : f.type === 'long' ? inp.value.replace(/[ \t]+/g, ' ').trim() : one(inp.value)); inp.addEventListener('input', () => { const b = bad(get()); note.textContent = b; note.className = b ? 'over' : ''; });
    return { f, aid, t, base, get, bad, same: v ?? '', el: h('label', { class: 'st-f' + (type === 'checkbox' ? ' sw' : '') }, f.label, inp, note) };
  });
  sheet({ title: cut((r.card && S.map.fields[file].find((f) => f.path === (only ? only + '.name' : 'title'))?.value) || (rows.length === 1 ? rows[0].f.label : 'التاريخ والمكان والرابط'), 44), body: rows.map((x) => x.el), actions: [{ label: 'حفظ', kind: 'main', run: () => {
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
function stopMic() { if (rec) { const x = rec; rec = null; x.stop(); redraw(); } }
function mic() {
  if (rec) return stopMic(); if (!ed) return; const m = (rec = new Rec()); m.lang = 'ar-SA'; m.continuous = true; m.interimResults = false;
  m.onresult = (e) => { for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) put((ed?.now && !/\s$/.test(ed.now) ? ' ' : '') + e.results[i][0].transcript.trim()); };
  m.onerror = (e) => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') toast('اسمح للمايك من إعدادات المتصفح، وجرّب مرة ثانية.'); else if (e.error !== 'aborted' && e.error !== 'no-speech') toast('ما سمعتك. جرّب مرة ثانية.'); };
  m.onend = () => { if (rec === m) { rec = null; redraw(); } }; try { m.start(); } catch { rec = null; } redraw();
}

// ---------- الصورة ----------
let agreed = false; // سؤال الموافقة مرة لكل دفعة، ويرجع بعد النشر
const isImg = (r) => r.t === 'image';
/** يسأل عن الموافقة مرة، ثم يفتح الصور. fn(files) */
export function pickPhotos(fn, multiple = false) {
  const inp = h('input', { type: 'file', accept: 'image/*', multiple, hidden: true, onchange: () => { const f = [...inp.files]; inp.remove(); if (f.length) fn(f); } }); $('.st-app').append(inp);
  if (agreed) return inp.click();
  sheet({ title: 'اللي في الصور موافقين تنزل في الموقع؟', body: h('p', { text: 'نسألك مرة وحدة عن كل الصور اللي بتحطها الحين. ولو ما فيها أحد، اختر إيه.' }), actions: [{ label: 'إيه، اختر الصورة', kind: 'main', run: () => { agreed = true; inp.click(); } }, { label: 'لا', run: () => { inp.remove(); toast('خذ موافقتهم أول، وارجع حطها.'); } }] });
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
  return (await api('image', blob)).id;
}
// يسحب داخل الإطار: كم يزيد من الصورة عن إطارها، ومنها نسبة المكان
function drags(boxEl, natural, get, set) {
  let p = null; boxEl.addEventListener('pointerdown', (e) => { p = { x: e.clientX, y: e.clientY, at: get() }; boxEl.setPointerCapture(e.pointerId); });
  boxEl.addEventListener('pointermove', (e) => { if (!p) return; const r = boxEl.getBoundingClientRect(), [w, h0] = natural(), k = Math.max(r.width / w, r.height / h0), ox = w * k - r.width, oy = h0 * k - r.height, c = (v) => Math.round(Math.min(100, Math.max(0, v)) * 10) / 10; set(ox > 1 ? c(p.at[0] - ((e.clientX - p.x) / ox) * 100) : 50, oy > 1 ? c(p.at[1] - ((e.clientY - p.y) / oy) * 100) : 50); });
  for (const k of ['pointerup', 'pointercancel']) boxEl.addEventListener(k, () => { p = null; });
  boxEl.tabIndex = 0; boxEl.addEventListener('keydown', (e) => { const d = { ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, -4], ArrowDown: [0, 4] }[e.key]; if (!d) return; e.preventDefault(); const [x, y] = get(), c = (v) => Math.min(100, Math.max(0, v)); set(c(x + d[0]), c(y + d[1])); });
}
/** لوح قص الصورة: يسحبها داخل مقاس مكانها، وينبّهه لو صغيرة أو مهزوزة. done({ img, alt }) */
export async function cropSheet(file, ratio, alt, done) {
  let b; try { b = await decode(file); } catch { return toast('ما قدرت أفتح هذي الصورة. جرّب صورة ثانية.'); }
  const [w, h0] = size(b), url = URL.createObjectURL(file), img = h('img', { src: url, alt: '' }), frameBox = h('div', { class: 'st-crop', 'aria-label': 'اسحب الصورة داخل الإطار', role: 'img' }, img); let at = [50, 50];
  frameBox.style.aspectRatio = String(ratio); frameBox.style.maxWidth = `calc(46vh * ${ratio})`; const put2 = (x, y) => { at = [x, y]; img.style.objectPosition = `${x}% ${y}%`; }; drags(frameBox, () => [w, h0], () => at, put2);
  const small = Math.min(w, h0 * ratio) < 800, shaky = sharpness(b) < 45, inp = h('input', { class: 'st-in', value: alt ?? '', maxlength: 160, placeholder: 'مثال: حضور اللقاء في القاعة' });
  sheet({ title: 'الصورة الجديدة', onclose: () => URL.revokeObjectURL(url), body: [frameBox, Math.abs(w / h0 - ratio) > 0.02 ? h('small', { text: 'اسحبها لين يبان اللي تبيه.' }) : '', small ? h('p', { class: 'st-note warn', text: 'هذي الصورة صغيرة، وممكن تطلع مو واضحة في اللابتوب.' }) : '', shaky ? h('p', { class: 'st-note warn', text: 'هذي الصورة شكلها مهزوزة. عندك أوضح منها؟' }) : '', h('label', { class: 'st-f' }, 'وش في الصورة؟', inp, h('small', { text: 'سطر يوصفها للي ما يقدر يشوفها.' }))],
    actions: [{ label: 'حطها', kind: 'main', run: async () => { let id; try { id = await upload(b, ratio, ...at); } catch (e) { toast(e.status === 413 ? 'الصورة كبيرة مرة. جرّب غيرها.' : why(e)); return false; } await done({ img: id, alt: one(inp.value) }); } }, { label: 'غيرها', run: () => { pickPhotos(([f]) => cropSheet(f, ratio, inp.value, done)); } }] });
}
const ratioOf = (r) => { const i = r.el, a = i.naturalWidth && i.naturalHeight ? i.naturalWidth / i.naturalHeight : i.clientWidth / i.clientHeight; return Math.min(3.8, Math.max(0.5, a || 16 / 9)); };
function swap(r) { const ratio = ratioOf(r), alt = draftOf(r.aid, 'image')?.now?.alt ?? r.el.getAttribute('alt') ?? ''; pickPhotos(([f]) => cropSheet(f, ratio, alt, (now) => { const p = draftOf(r.aid, 'pos'); if (p) undraft(p.id); draft({ aid: r.aid, t: 'image', at: r.at, now, was: r.base, block: r.block, page: r.page }); toast('تبدّلت الصورة.'); })); }

// مكان الصورة: إطار الجوال وإطار اللابتوب، كل واحد بمقاس مكانه الحقيقي
const covers = (i) => { if (i.ownerDocument.defaultView.getComputedStyle(i).objectFit !== 'cover' || !i.naturalWidth) return false; const a = i.naturalWidth / i.naturalHeight, b = i.clientWidth / i.clientHeight; return Math.abs(a - b) / a > 0.03; };
const posOf = (i) => i.ownerDocument.defaultView.getComputedStyle(i).objectPosition.split(' ').map((v) => (v.endsWith('%') ? parseFloat(v) : 50));
async function move(r) {
  const img = r.el, here = frame().win.innerWidth <= 720 ? 'm' : 'd', src = img.currentSrc || img.src, old = draftOf(r.aid, 'pos') ?? liveOf(r.aid, 'pos'), cur = posOf(img), nat = [img.naturalWidth, img.naturalHeight];
  const p = old ? { ...old.now } : { x: cur[0], y: cur[1], mx: cur[0], my: cur[1] }, was = { ...p }, ratios = { [here]: img.clientWidth / img.clientHeight };
  const make = (k, name) => { const [a, c] = k === 'm' ? ['mx', 'my'] : ['x', 'y'], i = h('img', { src, alt: '' }), b = h('div', { class: 'st-crop', role: 'img', 'aria-label': `اسحب الصورة في ${name}` }, i), draw = () => { i.style.objectPosition = `${p[a]}% ${p[c]}%`; }; drags(b, () => nat, () => [p[a], p[c]], (x, y) => { p[a] = x; p[c] = y; draw(); paint(r.aid, p, 'pos'); }); draw(); return { b, fig: h('figure', {}, b, h('figcaption', { text: name })) }; };
  const m = make('m', 'الجوال'), d = make('d', 'اللابتوب'), fit = () => { m.b.style.aspectRatio = String(ratios.m ?? 1); d.b.style.aspectRatio = String(ratios.d ?? 1.6); }; fit(); let ok = false;
  sheet({ title: 'حرّك الصورة داخل إطارها', onclose: () => { if (!ok) paint(r.aid); }, body: [h('div', { class: 'st-pos' }, m.fig, d.fig), h('small', { text: 'اسحب كل وحدة لين يبان اللي تبيه.' })], actions: [{ label: 'حفظ', kind: 'main', run: () => { ok = true; paint(r.aid); draft({ aid: r.aid, t: 'pos', now: { ...p }, was: old ? old.was : was, block: r.block, page: r.page }); } }, { label: 'خلها في النص', run: () => { Object.assign(p, { x: 50, y: 50, mx: 50, my: 50 }); m.b.firstChild.style.objectPosition = d.b.firstChild.style.objectPosition = '50% 50%'; paint(r.aid, p, 'pos'); return false; } }] });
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
  sheet({ title: `«${nameOf(page)}» في قوقل`, body: [h('label', { class: 'st-f' }, 'العنوان', t, page === 'index' ? '' : h('small', { text: 'اسم النادي ينضاف بعده لحاله.' })), h('label', { class: 'st-f' }, 'الوصف', d, n)], actions: [{ label: 'حفظ', kind: 'main', run: () => { const now = { title: one(t.value), desc: one(d.value) }; if (!now.title || !now.desc) { toast('اكتب العنوان والوصف.'); return false; } draft({ aid, t: 'seo', at: {}, now, was: base, page }); } }] });
}

// ---------- انشر ----------
const word = (n) => (n === 1 ? 'تعديل واحد' : n === 2 ? 'تعديلين' : n <= 10 ? `${n} تعديلات` : `${n} تعديل`);
const KIND = { faq: 'أسئلة وأجوبة', photos: 'صور', stats: 'أرقام', text: 'كلام', hold: 'مكان محجوز' };
/** سطر بسيط يوصف أي تعديل: { now, was } */
export function tell(d) {
  const f = d.at?.file && S.map.fields?.[d.at.file]?.find((x) => x.path === d.at.path);
  if (d.t === 'text') return { now: cut(String(d.now), 90), was: d.now === d.was ? 'الإنجليزي حقه' : cut(String(d.was ?? ''), 70), same: d.now === d.was };
  if (d.t === 'field') return { now: `${f?.label ?? 'خانة'}: ${d.now === true ? 'إيه' : d.now === false ? 'لا' : d.now || 'فاضي'}`, was: typeof d.was === 'boolean' ? '' : String(d.was ?? '') };
  if (d.t === 'add') return { now: `قسم جديد: ${d.now?.title || KIND[d.now?.kind] || ''}` };
  if (d.t === 'item') return { now: d.now?.off ? 'شلت بطاقة' : 'زدت بطاقة' };
  return { now: { link: 'رابط جديد', image: 'صورة جديدة', pos: 'مكان الصورة داخل إطارها', move: d.at?.cards ? 'ترتيب البطاقات' : 'ترتيب الأقسام', size: 'مقاس بطاقة', seo: 'عنوان الصفحة في قوقل' }[d.t] ?? 'تعديل' };
}
export function publishSheet() {
  finish(); const ds = mineDrafts(); if (!ds.length) return toast('ما فيه شي جديد تنشره.');
  const pages = [...new Set(ds.map((d) => d.page))], toLead = S.rule === 'lead' && S.me.role === 'member';
  const row = (d) => { const t = tell(d); return h('li', {}, h('button', { type: 'button', class: 'tx', onclick: () => { s.close(); go(d.page, d.aid); } }, h('b', { text: t.now }), t.was ? (t.same ? h('small', { text: t.was }) : h('del', { text: t.was })) : ''), h('button', { type: 'button', class: 'st-chip', onclick: (e) => { undraft(d.id); e.currentTarget.closest('li').remove(); if (!mineDrafts().length) s.close(); } }, h('span', { text: 'رجّعه' }))); };
  const s = sheet({ title: toLead ? 'تروح لقائدك' : 'بينزل للزوار', cls: 'pub', body: pages.map((p) => h('section', {}, h('small', { text: nameOf(p) }), h('ul', { class: 'st-list' }, ds.filter((d) => d.page === p).map(row)))), actions: [{ label: toLead ? 'أرسلها لقائدك' : 'انشر', kind: 'main', run: publish }, { label: 'أكمل شغلي' }] });
}
// سؤال بنعم أو لا داخل اللوح المفتوح
const ask = (text) => new Promise((ok) => { const b = document.querySelector('.st-sheet-b'), box = h('div', { class: 'st-note' }, h('p', { text }), h('div', { class: 'st-two-b' }, h('button', { type: 'button', class: 'st-btn main', text: 'إيه', onclick: () => { box.remove(); agreed = true; ok(true); } }), h('button', { type: 'button', class: 'st-btn', text: 'لا', onclick: () => { box.remove(); ok(false); } }))); b.append(box); box.scrollIntoView({ block: 'nearest' }); });
async function publish() {
  if (!(await settled())) { toast('باقي ما انحفظ كله. تأكد من النت وجرّب مرة ثانية.'); return false; }
  const ds = mineDrafts(true), pics = ds.some((d) => JSON.stringify(d.now).includes('"img"')); let j;
  if (pics && !agreed && !(await ask('اللي في الصور موافقين تنزل في الموقع؟'))) return false;
  try { j = await api('publish', { ids: ds.map((d) => d.id), ...(pics && { consent: true }) }); } catch (e) { const d = e.status === 409 && S.drafts.find((x) => x.id === e.id); if (d) { conflictOf(d, e); return true; } throw e; }
  agreed = false; await refresh(); emit('published', j); const st = j.batches?.[0]?.state, left = mineDrafts().length;
  toast(st === 'wait' ? 'وصلت لقائدك. إذا اعتمدها تنزل لحالها.' : S.demo ? 'نزل في نسخة التجربة.' : !S.canPublish ? 'انحفظت. تنزل لحالها أول ما يرجع النشر.' : `وصل. يبان للزوار خلال 10 دقايق.${left ? ` وباقي ${word(left)}.` : ''}`);
}
import { conflict as conflictOf } from './core.js';
const states = new Map();
function watch() { for (const b of S.batches ?? []) { const old = states.get(b.id); if (b.by === S.me.id && old && old !== 'on' && b.state === 'on') toast('يبان للكل الحين.'); states.set(b.id, b.state); } }

export function start() {
  on('select', picked); on('deselect', () => { finish(); lineX().replaceChildren(); }); on('leave', () => finish()); on('state', watch); on('seo', (p) => (p && p !== S.page ? go(p).then(seo) : seo()));
  addButton('bar', { id: 'undo', label: 'رجّعه', order: 10, icon: 'undo', when: editable, off: (r) => !hasBack(r), run: (r) => back(r.aid).catch((e) => toast(why(e))) });
  addButton('bar', { id: 'swap', label: 'بدّلها', order: 21, when: (r) => isImg(r) && editable(r), run: swap });
  addButton('bar', { id: 'pos', label: 'حرّكها', order: 22, when: (r) => isImg(r) && editable(r) && covers(r.el), run: move });
  if (Rec) addButton('bar', { id: 'mic', label: () => (rec ? 'أسمعك…' : 'مايك'), order: 40, icon: 'mic', when: () => !!ed, run: mic });
  addButton('bar', { id: 'en', label: 'الإنجليزي', order: 50, when: (r) => r.t === 'text' && editable(r) && !r.auto && S.map.pages[r.page]?.en !== false && ar(r.base ?? ''), run: (r) => { enOpen = !lineX().querySelector('.en'); if (enOpen) { english(r); lineX().querySelector('.en .st-in').focus(); } else lineX().querySelector('.en').remove(); } });
  addButton('bar', { id: 'fields', label: (r) => ({ events: 'التاريخ والمكان', news: 'التاريخ والرابط' })[fieldsOf(r).split('/')[0]] ?? 'كل خاناتها', order: 45, when: (r) => !!fieldsOf(r), run: fields });
  addButton('bar', { id: 'link', label: 'الرابط', order: 55, when: (r) => editable(r) && !!linkAid(r) && !!linkEl(r), run: linkSheet });
  addButton('bar', { id: 'open', label: 'افتحها', order: 60, when: (r) => !!opens(r), run: open });
  addButton('more', { id: 'find', group: 'page', label: 'دوّر وبدّل', hint: 'كلمة أو اسم في كل صفحاتك، مرة وحدة', order: 20, run: () => findSheet() });
  addButton('more', { id: 'seo', group: 'page', label: 'عنوان الصفحة في قوقل', hint: 'السطرين اللي يشوفهم اللي يدوّر', order: 70, run: seo });
  addButton('more', { id: 'box', group: 'help', label: () => (box() ? 'رجّع الكتابة فوق الكلام نفسه' : 'الكيبورد ما يفتح معك؟'), hint: box() ? '' : 'نحط لك خانة تكتب فيها تحت', order: 95, run: () => { keep.set('box', box() ? null : true); toast(box() ? 'الحين اضغط أي كلام، وتطلع لك خانة تكتب فيها.' : 'رجعت الكتابة فوق الكلام نفسه.'); } });
  // الضغط على أزرار السطر ما يقفل الكيبورد
  $('.st-line').addEventListener('pointerdown', (e) => { if (!e.target.closest('input,textarea')) e.preventDefault(); }); $('.st-line').addEventListener('mousedown', (e) => { if (!e.target.closest('input,textarea')) e.preventDefault(); });
  $('.st-done').onclick = () => deselect();
  $('[data-do="publish"]').onclick = publishSheet;
}
