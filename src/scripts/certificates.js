// صفحة إصدار الشهادات (src/pages/certificates.astro). الرمز السري يبقى في الذاكرة لين تتقفل الصفحة، وما ينحفظ في الجهاز.
// الأكواد يطلعها الخادم (worker/index.js)، والباركود وملف Excel والملف المضغوط تنعمل هنا في المتصفح بلا خدمة خارجية.
(function () {
  var box = document.querySelector('[data-ct]'); if (!box) return;
  var $ = function (s, r) { return (r || box).querySelector(s); }, key = '', all = [], only = null, LIMIT = 300;
  var E = { key: 'الرمز غير صحيح', closed: 'لم يُضبط رمز الدخول بعد في Cloudflare', slow: 'محاولات كثيرة، حاول بعد دقيقة', none: 'لا توجد شهادة سارية بهذا الرمز' };
  var F = {
    kind: 'اختر نوع الشهادة', reason: 'اكتب السبب، بين حرفين و200 حرف، وبلا جوال أو بريد لأنه يظهر للعامة', day: 'اختر التاريخ', until: 'تاريخ النهاية يكون بعد تاريخ البداية', hours: 'اكتب الساعات التدريبية، مثل 12 أو 1.5',
    names: 'اكتب اسمًا واحدًا على الأقل، و500 اسم بالكثير', name: 'اكتب الاسم بلا رقم جامعي أو جوال أو بريد'
  };
  var FAIL = 'حدث خطأ، حاول مرة أخرى';
  function api(path, body) {
    return fetch('/api/certs' + path, { method: body ? 'POST' : 'GET', headers: Object.assign({ authorization: 'Bearer ' + key }, body ? { 'content-type': 'application/json' } : {}), body: body && JSON.stringify(body) }).then(function (r) { return r.json(); });
  }
  var why = function (j) { return j.line ? 'راجع هذا السطر، فالاسم يُكتب بلا رقم جامعي أو جوال أو بريد: «' + j.line + '»' : F[j.field] || E[j.error] || FAIL; };
  function fail(form, msg) { var e = $('.ct-e', form); e.textContent = msg || ''; e.hidden = !msg; }
  // كل زر ينتظر الرد يتقفل، فالضغط مرتين ما يرسل مرتين
  function wait(b, p) { b.disabled = true; var done = function () { b.disabled = false; }; p.then(done, done); return p; }

  // ---------- الدخول ----------
  var login = $('[data-login]');
  login.addEventListener('submit', function (e) {
    e.preventDefault(); fail(login); key = $('#ct-key').value.trim();
    if (/[^\x20-\x7e]/.test(key)) { key = ''; return fail(login, 'لوحة المفاتيح على العربية. غيّرها إلى الإنجليزية ثم أعد كتابة الرمز.'); }
    wait($('button', login), api('')).then(function (j) {
      if (!j.rows) { key = ''; return fail(login, why(j)); }
      $('#ct-key').value = ''; login.hidden = true; $('[data-in]').hidden = false; all = j.rows; draw();
    }).catch(function () { fail(login, FAIL); });
  });

  // ---------- الإصدار ----------
  var form = $('[data-new]'), names = function () { return form.names.value.split(/\r?\n/).filter(function (x) { return x.trim(); }); };
  form.addEventListener('change', function (e) { if (e.target.name !== 'kind') return; $('[data-hours]').hidden = e.target.value !== 'C'; $('#ct-hint').textContent = e.target.getAttribute('data-hint') + ' يظهر لمن يتحقق من الشهادة.'; });
  // اسم مكرر في القائمة: الخادم يوقف الدفعة، والمُصدر يختار لكل اسم هل هو تكرار أو أشخاص مختلفون
  var tw = $('[data-twice]'), none = function () { tw.hidden = true; $('[data-list]').textContent = ''; }, chosen = function (v) { return Array.prototype.map.call(tw.querySelectorAll('input[value="' + v + '"]:checked'), function (x) { return x.closest('fieldset').ficName; }); };
  function ask(list) {
    none(); tw.hidden = false;
    list.forEach(function (x, i) {
      var f = document.createElement('fieldset'), l = document.createElement('legend'), b = document.createElement('b'); f.ficName = x.name; b.textContent = x.name; l.append(b, x.n === 2 ? '، مكتوب مرتين' : '، مكتوب ' + x.n + (x.n < 11 ? ' مرات' : ' مرة')); f.append(l);
      [['once', 'تكرار: شهادة واحدة'], ['many', (x.n === 2 ? 'شخصان مختلفان' : 'أشخاص مختلفون') + ': شهادة لكل واحد']].forEach(function (o) { var t = document.createElement('label'), r = document.createElement('input'); r.type = 'radio'; r.name = 'twice-' + i; r.value = o[0]; t.append(r, o[1]); f.append(t); });
      $('[data-list]').append(f);
    });
    tw.focus({ preventScroll: true }); tw.scrollIntoView({ block: 'center' });
  }
  form.names.addEventListener('input', none);
  form.names.addEventListener('input', function () { var n = names().length; $('[data-count]').textContent = n ? 'عدد الأسماء: ' + n : 'اسم في كل سطر، كما سيُكتب على الشهادة.'; });
  form.addEventListener('input', function () { fail(form); });
  form.addEventListener('submit', function (e) {
    e.preventDefault(); fail(form);
    var k = form.querySelector('[name="kind"]:checked'), list = names(), many = chosen('many'), once = chosen('once');
    if (many.length + once.length < tw.querySelectorAll('fieldset').length) return fail(form, 'اختر لكل اسم مكرر: تكرار أو أشخاص مختلفون.');
    wait($('button', form), api('', { kind: k && k.value, reason: form.reason.value, day: form.day.value, until: form.until.value, hours: form.hours.value, names: list, many: many, once: once })).then(function (j) {
      if (j.error === 'twice') return ask(j.names);
      if (!j.rows) return fail(form, why(j));
      var codes = {}, old = 0, fixed = []; j.rows.forEach(function (r) { codes[r.code] = 1; if (r.old) old++; if (r.from) fixed.push('«' + r.from + '» سبق تصحيحه إلى «' + r.name + '»'); });
      var msg = 'شهادات جديدة: ' + (j.rows.length - old) + (old ? '. أسماء بقي لها رمزها السابق: ' + old + (fixed.length ? ' (' + fixed.join('، ') + ')' : '') + '. إن كان أحدهم شخصًا آخر بالاسم نفسه، فاكتب اسمه مرتين في القائمة واختر «شخصان مختلفان».' : '');
      none();
      return api('').then(function (l) { all = l.rows || all; only = codes; $('[data-q]').value = ''; form.names.value = ''; $('[data-count]').textContent = 'اسم في كل سطر، كما سيُكتب على الشهادة.'; $('[data-done]').textContent = msg; $('[data-done]').hidden = false; draw(); $('#ct-log').focus({ preventScroll: true }); $('[data-log]').scrollIntoView({ block: 'start' }); });
    }).catch(function () { fail(form, FAIL); });
  });

  // ---------- السجل ----------
  var url = function (code) { return (box.getAttribute('data-base') || location.origin + '/verify') + '?c=' + code; };
  function view() {
    var q = $('[data-q]').value.trim().toLowerCase(), c = q.replace(/[^a-z0-9]/g, '');
    return all.filter(function (r) { return (!only || only[r.code]) && (!q || (r.name + ' ' + r.was + ' ' + r.reason).toLowerCase().indexOf(q) > -1 || (c && r.code.replace(/-/g, '').toLowerCase().indexOf(c) > -1)); });
  }
  function draw() {
    var v = view(), b = $('[data-rows]'); b.textContent = '';
    v.slice(0, LIMIT).forEach(function (r) {
      var tr = b.insertRow(); if (r.revoked) tr.className = 'off';
      [r.code, r.name, ficKinds[r.kind], r.reason, r.day + (r.until ? ' – ' + r.until : ''), r.hours || ''].forEach(function (x, i) { var d = tr.insertCell(); d.textContent = x; if (i === 0 || i > 3) d.dir = 'ltr'; if (i === 3) d.className = 'w'; if (i === 1 && r.was) { var s = document.createElement('small'); s.textContent = 'كان: ' + r.was.split('\n').join('، '); d.append(s); } });
      var st = tr.insertCell(), act = tr.insertCell(); st.textContent = r.revoked ? 'ملغاة' : 'سارية'; if (r.revoked) { st.className = 'st'; return; }
      [['qr', 'الباركود'], ['rename', 'صحّح الاسم'], ['revoke', 'ألغِ']].forEach(function (a) { var x = document.createElement('button'); x.type = 'button'; x.textContent = a[1]; x.setAttribute('aria-label', a[1] + ': ' + r.name); x.addEventListener('click', function () { open(a[0], r); }); act.append(x); });
    });
    $('[data-n]').textContent = 'عدد الشهادات: ' + v.length + (v.length > LIMIT ? '، والظاهر في الجدول أول ' + LIMIT + '. الملفات تنزل بالعدد كاملًا.' : '');
    $('[data-all]').hidden = !only; if (!only) $('[data-done]').hidden = true;
    $('[data-csv]').disabled = !v.length; $('[data-zip]').disabled = !live(v).length;
  }
  var live = function (v) { return v.filter(function (r) { return !r.revoked; }); };
  $('[data-q]').addEventListener('input', draw);
  $('[data-all]').addEventListener('click', function () { only = null; draw(); });

  // ---------- تصحيح وإلغاء وباركود ----------
  var dlg = $('[data-dlg]'), now = null, T = {
    qr: ['باركود الشهادة', 'نزّل الصورة'], rename: ['تصحيح الاسم', 'احفظ الاسم'], revoke: ['إلغاء الشهادة', 'ألغِ الشهادة نهائيًا']
  };
  function open(what, r) {
    now = { what: what, r: r }; fail(dlg);
    $('#ct-dt').textContent = T[what][0]; $('[data-go]').textContent = T[what][1]; $('[data-go]').classList.toggle('stop', what === 'revoke'); $('[data-code]', dlg).textContent = r.code;
    $('[data-name]').hidden = what !== 'rename'; $('#ct-fix').value = r.name; $('[data-qr]').hidden = what !== 'qr';
    $('[data-text]').textContent = what === 'revoke' ? 'شهادة ' + r.name + ' ستظهر «ملغاة» لكل من يتحقق منها. الإلغاء نهائي، ولا يُستخدم رمزها مرة ثانية.' : what === 'rename' ? 'يبقى الرمز والباركود كما هما.' : url(r.code);
    if (what === 'qr') { paint($('[data-qr]'), url(r.code)); $('[data-qr]').setAttribute('aria-label', 'باركود يفتح صفحة التحقق من الشهادة ' + r.code); }
    $('[data-x]').textContent = what === 'revoke' ? 'رجوع' : 'إغلاق';
    dlg.showModal(); if (what === 'revoke') $('[data-x]').focus(); // الإلغاء بلا رجعة، فضغطة Enter زايدة ترجع ولا تلغي
  }
  $('[data-x]').addEventListener('click', function () { dlg.close(); });
  $('form', dlg).addEventListener('submit', function (e) {
    e.preventDefault(); var r = now.r, what = now.what; fail(dlg);
    if (what === 'qr') return $('[data-qr]').toBlob(function (b) { save(b, r.code + '.png'); });
    wait($('[data-go]'), api('/' + what, { code: r.code, name: $('#ct-fix').value })).then(function (j) {
      if (!j.row) return fail(dlg, why(j));
      all = all.map(function (x) { return x.code === j.row.code ? j.row : x; }); dlg.close(); draw(); window.ficToast && window.ficToast(what === 'revoke' ? 'أُلغيت الشهادة' : 'حُفظ الاسم، والرمز كما هو');
    }).catch(function () { fail(dlg, FAIL); });
  });

  // ---------- التنزيل ----------
  function save(blob, name) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000); }
  // 16 بكسل للمربع وأربع مربعات بيضاء حوله: يطلع واضحًا على الشهادة المطبوعة
  function paint(c, text) { var m = ficQR(text), z = 16, n = m.length + 8, x = c.getContext('2d'); c.width = c.height = n * z; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--emerald').trim(); m.forEach(function (row, j) { row.forEach(function (on, i) { if (on) x.fillRect((i + 4) * z, (j + 4) * z, z, z); }); }); return c; }
  $('[data-csv]').addEventListener('click', function () {
    // نص يبدأ برموز المعادلات ينكتب نصًا عاديًا عشان ما يشتغل داخل Excel
    var q = function (v) { v = String(v); if (/^[=+\-@＝＋－＠\t]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
    var rows = view().map(function (r) { return [r.name, r.code, url(r.code), r.code + '.png', ficKinds[r.kind], r.reason, r.day, r.until, r.hours || '', r.revoked ? 'ملغاة' : 'سارية']; });
    var csv = '\ufeff' + [['الاسم', 'رمز الشهادة', 'رابط التحقق', 'ملف الباركود', 'نوع الشهادة', 'السبب', 'التاريخ', 'إلى تاريخ', 'الساعات', 'الحالة']].concat(rows).map(function (r) { return r.map(q).join(','); }).join('\r\n');
    save(new Blob([csv], { type: 'text/csv;charset=utf-8' }), 'fic-certificates.csv');
  });
  $('[data-zip]').addEventListener('click', function () {
    var b = this, label = b.textContent, list = live(view()), files = [], c = document.createElement('canvas'); b.textContent = 'جارٍ التجهيز…';
    wait(b, list.reduce(function (p, r) { return p.then(function () { return new Promise(function (ok) { paint(c, url(r.code)).toBlob(ok); }); }).then(function (x) { return x.arrayBuffer(); }).then(function (a) { files.push({ name: r.code + '.png', data: new Uint8Array(a) }); }); }, Promise.resolve()))
      .then(function () { save(zip(files), 'fic-certificates-qr.zip'); }, function () { window.ficToast && window.ficToast(FAIL); }).then(function () { b.textContent = label; });
  });
  // ملف ZIP بلا ضغط (صور PNG مضغوطة أصلًا)
  var CRC = []; for (var i = 0; i < 256; i++) { var c = i; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRC[i] = c >>> 0; }
  function zip(files) {
    var le = function (v, n) { var o = []; while (n--) { o.push(v & 255); v >>>= 8; } return o; }, parts = [], dir = [], at = 0;
    files.forEach(function (f) {
      var crc = -1; f.data.forEach(function (b) { crc = CRC[(crc ^ b) & 255] ^ (crc >>> 8); }); crc = (crc ^ -1) >>> 0;
      var name = Array.prototype.slice.call(new TextEncoder().encode(f.name)), head = [].concat(le(20, 2), le(0x0800, 2), le(0, 2), le(0, 2), le(0x21, 2), le(crc, 4), le(f.data.length, 4), le(f.data.length, 4), le(name.length, 2), le(0, 2));
      var local = [].concat(le(0x04034b50, 4), head, name); parts.push(new Uint8Array(local), f.data);
      dir.push(new Uint8Array([].concat(le(0x02014b50, 4), le(20, 2), head, le(0, 2), le(0, 2), le(0, 2), le(0, 4), le(at, 4), name))); at += local.length + f.data.length;
    });
    var size = dir.reduce(function (s, d) { return s + d.length; }, 0);
    return new Blob(parts.concat(dir, [new Uint8Array([].concat(le(0x06054b50, 4), le(0, 2), le(0, 2), le(files.length, 2), le(files.length, 2), le(size, 4), le(at, 4), le(0, 2)))]), { type: 'application/zip' });
  }
})();
