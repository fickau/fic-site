// ظهور الأرقام: كل رقم [data-count] تطلع خاناته من تحت لمكانها مرة وحدة لما يظهر في الشاشة.
// كل خانة تطلع بقيمتها النهائية مباشرة، فما يمر الزائر على أرقام ثانية قبلها (ملاحظة لجنة التقييم: العدّاد كان يعرض 127 ثم 151).
// يشتغل في «فيديو» (مع js-motion) و«خارج الإطار». قارئ الشاشة يقرأ الرقم كاملًا من نسخة مخفية.
// من طلب «تقليل الحركة»، أو قبل ما يشتغل السكربت، يبان الرقم ثابتًا كما هو.
(function () {
  var r = document.documentElement;
  if (!(r.classList.contains('look-bold') || r.classList.contains('js-motion')) || !('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var els = Array.prototype.filter.call(document.querySelectorAll('[data-count]'), function (el) { return /\d/.test(el.textContent) && !el.querySelector('*'); });
  if (!els.length) return;
  els.forEach(function (el) {
    var txt = el.textContent, vis = document.createElement('span'), odo = document.createElement('span'), k = 0;
    vis.className = 'vh'; vis.textContent = txt;
    odo.className = 'odo'; odo.setAttribute('aria-hidden', 'true');
    txt.split('').forEach(function (ch) {
      if (!/\d/.test(ch)) { odo.appendChild(document.createTextNode(ch)); return; }
      var col = document.createElement('span'), reel = document.createElement('span');
      col.className = 'odo-c'; reel.className = 'odo-r';
      reel.textContent = ch; reel.style.transitionDelay = (k++ * 70) + 'ms';
      col.appendChild(reel); odo.appendChild(col);
    });
    el.textContent = ''; el.appendChild(vis); el.appendChild(odo);
  });
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      // رقم فوق الشاشة (الدخول من رابط لنص الصفحة) يظهر بلا حركة
      if (e.isIntersecting || e.boundingClientRect.bottom < 0) { e.target.classList.add('odo-on'); io.unobserve(e.target); }
    });
  }, { threshold: .5 });
  requestAnimationFrame(function () { els.forEach(function (el) { io.observe(el); }); });
})();
