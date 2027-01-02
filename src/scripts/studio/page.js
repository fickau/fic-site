// الشغل داخل مستند الصفحة نفسها: يعطي كل كلمة وصورة عنوانها الثابت (من studio-map.json)، ويرسم القيم الجديدة فوقها ويرجّعها.
import { norm, words, unstretch, srcKey } from '../../lib/studio-aid.js';
import { indexPage, textOf as walkText } from '../../lib/studio-walk.js';

export const DOM = { kids: (n) => [...n.childNodes].filter((k) => k.nodeType === 1 || k.nodeType === 3), text: (n) => (n.nodeType === 3 ? n.data : null), tag: (n) => n.localName ?? '', attr: (n, k) => n.getAttribute?.(k) ?? null, up: (n) => n.parentElement };
// الكلام المحفوظ بحروفه: من الملف نفسه لو له ملف، وإلا من الصفحة. norm للمقارنة بس، فـ«1448هـ» تبقى مثل ما هي
const raws = new WeakMap();
function letters(u, text, map) {
  if (!raws.has(map)) raws.set(map, new Map((map.strings ?? []).map(([f, p, v]) => [`y:${f}#${p}`, String(v)])));
  const [a, n] = u.aid.split('~'), v = raws.get(map).get(a), raw = v === undefined ? null : words(n === undefined ? v : (v.split(/\n+/).filter((x) => x.trim())[n] ?? '').replace(/^## /, ''));
  return raw !== null && norm(raw) === norm(text) ? raw : u.head ? unstretch(text) : words(text);
}
/** الشكل اللي انبنى داخل الصفحة يرجع لأصله هنا، وwear.js يرسمه من جديد: فـ«رجّعه» يوصل لأصله فعلًا، والعناوين ما تتغيّر. المشيول كلامه في الخريطة بس، ومكانه تعليق */
function unbake(doc, gone = []) {
  if (gone.length) { const w = doc.createTreeWalker(doc.body, 128), l = []; while (w.nextNode()) l.push(w.currentNode); for (const c of l) { const m = c.data.match(/^sx-off:(\d+)$/), x = m && gone[+m[1]]; if (!x?.html) continue; const t = doc.createElement('template'); t.innerHTML = x.html; c.replaceWith(doc.importNode(t.content, true)); } }
  const ups = new Map(); for (const e of doc.querySelectorAll('[data-sx-i]')) ups.set(e.parentNode, [...(ups.get(e.parentNode) ?? []), e]);
  for (const l of ups.values()) { const want = [...l].sort((a, b) => a.dataset.sxI - b.dataset.sxI), slots = l.map((e) => { const c = doc.createComment(''); e.replaceWith(c); return c; }); slots.forEach((c, i) => c.replaceWith(want[i])); l.forEach((e) => e.removeAttribute('data-sx-i')); }
  for (const e of doc.querySelectorAll('[class*="sx-"]')) { e.classList.remove(...[...e.classList].filter((c) => c.startsWith('sx-'))); [...e.style].filter((k) => k.startsWith('--sx')).forEach((k) => e.style.removeProperty(k)); }
}
/** index(doc, page, map) ← { units, links, byAid, of, at, label }. لازم ينادى قبل أي رسم فوق الصفحة. الربط نفسه في src/lib/studio-walk.js */
export function index(doc, page, map) {
  unbake(doc, map?.pages?.[page]?.dropped);
  const byAid = new Map(), of = new WeakMap(), at = new WeakMap(), units = [], links = [], labels = new Map((map?.pages?.[page]?.blocks ?? []).map((b) => [b.k, b.label]));
  const put = (m, k, v) => { const l = m.get(k); l ? l.push(v) : m.set(k, [v]); };
  for (const x of indexPage(doc, map, page)) {
    const u = { ...x, block: x.el.closest('[data-sb]')?.dataset.sb ?? '' };
    if (u.kind === 'link') { u.base = u.value ?? u.el.getAttribute('href'); u.href = u.el.getAttribute('href'); u.text = norm(walkText(u.el, DOM)); links.push(u); put(byAid, 'link|' + u.aid, u); continue; }
    if (u.kind === 'image') { u.key = srcKey(u.el.getAttribute('src')); u.base = u.key; u.attrs = ['src', 'srcset', 'sizes', 'alt', 'style'].map((k) => [k, u.el.getAttribute(k)]); u.sources = [...(u.el.closest('picture')?.querySelectorAll('source') ?? [])].map((s) => [s, s.getAttribute('srcset')]); }
    else if (u.attr) { u.base = letters(u, u.el.getAttribute(u.attr), map); u.raw = u.el.getAttribute(u.attr); u.node = null; } // مجسم العضو: اسمه في خاصية
    else {
      const el = u.node.nodeType === 1; u.h1 = !!u.head && u.node.hasAttribute('aria-label');
      u.base = letters(u, u.h1 ? u.el.getAttribute('aria-label') : el ? walkText(u.node, DOM) : u.node.data, map); u.raw = el ? null : u.node.data;
      if (u.h1) { u.kids = [...u.el.childNodes].map((c) => [c, c.textContent]); u.crumb = doc.querySelector('.crumbs .here'); } else { u.kids = el ? [...u.node.childNodes] : null; u.label = labelled(u.el, u.base); }
      if (el) u.node = null;
    }
    units.push(u); put(byAid, u.aid, u); of.set(u.node ?? u.el, u); put({ get: (k) => at.get(k), set: (k, v) => at.set(k, v) }, u.el, u);
  }
  const linkOf = new WeakMap(links.map((l) => [l.el, l]));
  return { units, links, linkOf, byAid, of, at, label: (k) => labels.get(k) ?? 'قسم' };
}
const labelled = (el, text) => { const l = el.closest('[aria-label]'); return l && norm(l.getAttribute('aria-label')) === norm(text) ? [l, l.getAttribute('aria-label')] : null; };

export function showText(u, v) {
  if (u.attr) return u.el.setAttribute(u.attr, v);
  if (u.h1) { u.el.setAttribute('aria-label', v); u.kids.forEach(([c]) => { c.textContent = v; }); if (u.crumb) { u.crumb0 ??= u.crumb.textContent; u.crumb.textContent = v; } return; }
  if (u.node) u.node.data = u.raw.match(/^\s*/)[0] + v + u.raw.match(/\s*$/)[0]; else u.el.replaceChildren(u.el.ownerDocument.createTextNode(v));
  u.label?.[0].setAttribute('aria-label', v);
}
/** المقطع القصير فوق الصورة (clips.js): ينخفي مع الصورة الجديدة، ويرجع مع الأصلية */
function reel(u, on) {
  const host = u.el.closest('[data-clip-host]'); if (!host) return;
  host.querySelectorAll('video.clip').forEach((v) => { v.style.display = on ? '' : 'none'; });
  host.querySelectorAll('a[data-clip]:not([data-clip-of]),a[data-st-clip]').forEach((a) => { const [from, to] = on ? ['data-st-clip', 'data-clip'] : ['data-clip', 'data-st-clip']; if (a.hasAttribute(from)) { a.setAttribute(to, a.getAttribute(from)); a.removeAttribute(from); } });
}
/** now: { img: '<id>', alt, clip? } صورة مرفوعة (clip: المقطع القديم يبقى فوقها)، أو مسار صورة من الموقع */
export function showImage(u, now) {
  if (typeof now === 'object') reel(u, now?.clip === true);
  u.el.removeAttribute('srcset'); u.el.removeAttribute('sizes'); u.sources.forEach(([s]) => s.removeAttribute('srcset'));
  u.el.src = now?.url ?? (now?.img ? '/api/studio/image/' + now.img : '/' + String(now?.src ?? now).replace(/^\/+/, '')); if (now?.alt !== undefined) u.el.alt = now.alt;
  if (now?.pos) showPos(u, now.pos, u.el.ownerDocument.defaultView);
}
export function showPos(u, p, win) { const s = win.innerWidth <= 720; u.el.style.objectPosition = `${s ? p.mx : p.x}% ${s ? p.my : p.y}%`; }
export function showLink(u, href) { u.el.setAttribute('href', /^[a-z]+:|^#|^\//i.test(href) ? href : '/' + (href === 'index' ? '' : href)); }
/** يرجّع المكان مثل ما هو في الموقع */
export function restore(u) {
  if (u.kind === 'link') return u.el.setAttribute('href', u.href);
  if (u.kind === 'image') { reel(u, true); u.attrs.forEach(([k, v]) => { if (u.el.getAttribute(k) !== v) v === null ? u.el.removeAttribute(k) : u.el.setAttribute(k, v); }); u.sources.forEach(([s, v]) => v && s.setAttribute('srcset', v)); return; }
  if (u.attr) return u.el.setAttribute(u.attr, u.raw);
  if (u.h1) { u.el.setAttribute('aria-label', u.base); u.kids.forEach(([c, t]) => { c.textContent = t; }); if (u.crumb0 !== undefined) u.crumb.textContent = u.crumb0; }
  else { if (u.node) u.node.data = u.raw; else if (u.el.firstChild !== u.kids[0] || u.el.childNodes.length !== u.kids.length) u.el.replaceChildren(...u.kids); if (u.label) u.label[0].setAttribute('aria-label', u.label[1]); }
}

// المصغّر في «الأجهزة»: مثل ما يشوفه الزائر بالضبط، بس بلا انتظار الحركة
export const LOOK_CSS = '@view-transition{navigation:none} html{scroll-behavior:auto!important} .skel,.toaster{display:none!important} html [data-rv],html [data-lx-rv]{opacity:1!important;transform:none!important;animation:none!important;transition:none!important} @media(min-width:700px){.site [data-sz="2"]{grid-column:span 2}}';

// داخل الصفحة وقت الشغل: شريط الموقع السفلي يختفي (شريطنا مكانه)، والرأس ينزل مع الصفحة، والحركة توقف، وكل شي ينضغط.
// انتقال الصفحات الناعم مطفأ: يغطي الصفحة نص ثانية بعد ما تفتح، فتضيع أول ضغطة
export const FRAME_CSS = `
@view-transition{navigation:none}
.pagehead .wrap>*{animation:none!important}
html{scroll-behavior:auto!important;-webkit-touch-callout:none}
body{-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
#main *:not([data-st] *),.foot *,.lx-head *{pointer-events:auto!important;cursor:pointer}
.dock,.skel,.toaster,.skip,.mx-line{display:none!important}
html .site .lx-head{position:absolute!important} html .site :is(.lx-jump,.evside){position:static!important}
.site{padding-bottom:0!important} body{padding-bottom:var(--st-pad,6.5rem)}
html [data-rv],html [data-lx-rv]{opacity:1!important;transform:none!important;animation:none!important;transition:none!important}
.st-sel{outline:2px dashed currentColor!important;outline-offset:5px;border-radius:3px} img.st-sel{outline:4px solid var(--citrus)!important;outline-offset:-4px} [data-sb].st-sel{outline:3px solid var(--citrus)!important;outline-offset:-3px}
.site .nw-t:hover{transform:none!important}
[data-st-w]{-webkit-user-select:text;user-select:text;cursor:text!important;outline:none!important;white-space:pre-wrap;caret-color:currentColor;min-width:1ch;display:inline-block;color:inherit;background:none}
[data-st-w]:empty::before{content:"\\200b"}
.st-ov{position:absolute;inset:0 auto auto 0;width:0;height:0;z-index:60;font-family:var(--text);direction:rtl}
.st-o{position:absolute;box-sizing:border-box;margin:0;padding:0;border:0;background:none;font:500 .8125rem/1.5 var(--text);color:var(--on-citrus)}
.st-o:not(.box){transform:translate(-100%,-60%)}
.st-o>span{display:inline-block;padding:.1rem .6rem;border-radius:6px;background:var(--citrus);color:var(--on-citrus);white-space:nowrap}
.st-o.box{border:2px solid var(--citrus);border-radius:8px;pointer-events:none}
.st-o.box>*{pointer-events:auto;position:absolute;inset-block-start:-.9rem;inset-inline-start:.5rem}
button.st-o{cursor:pointer;min-width:44px;min-height:44px;display:grid;place-items:center}
.st-o:focus-visible,.st-ov :focus-visible{outline:3px solid var(--citrus);outline-offset:2px}
@media (prefers-reduced-motion:no-preference){.st-flash{animation:st-flash .6s ease-out 3}@keyframes st-flash{from{box-shadow:0 0 0 0 var(--citrus)}to{box-shadow:0 0 0 14px transparent}}}
@media (prefers-reduced-motion:reduce){.st-flash{outline:3px solid var(--citrus)}}
`;
