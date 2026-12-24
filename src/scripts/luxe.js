// حركة الشكل الرابع «فخم» (luxe): تمرير ناعم بثقل خفيف (Lenis، للكمبيوتر بالماوس فقط)،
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
  // الصفحات بلا واجهة داكنة: الرأس داكن من أول
  var darkTop = !!document.querySelector('.lx-hero, .lx-ahero');
  if (head && !darkTop) head.classList.add('solid', 'keep');
  // الرأس ينزل تحت شريط «نسخة أولية» لين يعدّيه الزائر
  var dh = draft ? draft.offsetHeight : 0;
  // الرأس الأبيض مع القائمة الأفقية: في الرئيسية بعد الفيديو وكلمة ولي العهد، وفي غيرها بعد الواجهة الداكنة
  var mark = document.querySelector('.ldr') || document.querySelector('.lx-hero, .lx-ahero');
  var hero = document.querySelector('.lx-hero, .lx-ahero');
  var tone = function () { return document.querySelector('.site').getAttribute('data-tone') || ''; };
  var past = function () {
    if (!head) return;
    head.classList.toggle('past', window.scrollY > dh);
    if (!root.classList.contains('lx-locked')) head.classList.toggle('solid', hero ? /light|paper/.test(tone()) || hero.getBoundingClientRect().bottom < window.innerHeight * 0.15 : true); // وفوق الفاتح يغمق على طول
    var white = !mark || mark.getBoundingClientRect().bottom <= head.offsetHeight;
    head.classList.toggle('white', white && (!nav || nav.hidden));
    root.style.setProperty('--lx-headh', head.offsetHeight + 'px');
  };
  window.addEventListener('scroll', past, { passive: true }); window.addEventListener('resize', past);

  // ---------- القائمة ----------
  var btn = head && head.querySelector('.lx-menu'), nav = document.getElementById('lx-nav'), lenis = null;
  past();
  function setMenu(open) {
    if (!btn || !nav) return;
    nav.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    root.classList.toggle('lx-locked', open);
    head.classList.toggle('solid', open || head.classList.contains('keep') || window.scrollY > 40);
    past();
    if (lenis) open ? lenis.stop() : lenis.start();
    if (open) { var f = nav.querySelector('a'); if (f) f.focus(); } else btn.focus();
  }
  if (btn && nav) {
    btn.addEventListener('click', function () { setMenu(nav.hidden); });
    document.addEventListener('keydown', function (e) {
      if (nav.hidden) return;
      if (e.key === 'Escape') { setMenu(false); return; }
      if (e.key === 'Tab') { // حبس التركيز داخل القائمة وزرها
        var items = [btn].concat([].slice.call(nav.querySelectorAll('a, button:not([hidden])')));
        var i = items.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); items[items.length - 1].focus(); }
        else if (!e.shiftKey && i === items.length - 1) { e.preventDefault(); items[0].focus(); }
      }
    });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) root.classList.remove('lx-locked'); });
  }

  // ---------- نافذة الشخص (السيرة الذاتية) ----------
  var dlg = document.querySelector('[data-lx-dlg]');
  if (dlg && dlg.showModal) {
    var pps = [].slice.call(dlg.querySelectorAll('[data-lx-pp]')), num = dlg.querySelector('[data-lx-n]'), tot = dlg.querySelector('[data-lx-t]'), grp = dlg.querySelector('[data-lx-g]'), at = 0, opener = null, wait = false;
    var pad = function (n) { return String(n).padStart(2, '0'); };
    // اللي ينزل داخل النافذة: عمود السيرة على الكمبيوتر، والنافذة كلها على الجوال
    var scroller = function () { var t = pps[at].querySelector('.tx'); return /auto|scroll/.test(getComputedStyle(t).overflowY) ? t : dlg; };
    // التنقل داخل نفس المجموعة (القيادة، أو اللجنة، أو مجلس الخبراء)
    var show = function (i) {
      at = i;
      var g = pps[at].getAttribute('data-group'), same = pps.filter(function (p) { return p.getAttribute('data-group') === g; });
      pps.forEach(function (p, k) { p.hidden = k !== at; p.classList.remove('in'); });
      void pps[at].offsetWidth; pps[at].classList.add('in'); scroller().scrollTop = 0;
      if (num) num.textContent = pad(same.indexOf(pps[at]) + 1);
      if (tot) tot.textContent = pad(same.length);
      if (grp) grp.textContent = g;
      [].forEach.call(dlg.querySelectorAll('[data-lx-go]'), function (b) { b.hidden = same.length < 2; });
    };
    var step = function (d) {
      var g = pps[at].getAttribute('data-group'), same = pps.filter(function (p) { return p.getAttribute('data-group') === g; });
      var j = (same.indexOf(pps[at]) + d + same.length) % same.length;
      dlg.classList.remove('staged'); show(pps.indexOf(same[j]));
    };
    [].forEach.call(document.querySelectorAll('[data-lx-open]'), function (b) {
      var open = function () {
        b.classList.remove('lit'); opener = b; show(+b.getAttribute('data-lx-open'));
        dlg.showModal(); root.classList.add('lx-locked'); if (lenis) lenis.stop();
        var x = dlg.querySelector('[data-lx-close]'); if (x) x.focus();
      };
      b.addEventListener('click', function () {
        if (reduce) { open(); return; }
        // على مراحل: الصورة تتلوّن أول، وبعدها تنفتح النافذة وتطلع السيرة
        if (wait) return; wait = true;
        var big = pps[+b.getAttribute('data-lx-open')].querySelector('.ph img'); if (big) big.loading = 'eager';
        b.classList.add('lit'); dlg.classList.add('staged');
        var im = b.querySelector('.ph img'), anims = im && im.getAnimations ? im.getAnimations().map(function (a) { return a.finished.catch(function () {}); }) : [];
        var rest = function (ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); };
        Promise.all([rest(350), Promise.race([Promise.all(anims), rest(850)])]).then(function () { wait = false; open(); });
      });
    });
    dlg.querySelector('[data-lx-close]').addEventListener('click', function () { dlg.close(); });
    [].forEach.call(dlg.querySelectorAll('[data-lx-go]'), function (b) { b.addEventListener('click', function () { step(+b.getAttribute('data-lx-go')); }); });
    dlg.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') step(1); if (e.key === 'ArrowRight') step(-1);
      var s = scroller(), by = { ArrowDown: 80, ArrowUp: -80, PageDown: s.clientHeight * .85, PageUp: -s.clientHeight * .85, Home: -1e5, End: 1e5 }[e.key];
      if (by) { e.preventDefault(); s.scrollBy({ top: by, behavior: reduce ? 'auto' : 'smooth' }); }
    });
    // المؤشر فوق الصورة: النزول يحرّك السيرة جنبها
    dlg.addEventListener('wheel', function (e) { var s = scroller(); if (s !== dlg && !s.contains(e.target)) s.scrollTop += e.deltaY * (e.deltaMode === 1 ? 16 : 1); }, { passive: true });
    dlg.addEventListener('close', function () { root.classList.remove('lx-locked'); if (lenis) lenis.start(); if (opener) opener.focus(); });
  }

  // ---------- بطاقات قادة الأقسام: تنقلب وتكبر من مكانها ----------
  var fd = document.querySelector('[data-lx-flipd]');
  if (fd) {
    var fc = fd.querySelector('[data-lx-fcard]'), ff = fd.querySelector('[data-lx-ff]'), fb = fd.querySelector('[data-lx-fb]'), from = null, busy = false;
    var DUR = 'transform .85s cubic-bezier(.65,0,.25,1)';
    var toSource = function () {
      var r = from.getBoundingClientRect(), R = fc.getBoundingClientRect();
      var dx = (r.left + r.width / 2) - (R.left + R.width / 2), dy = (r.top + r.height / 2) - (R.top + R.height / 2);
      return 'translate(' + dx + 'px,' + dy + 'px) scale(' + (r.width / R.width) + ',' + (r.height / R.height) + ')';
    };
    var shut = function () {
      if (busy || !fd.open) return;
      if (reduce) { fd.close(); return; }
      busy = true; fc.style.transition = DUR; fc.classList.remove('on'); fc.style.transform = toSource() + ' rotateY(0deg)';
      var done = function () { fc.removeEventListener('transitionend', done); busy = false; fd.close(); };
      fc.addEventListener('transitionend', done);
    };
    [].forEach.call(document.querySelectorAll('[data-lx-flip]'), function (b) {
      b.addEventListener('click', function () {
        from = b; ff.innerHTML = b.innerHTML; fb.innerHTML = b.nextElementSibling.innerHTML;
        fc.style.transition = 'none'; fc.classList.remove('on'); fc.style.transform = '';
        fd.showModal(); root.classList.add('lx-locked'); if (lenis) lenis.stop();
        if (reduce) { fc.classList.add('on'); return; }
        fc.style.transform = toSource() + ' rotateY(0deg)'; void fc.offsetWidth;
        fc.style.transition = DUR; fc.style.transform = 'rotateY(180deg)'; fc.classList.add('on');
      });
    });
    fd.addEventListener('close', function () { root.classList.remove('lx-locked'); if (lenis) lenis.start(); if (from) from.focus(); });
    fd.addEventListener('cancel', function (e) { e.preventDefault(); shut(); });
    fd.querySelector('[data-lx-fclose]').addEventListener('click', shut);
    fd.addEventListener('click', function (e) { if (e.target === fd) shut(); });
  }

  // ---------- ألوان الصفحة تتبدّل مع النزول بتدرّج: اللون يمتزج بين القسمين على مسافة طويلة بدل ما يقلب فجأة ----------
  var site = document.querySelector('.site'), tones = [].slice.call(document.querySelectorAll('[data-lx-tone]'));
  var ldr = document.querySelector('.ldr'); if (ldr && tones.length) { ldr.setAttribute('data-lx-tone', 'deep'); tones.push(ldr); tones.sort(function (x, y) { return x.compareDocumentPosition(y) & 4 ? -1 : 1; }); }
  if (site && tones.length) {
    var probe = document.createElement('i'); probe.style.display = 'none'; site.appendChild(probe);
    var rgb = function (v) { probe.style.color = v; var c = getComputedStyle(probe).color, n = (c.match(/[\d.]+/g) || [0, 0, 0]).map(Number); return /color\(srgb/.test(c) ? n.slice(0, 3).map(function (x) { return x * 255; }) : n.slice(0, 3); };
    var PAL = { dark: rgb('var(--lx-ink)'), deep: rgb('var(--lx-deep)'), light: rgb('var(--mint)'), paper: rgb('color-mix(in srgb, var(--mint) 45%, #fff)') };
    var tTick = false, tops = [], lastTone = '';
    var measureT = function () { tops = tones.map(function (t) { return t.getBoundingClientRect().top + window.scrollY; }); };
    var blend = function () {
      tTick = false;
      var vh = window.innerHeight, line = window.scrollY + vh * 0.62, Z = vh * 0.9, i = 0;
      for (var k = 0; k < tops.length; k++) if (tops[k] <= line) i = k;
      var a = tones[i].getAttribute('data-lx-tone'), c = PAL[a] || PAL.dark, tone = a;
      var nx = tones[i + 1];
      if (nx) { // نقترب من القسم الجاي: نمزج اللونين
        var t = (line - (tops[i + 1] - Z)) / Z;
        if (t > 0) { t = Math.min(1, t); t = t * t * (3 - 2 * t); var b = nx.getAttribute('data-lx-tone'), d = PAL[b] || PAL.dark; c = [0, 1, 2].map(function (j) { return c[j] + (d[j] - c[j]) * t; }); if (t > 0.5) tone = b; }
      }
      var col = 'rgb(' + c.map(Math.round).join(',') + ')';
      site.style.setProperty('--lx-bg', col);
      if (tone !== lastTone) { lastTone = tone; site.setAttribute('data-tone', tone); past(); }
    };
    var onT = function () { if (!tTick) { tTick = true; requestAnimationFrame(blend); } };
    measureT(); blend();
    window.addEventListener('scroll', onT, { passive: true });
    window.addEventListener('resize', function () { measureT(); onT(); });
    window.addEventListener('load', function () { measureT(); onT(); });
    if (window.ResizeObserver) new ResizeObserver(function () { measureT(); onT(); }).observe(document.body);
  }

  // ---------- قصة التأسيس: الخيط الأخضر يمتلي مع النزول ----------
  var thread = document.querySelector('[data-lx-thread]');
  if (thread && !reduce) {
    var tTick = false;
    var tFill = function () {
      tTick = false;
      var r = thread.getBoundingClientRect();
      var p = Math.min(1, Math.max(0, (window.innerHeight * 0.65 - r.top) / r.height));
      thread.style.setProperty('--lx-thread', (p * 100) + '%');
    };
    window.addEventListener('scroll', function () { if (!tTick) { tTick = true; requestAnimationFrame(tFill); } }, { passive: true });
    tFill();
  }

  // ---------- لوحة نقاط تتشكّل أشكال وتبتعد عن المؤشر (مستوحاة من شكل «الحشد») ----------
  // dots(canvas, makers): makers قائمة دوال ترسم كل شكل على لوحة مخفية، والنقاط تمشي لأي شكل بـ to(k)
  function dots(cv, makers, onTo) {
    var ctx = cv.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1), W = 0, H = 0, N = 0, P = [], shapes = [], cur = -1, raf = 0, live = false, mx = -1e4, my = -1e4;
    var css = getComputedStyle(root), CE = (css.getPropertyValue('--emerald') || '#055934').trim(), CP = (css.getPropertyValue('--pastel') || '#D3E6BE').trim(), C2 = (css.getPropertyValue('--citrus') || '#86C242').trim();
    var dark = function () { var t = document.querySelector('.site'); t = t && t.getAttribute('data-tone'); return root.classList.contains('dm') || (t && t !== 'light' && t !== 'paper'); };
    function sample(draw) {
      var o = document.createElement('canvas'), w = Math.max(1, Math.round(W / dpr / 3)), h = Math.max(1, Math.round(H / dpr / 3)); o.width = w; o.height = h;
      var c = o.getContext('2d'); c.fillStyle = '#000'; c.strokeStyle = '#000'; draw(c, w, h);
      var d = c.getImageData(0, 0, w, h).data, pts = [];
      for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 128) pts.push([x * 3 * dpr, y * 3 * dpr]);
      for (var i = pts.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = pts[i]; pts[i] = pts[j]; pts[j] = t; }
      return pts.length ? pts : [[W / 2, H / 2]];
    }
    function size() {
      var r = cv.getBoundingClientRect(); W = Math.round(r.width * dpr); H = Math.round(r.height * dpr); cv.width = W; cv.height = H;
      N = r.width < 500 ? 650 : 1300;
      while (P.length < N) P.push({ x: Math.random() * W, y: Math.random() * H, vx: 0, vy: 0, tx: W / 2, ty: H / 2, c: Math.random() < 0.18 ? 1 : 0 });
      P.length = N; shapes = makers.map(sample);
    }
    function to(k) {
      if (!shapes.length) return; cur = k; var pts = shapes[k];
      for (var i = 0; i < N; i++) { var p = pts[i % pts.length]; P[i].tx = p[0] + (Math.random() - 0.5) * dpr; P[i].ty = p[1] + (Math.random() - 0.5) * dpr; }
      if (onTo) onTo(k); wake();
    }
    function frame() {
      raf = 0; ctx.clearRect(0, 0, W, H); var moving = false, R = 70 * dpr, r2 = R * R, rad = Math.max(1.1, 1.5 * dpr), i, p;
      for (i = 0; i < N; i++) {
        p = P[i]; var dx = p.x - mx, dy = p.y - my, d2 = dx * dx + dy * dy;
        if (d2 < r2 && d2 > 0.01) { var f = (1 - d2 / r2) * 6 * dpr / Math.sqrt(d2); p.vx += dx * f; p.vy += dy * f; }
        p.vx = (p.vx + (p.tx - p.x) * 0.06) * 0.78; p.vy = (p.vy + (p.ty - p.y) * 0.06) * 0.78; p.x += p.vx; p.y += p.vy;
        if (Math.abs(p.vx) + Math.abs(p.vy) > 0.05 || Math.abs(p.tx - p.x) > 0.5) moving = true;
      }
      ctx.fillStyle = dark() ? CP : CE; ctx.beginPath(); for (i = 0; i < N; i++) if (!P[i].c) { ctx.moveTo(P[i].x + rad, P[i].y); ctx.arc(P[i].x, P[i].y, rad, 0, 6.2832); } ctx.fill();
      ctx.fillStyle = C2; ctx.beginPath(); for (i = 0; i < N; i++) if (P[i].c) { ctx.moveTo(P[i].x + rad, P[i].y); ctx.arc(P[i].x, P[i].y, rad, 0, 6.2832); } ctx.fill();
      if (moving && live) raf = requestAnimationFrame(frame);
    }
    function wake() { if (!raf && live) raf = requestAnimationFrame(frame); }
    cv.addEventListener('pointermove', function (e) { var r = cv.getBoundingClientRect(); mx = (e.clientX - r.left) * dpr; my = (e.clientY - r.top) * dpr; wake(); });
    cv.addEventListener('pointerleave', function () { mx = my = -1e4; wake(); });
    var rt = 0; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { size(); to(cur < 0 ? 0 : cur); }, 150); });
    size();
    return { to: to, cur: function () { return cur; }, live: function (v) { live = v; if (v) wake(); } };
  }
  // أدوات رسم الأشكال
  var fontOf = function (el, fb) { return el ? getComputedStyle(el).fontFamily : fb; };
  var drawText = function (txt, fam, k) { return function (c, w, h) { var f = h * (k || 0.62); c.font = '700 ' + f + 'px ' + fam; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; while (c.measureText(txt).width > w * 0.88) { f *= 0.92; c.font = '700 ' + f + 'px ' + fam; } c.fillText(txt, w / 2, h / 2); }; };
  var drawImg = function (img, k) { return function (c, w, h) { var s = Math.min(w, h) * (k || 0.8); c.drawImage(img, (w - s) / 2, (h - s) / 2, s, s); }; };
  var drawNet = function (c, w, h) { // شبكة: عقد مترابطة، تربط الجامعة بالقطاع
    var nodes = [], R = 7, seed = 11, rnd = function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    for (var i = 0; i < 11; i++) nodes.push([w * (0.14 + 0.72 * rnd()), h * (0.16 + 0.68 * rnd())]);
    c.lineWidth = 1.6; c.beginPath();
    nodes.forEach(function (a, i) { var near = nodes.map(function (b, j) { return [Math.hypot(a[0] - b[0], a[1] - b[1]), j]; }).sort(function (x, y) { return x[0] - y[0]; }); for (var k = 1; k <= 2; k++) { var b = nodes[near[k][1]]; c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); } });
    c.stroke(); nodes.forEach(function (a, i) { c.beginPath(); c.arc(a[0], a[1], i % 3 ? R * 0.7 : R, 0, 6.2832); c.fill(); });
  };
  var loadImg = function (src, cb) { var im = new Image(); im.onload = function () { cb(im); }; im.src = src; };
  var fontsReady = function (cb) { if (document.fonts && document.fonts.ready) document.fonts.ready.then(cb); else cb(); };

  // ---------- أرقامنا: الشعار ثم الأرقام ----------
  (function () {
    var cv = document.querySelector('[data-lx-dots]');
    if (!cv || reduce || !cv.getContext) return;
    var grid = cv.parentNode, btns = [].slice.call(grid.querySelectorAll('[data-lx-stat]')), fam = fontOf(grid.querySelector('.lx-stats b'), 'sans-serif'), seq = null, seen = false;
    root.classList.add('lx-dots-on');
    loadImg(cv.getAttribute('data-logo'), function (logo) { fontsReady(function () {
      var D = dots(cv, [drawImg(logo)].concat(btns.map(function (b) { return drawText(b.getAttribute('data-v'), fam); })), function (k) { btns.forEach(function (b, i) { b.parentNode.classList.toggle('on', i === k - 1); }); });
      D.to(0);
      var play = function () { var k = 0; (function next() { D.to(k); k++; if (k <= btns.length) seq = setTimeout(next, k === 1 ? 1700 : 1500); else seq = setTimeout(function () { D.to(0); }, 1800); })(); };
      new IntersectionObserver(function (es) { D.live(es[0].isIntersecting); if (es[0].isIntersecting && !seen) { seen = true; play(); } }, { threshold: 0.35 }).observe(cv);
      btns.forEach(function (b, i) { var pick = function () { clearTimeout(seq); D.to(i + 1); }; b.addEventListener('mouseenter', pick); b.addEventListener('focus', pick); b.addEventListener('click', pick); });
      grid.querySelector('.lx-stats').addEventListener('mouseleave', function () { D.to(0); });
    }); });
  })();

  // ---------- قصة التأسيس: النقاط تتشكّل مع كل فقرة وأنتِ تنزلين ----------
  (function () {
    var cv = document.querySelector('[data-lx-story-dots]');
    if (!cv || reduce || !cv.getContext) return;
    var saga = cv.closest('.lx-saga'), steps = [].slice.call(saga.querySelectorAll('[data-lx-shape]'));
    root.classList.add('lx-saga-on');
    var ar = fontOf(saga.querySelector('.ask'), 'sans-serif'), lat = fontOf(document.querySelector('.lx-stats b'), 'sans-serif');
    loadImg(cv.getAttribute('data-logo'), function (logo) { fontsReady(function () {
      var makers = steps.map(function (st) {
        var v = st.getAttribute('data-lx-shape');
        if (v === 'logo') return drawImg(logo, 0.74);
        if (v === 'net') return drawNet;
        return drawText(v, /^[\d+,.]+$/.test(v) ? lat : ar, /^[\d]+$/.test(v) ? 0.7 : 0.46);
      });
      var D = dots(cv, makers, function (k) { steps.forEach(function (st, i) { st.classList.toggle('now', i === k); }); });
      D.to(0);
      new IntersectionObserver(function (es) { D.live(es[0].isIntersecting); }, { threshold: 0 }).observe(cv);
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { var k = steps.indexOf(e.target); if (k !== D.cur()) D.to(k); } }); }, { rootMargin: '-45% 0px -45% 0px' });
      steps.forEach(function (st) { io.observe(st); });
    }); });
  })();

  // ---------- شريط أقسام الصفحة: يضيء القسم الظاهر ----------
  var jump = document.querySelector('.lx-jump');
  if (jump && 'IntersectionObserver' in window) {
    var links = [].slice.call(jump.querySelectorAll('a'));
    var io2 = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) { var on = a.getAttribute('href') === '#' + e.target.id; a.classList.toggle('on', on); if (on) { var ul = a.closest('ul'); ul.scrollTo({ left: a.offsetLeft - (ul.clientWidth - a.offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth' }); } });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    links.forEach(function (a) { var t = document.getElementById(a.getAttribute('href').slice(1)); if (t) io2.observe(t); });
  }

  if (reduce) return;
  root.classList.add('lx-js');

  // ---------- التمرير الناعم ----------
  if (fine && window.Lenis) {
    try {
      // ثقل التمرير: lerp أكبر = أخف وأسرع استجابة (كان 0.085). wheelMultiplier = المسافة لكل حركة
      lenis = new window.Lenis({ lerp: 0.16, wheelMultiplier: 1, smoothWheel: true, anchors: { offset: -120 } });
      var raf = function (t) { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    } catch (e) { lenis = null; }
  }

  // ---------- الفيديو ----------
  var vid = document.querySelector('[data-lx-video]');
  if (vid) {
    var conn = navigator.connection;
    if (!(conn && (conn.saveData || /2g/.test(conn.effectiveType || '')))) {
      var tall = vid.getAttribute('data-src-tall') && matchMedia('(orientation: portrait)').matches;
      vid.addEventListener('playing', function () { vid.classList.add('on'); }, { once: true });
      // على الكمبيوتر يبدأ لما يتحمّل منه ما يكفي (أو بعد 8 ثواني)، عشان ما يقطّع أول ما يشتغل، ويوقف والواجهة خارج الشاشة
      var ready = !fine, seen = true;
      var run = function () { if (!ready || !seen) return; var p = vid.play(); if (p && p.catch) p.catch(function () {}); };
      var go = function () { if (!ready) { ready = true; run(); } };
      if (fine) { vid.preload = 'auto'; vid.addEventListener('canplaythrough', go, { once: true }); setTimeout(go, 8000); }
      vid.src = vid.getAttribute(tall ? 'data-src-tall' : 'data-src'); // نسخة طولية للجوال
      if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; if (seen) run(); else vid.pause(); }).observe(vid.closest('.lx-hero') || vid);
      run();
    }
  }

  // ---------- الواجهة: الفيديو يصغر شوي والعنوان يطلع مع النزول ----------
  var hsec = document.querySelector('.lx-hero'), hm = document.querySelector('[data-lx-hmedia]'), hc = document.querySelector('[data-lx-hcopy]');
  if (hsec && hm) {
    var hTick = false;
    var hMove = function () {
      hTick = false;
      var r = hsec.getBoundingClientRect(), span = Math.max(1, r.height - window.innerHeight);
      var p = Math.min(1, Math.max(0, -r.top / span));
      hm.style.transform = 'scale(' + (1 - 0.2 * p) + ')';
      hm.style.setProperty('--lx-c', p);
    };
    window.addEventListener('scroll', function () { if (!hTick) { hTick = true; requestAnimationFrame(hMove); } }, { passive: true });
    hMove();
  }

  // ---------- الكلمات والشريط ----------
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
  var lit = -1, ticking = false;
  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };

  function frame() {
    ticking = false;
    var vh = window.innerHeight || 1, y = window.scrollY;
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
