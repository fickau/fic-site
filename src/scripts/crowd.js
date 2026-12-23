// شكل «الحشد» (src/components/HomeCrowd.astro): قائمة الجوال، مؤشر التقدم، ومشي المجسمات بين الأقسام.
// مجموعة واحدة من المجسمات تسكن داخل القسم الظاهر. لما يوصل الزائر لقسم جديد تنتقل له وتمشي لأماكنها فيه (transform بس، بلا تحكم بالتمرير).
// الأماكن مرسومة أصلًا في الصفحة، فبدون هذا الملف أو مع «تقليل الحركة» كل قسم يعرض تشكيله ثابتًا.
(function () {
  var root = document.documentElement;
  var each = function (l, f) { Array.prototype.forEach.call(l, f); };

  // ١) قائمة الجوال
  var bar = document.querySelector('[data-cr-top]'), btn = bar && bar.querySelector('.cr-menu'), nav = document.getElementById('cr-nav');
  if (btn && nav) {
    btn.hidden = false;
    var set = function (on) {
      root.classList.toggle('cr-open', on); btn.setAttribute('aria-expanded', String(on));
      if (on) nav.style.setProperty('--top', bar.getBoundingClientRect().bottom + 'px');
      each(document.querySelectorAll('#main, .foot, .draft'), function (el) { el.inert = on; });
    };
    btn.addEventListener('click', function () { set(!root.classList.contains('cr-open')); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && root.classList.contains('cr-open')) { set(false); btn.focus(); } });
    var mq = window.matchMedia('(max-width: 1180px)');
    if (mq.addEventListener) mq.addEventListener('change', function () { set(false); });
  }

  // ٢) مؤشر التقدم: مجسم يقوم مع كل قسم في الرئيسية، ومع كل ثُمن من باقي الصفحات
  var home = document.querySelector('[data-cr-home]');
  var dots = bar ? bar.querySelectorAll('.cr-prog svg') : [], marks = home ? home.querySelectorAll('[data-cr-mark]') : [];
  var past = false, lit = -1;
  function progress() {
    var y = window.scrollY, vh = window.innerHeight, max = root.scrollHeight - vh, n = 0;
    if (home) each(marks, function (m) { if (m.getBoundingClientRect().top <= vh * 0.6) n++; });
    else n = max < 40 ? dots.length : Math.max(1, Math.ceil((y / max) * dots.length));
    if (max > 0 && y >= max - 4) n = dots.length;
    if (n !== lit) { lit = n; each(dots, function (d, i) { d.classList.toggle('on', i < n); }); }
    if (bar) { var p = y > 60; if (p !== past) { past = p; root.classList.toggle('cr-past', p); } }
  }

  // ٣) المشي
  var walk = null;
  if (home && !window.matchMedia('(prefers-reduced-motion: reduce)').matches && home.animate && 'translate' in root.style) walk = crowd();

  // ٤) الكراسي تنكشف من بداية الصف
  if (home && root.classList.contains('js-motion')) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting || e.boundingClientRect.top < 0) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -12% 0px' });
    each(home.querySelectorAll('[data-cr-hall]'), function (h) { h.classList.add('wait'); io.observe(h); });
  }

  var tick = false;
  function onScroll() { if (tick) return; tick = true; requestAnimationFrame(function () { tick = false; progress(); if (walk) walk(); }); }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  progress();

  function crowd() {
    var BASE = 2, NS = 'http://www.w3.org/2000/svg', KINDS = ['std', 'alm', 'exp'];
    var gos = Array.prototype.slice.call(home.querySelectorAll('[data-cr-go]'));
    var boxOf = function (k) { return home.querySelector('[data-cr-box="' + (/^v\d/.test(k) ? 'vals' : k) + '"]'); };
    var layer = document.createElement('div'); layer.className = 'cr-live'; layer.setAttribute('aria-hidden', 'true');
    var figs = [], cur = null, box = null;

    // أماكن تشكيل داخل صندوقه بالبكسل، مرتبة: المسار ثم من اليسار لليمين، فكل مجسم يمشي أقصر طريق
    function spots(key) {
      var b = boxOf(key).getBoundingClientRect(), by = { std: [], alm: [], exp: [] };
      each(home.querySelectorAll('[data-cr-set="' + key + '"]'), function (s) {
        var r = s.getBoundingClientRect(), v = s.viewBox.baseVal; if (!r.width) return;
        var z = Math.min(r.width / v.width, r.height / v.height), ox = r.left - b.left + (r.width - v.width * z) / 2, oy = r.top - b.top + (r.height - v.height * z) / 2;
        each(s.querySelectorAll('.m use'), function (u) {
          var m = u.getAttribute('transform').match(/translate\(([-\d.]+) ([-\d.]+)\).*scale\(([\d.]+)\)/);
          by[u.getAttribute('class')].push({ x: ox + m[1] * z, y: oy + m[2] * z, s: (m[3] * z) / BASE });
        });
      });
      return KINDS.reduce(function (a, k) { return a.concat(by[k].sort(function (p, q) { return p.x - q.x || p.y - q.y; }).map(function (p) { p.k = k; return p; })); }, []);
    }
    var pos = function (p) { return p.x.toFixed(1) + 'px ' + p.y.toFixed(1) + 'px'; };
    function put(f, p) { f.p = p; f.el.style.translate = pos(p); f.el.style.scale = p.s.toFixed(3); f.el.style.zIndex = Math.round(p.y); }
    function place(key) { var t = spots(key); figs.forEach(function (f, i) { f.el.getAnimations().forEach(function (a) { a.cancel(); }); if (t[i]) put(f, t[i]); }); }

    function go(key) {
      var nb = boxOf(key), or = box.getBoundingClientRect(), nr = nb.getBoundingClientRect(), vh = window.innerHeight, w = nr.width;
      var same = nb === box, far = !same && (or.bottom < -vh * 0.25 || or.top > vh * 1.25);
      var from = figs.map(function (f) {
        var c = getComputedStyle(f.el), t = c.translate.split(' ');
        return { x: parseFloat(t[0]) + or.left - nr.left, y: parseFloat(t[1] || 0) + or.top - nr.top, s: parseFloat(c.scale), r: c.rotate };
      });
      var to = spots(key);
      figs.forEach(function (f) { f.el.getAnimations().forEach(function (a) { a.cancel(); }); });
      if (!same) nb.appendChild(layer);
      box = nb; cur = key;
      figs.forEach(function (f, i) {
        var a = from[i], p = to[i]; if (!p) return;
        // القسم السابق بعيد (بينهم كلمة ولي العهد أو الصور): يدخلون من الجنب بدل ما يمرون فوقها
        if (far) { var side = p.x < w / 2 ? -1 : 1; a = { x: (side < 0 ? 0 : window.innerWidth) - nr.left + side * (60 + f.j * 240), y: p.y, s: p.s }; }
        var d = Math.hypot(p.x - a.x, p.y - a.y), lean = Math.min(9, 3 + d / 60) * (p.x < a.x ? -1 : 1);
        put(f, p);
        var o = { duration: Math.min(1500, 620 + d * 0.75), delay: f.j * (same ? 260 : 380), easing: 'cubic-bezier(.45, .05, .15, 1)', fill: 'backwards' };
        f.el.animate([{ translate: pos(a), scale: a.s }, { translate: pos(p), scale: p.s }], o);
        // على الجوال ثلث المجسمات بس يتمايل وهو يمشي، عشان تبقى الحركة ناعمة
        if (window.innerWidth <= 760 && i % 3) return;
        f.el.animate([{ rotate: '0deg' }, { rotate: lean + 'deg' }, { rotate: -lean * 0.5 + 'deg' }, { rotate: lean * 0.7 + 'deg' }, { rotate: -lean * 0.3 + 'deg' }, { rotate: '0deg' }], { duration: o.duration, delay: o.delay, easing: 'linear' });
      });
    }

    function want() {
      // على الجوال الشكل فوق نص القيمة، فيبدأ المشي أبكر
      var vh = window.innerHeight, sm = window.innerWidth <= 760, k = gos[0];
      gos.forEach(function (g) { var v = /^v/.test(g.getAttribute('data-cr-go')); if (g.getBoundingClientRect().top <= vh * (sm ? (v ? 0.92 : 0.7) : 0.6)) k = g; });
      return k.getAttribute('data-cr-go');
    }

    // البداية
    cur = want(); box = boxOf(cur);
    var first = spots(cur), total = first.length; if (!total) return null;
    first.forEach(function (p, i) {
      var s = document.createElementNS(NS, 'svg'), u = document.createElementNS(NS, 'use');
      s.setAttribute('viewBox', '-13 -41 26 41'); s.setAttribute('class', 'cr-f ' + p.k); u.setAttribute('href', '#cr-g'); s.appendChild(u); layer.appendChild(s);
      var f = { el: s, j: ((i * 61) % total) / total }; figs.push(f); put(f, p);
    });
    box.appendChild(layer); root.classList.add('cr-on');
    if (cur === 'hero' && window.scrollY < 200) {
      var mid = box.getBoundingClientRect().width / 2;
      figs.forEach(function (f) {
        var t = 200 + (Math.abs(f.p.x - mid) / mid) * 420 + f.j * 160, h = 90 * f.p.s;
        f.el.animate([{ translate: f.p.x + 'px ' + (f.p.y + h + 40) + 'px', opacity: 0 }, { opacity: 1, offset: 0.3 }, { translate: f.p.x + 'px ' + (f.p.y - h * 0.16) + 'px', offset: 0.72 }, { translate: pos(f.p), opacity: 1 }], { duration: 760, delay: t, easing: 'cubic-bezier(.2, .7, .3, 1)', fill: 'backwards' });
      });
    }

    // المؤشر: القريب يميل له. والضغط في أي مكان يطلق موجة وحدة.
    var near = [], mv = null;
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) home.addEventListener('pointermove', function (e) {
      if (mv) { mv = e; return; } mv = e;
      requestAnimationFrame(function () {
        var b = box.getBoundingClientRect(), x = mv.clientX - b.left, y = mv.clientY - b.top, now = []; mv = null;
        if (y > -200 && y < b.height + 200) figs.forEach(function (f) {
          var dx = x - f.p.x, dy = y - (f.p.y - 40 * f.p.s), d = Math.hypot(dx, dy); if (d > 170) return;
          now.push(f); f.el.style.rotate = ((dx / 170) * (1 - d / 170) * 46).toFixed(1) + 'deg';
        });
        near.forEach(function (f) { if (now.indexOf(f) < 0) f.el.style.rotate = ''; }); near = now;
      });
    }, { passive: true });
    home.addEventListener('click', function (e) {
      if (e.target.closest('a, button')) return;
      var b = box.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
      if (y < -80 || y > b.height + 80) return;
      figs.forEach(function (f) {
        if (f.el.getAnimations().length) return;
        var d = Math.hypot(f.p.x - x, f.p.y - y);
        f.el.animate([{ translate: pos(f.p) }, { translate: f.p.x + 'px ' + (f.p.y - 34 * f.p.s) + 'px', easing: 'ease-in' }, { translate: pos(f.p) }], { duration: 420, delay: d * 0.9, easing: 'ease-out' });
      });
    });

    var rs = 0, lastW = window.innerWidth;
    window.addEventListener('resize', function () { if (window.innerWidth === lastW) return; lastW = window.innerWidth; clearTimeout(rs); rs = setTimeout(function () { place(cur); }, 120); });
    window.addEventListener('load', function () { if (cur !== 'hero') place(cur); });
    return function () { var k = want(); if (k !== cur) go(k); };
  }
})();
