// شكل «الهوية»: قائمة الجوال، وشريط اللقاءات يبدّل البطاقة (ضغط وأسهم لوحة المفاتيح)، ومقطع الواجهة، وظهور أشرطة القيم والتذاكر.
// التمرير عادي ما نلمسه. وبلا جافاسكربت كل شي ظاهر بشكله الأخير.
(function () {
  var root = document.documentElement, $ = function (q, el) { return (el || document).querySelector(q); }, $$ = function (q, el) { return Array.prototype.slice.call((el || document).querySelectorAll(q)); };
  // ١) القائمة: لوح يطلع من تحت. زرّها في الشريط السفلي المشترك على الجوال، وزر ثانٍ في الرأس للشاشات المتوسطة
  var btns = $$('.br-menu'), nav = document.getElementById('br-nav');
  if (btns.length && nav) {
    var last = null, isOn = function () { return root.classList.contains('br-open'); };
    var set = function (on, back) {
      if (on === isOn()) return;
      root.classList.toggle('br-open', on);
      btns.forEach(function (b) { b.setAttribute('aria-expanded', String(on)); });
      // ما وراء القائمة خارج التنقل كله: يبقى اللوح وزر الإغلاق فقط
      $$('#main, .foot, .draft, .skip, .br-top .logo, .br-tools > :not(.br-menu)').forEach(function (e) { e.inert = on; });
      if (on) { nav.scrollTop = 0; var f = $$('a, button', nav).filter(function (e) { return e.offsetWidth; })[0]; if (f) f.focus({ preventScroll: true }); }
      else if (back && last) last.focus();
    };
    btns.forEach(function (b) { b.hidden = false; b.addEventListener('click', function () { last = b; set(!isOn(), true); }); });
    document.addEventListener('click', function (e) { if (isOn() && !nav.contains(e.target) && !btns.some(function (b) { return b.contains(e.target); })) set(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && isOn()) set(false, true); });
    window.addEventListener('pagehide', function () { set(false); });
    var wide = window.matchMedia('(min-width: 1000px)'); if (wide.addEventListener) wide.addEventListener('change', function () { set(false); });
  }
  // ٢) شريط اللقاءات: الإطار يبدّل البطاقة، وأسهم لوحة المفاتيح تتنقل بين الإطارات
  var film = $('[data-br-film]');
  if (film) {
    var row = $('.br-frames', film), tabs = $$('[role="tab"]', film), cards = $$('.br-card', film), rtl = getComputedStyle(film).direction === 'rtl';
    var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var pick = function (t, focus, quiet) {
      tabs.forEach(function (x) { var on = x === t; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1; });
      cards.forEach(function (c) { var on = c.id === t.getAttribute('aria-controls'); c.hidden = !on; c.classList.toggle('on', on); c.classList.toggle('in', on && !quiet); });
      if (quiet) return;
      // الإطار المختار يبقى ظاهرًا في وسط الشريط، والصفحة نفسها لا تتحرك
      var a = t.getBoundingClientRect(), b = row.getBoundingClientRect();
      row.scrollBy({ left: a.left + a.width / 2 - b.left - b.width / 2, behavior: calm ? 'auto' : 'smooth' });
      if (focus) t.focus({ preventScroll: true });
    };
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function (e) { e.preventDefault(); pick(t); });
      t.addEventListener('keydown', function (e) {
        var n = tabs.length, to = { ArrowRight: rtl ? i - 1 : i + 1, ArrowLeft: rtl ? i + 1 : i - 1, Home: 0, End: n - 1, ' ': i }[e.key];
        if (to === undefined) return;
        e.preventDefault(); pick(tabs[(to + n) % n], true);
      });
    });
    pick(tabs[0], false, true);
  }
  // ٣) مقطع الواجهة: الصورة أولًا، والمقطع بعد اكتمال الصفحة. من طلب «تقليل الحركة» أو «توفير البيانات» يبدأ موقوفًا، والزر يشغّله
  var clip = $('video[data-br-clip]'), play = $('.br-play');
  if (clip && play && 'IntersectionObserver' in window) {
    var net = navigator.connection, want = !(window.matchMedia('(prefers-reduced-motion: reduce)').matches || (net && net.saveData)), seen = false;
    var ui = function (on) { play.hidden = false; play.setAttribute('aria-label', play.getAttribute(on ? 'data-on' : 'data-off')); play.classList.toggle('is-paused', !on); };
    var go = function () {
      if (!clip.getAttribute('src')) clip.src = clip.getAttribute(window.matchMedia('(max-width: 999px)').matches ? 'data-br-clip-sm' : 'data-br-clip');
      clip.muted = true; var p = clip.play(); if (p && p.catch) p.catch(function () { if (clip.paused && seen) { want = false; ui(false); } });
    };
    var start = function () {
      clip.addEventListener('playing', function () { clip.classList.add('on'); ui(true); });
      new IntersectionObserver(function (es) { es.forEach(function (e) { seen = e.isIntersecting; if (seen && want) go(); else if (!seen && !clip.paused) clip.pause(); }); }).observe(clip);
      play.addEventListener('click', function () { want = !want; if (want) go(); else { clip.pause(); ui(false); } });
      ui(want);
    };
    if (document.readyState === 'complete') start(); else window.addEventListener('load', start, { once: true });
  }
  // ٤) يتحرك مرة واحدة عند ظهوره: أشرطة القيم والتذاكر
  if (root.classList.contains('js-motion')) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }); }, { threshold: .25 });
    $$('.vals :is(li, dl > div), .br-tix li').forEach(function (el) { el.classList.add('wait'); io.observe(el); });
  }
  // الواجهة: الأسهم تنزاح شوي مع المؤشر، والأقرب أكثر
  var scene = $('.br-arrows');
  if (scene && root.classList.contains('js-motion') && window.matchMedia('(hover: hover) and (min-width: 1000px)').matches) {
    var parts = $$('.br-pc', scene), raf = 0;
    $('.br-hero').addEventListener('pointermove', function (e) {
      if (raf) return;
      raf = requestAnimationFrame(function () { raf = 0; var x = e.clientX / window.innerWidth - .5, y = e.clientY / window.innerHeight - .5; parts.forEach(function (p, i) { p.style.translate = (x * -9 * (i + 1)).toFixed(1) + 'px ' + (y * -5 * (i + 1)).toFixed(1) + 'px'; }); });
    });
  }
  // ٥) لوح الانتقال للصفحة الداخلة بس (تنسيقه في brand.css تحت html.vt-in)، فالصفحة الطالعة تنصوّر بدونه
  window.addEventListener('pageswap', function () { root.classList.remove('vt-in'); });
})();
