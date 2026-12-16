// خط التقدم في القراءة: يمتد تحت رأس الصفحة بقدر ما قرأ الزائر من المحتوى (صفحات القراءة الطويلة فقط).
// يتحرك بـ transform فقط، ويُحدَّث مرة واحدة لكل إطار رسم، ويظهر فقط إذا كانت الصفحة أطول من شاشة ونصف تقريبًا.
(function () {
  var bar = document.querySelector('.rb'), main = document.getElementById('main');
  if (!bar || !main) return;
  var end = 0, tick = false;
  function draw() {
    tick = false;
    bar.style.setProperty('--p', end > 0 ? Math.min(1, Math.max(0, window.scrollY / end)).toFixed(4) : '0');
  }
  function measure() {
    end = main.getBoundingClientRect().bottom + window.scrollY - window.innerHeight;
    bar.hidden = end < 300;
    draw();
  }
  window.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(draw); } }, { passive: true });
  window.addEventListener('resize', measure);
  if (window.ResizeObserver) new ResizeObserver(measure).observe(main);
  measure();
})();
