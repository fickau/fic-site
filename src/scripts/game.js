// شكل «اللعبة»: قائمة الجوال، والمشي. التمرير طبيعي بالكامل: نقرأ موضعه ونحرك العالم أفقيًا بـ transform.
// العدّاد = مجموع حضور اللقاءات اللي عدّى الطالب كومتها (ومعها اللقاءات الأقدم من الرسم)، فهو صحيح في أي موضع وفي الاتجاهين.
// الزائر يختار لقاء بالضغط على كومته أو بالأزرار أو بالأسهم: الصفحة تنزل للموضع اللي يوقف فيه الطالب عند الكومة. مع «تقليل الحركة» ينسحب شريط المشهد بدل الصفحة.
(function () {
  var root = document.documentElement, mq = function (q) { return window.matchMedia(q); };
  // ===== قائمة الجوال =====
  var top = document.querySelector('[data-gm-top]'), btn = top && top.querySelector('.gm-menu'), nav = document.getElementById('gm-nav');
  if (btn && nav) {
    btn.hidden = false;
    var toggle = function (on, back) {
      if (on) root.style.setProperty('--gm-navtop', top.getBoundingClientRect().bottom + 'px');
      root.classList.toggle('gm-open', on); btn.setAttribute('aria-expanded', String(on));
      if (on) { var f = nav.querySelector('a'); if (f) f.focus({ preventScroll: true }); } else if (back) btn.focus();
    };
    btn.addEventListener('click', function () { toggle(!root.classList.contains('gm-open')); });
    document.addEventListener('keydown', function (e) {
      if (!root.classList.contains('gm-open')) return;
      if (e.key === 'Escape') toggle(false, true);
      if (e.key === 'Tab') {
        var ls = nav.querySelectorAll('a'), last = ls[ls.length - 1], at = document.activeElement;
        if (!e.shiftKey && at === last) { e.preventDefault(); btn.focus(); }
        else if (e.shiftKey && at === btn) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && at === btn) { e.preventDefault(); ls[0].focus(); }
      }
    });
    var wideNav = mq('(min-width: 1101px)');
    if (wideNav.addEventListener) wideNav.addEventListener('change', function () { toggle(false); });
  }

  var walk = document.querySelector('[data-gm-walk]');
  if (!walk) return;
  var q = function (s, el) { return (el || walk).querySelector(s); }, all = function (s, el) { return Array.prototype.slice.call((el || walk).querySelectorAll(s)); };
  var stage = q('[data-gm-stage]'), world = q('[data-gm-world]'), man = q('[data-gm-man]'), far = q('[data-gm-far]'), mid = q('[data-gm-mid]');
  var sumEl = q('[data-gm-sum]'), atEl = q('[data-gm-at]'), bar = q('[data-gm-bar]'), hint = q('[data-gm-hint]'), hud = q('.gm-hud');
  var board = q('[data-gm-bd]'), meets = q('[data-gm-meets]'), term = q('.gm-term'), strip = q('[data-gm-scroll]'), cards = all('[data-gm-cards] > li'), goes = all('[data-gm-bd] button'), live = q('[data-gm-live]');
  var before = board ? +board.getAttribute('data-before') : 0, pick = 0, aim = -1, aimT = 0, talk = 0, m0 = 0, seen = [0, 0];
  var sts = all('.gm-pile'), picks = all('.gm-pile button'), N = sts.length, L = {}; all('[data-l]', man).forEach(function (n) { L[n.getAttribute('data-l')] = n; });
  var sign = getComputedStyle(walk).direction === 'rtl' ? 1 : -1;
  var coins = [], flags = [], steps = [], u = 1, max = 0, dist = 1, wx = 0, base = 0;
  var k = 0, passed = -1, last = 0, amp = 0, face = 1, idle = 0, raf = 0, first = true, moving = false, draft = 0, parts = [], view = 0, floor = 0;
  var on = function () { return root.classList.contains('gm-run'); };

  // موضع بداية العنصر على خط المشي (من يمين العالم في العربي)
  function start(el) { var a = el.getBoundingClientRect(), w = world.getBoundingClientRect(); return sign > 0 ? w.right - a.right : a.left - w.left; }
  function measure() {
    if (!on()) return;
    draft = parseFloat(getComputedStyle(root).getPropertyValue('--gm-draft')) || 0;
    u = q('.gm-tail').getBoundingClientRect().width / 40 || 1;
    view = stage.clientWidth; max = Math.max(1, world.offsetWidth - view); dist = Math.max(1, walk.offsetHeight - stage.offsetHeight);
    wx = (parseFloat(getComputedStyle(man)[sign > 0 ? 'right' : 'left']) || 0) + 60 * u;
    floor = stage.offsetHeight - (parseFloat(getComputedStyle(man).bottom) || 0) - 10 * u;
    base = walk.getBoundingClientRect().top + window.pageYOffset - (parseFloat(getComputedStyle(stage).top) || 0);
    var c = []; flags = []; steps = [];
    sts.forEach(function (li) {
      var x = start(li);
      all('g[data-x]', li).forEach(function (g) { c.push([x + g.getAttribute('data-x') * u, g]); });
      flags.push([x + li.offsetWidth + 4 * u, +li.getAttribute('data-n'), li]); // الراية ترتفع لما يعدّي آخر الكومة
    });
    if (term) {
      m0 = start(meets); JSON.parse(term.getAttribute('data-steps')).forEach(function (s) { steps.push([m0 + s[0] * u, m0 + s[1] * u, s[2]]); });
      // اللافتة تظهر لما تطلع لافتة البداية من مكانها، وتختفي قبل لافتة أول بوابة
      var bs = parseFloat(getComputedStyle(board)[sign > 0 ? 'right' : 'left']) || 0, g0 = q('.gm-gt .gm-sign'), big = q('.gm-big');
      seen = [Math.min(flags[0][0] - wx - 40 * u, start(big) + big.offsetWidth - bs + 4), g0 ? start(g0) - bs - board.offsetWidth - 8 : 1e9];
    }
    parts = sts.concat(all('.gm-start'), all('.gm-gt')).map(function (n) { var x = start(n); return [x, x + n.offsetWidth, n, null]; });
    coins = c; first = true; draw();
  }
  // ارتفاع الأرض تحت الطالب: قفزة خفيفة عند كل درجة
  function ground(x) {
    var h = 0, R = 34 * u;
    for (var i = 0; i < steps.length; i++) for (var e = 0; e < 2; e++) {
      var t = (x - steps[i][e] + R) / (2 * R), up = e ? -steps[i][2] : steps[i][2];
      if (t >= 1) h += up; else if (t > 0) h += up * t * t * (3 - 2 * t) + 26 * Math.sin(Math.PI * t);
    }
    return h;
  }
  function pose(x, h, ty) {
    var a = (x / u) * 0.052, s = Math.sin(a), c = Math.cos(a), r = function (n, v) { L[n].style.transform = 'rotate(' + v.toFixed(1) + 'deg)'; };
    r('t1', -30 * s * amp); r('t2', 30 * s * amp); r('s1', (Math.max(0, c) * 46 + 4) * amp); r('s2', (Math.max(0, -c) * 46 + 4) * amp);
    r('a1', 30 * s * amp); r('a2', -30 * s * amp);
    L.b.style.transform = 'translateY(' + (-3.2 * Math.abs(c) * amp).toFixed(1) + 'px) rotate(' + (3 * amp).toFixed(1) + 'deg)';
    man.style.transform = 'translate3d(0,' + (ty - h * u).toFixed(1) + 'px,0) scaleX(' + (sign > 0 ? -face : face) + ')';
  }
  // نطة العملة: خمس عملات جاهزة فوق المشهد يتناوبن، بدل ما تتحرك كل العملات
  var pool = [], turn = 0, lit = 0;
  function spark(x, g, ty) {
    var now = performance.now(); if (!man.animate || now - lit < 90) return; lit = now;
    if (!pool.length) for (var i = 0; i < 5; i++) { var w = document.createElement('div'); w.className = 'gm-spk'; w.setAttribute('aria-hidden', 'true'); w.innerHTML = '<svg viewBox="-11 -11 22 22"><use href="#gm-c"/></svg>'; stage.appendChild(w); pool.push(w); }
    var n = pool[turn % 5], us = g.children, y = us[(turn * 2) % us.length].getAttribute('y') * g.closest('.gm-pile').getAttribute('data-k'), r = 9 * u; turn++;
    var at = 'translate3d(' + ((sign > 0 ? view - x : x) - r).toFixed(1) + 'px,' + (floor + ty + y * u - r).toFixed(1) + 'px,0) ';
    n.animate([{ opacity: 1, transform: at + 'scale(1.1)' }, { opacity: 0, transform: at + 'translateY(' + (-44 * u).toFixed(0) + 'px) scale(1.5)' }], { duration: 420, easing: 'ease-out' });
  }
  function draw() {
    raf = 0; if (!on()) return;
    // شريط «نسخة أولية» يطلع مع أول التمرير، فالمشهد ينزل بقدره ويبقى الطالب والأرض في مكانهم
    var ty = Math.min(draft, Math.max(0, window.pageYOffset)).toFixed(1) + 'px';
    var p = Math.min(1, Math.max(0, (window.pageYOffset - base) / dist)), s = p * max, x = wx + s, d = s - last, f = 1200 * u, g = 900 * u;
    if (Math.abs(d) > .2) { face = d < 0 ? -1 : 1; idle = 0; moving = true; } else idle++;
    if (first) { amp = 0; face = 1; moving = false; }
    amp += ((moving && idle < 6 ? 1 : 0) - amp) * .2; if (amp < .02) { amp = 0; moving = false; }
    world.style.transform = 'translate3d(' + (sign * s).toFixed(1) + 'px,' + ty + ',0)';
    mid.style.transform = 'translate3d(' + (sign * ((s * .45) % f)).toFixed(1) + 'px,' + ty + ',0)';
    far.style.transform = 'translate3d(' + (sign * ((s * .16) % g)).toFixed(1) + 'px,' + ty + ',0)';
    if (d || first || amp || draft) pose(x, ground(x), parseFloat(ty));
    parts.forEach(function (o) { var v = o[1] > s - view * .3 && o[0] < s + view * 1.3; if (v !== o[3]) { o[3] = v; o[2].classList.toggle('away', !v); } });
    // العملات: نمشي بالمؤشر من مكانه، وما نلمس إلا اللي بين الموضعين
    var jump = first || Math.abs(d) > view * .6;
    while (k < coins.length && coins[k][0] <= x) { if (!jump) spark(coins[k][0] - s, coins[k][1], parseFloat(ty)); coins[k++][1].setAttribute('class', 'got'); }
    while (k > 0 && coins[k - 1][0] > x) coins[--k][1].removeAttribute('class');
    if (board) {
      board.style.transform = 'translate3d(' + (-sign * (s - m0)).toFixed(1) + 'px,0,0)'; board.classList.toggle('on', s >= seen[0] && s <= seen[1]);
      for (var c = 0; c < N - 1 && flags[c][0] + 40 * u < x; ) c++;
      if (c !== pick) choose(c);
    }
    var n = 0, sum = before; while (n < flags.length && flags[n][0] <= x) sum += flags[n++][1];
    if (n !== passed) {
      flags.forEach(function (w, i) { w[2].classList.toggle('done', i < n); });
      sumEl.textContent = sum; 
      hud.classList.remove('hit'); if (!first && n > passed) { void hud.offsetWidth; hud.classList.add('hit'); }
      passed = n;
    }
    var pr = 0; if (flags.length) { var a0 = n ? flags[n - 1][0] : wx, b0 = n < flags.length ? flags[n][0] : 0; pr = n < flags.length ? (n + (x - a0) / (b0 - a0)) / flags.length : 1; }
    bar.style.transform = 'scaleX(' + pr.toFixed(4) + ')';
    if (hint) hint.classList.toggle('off', s > 40);
    last = s; first = false;
    if (amp) ask();
  }
  // ===== اللقاء المختار =====
  function choose(i) {
    pick = i; atEl.textContent = i + 1;
    cards.forEach(function (c, j) { c.classList.toggle('on', j === i); });
    picks.forEach(function (b, j) { b.tabIndex = j === i ? 0 : -1; if (j === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    goes.forEach(function (b) { b.setAttribute('aria-disabled', String(+b.getAttribute('data-go') < 0 ? i === 0 : i === N - 1)); });
  }
  function visit(i) {
    i = Math.min(N - 1, Math.max(0, i)); aim = i; clearTimeout(aimT); aimT = setTimeout(function () { aim = -1; }, 900);
    if (on()) window.scrollTo({ top: base + (Math.max(0, flags[i][0] + 28 * u - wx) / max) * dist, behavior: 'smooth' });
    else { choose(i); var a = sts[i].getBoundingClientRect(), b = strip.getBoundingClientRect(); strip.scrollLeft += a.left + a.width / 2 - b.left - b.width / 2; }
    clearTimeout(talk); talk = setTimeout(function () { live.textContent = cards[i].querySelector('h3').textContent + '. ' + cards[i].querySelector('.gm-n b').textContent + ' ' + cards[i].querySelector('.gm-n span').textContent; }, 500);
  }
  if (N) {
    var cur = function () { return aim < 0 ? pick : aim; };
    goes.forEach(function (b) { b.hidden = false; b.addEventListener('click', function () { if (b.getAttribute('aria-disabled') !== 'true') visit(cur() + +b.getAttribute('data-go')); }); });
    picks.forEach(function (b, i) { b.addEventListener('click', function () { visit(i); }); });
    // الأسهم مع التركيز على الأزرار أو على كومة: «التالي» مع اتجاه المشي
    var arrows = function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !/^(Arrow(Left|Right)|Home|End)$/.test(e.key)) return;
      e.preventDefault(); visit(e.key === 'Home' ? 0 : e.key === 'End' ? N - 1 : cur() + ((e.key === 'ArrowLeft') === (sign > 0) ? 1 : -1));
      if (picks.indexOf(e.target) >= 0) picks[aim].focus({ preventScroll: true });
    };
    goes.concat(picks).forEach(function (b) { b.addEventListener('keydown', arrows); });
    choose(0);
  }

  function ask() { if (!raf) raf = requestAnimationFrame(draw); }
  window.addEventListener('scroll', function () { if (on()) { if (!moving) idle = 0; ask(); } }, { passive: true });

  // التركيز بلوحة المفاتيح داخل العالم: نمرّر الصفحة للمكان اللي يخلي الرابط وسط الشاشة
  world.addEventListener('focusin', function (e) {
    if (!on()) return;
    stage.scrollLeft = 0; world.scrollLeft = 0;
    // اللافتة ثابتة على الشاشة: لو هي مخفية نمشي للّقاء المختار. والكومة: نمشي لها
    if (board && board.contains(e.target)) { if (!board.classList.contains('on')) visit(pick); return; }
    if (picks.indexOf(e.target) >= 0) { if (aim < 0 && e.target.matches(':focus-visible')) visit(picks.indexOf(e.target)); return; }
    var r = e.target.getBoundingClientRect(), v = stage.getBoundingClientRect();
    if (r.left >= v.left + 8 && r.right <= v.right - 8 && Math.abs(window.pageYOffset - base) < dist) return;
    var s = Math.min(max, Math.max(0, start(e.target) + r.width / 2 - stage.clientWidth / 2));
    window.scrollTo(0, base + (s / max) * dist); ask();
  });

  // يتبع تغيير إعداد «تقليل الحركة» وتدوير الجوال
  var run = mq('(prefers-reduced-motion: no-preference) and (min-height: 480px)');
  function sync() {
    root.classList.toggle('gm-run', run.matches);
    if (!run.matches) { [world, mid, far, man, board].forEach(function (n) { if (n) n.style.transform = ''; }); coins.forEach(function (c) { c[1].removeAttribute('class'); }); sts.forEach(function (li) { li.classList.remove('done'); }); k = 0; passed = -1; last = 0; }
    else measure();
  }
  if (run.addEventListener) run.addEventListener('change', sync);
  var lastW = 0, lastH = 0;
  if ('ResizeObserver' in window) new ResizeObserver(function () { var w = stage.clientWidth, h = stage.offsetHeight; if (w !== lastW || h !== lastH) { lastW = w; lastH = h; measure(); } }).observe(stage);
  window.addEventListener('load', measure); window.addEventListener('fic:bar', measure);
  measure();

  // خط النهاية: دفعة عملات مرة وحدة لما يظهر
  var end = document.querySelector('[data-gm-end]'), burst = document.querySelector('[data-gm-burst]');
  if (end && burst && run.matches && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return; io.disconnect();
      var h = '';
      for (var i = 0; i < 22; i++) { var a = Math.PI * (.12 + .76 * (i / 21)), r = 130 + (i * 67) % 120; h += '<svg viewBox="-12 -12 24 24" style="--x:' + Math.round(Math.cos(a) * r * 1.5) + 'px;--y:' + Math.round(-Math.sin(a) * r) + 'px;--d:' + (i * 37) % 160 + 'ms"><use href="#gm-c"/></svg>'; }
      burst.innerHTML = h; setTimeout(function () { burst.innerHTML = ''; }, 2200);
    }, { threshold: .55 });
    io.observe(end);
  }
})();
