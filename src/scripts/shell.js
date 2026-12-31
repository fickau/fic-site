// أشياء صغيرة مشتركة بين الصفحات: زر القائمة في الشريط السفلي، هيكل التحميل، وذاكرة التبويبات.

// 1) الشريط السفلي في الجوال (.dock في Base.astro): زر «القائمة» يضغط زر القائمة في الرأس. بلا جافاسكربت يبقى الرابط لروابط التذييل.
(function () {
  var dock = document.querySelector('[data-dock]'); if (!dock) return;
  var m = dock.querySelector('.dock-m'), nojs = dock.querySelector('.dock-nojs'); if (!m) return;
  var src = document.querySelector('.lx-menu'); if (!src) return;
  m.hidden = false; if (nojs) nojs.hidden = true;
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
