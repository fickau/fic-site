// حركة الموقع: ظهور العناصر عند الوصول لها، وعدّ الأرقام من الصفر.
// لا يعمل إلا إذا وضع السكربت المبكر الصنف js-motion: متصفح حديث، والزائر لم يطلب «تقليل الحركة» من جهازه.
// بدون هذا الملف يظهر كل المحتوى كاملًا وثابتًا.
(function () {
  var root = document.documentElement;
  if (!root.classList.contains('js-motion')) return;
  var main = document.getElementById('main');
  if (!main) return;

  // 1) تحديد ما يظهر بالحركة. ما كُتب عليه data-rv في الصفحة يُحترم كما هو.
  function free(el) { return !el.closest('[data-rv]') && !el.closest('.pagehead') && !el.closest('.m-hero'); }
  var skipTags = { SCRIPT: 1, STYLE: 1, DIALOG: 1, TEMPLATE: 1, LINK: 1 };
  var cards = '.m-card, .track, .panel, .unit, .ev, .kc, .prog, .issue, .callout, .question, .signup, .person, .partners > li, .tablebox, .mc, .tiles > li, .nextstep, .viz, .types > li, .evside, .stats > li';
  Array.prototype.forEach.call(main.querySelectorAll(cards), function (el) { if (free(el)) el.setAttribute('data-rv', ''); });
  function tag(el, depth) {
    if (skipTags[el.tagName] || el.hidden || !free(el)) return;
    if (!el.querySelector('[data-rv]')) { el.setAttribute('data-rv', ''); return; }
    if (depth < 2) Array.prototype.forEach.call(el.children, function (c) { tag(c, depth + 1); });
  }
  Array.prototype.forEach.call(main.querySelectorAll('.wrap'), function (w) {
    if (w.closest('.pagehead') || w.parentNode.closest('.wrap')) return;
    Array.prototype.forEach.call(w.children, function (c) { tag(c, 1); });
  });

  // 2) الظهور: كل عنصر يدخل الشاشة يأخذ الصنف in، والإخوة الداخلون معًا يتتابعون.
  function settle(el) { el.removeAttribute('data-rv'); el.style.removeProperty('--i'); }
  // ما هو ظاهر على الشاشة وقت فتح الصفحة يدخل بحركة أقصر (الصنف now)، حتى لا يتأخر المحتوى الأول على الزائر.
  var opening = true;
  var io = new IntersectionObserver(function (entries) {
    var groups = new Map(), atOpen = opening;
    opening = false;
    entries.forEach(function (e) {
      var el = e.target;
      if (e.isIntersecting) {
        io.unobserve(el);
        var n = groups.get(el.parentNode) || 0;
        groups.set(el.parentNode, n + 1);
        var i = Math.min(n, 8);
        el.style.setProperty('--i', i);
        if (atOpen) el.classList.add('now');
        el.classList.add('in');
        setTimeout(settle, 1100 + i * 80, el);
      } else if (e.boundingClientRect.bottom < 0) {
        // فوق الشاشة (الدخول من رابط لمنتصف الصفحة): يظهر مباشرة بلا حركة.
        io.unobserve(el);
        el.classList.add('in');
        settle(el);
      }
    });
  }, { rootMargin: '0px 0px -7% 0px', threshold: 0 });
  Array.prototype.forEach.call(document.querySelectorAll('[data-rv]'), function (el) { io.observe(el); });

  // 3) الأرقام: صارت تظهر بقيمتها مباشرة، خاناتها تطلع من تحت (src/scripts/odometer.js). العدّ من الصفر انشال لأنه كان يعرض أرقام غلط أثناء العدّ.

  // 4) حركة الخلفية تتوقف واللوحة خارج الشاشة، حتى لا تستهلك بطارية الجوال.
  var rest = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { e.target.classList.toggle('is-off', !e.isIntersecting); });
  });
  Array.prototype.forEach.call(document.querySelectorAll('.m-panel, .m-endp, .pagehead .wrap'), function (el) { rest.observe(el); });
})();
