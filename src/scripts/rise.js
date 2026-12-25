// شكل «السهم»: قائمة الجوال، وشريط التقدم في الصفحات الداخلية، ومقطع الواجهة، والكاميرا اللي تنتقل لمكان كل قسم على السهم، وشريط أفلام اللقاءات (بالأزرار والأسهم والأبراج، وليس بالتمرير)، والعربة.
// التمرير طبيعي بالكامل. الكاميرا تحويل CSS واحد على المشهد، والعربة والزوار والغروب مربوطة بالتمرير (transform و opacity بس، وإطار واحد، وبلا قياس وقت التمرير).
// مع «تقليل الحركة» تنقطع اللقطة مباشرة بلا انتقال، والنوافذ مضيئة من البداية.
(function () {
  var root = document.documentElement, mq = function (q) { return window.matchMedia(q); };
  // ===== قائمة الجوال =====
  var top = document.querySelector('[data-rs-top]'), btn = top && top.querySelector('.rs-menu'), nav = document.getElementById('rs-nav');
  if (btn && nav) {
    btn.hidden = false;
    // في الجوال زر القائمة في الشريط السفلي (shell.js يضغط على زرنا)، والتركيز يرجع له
    var key = function () { var d = document.querySelector('.dock .dock-m'); return !btn.offsetParent && d ? d : btn; };
    var toggle = function (on, back) {
      if (on) root.style.setProperty('--rs-navtop', top.getBoundingClientRect().bottom + 'px');
      root.classList.toggle('rs-open', on); btn.setAttribute('aria-expanded', String(on));
      if (on) { var f = nav.querySelector('a'); if (f) f.focus({ preventScroll: true }); } else if (back) key().focus();
    };
    btn.addEventListener('click', function () { toggle(!root.classList.contains('rs-open')); });
    document.addEventListener('keydown', function (e) {
      if (!root.classList.contains('rs-open')) return;
      if (e.key === 'Escape') toggle(false, true);
      if (e.key === 'Tab') {
        var ls = [].filter.call(nav.querySelectorAll('a, button'), function (x) { return x.offsetParent; }), last = ls[ls.length - 1];
        var at = document.activeElement, k = key();
        if (!e.shiftKey && at === last) { e.preventDefault(); k.focus(); }
        else if (e.shiftKey && at === ls[0]) { e.preventDefault(); k.focus(); }
        else if (e.shiftKey && at === k) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && at === k) { e.preventDefault(); ls[0].focus(); }
      }
    });
    // رابط داخل الصفحة نفسها، أو الرجوع للصفحة من سجل المتصفح: القائمة ما تبقى مفتوحة
    nav.addEventListener('click', function (e) { var a = e.target.closest('a'); if (a && a.pathname === location.pathname) toggle(false); });
    window.addEventListener('pageshow', function (e) { if (e.persisted) toggle(false); });
    var wideNav = mq('(min-width: 1101px)');
    if (wideNav.addEventListener) wideNav.addEventListener('change', function () { toggle(false); });
  }

  // ===== الصفحات الداخلية: شريط السهم تحت الرأس يمتد مع التمرير =====
  var way = document.querySelector('[data-rs-way]');
  if (way) {
    var wf = 0, walk = function () { wf = 0; var m = root.scrollHeight - window.innerHeight; way.style.setProperty('--p', m > 200 ? Math.min(1, window.scrollY / m).toFixed(4) : 0); };
    window.addEventListener('scroll', function () { if (!wf) wf = requestAnimationFrame(walk); }, { passive: true });
    window.addEventListener('resize', walk); walk();
  }

  // ===== المشهد =====
  var home = document.querySelector('[data-rs-home]'), raw = document.getElementById('rs-data');
  if (!home || !raw) return;
  var D = JSON.parse(raw.textContent), $ = function (q) { return home.querySelector(q); }, $$ = function (q) { return Array.prototype.slice.call(home.querySelectorAll(q)); };
  var stage = $('[data-rs-stage]'), cam = $('[data-rs-cam]'), pinBox = $('.rs-pins'), secs = $$('[data-stop]'), say = $('[data-rs-say]'), film = $('[data-rs-film]'), roll = $('[data-rs-roll]');
  var towers = $$('.rs-cam .tw'), pins = $$('.rs-pin[data-t]'), cards = $$('[data-rs-cards] > li'), frames = $$('.rs-fr'), btns = $$('.rs-go');
  var still = !root.classList.contains('js-motion'), phone = mq('(max-width: 899px)'), rtl = getComputedStyle(home).direction === 'rtl';
  var N = D.n, stop = '', pick = N - 1, S = {}, V = D.view;
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); }, ramp = function (v, a, b) { return clamp((v - a) / (b - a), 0, 1); };
  var soft = function (t) { return t * t * (3 - 2 * t); }, mix = function (a, b, t) { return a + (b - a) * t; };

  // الجزء الفاضي من الشاشة لكل لقطة: على الكمبيوتر جنب اللوحة، وعلى الجوال فوقها. ينقاس مرة عند التحميل وتغيّر المقاس
  function area(sec) {
    var name = sec.getAttribute('data-stop'), W = stage.clientWidth, H = stage.clientHeight, sr = sec.getBoundingClientRect(), g = 40;
    // الشريط السفلي في الجوال يغطي آخر الشاشة: الرسم فوقه
    var dock = document.querySelector('.dock'), low = dock && dock.offsetHeight ? dock.offsetHeight + 14 : 0;
    if (name === 'hero') {
      var r = say.getBoundingClientRect(), hh = Math.min(H, sr.height);
      if (phone.matches) return [8, Math.min(hh - low - 130, r.bottom - sr.top + 12), W - 8, hh - low];
      return rtl ? [4, 24, r.left - 12, hh - 40] : [r.right + 12, 24, W - 4, hh - 40];
    }
    var pane = sec.querySelector('.rs-pane'), p = pane.getBoundingClientRect();
    if (phone.matches) {
      if (name === 'trip') return [6, $('.rs-intro').offsetHeight + 44, W - 6, Math.max(210, $('.rs-cards').getBoundingClientRect().top - sr.top - 14)];
      var up = p.top - sr.top - (sec.offsetHeight - window.innerHeight) / 2 - (window.innerHeight - H);
      return [10, 16, W - 10, Math.min(H * .6, Math.max(H * .44, up - 14)) - (name === 'line' ? 40 : 0)]; // لافتة أول محطة تحت الرسم تحتاج مكانًا
    }
    if (name === 'trip') { var ft = film.getBoundingClientRect().top - sr.top - 24; return rtl ? [g, 50, p.left - g, ft] : [p.right + g, 50, W - g, ft]; }
    return rtl ? [g, 40, p.left - g, H - 30] : [p.right + g, 40, W - g, H - 30];
  }
  function shot(name, i) {
    var a = S[name].area, aw = a[2] - a[0], ah = Math.max(90, a[3] - a[1]), b, foot = name === 'hero', max = 1.5;
    if (name === 'trip') { // المحطة: طيّة الشريط، والبرج تحتها، وطرف الجيران
      var p = D.route[Math.min(i + 1, D.route.length - 2)], half = phone.matches ? 125 : 250;
      b = [p[0] + 20 - half, p[1] - (phone.matches ? 135 : 170), p[0] + 20 + half, phone.matches ? Math.min(D.bases[i] + 24, p[1] + 250) : D.bases[i] + 40];
    } else { b = D.stops[name]; }
    var k = Math.min(aw / (b[2] - b[0]), ah / (b[3] - b[1]), max), x = (a[0] + a[2]) / 2 - ((b[0] + b[2]) / 2 - V[0]) * k;
    return [x, foot ? a[3] - (b[3] - V[1]) * k : (a[1] + a[3]) / 2 - ((b[1] + b[3]) / 2 - V[1]) * k, k];
  }
  function go(name, i, ms) {
    var s = shot(name, i);
    cam.style.transitionDuration = still ? '0s' : (ms == null ? 1000 : ms) + 'ms';
    pinBox.style.setProperty('--k', s[2].toFixed(4)); // على اللافتات بس: لو انحط على الكاميرا ينحسب كل الرسم من جديد
    cam.style.transform = 'translate(' + s[0].toFixed(1) + 'px,' + s[1].toFixed(1) + 'px) scale(' + s[2].toFixed(4) + ')';
  }

  // ===== مقاسات الصفحة، مرة وحدة =====
  var keys = [], vh = 0, vw = 0, line = [];
  // مكان العربة على السهم في كل قسم: 0 الذيل، 1..N المحطات، N+1 الرأس
  var CART = { hero: 0, gates: N, kiosk: N + .05, line: N + .08, head: N + .8 }, spot = function (n) { return n === 'trip' ? pick + 1 : CART[n]; }; // في قسم اللقاءات: عند المحطة المختارة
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
  var NAMES = ['hero', 'trip', 'gates', 'kiosk', 'line', 'head'];

  // ===== الحياة المربوطة بالتمرير =====
  var cart = $('[data-rs-cart]'), walks = $$('[data-rs-walk]'), veil = $('[data-rs-veil]'), glow = $('[data-rs-glow]'), orb = $('[data-rs-orb]'), clip = $('[data-rs-clip]'), land = $('[data-rs-ground]'), was = {};
  function set(el, key, prop, v) { if (el && was[key] !== v) { was[key] = v; el.style[prop] = v; } }
  var T = function (x, y) { return 'translate(' + (x - V[0]).toFixed(1) + 'px,' + (y - V[1]).toFixed(1) + 'px)'; };
  function curve(u, ks) { for (var i = 1; i < ks.length; i++) if (u <= ks[i][0]) return mix(ks[i - 1][1], ks[i][1], ramp(u, ks[i - 1][0], ks[i][0])); return ks[ks.length - 1][1]; }
  function paint(c, u) {
    var i = Math.min(D.route.length - 2, Math.floor(c)), A = D.route[i], B = D.route[i + 1], f = c - i;
    set(cart, 'c', 'transform', T(mix(A[0], B[0], f), mix(A[1], B[1], f)));
    walks.forEach(function (w, k) { var W = D.walks[k], p = ramp(u, 1.3 + k * .14, 2 + k * .14); set(w, 'w' + k, 'transform', T(mix(W[0][0], W[1][0], p), mix(W[0][1], W[1][1], p))); });
    // النهار يمشي للغروب، وحافة السهم تتوهج. الوضع الداكن ليل كامل (rise.css)
    var d = curve(u, [[0, 0], [3, 0], [3.8, .8], [4, .84], [5, .92]]);
    set(veil, 'v', 'opacity', d.toFixed(3)); set(glow, 'g', 'opacity', ramp(u, 3.1, 3.9).toFixed(3));
    // أول شاشة: المقطع وراء السهم والحي خطوط خفيفة. مع النزول يطلع النهار: يختفي المقطع ويكتمل الحي
    var day = ramp(u, .12, .7); set(clip, 'cl', 'opacity', (1 - day).toFixed(3)); set(land, 'gr', 'opacity', mix(.13, 1, day).toFixed(3)); set(clip, 'cv', 'visibility', day >= 1 ? 'hidden' : 'visible');
    var o = ramp(u, .3, 1.8); set(orb, 'op', 'opacity', Math.min(day, 1 - ramp(u, 1.5, 1.9)).toFixed(2)); set(orb, 'o', 'transform', 'translate(' + (o * vw * -.1).toFixed(1) + 'px,' + (o * vh * .12).toFixed(1) + 'px)');
    // في الجوال السهم تحت النص: يطلع مع الصفحة أول ما ينزل الزائر، ولا يختفي وراء اللوحات اللي تمرّ فوقه
    var lift = phone.matches && S.trip ? -Math.min(window.scrollY, vh * .45) * (1 - ramp(u, .5, .95)) : 0; set(cam, 'tr', 'translate', '0 ' + lift.toFixed(1) + 'px');
    play(day < .95);
  }

  // ===== مقطع الواجهة: الصورة أولًا، والمقطع بعد اكتمال الصفحة، وما دامت الواجهة ظاهرة. مع «تقليل الحركة» أو «توفير البيانات» يبدأ موقوفًا =====
  var vid = clip && clip.querySelector('video'), vb = $('[data-rs-vctl]'), ready = false, seen = false;
  var want = !(mq('(prefers-reduced-motion: reduce)').matches || (navigator.connection && navigator.connection.saveData));
  function ui() { vb.hidden = false; vb.setAttribute('aria-label', vb.getAttribute(want ? 'data-on' : 'data-off')); vb.classList.toggle('off', !want); }
  function play(on) {
    seen = on; if (!ready) return;
    if (!on || !want) { if (!vid.paused) vid.pause(); return; }
    if (!vid.paused) return;
    if (!vid.getAttribute('src')) vid.src = vid.getAttribute(mq('(max-width: 699px)').matches ? 'data-sm' : 'data-src');
    vid.muted = true; var p = vid.play(); if (p && p.catch) p.catch(function (e) { if (e && e.name === 'NotAllowedError') { want = false; ui(); } });
  }
  if (vid && vb) {
    vid.addEventListener('playing', function () { vid.classList.add('on'); });
    vb.addEventListener('click', function () { want = !want; ui(); play(true); });
    document.addEventListener('visibilitychange', function () { play(!document.hidden && stop === 'hero'); });
    var begin = function () { ready = true; ui(); play(seen); };
    if (document.readyState === 'complete') begin(); else window.addEventListener('load', begin, { once: true });
  }

  function choose(i, first) {
    pick = i;
    cards.forEach(function (c, k) { c.classList.toggle('on', k === i); });
    pins.forEach(function (p, k) { p.classList.toggle('on', k === i); });
    frames.forEach(function (f, k) { f.tabIndex = k === i ? 0 : -1; f.setAttribute('aria-selected', String(k === i)); });
    btns.forEach(function (b) { b.setAttribute('aria-disabled', String(+b.getAttribute('data-go') < 0 ? i === 0 : i === N - 1)); });
    // الإطار المختار في وسط الشريط: يتحرك الشريط وحده، والصفحة مكانها
    var f = frames[i]; if (f) { var x = f.offsetLeft - (roll.clientWidth - f.offsetWidth) / 2; if (first || still) roll.scrollLeft = x; else roll.scrollTo({ left: x, behavior: 'smooth' }); }
    light();
    if (stop === 'trip') go('trip', i, 800);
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
  var frame = 0, now = null, clock = 0;
  function tick() {
    // النعومة بالوقت وليس بعدد الإطارات، حتى لا تتأخر العربة والنهار على جهاز بطيء
    var ms = performance.now(), ease = 1 - Math.exp(-Math.min(400, frame ? ms - clock : 16) / 110); clock = ms; frame = 0;
    var y = window.scrollY, l = y + vh * .55, cur = 'hero';
    for (var i = 0; i < line.length; i++) if (line[i][0] < l) cur = line[i][1];
    setStop(cur);
    var to = where(y);
    if (!now || still) now = to; else {
      var a = to[0] - now[0], b = to[1] - now[1];
      now = Math.abs(a) < .002 && Math.abs(b) < .002 ? to : [now[0] + a * ease, now[1] + b * ease];
    }
    paint(now[0], now[1]);
    if (now !== to) frame = requestAnimationFrame(tick);
  }
  var wake = function () { if (!frame) frame = requestAnimationFrame(tick); };
  window.addEventListener('scroll', wake, { passive: true });

  // ===== شريط الأفلام: تبويبات. الصفحة ما تتحرك =====
  function visit(i, focus) {
    i = clamp(i, 0, N - 1);
    if (i !== pick) { choose(i); rekindle(i); wake(); }
    if (focus) frames[i].focus({ preventScroll: true });
  }
  if (N && frames.length) {
    roll.setAttribute('role', 'tablist');
    frames.forEach(function (f, i) {
      f.setAttribute('role', 'tab'); f.setAttribute('aria-controls', cards[i].id);
      cards[i].setAttribute('role', 'tabpanel'); cards[i].setAttribute('aria-labelledby', f.id); cards[i].parentNode.setAttribute('role', 'presentation');
      f.addEventListener('click', function (e) { e.preventDefault(); visit(i, true); });
      // الشريط يمشي يمينًا مثل السهم بأي لغة، فاليمين هو اللقاء الأحدث
      f.addEventListener('keydown', function (e) {
        if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
        if (e.key === ' ') { e.preventDefault(); return visit(i, true); }
        if (!/^(Arrow(Left|Right)|Home|End)$/.test(e.key)) return;
        e.preventDefault(); visit(e.key === 'Home' ? 0 : e.key === 'End' ? N - 1 : pick + (e.key === 'ArrowRight' ? 1 : -1), true);
      });
    });
    btns.forEach(function (b) { b.hidden = false; b.addEventListener('click', function () { if (b.getAttribute('aria-disabled') !== 'true') visit(pick + +b.getAttribute('data-go')); }); });
    towers.forEach(function (t) { t.addEventListener('click', function () { if (stop !== 'hero' && stop !== 'trip') return;
      // من الواجهة: الزائر طلب لقاء، فتنزل الصفحة لقسمه
      visit(+t.getAttribute('data-t')); if (stop === 'hero') window.scrollTo({ top: S.trip.y0 + 1, behavior: still ? 'auto' : 'smooth' });
    }); });
    choose(pick, true);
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
