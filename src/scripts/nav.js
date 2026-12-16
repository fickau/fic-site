// تنقل أسرع بين الصفحات: أول ما يأشّر الزائر على رابط داخلي (أو يلمسه أو يصل له بلوحة المفاتيح) تُحمَّل صفحته في الخلفية،
// فتفتح فورًا عند الضغط. لا يعمل مع «توفير البيانات» ولا على الشبكات البطيئة. الانتقال الناعم نفسه في CSS (@view-transition).
(function () {
  var c = navigator.connection, probe = document.createElement('link');
  if ((c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || ''))) || !probe.relList || !probe.relList.supports || !probe.relList.supports('prefetch')) return;
  var seen = {};
  function warm(e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a || a.origin !== location.origin || a.target === '_blank' || a.hasAttribute('download')) return;
    // صفحات الموقع فقط: رابط بامتداد .html (المعاينة) أو بلا امتداد (بعد ربط الدومين)، لا الملفات (PDF، تقويم، صور)
    if ((/\.[a-z0-9]+$/i.test(a.pathname) && !/\.html$/.test(a.pathname)) || a.pathname === location.pathname || seen[a.pathname]) return;
    seen[a.pathname] = 1;
    var l = document.createElement('link');
    l.rel = 'prefetch'; l.href = a.href.split('#')[0];
    document.head.appendChild(l);
  }
  document.addEventListener('pointerover', warm, { passive: true });
  document.addEventListener('touchstart', warm, { passive: true });
  document.addEventListener('focusin', warm);
})();
