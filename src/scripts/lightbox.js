// تكبير الصور: أي رابط عليه data-lb يفتح صورته في نافذة فوق الصفحة بدل ما ينتقل لملف الصورة.
// الروابط التي لها نفس قيمة data-lb مجموعة واحدة يُتنقّل بينها. data-cap وصف الصورة، و data-more رابط «صفحة الفعالية».
// data-clip: مقطع اللقاء. الضغط يشغّله فوق صورته على طول، صامتًا ويعيد وبلا زر بدء أو إيقاف (حازم 12:12، وعبدالرحمن: بلا أزرار).
// data-clip-of: الصورة نفسها بلا مقطع والمقطع للقائها، فيشتغل لما يضغطها الزائر، ومع السابق والتالي تظهر هي كصورة.
// من طلب «تقليل الحركة» أو «توفير البيانات» من جهازه تبقى له الصورة.
// بدون جافاسكربت يبقى الرابط عاديًا ويفتح الصورة.
(function () {
  if (!window.HTMLDialogElement) return;
  var dlg, img, vid, cap, more, count, save, group = [], at = 0;
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('no-motion') || (navigator.connection && navigator.connection.saveData);
  function build() {
    dlg = document.createElement('dialog');
    dlg.className = 'lb';
    dlg.setAttribute('aria-label', 'صورة مكبّرة');
    dlg.innerHTML =
      '<div class="lb-in">' +
      '<div class="lb-img"><img alt=""><video class="clip" muted loop playsinline preload="none" tabindex="-1" aria-hidden="true" disablepictureinpicture></video>' +
      '<button type="button" class="lb-x" aria-label="إغلاق"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
      '<button type="button" class="lb-nav prev" aria-label="الصورة السابقة"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>' +
      '<button type="button" class="lb-nav next" aria-label="الصورة التالية"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>' +
      '</div>' +
      '<div class="lb-bar"><p class="lb-cap"></p><span class="lb-n"></span><a class="lb-dl" download>تنزيل الصورة</a><a class="btn lb-more" hidden>صفحة الفعالية</a></div>' +
      '</div>';
    document.querySelector('.site').appendChild(dlg);
    img = dlg.querySelector('img'); vid = dlg.querySelector('video'); cap = dlg.querySelector('.lb-cap'); more = dlg.querySelector('.lb-more'); count = dlg.querySelector('.lb-n'); save = dlg.querySelector('.lb-dl');
    dlg.querySelector('.lb-x').addEventListener('click', function () { dlg.close(); });
    dlg.querySelector('.prev').addEventListener('click', function () { show(at - 1); });
    dlg.querySelector('.next').addEventListener('click', function () { show(at + 1); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    vid.addEventListener('playing', function () { vid.classList.add('on'); });
    dlg.addEventListener('close', function () { stop(); document.documentElement.classList.remove('lb-open'); if (group[at]) group[at].focus(); });
    // في العربية «التالي» جهة اليسار
    dlg.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') show(at + 1); else if (e.key === 'ArrowRight') show(at - 1); });
  }
  function stop() {
    vid.pause(); vid.classList.remove('on');
    if (vid.getAttribute('src')) { vid.removeAttribute('src'); vid.load(); }
  }
  // pressed: الزائر ضغط على هذي الصورة نفسها، وما وصلها بالسابق والتالي
  function show(i, pressed) {
    at = (i + group.length) % group.length;
    var a = group[at], clip = !calm && (pressed || !a.hasAttribute('data-clip-of')) && a.getAttribute('data-clip');
    img.src = a.href;
    img.alt = a.getAttribute('data-cap') || '';
    stop();
    dlg.classList.toggle('reel', !!clip);
    dlg.setAttribute('aria-label', clip ? 'مقطع اللقاء' : 'صورة مكبّرة');
    if (clip) { vid.muted = true; vid.src = clip; var p = vid.play(); if (p && p.catch) p.catch(function () {}); }
    cap.textContent = a.getAttribute('data-cap') || '';
    // من في الصورة ينزّلها بنفسه (اجتماع 31 ديسمبر)، واسم الملف وصفها. صور المحتوى فقط، مو إعلان الفعالية
    save.hidden = a.getAttribute('data-lb') !== 'photos'; save.href = a.href.replace(/\.\d+\.webp$/, '.jpg'); // الأصل بجانب نسخته المصغّرة
    save.download = (cap.textContent.replace(/[\\/:*?"<>|«»“”]/g, '').trim().slice(0, 80) || 'photo') + (save.href.match(/\.\w+$/) || ['.jpg'])[0];
    count.textContent = group.length > 1 ? (at + 1) + ' / ' + group.length : '';
    if (a.getAttribute('data-more')) { more.href = a.getAttribute('data-more'); more.hidden = false; } else { more.hidden = true; }
    dlg.classList.toggle('single', group.length < 2);
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-lb]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    if (!dlg) build();
    group = Array.prototype.slice.call(document.querySelectorAll('a[data-lb="' + a.getAttribute('data-lb') + '"]'));
    show(group.indexOf(a), true);
    document.documentElement.classList.add('lb-open');
    dlg.showModal();
  });
})();
