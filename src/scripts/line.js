// الشكل الخامس «الخط»: قائمة الجوال، والخط الواحد اللي يرسم الرئيسية.
// كيف ينرسم: مسار SVG واحد بمقاس الصفحة الحقيقي، نقاطه من أماكن العناصر (data-ln)، فما فيه وصلات تنكسر بين الأقسام على أي عرض.
// زوايا حادة = صعود الشعار والبيانات. زوايا مدوّرة = الخط يتنقل بين الأقسام.
// الرسم: جدول (موضع التمرير ← طول الخط) ينحسب مرة وحدة، ويشغّله ScrollTimeline في المتصفحات اللي تدعمه، وغيرها يحدّثه حدث التمرير.
// التمرير نفسه عادي ما نلمسه. ومع «تقليل الحركة» الخط مرسوم كامل وثابت.
(function () {
  var root = document.documentElement;
  if (!root.classList.contains('look-line')) return;

  // ١) قائمة الجوال
  var bar = document.querySelector('[data-ln-top]'), btn = bar && bar.querySelector('.ln-menu'), nav = document.getElementById('ln-nav');
  if (btn && nav) {
    var mq = window.matchMedia('(max-width: 1000px)');
    btn.hidden = false;
    var set = function (on) {
      root.classList.toggle('ln-open', on); btn.setAttribute('aria-expanded', String(on));
      if (on) nav.style.setProperty('--top', bar.getBoundingClientRect().bottom + 'px');
      Array.prototype.forEach.call(document.querySelectorAll('#main, .foot, .draft'), function (el) { el.inert = on; });
    };
    btn.addEventListener('click', function () { set(!root.classList.contains('ln-open')); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && root.classList.contains('ln-open')) { set(false); btn.focus(); } });
    if (mq.addEventListener) mq.addEventListener('change', function () { set(false); });
  }

  var home = document.querySelector('[data-ln-home]');
  if (!home) return;
  var all = function (s, el) { return Array.prototype.slice.call((el || home).querySelectorAll(s)); };
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  // ٢) نقاط الرسم البياني: التأشير ولوحة المفاتيح من CSS، واللمس يثبّت الاختيار
  var pts = all('[data-ln-pt]');
  pts.forEach(function (p) {
    p.addEventListener('click', function () { var on = p.classList.contains('sel'); pts.forEach(function (q) { q.classList.remove('sel'); }); if (!on) p.classList.add('sel'); });
  });

  // ٣) الخط
  var NS = 'http://www.w3.org/2000/svg', R = 26;
  var mk = function (n, c, p) { var e = document.createElementNS(NS, n); e.setAttribute('class', c); (p || svg).appendChild(e); return e; };
  var svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'ln-svg'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
  var twigs = [mk('path', 'ln-twig'), mk('path', 'ln-twig'), mk('path', 'ln-twig')];
  var main = mk('path', 'ln-path'), tip = mk('path', 'ln-tip');
  var head = document.createElement('i'); head.className = 'ln-head'; head.setAttribute('aria-hidden', 'true');

  var T, S, L, marks, forks, anims = [], intro = null, first = true;

  // يحوّل الرؤوس إلى نقاط متقاربة: الزاوية المدوّرة قوس صغير من ٧ نقاط، والحادة نقطة وحدة
  function flat(v) {
    var out = [], i, j, p, a, b, d, da, db, t, u;
    for (i = 0; i < v.length; i++) {
      p = v[i]; a = v[i - 1]; b = v[i + 1];
      if (!p.r || !a || !b) { out.push({ x: p.x, y: p.y, k: p.k, i: i }); continue; }
      da = Math.hypot(a.x - p.x, a.y - p.y); db = Math.hypot(b.x - p.x, b.y - p.y); d = Math.min(p.r, da / 2, db / 2);
      if (d < 1) { out.push({ x: p.x, y: p.y, k: p.k, i: i }); continue; }
      var A = { x: p.x + (a.x - p.x) * d / da, y: p.y + (a.y - p.y) * d / da }, B = { x: p.x + (b.x - p.x) * d / db, y: p.y + (b.y - p.y) * d / db };
      for (j = 0; j <= 6; j++) { t = j / 6; u = 1 - t; out.push({ x: u * u * A.x + 2 * u * t * p.x + t * t * B.x, y: u * u * A.y + 2 * u * t * p.y + t * t * B.y, k: j ? b.k : p.k, i: j === 3 ? i : -1 }); }
    }
    return out;
  }
  var str = function (f) { return 'M' + f.map(function (p) { return p.x.toFixed(1) + ' ' + p.y.toFixed(1); }).join('L'); };
  function at(xs, ys, x) {
    if (x <= xs[0]) return ys[0];
    var lo = 0, hi = xs.length - 1; if (x >= xs[hi]) return ys[hi];
    while (hi - lo > 1) { var m = (lo + hi) >> 1; if (xs[m] <= x) lo = m; else hi = m; }
    return ys[lo] + (ys[hi] - ys[lo]) * (x - xs[lo]) / ((xs[hi] - xs[lo]) || 1);
  }

  function build() {
    var H = home.getBoundingClientRect(), W = home.clientWidth, rtl = getComputedStyle(home).direction === 'rtl', small = W < 760, vh = window.innerHeight;
    var box = function (el) { var r = el.getBoundingClientRect(); return { l: r.left - H.left, r: r.right - H.left, t: r.top - H.top, b: r.bottom - H.top, w: r.width, h: r.height, x: (r.left + r.right) / 2 - H.left, y: (r.top + r.bottom) / 2 - H.top }; };
    var cs = getComputedStyle(home), gs = parseFloat(cs.getPropertyValue('--ln-s')) || 16, ge = parseFloat(cs.getPropertyValue('--ln-e')) || 9;
    var pad = Math.max(0, (W - 1440) / 2);
    // side: عمود الخط عند بداية السطر (اليمين في العربي)، وother: العمود المقابل
    var start = rtl ? W - gs - pad : gs + pad, end = rtl ? ge + pad : W - ge - pad, right = Math.max(start, end), left = Math.min(start, end), side = start;
    var v = [], y0;
    var add = function (x, y, r, k, el) { v.push({ x: x, y: y, r: r || 0, k: k || 0, el: el }); };
    marks = []; forks = [];
    var q = function (n) { return home.querySelector('[data-ln="' + n + '"]'); }, el;

    // الواجهة: ينزل من تحت الشريط، يصعد بشكل سهم الشعار حول العنوان، ثم يمشي فوقه وينزل مع الهامش
    var hero = q('hero'), hb = box(hero), ls = all('[data-ln-l]', hero).map(box), stops = all('[data-ln-stop]', hero), st = box(hero.querySelector('[data-ln-stage]')), Z;
    if (small || W < 1000) {
      Z = [[left, st.b], [left + st.w * .23, st.t + st.h * .5], [left + st.w * .36, st.t + st.h * .78], [left + st.w * .62, st.t + st.h * .2], [left + st.w * .73, st.t + st.h * .52], [right, st.t]];
    } else if (rtl) {
      var a = ls[0], b = ls[1], x1 = b.l - left;
      Z = [[left, b.b + b.h * .12], [left + x1 * .5, b.t + b.h * .28], [left + x1 * .74, b.t + b.h * .72], [b.l + (a.l - b.l) * .28, a.t + a.h * .42], [b.l + (a.l - b.l) * .52, a.b - a.h * .12], [a.l - (a.l - b.l) * .02, st.t]];
    } else {
      var fx = Math.max(ls[0].r, ls[1].r) + 56, fw = right - fx, ft = st.t, fh = ls[1].b - ft;
      Z = [[fx, ft + fh], [fx + fw * .24, ft + fh * .56], [fx + fw * .4, ft + fh * .76], [fx + fw * .66, ft + fh * .26], [fx + fw * .78, ft + fh * .48], [right, ft]];
    }
    add(Z[0][0], -2); Z.forEach(function (p, i) { add(p[0], p[1], 0, 0); });
    [0, 1, 3, 5].forEach(function (z, i) { var s = stops[i]; if (!s) return; s.style.left = Z[z][0] - hb.l + 'px'; s.style.top = Z[z][1] - hb.t + 'px'; marks.push([v.length - 6 + z, s]); });
    if (rtl && Z[5][0] < right - 60) add(right, Z[5][1], R);
    if (!rtl) { add(right, hb.b - 14, R); add(start, hb.b - 14, R); }

    var heroEnd = v.length - 1;
    // الأرقام: كل نقطة حضور لقاء. على العريض يرجع الخط على المحور (الصفر)، وعلى الجوال العمود نفسه هو الصفر
    el = q('chart');
    if (el) {
      var cb = box(el), ps = pts.map(function (p) { return box(p.querySelector('.pt')); });
      if (small) {
        add(side, ps[0].y - 34); ps.forEach(function (p, i) { add(p.x, p.y, 0, .15, pts[i]); }); add(side, ps[ps.length - 1].y + 34, 0, .15);
      } else {
        add(side, ps[0].y, R); ps.forEach(function (p, i) { add(p.x, p.y, 0, .26, pts[i]); });
        var far = rtl ? cb.l : cb.r; add(far, ps[ps.length - 1].y, 0, .2); add(far, cb.b, 0, .2); add(side, cb.b, R, .13);
      }
    }
    // حبل الصور: صف واحد على العريض، وصفان متعاكسان على الجوال
    el = q('string');
    if (el) {
      var rows = [], sb = box(el);
      all('[data-ln-peg]', el).forEach(function (p) { var b = box(p.querySelector('.ln-clip')), r = rows[rows.length - 1]; b.el = p; if (!r || Math.abs(r[0].y - b.y) > 90) rows.push([b]); else r.push(b); });
      rows.forEach(function (r, n) {
        r.sort(function (m, n) { return m.x - n.x; }); if (side === right) r.reverse();
        var to = side === start ? end : start, hy = Math.min.apply(null, r.map(function (p) { return p.y; })) - (small ? 14 : 30);
        var dir = to > side ? 1 : -1, lead = small ? 16 : 44, c = [{ x: side + dir * lead, y: hy }].concat(r, [{ x: to - dir * lead, y: hy }]);
        add(side, hy, small ? 14 : R, .1); add(c[0].x, hy, 0, .1);
        // منحنى ناعم يمر بكل مشبك (Catmull–Rom)
        for (var i = 0; i < c.length - 1; i++) {
          var p0 = c[i - 1] || c[i], p1 = c[i], p2 = c[i + 1], p3 = c[i + 2] || p2;
          for (var s = 1; s <= 12; s++) {
            var t = s / 12, y = .5 * (2 * p1.y + (p2.y - p0.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t * t + (3 * p1.y - p0.y - 3 * p2.y + p3.y) * t * t * t);
            add(p1.x + (p2.x - p1.x) * t, y, 0, .24, s === 12 && p2.el);
          }
        }
        add(to, hy, small ? 14 : R, .24); side = to;
      });
    }
    // العضويات: يتفرع لثلاثة ويرجع يجتمع
    el = q('split');
    if (el) {
      var tr = all('[data-ln-track]', el), bs = tr.map(box), eb = box(el);
      if (small) {
        // الجوال: ثلاثة خيوط متوازية بجنب العمود، كل خيط ينعطف عند مساره
        var y1 = eb.t - 34, dr = side === right ? -1 : 1;
        add(side, y1, 0, .1);
        tr.forEach(function (t, i) { var y = bs[i].t + 30, x = side + dr * (tr.length - i) * 5, a = box(t.querySelector('a')); forks.push({ v: [{ x: side, y: y1 }, { x: x, y: y1 + 26, r: 8 }, { x: x, y: y, r: 12 }, { x: dr < 0 ? a.r : a.l, y: y }], from: v.length - 1, plus: 0 }); });
        add(side, eb.b, 0, .1);
      } else {
        var xs = bs.map(function (b) { return rtl ? b.r : b.l; }), ty = eb.t - 34, by = eb.b + 44;
        add(side, ty, R, .1);
        if (side === right) {
          // الخط جاي من اليمين (الإنجليزي): ينزل مع أقرب مسار، والباقي يكمل لليسار ويجتمع تحت
          var m0 = bs.length - 1; bs.forEach(function (b, i) { if (xs[i] > xs[m0]) m0 = i; });
          add(xs[m0], ty, R, .22); var mi = v.length - 1; add(xs[m0], by, R, .1); add(left, by, R, .16); side = left;
          bs.forEach(function (b, i) { if (i !== m0) forks.push({ v: [{ x: xs[m0] + R, y: ty }, { x: xs[i], y: ty, r: R }, { x: xs[i], y: by, r: R }, { x: xs[i] - R, y: by }], from: mi, plus: 0 }); });
        } else {
        // الخط الأساسي يروح لأبعد مسار (العضوية الأساسية)، والباقي يتفرع منه ويرجع له
        var order = [0, 1, 2].filter(function (i) { return bs[i]; }).sort(function (m, n) { return Math.abs(xs[n] - side) - Math.abs(xs[m] - side); });
        add(xs[order[0]], ty, R, .22); var fi = v.length - 2; add(xs[order[0]], by, R, .22); add(side, by, R, .14);
        order.slice(1).forEach(function (i) { var g = side < xs[i] ? -R : R; forks.push({ v: [{ x: xs[i] + g, y: ty }, { x: xs[i], y: ty, r: R }, { x: xs[i], y: by, r: R }, { x: xs[i] + g, y: by }], from: fi, plus: Math.abs(xs[i] - side) - R }); });
        }
      }
    }
    // النهاية: صعود الشعار مرة ثانية، وراسه عند «انضم للنادي»
    el = q('end');
    var eb2 = box(el), g = box(el.querySelector('[data-ln-stage]')), cta = box(el.querySelector('[data-ln-cta]')), E;
    if (side === right) { add(right, eb2.t + 20, R, .1); add(left, eb2.t + 20, R, .14); }
    if (small || W < 1000) E = [[left, g.b - 6], [left + g.w * .24, g.t + g.h * .46], [left + g.w * .38, g.t + g.h * .74], [left + g.w * .66, g.t + g.h * .3], [left + g.w * .75, g.t + g.h * .52], [left + g.w * .93, g.t + 24]];
    else { var ew = cta.l - 46 - left, et = cta.y - 6, eh = g.b - et; E = [[left, g.b], [left + ew * .24, et + eh * .5], [left + ew * .4, et + eh * .74], [left + ew * .66, et + eh * .24], [left + ew * .78, et + eh * .46], [left + ew, et]]; }
    E.forEach(function (p) { add(p[0], p[1], 0, .16); });

    // المسار والأطوال
    var f = flat(v), n = f.length, i, sOf = {}; S = [0];
    for (i = 1; i < n; i++) S[i] = S[i - 1] + Math.hypot(f[i].x - f[i - 1].x, f[i].y - f[i - 1].y);
    L = S[n - 1]; f.forEach(function (p, i) { if (p.i >= 0) sOf[p.i] = S[i]; });
    var open = sOf[heroEnd] + 1;
    svg.setAttribute('width', W); svg.setAttribute('height', home.offsetHeight); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + home.offsetHeight);
    var d = str(f); main.setAttribute('d', d);
    v.forEach(function (p, i) { if (p.el) marks.push([i, p.el]); });
    marks = marks.map(function (m) { return [sOf[m[0]], m[1]]; });
    twigs.forEach(function (t, i) {
      var k = forks[i]; t.style.display = k ? '' : 'none'; if (!k) return;
      var kf = flat(k.v), len = 0; for (var j = 1; j < kf.length; j++) len += Math.hypot(kf[j].x - kf[j - 1].x, kf[j].y - kf[j - 1].y);
      t.setAttribute('d', str(kf)); t._l = len; t._f = sOf[k.from] + k.plus; t.style.strokeDasharray = calm.matches ? '' : len + ' ' + (len + 9); t.style.strokeDashoffset = calm.matches ? '' : len + 2;
    });
    // راس السهم بميل آخر ضلع
    var e1 = E[4], e2 = E[5], an = Math.atan2(e2[1] - e1[1], e2[0] - e1[0]), z = small ? 26 : 40;
    tip.setAttribute('d', 'M' + z * .95 + ' 0L' + -z * .5 + ' ' + -z * .72 + 'L' + -z * .5 + ' ' + z * .72 + 'Z');
    tip.style.setProperty('--at', 'translate(' + e2[0] + 'px,' + e2[1] + 'px) rotate(' + an + 'rad)');
    marks.push([L - 2, tip]); marks.sort(function (a, b) { return a[0] - b[0]; });

    // جدول التمرير: راس الخط يبقى قريب من ٧٤٪ من الشاشة. المقاطع الأفقية تاخذ نصيبها من التمرير (k)، والعمودية تلحق بعدها.
    var off = home.getBoundingClientRect().top + window.scrollY, line = vh * .74, max = Math.max(1, root.scrollHeight - vh);
    T = [];
    for (i = 0; i < n; i++) { var want = f[i].y + off - line; if (S[i] <= open) want = off - line; // الواجهة مرسومة كاملة قبل أي تمرير
      T[i] = i ? Math.max(T[i - 1], want, T[i - 1] + (S[i] - S[i - 1]) * (f[i].k || 0)) : want; }
    var last = Math.min(T[n - 1], max - 30); for (i = n - 1; i >= 0 && T[i] > last - (n - 1 - i) * .5; i--) T[i] = last - (n - 1 - i) * .5;
    if (!svg.parentNode) { home.insertBefore(svg, home.firstChild); home.appendChild(head); }
    play(d, max);
  }

  var sNow = function () { return at(T, S, window.scrollY); };
  function paint() {
    if (calm.matches) return;
    var s = sNow();
    if (!intro) while (marks.length && marks[0][0] <= s + 1) marks.shift()[1].classList.add('on');
    if (!anims.length && !intro) { main.style.strokeDashoffset = L - s; head.style.offsetDistance = s + 'px'; }
    twigs.forEach(function (t) { if (t._l) t.style.strokeDashoffset = t._l + (s <= t._f ? 2 : -Math.min(t._l, s - t._f)); });
    root.classList.toggle('ln-done', s > L - 30);
  }

  function play(d, max) {
    anims.forEach(function (a) { a.cancel(); }); anims = []; if (intro) { intro.forEach(function (a) { a.cancel(); }); intro = null; }
    main.style.strokeDasharray = main.style.strokeDashoffset = '';
    if (calm.matches) { head.hidden = true; marks.forEach(function (m) { m[1].classList.add('on'); }); return; }
    head.hidden = false; head.style.offsetPath = 'path("' + d + '")'; main.style.strokeDasharray = L + ' ' + L;
    if (window.ScrollTimeline && main.animate) {
      var K = [{ o: 0, s: at(T, S, 0) }]; T.forEach(function (t, i) { if (t > 0 && t < max) K.push({ o: t / max, s: S[i] }); }); K.push({ o: 1, s: at(T, S, max) });
      var tl = new ScrollTimeline({ source: document.scrollingElement, axis: 'block' });
      anims = [main.animate(K.map(function (k) { return { offset: k.o, strokeDashoffset: L - k.s }; }), { timeline: tl, fill: 'both' }), head.animate(K.map(function (k) { return { offset: k.o, offsetDistance: k.s + 'px' }; }), { timeline: tl, fill: 'both' })];
    }
    // أول فتح: الخط يرسم نفسه في الواجهة مرة وحدة، والكلمات تطلع معه
    if (first && window.scrollY < 8 && main.animate) {
      var s0 = sNow(), o = { duration: 2600, delay: 250, easing: 'cubic-bezier(.45, .05, .2, 1)', fill: 'backwards' };
      intro = [main.animate([{ strokeDashoffset: L }, { strokeDashoffset: L - s0 }], o), head.animate([{ offsetDistance: '0px' }, { offsetDistance: s0 + 'px' }], o)];
      var mine = intro, step = function () {
        if (intro !== mine) return;
        var c = parseFloat(getComputedStyle(main).strokeDashoffset); while (marks.length && marks[0][0] <= Math.min(s0, L - c) + 1) marks.shift()[1].classList.add('on');
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      intro[0].onfinish = function () { if (intro === mine) { intro = null; first = false; paint(); } };
    } else first = false;
    paint();
  }

  var tick = 0, W0 = 0, H0 = 0;
  window.addEventListener('scroll', function () {
    if (intro && window.scrollY > 8) intro.forEach(function (a) { a.playbackRate = 4; });
    if (!tick) tick = requestAnimationFrame(function () { tick = 0; paint(); });
  }, { passive: true });
  var again = function () { var w = home.clientWidth, h = home.offsetHeight; if (w === W0 && h === H0) return; W0 = w; H0 = h; build(); };
  var started = false, go = function () {
    if (started) return; started = true; again();
    if (window.ResizeObserver) new ResizeObserver(function () { requestAnimationFrame(again); }).observe(home); else window.addEventListener('resize', again);
  };
  if (calm.addEventListener) calm.addEventListener('change', build);
  window.addEventListener('fic:bar', build); // انخفى شريط المعاينة أو رجع: مكان الرئيسية في الصفحة تغيّر
  root.classList.add('ln-on');
  // ننتظر الخطوط حتى تكون أماكن العناصر نهائية، وثانية بالكثير
  if (document.fonts && document.fonts.ready) { document.fonts.ready.then(go); setTimeout(go, 1000); } else go();
})();
