// خمسة أشكال لقصة التأسيس (معاينة رئيس النادي): ‎?m=1‎ إلى ‎?m=5‎، وبلا رقم يبقى الشكل الحالي. الرسم في src/lib/five.ts والتنسيق في src/styles/five.css.
// التمرير هو تمرير المتصفح نفسه: كل شكل يقرأ موضع القراءة ويلحقه بنعومة، وما يوقف الصفحة ولا يسبقها. والحلقة تشتغل والمشهد يتحرك فقط.
(function () {
  var saga = document.querySelector('.lx-saga'), bar = document.querySelector('[data-f5-bar]'); if (!saga || !bar) return;
  var sc = saga.querySelector('.sc'), flow = saga.querySelector('.flow'), steps = [].slice.call(saga.querySelectorAll('[data-lx-step]')), end = saga.querySelector('.end');
  var tpl = {}; [].forEach.call(document.querySelectorAll('template[data-f5-t]'), function (t) { tpl[t.getAttribute('data-f5-t')] = t; });
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, rtl = getComputedStyle(saga).direction === 'rtl', N = steps.length;
  var btns = [].slice.call(bar.querySelectorAll('button')), nm = bar.querySelector('.nm'), say = 0;
  if (!N) return;
  var lim = function (v, a, b) { a = a === undefined ? 0 : a; b = b === undefined ? 1 : b; return v < a ? a : v > b ? b : v; }, ease = function (t) { t = lim(t); return t * t * (3 - 2 * t); }, out = function (t) { t = lim(t); return 1 - Math.pow(1 - t, 3); }, mix = function (a, b, t) { return a + (b - a) * t; };
  // المكان من التخطيط نفسه، لأن الفقرات تتحرك بـ transform
  var topOf = function (el) { var y = 0; while (el) { y += el.offsetTop; el = el.offsetParent; } return y; };
  var host = null, S = null, mode = 0, scT = 0, mids = [], cur = 0, want = 0, raf = 0, on = -1, vh = innerHeight;
  // المحطة تثبت شوي في الوسط قبل ما تكمل للي بعدها
  var hold = function (c) { var k = Math.floor(c); return k + ease((c - k - .16) / .68); };
  var line = function () { return S && S.line ? S.line() : innerWidth < 900 ? .6 : .5; };
  var measure = function () { vh = innerHeight; scT = topOf(sc); mids = steps.map(function (li) { return topOf(li) + li.offsetHeight / 2; }); };
  // من ‎-1 (قبل أول فقرة) إلى آخر فقرة، بمقياس سبع محطات مهما كان عدد الفقرات
  var target = function () {
    var y = scrollY + vh * line(), i = 0, v;
    if (y < mids[0]) v = -lim((mids[0] - y) / (vh * .55));
    else { while (i < N - 1 && y > mids[i + 1]) i++; v = i >= N - 1 ? N - 1 : i + lim((y - mids[i]) / (mids[i + 1] - mids[i])); }
    return v > 0 && N > 1 ? v * 6 / (N - 1) : v;
  };
  var paint = function () {
    S.paint(cur);
    var near = Math.round(Math.max(0, cur) * (N - 1) / 6); if (near !== on) { on = near; steps.forEach(function (li, i) { li.classList.toggle('on', i === near); }); }
  };
  var tick = function () { raf = 0; var d = want - cur; if (Math.abs(d) < .0015) cur = want; else { cur += d * .14; raf = requestAnimationFrame(tick); } paint(); };
  var go = function () { if (!S) return; want = target(); if (reduce) { cur = want = Math.round(want); paint(); } else if (!raf) raf = requestAnimationFrame(tick); };
  var again = function () { if (!S) return; measure(); S.layout(); go(); paint(); };
  var all = function (q) { return [].slice.call(host.querySelectorAll(q)); }, put = function (el, t, o) { if (el._t !== t) { el._t = t; el.style.transform = t; } if (o !== undefined && el._o !== o) { el._o = o; el.style.opacity = o; } }, set1 = function (el, k, v) { if (el['_' + k] !== v) { el['_' + k] = v; el.setAttribute(k, v); } };
  var SVG = function (d) { return d.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(''); };

  var kinds = {
    // ---------- ١ نهر يكبر ----------
    1: function () {
      var rv = host.querySelector('.f5-rv'), cov = host.querySelector('.f5-cov'), boat = host.querySelector('[data-boat]'), sea = host.querySelector('.f5-sea'), scs = all('[data-sc]'), rise = all('[data-rise]');
      var P = [], base = [], W = 0, H = 0, T = 0, seaY = 0, seaT = 0, wide = false, bw = 0, sw = 0;
      var at = function (y) { var a = 0, b = P.length - 1; while (b - a > 1) { var m = (a + b) >> 1; if (P[m][1] < y) a = m; else b = m; } var t = lim((y - P[a][1]) / Math.max(1, P[b][1] - P[a][1])); return [mix(P[a][0], P[b][0], t), mix(P[a][1], P[b][1], t), Math.atan2(P[b][1] - P[a][1], P[b][0] - P[a][0])]; };
      return {
        layout: function () {
          W = sc.clientWidth; H = sc.offsetHeight; T = topOf(sc); wide = innerWidth >= 900;
          var fx = function (x) { return rtl ? x : W - x; }, pts = [], sh = sea.offsetHeight, LI = steps.map(function (li) { var t = topOf(li) - T; return { t: t, m: t + li.offsetHeight / 2, b: t + li.offsetHeight }; });
          sw = wide ? Math.min(W * .32, 400) : Math.min(W * .62, 232); bw = wide ? 78 : 54; host.style.setProperty('--sw1', sw + 'px'); host.style.setProperty('--bw', bw + 'px');
          seaT = H - sh; seaY = seaT + sh * (wide ? .78 : .74); base = [];
          LI.forEach(function (l, i) {
            var left = i % 2 === 0; // الفقرة الفردية يمين، فالنهر على يسارها
            if (wide) {
              if (!i) pts.push([fx(W * .43), l.m - 30]);
              pts.push([fx(W * (left ? .455 : .545)), l.m + (i ? 0 : 60)]); base.push([fx(W * (left ? .2 : .8)), l.m + sw * .3]);
            } else {
              var e = fx(left ? 13 : W - 13), f = fx(left ? W - 13 : 13);
              // النهر يعبر من جهة لجهة تحت الرسمة وفوق أول سطر، وعلى الآيباد العبور أطول فيبدأ أعلى
              var hi = W > 500 ? 118 : 92, md = W > 500 ? 74 : 56, lo = W > 500 ? 34 : 22, near = fx(left ? W * .13 : W * .87);
              if (!i) pts.push([fx(W * .52), l.t - hi + 14], [fx(W * .4), l.t - md]); else pts.push([f, l.t - hi - 60], [fx(W * .5), l.t - md]);
              pts.push([near, l.t - lo], [e, l.t + 34], [e, l.b - 8]); base.push([fx(W * (left ? .4 : .6)) + (i ? 0 : 20), l.t - hi]);
            }
          });
          pts.push([W / 2, H - sh + (wide ? 30 : 4)], [W / 2, H - sh + sh * .5], [W / 2, seaY]);
          // منحنى ناعم يمر على النقاط، والعرض يكبر مع النزول
          P = []; var n = pts.length, seg = 22;
          for (var i = 0; i < n - 1; i++) { var a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(n - 1, i + 2)];
            for (var s = 0; s < seg; s++) { var t = s / seg, t2 = t * t, t3 = t2 * t, h = function (k) { var m1 = (c[k] - a[k]) * .42, m2 = (d[k] - b[k]) * .42; return (2 * t3 - 3 * t2 + 1) * b[k] + (t3 - 2 * t2 + t) * m1 + (3 * t2 - 2 * t3) * c[k] + (t3 - t2) * m2; }; P.push([h(0), h(1)]); } }
          P.push(pts[n - 1]); for (i = 1; i < P.length; i++) if (P[i][1] <= P[i - 1][1]) P[i][1] = P[i - 1][1] + .5;
          var y0 = P[0][1], yy = seaY - y0, side = function (k, grow) { return P.map(function (p, i) { var q = P[Math.min(P.length - 1, i + 1)], r = P[Math.max(0, i - 1)], dx = q[0] - r[0], dy = q[1] - r[1], l = Math.hypot(dx, dy) || 1, g = (p[1] - y0) / yy, w = ((wide ? 3 + 48 * Math.pow(g, 1.15) : 2 + 9 * Math.pow(g, .7)) + (i > P.length - 30 ? (wide ? 90 : 46) * Math.pow((i - P.length + 30) / 30, 2) : 0)) * (1 + .1 * Math.sin(i * .5) * g) + (grow || 0) * Math.min(1, i / 12); return [p[0] - dy / l * w * k, p[1] + dx / l * w * k]; }); };
          rv.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
          rv.querySelector('[data-water]').setAttribute('d', SVG(side(1)) + 'L' + SVG(side(-1).reverse()).slice(1) + 'Z');
          rv.querySelector('[data-bank]').setAttribute('d', SVG(side(1, wide ? 9 : 5).slice(0, -14)) + 'L' + SVG(side(-1, wide ? 9 : 5).slice(0, -14).reverse()).slice(1) + 'Z');
          var fl = rv.querySelector('[data-flow]'), cut = Math.round(P.length * .3); fl.setAttribute('d', SVG(side(.34).slice(cut)) + SVG(side(-.4).slice(cut))); fl.setAttribute('stroke-dasharray', wide ? '46 120' : '20 74'); fl.style.opacity = .8;
        },
        paint: function () {
          // طرف الماء يسبق عين القارئ بشوي، وآخر القصة ينزل لين يكشف البحر كامل
          var y = S.y === undefined ? 0 : S.y, late = ease((y - (seaY - vh * .9)) / (vh * .5)), front = reduce ? H + 200 : y + vh * (wide ? .6 : .62) + late * vh * .42;
          put(cov, 'translate3d(0,' + front.toFixed(1) + 'px,0)');
          var b = at(Math.min(front + 24, seaY - bw * .1)), tilt = lim(Math.cos(b[2]), -1, 1) * 9 * (1 - late);
          put(boat, 'translate3d(' + (b[0] - bw / 2).toFixed(1) + 'px,' + (b[1] - bw * .62).toFixed(1) + 'px,0) rotate(' + tilt.toFixed(2) + 'deg)', lim((front - P[0][1] + 20) / 70).toFixed(3));
          scs.forEach(function (el, i) { var p = base[i]; if (!p) { el.style.display = 'none'; return; } var e = reduce ? 1 : out((front - p[1] + sw * (wide ? 1.05 : .7)) / (sw * .8)); put(el, 'translate3d(' + (p[0] - sw / 2).toFixed(1) + 'px,' + (p[1] - sw * .683 + (1 - e) * 26).toFixed(1) + 'px,0) scale(' + (.86 + .14 * e).toFixed(4) + ')', e.toFixed(3)); el.style.transformOrigin = '50% 91%'; });
          rise.forEach(function (g, i) { var e = reduce ? 1 : out((front - seaT - [60, 90, 0, 30][i]) / (vh * .3)); put(g, 'translateY(' + ((1 - e) * 46).toFixed(1) + 'px)', e.toFixed(3)); });
        }, free: true,
      };
    },

    // ---------- ٢ الصورة تبتعد ----------
    // سبع طبقات، كل وحدة إطار للي قبلها: عملة، ثم حصالة على مكتب، ثم نافذة، ثم شارع، ثم حي، ثم مدينة، ثم عملة تجمع المدينة كلها
    2: function () {
      var gs = all('[data-l]').map(function (g) { return { g: g, l: +g.getAttribute('data-l'), f: g.querySelector('[data-f]') }; }), svg = host.querySelector('svg'), box = host.querySelector('.f5-win');
      var RA = [3.4, 3.4, 3.4, 3.4, 3.4, 3.2], SL = [[0, 35.4], [0, 0], [0, 0], [0, 0], [0, 22], [0, 6]], fit = 1, lastS = 1;
      return {
        layout: function () { var w = box.clientWidth, h = box.clientHeight, a = Math.min(w, h) / Math.max(w, h); fit = a < .7 ? .84 : 1; lastS = (a < .7 ? 200 * a : 200 * Math.max(.8, a)) / 138; svg.setAttribute('viewBox', '-200 -200 400 400'); },
        paint: function (c) {
          var z = lim(hold(Math.max(0, c)), 0, 6), k = Math.min(5, Math.floor(z)), t = z - k;
          // المقياس يتغير أُسّيًا، فسرعة الابتعاد ثابتة للعين
          var M = [], i, top = k + 1, s1 = Math.pow(RA[k], 1 - t) * (top === 6 ? Math.pow(lastS / fit, t) : 1), g = (Math.pow(RA[k], 1 - t) - 1) / (RA[k] - 1);
          M[top] = [s1, -SL[k][0] * g * s1, -SL[k][1] * g * s1];
          for (i = top - 1; i >= 0; i--) { var u = M[i + 1]; M[i] = [u[0] / RA[i], u[1] + SL[i][0] * u[0], u[2] + SL[i][1] * u[0]]; }
          for (i = top + 1; i < 7; i++) { var v = M[i - 1], s = v[0] * RA[i - 1]; M[i] = [s, v[1] - SL[i - 1][0] * s, v[2] - SL[i - 1][1] * s]; }
          gs.forEach(function (o) { var m = M[o.l], show = m[0] < (o.l === 6 ? 3.3 : 12) && m[0] > .012; if (o.vis !== show) { o.vis = show; o.g.style.display = show ? '' : 'none'; } if (show && o.f) { var op = lim((3.7 - m[0]) / 1.9).toFixed(3); if (o.op !== op) { o.op = op; o.f.style.opacity = op; } } // البعيد يطلع من الضباب
            if (show) set1(o.g, 'transform', 'matrix(' + (m[0] * fit).toFixed(5) + ' 0 0 ' + (m[0] * fit).toFixed(5) + ' ' + (m[1] * fit).toFixed(2) + ' ' + (m[2] * fit).toFixed(2) + ')'); });
        },
      };
    },

    // ---------- ٣ كوكب يدور ----------
    3: function () {
      var st = all('[data-st]'), mid = all('[data-mid]'), cl = all('[data-cl]'), ball = host.querySelector('.f5-ball'), halo = host.querySelector('.f5-halo'), rim = host.querySelector('[data-rim]');
      var W, R, Y, w, step, dir = rtl ? 1 : -1, tick = 0, ph;
      var spot = function (el, ww, k) { el.style.width = ww + 'px'; el.style.left = (W / 2 - ww / 2) + 'px'; el.style.top = (Y - ww * k) + 'px'; el.style.transformOrigin = '50% ' + (ww * k + R) + 'px'; };
      return {
        line: function () { return innerWidth < 900 ? .42 : .38; },
        layout: function () {
          W = host.clientWidth; var m = W < 900; w = m ? Math.min(W * .47, 300) : Math.min(W * .24, vh * .36, 360); R = m ? Math.max(W * .95, 340) : W * .92; var foot = m && W <= 720 ? 150 : Math.min(vh * .17, 170);
          ph = Math.round(foot + w * .683 + 76); if (host.style.getPropertyValue('--ph') !== ph + 'px') host.style.setProperty('--ph', ph + 'px'); Y = ph - foot;
          step = (m ? w * 1.5 : w * 2.05) / R; tick = Math.PI * 2 / Math.round(Math.PI * 2 * R / 15);
          ball.style.cssText = 'left:' + (W / 2 - R) + 'px;top:' + Y + 'px;width:' + 2 * R + 'px;height:' + 2 * R + 'px';
          halo.style.cssText = 'left:' + (W / 2 - w * .56) + 'px;top:' + (Y - w * .72) + 'px;width:' + w * 1.12 + 'px;height:' + w * 1.12 + 'px';
          // حافة العملة: حزوزها متساوية، فيكفي دوران قدر حزّ واحد ويبان الكوكب يدور كله
          var half = Math.asin(Math.min(1, (W / 2 + 40) / R)), sag = R - Math.cos(half) * R + 40, d = '';
          for (var a = -Math.ceil(half / tick) * tick; a <= half + tick; a += tick) { var x = Math.sin(a), y = -Math.cos(a); d += 'M' + (x * (R - 7)).toFixed(1) + ' ' + (R + y * (R - 7)).toFixed(1) + 'L' + (x * (R - 19)).toFixed(1) + ' ' + (R + y * (R - 19)).toFixed(1); }
          rim.innerHTML = '<svg viewBox="' + (-W / 2 - 40) + ' 0 ' + (W + 80) + ' ' + sag + '" width="' + (W + 80) + '" height="' + sag + '"><path class="l s4" stroke-width="3.5" d="' + d + '"/></svg>';
          rim.style.cssText = 'left:-40px;top:' + Y + 'px;width:' + (W + 80) + 'px;height:' + sag + 'px;transform-origin:50% ' + R + 'px';
          st.forEach(function (el) { spot(el, w, .683); }); mid.forEach(function (el) { spot(el, w * .62, .683); }); cl.forEach(function (el, i) { spot(el, w * (.3 + .1 * (i % 3)), 0); el.style.top = (Y - w * (.62 + .13 * (i % 2))) + 'px'; el.style.transformOrigin = '50% ' + (R + w * (.62 + .13 * (i % 2))) + 'px'; });
        },
        paint: function (c) {
          var rot = (c < 0 ? c * .28 : hold(c)) * step * dir, deg = 180 / Math.PI, far = Math.asin(Math.min(1, (W / 2 + w) / R));
          var turn = function (el, a) { var vis = Math.abs(a) < far; if (el._v !== vis) { el._v = vis; el.style.visibility = vis ? '' : 'hidden'; } if (vis) put(el, 'rotate(' + (a * deg).toFixed(3) + 'deg)'); };
          st.forEach(function (el, i) { turn(el, rot - i * step * dir); }); mid.forEach(function (el, i) { turn(el, rot - (i + .5) * step * dir); });
          cl.forEach(function (el, i) { turn(el, rot * .55 - (i * .62 - .3) * step * dir); });
          put(rim, 'rotate(' + ((rot % tick) * deg).toFixed(4) + 'deg)');
        },
      };
    },

    // ---------- ٤ ورقة تنفتح ----------
    4: function () {
      var vg = all('[data-vg]'), ro = [], tops = [];
      var rose = function (r, a, p, q) { var d = [], n = q * 120; for (var i = 0; i < n; i++) { var t = i / n * q * Math.PI * 2, k = r + a * Math.cos(t * p / q) + a * .3 * Math.cos(t * 3 * p / q); d.push([Math.cos(t) * k, Math.sin(t) * k]); } return SVG(d) + 'Z'; };
      vg.forEach(function (v, i) {
        var li = steps[i]; if (!li) { v.remove(); return; }
        v.setAttribute('aria-hidden', 'true'); v.classList.add('f5'); li.appendChild(v); var s = document.createElement('i'); s.className = 'f5-shd'; li.appendChild(s);
        var r = v.querySelectorAll('[data-ro]'); r[0].innerHTML = '<path d="' + rose(162, 30, [43, 47, 51, 54, 58, 62, 65][i % 7], 7) + '"/>'; r[1].innerHTML = '<path d="' + rose(140, 26, [29, 32, 36, 38, 41, 44, 47][i % 7], 5) + '"/>'; ro.push([r[0], r[1], li]);
      });
      return {
        layout: function () { tops = steps.map(function (li) { return topOf(li) + li.offsetHeight / 2; }); },
        paint: function () { if (reduce) return; var y = S.y + scT + vh / 2; ro.forEach(function (r, i) { var d = (y - tops[i]) / vh; if (Math.abs(d) > .95) return; put(r[0], 'rotate(' + (d * 34).toFixed(2) + 'deg)'); put(r[1], 'rotate(' + (-d * 46).toFixed(2) + 'deg)'); }); },
        off: function () { [].forEach.call(saga.querySelectorAll('.f5-vg, .f5-shd'), function (e) { e.remove(); }); }, free: true,
      };
    },

    // ---------- ٥ مدينة تنبني ----------
    5: function () {
      var ps = all('[data-p]').map(function (g) { return { g: g, s: +g.getAttribute('data-p'), k: +g.getAttribute('data-k') }; }), cam = host.querySelector('[data-cam]'), svg = host.querySelector('svg');
      var F = [[-8, 105, 1.55], [-58, 80, 1.5], [-95, 140, 1.5], [60, 80, 1.3], [62, 95, 1.3], [0, 90, 1.08], [0, 38, 1]], small = false;
      return {
        layout: function () { small = innerWidth < 900; svg.setAttribute('viewBox', small ? '-250 -212 500 500' : '-250 -215 500 500'); },
        paint: function (c) {
          ps.forEach(function (o) { var e = reduce ? (c >= o.s ? 1 : 0) : out((c - o.s + .72 - o.k * .1) / .5); if (o.e === e) return; o.e = e; o.g.setAttribute('transform', 'translate(0 ' + (-(1 - e) * 70).toFixed(1) + ')'); o.g.style.opacity = lim(e * 1.6).toFixed(3); });
          var z = lim(hold(Math.max(0, c)), 0, 6), k = Math.min(5, Math.floor(z)), t = z - k, a = F[k], b = F[k + 1], s = mix(a[2], b[2], t), m = 1 + (s - 1) * (small ? 1.15 : .2), fy = Math.max(mix(a[1], b[1], t), 289 - 249 / m);
          set1(cam, 'transform', 'translate(0 35) scale(' + m.toFixed(4) + ') translate(' + (-mix(a[0], b[0], t) * (small ? 1 : .15)).toFixed(1) + ' ' + (-fy).toFixed(1) + ')');
        },
      };
    },
  };

  // ---------- التبديل: نفس الفقرة تبقى في نفس مكانها من الشاشة ----------
  var anchor = function () {
    var y = scrollY + vh * .45, best = null; if (y < topOf(steps[0])) return { el: saga, d: topOf(saga) - scrollY };
    if (end && y > topOf(end)) return { el: end, d: topOf(end) - scrollY };
    steps.forEach(function (li) { if (topOf(li) <= y) best = li; }); return { el: best, f: lim((y - topOf(best)) / best.offsetHeight) };
  };
  var set = function (m, quiet) {
    var a = quiet ? null : anchor();
    if (S && S.off) S.off(); if (host) host.remove(); host = null; S = null; cancelAnimationFrame(raf); raf = 0; on = -1; steps.forEach(function (li) { li.classList.remove('on'); });
    mode = kinds[m] && tpl[m] ? m : 0;
    if (mode) {
      saga.setAttribute('data-m', mode); host = document.createElement('div'); host.className = 'f5'; host.setAttribute('aria-hidden', 'true'); host.appendChild(tpl[mode].content.cloneNode(true)); sc.appendChild(host);
      S = kinds[mode](); measure(); S.y = scrollY - scT; S.layout(); measure(); S.layout();
    } else { saga.removeAttribute('data-m'); }
    if (a) { var to = a.f === undefined ? topOf(a.el) - a.d : topOf(a.el) + a.f * a.el.offsetHeight - vh * .45; scrollTo({ top: to, behavior: 'instant' }); }
    if (S) { S.y = scrollY - topOf(sc); cur = want = reduce ? Math.round(target()) : target(); paint(); }
    btns.forEach(function (b) { b.setAttribute('aria-pressed', String(+b.getAttribute('data-f5') === mode)); });
    if (!quiet) {
      var u = new URL(location.href); if (mode) u.searchParams.set('m', mode); else u.searchParams.delete('m'); history.replaceState(history.state, '', u);
      var b = btns[mode]; nm.textContent = b.getAttribute('data-title') || b.textContent; nm.classList.add('on'); clearTimeout(say); say = setTimeout(function () { nm.classList.remove('on'); }, 2600);
    }
    [].forEach.call(document.querySelectorAll('a.lang'), function (l) { var h = l.getAttribute('href').split('?')[0]; l.setAttribute('href', mode ? h + '?m=' + mode : h); });
    dispatchEvent(new Event('resize'));
  };
  btns.forEach(function (b) { b.addEventListener('click', function () { set(+b.getAttribute('data-f5')); }); });
  // النهر والورقة يمشيان مع التمرير نفسه (بنعومة على موضع الشاشة)، وليس مع رقم الفقرة
  var yr = 0, soft = function () { yr = 0; if (!S || !S.free) return; var to = scrollY - scT, d = to - S.y; if (reduce || Math.abs(d) < .4) S.y = to; else { S.y += d * (Math.abs(d) > vh ? .5 : .2); yr = requestAnimationFrame(soft); } S.paint(cur); };
  addEventListener('scroll', function () { if (!S) return; if (S.free) { if (!yr) yr = requestAnimationFrame(soft); } else go(); }, { passive: true });
  addEventListener('resize', function () { if (S) { again(); if (S.free) { S.y = scrollY - topOf(sc); S.paint(cur); } } });
  if (window.ResizeObserver) { var h0 = 0; new ResizeObserver(function () { if (S && flow.offsetHeight !== h0) { h0 = flow.offsetHeight; again(); } }).observe(flow); }
  if (window.IntersectionObserver) new IntersectionObserver(function (es) { bar.hidden = !es[es.length - 1].isIntersecting; }, { rootMargin: '-45% 0px -45% 0px' }).observe(saga); else bar.hidden = false;
  var q = +(new URLSearchParams(location.search).get('m') || 0); if (q) set(q, true);
  window.addEventListener('load', again);
})();
