// الشكل الخامس «الخط»: قائمة الجوال، ومقطع الواجهة، والخط الواحد الذي يرسم الرئيسية ويقود الزائر في كل صفحة داخلية.
// كيف ينرسم: مسار SVG واحد بمقاس الصفحة الحقيقي، نقاطه من أماكن العناصر (data-ln)، فما فيه وصلات تنكسر بين الأقسام على أي عرض.
// في الصفحات الداخلية: يصعد بجنب العنوان، ينزل مع هامش الصفحة ويشير إلى كل قسم، وينتهي سهمًا عند الصفحة التالية.
// زوايا حادة = صعود الشعار. زوايا مدوّرة = الخط يتنقل بين الأقسام.
// الرسم: جدول (موضع التمرير ← طول الخط) ينحسب مرة وحدة، ويشغّله ScrollTimeline في المتصفحات اللي تدعمه، وغيرها يحدّثه حدث التمرير.
// التمرير نفسه عادي ما نلمسه. ومع «تقليل الحركة» الخط مرسوم كامل وثابت.
(function () {
  var root = document.documentElement;
  if (!root.classList.contains('look-line')) return;

  var all = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  // ١) قائمة الجوال. تفتح من زرها، أو من زر «القائمة» في الشريط السفلي (src/scripts/shell.js يضغط هذا الزر نفسه).
  var bar = document.querySelector('[data-ln-top]'), btn = bar && bar.querySelector('.ln-menu'), nav = document.getElementById('ln-nav');
  if (btn && nav) {
    var mq = window.matchMedia('(max-width: 1000px)'), from = null;
    btn.hidden = false;
    var set = function (on) {
      root.classList.toggle('ln-open', on); btn.setAttribute('aria-expanded', String(on));
      if (on) nav.style.setProperty('--top', bar.getBoundingClientRect().bottom + 'px');
      all('#main, .foot, .draft, .skip').forEach(function (el) { el.inert = on; });
    };
    // زر الفتح الظاهر الآن: زر الشريط السفلي على الجوال، وزر الشريط العلوي على غيره
    var opener = function () { var d = document.querySelector('.dock-m'); return d && d.offsetParent !== null || d && getComputedStyle(d.parentNode).display !== 'none' ? d : btn; };
    btn.addEventListener('click', function () {
      var on = !root.classList.contains('ln-open'); set(on);
      if (on) { from = opener(); var f = nav.querySelector('a[aria-current="page"], a[href], button'); if (f) f.focus({ preventScroll: true }); }
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && root.classList.contains('ln-open')) { set(false); (from || btn).focus(); } });
    // رابط لمكان في الصفحة نفسها لا يفتح صفحة جديدة، فنغلق القائمة
    nav.addEventListener('click', function (e) { var a = e.target.closest('a[href]'); if (a && a.pathname === location.pathname && a.search === location.search && root.classList.contains('ln-open')) set(false); });
    if (mq.addEventListener) mq.addEventListener('change', function () { set(false); });
    window.addEventListener('pageshow', function (e) { if (e.persisted) set(false); });
  }

  // ٢) مقطع النادي تحت خط الواجهة: الصورة أولًا، والمقطع بعد اكتمال الصفحة ومع السماح بالحركة وبلا «توفير البيانات». الزر يوقفه ويشغّله.
  (function () {
    var v = document.querySelector('video[data-ln-bg]'), b = document.querySelector('.ln-vctl'); if (!v || !b || !window.IntersectionObserver) return;
    var want = !(calm.matches || (navigator.connection && navigator.connection.saveData)), seen = false;
    var ui = function (on) { b.hidden = false; b.classList.toggle('is-paused', !on); b.setAttribute('aria-label', b.getAttribute(on ? 'data-on' : 'data-off')); };
    var go = function () {
      if (!v.getAttribute('src')) v.src = v.getAttribute(window.matchMedia('(max-width: 699px)').matches ? 'data-ln-sm' : 'data-ln-bg');
      v.muted = true; var p = v.play(); if (p && p.catch) p.catch(function () { if (v.paused && seen) { want = false; ui(false); } });
    };
    v.addEventListener('playing', function () { v.classList.add('on'); ui(true); });
    b.addEventListener('click', function () { want = !want; if (want) go(); else v.pause(); ui(want); });
    ui(want);
    var start = function () { new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; if (seen && want) go(); else if (!seen && !v.paused) v.pause(); }).observe(v); };
    if (document.readyState === 'complete') start(); else window.addEventListener('load', start, { once: true });
  })();

  // ٣) الخط: مضيفه الرئيسية، أو محتوى أي صفحة داخلية (ما عدا صفحة الخطأ، لها رسمها)
  var home = document.querySelector('[data-ln-home]'), host = home || document.getElementById('main'), ph = document.querySelector('.pagehead:not(.nf)');
  if (!host || (!home && !ph)) return;
  var NS = 'http://www.w3.org/2000/svg', R = 26;
  var mk = function (n, c, p) { var e = document.createElementNS(NS, n); e.setAttribute('class', c); (p || svg).appendChild(e); return e; };
  var svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'ln-svg'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
  var twigs = [mk('path', 'ln-twig'), mk('path', 'ln-twig'), mk('path', 'ln-twig')];
  var main = mk('path', 'ln-path'), dots = mk('g', 'ln-dots'), tip = mk('path', 'ln-tip');
  var head = document.createElement('i'); head.className = 'ln-head'; head.setAttribute('aria-hidden', 'true');

  // آخر كل صفحة داخلية: الخط ينتهي سهمًا عند الصفحة التالية في القائمة. الصفحة المتفرعة (فعالية، عدد، بحث) يرجع سهمها إلى قسمها.
  var nx = null;
  if (!home) (function () {
    var en = root.lang === 'en', ls = all('#ln-nav a.gt-a, #ln-nav > ul > li > a').filter(function (a) { return !a.hash; }), seen = {}, list = [];
    ls.forEach(function (a) { if (!seen[a.pathname]) { seen[a.pathname] = 1; list.push(a); } });
    var at = list.findIndex(function (a) { return a.pathname === location.pathname; }), up = at < 0 && all('.crumbs a').pop(), to = up || list[(at + 1) % list.length];
    if (!to || !list.length) return;
    nx = document.createElement('nav'); nx.className = 'ln-nx'; nx.setAttribute('aria-label', up ? (en ? 'Back to section' : 'العودة إلى القسم') : (en ? 'Next page' : 'الصفحة التالية'));
    var a = document.createElement('a'), k = document.createElement('small'), b = document.createElement('b'), g = document.createElement('div');
    a.href = to.href; k.textContent = up ? (en ? 'Back to' : 'العودة إلى') : (en ? 'Next' : 'التالي');
    b.textContent = Array.prototype.filter.call(to.childNodes, function (n) { return n.nodeType === 3; }).map(function (n) { return n.nodeValue; }).join('').trim();
    a.appendChild(k); a.appendChild(document.createTextNode(' ')); a.appendChild(b); g.className = 'ln-stage'; nx.appendChild(g); nx.appendChild(a); host.appendChild(nx);
  })();

  var T, S, L, V, marks, forks, nodes, anims = [], intro = null, first = true;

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

  // صعود الشعار: ست نقاط من أسفل اليسار إلى أعلى اليمين
  var ZX = [0, .23, .36, .62, .73, 1], ZY = [1, .5, .78, .2, .52, 0];
  function zig(x0, y0, x1, y1) { return ZX.map(function (z, i) { return [x0 + (x1 - x0) * z, y1 + (y0 - y1) * ZY[i]]; }); }

  function build() {
    var H = host.getBoundingClientRect(), W = host.clientWidth, rtl = getComputedStyle(host).direction === 'rtl', small = W < 760, vh = window.innerHeight;
    var box = function (el) { var r = el.getBoundingClientRect(); return { l: r.left - H.left, r: r.right - H.left, t: r.top - H.top, b: r.bottom - H.top, w: r.width, h: r.height, x: (r.left + r.right) / 2 - H.left, y: (r.top + r.bottom) / 2 - H.top }; };
    // مكان العنصر في الصفحة بلا أثر حركة الظهور (transform)
    var still = function (el) { var y = 0, e = el; while (e && e !== host) { y += e.offsetTop; e = e.offsetParent; } return y; };
    var cs = getComputedStyle(host), gs = parseFloat(cs.getPropertyValue('--ln-s')) || 16, ge = parseFloat(cs.getPropertyValue('--ln-e')) || 9, gp = parseFloat(cs.getPropertyValue('--ln-ps')) || 44;
    var pad = Math.max(0, (W - 1440) / 2);
    // side: عمود الخط عند بداية السطر (اليمين في العربي)، وother: العمود المقابل
    var start = rtl ? W - gs - pad : gs + pad, end = rtl ? ge + pad : W - ge - pad, right = Math.max(start, end), left = Math.min(start, end), side = start, inw = rtl ? -1 : 1;
    var v = V = [], E, el, open, endAt, mid;
    var add = function (x, y, r, k, el) { v.push({ x: x, y: y, r: r || 0, k: k || 0, el: el }); };
    // قمة صغيرة من العمود تشير إلى عنوان
    var peak = function (y, el) { var d = small ? 15 : Math.min(44, (gp - gs) * .55), h = small ? 13 : 24; add(side, y - h); add(side + inw * d, y, 0, .3, el); nodes.push([v.length - 1, side + inw * d, y]); add(side, y + h, 0, .3); };
    marks = []; forks = []; nodes = []; var ticks = [];
    var q = function (n) { return host.querySelector('[data-ln="' + n + '"]'); };

    if (home) homePlan(); else pagePlan();

    function homePlan() {
      // الواجهة: يدخل من طرف الصفحة، يصعد بشكل سهم الشعار حول العنوان، ثم يمشي فوقه وينزل مع الهامش، ويشير إلى «الآن في النادي»
      var hero = q('hero'), hb = box(hero), ls = all('[data-ln-l]', hero).map(box), stops = all('[data-ln-stop]', hero), st = box(hero.querySelector('[data-ln-stage]')), vid = hero.querySelector('[data-ln-vid]'), Z;
      if (W < 1000) Z = zig(left, st.b, right, st.t);
      else if (rtl) {
        var a = ls[0], b = ls[1], x1 = b.l - left;
        Z = [[left, b.b + b.h * .12], [left + x1 * .5, b.t + b.h * .28], [left + x1 * .74, b.t + b.h * .72], [b.l + (a.l - b.l) * .28, a.t + a.h * .42], [b.l + (a.l - b.l) * .52, a.b - a.h * .12], [a.l - (a.l - b.l) * .02, st.t]];
      } else Z = zig(Math.max(ls[0].r, ls[1].r) + 56, ls[1].b + 12, right, st.t);
      // المقطع يملأ ما تحت الخط
      var poly = Z.slice(), xr = rtl && W >= 1000 ? right : Z[5][0]; if (xr > Z[5][0] + 1) poly.push([xr, Z[5][1]]); poly.push([xr, hb.b], [Z[0][0], hb.b]);
      vid.style.setProperty('--ln-area', 'polygon(' + poly.map(function (p) { return (p[0] - hb.l).toFixed(1) + 'px ' + (p[1] - hb.t).toFixed(1) + 'px'; }).join(',') + ')');
      vid.style.setProperty('--ln-vs', st.b - hb.t + 'px'); vid.style.setProperty('--ln-vx', ls[1].l - hb.l + 'px'); vid.classList.add('on');
      if (rtl) add(-2, Z[0][1]); else add(W + 2, Z[5][1]);
      var o = rtl ? Z : Z.slice().reverse(), i0 = v.length; o.forEach(function (p) { add(p[0], p[1]); });
      [0, 1, 3, 5].forEach(function (z, i) { var s = stops[i]; if (!s) return; s.style.left = Z[z][0] - hb.l + 'px'; s.style.top = Z[z][1] - hb.t + 'px'; marks.push([i0 + (rtl ? z : 5 - z), s]); });
      if (rtl) { if (Z[5][0] < right - 60) add(right, Z[5][1], R); } else if (Z[0][0] > start + 60) add(start, Z[0][1], R);
      var nb = box(q('now').querySelector('.now-k')); peak(nb.y, q('now')); open = v.length - 1;

      // «أرقامنا»: صعود الشعار فوق الأرقام، ثم خط القاعدة تحتها
      el = q('nums');
      if (el) {
        var b0 = box(el), zh = parseFloat(getComputedStyle(el).paddingTop) * .72, N = side === right ? zig(left, b0.t + zh, b0.r, b0.t) : zig(b0.l, b0.t + zh, right, b0.t);
        if (side === right) { add(side, N[5][1], R, .1); N.slice().reverse().forEach(function (p) { add(p[0], p[1], 0, .12); }); add(left, b0.b, R, .1); add(side, b0.b, R, .1); }
        else { add(side, N[0][1], 0, .1); N.forEach(function (p) { add(p[0], p[1], 0, .12); }); add(right, b0.b, R, .1); add(side, b0.b, R, .1); }
      }
      // القيم: يمشي تحت كل قيمة، رايح راجع
      el = q('vals');
      if (el) all('[data-ln-val]', el).forEach(function (li) {
        var y = box(li).b, to = side === right ? left : right; add(side, y, R, .1); add((side + to) / 2, y, 0, .12, li); add(to, y, R, .12); side = to;
      });
      // حبل الألبوم: يمر فوق الإطارات، وينزل بجنب الصورة الكبيرة، ويرجع من تحتها
      el = q('film');
      if (el) { var fb = box(el), o2 = side === right ? left : right; add(side, fb.t, R, .1); add((side + o2) / 2, fb.t, 0, .12, el); add(o2, fb.t, R, .12); add(o2, fb.b, R, .1); add(side, fb.b, R, .12); }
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
            // ينزل مع أقرب مسار، والباقي يكمل للجهة الثانية ويجتمع تحت
            var m0 = 0; bs.forEach(function (b, i) { if (Math.abs(xs[i] - side) < Math.abs(xs[m0] - side)) m0 = i; });
            add(xs[m0], ty, R, .22); var mi = v.length - 1; add(xs[m0], by, R, .1); add(left, by, R, .16); side = left;
            bs.forEach(function (b, i) { if (i !== m0) forks.push({ v: [{ x: xs[m0] + R, y: ty }, { x: xs[i], y: ty, r: R }, { x: xs[i], y: by, r: R }, { x: xs[i] - R, y: by }], from: mi, plus: 0 }); });
          } else {
            // الخط الأساسي يروح لأبعد مسار، والباقي يتفرع منه ويرجع له
            var order = bs.map(function (b, i) { return i; }).sort(function (m, n) { return Math.abs(xs[n] - side) - Math.abs(xs[m] - side); });
            add(xs[order[0]], ty, R, .22); var fi0 = v.length - 2; add(xs[order[0]], by, R, .22); add(side, by, R, .14);
            order.slice(1).forEach(function (i) { var g = side < xs[i] ? -R : R; forks.push({ v: [{ x: xs[i] + g, y: ty }, { x: xs[i], y: ty, r: R }, { x: xs[i], y: by, r: R }, { x: xs[i] + g, y: by }], from: fi0, plus: Math.abs(xs[i] - side) - R }); });
          }
        }
      }
      // النهاية: صعود الشعار مرة ثانية، وراسه عند «انضم للنادي»
      el = q('end');
      var eb2 = box(el), gb = box(el.querySelector('[data-ln-stage]')), cta = box(el.querySelector('[data-ln-cta]'));
      endAt = v.length; mid = Math.min(cta.y, eb2.y);
      if (side === right) { add(right, eb2.t + 20, R); add(left, eb2.t + 20, R); }
      E = W < 1000 ? zig(left, gb.b - 6, left + gb.w * .94, gb.t + 24) : zig(left, gb.b, cta.l - 46, cta.y - 6);
    }

    function pagePlan() {
      var wr = box(ph.querySelector('.wrap')), h1 = ph.querySelector('.title'), hb = box(h1), rg = document.createRange(); rg.selectNodeContents(h1.querySelector('.tp') || h1);
      var rs = Array.prototype.slice.call(rg.getClientRects()), tl = Math.min.apply(null, rs.map(function (r) { return r.left; })) - H.left, trr = Math.max.apply(null, rs.map(function (r) { return r.right; })) - H.left, Z;
      if (rtl && tl - left > 420) { Z = zig(left, hb.b, tl - 64, wr.t + 30); add(-2, hb.b); Z.forEach(function (p) { add(p[0], p[1]); }); add(right, wr.t + 30, R); }
      else if (!rtl && right - trr > 420) { Z = zig(Math.max(trr, wr.l + gp + Math.min(620, wr.w * .5)) + 40, wr.b - 6, right, wr.t + 30); add(W + 2, Z[5][1]); Z.reverse().forEach(function (p) { add(p[0], p[1]); }); add(left, wr.b - 6, R); }
      else { var zh = small ? 58 : 84; Z = zig(left, wr.t + 18 + zh, right, wr.t + 18); if (rtl) { add(-2, Z[0][1]); } else { add(W + 2, Z[5][1]); Z.reverse(); } Z.forEach(function (p) { add(p[0], p[1]); }); }
      add(start, still(ph) + ph.offsetHeight - 4, 0); open = v.length - 1;
      // عناوين الأقسام: قمة عند كل عنوان. وبينها ما يتفرع من القسم (فصل، فعالية، بحث): شرطة قصيرة.
      var line = rtl ? wr.r - gp - pad : gp + pad, near = function (e) { var r = e.getBoundingClientRect(), x = (rtl ? r.right : r.left) - H.left; return e.offsetParent && r.width > 1 && Math.abs(x - line) < (small ? 30 : 60) && !e.closest('dialog, .ln-nx, .pagehead'); };
      var mid1 = function (e) { var lh = parseFloat(getComputedStyle(e).lineHeight) || e.offsetHeight; return still(e) + Math.min(lh, e.offsetHeight) / 2 + (parseFloat(getComputedStyle(e).paddingTop) || 0); };
      var at = all('h2:not(.vh), .pp-h, .qz-n', host).filter(near).map(function (e) { return { y: mid1(e), e: e, big: 1 }; });
      all('.st-ch, .st-close, .pp-unit h4, .archive li, .ev h3, .kc h3, .prog h3, .track h3, .items li, .founders .fn, .qz-four h3, .alb b, .kv h3, .corner h3, .leaders .ln, .mc h4, .st-ask', host).filter(near).forEach(function (e) { at.push({ y: mid1(e), e: e }); });
      at.sort(function (m, n) { return m.y - n.y || (n.big || 0) - (m.big || 0); });
      var y0 = v[v.length - 1].y + 12, gap = small ? 34 : 56, lastBig = null;
      at = at.filter(function (m, i) { // لا نرسم علامتين متلاصقتين، والعنوان يغلب ما قربه
        if (m.y < y0 + (m.big ? 26 : 8)) return false;
        if (!m.big && at.some(function (n) { return n.big && Math.abs(n.y - m.y) < gap; })) return false;
        y0 = m.y + (m.big ? 26 : 8); return true;
      });
      at.forEach(function (m) { if (m.big) peak(m.y, m.e); else { add(side, m.y); ticks.push([v.length - 1, m.y]); } });
      if (!nx) { add(side, host.offsetHeight - 20); E = null; return; }
      var nb = box(nx), g = box(nx.querySelector('.ln-stage')), a = box(nx.querySelector('a')); endAt = v.length; mid = nb.y;
      if (side === right) { add(right, nb.t + 14, R); add(left, nb.t + 14, R); }
      E = zig(left, nb.b - 10, a.l - (small ? 20 : 44), a.y - 4);
    }
    if (E) E.forEach(function (p) { add(p[0], p[1], 0, .16); });

    // المسار والأطوال
    var f = flat(v), n = f.length, i, sOf = {}, fOf = {}; S = [0];
    for (i = 1; i < n; i++) S[i] = S[i - 1] + Math.hypot(f[i].x - f[i - 1].x, f[i].y - f[i - 1].y);
    L = S[n - 1]; f.forEach(function (p, i) { if (p.i >= 0) { sOf[p.i] = S[i]; fOf[p.i] = i; } });
    var openS = sOf[open] + 1;
    svg.setAttribute('width', W); svg.setAttribute('height', host.offsetHeight); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + host.offsetHeight);
    var d = str(f); main.setAttribute('d', d);
    v.forEach(function (p, i) { if (p.el) marks.push([i, p.el]); });
    while (dots.firstChild) dots.removeChild(dots.firstChild);
    nodes.forEach(function (m) { var c = mk('circle', 'ln-node', dots); c.setAttribute('cx', m[1]); c.setAttribute('cy', m[2]); c.setAttribute('r', small ? 5 : 7); c.style.transformOrigin = m[1] + 'px ' + m[2] + 'px'; marks.push([m[0], c]); });
    ticks.forEach(function (m) { var c = mk('path', 'ln-tick', dots); c.setAttribute('d', 'M' + start + ' ' + m[1] + 'h' + inw * (small ? 12 : 34)); c.style.transformOrigin = start + 'px ' + m[1] + 'px'; marks.push([m[0], c]); });
    marks = marks.map(function (m) { return [sOf[m[0]], m[1]]; });
    twigs.forEach(function (t, i) {
      var k = forks[i]; t.style.display = k ? '' : 'none'; if (!k) return;
      var kf = flat(k.v), len = 0; for (var j = 1; j < kf.length; j++) len += Math.hypot(kf[j].x - kf[j - 1].x, kf[j].y - kf[j - 1].y);
      t.setAttribute('d', str(kf)); t._l = len; t._f = sOf[k.from] + k.plus; t.style.strokeDasharray = calm.matches ? '' : len + ' ' + (len + 9); t.style.strokeDashoffset = calm.matches ? '' : len + 2;
    });
    // راس السهم بميل آخر ضلع
    tip.style.display = E ? '' : 'none';
    if (E) {
      var e1 = E[4], e2 = E[5], an = Math.atan2(e2[1] - e1[1], e2[0] - e1[0]), z = small ? (home ? 26 : 17) : (home ? 40 : 24);
      tip.setAttribute('d', 'M' + z * .95 + ' 0L' + -z * .5 + ' ' + -z * .72 + 'L' + -z * .5 + ' ' + z * .72 + 'Z');
      tip.style.setProperty('--at', 'translate(' + e2[0] + 'px,' + e2[1] + 'px) rotate(' + an + 'rad)');
      marks.push([L - 2, tip]);
    }
    marks.sort(function (a, b) { return a[0] - b[0]; });

    // جدول التمرير: راس الخط يبقى قريب من ٧٤٪ من الشاشة. المقاطع الأفقية تاخذ نصيبها من التمرير (k)، والعمودية تلحق بعدها.
    var off = host.getBoundingClientRect().top + window.scrollY, line = vh * .74, max = Math.max(1, root.scrollHeight - vh);
    T = [];
    for (i = 0; i < n; i++) { var want = f[i].y + off - line; if (S[i] <= openS) want = off - line; // أول الصفحة مرسوم كاملًا قبل أي تمرير
      T[i] = i ? Math.max(T[i - 1], want, T[i - 1] + (S[i] - S[i - 1]) * (f[i].k || 0)) : want; }
    // لا يتأخر الخط عن منتصف الشاشة مهما طالت المقاطع الأفقية قبله
    for (i = n - 1; i >= 0; i--) { if (S[i] > openS) T[i] = Math.min(T[i], f[i].y + off - vh * .5); if (i < n - 1) T[i] = Math.min(T[i], T[i + 1]); }
    // النهاية: السهم يكتمل ووسط قسمه عند ٦٤٪ من الشاشة، أي قبل أن يصل إلى المنتصف، لا بعد أن يتعداه الزائر
    if (E) {
      var fi = fOf[endAt] || n - 7; while (fi > 1 && f[fi - 1].i === -1) fi--;
      var stop = Math.min(mid + off - vh * .64, max - 30), a0 = Math.min(T[fi - 1], stop - vh * .3), s0 = S[fi - 1];
      for (i = 0; i < n; i++) T[i] = i < fi ? Math.min(T[i], a0) : a0 + (stop - a0) * (S[i] - s0) / (L - s0);
    }
    if (!svg.parentNode) { host.insertBefore(svg, host.firstChild); host.appendChild(head); }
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
      var s0 = sNow(), o = { duration: home ? 2400 : 1100, delay: home ? 250 : 120, easing: 'cubic-bezier(.45, .05, .2, 1)', fill: 'backwards' };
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
  var again = function () { var w = host.clientWidth, h = host.offsetHeight; if (w === W0 && h === H0) return; W0 = w; H0 = h; build(); };
  var started = false, go = function () {
    if (started) return; started = true; again();
    if (window.ResizeObserver) new ResizeObserver(function () { requestAnimationFrame(again); }).observe(host); else window.addEventListener('resize', again);
  };
  if (calm.addEventListener) calm.addEventListener('change', build);
  window.addEventListener('fic:bar', build); // انخفى شريط المعاينة أو رجع: مكان المحتوى في الصفحة تغيّر
  root.classList.add('ln-on');
  // ننتظر الخطوط حتى تكون أماكن العناصر نهائية، وثانية بالكثير
  if (document.fonts && document.fonts.ready) { document.fonts.ready.then(go); setTimeout(go, 1000); } else go();
})();
