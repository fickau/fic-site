(function () {
  // يشتغل مباشرة بعد القسم في الصفحة، فما يومض للزائر شي منتهي. التاريخ بتوقيت الرياض.
  var box = document.currentScript.previousElementSibling, root = document.documentElement;
  var today = new Date(Date.now() + 108e5).toISOString().slice(0, 10), live = null;
  [].forEach.call(box.children, function (el) {
    var from = el.getAttribute('data-from'), until = el.getAttribute('data-until');
    var on = !live && (!from || (from <= today && today <= until));
    el.hidden = !on; if (on) live = el;
  });
  if (!live) return;

  // الإعلان: ارتفاعه يوصل للتنسيق (الواجهة تفسح له)
  if (box.hasAttribute('data-notice')) {
    var tall = function () { root.style.setProperty('--spot-an', live.offsetHeight + 'px'); };
    root.classList.add('has-an'); tall();
    if ('ResizeObserver' in window) new ResizeObserver(tall).observe(live);
    return;
  }

  // البطاقات: أزرار، وسحب، وأسهم لوحة المفاتيح. تتقدم لحالها 3 مرات بالكثير، وتوقف أول ما يلمسها الزائر.
  var list = live.querySelector('[data-car]'), nav = live.querySelector('[data-car-nav]'), cards = [].slice.call(list.children);
  var calm = matchMedia('(prefers-reduced-motion: reduce)'), at = 0, wide = false, done = false, hover = false, seen = false, left = 3, wait;
  function mark() { cards.forEach(function (c, i) { c.classList.toggle('on', i === at); }); }
  function gap(card) { // كم باقي على البطاقة لين توقف في مكانها
    var a = list.getBoundingClientRect(), b = card.getBoundingClientRect(), s = getComputedStyle(list);
    if (getComputedStyle(card).scrollSnapAlign.indexOf('center') > -1) return (b.left + b.right - a.left - a.right) / 2;
    return s.direction === 'rtl' ? b.right - a.right + parseFloat(s.paddingRight) : b.left - a.left - parseFloat(s.paddingLeft);
  }
  function atEnd() { return Math.abs(list.scrollLeft) >= list.scrollWidth - list.clientWidth - 3; }
  function go(i) {
    at = (i + cards.length) % cards.length; mark();
    list.scrollBy({ left: gap(cards[at]), behavior: calm.matches ? 'auto' : 'smooth' });
  }
  function next() { go(atEnd() ? 0 : at + 1); }
  function prev() { go(at - 1); }
  function stop() { done = true; }
  function size() {
    wide = list.scrollWidth > list.clientWidth + 4; nav.hidden = !wide;
    if (wide) list.tabIndex = 0; else list.removeAttribute('tabindex');
  }
  size(); mark();
  if ('ResizeObserver' in window) new ResizeObserver(size).observe(list);
  nav.querySelector('[data-prev]').addEventListener('click', function () { stop(); prev(); });
  nav.querySelector('[data-next]').addEventListener('click', function () { stop(); next(); });
  list.addEventListener('keydown', function (e) {
    var rtl = getComputedStyle(list).direction === 'rtl', k = e.key;
    if (!wide || ['ArrowLeft', 'ArrowRight', 'Home', 'End'].indexOf(k) < 0) return;
    e.preventDefault(); stop();
    if (k === 'Home') go(0); else if (k === 'End') go(cards.length - 1);
    else (k === 'ArrowLeft') === rtl ? next() : prev();
  });
  list.addEventListener('scroll', function () { // بعد السحب: أقرب بطاقة هي الحالية
    clearTimeout(wait);
    wait = setTimeout(function () {
      var best = 0; cards.forEach(function (c, i) { if (Math.abs(gap(c)) < Math.abs(gap(cards[best]))) best = i; });
      if (Math.abs(gap(cards[at])) > 8 && !(atEnd() && at > best)) { at = best; mark(); }
    }, 140);
  }, { passive: true });
  ['pointerdown', 'focusin', 'wheel'].forEach(function (n) { list.addEventListener(n, stop, { passive: true }); });
  live.addEventListener('pointerenter', function () { hover = true; });
  live.addEventListener('pointerleave', function () { hover = false; });
  if (calm.matches || !('IntersectionObserver' in window)) return;
  new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; }, { threshold: 0.6 }).observe(list);
  var timer = setInterval(function () {
    if (done || left < 1 || calm.matches) { clearInterval(timer); return; }
    if (!wide || hover || !seen || document.hidden) return;
    left--; next();
  }, 4500);
})();
