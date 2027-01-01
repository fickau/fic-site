// نافذة البحث (src/components/Search.astro). بلا مكتبات. الفهرس يُحمَّل أول ما تُفتح النافذة فقط.
(function () {
  var dlg = document.getElementById('srch'), root = document.documentElement;
  if (!dlg || typeof dlg.showModal !== 'function' || !window.fetch) return;
  var $ = function (s) { return dlg.querySelector(s); };
  var input = $('.srch-in'), list = $('.srch-list'), out = $('.srch-out'), head = $('[data-srch-head]'), say = $('[data-srch-say]'), openers = [].slice.call(document.querySelectorAll('[data-srch-open]'));
  var file = new URL(dlg.getAttribute('data-idx'), location.href), kinds = [], items = null, failed = false, asked = null, shown = [], active = -1, opener = null, sayT = 0;

  var CLUB = 'نادي التمويل والاستثمار';

  // ---------- المطابقة ----------
  // تتجاهل التشكيل والكشيدة والهمزات، وتساوي بين التاء المربوطة والهاء وبين الألف المقصورة والياء، و«عبد الله» مثل «عبدالله»
  var norm = function (s) {
    return String(s || '').toLowerCase().normalize('NFKD')
      .replace(/[\u0300-\u036F\u0610-\u061A\u0621\u0640\u064B-\u065F\u0670]/g, '')
      .replace(/[\u0660-\u0669]/g, function (d) { return d.charCodeAt(0) - 0x660; })
      .replace(/\u0671/g, '\u0627').replace(/\u0629/g, '\u0647').replace(/[\u0649\u06CC]/g, '\u064A').replace(/\u06A9/g, '\u0643').replace(/[\u2019\x27]/g, '')
      .replace(/[^\u0621-\u064Aa-z0-9]+/g, ' ').replace(/(^| )(\u0639\u0628\u062F )?\u0627\u0644 (?=\S)/g, '$1$2\u0627\u0644').replace(/(^| )\u0639\u0628\u062F \u0627\u0644/g, '$1\u0639\u0628\u062F\u0627\u0644').trim();
  };
  // بلا أداة التعريف وما يلصق بها: ال، وال، بال، كال، فال، لل. وبالإنجليزي al في أول الأسماء
  var bare = function (w) { return w.replace(/^\u0627\u0644(?=..)/, '').replace(/^(?:[\u0648\u0628\u0643\u0641]\u0627\u0644|\u0644\u0644)(?=...)/, '').replace(/^al(?=.{4})/, ''); };
  // أصل تقريبي: بلا علامة الجمع أو التأنيث في آخر الكلمة
  var stem = function (w) { return w.replace(/(...)(?:\u0627\u062A|\u064A\u0647|\u064A\u0646|\u0648\u0646|\u0647|\u064A|ing|ies|es|s|ed)$/, '$1'); };
  // كلمات لا تدل على المطلوب: كيف، من، متى، هل، ما، ماذا، اين، وين، وش، في، على، عن، الى، مع، او، هذا، لماذا، ليش، ابي، ابغى، اريد، نادي، بن، بنت، ابن
  var SKIP = /^(?:.|\u0643\u064A\u0641|\u0645\u0646|\u0645\u062A\u064A|\u0647\u0644|\u0645\u0627|\u0645\u0627\u0630\u0627|\u0627\u064A\u0646|\u0648\u064A\u0646|\u0648\u0634|\u0641\u064A|\u0639\u0644\u064A|\u0639\u0646|\u0627\u0644\u064A|\u0645\u0639|\u0627\u0648|\u0647\u0630\u0627|\u0644\u0645\u0627\u0630\u0627|\u0644\u064A\u0634|\u0627\u0628\u064A|\u0627\u0628\u063A\u064A|\u0627\u0631\u064A\u062F|\u0646\u0627\u062F\u064A|\u0628\u0646|\u0628\u0646\u062A|\u0627\u0628\u0646|\u0627\u062F|how|do|does|can|to|the|an|of|in|on|is|are|what|when|where|who|why|for|and|or|my|me|we|you|your|with|about|club|bin|al|dr|mr|prof)$/;
  var cut = function (s) { return norm(s).split(' ').filter(Boolean).map(function (w) { return [w, bare(w)]; }); };
  // درجة كلمة في نص: مطابقة كاملة، ثم أول كلمة، ثم أصلها، ثم داخلها. الأسماء من أول الكلمة فقط، حتى لا تأتي «ربى» بكل «الحربي»
  var rate = function (q, words, name) {
    var best = 0;
    for (var i = 0; i < words.length && best < 10; i++) {
      var w = words[i][0], b = words[i][1];
      var s = w === q.w || b === q.b ? 10 : w.indexOf(q.w) === 0 || b.indexOf(q.b) === 0 ? 7 : name ? 0 : q.s !== q.b && b.indexOf(q.s) === 0 ? 4 : q.b.length > 2 && w.indexOf(q.b) > 0 ? 2 : 0;
      if (s > best) best = s;
    }
    return best;
  };
  var find = function (text) {
    var all = cut(text), use = all.filter(function (w) { return !SKIP.test(w[1]); });
    var qs = (use.length ? use : all).map(function (w) { return { w: w[0], b: w[1], s: stem(w[1]) }; }), line = qs.map(function (q) { return q.b; }).join(' ');
    if (!qs.length) return { hits: items.filter(function (h) { return h.s; }), none: !!text };
    var full = [], part = [];
    items.forEach(function (h, i) {
      var n = 0, sum = 0;
      qs.forEach(function (q) { var s = Math.max(rate(q, h.T, h.h) * 3, rate(q, h.X, h.h) * (h.h || !h.k ? 3 : 1.5), rate(q, h.D) * 1.2); if (s) n++; sum += s; });
      if (!n) return;
      if (!h.k) sum += 5;
      var at = (' ' + h.L).indexOf(' ' + line); if (at >= 0) sum += qs.length > 1 ? (at ? 12 : 18) : at ? 0 : 6;
      (n === qs.length ? full : part).push({ h: h, s: sum, n: n, i: i });
    });
    var sort = function (a, b) { return b.n - a.n || b.s - a.s || a.i - b.i; }, pick = function (r) { return r.h; };
    if (full.length) return { hits: full.sort(sort).slice(0, 24).map(pick) };
    part = part.sort(sort).filter(function (r) { return r.s >= 15; }).slice(0, 6).map(pick);
    return part.length ? { hits: part, near: true } : { hits: items.filter(function (h) { return h.s; }), none: true };
  };

  // ---------- العرض ----------
  var el = function (tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) { var b = document.createElement('bdi'); b.textContent = text; if (root.lang === 'en' && /[\u0600-\u06FF]/.test(text)) b.lang = 'ar'; e.appendChild(b); } return e; };
  var href = function (u) { return u.charAt(0) === '#' ? location.pathname + location.search + u : new URL(u, file).href; };
  var mark = function () {
    [].forEach.call(list.children, function (o, i) { o.setAttribute('aria-selected', String(i === active)); });
    if (active < 0) { input.removeAttribute('aria-activedescendant'); return; }
    input.setAttribute('aria-activedescendant', 'srch-o' + active);
    list.children[active].scrollIntoView({ block: 'nearest' });
  };
  var tell = function (t) { clearTimeout(sayT); sayT = setTimeout(function () { say.textContent = t; }, 400); };
  var render = function () {
    var q = input.value.trim(), r = items ? find(q) : { hits: [] };
    shown = r.hits; active = q && shown.length && !r.none ? 0 : -1;
    var msg = failed ? 'تعذّر تحميل البحث. تحقّق من الاتصال ثم أعد فتح النافذة.' : !items ? '' : r.none ? 'لا توجد نتائج مطابقة. جرّب كلمة أقصر، أو اختر صفحة من هذه الصفحات:' : r.near ? 'لا توجد نتيجة بكل الكلمات. هذه أقرب النتائج:' : q ? '' : 'صفحات مقترحة';
    head.textContent = msg; head.hidden = !msg; head.classList.toggle('srch-hb', failed || !!r.none); list.classList.toggle('srch-brief', !q || !!r.none);
    list.textContent = '';
    shown.forEach(function (h, i) {
      var li = el('li'), a = el('a'), d = h.d || kinds[h.k].slice(1);
      li.id = 'srch-o' + i; li.setAttribute('role', 'option'); a.href = href(h.u); a.tabIndex = -1;
      a.appendChild(el('b', '', h.t)); a.appendChild(el('span', 'srch-k', kinds[h.k][0])); if (d.length) a.appendChild(el('span', 'srch-d', d.join(' · ')));
      li.appendChild(a); list.appendChild(li);
    });
    list.hidden = !shown.length; input.setAttribute('aria-expanded', String(shown.length > 0)); out.scrollTop = 0;
    tell(failed || r.none || r.near ? msg : q && items ? 'عدد النتائج: ' + shown.length : '');
    mark();
  };
  var load = function () {
    if (items || asked) return;
    failed = false;
    asked = fetch(file).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) {
      kinds = j.kinds; items = j.items;
      // اسم النادي في وصف كل صفحة، فلا يُحسب إلا للرئيسية (وهي بلا x): «استثمار» تأتي بما يخص الاستثمار
      items.forEach(function (h) { h.T = cut(h.t); h.X = cut((h.x || []).join(' ')); h.D = cut((h.d || []).concat(kinds[h.k][0]).join(' ').split(h.x ? CLUB : '\n').join(' ')); h.L = h.T.map(function (w) { return w[1]; }).join(' '); });
    }).catch(function () { failed = true; }).then(function () { asked = null; if (dlg.open) render(); });
  };

  // ---------- الفتح والإغلاق ----------
  var open = function (by) {
    if (dlg.open || document.querySelector('dialog[open]')) return;
    opener = by || document.activeElement; input.value = ''; say.textContent = '';
    dlg.showModal(); root.classList.add('srch-on'); load(); render(); input.focus();
  };
  var close = function () { if (dlg.open) dlg.close(); };
  dlg.addEventListener('close', function () { clearTimeout(sayT); root.classList.remove('srch-on'); if (opener && opener !== document.body && opener.focus) opener.focus({ preventScroll: true }); opener = null; });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) close(); }); // الضغط خارج الصندوق
  $('[data-srch-close]').addEventListener('click', close);
  openers.forEach(function (b) { b.hidden = false; b.addEventListener('click', function () { open(b); }); });
  input.addEventListener('input', render);

  // لوحة المفاتيح. الحرف ظ مكان الشرطة المائلة في اللوحة العربية، والحرف ن مكان K، فالاختصاران يعملان باللغتين
  var isK = function (e) { return (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && (/^k$/i.test(e.key) || (e.code === 'KeyK' && !/^[a-z]$/i.test(e.key))); };
  dlg.addEventListener('keydown', function (e) {
    e.stopPropagation(); // القائمة التي تحت النافذة تسمع Esc وTab أيضًا
    if (e.key === 'Escape' || isK(e)) { e.preventDefault(); close(); return; }
    if (e.target !== input || e.isComposing) return;
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && shown.length) {
      e.preventDefault(); var d = e.key === 'ArrowDown' ? 1 : -1;
      active = active < 0 ? (d > 0 ? 0 : shown.length - 1) : (active + d + shown.length) % shown.length; mark();
    } else if (e.key === 'Enter') { e.preventDefault(); if (active >= 0) list.children[active].firstChild.click(); }
  });
  document.addEventListener('keydown', function (e) {
    var t = e.target, typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
    if (isK(e) || (!typing && !e.ctrlKey && !e.metaKey && !e.altKey && (e.key === '/' || e.key === '\u0638'))) { e.preventDefault(); open(); }
  });

  // ---------- الوصول ----------
  // نتيجة في صفحة ثانية رابط عادي. ونتيجة في الصفحة نفسها: تنقفل النافذة (والقائمة التي تحتها) ثم ينزل الزائر لمكانها
  list.addEventListener('click', function (e) {
    var a = e.target.closest('a'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    if (a.pathname !== location.pathname || a.search !== location.search) { close(); return; }
    e.preventDefault(); opener = null; close();
    var nav = document.getElementById('lx-nav'), menu = document.querySelector('.lx-menu'); if (nav && !nav.hidden && menu) menu.click();
    if (!a.hash) window.scrollTo(0, 0); else if (a.hash === location.hash) window.dispatchEvent(new Event('hashchange')); else location.hash = a.hash;
    land(true);
  });
  // سؤال شائع: ينفتح جوابه. ومن لوحة المفاتيح ينتقل التركيز للمكان نفسه
  var land = function (focus) {
    var t = /^#(?:faq|[pn])-[\w-]+$/.test(location.hash) && document.getElementById(location.hash.slice(1)); if (!t) return;
    if (t.tagName === 'DETAILS') t.open = true;
    if (focus !== true) return;
    t.scrollIntoView();
    var f = t.querySelector('summary, button'); if (!f) { f = t; t.tabIndex = -1; } f.focus({ preventScroll: true });
  };
  land(); window.addEventListener('hashchange', land);
})();
