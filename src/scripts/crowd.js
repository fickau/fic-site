// شكل «الحشد» (src/components/HomeCrowd.astro): قائمة الجوال، الوضع الداكن، مؤشر التقدم، ومشي المجسمات بين الأقسام.
// مجموعة واحدة من المجسمات فوق الصفحة، ومكان كل مجسم محسوب من موضع التمرير نفسه وليس من ساعة: كلما نزل الزائر مشى الحشد بقدره،
// فيكتمل التشكيل دائمًا قبل ما يوصل عنوان القسم لمنتصف الشاشة، مهما كانت السرعة (بلا تحكم بالتمرير). ولو وقف الزائر في نص الطريق يكمل الحشد مشيه لأقرب تشكيل.
// الأماكن مرسومة أصلًا في الصفحة، فبدون هذا الملف أو مع «تقليل الحركة» كل قسم يعرض تشكيله ثابتًا.
(function () {
  var root = document.documentElement;
  var each = function (l, f) { Array.prototype.forEach.call(l, f); };

  // ١) قائمة الجوال
  var bar = document.querySelector('[data-cr-top]'), btn = bar && bar.querySelector('.cr-menu'), nav = document.getElementById('cr-nav');
  if (btn && nav) {
    btn.hidden = false;
    var opener = btn;
    var set = function (on) {
      root.classList.toggle('cr-open', on); btn.setAttribute('aria-expanded', String(on)); hush();
      if (on) nav.style.setProperty('--top', bar.getBoundingClientRect().bottom + 'px');
      each(document.querySelectorAll('#main, .foot, .draft'), function (el) { el.inert = on; });
    };
    // على الجوال يفتحها زر الشريط السفلي (shell.js يضغط زرنا): التركيز ينتقل لأول رابط، ويرجع للزر الذي فتحها
    btn.addEventListener('click', function () {
      var on = !root.classList.contains('cr-open'), a = document.activeElement;
      if (on) opener = a && a.closest && a.closest('[data-dock]') ? a : btn;
      set(on); if (on) { nav.scrollTop = 0; var first = nav.querySelector('a, button'); if (first) first.focus({ preventScroll: true }); } else opener.focus();
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && root.classList.contains('cr-open') && !document.querySelector('dialog[open]')) { set(false); opener.focus(); } });
    var mq = window.matchMedia('(max-width: 1180px)');
    if (mq.addEventListener) mq.addEventListener('change', function () { set(false); });
  }

  // ٢) الوضع الداكن: زر في الشريط، ومكانه داخل القائمة على الجوال. الاختيار محفوظ بنفس مفتاح باقي الأشكال (fic-mode)
  var mode = bar && bar.querySelector('.mode');
  if (mode && nav) {
    var os = window.matchMedia('(prefers-color-scheme: dark)'), small = window.matchMedia('(max-width: 1180px)'), home0 = mode.nextElementSibling;
    var night = function (on) {
      root.classList.toggle('dm', on); mode.setAttribute('aria-pressed', String(on)); mode.querySelector('.mode-l').textContent = mode.getAttribute(on ? 'data-light' : 'data-dark');
      var tc = document.querySelector('meta[name="theme-color"]'); if (tc) tc.setAttribute('content', on ? '#04130C' : '#055934');
    };
    var saved = function () { try { return localStorage.getItem('fic-mode'); } catch (e) { return null; } };
    var seat = function () { if (small.matches) nav.appendChild(mode); else home0.parentNode.insertBefore(mode, home0); };
    mode.hidden = false; night(root.classList.contains('dm')); seat();
    mode.addEventListener('click', function () { var on = !root.classList.contains('dm'); night(on); try { if (os.matches === on) localStorage.removeItem('fic-mode'); else localStorage.setItem('fic-mode', on ? 'dark' : 'light'); } catch (e) {} });
    if (os.addEventListener) { os.addEventListener('change', function (e) { if (!saved()) night(e.matches); }); small.addEventListener('change', seat); }
  }

  // ٣) مؤشر التقدم: مجسم يقوم مع كل قسم في الرئيسية، ومع كل ثُمن من باقي الصفحات. وفي صفحات القراءة الطويلة صف كامل تحت الشريط.
  // الأماكن تنقاس وقت التحميل وتغيّر المقاس بس، والتمرير يقارن أرقام محفوظة.
  var home = document.querySelector('[data-cr-home]'), calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var dots = bar ? bar.querySelectorAll('.cr-prog svg') : [], read = document.querySelectorAll('.cr-read svg'), marks = home ? home.querySelectorAll('[data-cr-mark]') : [], gos = home ? home.querySelectorAll('[data-cr-go]') : [];
  var past = false, lit = -1, litR = -1, M = { max: 0, end: 0, marks: [], gos: [], reads: 0 }, walk = null;
  var top = function (el) { return el.getBoundingClientRect().top + window.scrollY; };
  function measure() {
    var main = document.getElementById('main'); M.vh = window.innerHeight; M.vw = root.clientWidth; M.max = root.scrollHeight - M.vh;
    M.end = main ? main.getBoundingClientRect().bottom + window.scrollY - M.vh : M.max;
    M.marks = Array.prototype.map.call(marks, top); M.gos = Array.prototype.map.call(gos, top);
    M.reads = Array.prototype.filter.call(read, function (d) { return d.getClientRects().length; }).length;
  }
  function stand(list, n) { each(list, function (d, i) { d.classList.toggle('on', i < n); d.classList.toggle('now', i === n - 1); }); }
  function progress() {
    var y = window.scrollY, n = 0;
    if (home) M.marks.forEach(function (t) { if (t - y <= M.vh * 0.6) n++; });
    if (home) n = Math.round((n / marks.length) * dots.length) || 1;
    else n = M.max < 40 ? dots.length : Math.max(1, Math.ceil((y / M.max) * dots.length));
    if (M.max > 0 && y >= M.max - 4) n = dots.length;
    if (n !== lit) { lit = n; stand(dots, n); }
    if (M.reads) { var k = M.end > 0 ? Math.max(1, Math.min(M.reads, Math.ceil((y / M.end) * M.reads))) : M.reads; if (k !== litR) { litR = k; stand(read, k); } }
    if (bar) { var p = y > 60; if (p !== past) { past = p; root.classList.toggle('cr-past', p); } }
  }

  // ٤) اسم المسار فوق المجسم، وأزرار المسارات تبرز أعضاءها (تشتغل كلها حتى مع «تقليل الحركة»)
  var keys = home ? home.querySelectorAll('[data-cr-key] button') : [], names = {}, tip = document.createElement('div'), picked = null, tipT = 0, onPick = null;
  each(keys, function (b) { names[b.getAttribute('data-k')] = b.textContent.trim(); });
  tip.className = 'cr-tip'; tip.setAttribute('aria-hidden', 'true');
  function say(kind, x, y, hold) { // x، y: رأس المجسم بإحداثيات الصفحة
    if (!tip.parentNode) document.querySelector('.site').appendChild(tip);
    tip.textContent = names[kind] || ''; tip.className = 'cr-tip on ' + kind;
    var w = tip.offsetWidth / 2 + 8; tip.style.transform = 'translate(' + Math.round(Math.max(w, Math.min(root.clientWidth - w, x))) + 'px,' + Math.round(y) + 'px) translate(-50%,-100%)';
    clearTimeout(tipT); if (hold) tipT = setTimeout(hush, hold);
  }
  function hush() { clearTimeout(tipT); tip.classList.remove('on'); }
  function pick(k) {
    picked = k; each(keys, function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-k') === k)); });
    if (k) home.setAttribute('data-cr-hl', k); else home.removeAttribute('data-cr-hl');
    if (onPick) onPick(k);
  }
  each(keys, function (b) { b.addEventListener('click', function () { var k = b.getAttribute('data-k'); pick(picked === k ? null : k); }); });

  // ٥) المشي، أو تشكيلات ثابتة لو طلب الزائر تقليل الحركة
  measure();
  if (home && root.classList.contains('cr-move')) { try { walk = crowd(); } catch (e) { walk = null; } if (!walk) { root.classList.remove('cr-move', 'cr-on'); measure(); } }
  if (home && !walk) {
    var still = function (e) { var u = e.target.closest && e.target.closest('.cr-field use'); if (!u) return hush(); var r = u.getBoundingClientRect(); say(u.getAttribute('class').slice(0, 3), r.left + r.width / 2 + window.scrollX, r.top + window.scrollY - 6, e.type === 'click' ? 2200 : 0); };
    home.addEventListener('click', still); home.addEventListener('pointerover', still);
  }

  // ٦) المكان الفاضي: الضغط يدخل الزائر، ويطلع جنبه زر الانضمام
  var gap = home && home.querySelector('[data-cr-gap]'), ring = home && home.querySelector('[data-cr-ring]'), take = gap && gap.querySelector('a'), spot = gap && gap.querySelector('button');
  function seated(on) { ring.classList.toggle('in', on); take.hidden = !on; spot.setAttribute('aria-expanded', String(on)); }
  if (spot) spot.addEventListener('click', function () { if (ring.classList.contains('in')) return; seated(true); if (walk) walk.enter(); });

  // ٧) شريط اللقاءات: الإطارات تصير تبويبات تعرض صورة كل لقاء. بلا جافاسكربت كل إطار رابط لصفحة لقائه.
  var film = home && home.querySelector('[data-cr-film]'), reel = film && film.querySelector('.cr-reel');
  if (reel) {
    var frames = Array.prototype.slice.call(reel.querySelectorAll('a')), rtl = root.dir !== 'ltr';
    reel.setAttribute('role', 'tablist');
    var show = function (n, focus) {
      frames.forEach(function (f, i) { var on = i === n, shot = document.getElementById(f.getAttribute('data-shot')); f.setAttribute('aria-selected', String(on)); f.tabIndex = on ? 0 : -1; f.classList.toggle('on', on); shot.hidden = !on; });
      var f = frames[n], x = f.getBoundingClientRect(), r = reel.getBoundingClientRect();
      if (focus) f.focus({ preventScroll: true });
      if (x.left < r.left || x.right > r.right) reel.scrollBy({ left: x.left + x.width / 2 - r.left - r.width / 2, behavior: calm ? 'auto' : 'smooth' });
    };
    frames.forEach(function (f, i) {
      var shot = document.getElementById(f.getAttribute('data-shot'));
      f.parentNode.setAttribute('role', 'presentation'); f.setAttribute('role', 'tab'); f.setAttribute('aria-controls', shot.id); f.removeAttribute('href');
      shot.setAttribute('role', 'tabpanel'); shot.setAttribute('aria-labelledby', f.id);
      f.addEventListener('click', function (e) { e.preventDefault(); show(i); });
      f.addEventListener('keydown', function (e) {
        var n = { ArrowRight: rtl ? i - 1 : i + 1, ArrowLeft: rtl ? i + 1 : i - 1, Home: 0, End: frames.length - 1, Enter: i, ' ': i }[e.key]; if (n === undefined) return;
        e.preventDefault(); show((n + frames.length) % frames.length, true);
      });
    });
    show(0);
  }

  var tick = false, again = 0;
  function onScroll() { if (tick) return; tick = true; requestAnimationFrame(function () { tick = false; progress(); if (walk) walk.scroll(); }); }
  window.addEventListener('scroll', onScroll, { passive: true });
  function remeasure() { clearTimeout(again); again = setTimeout(function () { measure(); progress(); if (walk) walk.fit(); }, 80); }
  window.addEventListener('resize', remeasure); window.addEventListener('load', remeasure);
  if (window.ResizeObserver) new ResizeObserver(remeasure).observe(document.getElementById('main'));
  progress();

  function crowd() {
    var KINDS = ['std', 'alm', 'exp'], IDS = { std: 'cr-g', alm: 'cr-g-alm', exp: 'cr-g-exp' }, BASE = 2;
    var ldr = home.querySelector('.cr-ldr'), order = Array.prototype.map.call(gos, function (g) { return g.getAttribute('data-cr-go'); });
    var boxes = order.map(function (k) { return home.querySelector('[data-cr-box="' + k + '"]'); }), secs = Array.prototype.slice.call(home.children);
    if (!home.animate || !('translate' in root.style)) return null;
    // قبل كلمة ولي العهد أو بعدها: ما أحد يمشي فوقها
    var after = Array.prototype.map.call(gos, function (g) { return !!(ldr && ldr.compareDocumentPosition(g) & 4); });
    var layer = document.createElement('div'), sheet = document.createElement('style');
    layer.setAttribute('aria-hidden', 'true'); layer.className = 'cr-live'; document.head.appendChild(sheet);

    // --- الصور: من نفس رسمات الصفحة (CrowdSprite.astro) بألوان كل قسم، صورة لكل مسار ودرجة لون. لون المجسم يتبع الأرض الواقف عليها ---
    var pals = [];
    function paint() {
      var probe = document.createElement('div'), css = '', ids = []; probe.className = 'cr-probe'; probe.innerHTML = KINDS.concat('you').map(function (k) { return '<i class="' + k + '"></i>'; }).join('');
      pals = secs.map(function (sec) {
        sec.appendChild(probe); var c = {};
        each(probe.children, function (i) { var q = getComputedStyle(i); c[i.className] = { a: q.color, b: q.backgroundColor, o: q.borderTopColor, k: q.borderRightColor, sh: q.borderBottomColor }; });
        var id = JSON.stringify(c), n = ids.indexOf(id); if (n < 0) { n = ids.push(id) - 1; css += rules(n, c); } return n;
      });
      probe.remove(); sheet.textContent = css;
    }
    function rules(n, c) {
      var out = '', svg = function (body) { return 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-15 -46 30 50">' + body + '</svg>') + '")'; };
      var add = function (sel, body) { out += '.cr-f.p' + n + sel + ' u{background-image:' + svg(body) + '}'; };
      KINDS.forEach(function (k) {
        var g = document.getElementById(IDS[k]), body = g.innerHTML.replace(/var\(--(\w+)\)/g, function (_, v) { return c[k][v]; }), kids = g.children, d = kids[2].getAttribute('d') + kids[kids.length - 2].getAttribute('d');
        [0, 1, 2].forEach(function (h) { add('.' + k + '.sh' + h, body + (h ? '<path d="' + d + '" fill="' + (h === 1 ? 'black' : 'white') + '" opacity=".1"/>' : '')); });
      });
      add('.you', '<g fill="' + c.you.a + '" stroke="' + c.you.b + '" stroke-width="2" stroke-linejoin="round">' + document.getElementById('cr-o').innerHTML + '</g>');
      return out;
    }

    // نقرأ التشكيلات الثابتة مرة وحدة ثم نشيل رسماتها (أكثر من ألف عنصر مخفي)، فتخف الصفحة على الجوال
    var raw = {};
    function gather() {
      order.forEach(function (key) { each(home.querySelectorAll('[data-cr-set="' + key + '"]'), function (s, si) {
        raw[key + si] = Array.prototype.map.call(s.querySelectorAll('use'), function (u) { var m = u.getAttribute('transform').match(/translate\(([-\d.]+) ([-\d.]+)\)scale\(([\d.]+)/); return [+u.getAttribute('data-i'), u.getAttribute('class').slice(0, 3), +m[1], +m[2], +m[3]]; });
        s.querySelector('.m').remove();
      }); });
    }

    // --- القياس: أماكن كل تشكيل بإحداثيات الرئيسية، ومتى يبدأ المشي إليه ومتى يكتمل (بموضع التمرير). مرة لكل مقاس شاشة ---
    var plans = [], spans = [], T = [], floors = [], O = { x: 0, y: 0 }, HOLD = 0.62, SPAN = 0.62;
    function survey() {
      var hr = home.getBoundingClientRect(); O.y = hr.top + window.scrollY; O.x = hr.left;
      floors = secs.map(function (s) { return s.getBoundingClientRect().bottom - hr.top; });
      plans = order.map(function (key) {
        var out = [], flip = key === 'quiz' && root.lang === 'en';
        each(home.querySelectorAll('[data-cr-set="' + key + '"]'), function (s, si) {
          var r = s.getBoundingClientRect(), v = s.viewBox.baseVal; if (!r.width) return;
          var z = Math.min(r.width / v.width, r.height / v.height), ox = r.left - hr.left + (r.width - v.width * z) / 2, oy = r.top - hr.top + (r.height - v.height * z) / 2;
          raw[key + si].forEach(function (q) { out[q[0]] = { k: q[1], x: ox + (flip ? v.width - q[2] : q[2]) * z, y: oy + q[3] * z, s: q[4] * z }; });
        });
        return out;
      });
      if (spot) { // دائرة النهاية: توصل مقفلة، وبعدها يفتح الصف مكانًا للزائر
        var g = gapSpot(), w = g.w; plans[plans.length - 1].forEach(function (p) { var dx = p.x - g.x, r = Math.abs(dx) / (w * 7); p.shut = Math.abs(p.y - g.y) < w * 0.75 && r < 1 ? -Math.sign(dx) * w * 0.5 * (1 - r) : 0; });
      }
      // يكتمل التشكيل قبل ما يوصل العنوان، أو وسط الرسمة، لمنتصف الشاشة: الأسبق منهما
      spans = boxes.map(function (b) { var r = b.getBoundingClientRect(); return [r.top - hr.top, r.bottom - hr.top]; });
      T = order.map(function (key, i) {
        if (!i) return { from: 0, to: 0, mid: 0 };
        var h = gos[i].querySelector('h2'), hb = h.getBoundingClientRect(), bb = boxes[i].getBoundingClientRect(), y = window.scrollY;
        return { from: 0, mid: hb.top + hb.height / 2 + y - M.vh * 0.5, to: Math.min(hb.top + hb.height / 2 + y - M.vh * HOLD, bb.top + Math.min(bb.height / 2, M.vh * 0.5) + y - M.vh * 0.5, M.max - 8) };
      });
      T.forEach(function (t, i) { if (!i) return; var p = T[i - 1].to; t.to = Math.max(t.to, p + 80); t.from = Math.min(t.to - 60, Math.max(p + M.vh * 0.1, t.to - M.vh * SPAN, i > 1 ? T[i - 1].mid + M.vh * 0.1 : 0)); }); // ولا يغادرون قبل ما يعدّي عنوان القسم السابق وسط الشاشة
    }
    function gapSpot() { var s = spot.querySelector('svg').getBoundingClientRect(); return { x: s.left + s.width / 2 - O.x, y: s.bottom + window.scrollY - O.y - s.height * 0.035, s: s.width / 26, w: s.width * 1.05 }; }
    // موضع التمرير ← رقم على خط التشكيلات: 2 = التشكيل الثالث مكتمل، و2.4 = في الطريق للرابع
    function lineAt(y) { var n = 0; for (var i = 1; i < T.length; i++) { if (y >= T[i].to) n = i; else { if (y > T[i].from) n = i - 1 + (y - T[i].from) / (T[i].to - T[i].from); break; } } return n; }

    // --- المجسم: translate + rotate + scale في سطر واحد، والنطّة على صورته لحالها ---
    var figs = [], you = null, line = 0, off = 0, busyTo = 0, moving = true, gapK = 0, gapTo = 0, intro = 0, idle = 0, raf = 0, last = 0, still = 0, sy = -1;
    function make(o) { var e = document.createElement('b'); e.className = 'cr-f ' + o.k + (o.k === 'you' ? '' : ' sh' + o.shade); o.pic = document.createElement('u'); e.appendChild(o.pic); o.el = e; o.lean = 0; o.pal = -1; layer.appendChild(e); return o; }
    var ease = function (u) { return u * u * (3 - 2 * u); }, clamp = function (u) { return u < 0 ? 0 : u > 1 ? 1 : u; };
    function ground(y) { for (var i = 0; i < floors.length - 1; i++) if (y <= floors[i] + 1) return pals[i]; return pals[floors.length - 1]; }
    function put(f, x, y, s, r) {
      var tr = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)' + (r ? ' rotate(' + r.toFixed(1) + 'deg)' : '') + ' scale(' + (s / BASE).toFixed(3) + ',' + ((s * f.tall) / BASE).toFixed(3) + ')';
      if (tr !== f.tr) f.el.style.transform = f.tr = tr;
      f.x = x; f.y = y; f.s = s;
      var z = Math.round(y); if (Math.abs(z - (f.z || -99)) > 6) f.el.style.zIndex = f.z = z;
      var p = ground(y); if (p !== f.pal) { if (f.pal >= 0) f.el.classList.remove('p' + f.pal); f.el.classList.add('p' + p); f.pal = p; }
    }
    // خطوات المشي من المسافة المقطوعة، فتمشي وترجع مع التمرير
    function walkTo(f, ax, ay, as, bx, by, bs, u) {
      var e = ease(u), dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1, bow = Math.sin(Math.PI * u) * Math.min(34, d * 0.07) * (f.i % 2 ? 1 : -1), env = Math.min(1, u * (1 - u) * 7), w = d > 24 ? Math.sin((e * d) / 17 + f.i) * env : 0;
      put(f, ax + dx * e - (dy / d) * bow, ay + dy * e + (dx / d) * bow - Math.abs(w) * 4, as + (bs - as) * e, w * 5);
    }
    function draw() {
      var n = Math.min(T.length - 1, Math.floor(line + 1e-6)), t = clamp(line - n), A = plans[n], B = plans[n + 1], end = T.length - 1, now = performance.now(), W = M.vw, far = false;
      // القسم التالي بعيد، أو بينهما كلمة ولي العهد: يطلعون من الجنبين ويدخلون من الجنبين، فما يمرون فوق الكلام
      if (t && B) far = after[n] !== after[n + 1] || spans[n + 1][0] - spans[n][1] > M.vh * 0.6;
      figs.forEach(function (f, i) {
        var p = A[i], px = p.x + (n === end ? p.shut * (1 - gapK) : 0), q = B && B[i];
        if (!t || !q) {
          var k = intro ? clamp((now - intro - f.wait) / 1000) : 1;
          if (k < 1) { var side = p.x < W / 2 ? -1 : 1, from = side < 0 ? -50 - f.j * 160 : W + 50 + f.j * 160; walkTo(f, from, p.y, p.s, px, p.y, p.s, 1 - Math.pow(1 - k, 1.6)); } else put(f, px, p.y, p.s, 0);
          return;
        }
        var qx = q.x + (n + 1 === end ? q.shut : 0), u = clamp(t * 1.22 - f.j * 0.22);
        if (!far) return walkTo(f, px, p.y, p.s, qx, q.y, q.s, u);
        var out = function (x) { return x < W / 2 ? -60 - f.j * 220 : W + 60 + f.j * 220; };
        if (u < 0.4) walkTo(f, px, p.y, p.s, out(px), p.y, p.s, u / 0.4); else walkTo(f, out(qx), q.y, q.s, qx, q.y, q.s, (u - 0.4) / 0.6);
      });
      if (you && you.set) { var g = gapSpot(); put(you, g.x, g.y, g.s, 0); }
    }
    // حلقة واحدة تشتغل وقت الحاجة بس: التمرير، أو إكمال المشي بعد الوقوف، أو الدخول الأول، أو فتح الدائرة
    function step(now) {
      raf = 0; var dt = Math.min(50, now - last || 16); last = now;
      // الموضع ينقرأ مع كل إطار (وليس مع حدث التمرير بس)، والوقوف = وقت وأربعة إطارات بلا حركة، فما ينخدع بجهاز بطيء
      var y = window.scrollY; if (y !== sy) { off *= Math.exp(-Math.abs(y - sy) / (M.vh * 0.09)); if (Math.abs(off) < 0.004) off = 0; sy = y; still = 0; idle = now + 170; } else still++;
      var base = lineAt(y), goal = 0, more = false, end = T.length - 1;
      if (idle && now > idle && still > 3) { var fr = (base + off) % 1, whole = Math.floor(base + off + 1e-6); if (fr > 0.001 && fr < 0.999) goal = whole + (fr > 0.45 ? 1 : 0) - base; else goal = off; var mv = dt / 620; off += Math.max(-mv, Math.min(mv, goal - off)); more = Math.abs(goal - off) > 0.001; if (!more) { off = goal; idle = 0; } }
      else if (idle) more = true;
      var lo = Math.floor(base + 1e-6), hi = base - lo > 1e-6 ? lo + 1 : lo; // الإزاحة ما تتعدّى التشكيلين حوله
      line = Math.max(lo, Math.min(hi, base + off)); if (hi === lo) off = 0;
      var arrived = line >= end - 0.001, gk = arrived ? 1 : 0;
      if (gapK !== gk) { gapK = gk ? Math.min(1, gapK + dt / 550) : 0; if (gapK !== gk) more = true; }
      if (ring) ring.classList.toggle('open', arrived);
      if (you && !arrived) { you.el.remove(); you = null; seated(false); }
      if (intro) { if (now > intro + 1700 || line > 0) intro = 0; else more = true; }
      if (more || line !== step.was || moving) { draw(); }
      moving = more; step.was = line; if (more) kick();
    }
    function kick() { if (!raf) raf = requestAnimationFrame(step); }

    var HOP = { transform: ['none', 'translateY(-30px)', 'none'], easing: ['cubic-bezier(.2, .7, .4, 1)', 'cubic-bezier(.6, 0, .8, .3)'] };
    function hop(f, wait) { if (busy()) return; if (f.hop && f.hop.playState === 'running') return; f.hop = f.pic.animate(HOP, { duration: 460, delay: wait || 0 }); }
    function wave(x, y, slow) { figs.concat(you || []).forEach(function (f) { hop(f, Math.hypot(f.x - x, f.y - y) * slow); }); }
    function busy() { return line % 1 > 0.001 || !!intro; }

    // --- البداية: يدخلون من الجهتين مرة وحدة في الزيارة ---
    gather(); paint(); survey();
    plans[0].forEach(function (p, i) { var j = ((i * 61) % plans[0].length) / plans[0].length; figs.push(make({ i: i, k: p.k, tall: 0.94 + ((i * 37) % 13) / 100, shade: (i * 7) % 3, j: j, wait: 120 + j * 480 })); });
    home.insertBefore(layer, home.firstChild);
    var seen = false; try { seen = sessionStorage.getItem('cr-in') === '1'; sessionStorage.setItem('cr-in', '1'); } catch (e) {}
    if (window.scrollY < 200 && !seen) intro = performance.now();
    sy = window.scrollY; line = lineAt(sy); gapK = line >= T.length - 1 ? 1 : 0; draw(); idle = performance.now() + 200; kick(); root.classList.add('cr-on');

    // --- المؤشر: القريب يميل له ويقول مساره. الضغط على واحد ينطّه، والضغط بينهم يطلق موجة وحدة ---
    function hit(x, y, pad) { var b = null; figs.forEach(function (f) { var h = 41 * f.s, w = Math.max(11 * f.s, pad); if (Math.abs(x - f.x) < w && y < f.y + 4 && y > f.y - Math.max(h, pad * 2) && (!b || f.y > b.y)) b = f; }); return b; }
    function tell(f, hold) { say(f.k, f.x + O.x, f.y + O.y - 41 * f.s * f.tall - 8, hold); }
    var mv = null, over = null, lean = function (f, v) { if (f.lean !== v) { f.lean = v; f.el.style.rotate = v ? v + 'deg' : ''; } };
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      home.addEventListener('pointermove', function (e) {
        var q = mv; mv = e; if (q) return;
        requestAnimationFrame(function () {
          var x = mv.clientX - O.x, y = mv.clientY + window.scrollY - O.y, free = !mv.target.closest('a, button, .now-box'), stop = busy(); mv = null;
          figs.forEach(function (f) { var dx = x - f.x, d = Math.hypot(dx, y - (f.y - 24 * f.s)); lean(f, d < 150 && !stop ? Math.round((dx / 150) * (1 - d / 150) * 40) : 0); });
          var f = free && !stop ? hit(x, y, 0) : null;
          if (f !== over) { over = f; if (f) { hop(f); tell(f, 0); } else hush(); }
        });
      }, { passive: true });
      home.addEventListener('pointerleave', function () { figs.forEach(function (f) { lean(f, 0); }); over = null; hush(); });
    }
    home.addEventListener('click', function (e) {
      if (e.target.closest('a, button, input, .now-box') || busy()) return;
      var x = e.clientX - O.x, y = e.clientY + window.scrollY - O.y, f = hit(x, y, 9);
      if (f) { hop(f); tell(f, 2200); } else { hush(); if (figs.some(function (g) { return Math.hypot(g.x - x, g.y - y) < 90; })) wave(x, y, 0.9); }
    });
    onPick = function (k) { layer.classList.remove('hl-std', 'hl-alm', 'hl-exp'); if (!k) return; layer.classList.add('hl-' + k); figs.forEach(function (f) { if (f.k === k) hop(f, f.j * 260); }); };
    var wasDark = root.classList.contains('dm');
    new MutationObserver(function () { var d = root.classList.contains('dm'); if (d === wasDark) return; wasDark = d; paint(); figs.concat(you || []).forEach(function (f) { if (f.pal >= 0) f.el.classList.remove('p' + f.pal); f.pal = -1; }); draw(); }).observe(root, { attributes: true, attributeFilter: ['class'] });

    return {
      scroll: function () {
        if (over) { over = null; hush(); } if (picked && line % 1) pick(null);
        // ما سبق أن كمّله الحشد وقت الوقوف يذوب مع أول تمرير بعده، بلا قفزة (في step)
        idle = performance.now() + 170; if (raf) cancelAnimationFrame(raf); step(performance.now());
      },
      // تغيّر المقاس أو طول الصفحة: نحسب الأماكن من جديد، والكل في مكانه
      fit: function () { survey(); moving = true; idle = performance.now() + 60; kick(); },
      // الزائر يدخل من طرف الشاشة لمكانه، والدائرة ترحب فيه بموجة وحدة
      enter: function () {
        var g = gapSpot(), side = root.dir === 'ltr' ? -1 : 1, t0 = performance.now(), x0 = side < 0 ? -60 : M.vw + 60;
        you = make({ i: 0, k: 'you', tall: 1, shade: 0, j: 0 });
        (function come() { var y = you; if (!y) return; var u = clamp((performance.now() - t0) / 1400); g = gapSpot(); walkTo(y, x0, g.y, g.s, g.x, g.y, g.s, u); if (u < 1) requestAnimationFrame(come); else { y.set = true; wave(g.x, g.y, 1.3); } })();
      },
    };
  }
})();
