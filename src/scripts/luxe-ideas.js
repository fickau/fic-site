// إضافات نسخة «فخم مع الأفكار الإبداعية» (/plus-luxe): زر الفاتح والداكن، وحبس التركيز في القائمة، وتمرير النوافذ الطويلة.
// يشتغل قبل luxe.js، ولا يغيّر فيه شي. ما ينحط في «فخم» الأصلي (src/layouts/Base.astro).
(function () {
  var root = document.documentElement;
  if (!root.classList.contains('ideas') || !root.classList.contains('look-luxe')) return;

  // ---------- الفاتح والداكن ----------
  // نفس الخانة (fic-mode) اللي تقراها باقي الأشكال. بلا اختيار محفوظ كل صفحة تفتح على تصميمها الأصلي (root.ficMode في Base.astro).
  var btns = [].slice.call(document.querySelectorAll('.lx-mode'));
  var set = function (on) {
    root.classList.toggle('dm', on);
    btns.forEach(function (b) {
      var t = b.getAttribute(on ? 'data-light' : 'data-dark'), l = b.querySelector('.mode-l');
      if (l) l.textContent = t;
      b.title = t;
    });
  };
  set(root.classList.contains('dm'));
  btns.forEach(function (b) {
    b.hidden = false;
    b.addEventListener('click', function () {
      var on = !root.classList.contains('dm');
      set(on);
      try { localStorage.setItem('fic-mode', on ? 'dark' : 'light'); } catch (e) {}
    });
  });
  // تغيّر الاختيار في تبويب ثاني، أو تغيّر وضع الجهاز والزائر ما اختار
  var again = function () { if (root.ficMode) set(root.ficMode()); };
  window.addEventListener('storage', function (e) { if (e.key === 'fic-mode') again(); });
  var mq = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
  if (mq && mq.addEventListener) mq.addEventListener('change', again);

  // ---------- القائمة: التركيز يبقى بين الرأس والقائمة ----------
  var head = document.querySelector('[data-lx-head]'), nav = document.getElementById('lx-nav');
  if (head && nav) {
    var behind = [].slice.call(document.querySelectorAll('.site > .draft, #main, .site .foot'));
    var see = function (el) { return el.getClientRects().length > 0; };
    // المحتوى خلف القائمة ما ينوصل له لا بالتركيز ولا بقارئ الشاشة، فما نحتاج aria-modal (الرأس وزر الإغلاق برّا القائمة)
    nav.removeAttribute('aria-modal');
    new MutationObserver(function () { behind.forEach(function (el) { el.inert = !nav.hidden; }); }).observe(nav, { attributes: true, attributeFilter: ['hidden'] });
    document.addEventListener('keydown', function (e) {
      if (nav.hidden || (e.key !== 'Tab' && e.key !== 'Escape')) return;
      if (document.querySelector('dialog[open]')) { e.stopImmediatePropagation(); return; } // البحث مفتوح فوق القائمة: المفتاح له
      if (e.key !== 'Tab') return;
      e.stopImmediatePropagation();
      var items = [].slice.call(head.querySelectorAll('a, button')).concat([].slice.call(nav.querySelectorAll('a, button'))).filter(see);
      var i = items.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); items[items.length - 1].focus(); }
      else if (!e.shiftKey && (i < 0 || i === items.length - 1)) { e.preventDefault(); items[0].focus(); }
    });
    // الرجوع بزر المتصفح بعد فتح صفحة من القائمة: نقفلها
    window.addEventListener('pageshow', function (e) { if (e.persisted && !nav.hidden) head.querySelector('.lx-menu').click(); });
  }

  // ---------- الرأس مع «تقليل الحركة» ----------
  // luxe.js يغمّق الرأس بعد الواجهة ضمن الحركة بس، فمن طلب تقليلها كان يشوف كتابة بيضاء فوق محتوى فاتح
  var hero = document.querySelector('.lx-hero, .lx-ahero');
  if (head && hero && matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var solid = function () { if (!root.classList.contains('lx-locked')) head.classList.toggle('solid', hero.getBoundingClientRect().bottom < window.innerHeight * 0.15); };
    solid(); window.addEventListener('scroll', solid, { passive: true });
  }

  // ---------- التمرير بعجلة الماوس داخل القائمة والبحث ونافذة الشخص ----------
  [].forEach.call(document.querySelectorAll('.lx-nav, .srch, .lx-dlg'), function (el) { el.setAttribute('data-lenis-prevent', ''); });

  // Esc في خانة البحث يقفل من أول ضغطة (المتصفح يمسح النص بس)، والقائمة تحته تبقى مفتوحة
  var find = document.getElementById('srch'), box = find && find.querySelector('.srch-in');
  if (box) box.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); find.close(); } });

  // ---------- «عن النادي»: النص كامل لقارئ الشاشة، والكلمات المقسّمة للعين فقط ----------
  var words = document.querySelector('[data-lx-words]');
  if (words && root.lang === 'ar' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var txt = words.textContent.trim(), full = document.createElement('p');
    full.className = 'vh'; full.textContent = txt;
    words.parentNode.insertBefore(full, words);
    words.setAttribute('aria-hidden', 'true'); words.textContent = '';
    txt.split(/\s+/).forEach(function (w, i) {
      if (i) words.appendChild(document.createTextNode(' '));
      var s = document.createElement('span'); s.textContent = w; words.appendChild(s);
    });
  }
})();
