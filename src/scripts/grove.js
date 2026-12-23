// الشكل السابع «البستان»: قائمة الجوال، والشمس مع التمرير، واهتزاز الشجرة مرة وحدة، وبطاقة اللقاء في الواجهة.
// التمرير طبيعي بالكامل. مع «تقليل الحركة» البستان كامل من البداية، والبطاقة تشتغل عادي بلا اهتزاز.
(function () {
  var root = document.documentElement, all = function (el, s) { return Array.prototype.slice.call(el.querySelectorAll(s)); };
  // ===== قائمة الجوال =====
  var top = document.querySelector('[data-gv-top]'), btn = top && top.querySelector('.gv-menu'), nav = document.getElementById('gv-nav');
  if (btn && nav) {
    btn.hidden = false;
    var toggle = function (on, back) {
      if (on) root.style.setProperty('--gv-navtop', top.getBoundingClientRect().bottom + 'px');
      root.classList.toggle('gv-open', on); btn.setAttribute('aria-expanded', String(on));
      if (on) { var f = nav.querySelector('a'); if (f) f.focus({ preventScroll: true }); } else if (back) btn.focus();
    };
    btn.addEventListener('click', function () { toggle(!root.classList.contains('gv-open')); });
    document.addEventListener('keydown', function (e) {
      if (!root.classList.contains('gv-open')) return;
      if (e.key === 'Escape') toggle(false, true);
      if (e.key !== 'Tab') return;
      var ls = all(nav, 'a'), last = ls[ls.length - 1], at = document.activeElement;
      if (!e.shiftKey && at === last) { e.preventDefault(); btn.focus(); }
      else if (e.shiftKey && at === btn) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && at === btn) { e.preventDefault(); ls[0].focus(); }
    });
    var wide = window.matchMedia('(min-width: 1101px)');
    if (wide.addEventListener) wide.addEventListener('change', function () { toggle(false); });
  }

  var home = document.querySelector('[data-gv-home]'); if (!home) return;
  var moving = root.classList.contains('js-motion');

  // ===== الشمس: تطلع من يمين وتغيب شمال، بتحويل واحد =====
  var sun = home.querySelector('[data-gv-sun]'), nur = home.querySelector('.gv-nur'), end = 1, vw = 0, vh = 0, q = 0;
  var measure = function () { vw = home.clientWidth; vh = window.innerHeight; end = Math.max(1, nur.getBoundingClientRect().bottom + window.scrollY - vh * .5); paint(); };
  var paint = function () {
    q = 0;
    var p = Math.max(0, Math.min(1, window.scrollY / end)), flip = getDir ? 1 : -1;
    var x = flip * (.5 - p) * .8 * vw, y = -Math.sin(Math.PI * (.22 + p * .66)) * vh * .3;
    sun.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
  };
  var getDir = getComputedStyle(home).direction === 'rtl';
  if (sun && nur && moving) {
    measure();
    window.addEventListener('scroll', function () { if (!q) q = requestAnimationFrame(paint); }, { passive: true });
    window.addEventListener('resize', measure);
    window.addEventListener('load', measure);
  }

  // ===== اهتزاز مرة وحدة =====
  function shake(el) {
    if (!moving || el.classList.contains('gv-shake')) return;
    el.classList.add('gv-shake');
    setTimeout(function () { el.classList.remove('gv-shake'); }, 900);
  }
  all(home, '[data-gv-shake]').forEach(function (s) {
    s.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') shake(s); });
    s.addEventListener('click', function () { shake(s); });
  });

  // ===== الواجهة: الشجرة تفتح بطاقة لقائها مكان بطاقة المجموع =====
  var chip = home.querySelector('[data-gv-chip]'), key = chip && chip.querySelector('[data-gv-key]'), trees = all(home, '[data-gv-t]'), card = null, on = -1;
  function show(i) {
    if (i === on) return; on = i;
    trees.forEach(function (t, k) { t.classList.toggle('on', k === i); });
    if (card) card.remove(); card = null; key.hidden = i >= 0;
    if (i < 0) return;
    var tag = home.querySelector('#gv-m' + i + ' .gv-tag');
    card = tag.cloneNode(true); card.className = 'gv-card';
    all(card, '[id]').forEach(function (e) { e.removeAttribute('id'); });
    all(card, '[aria-describedby]').forEach(function (e) { e.removeAttribute('aria-describedby'); });
    var h = card.querySelector('h3'), p = document.createElement('p'); p.className = 'gv-ti'; p.textContent = h.textContent; h.replaceWith(p);
    chip.appendChild(card);
  }
  if (chip) {
    trees.forEach(function (t, i) {
      t.addEventListener('click', function () { shake(t); show(i); });
      t.addEventListener('focus', function () { show(i); });
      t.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { shake(t); show(i); } });
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') show(-1); });
    document.addEventListener('click', function (e) { if (on >= 0 && !e.target.closest('[data-gv-t],[data-gv-chip]')) show(-1); });
  }

  // ===== صف الأشجار على الجوال: الأسهم تنقل شجرة شجرة =====
  var row = home.querySelector('[data-gv-row]');
  if (row) row.addEventListener('keydown', function (e) {
    if (e.target !== row || !/^Arrow(Left|Right)$/.test(e.key) || row.scrollWidth <= row.clientWidth + 4) return;
    e.preventDefault();
    row.scrollBy({ left: (e.key === 'ArrowLeft' ? -1 : 1) * row.firstElementChild.getBoundingClientRect().width, behavior: moving ? 'smooth' : 'auto' });
  });
})();
