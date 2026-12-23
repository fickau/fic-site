// الشكل السادس «الحي»: قائمة الجوال، والكاميرا اللي تنتقل بين المباني، والأبراج، والعربة، وعدّاد النوافذ.
// التمرير طبيعي بالكامل. الكاميرا تحويل CSS واحد على المشهد. العربة والقارب والزوار وضوء النهار مربوطة بالتمرير نفسه (transform و opacity بس، وإطار واحد). مع «تقليل الحركة» تنقطع اللقطة مباشرة بلا انتقال، والنوافذ مضيئة من البداية.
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

  // ===== الخريطة المصغّرة: تبدأ من قسمك لو ما وسعتها الشاشة =====
  var map = document.querySelector('[data-ct-mini]'), spot = map && map.querySelector('li.on');
  if (spot && map.scrollWidth > map.clientWidth) { var mr = map.getBoundingClientRect(), sr = spot.getBoundingClientRect(); map.scrollLeft += sr.left + sr.width / 2 - mr.left - mr.width / 2; }

  // ===== المشهد =====
  var home = document.querySelector('[data-ct-home]'), raw = document.getElementById('ct-data');
  if (!home || !raw) return;
  var D = JSON.parse(raw.textContent), stage = home.querySelector('[data-ct-stage]'), cam = home.querySelector('[data-ct-cam]');
  var secs = Array.prototype.slice.call(home.querySelectorAll('[data-stop]')), say = home.querySelector('[data-ct-say]'), sumBox = home.querySelector('[data-ct-sumbox]');
  var list = home.querySelector('[data-ct-meets]'), towers = home.querySelectorAll('.ct-cam .tw'), hits = Array.prototype.slice.call(home.querySelectorAll('.ct-hit')), pins = home.querySelectorAll('.ct-pin[data-t]');
  var still = !root.classList.contains('js-motion'), phone = mq('(max-width: 899px)'), rtl = getComputedStyle(home).direction === 'rtl';
  var stop = '', pick = 0, N = D.towers.length, panning = false, tour = false;
  var each = function (l, f) { Array.prototype.forEach.call(l, f); }, $ = function (q) { return home.querySelector(q); };

  // الجزء الفاضي من الشاشة لكل لقطة: على الكمبيوتر جنب اللوحة، وعلى الجوال فوقها
  function area(name) {
    var W = stage.clientWidth, H = stage.clientHeight;
    if (name === 'hero') {
      var hr = secs[0].getBoundingClientRect(), y0 = say.getBoundingClientRect().bottom - hr.top + (phone.matches ? 14 : 30), y1 = hr.height;
      return phone.matches ? [0, y0, W, y1 - (sumBox ? sumBox.offsetHeight + 22 : 0)] : [0, y0, W, y1];
    }
    var sec = secs.filter(function (s) { return s.getAttribute('data-stop') === name; })[0], pane = sec.querySelector('.ct-pane'), r = pane.getBoundingClientRect(), g = 50;
    // على الجوال: من تحت الشريط لين أعلى البطاقة وقت ما تكون الوقفة في نص الشاشة
    if (phone.matches) { var up = r.top - sec.getBoundingClientRect().top - (sec.offsetHeight - window.innerHeight) / 2 - (window.innerHeight - H); return [10, name === 'towers' || name === 'gates' ? 64 : 24, W - 10, Math.max(150, Math.min(H * (name === 'bridge' ? .6 : .46), up - 12))]; }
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
    // الجولة: الكاميرا على البرج نفسه، قمته وقاعدته، وأطراف جيرانه
    if (name === 'towers' && tour) { var o = D.towers[i], m = (o[0] + o[2]) / 2, s = phone.matches ? 92 : 150; b = [m - s, o[1] - 44, m + s, o[3] + 22]; }
    else if (name === 'towers') { b = street(i, phone.matches ? 1 : 2); b = [b[0] - 14, b[1] - 26, b[2] + 14, b[3] + 16]; }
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
    $('.ct-pins').style.setProperty('--k', s[2].toFixed(4)); // على اللافتات بس: لو انحط على الكاميرا ينحسب كل الرسم من جديد
    cam.style.transform = 'translate(' + s[0].toFixed(1) + 'px,' + s[1].toFixed(1) + 'px) scale(' + s[2].toFixed(4) + ')';
  }

  // ===== الحياة المربوطة بالتمرير: u رقم الوقفة بالكسور (0 الواجهة … آخر رقم الجسر) =====
  var cartEl = $('[data-ct-cart]'), boatEl = $('[data-ct-boat]'), sail = boatEl && boatEl.querySelector('.ct-sail'), walks = home.querySelectorAll('[data-ct-walk]');
  var warm = $('[data-ct-warm]'), veil = $('[data-ct-veil]'), glow = $('[data-ct-glow]'), orb = $('[data-ct-orb]');
  var NAMES = ['hero', 'towers', 'gates', 'square', 'kiosk', 'bridge'], path = [], mark = [], rest = [], tops = [], vh = 0, vw = 0;
  NAMES.forEach(function (n) { (D.route[n] || []).forEach(function (p) { path.push(p); }); mark.push(path.length - 1); });
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); }, ramp = function (v, a, b) { return clamp((v - a) / (b - a), 0, 1); };
  var soft = function (t) { return t * t * (3 - 2 * t); }, mix = function (a, b, t) { return a + (b - a) * t; };
  // خط من نقاط [u, قيمة]
  function curve(u, ks) { for (var i = 1; i < ks.length; i++) if (u <= ks[i][0]) return mix(ks[i - 1][1], ks[i][1], ramp(u, ks[i - 1][0], ks[i][0])); return ks[ks.length - 1][1]; }
  function measure() { // مرة وحدة عند التحميل وتغيّر المقاس، فالتمرير ما يقيس شي
    var y = window.scrollY; vh = window.innerHeight; vw = stage.clientWidth;
    tops = secs.map(function (s) { return s.getBoundingClientRect().top + y; });
    var last = document.documentElement.scrollHeight - vh;
    rest = secs.map(function (s, i) { return i ? Math.min(last, tops[i] + s.offsetHeight / 2 - vh / 2) : 0; });
    rest.idx = secs.map(function (s) { return NAMES.indexOf(s.getAttribute('data-stop')); });
  }
  function where(y) {
    for (var i = 1; i < rest.length; i++) if (y < rest[i]) return mix(rest.idx[i - 1], rest.idx[i], ramp(y, rest[i - 1], rest[i]));
    return rest.idx[rest.length - 1];
  }
  var T = function (x, y, more) { return 'translate(' + (x - D.view[0]).toFixed(1) + 'px,' + (y - D.view[1]).toFixed(1) + 'px)' + (more || ''); };
  var was = {}; // ما ينكتب إلا اللي تغيّر
  function set(el, key, prop, v) { if (el && was[key] !== v) { was[key] = v; el.style[prop] = v; } }
  function paint(u) {
    var i = Math.min(NAMES.length - 2, Math.floor(u)), f = soft(u - i), v = mix(mark[i], mark[i + 1], f);
    // العربة: توقف عند كل مبنى، وتمشي على الشوارع بينها
    var a = Math.min(path.length - 2, Math.floor(v)), A = path[a], B = path[a + 1], dx = B[0] - A[0], dy = B[1] - A[1];
    set(cartEl, 'c', 'transform', T(A[0] + dx * (v - a), A[1] + dy * (v - a), dx * dy < 0 ? ' scaleX(-1)' : ''));
    // القارب ينزل مع القناة من أول الصفحة لآخرها، ويطوي شراعه تحت الجسر
    var bx = curve(u, [[0, -19], [4, -13.5], [5, 6]]), by = 46.4;
    set(boatEl, 'b', 'transform', T((bx - by) * 12, (bx + by) * 6));
    var fold = 1 - .72 * (ramp(bx, -12, -8) - ramp(bx, 0, 3.5));
    set(sail, 's', 'transform', 'scaleY(' + fold.toFixed(2) + ')');
    // زائر لكل مسار عضوية يوصل بوابته
    each(walks, function (w, k) { var W = D.walks[k], p = ramp(u, 1.45 + k * .12, 2.05 + k * .12); set(w, 'w' + k, 'transform', T(mix(W[0][0], W[1][0], p), mix(W[0][1], W[1][1], p))); });
    // النهار: صباح، ثم ظهر دافي، ثم غروب. الوضع الداكن ليل كامل (city.css)
    set(warm, 'wm', 'opacity', curve(u, [[0, 0], [1, .05], [2, .15], [3, .2], [4, .16], [5, 0]]).toFixed(3));
    var d = curve(u, [[0, 0], [3, 0], [4, .46], [4.8, .74], [5, .74]]);
    set(veil, 'v', 'opacity', d.toFixed(3)); set(glow, 'g', 'opacity', curve(u, [[0, 0], [3, 0], [4, .7], [4.8, 1]]).toFixed(3));
    var dk = d > .3; if (was.dk !== dk) { was.dk = dk; stage.classList.toggle('dusk', dk); }
    // الشمس (والقمر ليلًا) تنزل ورا الأبراج
    var o = ramp(u, 0, 1.4); set(orb, 'op', 'opacity', (1 - ramp(u, 1.15, 1.5)).toFixed(2)); set(orb, 'o', 'transform', 'translate(' + (o * vw * (rtl ? .16 : -.1)).toFixed(1) + 'px,' + (o * vh * .1).toFixed(1) + 'px)');
  }

  function choose(i, move) {
    pick = i;
    Array.prototype.forEach.call(towers, function (t) { t.classList.toggle('on', +t.getAttribute('data-t') === i); });
    each(pins, function (p, k) { if (k === i) p.setAttribute('aria-current', 'true'); else p.removeAttribute('aria-current'); });
    if (step) { each(labels, function (l, k) { l.hidden = k !== i; }); each(btns, function (b) { var end = +b.getAttribute('data-go') < 0 ? i === 0 : i === N - 1; b.setAttribute('aria-disabled', String(end)); }); }
    if (move && stop === 'towers') go('towers', i, 800);
  }
  function setStop(name) {
    if (name === stop) return;
    var first = !stop; stop = name; stage.setAttribute('data-at', name); tour = false;
    if (!(first && panning)) go(name, name === 'hero' ? 0 : pick, first ? 0 : undefined);
    if (!first) panning = false;
  }
  // إطار واحد لكل شي: الوقفة، ثم الحياة تلحق التمرير بنعومة
  var frame = 0, now = -1;
  function tick() {
    frame = 0;
    var y = window.scrollY, line = y + vh * .62, cur = 0;
    for (var i = 0; i < tops.length; i++) if (tops[i] < line) cur = i;
    setStop(secs[cur].getAttribute('data-stop'));
    var to = still ? rest.idx[cur] : where(y);
    now = now < 0 || still || Math.abs(to - now) < .002 ? to : now + (to - now) * .16;
    paint(now);
    if (now !== to) frame = requestAnimationFrame(tick);
  }
  var wake = function () { if (!frame) frame = requestAnimationFrame(tick); };
  window.addEventListener('scroll', wake, { passive: true });

  var step = $('[data-ct-step]'), labels = home.querySelectorAll('[data-ct-where] span'), btns = step ? step.querySelectorAll('button') : [], live = $('[data-ct-live]');
  // ===== الأبراج: قائمة تنسحب، والكاميرا تمشي معها =====
  if (list) {
    var items = list.children, lq = 0, lock = 0, say1 = 0;
    var goTo = function (i, stay) {
      choose(i, !stay); lock = Date.now() + 700;
      var li = items[i], d = li.getBoundingClientRect(), l = list.getBoundingClientRect();
      list.scrollBy({ left: d.left + d.width / 2 - l.left - l.width / 2, behavior: still ? 'auto' : 'smooth' });
    };
    // الجولة: الكاميرا تقرب من البرج، والقارئ الآلي يسمع رقمه واسمه وتاريخه وحضوره
    var visit = function (i) {
      i = clamp(i, 0, N - 1); tour = true; goTo(i);
      clearTimeout(say1); say1 = setTimeout(function () {
        var q = function (c) { var e = items[i].querySelector(c); return e ? e.textContent.trim() : ''; };
        live.textContent = [labels[i].textContent, q('h3'), q('.ct-d'), q('.ct-c b') + ' ' + q('.ct-c span')].filter(Boolean).join('. ');
      }, 250);
    };
    if (step) { step.hidden = false; each(btns, function (b) { b.addEventListener('click', function () { if (b.getAttribute('aria-disabled') !== 'true') visit(pick + +b.getAttribute('data-go')); }); }); }
    var hover = function (i, on) { each(towers, function (t) { if (+t.getAttribute('data-t') === i) t.classList.toggle('up', on); }); };
    list.addEventListener('scroll', function () {
      if (lq) return;
      lq = requestAnimationFrame(function () {
        lq = 0; if (Date.now() < lock) return;
        var l = list.getBoundingClientRect(), c = l.left + l.width / 2, best = 0, bd = 1e9;
        Array.prototype.forEach.call(items, function (li, i) { var r = li.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - c); if (d < bd) { bd = d; best = i; } });
        if (best !== pick) choose(best, true);
      });
    }, { passive: true });
    // الأسهم تمشي بالجولة ما دام قسم الأبراج قدامك
    document.addEventListener('keydown', function (e) {
      if (stop !== 'towers' || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !/^Arrow(Left|Right)$/.test(e.key)) return;
      var t = e.target; if (root.classList.contains('ct-open') || (t && t.closest && t.closest('input, textarea, select, dialog, [role="dialog"], [contenteditable]'))) return;
      e.preventDefault(); visit(pick + ((e.key === 'ArrowLeft') === rtl ? 1 : -1));
    });
    each(pins, function (p, i) {
      p.addEventListener('click', function () { visit(i); });
      p.addEventListener('focus', function () { if (i !== pick && p.matches(':focus-visible')) visit(i); });
    });
    var ht = 0;
    each(towers, function (t) {
      var i = +t.getAttribute('data-t');
      t.addEventListener('click', function () { if (stop === 'towers') visit(i); });
      t.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'mouse' || stop !== 'towers') return; hover(i, true); if (i === pick || tour) return; clearTimeout(ht); ht = setTimeout(function () { goTo(i, true); }, 160); });
      t.addEventListener('pointerleave', function () { hover(i, false); clearTimeout(ht); });
    });
    // في الواجهة: كل برج رابط لفعاليته ومعه بطاقته. البرج اللي ما له صفحة ينزلك له في الجولة.
    // Tab يوقف على برج واحد، والأسهم تمشي بين الباقي
    each(hits, function (h, i) {
      var on = function () { hover(i, true); }, off = function () { hover(i, false); };
      h.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') on(); }); h.addEventListener('pointerleave', off);
      h.addEventListener('focus', on); h.addEventListener('blur', off);
      h.tabIndex = i ? -1 : 0;
      h.addEventListener('keydown', function (e) {
        if (!/^Arrow(Left|Right)$/.test(e.key)) return;
        e.preventDefault(); var n = clamp(i + (e.key === 'ArrowLeft' ? 1 : -1), 0, N - 1); // الأول يمين في الرسم، بأي لغة
        h.tabIndex = -1; hits[n].tabIndex = 0; hits[n].focus({ preventScroll: true });
      });
      if (h.getAttribute('href').charAt(0) === '#') h.addEventListener('click', function (e) {
        e.preventDefault(); off(); goTo(i, true); pick = i;
        window.scrollTo({ top: rest[1], behavior: still ? 'auto' : 'smooth' });
      });
    });
    choose(0);
  }

  // ===== النوافذ تضيء برجًا برجًا (CSS)، والعدّاد يجمع النوافذ المضيئة فعلًا وينتهي عند المجموع =====
  var sum = home.querySelector('[data-ct-sum]'), lifts = home.querySelectorAll('.ct-cam .lift'), STEP = 330, DUR = 1000;
  if (!still && sum && lifts.length && window.scrollY < 80) {
    var end = sum.textContent, last = home.querySelector('.ct-cam .tw[data-t="' + (N - 1) + '"] .lift'), done = false;
    sum.textContent = String(D.before || 0); // حضور اللقاءات الأقدم من الرسم، ثم تنضاف نوافذ الأبراج
    var finish = function () { done = true; sum.textContent = end; };
    var count = function () {
      var t0 = performance.now();
      if (phone.matches && stop === 'hero') { panning = false; go('hero', 0, STEP * (N - 1) + 500, 'cubic-bezier(.45,.05,.55,.95)'); }
      requestAnimationFrame(function step() {
        if (done) return;
        var el = performance.now() - t0, s = D.before || 0;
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
  var evPin = $('[data-ct-ev]'), evAt = evPin && [evPin.style.left, evPin.style.top];
  function hang() { if (evPin && pins[1]) { evPin.style.left = phone.matches ? pins[1].style.left : evAt[0]; evPin.style.top = phone.matches ? pins[1].style.top : evAt[1]; var a = area('hero'); evPin.hidden = phone.matches && a[3] - a[1] < 190; } }
  hang();
  function first() { stop = ''; measure(); tick(); if (panning && stop === 'hero') go('hero', N - 1, 0); }
  first();
  if (!still) requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.add('ct-ready'); }); });
  // ارتفاع الصفحة يتغيّر لو انفتح الجدول أو تحمّلت صورة
  if ('ResizeObserver' in window) new ResizeObserver(function () { measure(); wake(); }).observe($('.ct-flow'));
  window.addEventListener('load', function () { measure(); wake(); });
  var rs = 0, lastW = window.innerWidth;
  window.addEventListener('resize', function () { clearTimeout(rs); rs = setTimeout(function () { if (phone.matches && window.innerWidth === lastW) return; lastW = window.innerWidth; hang(); measure(); wake(); go(stop, stop === 'hero' ? 0 : pick, 0); }, 120); });
  window.addEventListener('fic:bar', function () { hang(); measure(); wake(); go(stop, stop === 'hero' ? (panning ? N - 1 : 0) : pick, 0); }); // انخفى شريط المعاينة أو رجع
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { measure(); wake(); if (stop === 'hero') { hang(); go('hero', panning ? N - 1 : 0, 0); } });
})();
