// مقاطع قصيرة صامتة فوق الصور: تشتغل لما يأشّر الزائر على الصورة، وفي الجوال لما تدخل الصورة الشاشة.
// المقطع لا يُحمَّل إلا عند أول تشغيل (الرابط في data-clip). العنصر الذي عليه data-clip-host هو منطقة التأشير.
// من طلب «تقليل الحركة» أو «توفير البيانات» من جهازه: لا تشغيل تلقائي في الجوال.
(function () {
  // خلفية الواجهة (شكل «فيديو» فقط): لقطات صامتة خافتة، ما دامت الواجهة ظاهرة. في الجوال نسخة طولية أخف (data-bg-sm)،
  // وتبدأ بعد اكتمال تحميل الصفحة حتى ما تنافس أول ظهور. بلا زر تشغيل وإيقاف (طلب المالك 26 ديسمبر).
  // من طلب «تقليل الحركة» أو «توفير البيانات» تبقى الصورة الثابتة، ولو رفض الجهاز التشغيل التلقائي تبقى الصورة كذلك.
  var bgs = document.querySelectorAll('video[data-bg]');
  var quiet = window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('no-motion') || (navigator.connection && navigator.connection.saveData);
  if (bgs.length && 'IntersectionObserver' in window) {
    var small = window.matchMedia('(max-width: 699px)').matches;
    var startBg = function () {
      Array.prototype.forEach.call(bgs, function (v) {
        var want = !quiet, seen = false;
        // data-from: يبدأ المقطع (ويعيد) من هذه الثانية. أول المقطع لوحة باسم النادي، وكلامها يتداخل مع عنوان الواجهة
        var from = +v.getAttribute('data-from') || 0;
        if (from) {
          v.loop = false;
          v.addEventListener('loadedmetadata', function () { v.currentTime = from; });
          v.addEventListener('ended', function () { v.currentTime = from; if (want && seen) go(); });
        }
        var go = function () {
          if (!v.getAttribute('src')) v.src = (small && v.getAttribute('data-bg-sm')) || v.getAttribute('data-bg');
          v.muted = true; v.setAttribute('muted', '');
          var p = v.play();
          if (p && p.catch) p.catch(function () { want = false; });
        };
        v.addEventListener('playing', function () { v.classList.add('on'); });
        new IntersectionObserver(function (entries) {
          entries.forEach(function (e) {
            seen = e.isIntersecting;
            if (seen && want) go(); else if (!seen && !v.paused) v.pause();
          });
        }).observe(v);
      });
    };
    if (document.readyState === 'complete') startBg(); else window.addEventListener('load', startBg, { once: true });
  }
  var vids = document.querySelectorAll('video[data-clip]');
  if (!vids.length) return;
  var canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('no-motion') || (navigator.connection && navigator.connection.saveData);
  function play(v) {
    v._want = true;
    if (!v.getAttribute('src')) v.src = v.getAttribute('data-clip');
    var p = v.play();
    if (p && p.catch) p.catch(function () {});
  }
  function stop(v) {
    v._want = false;
    v.pause();
    v.classList.remove('on');
    try { v.currentTime = 0; } catch (e) {}
  }
  Array.prototype.forEach.call(vids, function (v) {
    var host = v.closest('[data-clip-host]') || v.parentNode;
    v.muted = true;
    v.addEventListener('playing', function () { if (v._want) v.classList.add('on'); else v.pause(); });
    // data-clip-now: الزائر ضغط على اللقاء، فالمقطع يشتغل على طول ويبقى ما دام ظاهرًا (طلب عبدالرحمن، 31 ديسمبر).
    // الضغط على المقطع يوقفه ويشغّله. ومن طلب «تقليل الحركة» يبدأ واقفًا وزره ظاهر.
    if (v.hasAttribute('data-clip-now')) {
      var btn = host.querySelector('[data-clip-btn]'), held = calm;
      var ui = function () { if (btn) { btn.setAttribute('aria-pressed', String(!held)); btn.setAttribute('aria-label', btn.getAttribute(held ? 'data-play' : 'data-stop')); } };
      if (btn) { btn.hidden = false; btn.addEventListener('click', function () { held = !held; ui(); if (held) { v._want = false; v.pause(); } else play(v); }); }
      ui();
      if (!('IntersectionObserver' in window)) { if (!held) play(v); return; }
      new IntersectionObserver(function (es) { if (held) return; if (es[es.length - 1].isIntersecting) play(v); else { v._want = false; v.pause(); } }, { threshold: 0.2 }).observe(v);
      return;
    }
    if (!canHover || calm) return;
    host.addEventListener('pointerenter', function () { play(v); });
    host.addEventListener('pointerleave', function () { stop(v); });
    host.addEventListener('focusin', function () { play(v); });
    host.addEventListener('focusout', function () { stop(v); });
  });
  if (!canHover && !calm && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) play(e.target); else stop(e.target); });
    }, { threshold: 0.6 });
    Array.prototype.forEach.call(vids, function (v) { if (!v.hasAttribute('data-clip-now')) io.observe(v); });
  }
})();
