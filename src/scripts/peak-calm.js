// فيديو واجهة الرئيسية الهادية: يتحمّل بعد اكتمال الصفحة، ويوقف لما تطلع الواجهة من الشاشة، ومعه زر إيقاف وتشغيل.
// من طلب «تقليل الحركة» أو «توفير البيانات» يشوف الصورة بس، وما يتحمّل شي إلا لو ضغط زر التشغيل بنفسه.
(function () {
  // القائمة هنا تبدأ مقفلة (Base.astro). لو الزائر فتحها على الكمبيوتر نحفظ اختياره، فتفتح له المرة الجاية
  var openBtn = document.querySelector('.pk-top .side-o');
  if (openBtn) openBtn.addEventListener('click', function () {
    if (!matchMedia('(max-width: 900px)').matches) try { localStorage.setItem('fic-side', 'on'); } catch (e) {}
  });

  var hero = document.querySelector('[data-pkc-hero]');
  if (!hero) return;
  var v = hero.querySelector('video'), btn = hero.querySelector('.pkc-vctl'), conn = navigator.connection;
  var want = !(matchMedia('(prefers-reduced-motion: reduce)').matches || (conn && (conn.saveData || /2g/.test(conn.effectiveType || ''))));
  var seen = true;
  function ui() {
    btn.setAttribute('aria-label', btn.getAttribute(want ? 'data-on' : 'data-off'));
    btn.classList.toggle('is-paused', !want);
  }
  function go() {
    if (!v.getAttribute('src')) v.src = v.getAttribute(matchMedia('(orientation: portrait)').matches ? 'data-src-tall' : 'data-src');
    v.muted = true;
    var p = v.play();
    // المتصفح رفض التشغيل التلقائي (توفير الطاقة في آيفون): الزر يصير «شغّل». إيقافنا نحن للفيديو مو رفض
    if (p && p.catch) p.catch(function (e) { if (e.name !== 'AbortError') { want = false; ui(); } });
  }
  function sync() { if (want && seen) go(); else if (!v.paused) v.pause(); }
  v.addEventListener('playing', function () { v.classList.add('on'); });
  btn.addEventListener('click', function () { want = !want; ui(); sync(); });
  ui(); btn.hidden = false;
  function start() {
    if (!('IntersectionObserver' in window)) { sync(); return; }
    new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; sync(); }).observe(hero);
  }
  if (document.readyState === 'complete') start(); else window.addEventListener('load', start, { once: true });
})();
