// صفحة التحقق من الشهادة: يرسل الرمز للخادم ويعرض وحدة من ثلاث نتائج. الخادم هو الذي يقرأ الرمز ويقول وش الناقص فيه (src/lib/cert.js).
// ficKinds: أسماء أنواع الشهادات، تكتبها الصفحة قبل هذا الملف (src/pages/verify.astro).
(function () {
  var box = document.querySelector('[data-vf]'); if (!box || !window.fetch) return;
  var $ = function (s) { return box.querySelector(s); }, each = function (s, f) { Array.prototype.forEach.call(box.querySelectorAll(s), f); };
  var form = $('[data-form]'), input = $('#vf-c'), err = $('#vf-e'), btn = $('button[type="submit"]'), label = btn.textContent, turn = 0;
  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var day = function (s) { var p = s.split('-'); return +p[2] + ' ' + MONTHS[p[1] - 1] + ' ' + p[0]; };
  var WHY = {
    empty: 'اكتب رمز الشهادة أولًا.',
    short: 'الرمز ناقص. يتكوّن من حرف ثم ثماني خانات.',
    long: 'الرمز أطول من اللازم. يتكوّن من حرف ثم ثماني خانات.',
    kind: 'يبدأ الرمز بحرف النوع، وهو أحد هذه الحروف: T E M C H G',
    like: 'لا يُستخدم في الرموز 0 أو O أو 1 أو I أو L. راجع هذه الخانة على الشهادة.',
    char: 'في الرمز خانة غير مستخدمة. الرمز حروف إنجليزية وأرقام فقط.'
  };
  var SLOW = 'محاولات كثيرة من شبكتك. حاول بعد دقيقة.', FAIL = 'تعذّر الوصول إلى سجل الشهادات. تأكد من اتصالك ثم حاول مرة أخرى.';

  function show(which, r) {
    each('[data-r]', function (a) { a.hidden = a.getAttribute('data-r') !== which; });
    $('[data-how]').hidden = !!which; box.classList.toggle('has', !!which);
    if (!which) return;
    var v = { code: r.code, name: r.name, kind: ficKinds[r.kind], reason: r.reason, hours: r.hours, day: r.day && day(r.day) + (r.until ? ' – ' + day(r.until) : ''), link: link(r.code) };
    var card = $('[data-r="' + which + '"]');
    Array.prototype.forEach.call(card.querySelectorAll('[data-f]'), function (e) { e.textContent = v[e.getAttribute('data-f')] || ''; });
    $('[data-hours]').hidden = !r.hours;
    // القارئ الآلي يقرأ النتيجة، والجوال ينزل لها مباشرة
    card.querySelector('h2').focus({ preventScroll: true });
    var b = card.getBoundingClientRect(); if (b.top < 90 || b.bottom > window.innerHeight - 70) card.scrollIntoView({ block: 'start' });
  }
  // الرابط الذي يُكتب في لينكدإن: الصفحة العربية دائمًا، مثل الباركود المطبوع
  function link(code) { var c = document.querySelector('link[hreflang="ar"]'); return (c ? c.href : location.origin + '/verify') + '?c=' + code; }
  function say(msg) { err.textContent = msg; err.hidden = !msg; if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid'); }
  // زر اللغة يفتح نفس النتيجة باللغة الثانية
  function keep(code) { var q = code ? '?c=' + code : ''; try { history.replaceState(history.state, '', location.pathname + q); } catch (e) {} Array.prototype.forEach.call(document.querySelectorAll('a.lang'), function (a) { a.search = q; }); }

  function check(raw) {
    each('[data-r]', function (a) { a.hidden = true; }); // نتيجة الرمز السابق ما تبقى والجديد تحت التحقق
    var mine = ++turn; say(''); btn.disabled = true; btn.textContent = 'جارٍ التحقق…';
    fetch('/api/verify?c=' + encodeURIComponent(raw)).then(function (r) { return r.json(); }).then(function (j) {
      if (mine !== turn) return;
      if (j.status) { input.value = j.code; keep(j.code); show(j.status, j); return; }
      show(null); keep(''); say(j.error === 'code' ? WHY[j.why] : j.error === 'slow' ? SLOW : FAIL); input.focus();
    }).catch(function () { if (mine === turn) { show(null); say(FAIL); } }).then(function () { if (mine === turn) { btn.disabled = false; btn.textContent = label; } });
  }
  form.addEventListener('submit', function (e) { e.preventDefault(); check(input.value); });
  input.addEventListener('input', function () { say(''); });
  each('[data-copy]', function (b) {
    if (!navigator.clipboard || !navigator.clipboard.writeText) { b.hidden = true; return; }
    b.addEventListener('click', function () { navigator.clipboard.writeText($('[data-r="valid"] .li [data-f="' + b.getAttribute('data-copy') + '"]').textContent).then(function () { window.ficToast && window.ficToast('تم النسخ'); }); });
  });
  var c = new URLSearchParams(location.search).get('c');
  if (c) { input.value = c; $('[data-how]').hidden = true; check(c); } // من الباركود: النتيجة تظهر في مكانها مباشرة
})();
