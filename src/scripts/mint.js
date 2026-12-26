// شكل «النقش»: قائمة الجوال، ونقاط الورقة، والقلب، والميدالية، وقسائم اللقاءات. التمرير عادي ما نلمسه.
(function () {
  var root = document.documentElement, $ = function (q, el) { return (el || document).querySelector(q); }, $$ = function (q, el) { return Array.prototype.slice.call((el || document).querySelectorAll(q)); };
  var move = root.classList.contains('js-motion');
  // ١) القائمة
  var top = $('[data-mt-top]'), btn = $('.mt-menu'), nav = document.getElementById('mt-nav');
  if (btn && nav) {
    btn.hidden = false;
    var set = function (on, back) {
      if (on) root.style.setProperty('--mt-navtop', top.getBoundingClientRect().bottom + 'px');
      root.classList.toggle('mt-open', on); btn.setAttribute('aria-expanded', String(on));
      $$('#main, .foot, .draft').forEach(function (e) { e.inert = on; });
      if (on) { var f = $('a', nav); if (f) f.focus({ preventScroll: true }); } else if (back) btn.focus();
    };
    btn.addEventListener('click', function () { set(!root.classList.contains('mt-open')); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && root.classList.contains('mt-open')) set(false, true); });
    var wide = window.matchMedia('(min-width: 1081px)'); if (wide.addEventListener) wide.addEventListener('change', function () { set(false); });
  }
  // صف العضويات على الجوال: البطاقة اللي يوصلها التركيز بلوحة المفاتيح تبان كاملة
  var row = $('.mt-cert');
  if (row) row.addEventListener('focusin', function (e) { if (row.scrollWidth > row.clientWidth) e.target.parentNode.scrollIntoView({ inline: 'start', block: 'nearest' }); });
  var issue = $('[data-mt-issue]'); if (!issue) return;
  // ٢) نقاط الورقة: كل نقطة تفتح بطاقتها، ووحدة بس مفتوحة
  var pts = $$('.mt-pt', issue), facts = $$('.mt-fact', issue);
  var open = function (i) { pts.forEach(function (p, k) { p.setAttribute('aria-expanded', String(k === i)); facts[k].hidden = k !== i; }); };
  pts.forEach(function (p, i) { p.addEventListener('click', function () { open(p.getAttribute('aria-expanded') === 'true' ? -1 : i); }); });
  issue.addEventListener('keydown', function (e) { if (e.key !== 'Escape') return; var i = pts.findIndex(function (p) { return p.getAttribute('aria-expanded') === 'true'; }); if (i >= 0) { open(-1); pts[i].focus(); } });
  document.addEventListener('pointerdown', function (e) { if (!e.target.closest('.mt-pts')) open(-1); });
  // ٣) القلب: خانة اختيار عادية، فتشتغل بلا جافاسكربت. هنا الرفعة لقدام ومفتاح Enter
  var flip = $('.mt-flip', issue);
  flip.addEventListener('change', function () { open(-1); issue.classList.add('flipped'); });
  flip.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); flip.click(); } });
  // العلامة المائية: تبان في دائرة ضوء مع المؤشر. وعلى الجوال تطلع مرة وتروح
  var wm = $('.mt-wm', issue), paper = wm && wm.parentNode, raf = 0;
  if (wm && move) {
    if (window.matchMedia('(hover: hover) and (min-width: 900px)').matches) {
      paper.parentNode.addEventListener('pointermove', function (e) {
        if (raf) return;
        raf = requestAnimationFrame(function () { raf = 0; var r = wm.getBoundingClientRect(); wm.style.setProperty('--lx', (e.clientX - r.left) + 'px'); wm.style.setProperty('--ly', (e.clientY - r.top) + 'px'); wm.classList.add('lit'); });
      });
      paper.parentNode.addEventListener('pointerleave', function () { wm.classList.remove('lit'); });
    } else wm.classList.add('pass');
  }
  // القسيمة والأوراق والعدد: تدخل مرة لما تنشاف
  if (move) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }); }, { threshold: .18 });
    var wideRow = window.innerWidth > 699; // على الجوال البطاقات صف يُسحب، فتدخل كلها مع بعض
    $$(wideRow ? '.mt-cps, .mt-cert > li, .mt-nl' : '.mt-cps, .mt-cert, .mt-nl').forEach(function (el) { if (el.getBoundingClientRect().top < window.innerHeight) return; el.classList.add('wait'); el.style.setProperty('--d', el.tagName === 'LI' ? [].indexOf.call(el.parentNode.children, el) : 0); io.observe(el); });
  }
  // ٤) الكعوب: ضغط وأسهم لوحة المفاتيح، ومكان القسيمة ثابت
  var stubs = $('[data-mt-stubs]');
  if (stubs) {
    var tabs = $$('[role="tab"]', stubs), cards = $$('.mt-cp');
    var pick = function (t, focus) {
      tabs.forEach(function (x) { var on = x === t; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1; });
      cards.forEach(function (c) { var on = c.id === t.getAttribute('aria-controls'); c.hidden = !on; c.classList.toggle('in', on && move); });
      if (focus) t.focus();
    };
    stubs.addEventListener('click', function (e) { var t = e.target.closest('[role="tab"]'); if (t) pick(t); });
    stubs.addEventListener('keydown', function (e) {
      var i = tabs.indexOf(document.activeElement), n = tabs.length, rtl = getComputedStyle(stubs).direction === 'rtl';
      var to = { ArrowRight: rtl ? i - 1 : i + 1, ArrowLeft: rtl ? i + 1 : i - 1, Home: 0, End: n - 1 }[e.key];
      if (i < 0 || to === undefined) return;
      e.preventDefault(); pick(tabs[(to + n) % n], true);
    });
  }
})();
