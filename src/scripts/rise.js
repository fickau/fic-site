// شكل «السهم»: قائمة الجوال، والكاميرا اللي تنتقل لمكان كل قسم على السهم، ومحطات اللقاءات (بالأزرار والأسهم والأبراج، وليس بالتمرير)، والعربة، والعدّاد.
// التمرير طبيعي بالكامل. الكاميرا تحويل CSS واحد على المشهد، والعربة والزوار والغروب مربوطة بالتمرير (transform و opacity بس، وإطار واحد، وبلا قياس وقت التمرير).
// مع «تقليل الحركة» تنقطع اللقطة مباشرة بلا انتقال، والنوافذ مضيئة من البداية.
(function () {
  var root = document.documentElement, mq = function (q) { return window.matchMedia(q); };
  // ===== قائمة الجوال =====
  var top = document.querySelector('[data-rs-top]'), btn = top && top.querySelector('.rs-menu'), nav = document.getElementById('rs-nav');
  if (btn && nav) {
    btn.hidden = false;
    var toggle = function (on, back) {
      if (on) root.style.setProperty('--rs-navtop', top.getBoundingClientRect().bottom + 'px');
      root.classList.toggle('rs-open', on); btn.setAttribute('aria-expanded', String(on));
      if (on) { var f = nav.querySelector('a'); if (f) f.focus({ preventScroll: true }); } else if (back) btn.focus();
    };
    btn.addEventListener('click', function () { toggle(!root.classList.contains('rs-open')); });
    document.addEventListener('keydown', function (e) {
      if (!root.classList.contains('rs-open')) return;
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
  var home = document.querySelector('[data-rs-home]'), raw = document.getElementById('rs-data');
  if (!home || !raw) return;
  var D = JSON.parse(raw.textContent), $ = function (q) { return home.querySelector(q); }, $$ = function (q) { return Array.prototype.slice.call(home.querySelectorAll(q)); };
  var stage = $('[data-rs-stage]'), cam = $('[data-rs-cam]'), pinBox = $('.rs-pins'), secs = $$('[data-stop]'), say = $('[data-rs-say]'), sumBox = $('[data-rs-sumbox]');
  var towers = $$('.rs-cam .tw'), pins = $$('.rs-pin[data-t]'), cards = $$('[data-rs-cards] > li'), labels = $$('[data-rs-where] span'), btns = $$('[data-rs-step] button'), live = $('[data-rs-live]');
  var still = !root.classList.contains('js-motion'), phone = mq('(max-width: 899px)'), rtl = getComputedStyle(home).direction === 'rtl';
  var N = D.n.length, stop = '', pick = N ? 0 : -1, S = {}, V = D.view;
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); }, ramp = function (v, a, b) { return clamp((v - a) / (b - a), 0, 1); };
  var soft = function (t) { return t * t * (3 - 2 * t); }, mix = function (a, b, t) { return a + (b - a) * t; };

  // الجزء الفاضي من الشاشة لكل لقطة: على الكمبيوتر جنب اللوحة، وعلى الجوال فوقها. ينقاس مرة عند التحميل وتغيّر المقاس
  function area(sec) {
    var name = sec.getAttribute('data-stop'), W = stage.clientWidth, H = stage.clientHeight, sr = sec.getBoundingClientRect(), g = 40;
    if (name === 'hero') {
      var r = say.getBoundingClientRect(), hh = sr.height;
      if (phone.matches) return [8, $('.rs-act').getBoundingClientRect().bottom - sr.top + 10, W - 8, hh - (sumBox ? sumBox.offsetHeight + 22 : 0)];
      return rtl ? [4, 24, r.left - 12, hh - 50] : [r.right + 12, 24, W - 4, hh - 50];
    }
    var pane = sec.querySelector('.rs-pane'), p = pane.getBoundingClientRect();
    if (phone.matches) {
      if (name === 'trip') return [6, 14, W - 6, H - pane.offsetHeight - 22];
      var up = p.top - sr.top - (sec.offsetHeight - window.innerHeight) / 2 - (window.innerHeight - H);
      return [10, 16, W - 10, Math.min(H * .6, Math.max(H * .44, up - 14))];
    }
    return rtl ? [g, 40, p.left - g, H - 30] : [p.right + g, 40, W - g, H - 30];
  }
  function shot(name, i) {
    var a = S[name].area, aw = a[2] - a[0], ah = Math.max(90, a[3] - a[1]), b, foot = name === 'hero', max = 1.5;
    if (name === 'trip') { // المحطة: طيّة الشريط، والبرج تحتها، وطرف الجيران
      var p = D.route[i + 1], half = phone.matches ? 125 : 250;
      b = [p[0] + 20 - half, p[1] - (phone.matches ? 135 : 170), p[0] + 20 + half, phone.matches ? Math.min(D.bases[i] + 24, p[1] + 250) : D.bases[i] + 40];
    } else { b = D.stops[name]; if (name === 'square' && !phone.matches) b = [b[0] - 40, b[1] - 190, b[2] + 40, b[3] + 30]; }
    var k = Math.min(aw / (b[2] - b[0]), ah / (b[3] - b[1]), max), x = (a[0] + a[2]) / 2 - ((b[0] + b[2]) / 2 - V[0]) * k;
    return [x, foot ? a[3] - (b[3] - V[1]) * k : (a[1] + a[3]) / 2 - ((b[1] + b[3]) / 2 - V[1]) * k, k];
  }
  function go(name, i, ms) {
    var s = shot(name, i);
    cam.style.transitionDuration = still ? '0s' : (ms == null ? 1300 : ms) + 'ms';
    pinBox.style.setProperty('--k', s[2].toFixed(4)); // على اللافتات بس: لو انحط على الكاميرا ينحسب كل الرسم من جديد
    cam.style.transform = 'translate(' + s[0].toFixed(1) + 'px,' + s[1].toFixed(1) + 'px) scale(' + s[2].toFixed(4) + ')';
  }

  // ===== مقاسات الصفحة، مرة وحدة =====
  var keys = [], vh = 0, vw = 0, line = [];
  // مكان العربة على السهم في كل قسم: 0 الذيل، 1..N المحطات، N+1 الرأس
  var CART = { hero: 0, gates: N, square: N + .02, kiosk: N + .05, line: N + .08, head: N + .8 }, spot = function (n) { return n === 'trip' ? pick + 1 : CART[n]; }; // في قسم اللقاءات: عند المحطة المختارة
  function measure() {
    var y = window.scrollY; vh = window.innerHeight; vw = stage.clientWidth;
    var last = root.scrollHeight - vh, bar = window.innerHeight - stage.clientHeight; keys = []; line = [];
    secs.forEach(function (s) {
      var n = s.getAttribute('data-stop'), t = s.getBoundingClientRect().top + y, h = s.offsetHeight;
      S[n] = { el: s, area: area(s), top: t, y0: t - bar };
      line.push([t, n]);
      keys.push([n === 'hero' ? 0 : n === 'trip' ? t - bar : Math.min(last, t + h / 2 - vh / 2), n]);
    });
  }
  function where(y) { // [مكان العربة، رقم القسم بالكسور]
    var K = keys, i = 1; while (i < K.length && y >= K[i][0]) i++;
    if (i === K.length) return [spot(K[i - 1][1]), NAMES.indexOf(K[i - 1][1])];
    var A = K[i - 1], B = K[i], t = ramp(y, A[0], B[0]);
    // توقف قليل عند القسم، وتمشي بين قسمين
    return [mix(spot(A[1]), spot(B[1]), soft(ramp(t, .16, .84))), mix(NAMES.indexOf(A[1]), NAMES.indexOf(B[1]), t)];
  }
  var NAMES = ['hero', 'trip', 'gates', 'square', 'kiosk', 'line', 'head'];

  // ===== الحياة المربوطة بالتمرير =====
  var cart = $('[data-rs-cart]'), walks = $$('[data-rs-walk]'), veil = $('[data-rs-veil]'), glow = $('[data-rs-glow]'), orb = $('[data-rs-orb]'), was = {};
  function set(el, key, prop, v) { if (el && was[key] !== v) { was[key] = v; el.style[prop] = v; } }
  var T = function (x, y) { return 'translate(' + (x - V[0]).toFixed(1) + 'px,' + (y - V[1]).toFixed(1) + 'px)'; };
  function curve(u, ks) { for (var i = 1; i < ks.length; i++) if (u <= ks[i][0]) return mix(ks[i - 1][1], ks[i][1], ramp(u, ks[i - 1][0], ks[i][0])); return ks[ks.length - 1][1]; }
  function paint(c, u) {
    var i = Math.min(D.route.length - 2, Math.floor(c)), A = D.route[i], B = D.route[i + 1], f = c - i;
    set(cart, 'c', 'transform', T(mix(A[0], B[0], f), mix(A[1], B[1], f)));
    walks.forEach(function (w, k) { var W = D.walks[k], p = ramp(u, 1.3 + k * .14, 2 + k * .14); set(w, 'w' + k, 'transform', T(mix(W[0][0], W[1][0], p), mix(W[0][1], W[1][1], p))); });
    // النهار يمشي للغروب، وحافة السهم تتوهج. الوضع الداكن ليل كامل (rise.css)
    var d = curve(u, [[0, 0], [4, 0], [4.8, .8], [5, .84], [6, .92]]);
    set(veil, 'v', 'opacity', d.toFixed(3)); set(glow, 'g', 'opacity', ramp(u, 4.1, 4.9).toFixed(3));
    var o = ramp(u, 0, 1.6); set(orb, 'op', 'opacity', (1 - ramp(u, 1.3, 1.7)).toFixed(2)); set(orb, 'o', 'transform', 'translate(' + (o * vw * -.1).toFixed(1) + 'px,' + (o * vh * .12).toFixed(1) + 'px)');
  }

  function choose(i) {
    pick = i;
    cards.forEach(function (c, k) { c.classList.toggle('on', k === i); });
    pins.forEach(function (p, k) { p.tabIndex = k === i ? 0 : -1; if (k === i) p.setAttribute('aria-current', 'true'); else p.removeAttribute('aria-current'); });
    labels.forEach(function (l, k) { l.hidden = k !== i; });
    btns.forEach(function (b) { b.setAttribute('aria-disabled', String(+b.getAttribute('data-go') < 0 ? i === 0 : i === N - 1)); });
    light();
    if (stop === 'trip') go('trip', i, 950);
  }
  function light() { towers.forEach(function (t) { t.classList.toggle('on', stop === 'trip' && +t.getAttribute('data-t') === pick); }); }
  // نوافذ البرج المختار تضيء دورًا دورًا، مرة مع كل اختيار
  function rekindle(i) {
    var l = !still && $('.rs-cam .tw[data-t="' + i + '"] .lift'); if (!l || !l.animate) return;
    l.animate([{ transform: 'translateY(var(--h))' }, { transform: 'none' }], { duration: 900, easing: 'steps(' + (l.style.getPropertyValue('--f') || 20) + ')' });
  }
  function setStop(name) {
    if (name === stop) return;
    var first = !stop; stop = name; stage.setAttribute('data-at', name); light();
    go(name, Math.max(0, pick), first ? 0 : undefined);
  }
  // إطار واحد لكل شي: الوقفة، ثم العربة تلحق التمرير بنعومة
  var frame = 0, now = null;
  function tick() {
    frame = 0;
    var y = window.scrollY, l = y + vh * .55, cur = 'hero';
    for (var i = 0; i < line.length; i++) if (line[i][0] < l) cur = line[i][1];
    setStop(cur);
    var to = where(y);
    if (!now || still) now = to; else {
      var a = to[0] - now[0], b = to[1] - now[1];
      now = Math.abs(a) < .002 && Math.abs(b) < .002 ? to : [now[0] + a * .14, now[1] + b * .14];
    }
    paint(now[0], now[1]);
    if (now !== to) frame = requestAnimationFrame(tick);
  }
  var wake = function () { if (!frame) frame = requestAnimationFrame(tick); };
  window.addEventListener('scroll', wake, { passive: true });

  // ===== المحطات: بالأزرار والأسهم والضغط على برج. الصفحة ما تتحرك =====
  var talk = 0;
  function visit(i) {
    i = clamp(i, 0, N - 1);
    if (i !== pick) { choose(i); rekindle(i); wake(); }
    clearTimeout(talk); talk = setTimeout(function () {
      var q = function (c) { var e = cards[i].querySelector(c); return e ? e.textContent.trim() : ''; };
      live.textContent = [labels[i].textContent, q('h3'), q('.rs-d'), q('.rs-c b') + ' ' + q('.rs-c span')].filter(Boolean).join('. ');
    }, 500);
  }
  if (N && btns.length) {
    $('[data-rs-step]').hidden = false;
    btns.forEach(function (b) { b.addEventListener('click', function () { if (b.getAttribute('aria-disabled') !== 'true') visit(pick + +b.getAttribute('data-go')); }); });
    pins.forEach(function (p, i) { p.addEventListener('click', function () { visit(i); }); });
    towers.forEach(function (t) { t.addEventListener('click', function () { if (stop !== 'hero' && stop !== 'trip') return;
      // من الواجهة: الزائر طلب البرج، فتنزل الصفحة لقسمه
      visit(+t.getAttribute('data-t')); if (stop === 'hero') window.scrollTo({ top: S.trip.y0 + 1, behavior: still ? 'auto' : 'smooth' });
    }); });
    // الأسهم تشتغل لما يكون التركيز على الأزرار أو على رقم محطة. السهم يمشي لليمين بأي لغة، فاليمين هو «التالي»
    var arrows = function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !/^(Arrow(Left|Right)|Home|End)$/.test(e.key)) return;
      e.preventDefault(); visit(e.key === 'Home' ? 0 : e.key === 'End' ? N - 1 : pick + (e.key === 'ArrowRight' ? 1 : -1));
      if (pins.indexOf(e.target) >= 0) pins[pick].focus({ preventScroll: true });
    };
    $('[data-rs-step]').addEventListener('keydown', arrows);
    pins.forEach(function (p) { p.addEventListener('keydown', arrows); });
    choose(pick);
  }

  // ===== العدّاد: الرقم الصحيح مكتوب في الصفحة أصلًا، ويعدّ له مع إضاءة الأبراج. ينتهي بعد ثانيتين بالكثير حتى لو الجهاز بطيء =====
  var sum = $('[data-rs-sum]'), STEP = 100, DUR = 700;
  if (!still && sum && !document.hidden && window.scrollY < 80) {
    var end = sum.textContent, done = false, t0 = performance.now(), finish = function () { done = true; sum.textContent = end; };
    requestAnimationFrame(function step() {
      if (done) return;
      var el = performance.now() - t0 - 250, s = D.before || 0;
      if (el >= (N - 1) * STEP + DUR) return finish();
      for (var i = 0; i < N; i++) s += Math.floor(D.n[i] * ramp(el - i * STEP, 0, DUR));
      sum.textContent = String(s); requestAnimationFrame(step);
    });
    setTimeout(finish, 1900);
  }

  measure(); tick();
  if (!still) requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.add('rs-ready'); }); });
  function again() { measure(); go(stop, Math.max(0, pick), 0); wake(); }
  if ('ResizeObserver' in window) { var ro = 0; new ResizeObserver(function () { clearTimeout(ro); ro = setTimeout(again, 60); }).observe($('.rs-flow')); }
  window.addEventListener('load', again);
  var rs = 0, lastW = window.innerWidth;
  window.addEventListener('resize', function () { clearTimeout(rs); rs = setTimeout(function () { if (phone.matches && window.innerWidth === lastW) return; lastW = window.innerWidth; again(); }, 120); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(again);
})();
