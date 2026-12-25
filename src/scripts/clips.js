// مقاطع قصيرة صامتة فوق الصور: تشتغل لما يأشّر الزائر على الصورة، وفي الجوال لما تدخل الصورة الشاشة.
// المقطع لا يُحمَّل إلا عند أول تشغيل (الرابط في data-clip). العنصر الذي عليه data-clip-host هو منطقة التأشير.
// من طلب «تقليل الحركة» أو «توفير البيانات» من جهازه: لا تشغيل تلقائي في الجوال.
(function () {
  // خلفية الواجهة (شكل «فيديو» فقط): لقطات صامتة خافتة، ما دامت الواجهة ظاهرة. في الجوال نسخة طولية أخف (data-bg-sm)،
  // وتبدأ بعد اكتمال تحميل الصفحة حتى ما تنافس أول ظهور. معها زر صغير يوقفها ويشغّلها (m-vctl).
  // من طلب «تقليل الحركة» أو «توفير البيانات» تبدأ موقوفة، والزر يشغّلها لو حب.
  // آيفون في «وضع توفير الطاقة» يرفض التشغيل التلقائي: الزر يظهر بعلامة التشغيل، وضغطة منه تشغّل الفيديو.
  var bgs = document.querySelectorAll('video[data-bg]');
  var quiet = window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('no-motion') || (navigator.connection && navigator.connection.saveData);
  if (bgs.length && 'IntersectionObserver' in window) {
    var small = window.matchMedia('(max-width: 699px)').matches;
    var startBg = function () {
      Array.prototype.forEach.call(bgs, function (v) {
        var btn = v.closest('.m-panel') && v.closest('.m-panel').querySelector('.m-vctl');
        var want = !quiet, seen = false;
        // data-from: يبدأ المقطع (ويعيد) من هذه الثانية. أول المقطع لوحة باسم النادي، وكلامها يتداخل مع عنوان الواجهة
        var from = +v.getAttribute('data-from') || 0;
        if (from) {
          v.loop = false;
          v.addEventListener('loadedmetadata', function () { v.currentTime = from; });
          v.addEventListener('ended', function () { v.currentTime = from; if (want && seen) go(); });
        }
        var ui = function (playing) {
          if (!btn) return;
          btn.hidden = false;
          btn.setAttribute('aria-pressed', String(!playing));
          btn.setAttribute('aria-label', btn.getAttribute(playing ? 'data-on' : 'data-off'));
          btn.classList.toggle('is-paused', !playing);
          v.closest('.m-panel').classList.toggle('m-still', !playing); // الزر يوقف حركة الخط والأعمدة مع الفيديو
        };
        var go = function () {
          if (!v.getAttribute('src')) v.src = (small && v.getAttribute('data-bg-sm')) || v.getAttribute('data-bg');
          v.muted = true; v.setAttribute('muted', '');
          var p = v.play();
          if (p && p.catch) p.catch(function () { want = false; ui(false); });
        };
        v.addEventListener('playing', function () { v.classList.add('on'); ui(true); });
        v.addEventListener('pause', function () { if (!want) ui(false); });
        new IntersectionObserver(function (entries) {
          entries.forEach(function (e) {
            seen = e.isIntersecting;
            if (seen && want) go(); else if (!seen && !v.paused) v.pause();
          });
        }).observe(v);
        if (btn) btn.addEventListener('click', function () { want = !want; if (want) go(); else { v.pause(); ui(false); } });
        ui(want);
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
    Array.prototype.forEach.call(vids, function (v) { io.observe(v); });
  }
})();
