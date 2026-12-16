// تبويبات عامة: أي حاوية عليها data-tabs، وأزرارها role="tab" وكل زر يذكر في aria-controls العناصر التي يُظهرها
// (واحد أو أكثر، مفصولة بمسافة). تُستخدم في «بوصلتك في النادي»، وفئات المعرفة، ومسارات العضوية.
// بدون جافاسكربت تبقى كل الأقسام ظاهرة والأزرار روابط عادية للأقسام.
(function () {
  Array.prototype.forEach.call(document.querySelectorAll('[data-tabs]'), function (box) {
    var tabs = Array.prototype.slice.call(box.querySelectorAll('[role="tab"]'));
    if (tabs.length < 2) return;
    var ids = function (t) { return (t.getAttribute('aria-controls') || '').split(/\s+/).filter(Boolean); };
    var all = [];
    tabs.forEach(function (t) { ids(t).forEach(function (id) { if (all.indexOf(id) < 0) all.push(id); }); });
    function pick(i, focus) {
      var show = ids(tabs[i]);
      tabs.forEach(function (t, k) { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
      all.forEach(function (id) { var el = document.getElementById(id); if (el) el.hidden = show.indexOf(id) < 0; });
      if (tabs[i].getAttribute('data-a')) box.style.setProperty('--a', tabs[i].getAttribute('data-a') + 'deg');
      if (focus) tabs[i].focus();
    }
    var rtl = getComputedStyle(box).direction === 'rtl';
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function (e) {
        e.preventDefault(); pick(i);
        var h = t.getAttribute('href');
        if (h && h.charAt(0) === '#' && history.replaceState) history.replaceState(null, '', h);
      });
      t.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowLeft' ? (rtl ? 1 : -1) : e.key === 'ArrowRight' ? (rtl ? -1 : 1) : 0;
        if (d) { e.preventDefault(); pick((i + d + tabs.length) % tabs.length, true); }
      });
    });
    box.classList.add('tabs-on');
    // التبويب المختار من البداية: اللي عليه aria-selected="true" (الأول لو ما فيه)
    var start = Math.max(0, tabs.findIndex(function (t) { return t.getAttribute('aria-selected') === 'true'; }));
    tabs.forEach(function (t, i) { if (location.hash && t.getAttribute('href') === location.hash) start = i; });
    pick(start);
  });
})();

// «عرض الكل»: حاوية عليها data-more="3" تُظهر أول ثلاثة عناصر، وتحتها زر يُظهر الباقي (النص في data-more-label).
// بدون جافاسكربت تبقى كل العناصر ظاهرة.
(function () {
  Array.prototype.forEach.call(document.querySelectorAll('[data-more]'), function (box) {
    var n = parseInt(box.getAttribute('data-more'), 10) || 3, items = Array.prototype.slice.call(box.children);
    if (items.length <= n) return;
    // لو الزائر جاء لهذا القسم بالذات (مثل #faq من نتيجة بحث)، تظهر كل العناصر من البداية
    var aimed = function () { try { return !!location.hash && !!box.closest(location.hash); } catch (e) { return false; } };
    if (aimed()) return;
    items.slice(n).forEach(function (el) { el.hidden = true; });
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'btn dark more-btn'; b.textContent = document.documentElement.lang === 'en' ? 'Show all (' + items.length + ')' : (box.getAttribute('data-more-label') || 'عرض الكل');
    b.setAttribute('aria-expanded', 'false');
    b.addEventListener('click', function () {
      items.slice(n).forEach(function (el) { el.hidden = false; });
      b.remove();
      var first = items[n].querySelector('a, h3'); if (first && first.focus) { if (!first.hasAttribute('tabindex') && first.tagName !== 'A') first.setAttribute('tabindex', '-1'); first.focus(); }
    });
    var wrap = document.createElement('p'); wrap.className = 'more-row'; wrap.appendChild(b);
    box.parentNode.insertBefore(wrap, box.nextSibling);
    window.addEventListener('hashchange', function () { if (aimed() && wrap.parentNode) { items.forEach(function (el) { el.hidden = false; }); wrap.remove(); } });
  });
})();
