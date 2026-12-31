// البحث داخل الموقع (src/components/Search.astro). بلا مكتبات.
// المطابقة: كل كلمة في البحث لازم تطلع في العنوان أو الوصف، بعد توحيد الهمزات والتاء المربوطة والياء وحذف التشكيل والكشيدة.
(function () {
  var dlg = document.getElementById('srch'), raw = document.getElementById('srch-data');
  if (!dlg || !raw || typeof dlg.showModal !== 'function') { var b0 = document.querySelector('[data-srch-open]'); if (b0) b0.hidden = true; return; }
  var data = []; try { data = JSON.parse(raw.textContent || '[]'); } catch (e) {}
  var input = dlg.querySelector('.srch-in'), list = dlg.querySelector('.srch-list'), empty = dlg.querySelector('.srch-empty'), count = dlg.querySelector('[data-srch-count]');
  var root = dlg.getAttribute('data-root'), ext = dlg.getAttribute('data-ext'), home = dlg.getAttribute('data-home');

  var norm = function (s) {
    return String(s || '').toLowerCase()
      .replace(/[ً-ٰٟـ]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .replace(/[^؀-ۿa-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  };
  // «ال» في أول الكلمة ما تلزم: «فعاليه» تلقى «الفعاليات»
  var stem = function (w) { return w.length > 3 && w.indexOf('ال') === 0 ? w.slice(2) : w; };
  data.forEach(function (h) { h._t = norm(h.t); h._d = norm(h.d + ' ' + h.k); });
  var href = function (u) {
    if (!u) return home;
    if (u.charAt(0) === '#') return home + u;
    var i = u.indexOf('#'), p = i < 0 ? u : u.slice(0, i), hash = i < 0 ? '' : u.slice(i);
    return root + p + ext + hash;
  };
  // اختصارات تظهر قبل ما يكتب الزائر شي
  var START = ['العضويات', 'البرامج والأخبار', 'كم ينمو ريالك؟', 'اختبار المستثمر', 'فريق النادي', 'النشرة'];

  var shown = [], active = -1;
  var find = function (q) {
    var words = norm(q).split(' ').filter(Boolean).map(stem);
    if (!words.length) return START.map(function (t) { return data.filter(function (h) { return h.t === t; })[0]; }).filter(Boolean);
    var res = [];
    data.forEach(function (h) {
      var score = 0;
      for (var i = 0; i < words.length; i++) {
        var w = words[i], ti = h._t.indexOf(w);
        if (ti >= 0) score += (ti === 0 || h._t.charAt(ti - 1) === ' ' || h._t.substr(ti - 2, 2) === 'ال') ? 6 : 4;
        else if (h._d.indexOf(w) >= 0) score += 1;
        else return;
      }
      if (h.k === 'صفحة') score += 1;
      res.push({ h: h, s: score });
    });
    // كل نوع مع بعضه، والأنواع مرتبة بأعلى نتيجة فيها
    var best = {};
    res.forEach(function (r) { best[r.h.k] = Math.max(best[r.h.k] || 0, r.s); });
    res.sort(function (x, y) { return (best[y.h.k] - best[x.h.k]) || (x.h.k < y.h.k ? -1 : x.h.k > y.h.k ? 1 : 0) || (y.s - x.s); });
    return res.slice(0, 30).map(function (r) { return r.h; });
  };
  var el = function (tag, attrs, kids) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    (kids || []).forEach(function (c) { e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  };
  var render = function () {
    var q = input.value.trim();
    shown = find(q); active = shown.length ? 0 : -1;
    var frag = document.createDocumentFragment(), last = null;
    shown.forEach(function (h, i) {
      if (!q && i === 0) frag.appendChild(el('li', { 'class': 'srch-g', role: 'presentation' }, ['اختصارات']));
      else if (q && h.k !== last) frag.appendChild(el('li', { 'class': 'srch-g', role: 'presentation' }, [h.k]));
      last = h.k;
      frag.appendChild(el('li', { role: 'option', id: 'srch-o' + i, 'aria-selected': String(i === active) }, [
        el('a', { href: href(h.u), tabindex: '-1' }, [el('b', {}, [h.t]), el('span', {}, [h.d])]),
      ]));
    });
    list.textContent = ''; list.appendChild(frag);
    list.hidden = !shown.length;
    empty.hidden = !!shown.length;
    if (!shown.length) {
      empty.textContent = '';
      empty.appendChild(document.createTextNode('لا توجد نتائج لكلمة «' + q + '». جرّب كلمة أقصر، أو تصفّح '));
      empty.appendChild(el('a', { href: href('events') }, ['البرامج والأخبار']));
      empty.appendChild(document.createTextNode(' و'));
      empty.appendChild(el('a', { href: href('knowledge') }, ['الأبحاث']));
      empty.appendChild(document.createTextNode('.'));
    }
    var n = shown.length, word = n === 1 ? 'نتيجة واحدة' : n === 2 ? 'نتيجتان' : n <= 10 ? n + ' نتائج' : n + ' نتيجة';
    count.textContent = q ? (n ? word : 'لا نتائج') : '';
    mark();
  };
  var mark = function () {
    Array.prototype.forEach.call(list.querySelectorAll('[role="option"]'), function (o, i) { o.setAttribute('aria-selected', String(i === active)); });
    if (active >= 0) { input.setAttribute('aria-activedescendant', 'srch-o' + active); var el = document.getElementById('srch-o' + active); if (el) el.scrollIntoView({ block: 'nearest' }); }
    else input.removeAttribute('aria-activedescendant');
  };
  var opener = null;
  // أمثلة تنكتب في خانة البحث حرف حرف (Text Type في React Bits): تعلّم الزائر وش يقدر يدوّر عليه، وتوقف أول ما يكتب.
  // من طلب «تقليل الحركة» تتبدل الأمثلة كاملة كل ثلاث ثوان بدل الكتابة.
  var EX = ['ورشة الضرائب', 'العضوية الأساسية', 'حازم', 'كم ينمو ريالك', 'النشرة', 'الاستثمار'], base0 = input.getAttribute('placeholder'), typer = null;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var stopType = function () { clearTimeout(typer); typer = null; input.setAttribute('placeholder', base0); };
  var startType = function () {
    var i = 0, j = 0, back = false;
    var tick = function () {
      if (!dlg.open || input.value) { stopType(); return; }
      var w = EX[i % EX.length];
      if (still) { input.setAttribute('placeholder', 'جرّب: ' + w); i++; typer = setTimeout(tick, 3000); return; }
      j += back ? -1 : 1;
      input.setAttribute('placeholder', 'جرّب: ' + w.slice(0, j));
      if (!back && j === w.length) { back = true; typer = setTimeout(tick, 1500); return; }
      if (back && j === 0) { back = false; i++; typer = setTimeout(tick, 350); return; }
      typer = setTimeout(tick, back ? 35 : 85);
    };
    typer = setTimeout(tick, 700);
  };
  var open = function () { if (dlg.open) return; opener = document.activeElement; dlg.showModal(); document.documentElement.classList.add('srch-on'); input.value = ''; render(); input.focus(); startType(); };
  var close = function () { if (dlg.open) dlg.close(); };
  dlg.addEventListener('close', function () { stopType(); document.documentElement.classList.remove('srch-on'); if (opener && opener.focus) opener.focus(); });
  // الضغط خارج الصندوق يقفل
  dlg.addEventListener('click', function (e) { if (e.target === dlg) close(); });
  Array.prototype.forEach.call(document.querySelectorAll('[data-srch-open]'), function (b) { b.addEventListener('click', open); });
  dlg.querySelector('[data-srch-close]').addEventListener('click', close);
  input.addEventListener('input', function () { if (input.value) stopType(); else if (!typer) startType(); render(); });
  input.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!shown.length) return;
      e.preventDefault();
      active = (active + (e.key === 'ArrowDown' ? 1 : -1) + shown.length) % shown.length; mark();
    } else if (e.key === 'Enter') {
      if (active >= 0) { e.preventDefault(); var a = document.querySelector('#srch-o' + active + ' a'); if (a) { close(); location.href = a.href; } }
    }
  });
  // الرابط داخل نفس الصفحة (مثل #faq) يقفل النافذة قبل القفز
  list.addEventListener('click', function (e) { if (e.target.closest('a')) close(); });
  document.addEventListener('keydown', function (e) {
    var t = e.target, typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
    if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) { e.preventDefault(); dlg.open ? close() : open(); }
    else if (e.key === '/' && !typing && !dlg.open) { e.preventDefault(); open(); }
  });
})();
