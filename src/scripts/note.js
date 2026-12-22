// نقش «الورقة»: خطوط متشابكة مثل نقش الأوراق النقدية، تتولد من أي نص (اسم الزائر، اسم الصفحة) فما يتكرر نقش لاسمين.
// ما فيه صور: كله معادلات ترسم على canvas. ومن طلب «تقليل الحركة» يشوف النقش كامل بلا رسم متحرك.
(function () {
  var css = getComputedStyle(document.documentElement), C = function (n) { return css.getPropertyValue(n).trim(); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)'), T = Math.PI * 2;
  function rnd(text) { // مولّد أرقام ثابت لكل نص
    var h = 2166136261; for (var i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
    return function () { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
  }
  function fit(c, w, h) {
    var d = Math.min(2, window.devicePixelRatio || 1); w = w || c.clientWidth; h = h || c.clientHeight;
    c.width = Math.round(w * d); c.height = Math.round(h * d); var g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.lineJoin = 'round'; return { g: g, w: w, h: h };
  }
  // وردة: عدة حلقات، كل حلقة خطوط متشابكة. upto: كم انرسم منها (0 إلى 1). turn: لفّة خفيفة مع الضوء
  function rosette(g, x, y, R, text, colors, upto, turn) {
    var r = rnd(text), rings = 3;
    for (var q = 0; q < rings; q++) {
      var n = 5 + Math.floor(r() * 13), m = 2 + Math.floor(r() * 7), a = 0.1 + r() * 0.1, b = 0.03 + r() * 0.07, lines = 14 + Math.floor(r() * 8), mid = [0.84, 0.62, 0.45][q];
      g.strokeStyle = colors[q % colors.length]; g.lineWidth = Math.max(0.6, R / 340);
      for (var k = 0; k < lines; k++) {
        var ph = k / lines * T, end = T * upto; g.beginPath();
        for (var t = 0; t <= end + 0.001; t += T / 540) {
          var rr = R * (mid + a * Math.cos(n * t + ph) * (0.55 + 0.45 * Math.cos(m * t)) + b * Math.sin(m * t - ph)), tt = t + turn * (q % 2 ? -1 : 1);
          var px = x + rr * Math.cos(tt), py = y + rr * Math.sin(tt); t ? g.lineTo(px, py) : g.moveTo(px, py);
        }
        g.stroke();
      }
    }
  }
  // أرضية: موجات أفقية متداخلة
  function field(g, w, h, text, color, gap, shift) {
    var r = rnd(text + 'أ'), f1 = 1.5 + r() * 2.5, f2 = 3 + r() * 5, a1 = 16 + r() * 16, a2 = 5 + r() * 9, tw = 0.05 + r() * 0.07;
    g.strokeStyle = color; g.lineWidth = 0.8;
    for (var i = -8; i * gap < h + 60; i++) {
      g.beginPath();
      for (var x = 0; x <= w + 8; x += 8) { var u = x / w * T, y = i * gap + a1 * Math.sin(f1 * u + i * tw + shift) + a2 * Math.sin(f2 * u - i * tw * 1.7); x ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.stroke();
    }
  }
  // شريط: حبال متشابكة بعرض العنصر
  function rope(g, w, h, text, color) {
    var r = rnd(text), n = 3 + Math.floor(r() * 4), wave = 110 + r() * 90, b = 0.2 + r() * 0.3; g.strokeStyle = color; g.lineWidth = 0.9;
    for (var k = 0; k < 26; k++) {
      var ph = k / 26 * T; g.beginPath();
      for (var x = 0; x <= w + 4; x += 4) { var y = h / 2 + h * 0.46 * Math.sin(x / wave * T / n + ph) * (1 - b + b * Math.cos(x / wave * T)); x ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.stroke();
    }
  }
  function each(sel, fn) { Array.prototype.forEach.call(document.querySelectorAll(sel), fn); }

  // كل صفحة داخلية لها نقشها، من عنوانها
  each('.pk .pagehead', function (p) {
    var h = p.querySelector('h1'); if (!h) return;
    var c = document.createElement('canvas'); c.className = 'nt-pagecut'; c.setAttribute('aria-hidden', 'true'); p.insertBefore(c, p.firstChild);
    var go = function () { var o = fit(c); rosette(o.g, o.w / 2, o.h / 2, Math.min(o.w, o.h) * 0.52, h.textContent.trim(), [C('--citrus'), C('--pastel'), C('--vivid')], 1, 0); };
    go(); addEventListener('resize', go);
  });
  function still() {
    each('[data-mini]', function (c) { var o = fit(c); rosette(o.g, o.w * 0.5, o.h * 0.5, Math.max(o.w, o.h) * 0.62, c.dataset.mini, [C('--pastel'), C('--white')], 1, 0); });
    each('[data-band]', function (c) { var o = fit(c); rope(o.g, o.w, o.h, c.dataset.band, C('--citrus')); });
  }
  still();

  var root = document.querySelector('[data-note]'); if (!root) { addEventListener('resize', still); return; }
  var bill = root.querySelector('[data-bill]'), fc = root.querySelector('[data-field]'), rc = root.querySelector('[data-rosette]');
  var input = root.querySelector('input'), holder = root.querySelector('[data-holder]'), lamp = root.querySelector('[data-lamp]'), serial = root.querySelector('[data-serial]');
  var anon = holder.textContent, now = new Date(), two = function (n) { return (n < 10 ? '0' : '') + n; };
  var number = 'FIC ' + now.getFullYear() + two(now.getMonth() + 1) + two(now.getDate()) + ' ' + two(now.getHours()) + two(now.getMinutes()) + two(now.getSeconds());
  serial.textContent = number;
  var seed = function () { return input.value.trim() || 'نادي التمويل والاستثمار'; };
  var upto = 1, turn = 0, raf = 0, F, S;
  function size() { F = fit(fc); S = fit(rc); }
  function paintField() { F.g.clearRect(0, 0, F.w, F.h); field(F.g, F.w, F.h, seed(), C('--pastel'), 9, turn * 3); }
  function paintSeal() { S.g.clearRect(0, 0, S.w, S.h); rosette(S.g, S.w / 2, S.h / 2, Math.min(S.w, S.h) * 0.5, seed(), [C('--citrus'), C('--pastel'), C('--vivid')], upto, turn); }
  function engrave() { // النقش يترسم قدام الزائر
    cancelAnimationFrame(raf); paintField();
    if (calm.matches) { upto = 1; paintSeal(); return; }
    var t0 = performance.now();
    (function step(t) { var p = Math.min(1, Math.max(0, (t - t0) / 1300)); upto = 1 - Math.pow(1 - p, 3); paintSeal(); if (p < 1) raf = requestAnimationFrame(step); })(t0);
  }
  size(); engrave();
  addEventListener('resize', function () { size(); upto = 1; paintField(); paintSeal(); still(); });

  // الضوء: يمشي مع المؤشر أو الأصبع، ويطلّع العلامة المائية تحته
  var wait = false;
  bill.addEventListener('pointermove', function (e) {
    var r = bill.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    bill.style.setProperty('--lx', x + 'px'); bill.style.setProperty('--ly', y + 'px'); bill.classList.add('lit');
    if (calm.matches || wait || upto < 1) return; wait = true;
    requestAnimationFrame(function () { turn = (x / r.width - 0.5) * 0.5; paintSeal(); wait = false; });
  });
  bill.addEventListener('pointerleave', function () { bill.classList.remove('lit'); });
  lamp.addEventListener('click', function () { var on = bill.classList.toggle('held'); lamp.setAttribute('aria-pressed', String(on)); lamp.textContent = on ? 'نزّلها' : 'ارفعها للنور'; });
  var timer;
  input.addEventListener('input', function () { holder.textContent = input.value.trim() || anon; clearTimeout(timer); timer = setTimeout(engrave, 220); });

  // ورقة الزائر صورة PNG، ترسم في جهازه
  root.querySelector('[data-desk]').addEventListener('submit', function (e) {
    e.preventDefault();
    if (!input.value.trim()) { input.focus(); window.ficToast && window.ficToast('اكتب اسمك أول، والنقش يترسم منه'); return; }
    var W = 1600, H = 760, c = document.createElement('canvas'); c.width = W; c.height = H; var g = c.getContext('2d'), P = 560, name = seed();
    g.fillStyle = C('--mint'); g.fillRect(0, 0, W, H); field(g, W, H, name, C('--pastel'), 11, 0);
    g.fillStyle = C('--emerald'); g.fillRect(0, 0, P, H); g.save(); g.beginPath(); g.rect(0, 0, P, H); g.clip(); rosette(g, P / 2, H / 2, P * 0.47, name, [C('--citrus'), C('--pastel'), C('--vivid')], 1, 0); g.restore();
    g.fillStyle = C('--emerald'); g.beginPath(); g.arc(P / 2, H / 2, P * 0.155, 0, T); g.fill();
    var disp = C('--display'), text = C('--text'), lat = C('--latin');
    var logo = document.querySelector('.side .lg-c'), put = function (s, x, y, font, color, align, max) { g.font = font; g.fillStyle = color; g.textAlign = align; g.fillText(s, x, y, max); };
    g.textBaseline = 'alphabetic';
    var num = root.querySelector('.nt-seal b').textContent; g.direction = 'ltr'; put(num, P / 2, H / 2 + 26, '800 78px ' + lat, C('--white'), 'center', 160); put(number, 40, H - 34, '600 22px ' + lat, C('--pastel'), 'left', P - 80);
    g.direction = 'rtl'; var R = W - 80;
    if (logo && logo.complete && logo.naturalWidth) g.drawImage(logo, W - 80 - 250, 56, 250, 250 * logo.naturalHeight / logo.naturalWidth);
    put('المعرفة عملة.', R, 280, '700 104px ' + disp, C('--emerald'), 'right', W - P - 140); put('اصرفها وتزيد.', R, 420, '700 104px ' + disp, C('--green'), 'right', W - P - 140);
    put('حاملها', R, 560, '500 28px ' + text, C('--muted'), 'right'); put(name, R, 650, '700 72px ' + disp, C('--emerald'), 'right', W - P - 140);
    c.toBlob(function (b) {
      var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'ورقة-' + name.replace(/\s+/g, '-') + '.png'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      window.ficToast && window.ficToast('نزلت ورقتك. اصرفها.');
    }, 'image/png');
  });
})();
