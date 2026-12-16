// تكبير الصور: أي رابط عليه data-lb يفتح صورته في نافذة فوق الصفحة بدل ما ينتقل لملف الصورة.
// الروابط التي لها نفس قيمة data-lb مجموعة واحدة يُتنقّل بينها. data-cap وصف الصورة، و data-more رابط «صفحة الفعالية».
// بدون جافاسكربت يبقى الرابط عاديًا ويفتح الصورة.
(function () {
  if (!window.HTMLDialogElement) return;
  var dlg, img, cap, more, count, group = [], at = 0;
  function build() {
    dlg = document.createElement('dialog');
    dlg.className = 'lb';
    dlg.setAttribute('aria-label', 'صورة مكبّرة');
    dlg.innerHTML =
      '<div class="lb-in">' +
      '<div class="lb-img"><img alt="">' +
      '<button type="button" class="lb-x" aria-label="إغلاق"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
      '<button type="button" class="lb-nav prev" aria-label="الصورة السابقة"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>' +
      '<button type="button" class="lb-nav next" aria-label="الصورة التالية"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>' +
      '</div>' +
      '<div class="lb-bar"><p class="lb-cap"></p><span class="lb-n"></span><a class="btn lb-more" hidden>صفحة الفعالية</a></div>' +
      '</div>';
    document.querySelector('.site').appendChild(dlg);
    img = dlg.querySelector('img'); cap = dlg.querySelector('.lb-cap'); more = dlg.querySelector('.lb-more'); count = dlg.querySelector('.lb-n');
    dlg.querySelector('.lb-x').addEventListener('click', function () { dlg.close(); });
    dlg.querySelector('.prev').addEventListener('click', function () { show(at - 1); });
    dlg.querySelector('.next').addEventListener('click', function () { show(at + 1); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', function () { document.documentElement.classList.remove('lb-open'); if (group[at]) group[at].focus(); });
    // في العربية «التالي» جهة اليسار
    dlg.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') show(at + 1); else if (e.key === 'ArrowRight') show(at - 1); });
  }
  function show(i) {
    at = (i + group.length) % group.length;
    var a = group[at];
    img.src = a.href;
    cap.textContent = a.getAttribute('data-cap') || '';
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
    show(group.indexOf(a));
    document.documentElement.classList.add('lb-open');
    dlg.showModal();
  });
})();
