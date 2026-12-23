// شكل «الأعماق»: قائمة الجوال، والمسبار، والأسراب (تتقدم مع التمرير وتنفتح حول الإصبع)، والفقاعات، والمحار، والبوصلة.
// التمرير طبيعي بالكامل، وكل الحركة transform. مع «تقليل الحركة» كل شي ثابت في وضعه الأخير وكل الروابط والبطاقات تشتغل.
(function () {
  var root = document.documentElement, mq = function (q) { return window.matchMedia(q); }, arr = function (x) { return Array.prototype.slice.call(x); };
  // ===== قائمة الجوال =====
  var top = document.querySelector('[data-dp-top]'), btn = top && top.querySelector('.dp-menu'), nav = document.getElementById('dp-nav');
  if (btn && nav) {
    btn.hidden = false;
    var toggle = function (on, back) {
      if (on) root.style.setProperty('--dp-navtop', top.getBoundingClientRect().bottom + 'px');
      root.classList.toggle('dp-open', on); btn.setAttribute('aria-expanded', String(on));
      if (on) { var f = nav.querySelector('a'); if (f) f.focus({ preventScroll: true }); } else if (back) btn.focus();
    };
    btn.addEventListener('click', function () { toggle(!root.classList.contains('dp-open')); });
    document.addEventListener('keydown', function (e) {
      if (!root.classList.contains('dp-open')) return;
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

  var home = document.querySelector('[data-dp-home]'); if (!home) return;
  var still = !root.classList.contains('js-motion'), rtl = getComputedStyle(home).direction === 'rtl';
  var stops = arr(home.querySelectorAll('[data-dp-stop]')), links = arr(home.querySelectorAll('[data-dp-to]')), lead = home.querySelector('[data-dp-lead]');
  var bubs = arr(home.querySelectorAll('[data-dp-bub]')), floats = arr(home.querySelectorAll('[data-dp-float]')), ndl = home.querySelector('[data-dp-needle]'), hero = stops[0], piles = arr(home.querySelectorAll('.prl')).map(function (g) { return { el: g }; });
  var schools = arr(home.querySelectorAll('[data-dp-school]')).map(function (li, i) { var box = li.querySelector('[data-dp-fish]'); return { li: li, box: box, svg: arr(box.children), dir: i % 2 ? 1 : -1, w: +getComputedStyle(li).getPropertyValue('--sw') }; });

  // المواضع تنقاس مرة، وتنقاس من جديد لو تغيّر المقاس: ولا قراءة تخطيط أثناء التمرير
  var vh = 0, M = {};
  function measure() {
    vh = window.innerHeight; var y = window.scrollY, at = function (el) { var r = el.getBoundingClientRect(); return [r.top + y, r.height]; };
    M.stops = stops.map(function (s) { return at(s)[0]; }); M.end = root.scrollHeight - vh;
    M.wl = at(hero)[0] + (parseFloat(getComputedStyle(home.querySelector('.dp-sky')).height) || 300);
    M.top = top ? top.offsetHeight : 0;
    schools.forEach(function (s) { var a = at(s.li); s.y = a[0]; s.h = s.box.offsetHeight; s.g = s.box.offsetWidth; });
    M.bubs = bubs.map(function (b) { return at(b.parentNode); }); M.floats = floats.map(function (f) { return at(f.parentNode); });
    M.piles = piles.map(function (g) { return at(g.el.ownerSVGElement); }); if (ndl) M.ndl = at(ndl.ownerSVGElement)[0]; M.step = links[0].offsetHeight;
  }
  var cur = -1;
  function frame() {
    var y = window.scrollY, line = y + vh * .45, i = 0, k, n = M.stops.length;
    var un = y + M.top * .6 > M.wl; if (un !== M.un) { M.un = un; root.classList.toggle('dp-under', un); }
    for (k = 0; k < n; k++) if (M.stops[k] <= line) i = k;
    if (y >= M.end - 4) i = n - 1;
    if (i !== cur) { cur = i; home.setAttribute('data-at', stops[i].getAttribute('data-dp-stop')); links.forEach(function (a, j) { if (j === i) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); }
    // المسبار ينزل مع العمق، ويوصل كل علامة لما يوصل قسمها
    var a = M.stops[i], b = i < n - 1 ? M.stops[i + 1] : M.end + vh * .45, f = i === n - 1 ? 0 : Math.max(0, Math.min(1, (line - a) / Math.max(1, b - a)));
    if (y < 4) f = 0;
    lead.style.transform = 'translateY(' + ((i + (still ? 0 : f)) * M.step).toFixed(1) + 'px)';
    if (still) return;
    schools.forEach(function (s) {
      var out = s.y > y + vh + 260 || s.y + s.h < y - 260; if (out !== s.out) { s.out = out; s.box.classList.toggle('far', out); } if (out) return;
      // p: -1 تحت الشاشة، 0 وسطها، 1 فوقها. المقدمة تتقدم أكثر من الذيل فينمد السرب وينضم، ويلف لفة خفيفة
      var p = Math.max(-1, Math.min(1, (y + vh / 2 - s.y - s.h / 2) / (vh * .75))), g = s.g, d = s.dir;
      s.svg.forEach(function (v, j) { v.style.transform = 'translate3d(' + (d * p * g * [.075, .035, 0][j]).toFixed(1) + 'px,' + (Math.sin(p * 2.6 + j * .9) * g * .012 - Math.sin(j * .9) * g * .012).toFixed(1) + 'px,0) rotate(' + (d * p * -2.4).toFixed(2) + 'deg)'; });
    });
    // السرب والمحار البعيد عن الشاشة ما ينرسم: كل سمكة عنصر لحاله، وهذا يخفف التمرير على الجوال
    piles.forEach(function (g, j) { var m = M.piles[j], out = m[0] > y + vh + 400 || m[0] + m[1] < y - 400; if (out !== g.out) { g.out = out; g.el.classList.toggle('far', out); } });
    bubs.forEach(function (el, j) { var m = M.bubs[j]; if (m[0] > y + vh || m[0] + m[1] < y) return; el.style.transform = 'translate3d(0,' + (-(y + vh - m[0]) * .07 * (+el.getAttribute('data-dp-bub'))).toFixed(1) + 'px,0)'; });
    floats.forEach(function (el, j) { var m = M.floats[j]; if (m[0] > y + vh || m[0] + m[1] < y) return; var p = (y + vh / 2 - m[0] - m[1] / 2) / vh; el.style.transform = 'translate3d(0,' + (p * -34).toFixed(1) + 'px,0) rotate(' + (p * 7 * (+el.getAttribute('data-dp-float'))).toFixed(2) + 'deg)'; });
    if (ndl && M.ndl < y + vh && M.ndl > y - 400) ndl.style.transform = 'rotate(' + (35 + (M.ndl + 120 - y - vh * .5) * .22).toFixed(1) + 'deg)';
  }
  var q = 0;
  window.addEventListener('scroll', function () { if (!q) q = requestAnimationFrame(function () { q = 0; frame(); }); }, { passive: true });
  function again() { measure(); frame(); }
  again();
  var rs = 0; window.addEventListener('resize', function () { clearTimeout(rs); rs = setTimeout(again, 120); });
  window.addEventListener('load', again); if (document.fonts && document.fonts.ready) document.fonts.ready.then(again);
  if ('ResizeObserver' in window) new ResizeObserver(function () { clearTimeout(rs); rs = setTimeout(again, 120); }).observe(home);

  // ===== بطاقة السرب =====
  var opened = null;
  function card(s, on) {
    var b = s.li.querySelector('.dp-tag button'), c = s.li.querySelector('.dp-card');
    if (on && opened && opened !== s) card(opened, false);
    c.classList.remove('end'); c.classList.toggle('on', on); b.setAttribute('aria-expanded', String(on)); opened = on ? s : null;
    if (on) { var r = c.getBoundingClientRect(); if (r.left < 8 || r.right > window.innerWidth - 8) c.classList.add('end'); }
  }
  schools.forEach(function (s) {
    s.li.querySelector('.dp-tag button').addEventListener('click', function () { card(s, opened !== s); if (opened === s) startle(s); });
    s.box.addEventListener('click', function () { card(s, opened !== s); });
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && opened) { var b = opened.li.querySelector('button'); card(opened, false); b.focus(); } });
  document.addEventListener('click', function (e) { if (opened && !opened.li.contains(e.target)) card(opened, false); });

  // ===== السرب ينفتح حول المؤشر أو الإصبع ويرجع: يتحرك سمك السرب الملموس بس =====
  var live = null, px = 0, py = 0, on = false, run = 0, fish = null;
  function load(s) {
    if (!s.fish) s.fish = arr(s.box.querySelectorAll('use')).map(function (u) { var t = u.getAttribute('transform'), m = t.match(/-?[\d.]+/g); return { u: u, x: +m[0], y: +m[1], r: +m[2], dx: 0, dy: 0, vx: 0, vy: 0, at: t }; });
    return s.fish;
  }
  function settle() { if (fish) fish.forEach(function (f) { f.dx = f.dy = f.vx = f.vy = 0; f.u.setAttribute('transform', f.at); }); }
  function step() {
    var busy = false, R = 120;
    fish.forEach(function (f) {
      var tx = 0, ty = 0;
      if (on) { var ax = f.x - px, ay = f.y - py, d = Math.sqrt(ax * ax + ay * ay) || 1; if (d < R) { var k = (R - d) * .82; tx = (ax / d) * k; ty = (ay / d) * k; } }
      f.vx = (f.vx + (tx - f.dx) * .13) * .72; f.vy = (f.vy + (ty - f.dy) * .13) * .72; f.dx += f.vx; f.dy += f.vy;
      var moving = Math.abs(f.vx) + Math.abs(f.vy) > .06 || Math.abs(tx - f.dx) + Math.abs(ty - f.dy) > .4;
      if (moving) { busy = true; f.moved = true; f.u.setAttribute('transform', 'translate(' + (f.x + f.dx).toFixed(1) + ' ' + (f.y + f.dy).toFixed(1) + ')rotate(' + (f.r + Math.max(-28, Math.min(28, f.vy * 3))).toFixed(0) + ')'); }
      else if (f.moved && !tx && !ty) { f.moved = false; f.dx = f.dy = 0; f.u.setAttribute('transform', f.at); }
    });
    run = busy ? requestAnimationFrame(step) : 0;
  }
  function touch(s, x, y) {
    if (still) return;
    if (live !== s) { settle(); live = s; fish = load(s); }
    var r = s.box.getBoundingClientRect(), k = s.w / r.width; px = (x - r.left) * k; py = (y - r.top) * k; on = true;
    if (!run) run = requestAnimationFrame(step);
  }
  function leave() { on = false; if (live && !run) run = requestAnimationFrame(step); }
  function startle(s) { var r = s.box.getBoundingClientRect(); touch(s, r.left + r.width / 2, r.top + r.height / 2); setTimeout(leave, 420); }
  schools.forEach(function (s) {
    s.box.addEventListener('pointermove', function (e) { touch(s, e.clientX, e.clientY); }); s.box.addEventListener('pointerdown', function (e) { touch(s, e.clientX, e.clientY); });
    ['pointerleave', 'pointercancel'].forEach(function (n) { s.box.addEventListener(n, function () { setTimeout(leave, 160); }); });
    s.li.querySelector('.dp-tag button').addEventListener('focus', function () { if (this.matches(':focus-visible')) startle(s); });
  });

  // ===== المحار ينفتح مرة وحدة لما يوصله الزائر =====
  var beds = arr(home.querySelectorAll('[data-dp-open]'));
  if (!still && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { threshold: .35 });
    beds.forEach(function (b) { b.classList.add('shut'); io.observe(b); });
  }
})();
