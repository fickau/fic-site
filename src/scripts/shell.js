// أشياء صغيرة مشتركة بين كل الأشكال: زر القائمة في الشريط السفلي، هيكل التحميل، وذاكرة التبويبات.

// 1) الشريط السفلي في الجوال (.dock في Base.astro): زر «القائمة» يفتح قائمة الشكل نفسها بالضغط على زرها الأصلي.
// شكل «الهوية» زره مربوط من brand.js مباشرة (عليه الصنف br-menu). بلا جافاسكربت يبقى الرابط لروابط التذييل.
(function () {
  var dock = document.querySelector('[data-dock]'); if (!dock) return;
  var m = dock.querySelector('.dock-m'), nojs = dock.querySelector('.dock-nojs'); if (!m) return;
  var own = m.classList.contains('br-menu');
  var src = own ? null : document.querySelector('.lx-menu, .cr-menu, .rs-menu, .ln-menu, .side-o, .head .menu');
  if (!own && !src) return;
  m.hidden = false; if (nojs) nojs.hidden = true;
  if (own) return;
  var sync = function () { m.setAttribute('aria-expanded', src.getAttribute('aria-expanded') === 'true' ? 'true' : 'false'); };
  m.addEventListener('click', function () { src.click(); sync(); });
  if ('MutationObserver' in window) new MutationObserver(sync).observe(src, { attributes: true, attributeFilter: ['aria-expanded'] });
  sync();
})();

// 2) هيكل التحميل (طلب عبدالرحمن، 25 ديسمبر): الصورة التي لم تصل يظهر مكانها مربع رمادي يلمع، ومن ضغط رابطًا وتأخرت
// صفحته يرى هيكل الصفحة بدل شاشة واقفة. اللمعة ثلاث مرات ثم تثبت، ومع «تقليل الحركة» تبقى ثابتة.
(function () {
  var done = function (e) { e.target.classList.remove('sk-ld'); };
  [].forEach.call(document.querySelectorAll('main img'), function (img) {
    if (img.complete || img.hasAttribute('data-nosk')) return;
    img.classList.add('sk-ld');
    img.addEventListener('load', done, { once: true }); img.addEventListener('error', done, { once: true });
  });
  var skel = document.querySelector('.skel'); if (!skel) return;
  var timer = 0, off = function () { clearTimeout(timer); skel.hidden = true; document.documentElement.classList.remove('nav-wait'); };
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest ? e.target.closest('a[href]') : null;
    if (!a || a.origin !== location.origin || a.target === '_blank' || a.hasAttribute('download')) return;
    if (a.pathname === location.pathname && a.search === location.search) return; // مكان داخل الصفحة نفسها
    if (/\.[a-z0-9]+$/i.test(a.pathname) && !/\.html$/.test(a.pathname)) return; // ملف، وليس صفحة
    clearTimeout(timer);
    timer = setTimeout(function () {
      skel.hidden = false; document.documentElement.classList.add('nav-wait');
      timer = setTimeout(off, 15000);
    }, 400);
  });
  window.addEventListener('pageshow', off); window.addEventListener('pagehide', off);
})();

// 3) ذاكرة التبويبات (ملاحظة الاجتماع): كل تبويب في صف التبويبات يتذكر آخر مكان كان فيه الزائر داخله. من كان في صفحة فعالية
// وضغط «الأخبار» بالغلط ثم رجع لـ«الفعاليات» يرجع لنفس الفعالية ونفس الموضع. الضغط على التبويب الحالي يفتح صفحته العادية.
(function () {
  var nav = document.querySelector('.gt-tabs'); if (!nav) return;
  try {
    var links = [].slice.call(nav.querySelectorAll('a')), cur = nav.querySelector('a[aria-current="page"]');
    var key = function (a) { return 'fic-tab:' + a.pathname.replace(/^\/(luxe|crowd|rise|line|identity)(?=\/)/, ''); };
    var here = function () { return location.pathname + location.search + location.hash; };
    var save = function () { if (cur) sessionStorage.setItem(key(cur), JSON.stringify({ u: here(), y: Math.round(window.scrollY) })); };
    var go = sessionStorage.getItem('fic-tab-go');
    if (go) {
      sessionStorage.removeItem('fic-tab-go');
      var y = +go; if (y > 0) window.addEventListener('load', function () { window.scrollTo(0, y); });
    }
    save(); window.addEventListener('pagehide', save);
    links.forEach(function (a) {
      if (a === cur) return;
      a.addEventListener('click', function (e) {
        if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        var m = sessionStorage.getItem(key(a)); if (!m) return;
        m = JSON.parse(m); if (!m || !m.u) return;
        sessionStorage.setItem('fic-tab-go', String(m.y || 0));
        if (m.u !== a.pathname + a.search + a.hash) { e.preventDefault(); location.href = m.u; }
      });
    });
  } catch (e) {}
})();
