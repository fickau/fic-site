// حركة الشكل الرابع «فخم» (luxe): تمرير ناعم بثقل خفيف (Lenis، للكمبيوتر بالماوس فقط)،
// وكلمات «عن النادي» تضيء مع القراءة، والشريط يمشي مع التمرير (بيد الزائر، بلا تكرار تلقائي). القائمة تغطي الشاشة.
// من طلب «تقليل الحركة» ما يشتغل له إلا القائمة: الصفحة تظهر كاملة وثابتة (luxe.css).
(function () {
  var root = document.documentElement;
  if (!root.classList.contains('look-luxe')) return;
  root.classList.add('lx-on');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(pointer: fine)').matches;
  var head = document.querySelector('[data-lx-head]');
  var draft = document.querySelector('.site > .draft');
  if (draft) root.style.setProperty('--lx-draft', draft.offsetHeight + 'px');
  // الصفحات بلا واجهة داكنة: الرأس داكن من أول
  var darkTop = !!document.querySelector('.lx-hero, .lx-ahero, .pagehead');
  if (head && !darkTop) head.classList.add('solid', 'keep');
  // الرأس ينزل تحت شريط «نسخة أولية» لين يعدّيه الزائر
  var dh = draft ? draft.offsetHeight : 0;
  // القائمة الأفقية: في الرئيسية تظهر أول ما يصغر الفيديو (طلب ربى)، وفي غيرها بعد الواجهة الداكنة
  var pinned = !!document.querySelector('.lx-hero');
  var mark = document.querySelector('.lx-hero, .lx-ahero, .pagehead');
  var hero = mark;
  var tone = function () { return document.querySelector('.site').getAttribute('data-tone') || ''; };
  var past = function () {
    if (!head) return;
    head.classList.toggle('past', window.scrollY > dh);
    if (!root.classList.contains('lx-locked')) head.classList.toggle('solid', hero ? /light|paper/.test(tone()) || hero.getBoundingClientRect().bottom < window.innerHeight * 0.15 || (!pinned && window.scrollY > dh + 24) : true); // وفوق الفاتح يغمق على طول
    // في الرئيسية: أول ما يخلّص الفيديو تصغيره (نهاية الجزء الثابت من الواجهة). وفي غيرها: بعد الواجهة الداكنة
    var white = !mark || (pinned ? mark.getBoundingClientRect().bottom <= window.innerHeight + 1 : mark.getBoundingClientRect().bottom <= head.offsetHeight);
    head.classList.toggle('white', white && (!nav || nav.hidden));
    root.style.setProperty('--lx-headh', head.offsetHeight + 'px');
  };
  window.addEventListener('scroll', past, { passive: true }); window.addEventListener('resize', past);

  // ---------- القائمة ----------
  var btn = head && head.querySelector('.lx-menu'), nav = document.getElementById('lx-nav'), lenis = null, back = null;
  // على الجوال الزر الظاهر هو زر الشريط السفلي (.dock-m)، وزر الرأس مخفي
  var dockM = document.querySelector('.dock .dock-m'), behind = [].slice.call(document.querySelectorAll('.site > .draft, #main, .site .foot'));
  var seen = function (el) { return el && el.getClientRects().length > 0; };
  past();
  if (head && window.ResizeObserver) new ResizeObserver(function () { root.style.setProperty('--lx-headh', head.offsetHeight + 'px'); }).observe(head);
  function setMenu(open) {
    if (!btn || !nav) return;
    nav.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    root.classList.toggle('lx-locked', open);
    head.classList.toggle('solid', open || head.classList.contains('keep') || window.scrollY > 40);
    past();
    if (lenis) open ? lenis.stop() : lenis.start();
    behind.forEach(function (el) { el.inert = open; });
    if (open) { back = seen(btn) ? btn : dockM; nav.scrollTop = 0; var f = nav.querySelector('a'); if (f) f.focus({ preventScroll: true }); } else if (seen(back)) back.focus();
  }
  if (btn && nav) {
    btn.addEventListener('click', function () { setMenu(nav.hidden); });
    document.addEventListener('keydown', function (e) {
      if (nav.hidden) return;
      if (e.key === 'Escape') { setMenu(false); return; }
      if (e.key === 'Tab') { // حبس التركيز داخل القائمة وزرها
        var items = [].slice.call(head.querySelectorAll('a, button')).concat([].slice.call(nav.querySelectorAll('a, button')), [].slice.call(document.querySelectorAll('.dock a, .dock button'))).filter(seen);
        var i = items.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); items[items.length - 1].focus(); }
        else if (!e.shiftKey && (i < 0 || i === items.length - 1)) { e.preventDefault(); items[0].focus(); }
      }
    });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) root.classList.remove('lx-locked'); });
    // الرجوع بزر المتصفح بعد فتح صفحة من القائمة، أو تكبير الشاشة: القائمة تنقفل
    window.addEventListener('pageshow', function (e) { if (e.persisted && !nav.hidden) setMenu(false); });
  }

  // ---------- نافذة الشخص (السيرة الذاتية) ----------
  var dlg = document.querySelector('[data-lx-dlg]');
  if (dlg && dlg.showModal) {
    var pps = [].slice.call(dlg.querySelectorAll('[data-lx-pp]')), num = dlg.querySelector('[data-lx-n]'), tot = dlg.querySelector('[data-lx-t]'), grp = dlg.querySelector('[data-lx-g]'), at = 0, opener = null, wait = false;
    var pad = function (n) { return String(n).padStart(2, '0'); };
    // اللي ينزل داخل النافذة: عمود السيرة على الكمبيوتر، والنافذة كلها على الجوال
    var scroller = function () { var t = pps[at].querySelector('.tx'); return /auto|scroll/.test(getComputedStyle(t).overflowY) ? t : dlg; };
    // التنقل داخل نفس المجموعة (القيادة، أو اللجنة، أو مجلس الخبراء)
    var show = function (i) {
      at = i;
      var g = pps[at].getAttribute('data-group'), same = pps.filter(function (p) { return p.getAttribute('data-group') === g; });
      pps.forEach(function (p, k) { p.hidden = k !== at; p.classList.remove('in'); });
      void pps[at].offsetWidth; pps[at].classList.add('in'); scroller().scrollTop = 0;
      if (num) num.textContent = pad(same.indexOf(pps[at]) + 1);
      if (tot) tot.textContent = pad(same.length);
      if (grp) grp.textContent = g;
      [].forEach.call(dlg.querySelectorAll('[data-lx-go]'), function (b) { b.hidden = same.length < 2; });
    };
    var step = function (d) {
      var g = pps[at].getAttribute('data-group'), same = pps.filter(function (p) { return p.getAttribute('data-group') === g; });
      var j = (same.indexOf(pps[at]) + d + same.length) % same.length;
      dlg.classList.remove('staged'); show(pps.indexOf(same[j]));
    };
    [].forEach.call(document.querySelectorAll('[data-lx-open]'), function (b) {
      var open = function () {
        b.classList.remove('lit'); opener = b; show(+b.getAttribute('data-lx-open'));
        dlg.showModal(); root.classList.add('lx-locked'); if (lenis) lenis.stop();
        var x = dlg.querySelector('[data-lx-close]'); if (x) x.focus();
      };
      b.addEventListener('click', function () {
        if (reduce) { open(); return; }
        // على مراحل: الصورة تتلوّن أول، وبعدها تنفتح النافذة وتطلع السيرة
        if (wait) return; wait = true;
        var big = pps[+b.getAttribute('data-lx-open')].querySelector('.ph img'); if (big) big.loading = 'eager';
        b.classList.add('lit'); dlg.classList.add('staged');
        var im = b.querySelector('.ph img'), anims = im && im.getAnimations ? im.getAnimations().map(function (a) { return a.finished.catch(function () {}); }) : [];
        var rest = function (ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); };
        Promise.all([rest(350), Promise.race([Promise.all(anims), rest(850)])]).then(function () { wait = false; open(); });
      });
    });
    dlg.querySelector('[data-lx-close]').addEventListener('click', function () { dlg.close(); });
    [].forEach.call(dlg.querySelectorAll('[data-lx-go]'), function (b) { b.addEventListener('click', function () { step(+b.getAttribute('data-lx-go')); }); });
    dlg.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') step(1); if (e.key === 'ArrowRight') step(-1);
      var s = scroller(), by = { ArrowDown: 80, ArrowUp: -80, PageDown: s.clientHeight * .85, PageUp: -s.clientHeight * .85, Home: -1e5, End: 1e5 }[e.key];
      if (by) { e.preventDefault(); s.scrollBy({ top: by, behavior: reduce ? 'auto' : 'smooth' }); }
    });
    // المؤشر فوق الصورة: النزول يحرّك السيرة جنبها
    dlg.addEventListener('wheel', function (e) { var s = scroller(); if (s !== dlg && !s.contains(e.target)) s.scrollTop += e.deltaY * (e.deltaMode === 1 ? 16 : 1); }, { passive: true });
    dlg.addEventListener('close', function () { root.classList.remove('lx-locked'); if (lenis) lenis.start(); if (opener) opener.focus(); });
  }

  // ---------- بطاقات قادة الأقسام: تنقلب وتكبر من مكانها ----------
  var fd = document.querySelector('[data-lx-flipd]');
  if (fd) {
    var fc = fd.querySelector('[data-lx-fcard]'), ff = fd.querySelector('[data-lx-ff]'), fb = fd.querySelector('[data-lx-fb]'), from = null, busy = false;
    var DUR = 'transform .85s cubic-bezier(.65,0,.25,1)';
    var toSource = function () {
      var r = from.getBoundingClientRect(), R = fc.getBoundingClientRect();
      var dx = (r.left + r.width / 2) - (R.left + R.width / 2), dy = (r.top + r.height / 2) - (R.top + R.height / 2);
      return 'translate(' + dx + 'px,' + dy + 'px) scale(' + (r.width / R.width) + ',' + (r.height / R.height) + ')';
    };
    var shut = function () {
      if (busy || !fd.open) return;
      if (reduce) { fd.close(); return; }
      busy = true; fc.style.transition = DUR; fc.classList.remove('on'); fc.style.transform = toSource() + ' rotateY(0deg)';
      var done = function () { fc.removeEventListener('transitionend', done); busy = false; fd.close(); };
      fc.addEventListener('transitionend', done);
    };
    [].forEach.call(document.querySelectorAll('[data-lx-flip]'), function (b) {
      b.addEventListener('click', function () {
        from = b; fc.setAttribute('data-k', b.getAttribute('data-k') || ''); ff.innerHTML = b.innerHTML; fb.innerHTML = b.nextElementSibling.innerHTML;
        fc.style.transition = 'none'; fc.classList.remove('on'); fc.style.transform = '';
        fd.showModal(); root.classList.add('lx-locked'); if (lenis) lenis.stop();
        if (reduce) { fc.classList.add('on'); return; }
        fc.style.transform = toSource() + ' rotateY(0deg)'; void fc.offsetWidth;
        fc.style.transition = DUR; fc.style.transform = 'rotateY(180deg)'; fc.classList.add('on');
      });
    });
    fd.addEventListener('close', function () { root.classList.remove('lx-locked'); if (lenis) lenis.start(); if (from) from.focus(); });
    fd.addEventListener('cancel', function (e) { e.preventDefault(); shut(); });
    // رابط داخل البطاقة لقسم في نفس الصفحة (نموذج التسجيل): تنقفل النافذة وينزل الزائر له
    fb.addEventListener('click', function (e) { var a = e.target.closest('a[href^="#"]'); if (!a) return; e.preventDefault(); var to = document.querySelector(a.getAttribute('href')); from = null; fd.close(); if (to) { to.scrollIntoView(); var f = to.querySelector('input'); if (f) f.focus({ preventScroll: true }); } });
    fd.querySelector('[data-lx-fclose]').addEventListener('click', shut);
    fd.addEventListener('click', function (e) { if (e.target === fd) shut(); });
  }

  // ---------- ألوان الصفحة تتبدّل مع النزول بتدرّج: اللون يمتزج بين القسمين على مسافة طويلة بدل ما يقلب فجأة ----------
  // data-lx-tone على القسم أو على جزء منه. data-lx-line: وين يكتمل التبدّل من ارتفاع الشاشة، وdata-lx-z: طول التدرّج (بالشاشات).
  // ألوان الكلام (‎--lx-fg النص، ‎--lx-fg2 النص الهادي، ‎--lx-ac اللون الأخضر) تنحسب من لون الخلفية في نفس اللحظة، فالتباين 4.5:1 محفوظ حتى في نص التدرّج.
  var site = document.querySelector('.site'), tones = [].slice.call(document.querySelectorAll('[data-lx-tone]')), onTone = [];
  // الصفحات المشتركة (القصة، الأخبار، النشرة، التواصل...) بلا data-lx-tone: الواجهة داكنة، وأقسامها تتبدّل بنفس طريقة الرئيسية
  if (!tones.length) {
    var ph = document.querySelector('main > .pagehead'), secs = [].slice.call(document.querySelectorAll('main > section'));
    if (ph && secs.length) {
      var CYC = ['white', 'deep', 'light', 'dark'], per = secs.length > 4 ? 2 : 1;
      ph.setAttribute('data-lx-auto', 'dark'); tones.push(ph);
      secs.forEach(function (s, i) { s.setAttribute('data-lx-auto', CYC[Math.floor(i / per) % 4]); if (!i) { s.setAttribute('data-lx-line', '.2'); s.setAttribute('data-lx-z', '.22'); } else s.setAttribute('data-lx-z', '.45'); tones.push(s); });
      root.classList.add('lx-auto');
    }
  }
  var toneOf = function (el) { return el.getAttribute('data-lx-tone') || el.getAttribute('data-lx-auto'); };
  var ldr = document.querySelector('.ldr'); if (ldr && tones.length) { ldr.setAttribute('data-lx-tone', 'deep'); tones.push(ldr); tones.sort(function (x, y) { return x.compareDocumentPosition(y) & 4 ? -1 : 1; }); }
  if (site && tones.length) {
    var probe = document.createElement('i'); probe.style.display = 'none'; site.appendChild(probe);
    var rgb = function (v) { probe.style.color = v; var c = getComputedStyle(probe).color, n = (c.match(/[\d.]+/g) || [0, 0, 0]).map(Number); return /color\(srgb/.test(c) ? n.slice(0, 3).map(function (x) { return x * 255; }) : n.slice(0, 3); };
    // ألوان المشاهد من luxe.css (‎--lx-p-*): للفاتح مجموعة وللداكن مجموعة، والتبدّل بينها مع النزول واحد
    var PAL = {}, pal = function () { ['dark', 'deep', 'light', 'white', 'paper'].forEach(function (k) { PAL[k] = rgb('var(--lx-p-' + k + ')'); }); };
    pal();
    var INK = rgb('var(--lx-ink)'), WHITE = [255, 255, 255], onDark = [rgb('var(--citrus)'), rgb('var(--pastel)')], onLight = [rgb('var(--green-lo)'), rgb('var(--emerald)')];
    var lum = function (c) { var f = c.map(function (v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
    var ratio = function (x, y) { var a = lum(x), b = lum(y); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); };
    var mix = function (x, y, t) { return [0, 1, 2].map(function (j) { return x[j] + (y[j] - x[j]) * t; }); };
    var css = function (c) { return 'rgb(' + c.map(Math.round).join(',') + ')'; };
    var AA = 4.6, VIA = mix(rgb('var(--pastel)'), rgb('var(--emerald)'), 0.5); // بين الداكن والأبيض يمر اللون بأخضر الهوية بدل الرمادي
    var inkFor = function (c) {
      var fg, n = 0;
      // نطاق ضيق في الوسط ما يقرا فيه الأبيض ولا الغامق: نعدّيه للجهة الأقرب
      if (ratio(c, WHITE) < AA && ratio(c, INK) < AA) { var up = lum(c) > 0.19; while (n++ < 60 && ratio(c, up ? INK : WHITE) < AA) c = mix(c, up ? WHITE : INK, 0.02); }
      fg = ratio(c, WHITE) >= AA ? WHITE : INK;
      var pick = function (list) { for (var i = 0; i < list.length; i++) if (ratio(c, list[i]) >= AA) return list[i]; return fg; };
      var soft = mix(c, fg, 0.76);
      return { bg: c, fg: fg, ac: pick(fg === WHITE ? onDark : onLight), fg2: ratio(c, soft) >= AA ? soft : fg };
    };
    var tTick = false, tops = [], lastTone = '', lastCol = '';
    var numOf = function (el, k, d) { var v = parseFloat(el.getAttribute(k)); return v > 0 ? v : d; };
    var measureT = function () { tops = tones.map(function (t) { return t.getBoundingClientRect().top + window.scrollY; }); };
    var blend = function () {
      tTick = false;
      var vh = window.innerHeight, y = window.scrollY, i = 0;
      var at = function (k) { return y + vh * numOf(tones[k], 'data-lx-line', 0.62); };
      for (var k = 0; k < tops.length; k++) if (tops[k] <= at(k)) i = k;
      var a = toneOf(tones[i]), c = PAL[a] || PAL.dark, tone = a;
      var nx = tones[i + 1];
      if (nx) { // نقترب من القسم الجاي: نمزج اللونين
        var Z = vh * numOf(nx, 'data-lx-z', 0.9), t = (at(i + 1) - (tops[i + 1] - Z)) / Z;
        if (t > 0) { t = Math.min(1, t); t = t * t * (3 - 2 * t); var b = toneOf(nx), d = PAL[b] || PAL.dark; c = Math.abs(lum(c) - lum(d)) > 0.4 ? mix(mix(c, VIA, t), mix(VIA, d, t), t) : mix(c, d, t); if (t > 0.5) tone = b; }
      }
      var o = inkFor(c), col = css(o.bg);
      if (col !== lastCol) {
        lastCol = col;
        site.style.setProperty('--lx-bg', col); site.style.setProperty('--lx-fg', css(o.fg)); site.style.setProperty('--lx-fg2', css(o.fg2)); site.style.setProperty('--lx-ac', css(o.ac));
        // اسم اللون يتبع الكلام: «فاتح» لما يكون الكلام غامق
        tone = o.fg === WHITE ? (/dark|deep/.test(tone) ? tone : 'dark') : (/light|paper/.test(tone) ? tone : 'light');
        if (tone !== lastTone) { lastTone = tone; site.setAttribute('data-tone', tone); past(); }
        onTone.forEach(function (f) { f(o); });
      }
    };
    var onT = function () { if (!tTick) { tTick = true; requestAnimationFrame(blend); } };
    measureT(); blend();
    window.addEventListener('scroll', onT, { passive: true });
    window.addEventListener('lx:mode', function () { pal(); blend(); });
    window.addEventListener('resize', function () { measureT(); onT(); });
    window.addEventListener('load', function () { measureT(); onT(); });
    if (window.ResizeObserver) new ResizeObserver(function () { measureT(); onT(); }).observe(document.body);
  }

  // ---------- قصة التأسيس: الخيط الأخضر يمتلي مع النزول ----------
  var thread = document.querySelector('[data-lx-thread]');
  if (thread && !reduce) {
    var thTick = false;
    var tFill = function () {
      thTick = false;
      var r = thread.getBoundingClientRect();
      var p = Math.min(1, Math.max(0, (window.innerHeight * 0.65 - r.top) / r.height));
      thread.style.setProperty('--lx-thread', (p * 100) + '%');
    };
    window.addEventListener('scroll', function () { if (!thTick) { thTick = true; requestAnimationFrame(tFill); } }, { passive: true });
    tFill();
  }

  // ---------- قصة التأسيس: شبكة نقاط مرتبة، والشكل يطلع لما تكبر نقاطه ----------
  // النقاط ثابتة في مكانها، والتبدّل بين شكلين موجة تطلع من الوسط (مو نقاط تطير). توقف لما تخلص أو تطلع من الشاشة.
  // كل شكل: draw يرسم الشكل، وacc يرسم الجزء اللي ياخذ الأخضر الفاتح.
  function halftone(cv, makers, onTo) {
    var ctx = cv.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1), W = 0, H = 0, S = 9, P = [], shapes = [], cur = -1, prev = -1, t0 = 0, raf = 0, live = false, mx = -1e4, my = -1e4;
    var css = getComputedStyle(root), get = function (k) { return css.getPropertyValue(k).trim(); }, CD = get('--emerald'), CL = get('--pastel'), CA = get('--citrus'), CAD = get('--green');
    var DUR = 620, WAVE = 480;
    var dark = function () { return !/light|paper/.test(site.getAttribute('data-tone') || ''); };
    function mask(fn) {
      var o = document.createElement('canvas'); o.width = Math.max(1, Math.round(W)); o.height = Math.max(1, Math.round(H));
      var c = o.getContext('2d', { willReadFrequently: true }); c.fillStyle = c.strokeStyle = '#000'; if (fn) fn(c, o.width, o.height);
      var d = c.getImageData(0, 0, o.width, o.height).data, w = o.width, h = o.height, r = Math.max(1, Math.round(S * 0.42));
      return P.map(function (p) { var n = 0, sum = 0; for (var y = -r; y <= r; y += 2) for (var x = -r; x <= r; x += 2) { var X = Math.round(p.x + x), Y = Math.round(p.y + y); n++; if (X >= 0 && Y >= 0 && X < w && Y < h) sum += d[(Y * w + X) * 4 + 3]; } return sum / n / 255; });
    }
    function size() {
      var r = cv.getBoundingClientRect(); W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      S = W < 500 && H < 220 ? 5.5 : W < 420 ? 7.5 : 9; P = [];
      var rowH = S * 0.866, wide = W > H * 1.3;
      for (var j = 0, y = S / 2; y < H; j++, y += rowH) for (var x = (j % 2 ? S : S / 2); x < W; x += S) {
        var dx = (x - W / 2) / (W / 2), dy = (y - H / 2) / (H / 2), e = wide ? Math.abs(dx) : Math.sqrt(dx * dx + dy * dy);
        if (e < 1) P.push({ x: x, y: y, d: Math.sqrt((x - W / 2) * (x - W / 2) + (y - H / 2) * (y - H / 2)), f: 1 - e * e });
      }
      var far = Math.max(W, H) / 2; P.forEach(function (p) { p.d = Math.min(1, p.d / far); });
      shapes = makers.map(function (m) { return { a: mask(m.draw), c: mask(m.acc) }; });
    }
    function to(k) { if (k === cur || !shapes.length) return; prev = cur; cur = k; t0 = performance.now(); if (onTo) onTo(k); wake(); }
    function frame(now) {
      raf = 0; if (cur < 0) return;
      var A = shapes[cur], B = prev < 0 ? null : shapes[prev], el = now - t0, busy = el < DUR + WAVE, isD = dark(), groups = { m: [], a: [], g: [] };
      for (var i = 0; i < P.length; i++) {
        var p = P[i], t = Math.min(1, Math.max(0, (el - p.d * WAVE) / DUR)), k = t * t * (3 - 2 * t);
        var b = B ? B.a[i] : 0, v = b + (A.a[i] - b) * k, wave = Math.sin(Math.PI * k) * 0.22;
        var hx = p.x - mx, hy = p.y - my, near = Math.max(0, 1 - Math.sqrt(hx * hx + hy * hy) / 64);
        var r = S * (0.07 * p.f + 0.38 * v + 0.38 * wave * p.f + 0.16 * near);
        if (r < 0.25) continue;
        var acc = (k > 0.5 ? A.c[i] : B ? B.c[i] : 0) > 0.5 && v > 0.25;
        (acc ? groups.a : v > 0.25 ? groups.m : groups.g).push(p, r);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      var paint = function (g, col, al) { ctx.fillStyle = col; ctx.globalAlpha = al; ctx.beginPath(); for (var i = 0; i < g.length; i += 2) { ctx.moveTo(g[i].x + g[i + 1], g[i].y); ctx.arc(g[i].x, g[i].y, g[i + 1], 0, 6.2832); } ctx.fill(); };
      paint(groups.g, isD ? CL : CD, 0.34); paint(groups.m, isD ? CL : CD, 1); paint(groups.a, isD ? CA : CA || CAD, 1); ctx.globalAlpha = 1;
      if (busy && live) raf = requestAnimationFrame(frame);
    }
    function wake() { if (!raf && live) raf = requestAnimationFrame(frame); }
    cv.addEventListener('pointermove', function (e) { if (e.pointerType === 'touch') return; var r = cv.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; wake(); });
    cv.addEventListener('pointerleave', function () { mx = my = -1e4; wake(); });
    var rt = 0, lastW = 0; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { if (cv.clientWidth === lastW) return; lastW = cv.clientWidth; size(); wake(); }, 150); });
    onTone.push(wake); lastW = cv.clientWidth; size();
    return { to: to, cur: function () { return cur; }, live: function (v) { live = v; if (v) wake(); } };
  }
  (function () {
    var cv = document.querySelector('[data-lx-story-dots]');
    if (!cv || reduce || !cv.getContext) return;
    var saga = cv.closest('.lx-saga'), steps = [].slice.call(saga.querySelectorAll('[data-lx-shape]'));
    root.classList.add('lx-saga-on');
    var ask = saga.querySelector('.ask'), fam = ask ? getComputedStyle(ask).fontFamily : 'sans-serif', TAU = 6.2832;
    var disc = function (c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
    var logo = new Image();
    var text = function (txt, part) { return function (c, w, h) {
      var f = Math.min(w, h) * 0.95; c.font = '700 ' + f + 'px ' + fam; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.direction = 'rtl';
      var m = c.measureText(txt), top = m.actualBoundingBoxAscent, bot = m.actualBoundingBoxDescent, k = Math.min(1, Math.min(w, h) * 0.72 / (top + bot));
      f *= k; c.font = '700 ' + f + 'px ' + fam; var y = h / 2 + (top - bot) * k / 2, H2 = (top + bot) * k;
      if (part) { c.beginPath(); c.rect(0, h / 2 + H2 * 0.24, w, h); c.clip(); } // نقطة علامة الاستفهام
      c.fillText(txt, w / 2, y);
    }; };
    var mark = function (part) { return function (c, w, h) {
      var s = Math.min(w, h) * 0.78, r = logo.width / logo.height, lw = r > 1 ? s : s * r, lh = r > 1 ? s / r : s, x = (w - lw) / 2, y = (h - lh) / 2;
      if (part) { c.beginPath(); c.rect(x + lw * 0.72, y, lw, lh * 0.42); c.clip(); } // رأس السهم
      c.drawImage(logo, x, y, lw, lh);
    }; };
    var QM = root.lang === 'en' ? '?' : '\u061F';
    var MAKE = {
      ask: { draw: text(QM), acc: text(QM, true) },
      logo: { draw: mark(), acc: mark(true) },
      // لقاء: دائرتان تتقاطعان (الطالب والأستاذ)، والمشترك بينهما بالأخضر الفاتح
      meet: { draw: function (c, w, h) { var u = Math.min(w, h), r = u * 0.25, k = u * 0.15; c.lineWidth = u * 0.055; [-1, 1].forEach(function (s) { c.beginPath(); c.arc(w / 2 + s * k, h / 2, r, 0, TAU); c.stroke(); }); MAKE.meet.acc(c, w, h); },
        acc: function (c, w, h) { var u = Math.min(w, h), r = u * 0.2, k = u * 0.15; c.save(); c.beginPath(); c.arc(w / 2 - k, h / 2, r, 0, TAU); c.clip(); disc(c, w / 2 + k, h / 2, r); c.restore(); } },
      // جسر: المجتمع الجامعي في طرف والقطاع في طرف، والخط يربطهم
      bridge: { draw: function (c, w, h) { var u = Math.min(w, h), X = w / 2, Y = h / 2, k = u * 0.28; c.lineWidth = u * 0.05; c.lineCap = 'round';
          [-1, 1].forEach(function (s) { [-0.62, 0, 0.62].forEach(function (a) { var x = X + s * (k + Math.cos(a) * u * 0.0 + u * 0.12 * (1 - Math.abs(a))), y = Y + a * u * 0.42; c.lineWidth = u * 0.022; c.beginPath(); c.moveTo(X + s * k, Y); c.lineTo(x, y); c.stroke(); disc(c, x, y, u * 0.045); }); disc(c, X + s * k, Y, u * 0.1); });
          MAKE.bridge.acc(c, w, h); },
        acc: function (c, w, h) { var u = Math.min(w, h), k = u * 0.17; c.lineWidth = u * 0.05; c.lineCap = 'round'; c.beginPath(); c.moveTo(w / 2 - k, h / 2); c.quadraticCurveTo(w / 2, h / 2 - u * 0.2, w / 2 + k, h / 2); c.stroke(); } }
    };
    logo.onload = function () { (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () {
      var D = halftone(cv, steps.map(function (st) { return MAKE[st.getAttribute('data-lx-shape')] || MAKE.logo; }), function (k) { steps.forEach(function (st, i) { st.classList.toggle('now', i === k); }); });
      new IntersectionObserver(function (es) { var on = es[es.length - 1].isIntersecting; D.live(on); if (on && D.cur() < 0) D.to(0); }, { threshold: 0.2 }).observe(cv);
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) D.to(steps.indexOf(e.target)); }); }, { rootMargin: '-48% 0px -48% 0px' });
      steps.forEach(function (st) { io.observe(st); });
    }); };
    logo.src = cv.getAttribute('data-logo');
  })();

  // ---------- شريط أقسام الصفحة: يضيء القسم الظاهر ----------
  var jump = document.querySelector('.lx-jump');
  if (jump && 'IntersectionObserver' in window) {
    var links = [].slice.call(jump.querySelectorAll('a'));
    var io2 = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) { var on = a.getAttribute('href') === '#' + e.target.id; a.classList.toggle('on', on); if (on) { var ul = a.closest('ul'); ul.scrollTo({ left: a.offsetLeft - (ul.clientWidth - a.offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth' }); } });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    links.forEach(function (a) { var t = document.getElementById(a.getAttribute('href').slice(1)); if (t) io2.observe(t); });
  }

  // ---------- أعضاء النادي: اكتب اسمك وتطلع بطاقتك ----------
  var mem = document.querySelector('[data-lx-members]');
  if (mem) {
    var mIn = mem.querySelector('input'), mHint = mem.querySelector('[data-lx-mhint]'), mCard = mem.querySelector('[data-lx-mcard]'), mOut = mem.querySelector('[data-lx-mout]'), rib = mem.querySelector('[data-lx-mrib]'), mAll = mem.querySelector('[data-lx-mall]');
    var idle = mHint.textContent;
    // المقارنة تتجاهل التشكيل والهمزات والتاء المربوطة والألف المقصورة والمسافات
    var plain = function (t) { return t.toLowerCase().replace(/[\u0610-\u061A\u064B-\u065F\u0670\u0640\[\]]/g, '').replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627').replace(/\u0629/g, '\u0647').replace(/\u0649|\u0626/g, '\u064A').replace(/\u0624/g, '\u0648').replace(/\u0621/g, '').replace(/\s+/g, ' ').trim(); };
    var people = [].slice.call(mAll.querySelectorAll('li')).map(function (li) { var n = li.textContent.trim(), p = plain(n); return { n: n, p: p, w: p.split(' '), c: p.replace(/ /g, ''), b: null }; });
    people.forEach(function (x, i) { var b = document.createElement('button'); b.type = 'button'; b.textContent = x.n; b.tabIndex = i ? -1 : 0; x.b = b; rib.appendChild(b); b.addEventListener('click', function () { choose(x); }); });
    mAll.hidden = true; [rib, mCard, mem.querySelector('[data-lx-mq]')].forEach(function (e) { e.hidden = false; });
    var shown = null;
    var put = function (x) {
      people.forEach(function (y) { y.b.setAttribute('aria-pressed', String(y === x)); });
      if (x === shown) return; shown = x;
      mOut.textContent = x ? x.n : mOut.getAttribute('data-idle'); mCard.classList.toggle('has', !!x);
      mCard.classList.remove('pop'); void mCard.offsetWidth; if (x && !reduce) mCard.classList.add('pop');
    };
    var see = function (b) { rib.scrollTo({ left: b.offsetLeft - (rib.clientWidth - b.offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth' }); };
    var choose = function (x) { people.forEach(function (y) { y.b.hidden = false; y.b.tabIndex = y === x ? 0 : -1; }); mIn.value = x.n; put(x); mHint.textContent = x.n; see(x.b); };
    var find = function () {
      var q = plain(mIn.value), qc = q.replace(/ /g, ''), qw = q.split(' ');
      if (!q) { people.forEach(function (y, i) { y.b.hidden = false; y.b.tabIndex = i ? -1 : 0; }); put(null); mHint.textContent = idle; rib.scrollLeft = 0; return; }
      var hit = people.filter(function (y) { return y.c.indexOf(qc) === 0 || qw.every(function (w) { return y.w.some(function (v) { return v.indexOf(w) === 0; }); }); });
      hit.sort(function (x, y) { return (x.c.indexOf(qc) === 0 ? 0 : 1) - (y.c.indexOf(qc) === 0 ? 0 : 1); });
      people.forEach(function (y) { y.b.hidden = hit.length > 0 && hit.indexOf(y) < 0; y.b.tabIndex = -1; }); (hit[0] || people[0]).b.tabIndex = 0; rib.scrollLeft = 0;
      put(hit[0] || null);
      mHint.textContent = !hit.length ? 'لم نجد الاسم. جرّب كتابة الاسم الأول فقط.' : hit.length > 1 ? 'وجدنا أكثر من اسم. أكمل الكتابة أو اختر اسمك من الشريط.' : 'هذه بطاقتك، فصوّرها وشاركها.';
    };
    mIn.addEventListener('input', find);
    rib.addEventListener('keydown', function (e) {
      var d = { ArrowLeft: 1, ArrowRight: -1, Home: -1e4, End: 1e4 }[e.key]; if (!d) return; e.preventDefault();
      if (getComputedStyle(rib).direction === 'ltr' && Math.abs(d) === 1) d = -d;
      var on = people.filter(function (y) { return !y.b.hidden; }), i = on.findIndex(function (y) { return y.b === document.activeElement; }), j = Math.max(0, Math.min(on.length - 1, i + d));
      if (i > -1) on[i].b.tabIndex = -1; on[j].b.tabIndex = 0; on[j].b.focus({ preventScroll: true }); see(on[j].b);
    });
  }

  if (reduce) return;
  root.classList.add('lx-js');

  // ---------- تذاكر التسجيل المبكر: تنفرد مع النزول، وتميل مع المؤشر ----------
  var tix = document.querySelector('[data-lx-tix]');
  if (tix) {
    var xTick = false, spread = function () { xTick = false; var r = tix.getBoundingClientRect(), vh = window.innerHeight, p = Math.min(1, Math.max(0, (vh * 0.92 - r.top) / (vh * 0.5))); tix.style.setProperty('--p', (1 - Math.pow(1 - p, 3)).toFixed(4)); };
    window.addEventListener('scroll', function () { if (!xTick) { xTick = true; requestAnimationFrame(spread); } }, { passive: true }); window.addEventListener('resize', spread); spread();
    if (fine) [].forEach.call(tix.querySelectorAll('[data-lx-tilt]'), function (c) {
      c.addEventListener('pointermove', function (e) { var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; c.style.setProperty('--ry', (x * 9).toFixed(2) + 'deg'); c.style.setProperty('--rx', (-y * 7).toFixed(2) + 'deg'); c.style.setProperty('--sx', (x * 60).toFixed(1) + '%'); });
      c.addEventListener('pointerleave', function () { ['--ry', '--rx', '--sx'].forEach(function (k) { c.style.removeProperty(k); }); });
    });
  }

  // ---------- أرقامنا: كل خانة تلفّ وتستقر على رقمها، مرة وحدة أول ما ينشاف السطر ----------
  var rolls = [].slice.call(document.querySelectorAll('[data-lx-roll]'));
  if (rolls.length && 'IntersectionObserver' in window) {
    rolls.forEach(function (b) {
      var v = b.textContent.trim(), sr = document.createElement('span'), reel = document.createElement('span'), n = 0;
      sr.className = 'sr'; sr.textContent = v; reel.className = 'reel'; reel.setAttribute('aria-hidden', 'true');
      v.split('').forEach(function (ch) {
        var s = document.createElement('span');
        if (/\d/.test(ch)) { s.className = 'dg'; var col = document.createElement('span'); col.className = 'col'; col.style.setProperty('--to', String(10 + +ch)); col.style.setProperty('--k', String(n++)); for (var j = 0; j <= 10 + +ch; j++) { var e = document.createElement('i'); e.textContent = String(j % 10); col.appendChild(e); } s.appendChild(col); }
        else s.textContent = ch;
        reel.appendChild(s);
      });
      b.textContent = ''; b.appendChild(sr); b.appendChild(reel);
    });
    var rio = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.closest('li').classList.add('go'); rio.unobserve(e.target); } }); }, { rootMargin: '0px 0px -18% 0px' });
    rolls.forEach(function (b) { rio.observe(b); });
  }

  // ---------- التمرير الناعم ----------
  if (fine && window.Lenis) {
    try {
      // ثقل التمرير: lerp أكبر = أخف وأسرع استجابة (كان 0.085). wheelMultiplier = المسافة لكل حركة
      lenis = new window.Lenis({ lerp: 0.16, wheelMultiplier: 1, smoothWheel: true, anchors: { offset: -120 } });
      var raf = function (t) { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    } catch (e) { lenis = null; }
  }

  // ---------- الفيديو ----------
  var vid = document.querySelector('[data-lx-video]');
  if (vid) {
    var conn = navigator.connection;
    if (!(conn && (conn.saveData || /2g/.test(conn.effectiveType || '')))) {
      var tall = vid.getAttribute('data-src-tall') && matchMedia('(orientation: portrait)').matches;
      vid.addEventListener('playing', function () { vid.classList.add('on'); }, { once: true });
      // على الكمبيوتر يبدأ لما يتحمّل منه ما يكفي (أو بعد 8 ثواني)، عشان ما يقطّع أول ما يشتغل، ويوقف والواجهة خارج الشاشة
      var ready = !fine, onScreen = true, held = false, vp = document.querySelector('[data-lx-vp]');
      var run = function () { if (!ready || !onScreen || held) return; var p = vid.play(); if (p && p.catch) p.catch(function () {}); };
      var go = function () { if (!ready) { ready = true; run(); } };
      if (fine) { vid.preload = 'auto'; vid.addEventListener('canplaythrough', go, { once: true }); setTimeout(go, 8000); }
      vid.src = vid.getAttribute(tall ? 'data-src-tall' : 'data-src'); // نسخة طولية للجوال
      if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { onScreen = es[es.length - 1].isIntersecting; if (onScreen) run(); else vid.pause(); }).observe(vid.closest('.lx-hero') || vid);
      run();
      // زر الإيقاف والتشغيل: كل حركة أطول من خمس ثوانٍ لها زر
      if (vp) vid.addEventListener('playing', function () { vp.hidden = false; }, { once: true });
      if (vp) vp.addEventListener('click', function () {
        held = !held; if (held) vid.pause(); else run();
        vp.classList.toggle('off', held); vp.setAttribute('aria-label', vp.getAttribute(held ? 'data-play' : 'data-pause'));
      });
    }
  }

  // ---------- الواجهة: الفيديو يصغر شوي والعنوان يطلع مع النزول ----------
  var hsec = document.querySelector('.lx-hero'), hm = document.querySelector('[data-lx-hmedia]'), hc = document.querySelector('[data-lx-hcopy]');
  if (hsec && hm) {
    var hTick = false;
    var hMove = function () {
      hTick = false;
      var r = hsec.getBoundingClientRect(), span = Math.max(1, r.height - window.innerHeight);
      var p = Math.min(1, Math.max(0, -r.top / span));
      hm.style.transform = 'scale(' + (1 - 0.2 * p) + ')';
      hm.style.setProperty('--lx-c', p);
    };
    window.addEventListener('scroll', function () { if (!hTick) { hTick = true; requestAnimationFrame(hMove); } }, { passive: true });
    hMove();
  }

  // ---------- الكلمات والشريط ----------
  var words = document.querySelector('[data-lx-words]');
  // الكلمات تتقسّم هنا وقت التشغيل (مو في الصفحة) عشان الترجمة الإنجليزية تلقى النص كامل
  if (words && root.lang === 'ar' && !words.querySelector('span')) {
    var txt = words.textContent.trim();
    words.setAttribute('aria-label', txt);
    words.innerHTML = '';
    txt.split(/\s+/).forEach(function (w, i, a) { var s = document.createElement('span'); s.setAttribute('aria-hidden', 'true'); s.textContent = w; words.appendChild(s); if (i < a.length - 1) words.appendChild(document.createTextNode(' ')); });
  }
  var wspans = words ? [].slice.call(words.querySelectorAll('span')) : [];
  var band = document.querySelector('[data-lx-band]');
  var lit = -1, ticking = false;
  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };

  function frame() {
    ticking = false;
    var vh = window.innerHeight || 1, y = window.scrollY;
    if (words && wspans.length) {
      var wr = words.getBoundingClientRect();
      var q = clamp((vh * 0.85 - wr.top) / (wr.height + vh * 0.35));
      var k = Math.round(q * wspans.length);
      if (k !== lit) { wspans.forEach(function (s, i) { s.classList.toggle('on', i < k); }); lit = k; }
    }
    if (band) {
      var br = band.getBoundingClientRect();
      var bp = clamp((vh - br.top) / (vh + br.height));
      band.style.setProperty('--lx-x', (bp * band.scrollWidth * 0.33).toFixed(1) + 'px');
    }
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  frame();

  // ---------- ظهور العناصر ----------
  var rv = [].slice.call(document.querySelectorAll('[data-lx-rv]'));
  if ('IntersectionObserver' in window) {
    rv.forEach(function (el) {
      var sib = el.parentElement ? [].indexOf.call(el.parentElement.children, el) : 0;
      el.style.setProperty('--d', String(sib % 6));
    });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    rv.forEach(function (el) { io.observe(el); });
  } else rv.forEach(function (el) { el.classList.add('in'); });
})();
