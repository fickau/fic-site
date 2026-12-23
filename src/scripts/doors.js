// شكل «الأبواب»: فتح الأبواب وقفلها، والقائمة، وفتح بوابة «انضم للنادي» عند الوصول لها. الحركة كلها في CSS (src/styles/doors.css).
(function () {
  var root = document.documentElement, all = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  function set(door, on) {
    var b = door.querySelector('.dr-k'), box = door.querySelector('.dr-in');
    door.classList.toggle('open', on); door.classList.remove('aj');
    b.setAttribute('aria-expanded', String(on)); box.inert = !on;
  }
  var doors = all('[data-dr-door]');
  doors.forEach(function (d) {
    var b = d.querySelector('.dr-k');
    d.querySelector('.dr-in').inert = true;
    b.addEventListener('click', function () { set(d, !d.classList.contains('open')); sync(d); });
    // الضغط على الصورة نفسها يقفل الباب، والروابط اللي داخله تشتغل عادي
    d.querySelector('.dr-in').addEventListener('click', function (e) { if (!e.target.closest('a') && !String(window.getSelection())) { set(d, false); sync(d); } });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && d.classList.contains('open')) { set(d, false); sync(d); b.focus({ preventScroll: true }); } });
  });
  // «افتح كل الأبواب»: موجة من أول باب لآخر باب
  function sync(d) {
    var s = d.closest('[data-dr-set]'), a = s && s.querySelector('[data-dr-all]'); if (!a) return;
    var full = !s.querySelector('[data-dr-door]:not(.open)');
    a.textContent = a.getAttribute(full ? 'data-on' : 'data-off');
  }
  all('[data-dr-all]').forEach(function (a) {
    var list = all('[data-dr-door]', a.closest('[data-dr-set]')); a.hidden = false;
    a.addEventListener('click', function () {
      var on = list.some(function (d) { return !d.classList.contains('open'); });
      list.forEach(function (d, i) { d.style.setProperty('--wv', i * 70 + 'ms'); set(d, on); setTimeout(function () { d.style.removeProperty('--wv'); }, 1600); });
      sync(list[0]);
    });
  });

  // القائمة: جدار صغير من الأبواب
  var m = document.querySelector('.dr-menu'), w = document.getElementById('dr-nav');
  if (m && w) {
    m.hidden = false;
    var show = function (on, back) {
      if (on) w.style.setProperty('--top', Math.max(0, document.querySelector('.dr-top').getBoundingClientRect().bottom) + 'px');
      root.classList.toggle('dr-nav-on', on); m.setAttribute('aria-expanded', String(on));
      m.querySelector('span').textContent = m.getAttribute(on ? 'data-on' : 'data-off');
      all('main, .foot, .draft').forEach(function (x) { x.inert = on; });
      if (!on && back) m.focus();
    };
    m.addEventListener('click', function () { show(!root.classList.contains('dr-nav-on')); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && root.classList.contains('dr-nav-on')) show(false, true); });
    window.addEventListener('pageshow', function (e) { if (e.persisted) show(false); });
  }

  // البوابة والأقسام: تنفتح مرة وحدة لما توصلها
  var seen = all('[data-dr-end], .dr-wall');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('seen'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -22% 0px' });
    seen.forEach(function (s) { io.observe(s); });
  } else seen.forEach(function (s) { s.classList.add('seen'); });
})();
