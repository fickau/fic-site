// «فخم»: زر الفاتح والداكن. يشتغل قبل luxe.js.
(function () {
  var root = document.documentElement;
  if (!root.classList.contains('look-luxe')) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- الفاتح والداكن ----------
  // نفس الخانة (fic-mode) التي تقرأها باقي الأشكال. بلا اختيار محفوظ: تصميم ربى الأصلي. luxe.js يسمع lx:mode ويعيد حساب ألوان المشاهد.
  var btns = [].slice.call(document.querySelectorAll('.lx-mode')), tm = 0;
  var set = function (on) {
    root.classList.toggle('dm', on);
    btns.forEach(function (b) {
      var t = b.getAttribute(on ? 'data-light' : 'data-dark'), l = b.querySelector('.mode-l');
      if (l) l.textContent = t;
      b.title = t;
    });
    window.dispatchEvent(new Event('lx:mode'));
  };
  set(root.classList.contains('dm'));
  btns.forEach(function (b) {
    b.hidden = false;
    b.addEventListener('click', function () {
      var on = !root.classList.contains('dm');
      if (!reduce) { root.classList.add('lx-fade'); clearTimeout(tm); tm = setTimeout(function () { root.classList.remove('lx-fade'); }, 700); }
      set(on);
      try { localStorage.setItem('fic-mode', on ? 'dark' : 'light'); } catch (e) {}
    });
  });
  // تغيّر الاختيار في تبويب ثانٍ
  window.addEventListener('storage', function (e) { if (e.key === 'fic-mode') set(e.newValue === 'dark'); });
})();
