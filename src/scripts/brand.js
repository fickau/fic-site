// شكل «الهوية»: قائمة الجوال، وسهم اللقاء يبدّل البطاقة (ضغط وأسهم لوحة المفاتيح)، والأرقام تنرسم مرة لما تنشاف، وانتقال الصفحات.
// التمرير عادي ما نلمسه. وبلا جافاسكربت كل شي ظاهر بشكله الأخير.
(function () {
  var root = document.documentElement, $ = function (q, el) { return (el || document).querySelector(q); }, $$ = function (q, el) { return Array.prototype.slice.call((el || document).querySelectorAll(q)); };
  // ١) القائمة
  var btn = $('.br-menu'), nav = document.getElementById('br-nav');
  if (btn && nav) {
    btn.hidden = false;
    var set = function (on, back) {
      root.classList.toggle('br-open', on); btn.setAttribute('aria-expanded', String(on));
      $$('#main, .foot, .draft').forEach(function (e) { e.inert = on; });
      if (on) { var f = $('a', nav); if (f) f.focus({ preventScroll: true }); } else if (back) btn.focus();
    };
    btn.addEventListener('click', function () { set(!root.classList.contains('br-open')); });
    document.addEventListener('click', function (e) { if (root.classList.contains('br-open') && !nav.contains(e.target) && !btn.contains(e.target)) set(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && root.classList.contains('br-open')) set(false, true); });
    var wide = window.matchMedia('(min-width: 1000px)'); if (wide.addEventListener) wide.addEventListener('change', function () { set(false); });
  }
  // ٢) اللقاءات
  var bars = $('[data-br-bars]');
  if (bars) {
    var tabs = $$('[role="tab"]', bars), cards = $$('.br-card');
    var pick = function (t, focus) {
      tabs.forEach(function (x) { var on = x === t; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1; });
      cards.forEach(function (c) { var on = c.id === t.getAttribute('aria-controls'); c.hidden = !on; c.classList.toggle('in', on); });
      if (focus) t.focus();
    };
    bars.addEventListener('click', function (e) { var t = e.target.closest('[role="tab"]'); if (t) pick(t); });
    bars.addEventListener('keydown', function (e) {
      var seen = tabs.filter(function (t) { return t.offsetWidth; }), i = seen.indexOf(document.activeElement), rtl = getComputedStyle(bars).direction === 'rtl', n = seen.length;
      var to = { ArrowRight: rtl ? i - 1 : i + 1, ArrowLeft: rtl ? i + 1 : i - 1, Home: 0, End: n - 1 }[e.key];
      if (i < 0 || to === undefined) return;
      e.preventDefault(); pick(seen[(to + n) % n], true);
    });
  }
  // ٣) ينرسم مرة لما ينشاف
  if (root.classList.contains('js-motion')) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }); }, { threshold: .25 });
    $$('[data-br-bars], .br-f, .br-tix li').forEach(function (el) { el.classList.add('wait'); io.observe(el); });
  }
  // الواجهة: الأسهم تنزاح شوي مع المؤشر، والأقرب أكثر
  var scene = $('.br-scene');
  if (scene && root.classList.contains('js-motion') && window.matchMedia('(hover: hover) and (min-width: 1000px)').matches) {
    var parts = $$('.br-pc', scene), raf = 0;
    scene.parentNode.addEventListener('pointermove', function (e) {
      if (raf) return;
      raf = requestAnimationFrame(function () { raf = 0; var x = e.clientX / window.innerWidth - .5, y = e.clientY / window.innerHeight - .5; parts.forEach(function (p, i) { p.style.translate = (x * -9 * (i + 1)).toFixed(1) + 'px ' + (y * -5 * (i + 1)).toFixed(1) + 'px'; }); });
    });
  }
  // ٤) انتقال الصفحات: لوح برأس سهم يمر فوق الصفحة، والصفحة تتبدّل تحته
  window.addEventListener('pagereveal', function (e) {
    if (!e.viewTransition || !root.classList.contains('js-motion')) return;
    root.classList.add('br-vt'); var off = function () { root.classList.remove('br-vt'); }; e.viewTransition.finished.then(off, off);
  });
})();
