// اختبار «وين أنت على الخط؟»: سؤال واحد كل مرة، ومؤشر الزائر يصعد على الخط مع كل إجابة، ثم تظهر محطته وخطوته التالية.
// كل شيء يجري في المتصفح: لا حفظ ولا إرسال. بدون هذا الملف تظهر الأسئلة كقائمة للقراءة، وتحتها شرح المحطات.
// النتيجة: مجموع النقاط مقسومًا على أربع محطات بالتساوي (مثال: 15 نقطة ← كل 4 نقاط محطة)، ولا تتجاوز سقف cap.
(function () {
  var box = document.querySelector('[data-quiz]');
  if (!box) return;
  var list = function (s) { return Array.prototype.slice.call(box.querySelectorAll(s)); };
  var S = JSON.parse(box.getAttribute('data-spots')), STOPS = JSON.parse(box.getAttribute('data-stops'));
  var qs = list('.qz-q'), res = box.querySelector('.qz-res'), back = box.querySelector('[data-back]');
  var me = box.querySelector('.qz-me'), pins = list('.qz-stop'), ok = box.querySelector('.qz-ok span');
  var motion = document.documentElement.classList.contains('js-motion');
  var answers = [], cur = 0, pos = 0, raf = 0, max = 0;
  var top = 0; // أعلى نقاط السؤال الجاري، وبعد الحلقة: أعلى نقاط السؤال الأخير
  qs.forEach(function (q) {
    top = 0;
    Array.prototype.forEach.call(q.querySelectorAll('[data-pts]'), function (b) { top = Math.max(top, +b.getAttribute('data-pts')); });
    max += top;
  });
  if (!qs.length || !max || !me) return;

  // موضع المؤشر على الخط: رقم بين 0 وآخر نقطة، مع تقريب خطّي بين النقاط
  function spot(i) {
    var a = Math.floor(i), f = i - a, p = S[a], n = S[Math.min(a + 1, S.length - 1)];
    return [p[0] + (n[0] - p[0]) * f, p[1] + (n[1] - p[1]) * f];
  }
  function place() {
    var p = spot(pos);
    me.style.left = p[0] + '%'; me.style.top = p[1] + '%';
    box.style.setProperty('--mx', p[0] + '%');
    me.classList.toggle('end', p[0] > 84); me.classList.toggle('start', p[0] < 12);
    pins.forEach(function (el, k) { el.classList.toggle('lit', pos >= STOPS[k] - 0.01); });
  }
  function travel(to) {
    cancelAnimationFrame(raf);
    if (!motion) { pos = to; place(); return; }
    var from = pos, t0 = null, dur = 520 + Math.abs(to - from) * 40;
    (function step(t) {
      if (t0 === null) t0 = t;
      var p = Math.min(1, (t - t0) / dur), e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      pos = from + (to - from) * e; place();
      if (p < 1) raf = requestAnimationFrame(step);
    })(performance.now());
  }
  function sum() { return answers.reduce(function (s, v) { return s + (v || 0); }, 0); }
  // أعلى محطة تسمح بها الإجابات، مهما كان المجموع. الأرقام ترتيب الأسئلة من الصفر (0 الدخل، 1 الطوارئ، 3 قبل الشراء، 4 الانخفاض)،
  // فلو تغيّر ترتيبها في لوحة التحرير تتغيّر هنا.
  // يصرف كل دخله وبلا مبلغ للطوارئ ← «وعي». بلا مبلغ للطوارئ، أو لم يستثمر من قبل، أو ليس لديه استثمار ← «ادخار» بالكثير.
  function cap() {
    if (answers[0] === 0 && answers[1] === 0) return 0;
    return answers[1] < 2 || answers[3] === 0 || answers[4] === 0 ? 1 : 3;
  }
  // موضع المؤشر أثناء الأسئلة: يصعد بين أول الخط ومحطة «ادخار»، لأن السؤال الأخير قد يقف بالنتيجة عندها. فلا يرجع المؤشر للخلف عند النتيجة.
  function along() { return Math.min((sum() / Math.max(1, max - top)) * STOPS[1], STOPS[cap()]); }

  // الخط فوق السؤال على الجوال (نفس حد quiz.astro): بعد كل إجابة وعند النتيجة تنزل الصفحة لأول الصندوق، فيظهر الخط والسؤال معًا
  var stacked = window.matchMedia('(max-width: 860px)');
  function reach(el) {
    el.focus({ preventScroll: stacked.matches });
    if (stacked.matches) box.scrollIntoView({ block: 'start' });
  }

  function show(i, focus) {
    cur = i;
    qs.forEach(function (q, k) { q.hidden = k !== i; });
    res.hidden = true; box.classList.remove('done');
    pins.forEach(function (el) { el.classList.remove('on'); });
    back.hidden = i === 0;
    if (focus) reach(qs[i].querySelector('.qz-t'));
  }
  function result() {
    var total = sum(), level = Math.min(cap(), Math.floor((total / (max + 1)) * 4));
    qs.forEach(function (q) { q.hidden = true; });
    Array.prototype.forEach.call(res.querySelectorAll('[data-level]'), function (a) { a.hidden = +a.getAttribute('data-level') !== level; });
    res.hidden = false; back.hidden = true; ok.hidden = true;
    box.classList.add('done');
    pins.forEach(function (el, k) { el.classList.toggle('on', k === level); });
    travel(STOPS[level]);
    reach(res.querySelector('[data-level="' + level + '"] .qz-t'));
  }

  qs.forEach(function (q, i) {
    q.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-pts]') : null;
      if (!b) return;
      Array.prototype.forEach.call(q.querySelectorAll('[data-pts]'), function (o) { o.setAttribute('aria-pressed', String(o === b)); });
      answers[i] = +b.getAttribute('data-pts');
      if (i + 1 < qs.length) { travel(along()); show(i + 1, true); } else result();
    });
  });
  back.addEventListener('click', function () { if (cur > 0) show(cur - 1, true); });
  box.querySelector('[data-again]').addEventListener('click', function () {
    answers = [];
    list('[data-pts]').forEach(function (o) { o.setAttribute('aria-pressed', 'false'); });
    travel(0); show(0, true);
  });
  // مشاركة النتيجة: قائمة المشاركة في الجوال، وفي غيره نسخ النص مع الرابط
  box.querySelector('[data-share]').addEventListener('click', function () {
    var art = res.querySelector('[data-level]:not([hidden])'), text = art ? art.getAttribute('data-say') : '', url = location.href.split('#')[0];
    if (navigator.share) { navigator.share({ text: text, url: url }).catch(function () {}); return; }
    var full = text + ' ' + url, wa = function () { window.open('https://wa.me/?text=' + encodeURIComponent(full), '_blank', 'noopener'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(full).then(function () { ok.hidden = false; }, wa); else wa();
  });

  list('[data-pts]').forEach(function (o) { o.setAttribute('aria-pressed', 'false'); });
  box.classList.add('on');
  place(); show(0, false);
})();
