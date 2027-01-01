// صفحة الصديق (/look): الصفحة الحقيقية، وضغطة على المكان اللي ضاع فيه، وجواب واحد. ما تستورد core.js، لأن الصديق ما هو من الفريق.
import { index, showText, showImage } from './page.js';
import { aid as A } from '../../lib/studio-aid.js';

const $ = (q) => document.querySelector(q), f = new URLSearchParams(location.hash.slice(1)).get('f') ?? '', frame = $('.lk iframe'), form = $('.lk form'), err = $('.lk .st-err'), go = $('.lk-go');
const marks = new Map(); let page = '';
const end = (title, text) => { const e = $('.lk-end'); e.querySelector('h1').textContent = title; e.querySelector('p').textContent = text; e.hidden = false; $('.lk-b').hidden = true; };
const CSS = `body{padding-bottom:0!important}.dock,.skel,.toaster,.skip{display:none!important}html .site .lx-head{position:absolute!important}
html [data-rv],html [data-lx-rv]{opacity:1!important;transform:none!important}#main *{cursor:pointer}
.lk-lost{outline:3px solid #86C242!important;outline-offset:4px;border-radius:4px}
.lk-tag{position:absolute;z-index:60;transform:translate(-100%,-100%);padding:2px 12px;border-radius:12px 12px 12px 3px;background:#86C242;color:#03381F;font:700 14px/1.7 "DIN Next",Tahoma,sans-serif;pointer-events:none;white-space:nowrap}`;

function listen(doc, map) {
  const s = doc.createElement('style'); s.textContent = CSS; doc.head.append(s); const idx = index(doc, page, map), win = doc.defaultView;
  const sit = () => { for (const m of marks.values()) { const r = m.el.getBoundingClientRect(); m.tag.style.top = r.top + win.scrollY - 4 + 'px'; m.tag.style.left = Math.max(r.right + win.scrollX, 90) + 'px'; } };
  const say = () => { go.querySelector('p').textContent = marks.size ? 'علّمت عليه. كمّل، أو اضغطه مرة ثانية يروح.' : 'امش الصفحة، واضغط على أي مكان ضعت فيه.'; };
  doc.addEventListener('click', (e) => {
    const t = e.target; if (t.closest('summary,[role="tab"]') || t.closest('button:not(a *)')) return; // يفتح ويقفل عادي
    e.preventDefault(); e.stopImmediatePropagation();
    const unit = idx.units.find((u) => u.el === t || u.el.contains(t)) ?? idx.units.find((u) => t.contains(u.el)), sb = t.closest('[data-sb]'), el = unit?.el ?? sb; if (!el || !t.closest('#main')) return;
    const a = unit?.aid ?? A.block(page, sb.dataset.sb), old = marks.get(a); if (old) { old.tag.remove(); old.el.classList.remove('lk-lost'); marks.delete(a); return say(); }
    if (marks.size >= 20) return; const tag = doc.createElement('span'); tag.className = 'lk-tag'; tag.textContent = 'ضعت هنا'; doc.body.append(tag); el.classList.add('lk-lost');
    marks.set(a, { el, tag, text: (unit?.kind === 'text' ? unit.base : el.textContent).replace(/\s+/g, ' ').trim().slice(0, 160) }); sit(); say();
  }, true);
  doc.addEventListener('submit', (e) => e.preventDefault(), true); doc.addEventListener('scroll', sit, { capture: true, passive: true }); new win.ResizeObserver(sit).observe(doc.body);
  return idx;
}
async function open() {
  if (!/^x?[0-9a-f]{32}$/.test(f)) return end('الرابط ناقص', 'انسخه كامل من الرسالة وافتحه مرة ثانية.');
  let j, map; try { const r = await fetch('/api/studio/look?f=' + f, { cache: 'no-store' }); if (!r.ok) return end('الرابط انتهى', 'اطلب رابط جديد من اللي أرسله لك.'); j = await r.json(); map = await fetch('/studio-map.json').then((x) => x.json()); } catch { return end('ما فتحت', 'تأكد من النت وحدّث الصفحة.'); }
  page = j.page; frame.title = (map.pages[page]?.title ?? 'الصفحة').split(' | ')[0]; frame.onload = () => {
    const idx = listen(frame.contentDocument, map); for (const e of j.live ?? []) for (const u of idx.byAid.get(e.aid) ?? []) { if (e.t === 'text') showText(u, String(e.now ?? '')); else if (e.t === 'image') showImage(u, e.now); } // نزل وما ظهر للزوار بعد
  }; frame.src = '/' + (page === 'index' ? '' : page);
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
