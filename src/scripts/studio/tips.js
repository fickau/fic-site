// أول مرة: ثلاث تلميحات على الصفحة نفسها. وبعدها: يكمّل من وين وقف، و«عندي 5 دقايق» تعطيه شي صغير واحد.
import { S, h, on, keep, toast, sheet, addButton, go, show, select, quick, quickList, frame, find, currentLayer, mineDrafts, myPages, allMine, nameOf, pageDoc, mineAid, lockOf, valueFor, calm, selected } from './core.js';

// ---------- التلميحات ----------
let box = null;
const near = (r) => { const W = innerWidth, H = innerHeight, w = Math.min(304, W - 32), up = r.bottom + 190 < H, x = Math.min(Math.max(16, r.left + r.width / 2 - w / 2), W - w - 16); box.style.left = x + 'px'; box.style.top = up ? r.bottom + 14 + 'px' : 'auto'; box.style.bottom = up ? 'auto' : H - r.top + 14 + 'px'; box.style.setProperty('--ax', Math.min(w - 24, Math.max(24, x + w - (r.left + r.width / 2))) + 'px'); box.classList.toggle('st-t-u', up); box.classList.toggle('st-t-d', !up); };
function steps() {
  const f = frame(), L = currentLayer(), seen = (e) => { const r = e && f.rect(e); return r && r.width > 20 && r.top >= 40 && r.bottom < innerHeight * 0.75 ? r : null; };
  const text = L.idx.units.find((u) => u.kind === 'text' && !u.auto && mineAid(u.aid) && seen(u.el)), plus = () => [...f.doc.querySelectorAll('.st-ov .st-o-plus')].find((e) => !e.hidden);
  return [
    { t: 'اضغط أي كلام واكتب فوقه. ومن «الشكل» تغيّر لونه وحجمه.', at: () => seen(text?.el) ?? new DOMRect(innerWidth / 2 - 60, innerHeight * 0.3, 120, 20) },
    { t: 'تبي تزيد شي؟ اضغط «+» واكتبه أو حط صورة، والصفحة ترتّبه لك.', at: () => { const p = plus(); if (p) p.scrollIntoView({ block: 'center' }); const r = p && f.rect(p); return r?.width ? r : new DOMRect(innerWidth / 2 - 60, innerHeight * 0.4, 120, 20); } },
    { t: 'خلصت؟ انشر من هنا. وقبلها ما يشوف شغلك أحد من الزوار.', at: () => document.querySelector('.st-pub').getBoundingClientRect() },
  ];
}
export function tips() {
  const list = steps(); let i = 0; const end = () => { box?.remove(); box = null; keep.set('tips', true); removeEventListener('keydown', esc, true); }, esc = (e) => { if (e.key === 'Escape') { e.stopPropagation(); end(); } };
  const draw = () => { const s = list[i], last = i === list.length - 1; box?.remove(); box = h('div', { class: 'st-tip', role: 'dialog', 'aria-label': `تلميح ${i + 1} من ${list.length}` }, h('p', { text: s.t }), h('div', {}, h('small', { text: `${i + 1} من ${list.length}` }), last ? '' : h('button', { type: 'button', class: 'q', text: 'تخطّ', onclick: end }), h('button', { type: 'button', text: last ? 'يلا' : 'التالي', onclick: () => { if (last) { end(); currentLayer()?.win.scrollTo(0, 0); } else { i++; draw(); } } }))); document.querySelector('.st-app').append(box); near(s.at()); box.querySelector('button:last-child').focus({ preventScroll: true }); if (!calm()) box.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'ease-out' }); };
  addEventListener('keydown', esc, true); draw();
}

// فوق الصفحة «المطلوب منكم»؟ يقراها أول، والتلميحات تجي لما تنطوي ويصير على الصفحة
let later = false; const first = () => { if (document.querySelector('.st-app.needs')) later = true; else tips(); }, now = () => { if (later && !selected()) { later = false; first(); } };

// ---------- كمّل من وين وقفت ----------
function stop() { const L = currentLayer(); if (!L || !S.me) return; const r = selected(), was = keep.get('at'); keep.set('at', { who: S.me.id, page: S.page, y: Math.round(L.win.scrollY), aid: r?.aid ?? (was?.who === S.me.id && was.page === S.page ? was.aid : null), when: Date.now() }); } // آخر مكان اشتغل فيه يبقى بعد «تم»

// ---------- عندي 5 دقايق ----------
const cut = (s) => (s.length > 48 ? s.slice(0, 48).trim() + '…' : s);
function mine() {
  const out = [], d = mineDrafts().at(-1); if (d) out.push({ label: 'كمّل آخر شي بديته', page: d.page, aid: d.aid });
  for (const n of S.notes ?? []) if (!n.done && n.to === S.me.id) out.push({ label: `لك ملاحظة: «${cut(n.text)}»`, page: n.page, aid: n.aid }); return out;
}
// خانة ناقصة بين قوسين أو «(مثال)» في كلام صفحاته
async function holes() { const out = []; for (const p of allMine()) { const { idx } = await pageDoc(p); for (const u of idx.units) { if (u.kind !== 'text' || u.auto || !mineAid(u.aid, p) || lockOf(u.aid, u.block, p)) continue; const v = String(valueFor(u.aid, u.base, 'text')); if (/\[[^\]]{2,}\]|\(مثال\)/.test(v)) out.push({ label: `باقي تعبّي: «${cut(v)}»`, page: p, aid: u.aid }); } } return out; }
async function five() {
  const s = sheet({ title: 'عندي 5 دقايق', body: h('p', { text: 'أدوّر لك شي صغير…' }) }), seen = new Set(), list = (await quickList()).filter((x) => { const k = x.page + x.aid; return !seen.has(k) && seen.add(k); }); if (!s.el.isConnected) return; let i = 0;
  const draw = () => { const x = list[i % list.length], b = s.el.querySelector('.st-sheet-b'); if (!x) return b.replaceChildren(h('p', { text: 'ما لقيت شي صغير ينتظرك. اختر صفحة ومرّ عليها بعينك.' }), h('div', { class: 'st-more' }, myPages().map((p) => h('button', { type: 'button', class: 'st-more-i', text: nameOf(p), onclick: () => { s.close(); go(p); } }))));
    b.replaceChildren(h('p', { class: 'st-note' }, h('b', { text: x.label }), h('br'), h('small', { text: nameOf(x.page) })), h('div', { class: 'st-two-b' }, h('button', { type: 'button', class: 'st-btn main', text: 'يلا', onclick: async () => { s.close(); if (x.run) return x.run(); if (await go(x.page, x.aid) && x.aid) { show(x.aid); } } }), list.length > 1 ? h('button', { type: 'button', class: 'st-btn', text: 'غيرها', onclick: () => { i++; draw(); } }) : '')); }; draw();
}

export function start() {
  quick(mine); quick(holes); on('needs:shut', () => setTimeout(now, 500)); on('deselect', () => setTimeout(now, 500));
  addButton('more', { id: 'five', group: 'page', label: 'عندي 5 دقايق', hint: 'شي صغير واحد تخلصه الحين', order: 10, run: five });
  addButton('more', { id: 'tips', group: 'help', label: 'ورّني كيف أشتغل', hint: 'ثلاث تلميحات بس', order: 90, run: tips });
  let t = 0; on('scroll', () => { clearTimeout(t); t = setTimeout(stop, 400); }); on('page', stop); on('edited', stop); addEventListener('pagehide', stop);
  on('open', ({ resumed, linked }) => { if (!keep.get('tips')) { if (!linked) setTimeout(first, 500); return; } if (!resumed) return; const n = mineDrafts().length; if (resumed.y > 200 || n) toast(n ? `كمّل من وين وقفت. عندك ${n === 1 ? 'تعديل' : n === 2 ? 'تعديلين' : n <= 10 ? n + ' تعديلات' : n + ' تعديل'} ما انتشر.` : 'كمّل من وين وقفت.', resumed.aid && find(resumed.aid) ? { label: 'آخر مكان', run: () => show(resumed.aid) } : {}); });
}
