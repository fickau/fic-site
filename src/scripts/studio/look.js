// صفحة الصديق (/look): الصفحة مثل ما يشوفها صاحب الرابط الحين (المنشور ومسوداته على هالصفحة)، وضغطة على المكان اللي ضاع فيه، وجواب واحد.
// الرسم نفسه من core.js وorder.js. الصديق ما معه رمز، فما يوصله من الخادم غير هالصفحة.
import { S, attach } from './core.js';
import { start as orderPainter } from './order.js';
import { start as stylePainter } from './wear.js';
import { deptOfPage } from '../../lib/studio-depts.js';
import { aid as A } from '../../lib/studio-aid.js';

const $ = (q) => document.querySelector(q), f = new URLSearchParams(location.hash.slice(1)).get('f') ?? '', frame = $('.lk iframe'), form = $('.lk form'), err = $('.lk .st-err'), go = $('.lk-go');
const marks = new Map(); let page = '';
const end = (title, text) => { const e = $('.lk-end'); e.querySelector('h1').textContent = title; e.querySelector('p').textContent = text; e.hidden = false; $('.lk-b').hidden = true; };
const CSS = `.dock,.skel,.toaster,.skip,.mx-line{display:none!important} html .site .lx-head{position:absolute!important} #main *{pointer-events:auto!important;cursor:pointer}
.lk-lost{outline:3px solid #86C242!important;outline-offset:4px;border-radius:4px}
.lk-tag{position:absolute;z-index:60;transform:translate(-100%,-100%);padding:2px 12px;border-radius:12px 12px 12px 3px;background:#86C242;color:#03381F;font:700 14px/1.7 "DIN Next",Tahoma,sans-serif;pointer-events:none;white-space:nowrap}`;

function listen(doc) {
  const s = doc.createElement('style'); s.textContent = CSS; doc.head.append(s); const { idx } = attach(doc, page, true), win = doc.defaultView;
  const sit = () => { for (const m of marks.values()) { const r = m.el.getBoundingClientRect(); m.tag.style.top = r.top + win.scrollY - 4 + 'px'; m.tag.style.left = Math.max(r.right + win.scrollX, 90) + 'px'; } };
  const say = () => { go.querySelector('p').textContent = marks.size ? 'علّمت عليه. كمّل، أو اضغطه مرة ثانية يروح.' : 'امش الصفحة، واضغط على أي مكان ضعت فيه.'; };
  doc.addEventListener('click', (e) => {
    const t = e.target; if (t.closest('summary,[role="tab"]') || t.closest('button:not(a *)')) return; // يفتح ويقفل عادي
    e.preventDefault(); e.stopImmediatePropagation();
    const unit = idx.units.find((u) => u.el === t || u.el.contains(t)) ?? idx.units.find((u) => t.contains(u.el)), sb = t.closest('[data-sb]'), el = unit?.el ?? sb; if (!el || !t.closest('#main')) return;
    const a = unit?.aid ?? A.block(page, sb.dataset.sb), old = marks.get(a); if (old) { old.tag.remove(); old.el.classList.remove('lk-lost'); marks.delete(a); return say(); }
    if (marks.size >= 20) return; const tag = doc.createElement('span'); tag.className = 'lk-tag'; tag.textContent = 'ضعت هنا'; doc.body.append(tag); el.classList.add('lk-lost');
    marks.set(a, { el, tag, text: (unit?.kind === 'text' ? (unit.node ?? unit.el).textContent : el.textContent).replace(/\s+/g, ' ').trim().slice(0, 160) }); sit(); say();
  }, true);
  doc.addEventListener('submit', (e) => e.preventDefault(), true); doc.addEventListener('scroll', sit, { capture: true, passive: true }); new win.ResizeObserver(sit).observe(doc.body);
}
async function open() {
  if (!/^x?[0-9a-f]{32}$/.test(f)) return end('الرابط ناقص', 'انسخه كامل من الرسالة وافتحه مرة ثانية.');
  let j, map; try { const r = await fetch('/api/studio/look?f=' + f, { cache: 'no-store' }); if (!r.ok) return end('الرابط انتهى', 'اطلب رابط جديد من اللي أرسله لك.'); j = await r.json(); map = await fetch('/studio-map.json').then((x) => x.json()); } catch { return end('ما فتحت', 'تأكد من النت وحدّث الصفحة.'); }
  page = j.page; Object.assign(S, { map, page, dept: deptOfPage(page), me: { id: '', role: 'member' }, live: j.live ?? [], drafts: j.mine ?? [] }); orderPainter(); stylePainter();
  frame.title = (map.pages[page]?.title ?? 'الصفحة').split(' | ')[0]; frame.onload = () => listen(frame.contentDocument); frame.src = '/' + (page === 'index' ? '' : page);
}
$('[data-next]').onclick = () => { go.hidden = true; form.hidden = false; form.answer.focus(); };
$('[data-back]').onclick = () => { form.hidden = true; go.hidden = false; };
form.onsubmit = async (e) => {
  e.preventDefault(); err.textContent = ''; const answer = form.answer.value.trim(), b = form.querySelector('[type="submit"]'); if (!answer && !marks.size) { err.textContent = 'اكتب وش فهمت، ولو كلمتين.'; return form.answer.focus(); }
  b.disabled = true; try {
    const r = await fetch('/api/studio/look', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ f, answer, who: form.who.value.trim(), marks: [...marks].map(([aid, m]) => ({ aid, text: m.text })) }) });
    if (!r.ok) throw r.status; end('وصل كلامك', 'شكرًا لك، بيفرق معهم.');
  } catch (x) { err.textContent = x === 429 ? 'الردود كثيرة الحين. جرّب بعد شوي.' : 'ما وصلت. جرّب مرة ثانية.'; b.disabled = false; }
};
open();
