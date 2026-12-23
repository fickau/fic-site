// الشكل السادس «الحي»: قائمة الجوال، والكاميرا اللي تنتقل بين المباني، والأبراج، والعربة، وعدّاد النوافذ.
// التمرير طبيعي بالكامل. الكاميرا تحويل CSS واحد على المشهد. مع «تقليل الحركة» تنقطع اللقطة مباشرة بلا انتقال، والنوافذ مضيئة من البداية.
(function () {
  var root = document.documentElement, mq = function (q) { return window.matchMedia(q); };
  // ===== قائمة الجوال =====
  var top = document.querySelector('[data-ct-top]'), btn = top && top.querySelector('.ct-menu'), nav = document.getElementById('ct-nav');
  if (btn && nav) {
    btn.hidden = false;
    var toggle = function (on, back) {
      if (on) root.style.setProperty('--ct-navtop', top.getBoundingClientRect().bottom + 'px');
      root.classList.toggle('ct-open', on); btn.setAttribute('aria-expanded', String(on));
      if (on) { var f = nav.querySelector('a'); if (f) f.focus({ preventScroll: true }); } else if (back) btn.focus();
    };
    btn.addEventListener('click', function () { toggle(!root.classList.contains('ct-open')); });
    document.addEventListener('keydown', function (e) {
      if (!root.classList.contains('ct-open')) return;
      if (e.key === 'Escape') toggle(false, true);
      if (e.key === 'Tab') {
        var ls = nav.querySelectorAll('a'), last = ls[ls.length - 1];
        if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); btn.focus(); }
        else if (e.shiftKey && document.activeElement === btn) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === btn) { e.preventDefault(); ls[0].focus(); }
      }
    });
    var wideNav = mq('(min-width: 1101px)');
    if (wideNav.addEventListener) wideNav.addEventListener('change', function () { toggle(false); });
  }

  // ===== المشهد =====
  var home = document.querySelector('[data-ct-home]'), raw = document.getElementById('ct-data');
  if (!home || !raw) return;
  var D = JSON.parse(raw.textContent), stage = home.querySelector('[data-ct-stage]'), cam = home.querySelector('[data-ct-cam]');
  var secs = Array.prototype.slice.call(home.querySelectorAll('[data-stop]')), say = home.querySelector('[data-ct-say]'), sumBox = home.querySelector('[data-ct-sumbox]');
  var list = home.querySelector('[data-ct-meets]'), towers = home.querySelectorAll('.ct-cam .tw'), pins = home.querySelectorAll('.ct-pin[data-t]');
  var still = !root.classList.contains('js-motion'), phone = mq('(max-width: 899px)'), rtl = getComputedStyle(home).direction === 'rtl';
  var stop = '', pick = 0, N = D.towers.length, panning = false;

  // الجزء الفاضي من الشاشة لكل لقطة: على الكمبيوتر جنب اللوحة، وعلى الجوال فوقها
  function area(name) {
    var W = stage.clientWidth, H = stage.clientHeight;
    if (name === 'hero') {
      var hr = secs[0].getBoundingClientRect(), y0 = say.getBoundingClientRect().bottom - hr.top + (phone.matches ? 14 : 30), y1 = hr.height;
      return phone.matches ? [0, y0, W, y1 - (sumBox ? sumBox.offsetHeight + 22 : 0)] : [0, y0, W, y1];
    }
    if (phone.matches) return [10, name === 'towers' || name === 'gates' ? 64 : 24, W - 10, H * (name === 'bridge' ? .6 : .46)];
    var pane = secs.filter(function (s) { return s.getAttribute('data-stop') === name; })[0].querySelector('.ct-pane'), r = pane.getBoundingClientRect(), g = 50;
    return rtl ? [g, 60, r.left - g, H - 50] : [r.right + g, 60, W - g, H - 50];
  }
  function street(i, side) { // برج مع جيرانه: على الجوال ثلاثة، وعلى الكمبيوتر خمسة
    var a = Math.max(0, Math.min(N - 1 - side * 2, i - side)), b = [1e9, 1e9, -1e9, -1e9];
    for (var k = Math.max(0, a); k <= Math.min(N - 1, a + side * 2); k++) { var t = D.towers[k]; b = [Math.min(b[0], t[0]), Math.min(b[1], t[1]), Math.max(b[2], t[2]), Math.max(b[3], t[3])]; }
    b[1] = D.towers[0][1]; // نفس المقياس على طول الشارع
    return b;
  }
  function shot(name, i) {
    var a = area(name), aw = a[2] - a[0], ah = Math.max(90, a[3] - a[1]), b, k, foot = false;
    if (name === 'towers') { b = street(i, phone.matches ? 1 : 2); b = [b[0] - 14, b[1] - 26, b[2] + 14, b[3] + 16]; }
    else if (name === 'hero' && phone.matches) { b = street(i, 1); b = [b[0] - 6, b[1], b[2] + 6, b[3] + 18]; foot = true; }
    else { b = D.stops[name]; foot = name === 'hero'; }
    var bw = b[2] - b[0], bh = b[3] - b[1];
    k = Math.min(aw / bw, ah / bh, 2.4);
    var cx = (b[0] + b[2]) / 2 - D.view[0], x = (a[0] + a[2]) / 2 - cx * k;
    var y = foot ? a[3] - (b[3] - D.view[1]) * k : (a[1] + a[3]) / 2 - ((b[1] + b[3]) / 2 - D.view[1]) * k;
    return [x, y, k];
  }
  function go(name, i, ms, ease) {
    var s = shot(name, i);
    cam.style.transitionDuration = still ? '0s' : (ms == null ? 1300 : ms) + 'ms';
    cam.style.transitionTimingFunction = ease || '';
    cam.style.setProperty('--k', s[2].toFixed(4));
    cam.style.transform = 'translate(' + s[0].toFixed(1) + 'px,' + s[1].toFixed(1) + 'px) scale(' + s[2].toFixed(4) + ')';
  }

  // ===== العربة: تمشي على شوارع الحي من وقفة لوقفة =====
  var cartEl = home.querySelector('[data-ct-cart]'), path = [], mark = {}, at = 0, run = 0;
  ['hero', 'towers', 'gates', 'square', 'kiosk', 'bridge'].forEach(function (n) { (D.route[n] || []).forEach(function (p) { path.push(p); }); mark[n] = path.length - 1; });
  // الطريق من الأبراج للبوابات يمر من نفس الشارع، فالموضع رقم على المسار
  function placeCart(v) {
    var i = Math.min(path.length - 2, Math.floor(v)), f = v - i, a = path[i], b = path[i + 1];
    var dx = b[0] - a[0], dy = b[1] - a[1], turn = dx * dy < 0; // ماشي على محور y
    cartEl.setAttribute('transform', 'translate(' + (a[0] + dx * f).toFixed(1) + ' ' + (a[1] + dy * f).toFixed(1) + ')' + (turn ? ' scale(-1 1)' : ''));
  }
  function drive(name) {
    var to = mark[name], from = at, t0 = 0, ms = Math.min(2600, 900 + Math.abs(to - from) * 450);
    cancelAnimationFrame(run);
    if (still || to === from) { at = to; placeCart(to); return; }
    run = requestAnimationFrame(function step(t) {
      t0 = t0 || t; var p = Math.min(1, (t - t0) / ms), e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      at = from + (to - from) * e; placeCart(at);
      if (p < 1) run = requestAnimationFrame(step);
    });
  }

  function choose(i, move) {
    pick = i;
    Array.prototype.forEach.call(towers, function (t) { t.classList.toggle('on', +t.getAttribute('data-t') === i); });
    Array.prototype.forEach.call(pins, function (p, k) { if (k === i) p.setAttribute('aria-current', 'true'); else p.removeAttribute('aria-current'); });
    if (move && stop === 'towers') go('towers', i, 800);
  }
  function setStop(name) {
    if (name === stop) return;
    var first = !stop; stop = name; stage.setAttribute('data-at', name);
    if (!(first && panning)) go(name, name === 'hero' ? 0 : pick, first ? 0 : undefined);
    if (!first) { panning = false; drive(name); }
  }
  function track() {
    var line = window.innerHeight * .62, cur = secs[0];
    secs.forEach(function (s) { if (s.getBoundingClientRect().top < line) cur = s; });
    setStop(cur.getAttribute('data-stop'));
  }
  var q = 0;
  window.addEventListener('scroll', function () { if (!q) q = requestAnimationFrame(function () { q = 0; track(); }); }, { passive: true });

  // ===== الأبراج: قائمة تنسحب، والكاميرا تمشي معها =====
  if (list) {
    var items = list.children, lq = 0, lock = 0;
    var goTo = function (i, stay) {
      choose(i, !stay); lock = Date.now() + 700;
      var li = items[i], d = li.getBoundingClientRect(), l = list.getBoundingClientRect();
      list.scrollBy({ left: d.left + d.width / 2 - l.left - l.width / 2, behavior: still ? 'auto' : 'smooth' });
    };
    list.addEventListener('scroll', function () {
      if (lq) return;
      lq = requestAnimationFrame(function () {
        lq = 0; if (Date.now() < lock) return;
        var l = list.getBoundingClientRect(), c = l.left + l.width / 2, best = 0, bd = 1e9;
        Array.prototype.forEach.call(items, function (li, i) { var r = li.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - c); if (d < bd) { bd = d; best = i; } });
        if (best !== pick) choose(best, true);
      });
    }, { passive: true });
    list.addEventListener('keydown', function (e) {
      if (e.target !== list || !/^Arrow(Left|Right)$/.test(e.key)) return;
      e.preventDefault(); goTo(Math.max(0, Math.min(N - 1, pick + ((e.key === 'ArrowLeft') === rtl ? 1 : -1))));
    });
    Array.prototype.forEach.call(pins, function (p, i) {
      p.addEventListener('click', function () { goTo(i); });
      p.addEventListener('focus', function () { if (i !== pick) goTo(i); });
    });
    var ht = 0;
    Array.prototype.forEach.call(towers, function (t) {
      var i = +t.getAttribute('data-t');
      t.addEventListener('click', function () { if (stop === 'towers') goTo(i); else if (stop === 'hero') { var a = home.querySelector('.ct-pin[data-in="hero"]'); if (a) a.click(); } });
      t.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'mouse' || stop !== 'towers' || i === pick) return; clearTimeout(ht); ht = setTimeout(function () { goTo(i, true); }, 160); });
      t.addEventListener('pointerleave', function () { clearTimeout(ht); });
    });
    choose(0);
  }

  // ===== النوافذ تضيء برجًا برجًا (CSS)، والعدّاد يجمع النوافذ المضيئة فعلًا وينتهي عند المجموع =====
  var sum = home.querySelector('[data-ct-sum]'), lifts = home.querySelectorAll('.ct-cam .lift'), STEP = 330, DUR = 1000;
  if (!still && sum && lifts.length && window.scrollY < 80) {
    var end = sum.textContent, last = home.querySelector('.ct-cam .tw[data-t="' + (N - 1) + '"] .lift'), done = false;
    sum.textContent = '0';
    var finish = function () { done = true; sum.textContent = end; };
    var count = function () {
      var t0 = performance.now();
      if (phone.matches && stop === 'hero') { panning = false; go('hero', 0, STEP * (N - 1) + 500, 'cubic-bezier(.45,.05,.55,.95)'); }
      requestAnimationFrame(function step() {
        if (done) return;
        var el = performance.now() - t0, s = 0;
        for (var i = 0; i < N; i++) { var p = Math.max(0, Math.min(1, (el - (N - 1 - i) * STEP) / DUR)), f = D.floors[i] + 2; s += Math.min(D.n[i], Math.floor(p * f) * 8); }
        sum.textContent = String(s);
        if (el >= (N - 1) * STEP + DUR) finish(); else requestAnimationFrame(step);
      });
    };
    if (last) last.addEventListener('animationstart', count, { once: true }); else finish();
    setTimeout(function () { if (!done) finish(); }, 7000);
    if (phone.matches) { panning = true; }
  }

  // على الجوال ما يبان وسط الحي، فلافتة «الفعاليات» تنتقل فوق برج يبان
  var evPin = home.querySelector('.ct-pin[data-in="hero"]'), evAt = evPin && [evPin.style.left, evPin.style.top];
  function hang() { if (evPin && pins[1]) { evPin.style.left = phone.matches ? pins[1].style.left : evAt[0]; evPin.style.top = phone.matches ? pins[1].style.top : evAt[1]; var a = area('hero'); evPin.hidden = phone.matches && a[3] - a[1] < 190; } }
  hang();
  function first() { stop = ''; track(); if (panning && stop === 'hero') go('hero', N - 1, 0); }
  first();
  if (!still) requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.add('ct-ready'); }); });
  var rs = 0, lastW = window.innerWidth;
  window.addEventListener('resize', function () { clearTimeout(rs); rs = setTimeout(function () { if (phone.matches && window.innerWidth === lastW) return; lastW = window.innerWidth; hang(); go(stop, stop === 'hero' ? 0 : pick, 0); }, 120); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (stop === 'hero') { hang(); go('hero', panning ? N - 1 : 0, 0); } });
})();
