// مكان اللي انشال: علامة صغيرة «انشال هنا. رجّعه». له بس، وقبل ما ينشره. تطلع بعد ما يروح التنبيه اللي فيه «رجّعه».
import { on, h, addStyle, overlay, currentLayer, show, reveal, mineDrafts } from './core.js';
import { dropped, mine, pieceFor } from './wear.js';
import { restyle } from './style.js';
import { bring } from './order.js';
import { kindOf } from '../../lib/studio-style.js';

export const HUSH = 15000;
const quiet = new Set(), its = new Map();
/** التنبيه قدامه الحين، فما نكرره على الصفحة. للبطاقة: «القسم|مفتاحها» */
export function hush(aid) { quiet.add(aid); setTimeout(() => { quiet.delete(aid); draw(); }, HUSH); }
addStyle(`.st-ov .st-gone-m{all:unset;box-sizing:border-box;position:absolute;min-height:44px;display:flex;align-items:center;pointer-events:auto;cursor:pointer;z-index:1}.st-ov .st-gone-m[hidden]{display:none}
.st-ov .st-gone-m span{padding:2px 12px;border:1.5px dashed #055934;border-radius:99px;background:#fff;color:#03381F;font:500 14px/1.7 var(--text);white-space:nowrap;box-shadow:0 1px 6px rgba(3,40,23,.25)}.st-ov .st-gone-m u{font-weight:700;text-underline-offset:3px}.st-ov .st-gone-m:focus-visible span{outline:3px solid #86C242;outline-offset:2px}`);
/** أقرب شي باين حول مكانه: [العنصر، هو فوقه؟، واللي تحته] */
function beside(top) {
  const seen = (x) => x?.getClientRects().length, next = (e) => { for (let a = e.nextElementSibling; a; a = a.nextElementSibling) if (seen(a)) return a; return null; }; for (let e = top; e && e.id !== 'main'; e = e.parentElement) { for (let a = e.previousElementSibling; a; a = a.previousElementSibling) if (seen(a)) return [a, 1, next(e)]; const n = next(e); if (n) return [n, 0]; if (seen(e.parentElement)) return [e.parentElement, 0]; } return null;
}
function draw() {
  const L = currentLayer(); if (!L) return; const now = new Map();
  for (const { aid, el } of dropped(L)) { const d = mine(aid, L.page), kind = kindOf(aid); if (!quiet.has(aid) && d?.now.off) now.set(aid, { el: pieceFor(el, kind, L).el, pic: kind === 'image', run: () => { restyle({ aid, page: d.page, block: d.block, at: d.at }, { off: null }); show(aid); } }); }
  for (const d of mineDrafts()) { // بطاقة من قائمة
    const k = d.t === 'item' && d.page === L.page && !d.at?.blocks && typeof d.now?.off === 'string' && d.now.off, id = `${d.at?.cards}|${k}`, el = k && !quiet.has(id) && [...L.doc.querySelectorAll(`#main [data-sb="${CSS.escape(d.at.cards)}"] [data-sc="${CSS.escape(k)}"]`)].find((e) => e.hidden); if (el) now.set(id, { el, pic: true, run: () => { bring(k, d.at.cards, d.page); reveal(el); }, card: true });
  }
  for (const [aid, x] of its) if (!now.has(aid) || x.el !== now.get(aid).el) { x.it.remove(); its.delete(aid); }
  for (const [aid, { el, pic, card, run }] of now) if (!its.has(aid)) { const b = h('button', { type: 'button', class: 'st-gone-m', 'data-gone': aid, onclick: (e) => { e.preventDefault(); e.stopPropagation(); run(); } }, h('span', {}, card ? 'انشالت بطاقة هنا. ' : pic ? 'انشالت صورة هنا. ' : 'انشال هنا. ', h('u', {}, pic ? 'رجّعها' : 'رجّعه'))); its.set(aid, { el, it: overlay(aid, { el: b, at: 'free', find: () => beside(el)?.[0] }) }); }
  sit();
}
function sit() {
  const L = currentLayer(), used = new Map(); if (!L) return;
  for (const { el, it } of its.values()) { const n = beside(el); if (!n) continue; const r = n[0].getBoundingClientRect(), q = n[2]?.getBoundingClientRect(), y = !n[1] ? r.top : q && q.top > r.bottom ? (r.bottom + q.top) / 2 : r.bottom, key = Math.round(y), k = used.get(key) ?? 0; used.set(key, k + 1); it.el.style.top = y + L.win.scrollY - 22 + k * 34 + 'px'; it.el.style.left = Math.max(4, Math.min(r.right, L.doc.documentElement.clientWidth - 8) - it.el.offsetWidth) + L.win.scrollX + 'px'; }
}
export function start() { on('drafts', () => setTimeout(draw)); on('page', () => { its.forEach((x) => x.it.remove()); its.clear(); setTimeout(draw, 60); }); on('place', sit); }
