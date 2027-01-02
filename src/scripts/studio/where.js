// «ورّني وين»: emit('where', id) يسكّر اللي مفتوح، ويفتح اللي يحتاجه المكان، ويضوّي الزر نفسه وجنبه سطر. يستعملها «اسأل» والمراحل.
// id: text line plus style size move place drop undo swap dim bg slides ask link english send show publish more، وأي زر في «المزيد» باسمه (devices aifile history std hold with…).
import { S, h, on, select, deselect, selected, closeSheet, currentLayer, frame, find, mineAid, lockOf, linkAid, edits, toast, calm, more, resolve } from './core.js';
import { canStyle, canDrop, canMove, target, spots, openStyle } from './style.js';
import { handles } from './grip.js';

const $ = (q, r = document) => r.querySelector(q), app = () => $('.st-app'), wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
const ar = (s) => /[\u0621-\u064a]/.test(s ?? '');
/** أول مكان في الصفحة ينفع مثال: باين، ومن صفحاته، ومو مقفول */
function sample(kind, fits = () => true) {
  const L = currentLayer(), H = L.win.innerHeight, l = L.idx.units.filter((u) => u.kind === kind && !u.auto && !u.attr && u.el.closest('#main') && !u.el.closest('nav,dialog,[data-sb=leader]') && mineAid(u.aid) && !lockOf(u.aid, u.block) && u.el.getBoundingClientRect().width > 30).map((u) => resolve(u.node ?? u.el)).filter((r) => r?.t === kind && fits(r));
  return l.find((r) => { const b = r.el.getBoundingClientRect(); return b.top > 60 && b.bottom < H * 0.6; }) ?? l[0] ?? null;
}
/** كلام الصفحة بالترتيب، بلا عنوانها الكبير ولا سطر «الرئيسية / …» */
const lines = () => currentLayer().idx.units.filter((u) => u.kind === 'text' && !u.auto && !u.attr && u.el.closest('#main') && !u.el.closest('h1,nav,dialog,[data-sb=leader]') && mineAid(u.aid) && u.el.getClientRects().length && u.el.textContent.trim().length > 3);
const spoken = (r) => String(r.value ?? '').length > 3;
/** يختار مكان مثال بلا ما يفتح الكتابة، فيطلع الشريط */
function hold(r) { if (!r) return false; const b = r.el.getBoundingClientRect(), H = currentLayer().win.innerHeight; if (b.top < 60 || b.bottom > H * 0.6) r.el.scrollIntoView({ block: 'center', behavior: 'auto' }); return !!select(r, { look: true }); }
/** زر في شريط المكان، أو ورا «أشياء ثانية» */
async function tool(id) {
  await wait(80); const b = $(`.st-line [data-id="${id}"]`); if (b) return b; const rest = $('.st-line [data-id=rest]'); if (!rest) return null; rest.click(); await wait(360); return inSheet(id);
}
function inSheet(id) { const s = [...document.querySelectorAll('.st-sheet[open]')].at(-1), e = s && $(`[data-id="${id}"]`, s); if (!e) return null; const box = e.closest('.st-rest'); if (box?.hidden) box.previousElementSibling.click(); e.scrollIntoView({ block: 'center', behavior: 'auto' }); return e; }
const inMore = (id) => async () => { more(); await wait(360); return inSheet(id); };
const on1 = (kind, id, fits) => async () => (hold(sample(kind, fits)) ? tool(id) : null);
const inPage = (e) => e && { page: e }, slide = (i) => [...document.querySelectorAll('.st-sl')][i];
const strip = async () => { if (app().classList.contains('sl-off')) { $('.st-sl-x').click(); await wait(200); } return $('.st-slides'); };

// [وش يطلع جنبه, كيف نوصله]
const AT = {
  text: ['اضغط أي كلام واكتب فوقه. ينحفظ لحاله.', () => { const r = sample('text', spoken); if (r) r.el.scrollIntoView({ block: 'center', behavior: 'auto' }); return inPage(r?.el); }],
  plus: ['اضغط «+» واكتب اللي تبي تزيده، أو حط صورة.', () => { const l = [...currentLayer().doc.querySelectorAll('.st-ov .st-o-plus')].filter((e) => !e.hidden), e = l.find((x) => x.getBoundingClientRect().top > 60) ?? l[0]; e?.scrollIntoView({ block: 'center', behavior: 'auto' }); return inPage(e); }],
  style: ['اضغط الكلام، ثم «الشكل»: لونه وخطه وحجمه.', on1('text', 'look', (r) => canStyle(r) && spoken(r))],
  size: ['اضغط أي شي، واسحب الزاوية: لبرّا يكبر، ولداخل يصغر.', async () => { if (!hold(sample('text', (r) => canStyle(r) && spoken(r)))) return null; await wait(80); return inPage(handles()?.size); }],
  move: ['اسحبه من هنا، والخط يقول وين بينزل.', async () => { if (!hold(sample('text', (r) => canStyle(r) && spoken(r) && spots(target(r)).n > 1))) return null; await wait(80); return inPage(handles()?.move); }],
  line: ['هذا هو. اضغطه واكتب فوقه.', () => { const l = [...lines()], e = l.find((u) => u.el.closest('[data-sb=head]')) ?? l[0]; e?.el.scrollIntoView({ block: 'center', behavior: 'auto' }); return inPage(e?.el); }],
  dim: ['حرّك «التعتيم» وشوف الصورة قدامك. و«صافية» تشيله كله.', async () => { const r = sample('image', canStyle); if (!r || !hold(r)) return null; openStyle(r, 'i'); await wait(300); return $('.st-fmt [data-t="i"]'); }],
  place: ['اضغط الشي، ثم «مكانه»: فوق أو تحت، يمين أو يسار.', on1('text', 'place', (r) => canMove(r) && spoken(r))],
  drop: ['اضغط الشي، ثم «شيله». ويرجع لو ندمت.', on1('text', 'off', (r) => canDrop(r) && spoken(r))],
  undo: ['اضغط المكان اللي غيّرته، ثم «رجّعه»: يطلع هنا أول ما تغيّر شي.', async () => { const e = edits().find((x) => x.page === S.page && ['text', 'style'].includes(x.t) && /^[ty]:/.test(x.aid) && find(x.aid)), r = e && resolve(find(e.aid)); return hold(r ?? sample('text', spoken)) ? (await tool(r ? 'undo' : 'place')) ?? $('.st-line-r') : null; }],
  swap: ['اضغط الصورة، ثم «بدّلها».', on1('image', 'swap')],
  link: ['اضغط الزر، ثم «الرابط».', on1('text', 'link', (r) => !!linkAid(r)?.mine)],
  english: ['اضغط الكلام، ثم «الإنجليزي».', on1('text', 'en', (r) => ar(r.base) && spoken(r))],
  send: ['اضغط المكان، ثم «أرسلها لواحد».', on1('text', 'send', spoken)],
  slides: ['كل قسم شريحة. اضغطها تروح لها، واسحبها ترتّبها.', strip],
  bg: ['اضغط الشريحة مرتين، ثم «لون الخلفية».', async () => { await strip(); return slide(1) ?? slide(0); }],
  ask: ['اكتب وش تبي هنا، أو قلها بصوتك.', async () => { await strip(); (slide(1) ?? slide(0))?.click(); await wait(250); const b = $('.st-ask'); if (b && !b.hidden && b.getClientRects().length) return b; return hold(sample('text', spoken)) ? tool('ai') : null; }],
  show: ['تشوفها مثل الزائر. ولو خلصت اضغط «خروج».', () => $('[data-do=show]')],
  publish: ['لما تخلص، من هنا ينزل للزوار.', () => $('[data-do=publish]')],
  more: ['الباقي كله هنا.', () => $('[data-do=more]')],
  devices: ['من هنا تشوفها في الجوال والآيباد، وبالإنجليزي.', inMore('devices')],
  aifile: ['ينسخ كل كلام صفحاتك. الصقه في ChatGPT أو غيره واطلب اللي تبيه.', inMore('aifile')],
  history: ['كل مرة نشرت فيها، وترجع لأي وحدة.', inMore('history')],
};
let box = null, off = () => {};
const clear = () => { off(); box?.forEach((e) => e.remove()); box = null; };
/** إطار يلمع حول الزر، وجنبه سطر. الإطار ما يمنع الضغط، وأي ضغطة تشيله */
function light(target, say) {
  clear(); const el = target.page ?? target, rect = () => { if (!el.isConnected) return null; const r = target.page ? frame().rect(el) : el.getBoundingClientRect(); return r.width ? r : null; }; if (!rect()) return false;
  const top = [...document.querySelectorAll('.st-sheet[open]')].filter((s) => s.matches(':modal')).at(-1) ?? app(), ring = h('div', { class: 'st-here', 'aria-hidden': 'true' }), tip = h('div', { class: 'st-tip st-here-t', role: 'status' }, h('p', { text: say })); top.append(ring, tip); box = [ring, tip];
  const sit = () => { const r = rect(); if (!r) return clear(); const W = innerWidth, H = innerHeight, T = Math.max(r.top, 4), B = Math.min(r.bottom, H - 4); Object.assign(ring.style, { left: r.left - 6 + 'px', top: T - 6 + 'px', width: r.width + 12 + 'px', height: Math.max(20, B - T) + 12 + 'px' }); const w = tip.offsetWidth, hh = tip.offsetHeight, x = Math.min(Math.max(12, r.left + r.width / 2 - w / 2), W - w - 12), down = T - hh - 22 < 8; tip.classList.toggle('st-t-u', down); tip.classList.toggle('st-t-d', !down); tip.style.left = x + 'px'; tip.style.top = (down ? Math.min(B + 20, H - hh - 12) : T - hh - 20) + 'px'; tip.style.setProperty('--ax', Math.min(w - 24, Math.max(24, x + w - (r.left + r.width / 2))) + 'px'); };
  sit(); const t = setInterval(sit, 120), end = setTimeout(clear, 12000), win = currentLayer()?.win, go = (e) => { if (e.type !== 'keydown' || e.key === 'Escape') setTimeout(clear, 0); };
  const list = [window, win].filter(Boolean); setTimeout(() => list.forEach((w) => { w.addEventListener('pointerdown', go, true); w.addEventListener('keydown', go, true); }), 50); off = () => { clearInterval(t); clearTimeout(end); list.forEach((w) => { w.removeEventListener('pointerdown', go, true); w.removeEventListener('keydown', go, true); }); off = () => {}; };
  if (!calm()) tip.animate([{ opacity: 0, translate: '0 8px' }, { opacity: 1, translate: '0 0' }], { duration: 220, easing: 'ease-out' }); return true;
}
export async function where(id) {
  clear(); closeSheet(); deselect(); document.activeElement?.blur?.(); if (!currentLayer()) return; await wait(60); const [say, at] = AT[id] ?? ['هنا.', inMore(id)], t = await at(); if (selected() && !t) deselect();
  if (!t || !light(t, say)) toast(say);
}
/** emit('where', id)، أو أي زر عليه data-where="id" */
export function start() { on('where', where); document.addEventListener('click', (e) => { const b = e.target.closest?.('[data-where]'); if (b) where(b.dataset.where); }); on('leave', clear); }
