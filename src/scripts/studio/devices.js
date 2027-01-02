// «الأجهزة»: الصفحة مصغّرة كأنها جوال أو آيباد أو لابتوب، فاتح وغامق جنب بعض، وطولها وأطول قسم، وباركود يفتحها بجواله.
import { S, h, sheet, toast, attach, loaded, track, addButton, urlOf, nameOf, myLink, pick, show, closeSheet, currentLayer, wide, emit, keep } from './core.js';
import { LOOK_CSS } from './page.js';

export const SIZE = { phone: ['جوال', 390, 844], pad: ['آيباد', 820, 1180], lap: ['لابتوب', 1440, 900] };
/** رابط نسخة الصفحة الإنجليزية من زر EN اللي في رأسها، أو null لو ما لها نسخة */
export const english = (doc = currentLayer()?.doc) => { const u = doc?.querySelector('a.lang[hreflang="en"]')?.href; return u && (S.page === 'index' || !/\/en(\.html)?\/?$/.test(new URL(u).pathname)) ? u : null; }; // صفحة عربية بس: زرها يودّي لأول الموقع
// الإنجليزي يتولّد مع النشر، فما عليه مسودات ولا يتعدل من هنا: فرجة بس
async function fillEn(frame, url, dark) { frame.src = url; const doc = await loaded(frame, null), st = doc.createElement('style'); st.textContent = LOOK_CSS; doc.head.append(st); shade(doc, dark); return { doc, win: doc.defaultView, en: true }; }
const shade = (doc, dark) => { doc.documentElement.classList.toggle('dm', dark); doc.defaultView.dispatchEvent(new Event('lx:mode')); };
async function fill(frame, page, dark) { frame.src = urlOf(page); const doc = await loaded(frame, null), L = attach(doc, page, true); if (dark !== undefined) shade(doc, dark); return L; }
/** يفتح الصفحة مخفية بعرض ثاني، ويعطي fn طبقتها، ثم يشيلها (لقياس مكان الصورة في الجهاز الثاني) */
export async function peek(page, width, fn) {
  const f = h('iframe', { title: '', 'aria-hidden': 'true', tabindex: '-1' }); f.style.cssText = `position:absolute;left:-9999px;top:0;width:${width}px;height:900px;visibility:hidden`; document.querySelector('.st-app').append(f);
  try { const L = await fill(f, page); await new Promise((ok) => setTimeout(ok, 120)); return await fn(L); } finally { f.remove(); }
}
const half = (x) => Math.max(1, Math.round(x * 2) / 2);
/** طول بالشاشات: «3 شاشات ونص» */
export function screens(x) { const n = half(x), w = Math.floor(n), t = n % 1 ? ' ونص' : ''; return (w === 1 ? 'شاشة' : w === 2 ? 'شاشتين' : w <= 10 ? `${w} شاشات` : `${w} شاشة`) + t; }
export function lengths(L, tall) {
  const all = [...L.doc.querySelectorAll('#main [data-sb]')].filter((e) => !e.matches('dialog,nav') && e.offsetHeight), leaf = all.filter((e) => e.dataset.sb !== 'head' && !all.some((x) => x !== e && e.contains(x) && x.offsetHeight > e.offsetHeight * 0.6)), top = leaf.sort((a, b) => b.offsetHeight - a.offsetHeight)[0];
  return { page: L.doc.getElementById('main').scrollHeight / tall, block: top ? { label: L.idx.label(top.dataset.sb), len: top.offsetHeight / tall } : null };
}

let cur = null;
/** en: يفتح على نسختها الإنجليزية (زر EN في الصفحة) */
export function open({ en = false } = {}) {
  const page = S.page, url = english(); if (!page) return; let dev = cur ?? 'phone', off = [], run = 0; en = en === true && !!url;
  const seg = h('div', { class: 'st-seg', role: 'group', 'aria-label': 'الجهاز' }, Object.entries(SIZE).map(([k, [n]]) => h('button', { type: 'button', 'data-dev': k, text: n, onclick: () => { dev = cur = k; draw(); } })));
  const info = h('p', { class: 'st-dv-i', role: 'status' }), stage = h('div', { class: 'st-dv-s' }), dark = h('button', { type: 'button', class: 'st-chip', onclick: () => { mode(!document.documentElement.classList.contains('dm')); name(); } }), name = () => { dark.textContent = document.documentElement.classList.contains('dm') ? 'أبي أشتغل بالفاتح' : 'أبي أشتغل بالغامق'; }; name();
  const clear = () => { off.forEach((f) => f()); off = []; stage.replaceChildren(); };
  async function draw() {
    const my = ++run, [, w, t] = SIZE[dev]; clear(); seg.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.dev === dev))); info.textContent = '';
    const col = dev === 'lap' && !wide(); stage.classList.toggle('col', col); stage.dataset.dev = dev; await new Promise(requestAnimationFrame); if (my !== run) return;
    const W = stage.clientWidth, H = stage.clientHeight || innerHeight * 0.6, k = Math.min(col ? W / w : (W - 12) / 2 / w, (col ? (H - 12) / 2 : H) / t, 1), Ls = [];
    await Promise.all([false, true].map(async (d, i) => {
      const f = h('iframe', { title: `${nameOf(page)}، ${d ? 'غامق' : 'فاتح'}` }); f.style.cssText = `width:${w}px;height:${t}px;transform:scale(${k})`;
      const fig = h('figure', { class: 'st-dv-f' }, f, h('figcaption', { text: d ? 'غامق' : 'فاتح' })); fig.style.cssText = `width:${Math.round(w * k)}px;height:${Math.round(t * k)}px`; stage.append(fig);
      let L; try { L = en ? await fillEn(f, url, d) : await fill(f, page, d); } catch { return; } if (my !== run) return; Ls[i] = L; if (!en) off.push(track(L));
      L.doc.addEventListener('click', (e) => { e.preventDefault(); e.stopImmediatePropagation(); if (en) return; const r = pick(e.clientX, e.clientY, L); if (r) { closeSheet(); show(r.aid); } }, true); // يضغط مكان في المصغّر فيروح له في شغله
      let lock = false; L.win.addEventListener('scroll', () => { const o = Ls[1 - i]; if (lock || !o) { lock = false; return; } o.skip = true; if (L.skip) { L.skip = false; return; } o.win.scrollTo(0, L.win.scrollY); }, { passive: true });
      if (!d && en) info.replaceChildren('هذي النسخة الإنجليزية اللي عند الزوار الحين. ', h('b', { text: 'تعديلك ينزل فيها بعد ما تنشر.' })); else if (!d) { const len = lengths(L, t); info.replaceChildren('طول الصفحة: ', h('b', { text: screens(len.page) }), ...(len.block ? [' · أطول قسم: ', h('b', { text: `${len.block.label} (${screens(len.block.len)})` })] : [])); emit('lengths', len); }
    }));
  }
  const lang = url ? h('button', { type: 'button', class: 'st-chip', 'data-en': '', 'aria-pressed': String(en), onclick: () => { en = !en; lang.setAttribute('aria-pressed', String(en)); draw(); }, text: 'بالإنجليزي' }) : '';
  const acts = h('div', { class: 'st-dv-top' }, seg, lang, dark, wide() ? h('button', { type: 'button', class: 'st-chip', text: 'افتحها بجوالك', onclick: qr }) : '');
  let size = 0; const again = () => { clearTimeout(size); size = setTimeout(draw, 250); }; addEventListener('resize', again);
  sheet({ title: nameOf(page), cls: 'full', body: h('div', { class: 'st-dv' }, acts, info, stage), onclose: () => { run++; clear(); removeEventListener('resize', again); } }); draw();
}
/** الفاتح والغامق لصفحة الشغل والصفحة داخلها. نفس خانة الموقع */
export function mode(on) { document.documentElement.classList.toggle('dm', on); try { localStorage.setItem('fic-mode', on ? 'dark' : 'light'); } catch {} const L = currentLayer(); if (L) shade(L.doc, on); }
function qr() {
  const m = window.ficQR(myLink(S.page)), n = m.length, k = 8, q = 4, c = h('canvas', { role: 'img', 'aria-label': 'باركود يفتح صفحاتك في جوالك' }); c.width = c.height = (n + q * 2) * k; const x = c.getContext('2d'); x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#03381F'; m.forEach((r, j) => r.forEach((on, i) => on && x.fillRect((i + q) * k, (j + q) * k, k, k)));
  sheet({ title: 'صوّره بجوالك', body: h('div', { class: 'st-qr' }, c, h('p', { text: `يفتح «${nameOf(S.page)}» برابطك الخاص.` }), h('p', { class: 'st-note warn', text: 'لا ترسله لأحد: اللي يصوّره يقدر يعدّل باسمك.' })) });
}
export function start() { addButton('more', { id: 'devices', group: 'page', label: 'الأجهزة', hint: 'شكلها في الجوال والآيباد واللابتوب', order: 30, run: () => open() }); }
