// حركة الشكل الرابع «فخم» (luxe): التمرير هو تمرير المتصفح نفسه بلا مكتبة (المكتبة كانت تعلّق الصفحة على الأجهزة المشغولة)،
// والشريط يمشي مع التمرير (بيد الزائر، بلا تكرار تلقائي). القائمة تغطي الشاشة.
// من طلب «تقليل الحركة» ما يشتغل له إلا القائمة: الصفحة تظهر كاملة وثابتة (luxe.css).
(function () {
  var root = document.documentElement;
  if (!root.classList.contains('look-luxe')) return;
  root.classList.add('lx-on');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(pointer: fine)').matches;
  var head = document.querySelector('[data-lx-head]');
  // الصفحات بلا واجهة داكنة: الرأس داكن من أول
  var darkTop = !!document.querySelector('.lx-hero, .lx-ahero, .pagehead');
  if (head && !darkTop) head.classList.add('solid', 'keep');
  // القائمة الأفقية: في الرئيسية تظهر أول ما يصغر الفيديو (طلب ربى)، وفي غيرها بعد الواجهة الداكنة
  var pinned = !!document.querySelector('.lx-hero');
  // في الرئيسية الواجهة ثابتة، فالمقياس هو الطبقة اللي تمشي فوقها
  var over = document.querySelector('.lx-over');
  var mark = over || document.querySelector('.lx-hero, .lx-ahero, .pagehead');
  var hero = mark;
  var tone = function () { return document.querySelector('.site').getAttribute('data-tone') || ''; };
  var past = function () {
    if (!head) return;
    head.classList.toggle('past', window.scrollY > 0);
    if (!root.classList.contains('lx-locked')) head.classList.toggle('solid', hero ? /light|paper/.test(tone()) || (over ? over.getBoundingClientRect().top < window.innerHeight * 0.15 : hero.getBoundingClientRect().bottom < window.innerHeight * 0.15) || (!pinned && window.scrollY > 24) : true); // وفوق الفاتح يغمق على طول
    // في الرئيسية: أول ما توصل الطبقة لأعلى الشاشة. وفي غيرها: بعد الواجهة الداكنة
    var white = !mark || (over ? mark.getBoundingClientRect().top <= head.offsetHeight : mark.getBoundingClientRect().bottom <= head.offsetHeight);
    head.classList.toggle('white', white && (!nav || nav.hidden));
  };
  var pTick = false; // مرة وحدة في الإطار مهما تكرر حدث التمرير
  window.addEventListener('scroll', function () { if (!pTick) { pTick = true; requestAnimationFrame(function () { pTick = false; past(); }); } }, { passive: true }); window.addEventListener('resize', past);

  // ---------- القائمة ----------
  var btn = head && head.querySelector('.lx-menu'), nav = document.getElementById('lx-nav'), back = null;
  // على الجوال الزر الظاهر هو زر الشريط السفلي (.dock-m)، وزر الرأس مخفي
  var dockM = document.querySelector('.dock .dock-m'), behind = [].slice.call(document.querySelectorAll('#main, .site .foot'));
  var seen = function (el) { return el && el.getClientRects().length > 0; };
  past(); if (head) root.style.setProperty('--lx-headh', head.offsetHeight + 'px');
  if (head && window.ResizeObserver) new ResizeObserver(function () { root.style.setProperty('--lx-headh', head.offsetHeight + 'px'); }).observe(head);
  function setMenu(open) {
    if (!btn || !nav) return;
    nav.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    root.classList.toggle('lx-locked', open);
    head.classList.toggle('solid', open || head.classList.contains('keep') || window.scrollY > 40);
    past();
    behind.forEach(function (el) { el.inert = open; });
    if (open) { back = seen(btn) ? btn : dockM; nav.scrollTop = 0; nav.tabIndex = -1; nav.focus({ preventScroll: true }); } else if (seen(back)) back.focus();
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
        dlg.showModal(); root.classList.add('lx-locked');
        var x = dlg.querySelector('[data-lx-close]'); if (x) x.focus();
      };
      b.addEventListener('click', function () {
        if (reduce) { open(); return; }
        // على مراحل قصيرة: الصورة تتلوّن، ثم تنفتح النافذة وتطلع السيرة
        if (wait) return; wait = true;
        var big = pps[+b.getAttribute('data-lx-open')].querySelector('.ph img'); if (big) big.loading = 'eager';
        b.classList.add('lit'); dlg.classList.add('staged');
        // الفتح سريع (طلب عبدالرحمن 26 ديسمبر: «يطول عبال يفتح»): لمحة تلوين قصيرة ثم النافذة، بدل انتظار يصل إلى 0.85 ثانية
        setTimeout(function () { wait = false; open(); }, 140);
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
    dlg.addEventListener('close', function () { root.classList.remove('lx-locked'); if (opener) opener.focus(); });
  }

  // ---------- بطاقات قادة الأقسام: تنقلب وتكبر من مكانها ----------
  var fd = document.querySelector('[data-lx-flipd]');
  if (fd) {
    var fc = fd.querySelector('[data-lx-fcard]'), ff = fd.querySelector('[data-lx-ff]'), fb = fd.querySelector('[data-lx-fb]'), from = null, busy = false;
    var DUR = 'transform .5s cubic-bezier(.65,0,.25,1)'; // كان .85 ثانية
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
        fd.showModal(); root.classList.add('lx-locked');
        if (reduce) { fc.classList.add('on'); return; }
        fc.style.transform = toSource() + ' rotateY(0deg)'; void fc.offsetWidth;
        fc.style.transition = DUR; fc.style.transform = 'rotateY(180deg)'; fc.classList.add('on');
      });
    });
    fd.addEventListener('close', function () { root.classList.remove('lx-locked'); if (from) from.focus(); });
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
    var PAL = {}, pal = function () { ['dark', 'deep', 'light', 'white', 'paper'].forEach(function (k) { PAL[k] = rgb('var(--lx-p-' + k + ')'); }); INK = rgb('var(--lx-ink)'); };
    var INK; pal(); // لون الكلام الغامق يتبع الوضع: في الفاتح أخضر غامق
    var WHITE = [255, 255, 255], onDark = [rgb('var(--citrus)'), rgb('var(--pastel)')], onLight = [rgb('var(--green-lo)'), rgb('var(--emerald)')];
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
      var soft = mix(c, fg, fg === INK ? 0.88 : 0.76);
      return { bg: c, fg: fg, ac: pick(fg === WHITE ? onDark : onLight), fg2: ratio(c, soft) >= AA ? soft : fg };
    };
    // صف الحشد فيه أكثر من 100 مجسم، ومتغيرات اللون لو انحطت على الصفحة كلها ينحسب كل مجسم مع كل تبدّل. فالألوان تنحط على جيران الحشد، وهو لوحه ثابت اللون.
    var crowd = site.querySelector('.tc'), painted = [];
    if (crowd) (function walk(el) { [].forEach.call(el.children, function (c) { if (c === crowd || /^(SCRIPT|STYLE|TEMPLATE)$/.test(c.tagName)) return; if (c.contains(crowd)) walk(c); else painted.push(c); }); })(site); else painted = [site];
    var paintOn = function (el, o, col) { el.style.setProperty('--lx-bg', col); el.style.setProperty('--lx-fg', css(o.fg)); el.style.setProperty('--lx-fg2', css(o.fg2)); el.style.setProperty('--lx-ac', css(o.ac)); };
    var tTick = false, tops = [], lastTone = '', lastCol = '', lastY = window.scrollY, settle = 0;
    var numOf = function (el, k, d) { var v = parseFloat(el.getAttribute(k)); return v > 0 ? v : d; };
    var measureT = function () { tops = tones.map(function (t) { return t.getBoundingClientRect().top + window.scrollY; }); };
    var blend = function () {
      tTick = false;
      var vh = window.innerHeight, y = window.scrollY, i = 0, dy = Math.abs(y - lastY); lastY = y;
      // التمرير السريع (زر عجلة الماوس أو سحب الشريط): كل تغيّر في اللون يعيد تلوين الصفحة كلها، وكان يحصل في كل إطار فيعلّق الموقع.
      // الحل: والصفحة تتحرك ينزل التدرّج على درجات (3 درجات في التمرير الهادي، ومرة وحدة بين القسمين في السريع)، وluxe.css ينعّم ما بين الدرجتين
      // بانتقال قصير على لون الخلفية، فيبقى التدرّج متصلًا للعين. ولما يقف التمرير يرجع اللون إلى قيمته المضبوطة.
      var stepsT = dy > 12 ? 1 : dy > 0.5 ? 3 : 0;
      if (stepsT) { clearTimeout(settle); settle = setTimeout(onT, 160); }
      var at = function (k) { return y + vh * numOf(tones[k], 'data-lx-line', 0.62); };
      for (var k = 0; k < tops.length; k++) if (tops[k] <= at(k)) i = k;
      var a = toneOf(tones[i]), c = PAL[a] || PAL.dark, tone = a;
      var nx = tones[i + 1];
      if (nx) { // نقترب من القسم الجاي: نمزج اللونين
        var Z = vh * numOf(nx, 'data-lx-z', 0.9), t = (at(i + 1) - (tops[i + 1] - Z)) / Z;
        if (t > 0) { t = Math.min(1, t); if (stepsT) t = Math.round(t * stepsT) / stepsT; t = t * t * (3 - 2 * t); var b = toneOf(nx), d = PAL[b] || PAL.dark; c = Math.abs(lum(c) - lum(d)) > 0.4 ? mix(mix(c, VIA, t), mix(VIA, d, t), t) : mix(c, d, t); if (t > 0.5) tone = b; }
      }
      var o = inkFor(c), col = css(o.bg);
      if (col !== lastCol) {
        lastCol = col;
        if (crowd) { if (!site.style.getPropertyValue('--lx-bg')) paintOn(site, o, col); site.style.backgroundColor = col; }
        painted.forEach(function (el) { paintOn(el, o, col); });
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
    var thTick = false, thLast = '';
    var tFill = function () {
      thTick = false;
      if (thread.closest('[data-m]')) return;
      var r = thread.getBoundingClientRect();
      var p = Math.min(1, Math.max(0, (window.innerHeight * 0.65 - r.top) / r.height));
      var pc = (Math.round(p * 200) / 2) + '%'; if (pc !== thLast) { thLast = pc; thread.style.setProperty('--lx-thread', pc); }
    };
    window.addEventListener('scroll', function () { if (!thTick) { thTick = true; requestAnimationFrame(tFill); } }, { passive: true });
    tFill();
  }

  // ---------- قصة التأسيس: مشهد مرسوم ينزل مع القراءة ----------
  // كل فقرة لها محطة. الموضع يتبع التمرير نفسه بنعومة (يلحقه شوي شوي)، والخط بين المحطات ينرسم قبل ما توصل المحطة التالية.
  // من طلب «تقليل الحركة»: ينتقل بين المحطات كاملة بلا حركة.
  (function () {
    var sc = document.querySelector('[data-lx-scene]'); if (!sc) return;
    var saga = sc.closest('.lx-saga'), steps = [].slice.call(saga.querySelectorAll('[data-lx-step]')), inn = sc.querySelector('.scn-in'), G = [].slice.call(sc.querySelectorAll('.scn-s')), L = [].slice.call(sc.querySelectorAll('.scn-l')), H = +sc.getAttribute('data-h');
    if (!steps.length) return;
    root.classList.add('lx-saga-on');
    var mids = [], cur = 0, want = 0, raf = 0, last = -1, lim = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
    var measure = function () { mids = steps.map(function (li) { var r = li.getBoundingClientRect(); return r.top + window.scrollY + r.height / 2; }); };
    var target = function () {
      var y = window.scrollY + innerHeight * (innerWidth < 900 ? 0.6 : 0.5), i = 0;
      while (i < mids.length - 1 && y > mids[i + 1]) i++;
      return i >= mids.length - 1 ? mids.length - 1 : i + lim((y - mids[i]) / (mids[i + 1] - mids[i]));
    };
    var paint = function () {
      // المحطة تثبت شوي في الوسط قبل ما ينزل المشهد للي بعدها
      var k = Math.floor(cur), f = lim((cur - k - 0.18) / 0.64), pos = k + f * f * (3 - 2 * f);
      inn.setAttribute('transform', 'translate(0 ' + (-pos * H).toFixed(1) + ')');
      G.forEach(function (g, i) { g.style.setProperty('--q', (i ? lim((cur - i + 0.62) / 0.6) : 1).toFixed(3)); });
      L.forEach(function (l, i) { l.style.setProperty('--q', lim((cur - i - 0.12) / 0.5).toFixed(3)); });
      var near = Math.round(cur); if (near !== last) { last = near; steps.forEach(function (li, i) { li.classList.toggle('now', i === near); }); }
    };
    var tick = function () {
      raf = 0; var d = want - cur;
      if (Math.abs(d) < 0.002) cur = want; else { cur += d * 0.14; raf = requestAnimationFrame(tick); }
      paint();
    };
    var go = function () { if (saga.hasAttribute('data-m')) return; want = target(); if (reduce) want = Math.round(want); if (reduce) { cur = want; paint(); } else if (!raf) raf = requestAnimationFrame(tick); };
    var again = function () { measure(); go(); };
    measure(); cur = want = reduce ? Math.round(target()) : target(); paint();
    window.addEventListener('scroll', go, { passive: true }); window.addEventListener('resize', again); window.addEventListener('load', again);
    if (window.ResizeObserver) new ResizeObserver(again).observe(saga);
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

  // ---------- الفيديو ----------
  var vid = document.querySelector('[data-lx-video]');
  if (vid) {
    var conn = navigator.connection;
    if (!(conn && (conn.saveData || /2g/.test(conn.effectiveType || '')))) {
      var tall = vid.getAttribute('data-src-tall') && matchMedia('(orientation: portrait)').matches;
      vid.addEventListener('playing', function () { vid.classList.add('on'); }, { once: true });
      // على الكمبيوتر يبدأ لما يتحمّل منه ما يكفي (أو بعد 8 ثواني)، عشان ما يقطّع أول ما يشتغل، ويوقف والواجهة خارج الشاشة
      var ready = !fine, onScreen = true, held = false;
      var run = function () { if (!ready || !onScreen || held) return; var p = vid.play(); if (p && p.catch) p.catch(function () {}); };
      var go = function () { if (!ready) { ready = true; run(); } };
      if (fine) { vid.preload = 'auto'; vid.addEventListener('canplaythrough', go, { once: true }); setTimeout(go, 8000); }
      vid.src = vid.getAttribute(tall ? 'data-src-tall' : 'data-src'); // نسخة طولية للجوال
      if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { onScreen = es[es.length - 1].isIntersecting; if (onScreen) run(); else vid.pause(); }).observe(vid.closest('.lx-hero') || vid);
      // الواجهة ثابتة فتبقى «على الشاشة» وهي مغطاة: نوقف الفيديو لما تغطيها الصفحة
      var cover = document.querySelector('.lx-over');
      if (cover) window.addEventListener('scroll', function () { var h = cover.getBoundingClientRect().top <= 0; if (h === held) return; held = h; if (h) vid.pause(); else run(); }, { passive: true });
      run();
    }
  }

  // ---------- الشريط ----------
  var band = document.querySelector('[data-lx-band]');
  if (band) {
    var ticking = false, clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
    var frame = function () {
      ticking = false;
      var vh = window.innerHeight || 1, br = band.getBoundingClientRect(), bp = clamp((vh - br.top) / (vh + br.height));
      band.style.setProperty('--lx-x', (bp * band.scrollWidth * 0.33).toFixed(1) + 'px');
    };
    var onScroll = function () { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
    window.addEventListener('scroll', onScroll, { passive: true }); window.addEventListener('resize', onScroll); frame();
  }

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
