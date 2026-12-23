// حركة الشكل الرابع «فخم» (luxe): تمرير ناعم بثقل خفيف (Lenis، للكمبيوتر بالماوس فقط)، والمشاهد تتبدّل خلف العنوان مع التمرير،
// وكلمات «عن النادي» تضيء مع القراءة، والشريط يمشي مع التمرير (بيد الزائر، بلا تكرار تلقائي). القائمة تغطي الشاشة.
// من طلب «تقليل الحركة» ما يشتغل له إلا القائمة: الصفحة تظهر كاملة وثابتة (luxe.css).
(function () {
  var root = document.documentElement;
  if (!root.classList.contains('look-luxe')) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(pointer: fine)').matches;
  var head = document.querySelector('[data-lx-head]');
  var draft = document.querySelector('.site > .draft');
  if (draft) root.style.setProperty('--lx-draft', draft.offsetHeight + 'px');

  // ---------- القائمة ----------
  var btn = head && head.querySelector('.lx-menu'), nav = document.getElementById('lx-nav'), lenis = null;
  function setMenu(open) {
    if (!btn || !nav) return;
    nav.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    root.classList.toggle('lx-locked', open);
    head.classList.toggle('solid', open || window.scrollY > 40);
    if (lenis) open ? lenis.stop() : lenis.start();
    if (open) { var f = nav.querySelector('a'); if (f) f.focus(); } else btn.focus();
  }
  if (btn && nav) {
    btn.addEventListener('click', function () { setMenu(nav.hidden); });
    document.addEventListener('keydown', function (e) {
      if (nav.hidden) return;
      if (e.key === 'Escape') { setMenu(false); return; }
      if (e.key === 'Tab') { // حبس التركيز داخل القائمة وزرها
        var items = [btn].concat([].slice.call(nav.querySelectorAll('a')));
        var i = items.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); items[items.length - 1].focus(); }
        else if (!e.shiftKey && i === items.length - 1) { e.preventDefault(); items[0].focus(); }
      }
    });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) root.classList.remove('lx-locked'); });
  }

  if (reduce) return;
  root.classList.add('lx-js');

  // ---------- التمرير الناعم ----------
  if (fine && window.Lenis) {
    try {
      lenis = new window.Lenis({ lerp: 0.085, wheelMultiplier: 0.95, smoothWheel: true, anchors: true });
      var raf = function (t) { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    } catch (e) { lenis = null; }
  }

  // ---------- الفيديو ----------
  var vid = document.querySelector('[data-lx-video]');
  if (vid) {
    var small = window.matchMedia('(max-width: 700px)').matches;
    var conn = navigator.connection;
    if (!(conn && (conn.saveData || /2g/.test(conn.effectiveType || '')))) {
      vid.src = small ? vid.getAttribute('data-src-sm') : vid.getAttribute('data-src');
      vid.addEventListener('playing', function () { vid.classList.add('on'); }, { once: true });
      var p = vid.play(); if (p && p.catch) p.catch(function () {});
    }
  }

  // ---------- المشاهد والكلمات والشريط ----------
  var story = document.querySelector('[data-lx-story]');
  var layers = story ? [].slice.call(story.querySelectorAll('[data-lx-scene]')) : [];
  var caps = story ? [].slice.call(story.querySelectorAll('[data-lx-cap]')) : [];
  var rail = story && story.querySelector('[data-lx-rail]');
  var words = document.querySelector('[data-lx-words]');
  // الكلمات تتقسّم هنا وقت التشغيل (مو في الصفحة) عشان الترجمة الإنجليزية تلقى النص كامل
  if (words && root.lang === 'ar' && !words.querySelector('span')) {
    var txt = words.textContent.trim();
    words.setAttribute('aria-label', txt);
    words.innerHTML = '';
    txt.split(/\s+/).forEach(function (w, i, a) { var s = document.createElement('span'); s.setAttribute('aria-hidden', 'true'); s.textContent = w; words.appendChild(s); if (i < a.length - 1) words.appendChild(document.createTextNode(' ')); });
  }
  var wspans = words ? [].slice.call(words.querySelectorAll('span')) : [];
  var band = document.querySelector('[data-lx-band]');
  var cur = -1, lit = -1, ticking = false;
  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };

  function frame() {
    ticking = false;
    var vh = window.innerHeight || 1, y = window.scrollY;
    if (head && !root.classList.contains('lx-locked')) head.classList.toggle('solid', story ? story.getBoundingClientRect().bottom < vh * 0.15 : y > 40);
    if (story && layers.length) {
      var r = story.getBoundingClientRect(), span = r.height - vh;
      var p = clamp(-r.top / (span || 1));
      var n = layers.length, idx = Math.min(n - 1, Math.floor(p * n));
      if (idx !== cur) {
        layers.forEach(function (l, i) { l.classList.toggle('on', i === idx); });
        caps.forEach(function (c, i) { c.classList.toggle('on', i === idx); });
        cur = idx;
      }
      var local = p * n - idx; // تكبير خفيف للمشهد الحالي وهو يمر
      layers[idx].style.setProperty('--lx-s', (1.1 - local * 0.06).toFixed(4));
      if (rail) rail.style.setProperty('--lx-p', p.toFixed(4));
    }
    if (words && wspans.length) {
      var wr = words.getBoundingClientRect();
      var q = clamp((vh * 0.85 - wr.top) / (wr.height + vh * 0.35));
      var k = Math.round(q * wspans.length);
      if (k !== lit) { wspans.forEach(function (s, i) { s.classList.toggle('on', i < k); }); lit = k; }
    }
    if (band) {
      var br = band.getBoundingClientRect();
      var bp = clamp((vh - br.top) / (vh + br.height));
      band.style.setProperty('--lx-x', (bp * band.scrollWidth * 0.33).toFixed(1) + 'px');
    }
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  frame();

  // ---------- ظهور العناصر ----------
  var rv = [].slice.call(document.querySelectorAll('[data-lx-rv]'));
  if ('IntersectionObserver' in window) {
    rv.forEach(function (el) {
      var sib = el.parentElement ? [].indexOf.call(el.parentElement.children, el) : 0;
      el.style.setProperty('--d', String(sib % 6));
    });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    rv.forEach(function (el) { io.observe(el); });
  } else rv.forEach(function (el) { el.classList.add('in'); });
})();
