// شكل «الحشد» (src/components/HomeCrowd.astro): قائمة الجوال، الوضع الداكن، مؤشر التقدم، ومشي المجسمات بين الأقسام.
// مجموعة واحدة من المجسمات تسكن داخل القسم الظاهر، وكل مجسم عنصر واحد خفيف (صورة) يتحرك بـ transform بس، والمتصفح يحرّكه خارج خيط الصفحة. لما يوصل الزائر لقسم جديد تنتقل المجموعة له وتمشي لأماكنها فيه (بلا تحكم بالتمرير).
// الأماكن مرسومة أصلًا في الصفحة، فبدون هذا الملف أو مع «تقليل الحركة» كل قسم يعرض تشكيله ثابتًا.
(function () {
  var root = document.documentElement;
  var each = function (l, f) { Array.prototype.forEach.call(l, f); };

  // ١) قائمة الجوال
  var bar = document.querySelector('[data-cr-top]'), btn = bar && bar.querySelector('.cr-menu'), nav = document.getElementById('cr-nav');
  if (btn && nav) {
    btn.hidden = false;
    var set = function (on) {
      root.classList.toggle('cr-open', on); btn.setAttribute('aria-expanded', String(on)); hush();
      if (on) nav.style.setProperty('--top', bar.getBoundingClientRect().bottom + 'px');
      each(document.querySelectorAll('#main, .foot, .draft'), function (el) { el.inert = on; });
    };
    btn.addEventListener('click', function () { set(!root.classList.contains('cr-open')); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && root.classList.contains('cr-open')) { set(false); btn.focus(); } });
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

  // ٧) الكراسي تمتلئ صفًا صفًا
  if (home && root.classList.contains('js-motion')) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting || e.boundingClientRect.top < 0) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -12% 0px' });
    each(home.querySelectorAll('[data-cr-hall]'), function (h) { h.classList.add('wait'); io.observe(h); });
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
    var boxOf = function (k) { return home.querySelector('[data-cr-box="' + (/^v\d/.test(k) ? 'vals' : k) + '"]'); };
    if (!home.animate || !('translate' in root.style)) return null;
    // قبل كلمة ولي العهد أو بعدها: ما أحد يمشي فوقها
    var after = {}; each(gos, function (g) { after[g.getAttribute('data-cr-go')] = !!(ldr && ldr.compareDocumentPosition(g) & 4); });
    var layer = document.createElement('div'), sheet = document.createElement('style');
    layer.setAttribute('aria-hidden', 'true'); document.head.appendChild(sheet);

    // --- الصور: من نفس رسمات الصفحة (CrowdSprite.astro) بألوان كل قسم، صورة لكل مسار ودرجة لون ---
    var pals = {}, ids = [];
    function paint() {
      var probe = document.createElement('div'), css = ''; probe.className = 'cr-live'; probe.innerHTML = KINDS.concat('you').map(function (k) { return '<i class="' + k + '"></i>'; }).join('');
      pals = {}; ids = [];
      order.forEach(function (key) {
        boxOf(key).appendChild(probe); var c = {};
        each(probe.children, function (i) { var q = getComputedStyle(i); c[i.className] = { a: q.color, b: q.backgroundColor, o: q.borderTopColor, k: q.borderRightColor, sh: q.borderBottomColor }; });
        var id = JSON.stringify(c), n = ids.indexOf(id); if (n < 0) { n = ids.push(id) - 1; css += rules(n, c); } pals[key] = n;
      });
      probe.remove(); sheet.textContent = css;
    }
    function rules(n, c) {
      var out = '', svg = function (body) { return 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-15 -46 30 50">' + body + '</svg>') + '")'; };
      var add = function (sel, body) { out += '.cr-live.p' + n + ' .cr-f:not(.old)' + sel + ' u,.cr-live.o' + n + ' .cr-f.old' + sel + ' u{background-image:' + svg(body) + '}'; };
      KINDS.forEach(function (k) {
        var g = document.getElementById(IDS[k]), body = g.innerHTML.replace(/var\(--(\w+)\)/g, function (_, v) { return c[k][v]; }), kids = g.children, d = kids[2].getAttribute('d') + kids[kids.length - 2].getAttribute('d');
        [0, 1, 2].forEach(function (h) { add('.' + k + '.h' + h, body + (h ? '<path d="' + d + '" fill="' + (h === 1 ? '#000' : '#fff') + '" opacity=".1"/>' : '')); });
      });
      add('.you', '<g fill="' + c.you.a + '" stroke="' + c.you.b + '" stroke-width="2" stroke-linejoin="round">' + document.getElementById('cr-o').innerHTML + '</g>');
      return out;
    }

    // نقرأ التشكيلات الثابتة مرة وحدة ثم نشيل رسماتها (أكثر من ألفين عنصر مخفي)، فتخف الصفحة على الجوال
    function gather() {
      each(gos, function (g) { var key = g.getAttribute('data-cr-go'); each(home.querySelectorAll('[data-cr-set="' + key + '"]'), function (s, si) {
        raw[key + si] = Array.prototype.map.call(s.querySelectorAll('use'), function (u) { var m = u.getAttribute('transform').match(/translate\(([-\d.]+) ([-\d.]+)\)scale\(([\d.]+)/); return [+u.getAttribute('data-i'), u.getAttribute('class').slice(0, 3), +m[1], +m[2], +m[3]]; });
        s.querySelector('.m').remove();
      }); });
    }
    // --- أماكن كل تشكيل بالبكسل داخل صندوقه، مرتبة برقم العضو. تنحسب مرة لكل مقاس شاشة ---
    var plans = {}, raw = {};
    function plan(key) {
      if (plans[key]) return plans[key];
      var b = boxOf(key).getBoundingClientRect(), out = [], flip = key === 'quiz' && root.lang === 'en';
      each(home.querySelectorAll('[data-cr-set="' + key + '"]'), function (s, si) {
        var r = s.getBoundingClientRect(), v = s.viewBox.baseVal, id = key + si; if (!r.width) return;
        var z = Math.min(r.width / v.width, r.height / v.height), ox = r.left - b.left + (r.width - v.width * z) / 2, oy = r.top - b.top + (r.height - v.height * z) / 2;
        raw[id].forEach(function (q) { out[q[0]] = { k: q[1], x: ox + (flip ? v.width - q[2] : q[2]) * z, y: oy + q[3] * z, s: q[4] * z }; });
      });
      return (plans[key] = out);
    }

    // --- المجسم: translate مكانه، وscale حجمه، وtransform خطوته أو نطّته، وrotate ميله للمؤشر ---
    var figs = [], you = null, cur = null, box = null, turn = 0, jobs = [], timers = [];
    var px = function (x, y) { return x.toFixed(1) + 'px ' + y.toFixed(1) + 'px'; }, size = function (f, s) { return (s / BASE).toFixed(3) + ' ' + ((s * f.tall) / BASE).toFixed(3); };
    function make(o) { var e = document.createElement('b'); e.className = 'cr-f ' + o.k + (o.k === 'you' ? '' : ' h' + o.shade); e.appendChild(document.createElement('u')); o.el = e; o.lean = 0; o.w = null; layer.appendChild(e); return o; }
    function pose(f, p) { f.el.style.translate = px(p.x, p.y); var z = size(f, p.s); if (z !== f.z) f.el.style.scale = f.z = z; }
    function set(f, p, at) { f.x = p.x; f.y = p.y; f.s = p.s; pose(f, at || p); f.el.style.zIndex = Math.round(p.y) + 1000; }
    // مكانه في لحظة: قوس خفيف، يبدأ بهدوء ويوصل بهدوء
    function where(w, u) { var e = u * u * (3 - 2 * u), bow = Math.sin(Math.PI * u) * w.bow; return { x: w.x0 + w.dx * e - w.uy * bow, y: w.y0 + w.dy * e + w.ux * bow, s: w.s0 + (w.s1 - w.s0) * e }; }
    function now2(f, t) { if (!f.w) return f; var u = (t - f.w.t) / f.w.d; return u >= 1 ? f : where(f.w, Math.max(0, u)); }
    // خطوات المشي: القدم تسبق والرأس يلحق، وهزّة ورفعة مع كل خطوة. نفس الخطوات تنعاد بين المجسمات المتشابهة
    var gaits = {};
    function gait(n, dir) {
      var id = n + '|' + dir; if (gaits[id]) return gaits[id];
      var out = [], m = n * 2;
      for (var i = 0; i <= m; i++) { var u = i / m, env = Math.min(1, Math.sin(Math.PI * u) * 2.2), r = (i % 2 ? (i % 4 === 1 ? 5 : -5) : 0) * env - dir * 3 * Math.cos(Math.PI * u) * env; out.push('rotate(' + r.toFixed(1) + 'deg) translateY(' + (i % 2 ? -7 * env : 0).toFixed(1) + 'px)'); }
      return (gaits[id] = { transform: out });
    }
    // يمشي من مكانه a إلى p. يرجع وقت وصوله
    function send(f, a, p, t, slow, late) {
      var dx = p.x - a.x, dy = p.y - a.y, d = Math.hypot(dx, dy) || 1, dur = Math.min(slow || 1700, 560 + d * 1.05), w;
      w = { x0: a.x, y0: a.y, s0: a.s, s1: p.s, dx: dx, dy: dy, ux: dx / d, uy: dy / d, t: t, d: dur, bow: Math.min(34, d * 0.07) * (f.i % 2 ? 1 : -1) };
      var id = turn, run = function () {
        if (id !== turn && f !== you) return;
        var at = performance.now(), opt = { duration: dur, delay: t - at, fill: 'backwards', easing: 'linear' }, tr = [], sc = [], K = d < 60 ? 4 : 9;
        for (var i = 0; i <= K; i++) { var q = where(w, i / K); tr.push(px(q.x, q.y)); sc.push(size(f, q.s)); }
        f.go = f.el.animate(Math.abs(a.s - p.s) < 0.01 ? { translate: tr } : { translate: tr, scale: sc }, opt);
        // على الجوال ثلث المجسمات بس يهتز وهو يمشي، عشان تبقى الحركة ناعمة
        if (d > 24 && (M.vw > 760 || f.i % 3 === 0 || f === you)) f.sway = f.el.animate(gait(Math.max(2, Math.round(Math.min(d / (16 * p.s + 6), dur / 125))), dx < -d * 0.2 ? -1 : dx > d * 0.2 ? 1 : 0), opt);
      };
      set(f, p, late && a); f.w = w; if (late) jobs.push({ t: t, f: function () { pose(f, p); run(); } }); else run();
      return t + dur;
    }
    // تشغيل المشي على دفعات صغيرة، دفعة في كل إطار، عشان ما تتعلّق الصفحة على جوال متوسط
    function flush() { var n = turn; jobs.sort(function (a, b) { return a.t - b.t; }); (function next() { if (n !== turn) return; jobs.splice(0, 32).forEach(function (j) { j.f(); }); if (jobs.length) requestAnimationFrame(next); })(); }
    function rest() { turn++; jobs = []; timers.forEach(clearTimeout); timers = []; figs.forEach(function (f) { if (f.go) f.go.cancel(); if (f.sway) f.sway.cancel(); if (f.hop) f.hop.cancel(); f.go = f.sway = f.hop = null; }); }
    function later(fn, at) { timers.push(setTimeout(fn, Math.max(0, at - performance.now()))); }
    var HOP = { transform: ['none', 'translateY(-34px)', 'none'], easing: ['cubic-bezier(.2, .7, .4, 1)', 'cubic-bezier(.6, 0, .8, .3)'] };
    function hop(f, wait) { if (f.w && performance.now() < f.w.t + f.w.d) return; if (f.hop && f.hop.playState === 'running') return; f.hop = f.el.animate(HOP, { duration: 460, delay: wait || 0 }); }
    function wave(x, y, slow) { figs.concat(you || []).forEach(function (f) { hop(f, Math.hypot(f.x - x, f.y - y) * slow); }); }

    // ينقل المجموعة للصندوق ويلبّسها ألوانه. اللي ما دخل أرض القسم بعد يبقى بألوان أرضه الأولى
    function stage(key, prev) { box = boxOf(key); layer.className = 'cr-live p' + pals[key] + (prev === undefined ? '' : ' o' + prev); if (layer.parentNode !== box) { var on = home.querySelector('.cr-here'); if (on) on.classList.remove('cr-here'); box.closest('section').classList.add('cr-here'); box.appendChild(layer); } }

    // دائرة النهاية: توصل مقفلة، وبعدها يفتح الصف مكانًا
    function gapSpot() { var b = box.getBoundingClientRect(), s = spot.querySelector('svg').getBoundingClientRect(); return { x: s.left + s.width / 2 - b.left, y: s.bottom - b.top - s.height * 0.035, s: s.width / 26, w: s.width * 1.05 }; }
    function closed(to) {
      var g = gapSpot(), w = g.w; return to.map(function (p) { var dx = p.x - g.x, r = Math.abs(dx) / (w * 7); return Math.abs(p.y - g.y) < w * 0.75 && r < 1 ? { k: p.k, x: p.x - Math.sign(dx) * w * 0.5 * (1 - r), y: p.y, s: p.s } : p; });
    }
    function open() { var to = plan('end'), t = performance.now(); figs.forEach(function (f, i) { if (Math.abs(f.x - to[i].x) > 0.5) send(f, { x: f.x, y: f.y, s: f.s }, to[i], t); }); ring.classList.add('open'); }

    function go(key) {
      var t = performance.now(), or = box.getBoundingClientRect(), vh = M.vh, was = cur, nb = boxOf(key), same = nb === box, nr = same ? or : nb.getBoundingClientRect();
      // القسم السابق بعيد، أو بينهم كلمة ولي العهد: يدخلون من الجنب بدل ما يمرون فوقها
      var far = !same && (after[was] !== after[key] || or.bottom < -vh * 0.25 || or.top > vh * 1.25), sec = nb.closest('section').getBoundingClientRect(), g0 = sec.top - nr.top, g1 = sec.bottom - nr.top;
      var from = figs.map(function (f) { return now2(f, t); }).map(function (p) { return { x: p.x, y: p.y, s: p.s }; }), to = plan(key), ox = or.left - nr.left, oy = or.top - nr.top, dm = 1, end = 0, cross = {};
      rest(); hush(); if (picked) pick(null);
      if (was === 'end') { if (you) you.el.remove(); you = null; seated(false); ring.classList.remove('open'); }
      if (key === 'end') { box = nb; to = closed(to); }
      var swap = !same && !far && pals[was] !== pals[key];
      if (!same) stage(key, swap ? pals[was] : undefined);
      cur = key;
      from.forEach(function (a, i) { if (far) { var side = to[i].x + nr.left < M.vw / 2 ? -1 : 1; a.x = (side < 0 ? 0 : M.vw) - nr.left + side * (40 + figs[i].j * 260); a.y = to[i].y; a.s = to[i].s; } else { a.x += ox; a.y += oy; } dm = Math.max(dm, Math.hypot(to[i].x - a.x, to[i].y - a.y)); });
      // القريب يتحرك أول، والبعيد يلحق
      figs.forEach(function (f, i) {
        var a = from[i], p = to[i], at = t + 70 + (Math.hypot(p.x - a.x, p.y - a.y) / dm) * 240 + f.j * 170; f.lean = 0; f.el.style.rotate = '';
        var out = swap && (a.y < g0 || a.y > g1); f.el.classList.toggle('old', !!out); end = Math.max(end, send(f, a, p, at, 0, true));
        if (out) { var u = 0; while (u < 1) { var y = where(f.w, u).y; if (y >= g0 && y <= g1) break; u += 0.05; } var c = Math.round((at + u * f.w.d - t) / 90); (cross[c] = cross[c] || []).push(f.el); }
      });
      Object.keys(cross).forEach(function (c) { later(function () { cross[c].forEach(function (e) { e.classList.remove('old'); }); }, t + c * 90); });
      if (key === 'v1') later(function () { var b = box.getBoundingClientRect(); wave(b.width / 2, b.height / 2, 1.5); }, end); // «صناعة الأثر»: موجة وحدة من المركز
      if (key === 'end') later(open, end);
      flush();
    }
    function place(key) { rest(); var to = plan(key); figs.forEach(function (f, i) { f.w = null; f.el.classList.remove('old'); set(f, to[i]); }); if (key === 'end') ring.classList.add('open'); if (you) { if (you.go) you.go.cancel(); you.w = null; set(you, gapSpot()); } }

    function want() {
      // على الجوال الشكل فوق نص القيمة، فيبدأ المشي أبكر
      var y = window.scrollY, sm = M.vw <= 760, k = order[0];
      order.forEach(function (g, i) { if (M.gos[i] - y <= M.vh * (sm ? (/^v/.test(g) ? 0.92 : 0.7) : 0.6)) k = g; });
      return k;
    }

    // --- البداية: يدخلون من الجهتين مرة وحدة في الزيارة ---
    cur = want(); gather(); var start = plan(cur); paint(); start.forEach(function (p, i) { figs.push(make({ i: i, k: p.k, tall: 0.94 + ((i * 37) % 13) / 100, shade: (i * 7) % 3, j: ((i * 61) % start.length) / start.length })); });
    var seen = false; try { seen = sessionStorage.getItem('cr-in') === '1'; sessionStorage.setItem('cr-in', '1'); } catch (e) {}
    if (cur === 'hero' && window.scrollY < 200 && !seen) {
      var t0 = performance.now() + 150, half = M.vw / 2;
      figs.forEach(function (f, i) { var p = start[i], side = p.x < half ? -1 : 1, off = 50 + f.j * 160; send(f, { x: side < 0 ? -off : M.vw + off, y: p.y, s: p.s }, p, t0 + (1 - Math.abs(p.x - half) / half) * 120 + f.j * 420, 1900, true); });
      flush();
    } else { figs.forEach(function (f, i) { set(f, start[i]); }); if (cur === 'end') ring.classList.add('open'); }
    stage(cur); root.classList.add('cr-on');

    // --- المؤشر: القريب يميل له ويقول مساره. الضغط على واحد ينطّه، والضغط بينهم يطلق موجة وحدة ---
    function busy() { var t = performance.now(); return figs.some(function (f) { return f.w && t < f.w.t + f.w.d; }); }
    function hit(x, y, pad) { var b = null; figs.forEach(function (f) { var h = 41 * f.s, w = Math.max(11 * f.s, pad); if (Math.abs(x - f.x) < w && y < f.y + 4 && y > f.y - Math.max(h, pad * 2) && (!b || f.y > b.y)) b = f; }); return b; }
    function tell(f, b, hold) { say(f.k, f.x + b.left + window.scrollX, f.y + b.top + window.scrollY - 41 * f.s * f.tall - 8, hold); }
    var mv = null, over = null, lean = function (f, v) { if (f.lean !== v) { f.lean = v; f.el.style.rotate = v ? v + 'deg' : ''; } };
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      home.addEventListener('pointermove', function (e) {
        var q = mv; mv = e; if (q) return;
        requestAnimationFrame(function () {
          var b = box.getBoundingClientRect(), x = mv.clientX - b.left, y = mv.clientY - b.top, free = !mv.target.closest('a, button'), off = busy(); mv = null;
          figs.forEach(function (f) { var dx = x - f.x, d = Math.hypot(dx, y - (f.y - 24 * f.s)); lean(f, d < 150 && !off ? Math.round((dx / 150) * (1 - d / 150) * 40) : 0); });
          var f = free && !off ? hit(x, y, 0) : null;
          if (f !== over) { over = f; if (f) { hop(f); tell(f, b, 0); } else hush(); }
        });
      }, { passive: true });
      home.addEventListener('pointerleave', function () { figs.forEach(function (f) { lean(f, 0); }); over = null; hush(); });
    }
    home.addEventListener('click', function (e) {
      if (e.target.closest('a, button')) return;
      var b = box.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; if (y < -80 || y > b.height + 80 || busy()) return;
      var f = hit(x, y, 9); if (f) { hop(f); tell(f, b, 2200); } else { hush(); wave(x, y, 0.9); }
    });
    onPick = function (k) { layer.classList.remove('hl-std', 'hl-alm', 'hl-exp'); if (!k) return; layer.classList.add('hl-' + k); figs.forEach(function (f) { if (f.k === k) hop(f, f.j * 260); }); };
    var wasDark = root.classList.contains('dm');
    new MutationObserver(function () { var d = root.classList.contains('dm'); if (d === wasDark) return; wasDark = d; paint(); figs.forEach(function (f) { f.el.classList.remove('old'); }); stage(cur); if (picked) layer.classList.add('hl-' + picked); }).observe(root, { attributes: true, attributeFilter: ['class'] });

    var sy = window.scrollY, st = 0, wait = 0, lw = M.vw, lb = Math.round(box.getBoundingClientRect().height);
    return {
      // تمرير سريع فوق أكثر من قسم: ننتظر لين يهدأ، بدل ما يمشون لأقسام الزائر عدّاها
      scroll: function () {
        if (over) { over = null; hush(); }
        var y = window.scrollY, t = performance.now(), fast = Math.abs(y - sy) / Math.max(8, t - st) > 2.2; sy = y; st = t; clearTimeout(wait);
        var k = want(); if (k === cur) return; if (fast) wait = setTimeout(function () { var q = want(); if (q !== cur) go(q); }, 110); else go(k);
      },
      // تغيّر المقاس: نحسب الأماكن من جديد، والكل في مكانه بلا مشي
      fit: function () { plans = {}; var h = Math.round(boxOf(cur).getBoundingClientRect().height); if (M.vw === lw && h === lb) return; if (M.vw === lw && busy()) { later(function () { lb = 0; remeasure(); }, performance.now() + 1500); return; } lw = M.vw; var k = want(); cur = k; stage(k); lb = Math.round(box.getBoundingClientRect().height); place(k); },
      // الزائر يدخل من طرف الشاشة لمكانه، والدائرة ترحب فيه بموجة وحدة
      enter: function () {
        var g, b = box.getBoundingClientRect(), side = root.dir === 'ltr' ? -1 : 1; if (cur !== 'end') go('end'); g = gapSpot(); ring.classList.add('open');
        you = make({ i: 0, k: 'you', tall: 1, shade: 0, j: 0 });
        later(function () { wave(g.x, g.y, 1.3); }, send(you, { x: (side < 0 ? 0 : M.vw) - b.left + side * 40, y: g.y, s: g.s }, g, performance.now(), 1700));
      },
    };
  }
})();
