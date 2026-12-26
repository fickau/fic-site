// القوائم المنسدلة لأقسام الموقع (src/lib/nav.ts). التنسيق في src/styles/groups.css.
// في الشريط العلوي: لوح ينزل تحت القسم، بالضغط أو لوحة المفاتيح أو تأشير الفأرة. في القائمة الجانبية وقائمة الجوال: القسم يتوسّع مكانه.
// يبدّل رابط القسم بزر. بلا جافاسكربت يبقى رابطًا وصفحاته ظاهرة.
(function () {
  var first = document.querySelector('nav a.gt-p'); if (!first) return;
  var root = document.documentElement, nav = first.closest('nav'), side = nav.closest('.side'), bar = null, timer;
  var groups = [].map.call(nav.querySelectorAll('a.gt-p'), function (a, i) {
    var b = document.createElement('button'), p = a.nextElementSibling, self = p.querySelector('.gt-self');
    b.type = 'button'; b.className = 'gt-b'; b.textContent = a.textContent; b.style.cssText = a.style.cssText;
    b.insertAdjacentHTML('beforeend', '<i class="gt-ch" aria-hidden="true"></i>');
    if (a.hasAttribute('aria-current')) b.setAttribute('aria-current', 'true');
    p.id = 'gt-' + i; p.className = 'gt-pan'; self.hidden = false; b.setAttribute('aria-controls', p.id);
    a.parentNode.replaceChild(b, a);
    return { b: b, p: p, box: side ? null : b.parentNode, on: false, hover: false };
  });
  function set(g, on, hover) {
    if (on) groups.forEach(function (x) { if (x !== g) set(x, false); });
    g.on = on; g.hover = Boolean(on && hover); g.p.hidden = !on; g.b.setAttribute('aria-expanded', String(on));
  }
  function shut() { clearTimeout(timer); groups.forEach(function (g) { set(g, false); }); }
  // الشريط شريط ما دامت القائمة مو شاشة ثابتة (قائمة الجوال). في التوسّع يبدأ قسم الصفحة الحالية مفتوحًا
  function fit() {
    var now = !side && getComputedStyle(nav).position !== 'fixed'; if (now === bar) return;
    bar = now; nav.classList.toggle('gt-bar', bar); shut();
    if (!bar) groups.forEach(function (g) { if (g.b.hasAttribute('aria-current')) set(g, true); });
  }
  nav.classList.add('gt-nav'); fit(); window.addEventListener('resize', fit);

  groups.forEach(function (g) {
    g.b.addEventListener('click', function () {
      clearTimeout(timer);
      if (g.hover) { g.hover = false; return; } // انفتحت بالتأشير: الضغطة تثبّتها
      set(g, !g.on);
      if (!bar && g.on) g.b.scrollIntoView({ block: 'nearest' });
    });
    if (!g.box) return;
    g.box.classList.add('gt-g');
    g.box.addEventListener('pointerenter', function (e) {
      if (!bar || e.pointerType !== 'mouse') return;
      clearTimeout(timer); if (!g.on) timer = setTimeout(function () { set(g, true, true); }, 110);
    });
    g.box.addEventListener('pointerleave', function (e) {
      if (!bar || e.pointerType !== 'mouse') return;
      clearTimeout(timer);
      timer = setTimeout(function () { groups.forEach(function (x) { if (x.hover && !x.p.contains(document.activeElement)) set(x, false); }); }, 240);
    });
    g.box.addEventListener('focusout', function (e) { if (bar && g.on && e.relatedTarget && !g.box.contains(e.relatedTarget)) set(g, false); });
    g.box.addEventListener('keydown', function (e) {
      if (!bar || e.altKey || e.ctrlKey || e.metaKey || !/^(Arrow(Up|Down)|Home|End)$/.test(e.key)) return;
      var ls = g.p.querySelectorAll('a'), n = ls.length, at = [].indexOf.call(ls, document.activeElement);
      if (at < 0 && !/^Arrow/.test(e.key)) return;
      e.preventDefault(); clearTimeout(timer); if (g.on) g.hover = false; else set(g, true);
      ls[e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : e.key === 'ArrowDown' ? (at + 1) % n : (at < 1 ? n : at) - 1].focus();
    });
  });
  document.addEventListener('keydown', function (e) {
    if (!bar || e.key !== 'Escape') return;
    clearTimeout(timer);
    groups.forEach(function (g) { if (g.on) { if (g.box.contains(document.activeElement)) g.b.focus(); set(g, false); } });
  });
  document.addEventListener('pointerdown', function (e) { if (bar && !(e.target.closest && e.target.closest('.gt-g'))) shut(); });
  // رابط لمكان في نفس الصفحة: نقفل القائمة عشان يبان
  nav.addEventListener('click', function (e) {
    var a = e.target.closest('.gt-pan a'), x; if (!a) return;
    if (bar) { shut(); return; }
    if (!a.hash || a.pathname !== location.pathname) return;
    x = side ? root.classList.contains('side-open') && side.querySelector('.side-x') : document.querySelector('[aria-controls="' + nav.id + '"][aria-expanded="true"]');
    if (x) x.click();
  });
})();
