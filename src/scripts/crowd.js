// شكل «الحشد» (src/components/HomeCrowd.astro): قائمة الجوال، الوضع الداكن، مؤشر التقدم، ومشي المجسمات بين الأقسام.
// مجموعة واحدة من المجسمات فوق الصفحة. كل تشكيل يبقى واقفًا وقسمه ظاهر، وبعدها يمشي الحشد بقدر ما يتحرك الزائر بالتمرير
// (طلب المالك 26 ديسمبر: «الشكل يبقى شوي، وبعدها يمشون مع السكرول»). الحركة مربوطة بالتمرير من المتصفح نفسه (ScrollTimeline)
// فلا يُحسب مكان كل مجسم بالجافاسكربت مع كل إطار (كان هذا يعلّق الصفحة)، وللمتصفح الذي ما يدعمها كتابة مباشرة مع كل إطار.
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
  // اسم عضو مع كل تأشير، عشوائي من كشف الأعضاء، ولا يتكرر نفس الاسم مرتين ورا بعض على نفس المجسم (طلب المالك 26 ديسمبر). بلا كشف: اسم المسار
  var pool = [], lastName = ''; try { pool = JSON.parse(home.querySelector('[data-cr-names]').textContent) || []; } catch (e) { pool = []; }
  function nameOf(kind, who) {
    if (!pool.length) return names[kind] || '';
    var n, tries = 0; do { n = pool[Math.floor(Math.random() * pool.length)]; } while (pool.length > 2 && ++tries < 20 && (n === lastName || (who && n === who.said)));
    lastName = n; if (who) who.said = n; return n;
  }
  function say(text, kind, x, y, hold) { // x، y: رأس المجسم بإحداثيات الصفحة
    if (!tip.parentNode) document.querySelector('.site').appendChild(tip);
    tip.textContent = text || ''; tip.className = 'cr-tip on ' + kind;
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
    var still = function (e) { var u = e.target.closest && e.target.closest('.cr-field use'); if (!u) { still.on = null; return hush(); } var r = u.getBoundingClientRect(); var k = u.getAttribute('class').slice(0, 3), dot = u.hasAttribute('data-dot') && home.getAttribute('data-say'); if (still.on === u && e.type !== 'click') return; still.on = u; say(dot || nameOf(k, u), dot ? 'vip' : k, r.left + r.width / 2 + window.scrollX, r.top + window.scrollY - 6, e.type === 'click' ? 2200 : 0); };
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
      var fill = function (g, k) { return g.innerHTML.replace(/var\(--(\w+)\)/g, function (_, v) { return c[k][v]; }); };
      KINDS.forEach(function (k) {
        var g = document.getElementById(IDS[k]), body = fill(g, k), kids = g.children, d = kids[2].getAttribute('d') + kids[kids.length - 2].getAttribute('d');
        [0, 1, 2].forEach(function (h) { add('.' + k + '.sh' + h, body + (h ? '<path d="' + d + '" fill="' + (h === 1 ? 'black' : 'white') + '" opacity=".1"/>' : '')); });
      });
      // المجسم الخاص: جسم دائري ورأس صغير بنفس أسلوب الباقين (الرسمة cr-g-vip في CrowdSprite.astro)
      add('.vip.vip.std', fill(document.getElementById('cr-g-vip'), 'std'));
      add('.you', '<g fill="' + c.you.a + '" stroke="' + c.you.b + '" stroke-width="2" stroke-linejoin="round">' + document.getElementById('cr-o').innerHTML + '</g>');
      return out;
    }

    // نقرأ التشكيلات الثابتة مرة وحدة ثم نشيل رسماتها (أكثر من ألف عنصر مخفي)، فتخف الصفحة على الجوال
    var raw = {};
    function gather() {
      order.forEach(function (key) { each(home.querySelectorAll('[data-cr-set="' + key + '"]'), function (s, si) {
        raw[key + si] = Array.prototype.map.call(s.querySelectorAll('use'), function (u) { var m = u.getAttribute('transform').match(/translate\(([-\d.]+) ([-\d.]+)\)scale\(([\d.]+)/); return [+u.getAttribute('data-i'), u.getAttribute('class').slice(0, 3), +m[1], +m[2], +m[3], u.hasAttribute('data-dot')]; });
        s.querySelector('.m').remove();
      }); });
    }

    // --- القياس: أماكن كل تشكيل بإحداثيات الرئيسية، ومتى يبدأ المشي إليه ومتى يكتمل (بموضع التمرير). مرة لكل مقاس شاشة ---
    // ARRIVE: التشكيل يكتمل ووسط رسمته عند 58% من ارتفاع الشاشة. LEAVE: يبقى واقفًا حتى يطلع وسطها إلى 30%، وبعدها يمشي مع التمرير.
    var plans = [], T = [], floors = [], O = { x: 0, y: 0 }, dotAt = -1, endY = 1e9, ARRIVE = 0.58, LEAVE = 0.3;
    var figs = [], you = null, introOn = false, gapOpen = false, timers = [], gen = 0, flip = 0, vip = null, mode = false, burst = 0, idleT = 0, live = false;
    var EASE = 'cubic-bezier(.45, .05, .25, 1)', lastAt = 0;
    function survey() {
      var hr = home.getBoundingClientRect(), sy = window.scrollY; O.y = hr.top + sy; O.x = hr.left;
      floors = secs.map(function (s) { return s.getBoundingClientRect().bottom - hr.top; });
      plans = order.map(function (key) {
        var out = [], turn = key === 'quiz' && root.lang === 'en';
        each(home.querySelectorAll('[data-cr-set="' + key + '"]'), function (s, si) {
          var r = s.getBoundingClientRect(), v = s.viewBox.baseVal; if (!r.width) return;
          var z = Math.min(r.width / v.width, r.height / v.height), ox = r.left - hr.left + (r.width - v.width * z) / 2, oy = r.top - hr.top + (r.height - v.height * z) / 2;
          raw[key + si].forEach(function (q) { out[q[0]] = { k: q[1], x: ox + (turn ? v.width - q[2] : q[2]) * z, y: oy + q[3] * z, s: q[4] * z }; if (q[5]) dotAt = q[0]; });
        });
        return out;
      });
      seatDot();
      if (spot) { // دائرة النهاية: توصل مقفلة، وبعدها يفتح الصف مكانًا للزائر
        var g = gapSpot(), w = g.w; plans[plans.length - 1].forEach(function (p) { var dx = p.x - g.x, r = Math.abs(dx) / (w * 7); p.shut = Math.abs(p.y - g.y) < w * 0.75 && r < 1 ? -Math.sign(dx) * w * 0.5 * (1 - r) : 0; });
      }
      var foc = boxes.map(function (b) { var r = b.getBoundingClientRect(); return r.top + sy + Math.min(r.height / 2, M.vh * 0.45); });
      T = foc.map(function (c, i) { return { to: i ? Math.max(0, Math.min(c - M.vh * ARRIVE, M.max - 8)) : 0, from: 0, far: false }; });
      for (var i = 1; i < T.length; i++) {
        var p = T[i - 1], t = T[i]; t.to = Math.max(t.to, p.to + 240);
        var room = t.to - p.to, leave = Math.max(foc[i - 1] - M.vh * LEAVE, p.to + Math.min(M.vh * 0.28, room * 0.4));
        t.from = Math.min(leave, t.to - Math.min(M.vh * 0.35, room * 0.5));
        // البعيد (بينهما كلمة ولي العهد، أو أقسام طويلة): يخرجون من الجنبين ويدخلون من الجنبين، فلا يمرون فوق الكلام
        t.far = after[i - 1] !== after[i] || t.to - t.from > M.vh * 1.4;
      }
    }
    // المجسم الخاص هو نقطة علامة الاستفهام: ياخذ مكانها وحجمها، وصاحب المكان ياخذ مكانه
    function seatDot() {
      var qi = order.indexOf('quiz'); if (!vip || qi < 0 || dotAt < 0 || !plans[qi][dotAt]) return;
      var P = plans[qi], d = P[dotAt], v = P[vip.i];
      if (dotAt !== vip.i) P[dotAt] = v;
      P[vip.i] = { k: 'std', x: d.x, y: d.y, s: d.s / vip.wide };
    }
    function gapSpot() { var s = spot.querySelector('svg').getBoundingClientRect(); return { x: s.left + s.width / 2 - O.x, y: s.bottom + window.scrollY - O.y - s.height * 0.035, s: s.width / 26, w: s.width * 1.05 }; }
    function sideOf(x, f) { return x < M.vw / 2 ? -70 - f.j * 200 : M.vw + 70 + f.j * 200; }
    // مكان المجسم i في التشكيل n. دائرة النهاية توصل مقفلة (shut) ثم يفتح الصف مكانًا للزائر
    function spotOf(n, i) { var p = plans[n][i]; return { x: p.x + (n === T.length - 1 ? p.shut || 0 : 0), y: p.y, s: p.s }; }

    // --- طريق كل مجسم: محطات مربوطة بموضع التمرير (Y). بين محطتين متساويتين يقف، وبين مختلفتين يمشي بقدر ما يتحرك الزائر ---
    function route() {
      var end = T.length - 1; endY = 0;
      figs.forEach(function (f, i) {
        var st = [], p = spotOf(0, i), lag = f.vip ? 0.3 : f.j * 0.22, len = f.vip ? 0.82 : 0.78; // المجسم الخاص يبدأ بعدهم ويوصل آخرهم
        var add = function (Y, q) { var prev = st.length ? st[st.length - 1].Y : -1; st.push({ Y: Math.max(Y, prev + 0.01), x: q.x, y: q.y, s: q.s }); };
        add(0, p);
        for (var n = 1; n <= end; n++) {
          var q = spotOf(n, i), t = T[n], span = t.to - t.from, cap = n < end ? T[n + 1].from - 2 : M.max - 2;
          if (!t.far) { var a = t.from + lag * span; add(a, p); add(Math.min(a + len * span, cap), q); }
          else {
            var out = Math.min(M.vh * 0.4, span * 0.3), inn = Math.min(M.vh * 0.5, span * 0.35), a1 = t.from + lag * out, b1 = t.to - inn + lag * inn;
            add(a1, p); add(a1 + len * out, { x: sideOf(p.x, f), y: p.y, s: p.s }); add(a1 + len * out + 0.5, { x: sideOf(q.x, f), y: q.y, s: q.s });
            add(b1, { x: sideOf(q.x, f), y: q.y, s: q.s }); add(Math.min(b1 + len * inn, cap), q);
          }
          if (n === end) endY = Math.max(endY, st[st.length - 1].Y);
          p = q;
        }
        add(Math.max(M.max, 0) + 1, p);
        f.st = st; f.k = 0;
      });
    }
    // مكان المجسم عند موضع التمرير y. يرجع true لو كان في الطريق
    function at(f, y) {
      var st = f.st, k = Math.min(f.k, st.length - 2);
      while (k > 0 && y < st[k].Y) k--; while (k < st.length - 2 && y >= st[k + 1].Y) k++; f.k = k;
      var a = st[k], b = st[k + 1], d = b.Y - a.Y, t = d > 0 ? Math.min(1, Math.max(0, (y - a.Y) / d)) : 1, e = t * t * (3 - 2 * t);
      f.x = a.x + (b.x - a.x) * e; f.y = a.y + (b.y - a.y) * e; f.s = a.s + (b.s - a.s) * e;
      return t > 0 && t < 1 && (a.x !== b.x || a.y !== b.y);
    }
    function tf(f, q) { return 'translate(' + q.x.toFixed(1) + 'px,' + q.y.toFixed(1) + 'px) scale(' + ((q.s * f.wide) / BASE).toFixed(3) + ',' + ((q.s * f.tall) / BASE).toFixed(3) + ')'; }
    // الربط بالتمرير: المتصفح يحرّك المجسمات بنفسه مع التمرير (ScrollTimeline) بلا شغل في كل إطار، فلا تعلّق الصفحة مهما أسرع الزائر.
    // المتصفح الذي ما يدعمها: نكتب المكان مع كل إطار تمرير (نفس المحطات).
    var TL = null; try { if (window.ScrollTimeline) TL = new ScrollTimeline({ source: document.scrollingElement || root, axis: 'block' }); } catch (e) { TL = null; }
    function bind() {
      var sc = document.scrollingElement || root, range = sc.scrollHeight - sc.clientHeight;
      figs.forEach(function (f) { if (f.an) { try { f.an.cancel(); } catch (e) {} f.an = null; } f.tfs = ''; });
      if (!TL || range < 1) return false;
      try {
        figs.forEach(function (f) {
          var kf = f.st.map(function (q) { return { offset: Math.min(1, Math.max(0, q.Y / range)), transform: tf(f, q), easing: 'cubic-bezier(.42, 0, .58, 1)' }; });
          kf[0].offset = 0; kf[kf.length - 1].offset = 1;
          f.an = f.el.animate(kf, { timeline: TL, fill: 'both' });
          f.el.style.transform = tf(f, f.st[0]);
        });
        return true;
      } catch (e) { figs.forEach(function (f) { if (f.an) { try { f.an.cancel(); } catch (x) {} f.an = null; } }); TL = null; return false; }
    }

    function make(o) { var e = document.createElement('b'); e.className = 'cr-f ' + o.k + (o.k === 'you' ? '' : ' sh' + o.shade); e.style.setProperty('--j', (o.j || 0).toFixed(2)); o.pic = document.createElement('u'); e.appendChild(o.pic); o.el = e; o.lean = 0; o.pal = -1; o.wide = 1; o.dx = 0; o.mv = false; layer.appendChild(e); return o; }
    function ground(y) { for (var i = 0; i < floors.length - 1; i++) if (y <= floors[i] + 1) return pals[i]; return pals[floors.length - 1]; }
    function tint(f) { var p = ground(f.y); if (p !== f.pal) { if (f.pal >= 0) f.el.classList.remove('p' + f.pal); f.el.classList.add('p' + p); f.pal = p; } }
    function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
    function frames2(fn) { var g = gen; requestAnimationFrame(function () { requestAnimationFrame(function () { if (g === gen) fn(); }); }); }
    // إزاحة مؤقتة فوق مكان المجسم (دخول أول الزيارة، وفتح مكان الزائر): خاصية translate لحالها، فلا تتعارض مع المشي المربوط بالتمرير
    function shift(f, dx, ms, wait) { var st = f.el.style; st.transition = ms ? 'translate ' + Math.round(ms) + 'ms ' + EASE + ' ' + Math.round(wait || 0) + 'ms' : ''; st.translate = dx ? dx.toFixed(1) + 'px 0px' : ''; f.dx = dx; }
    function openGap(on) {
      gapOpen = on; if (ring) ring.classList.toggle('open', on); var n = T.length - 1;
      figs.forEach(function (f, i) { var s = plans[n][i].shut; if (s) shift(f, on ? -s : 0, on ? 550 : 260, 0); });
      if (!on && you) { you.el.remove(); you = null; seated(false); }
    }
    // كل المجسمات إلى مكانها عند موضع التمرير y، مع لون الأرض وترتيب العمق وحالة المشي
    function apply(y) {
      var any = false;
      figs.forEach(function (f) {
        var mv = at(f, y);
        if (!mode) { var s = tf(f, f); if (s !== f.tfs) f.el.style.transform = f.tfs = s; }
        if (mv !== f.mv) { f.mv = mv; if (mv && f.lean) { f.lean = 0; f.pic.style.rotate = ''; } if (!mv && f.vip && live) puff(f); }
        if (mv) any = true; else { var z = Math.round(f.y); if (z !== f.z) f.el.style.zIndex = f.z = z; }
        tint(f);
      });
      var open = y >= endY - 0.5 && endY <= M.max; if (open !== gapOpen) openGap(open);
      return any;
    }
    // حركات المجسم الخاص: يلهث بعد ما يوصل (ثلاث مرات)، ويرقص لو أشّر عليه أحد
    function puff(f) { if (f.pic.animate) f.pic.animate([{ transform: 'none' }, { transform: 'scale(1.09, .91)' }, { transform: 'scale(.96, 1.06)' }, { transform: 'none' }], { duration: 560, iterations: 3, easing: 'ease-in-out' }); }
    function dance(f) { if (f.hop && f.hop.playState === 'running') return; f.hop = f.pic.animate([{ transform: 'none' }, { transform: 'translateY(-22px) rotate(-14deg)' }, { transform: 'translateY(0) rotate(12deg) scale(1.06, .94)' }, { transform: 'translateY(-12px) rotate(-8deg)' }, { transform: 'none' }], { duration: 980, easing: 'ease-in-out' }); }
    var HOP = { transform: ['none', 'translateY(-30px)', 'none'], easing: ['cubic-bezier(.2, .7, .4, 1)', 'cubic-bezier(.6, 0, .8, .3)'] };
    function hop(f, wait) { if (introOn || f.mv) return; if (f === vip) return dance(f); if (f.hop && f.hop.playState === 'running') return; f.hop = f.pic.animate(HOP, { duration: 460, delay: wait || 0 }); }
    function wave(x, y, slow) { figs.concat(you || []).forEach(function (f) { hop(f, Math.hypot(f.x - x, f.y - y) * slow); }); }

    // --- البداية ---
    gather(); paint(); survey();
    plans[0].forEach(function (p, i) { var j = ((i * 61) % plans[0].length) / plans[0].length; figs.push(make({ i: i, k: p.k, tall: 0.94 + ((i * 37) % 13) / 100, shade: (i * 7) % 3, j: j, wait: 120 + j * 480 })); });
    // المجسم الخاص (طلب عبدالرحمن 26 ديسمبر): واحد من الحشد دائري وآخر من يوصل، له حركاته، وهو نقطة علامة الاستفهام. اسمه (data-say على الرئيسية) يظهر لما يؤشَّر عليه
    var vipName = home.getAttribute('data-say');
    if (vipName) {
      var ys = plans[0].map(function (p) { return p.y; }).sort(function (a, b) { return a - b; }), yq = ys[Math.floor(ys.length * 0.55)], best = 1e9;
      figs.forEach(function (f, i) { var p = plans[0][i]; if (p.k !== 'std') return; var d = Math.abs(p.x - M.vw * 0.7) + Math.abs(p.y - yq) * 2; if (d < best) { best = d; vip = f; } });
      if (vip) { vip.vip = true; vip.wide = vip.tall = 1.3; vip.j = 1; vip.wait = 700; vip.el.classList.add('vip'); names.vip = vipName; seatDot(); }
    }
    home.insertBefore(layer, home.firstChild);
    route(); mode = bind(); apply(window.scrollY);
    var seen = false; try { seen = sessionStorage.getItem('cr-in') === '1'; sessionStorage.setItem('cr-in', '1'); } catch (e) {}
    if (window.scrollY < 200 && !seen) { // يدخلون من الجهتين مرة واحدة في الزيارة
      introOn = true; layer.classList.add('in');
      figs.forEach(function (f) { f.el.style.setProperty('--w', Math.round(f.wait) + 'ms'); shift(f, sideOf(f.x, f) - f.x, 0); });
      frames2(function () { figs.forEach(function (f) { shift(f, 0, 1000 * (f.vip ? 1.9 : 1), f.wait); }); later(function () { introOn = false; layer.classList.remove('in'); if (vip) puff(vip); }, 2700); });
    }
    live = true; root.classList.add('cr-on');

    // --- المؤشر: القريب يميل له ويقول اسم عضو. الضغط على واحد ينطّه، والضغط بينهم يطلق موجة وحدة ---
    function hit(x, y, pad) { var b = null, vx = vip ? vip.x + vip.dx : 0; if (vip && !vip.mv && Math.abs(x - vx) < Math.max(14 * vip.s * vip.wide, pad + 6) && y < vip.y + 4 && y > vip.y - Math.max(41 * vip.s * vip.tall, pad * 2 + 12)) return vip; figs.forEach(function (f) { if (f.mv) return; var h = 41 * f.s, w = Math.max(11 * f.s * f.wide, pad); if (Math.abs(x - f.x - f.dx) < w && y < f.y + 4 && y > f.y - Math.max(h, pad * 2) && (!b || f.y > b.y)) b = f; }); return b; }
    function tell(f, hold) { say(f.vip ? names.vip : nameOf(f.k, f), f.vip ? 'vip' : f.k, f.x + f.dx + O.x, f.y + O.y - 41 * f.s * f.tall - 8, hold); }
    var mv = null, over = null, lean = function (f, v) { if (f.lean !== v) { f.lean = v; f.pic.style.rotate = v ? v + 'deg' : ''; } };
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      home.addEventListener('pointermove', function (e) {
        var q = mv; mv = e; if (q) return;
        requestAnimationFrame(function () {
          var x = mv.clientX - O.x, y = mv.clientY + window.scrollY - O.y, free = !mv.target.closest('a, button, .now-box'), stop = introOn; mv = null;
          figs.forEach(function (f) { var dx = x - f.x - f.dx, d = Math.hypot(dx, y - (f.y - 24 * f.s)); lean(f, d < 150 && !stop && !f.mv ? Math.round((dx / 150) * (1 - d / 150) * 40) : 0); });
          var f = free && !stop ? hit(x, y, 0) : null;
          if (f !== over) { over = f; if (f) { hop(f); tell(f, 0); } else hush(); }
        });
      }, { passive: true });
      home.addEventListener('pointerleave', function () { figs.forEach(function (f) { lean(f, 0); }); over = null; hush(); });
    }
    home.addEventListener('click', function (e) {
      if (e.target.closest('a, button, input, .now-box') || introOn) return;
      var x = e.clientX - O.x, y = e.clientY + window.scrollY - O.y, f = hit(x, y, 9);
      if (f) { hop(f); tell(f, 2200); } else { hush(); if (figs.some(function (g) { return Math.hypot(g.x - x, g.y - y) < 90; })) wave(x, y, 0.9); }
    });
    onPick = function (k) { layer.classList.remove('hl-std', 'hl-alm', 'hl-exp'); if (!k) return; layer.classList.add('hl-' + k); figs.forEach(function (f) { if (f.k === k) hop(f, f.j * 260); }); };
    var wasDark = root.classList.contains('dm');
    new MutationObserver(function () { var d = root.classList.contains('dm'); if (d === wasDark) return; wasDark = d; paint(); figs.concat(you || []).forEach(function (f) { if (f.pal >= 0) f.el.classList.remove('p' + f.pal); f.pal = -1; tint(f); }); }).observe(root, { attributes: true, attributeFilter: ['class'] });

    return {
      // التمرير: المتصفح يحرّك المجسمات، وهنا نحدّث لون الأرض وترتيب العمق وخطوات المشي (ثلاث مرات مع كل دفعة تمرير)
      // والمتصفح يحرّك (ScrollTimeline): هذا التحديث كل 90 ملي ثانية يكفي، ومرة أخيرة بعد توقف التمرير
      scroll: function () {
        if (over) { over = null; hush(); }
        var now = performance.now();
        clearTimeout(idleT); idleT = setTimeout(function () { burst = 0; lastAt = 0; apply(window.scrollY); layer.classList.remove('wa', 'wb'); }, 200);
        if (mode && now - lastAt < 90) return;
        lastAt = now;
        if (apply(window.scrollY) && !burst) { burst = 1; flip ^= 1; layer.classList.remove('wa', 'wb'); layer.classList.add(flip ? 'wb' : 'wa'); if (picked) pick(null); }
      },
      // تغيّر المقاس أو طول الصفحة: نحسب الأماكن والمحطات من جديد
      fit: function () {
        survey(); route(); mode = bind(); apply(window.scrollY);
        if (gapOpen) { var n = T.length - 1; figs.forEach(function (f, i) { var s = plans[n][i].shut; shift(f, s ? -s : 0, 0); }); }
        if (you && you.set) { var g = gapSpot(); seat(you, g.x, g.y, g.s, 0); }
      },
      // الزائر يدخل من طرف الشاشة لمكانه، والدائرة ترحب فيه بموجة وحدة
      enter: function () {
        var g = gapSpot(), sd = root.dir === 'ltr' ? -1 : 1, me = make({ i: 0, k: 'you', tall: 1, shade: 0, j: 0 }); you = me;
        seat(me, sd < 0 ? -60 : M.vw + 60, g.y, g.s, 0);
        frames2(function () { if (you !== me) return; g = gapSpot(); seat(me, g.x, g.y, g.s, 1400); later(function () { if (you !== me) return; me.set = true; tint(me); wave(g.x, g.y, 1.3); }, 1450); });
      },
    };
    // مجسم الزائر: مكانه ثابت في الدائرة، يمشي إليه بانتقال عادي
    function seat(f, x, y, s, ms) { var st = f.el.style; st.transition = ms ? 'transform ' + ms + 'ms ' + EASE : ''; f.x = x; f.y = y; f.s = s; st.transform = tf(f, f); st.zIndex = f.z = Math.round(y); if (!ms) tint(f); }
  }
})();
