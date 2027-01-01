// باركود QR ينرسم في متصفح المسؤول نفسه، بلا خدمة خارجية ولا مكتبة. يستعمله إصدار الشهادات فقط (src/pages/certificates.astro).
// ficQR(text) يرجّع مصفوفة صفوف من true/false. المواصفة: ISO/IEC 18004، بايتات، تصحيح M، من الإصدار 1 إلى 10 (213 حرفًا لاتينيًا، ورابطنا حول 65).
var ficQR = (function () {
  var ECW = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26], BLOCKS = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];
  var ALIGN = [0, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
  var total = function (v) { var r = (16 * v + 128) * v + 64, n = (v / 7 | 0) + 2; if (v > 1) r -= (25 * n - 10) * n - 55; if (v > 6) r -= 36; return r >> 3; };
  var capacity = function (v) { return total(v) - ECW[v] * BLOCKS[v]; };
  var mul = function (x, y) { var z = 0; for (var i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z; };
  function divisor(deg) { var r = [], root = 1, i, j; for (i = 0; i < deg; i++) r.push(i === deg - 1 ? 1 : 0); for (i = 0; i < deg; i++) { for (j = 0; j < deg; j++) { r[j] = mul(r[j], root); if (j + 1 < deg) r[j] ^= r[j + 1]; } root = mul(root, 2); } return r; }
  function remainder(data, div) { var r = div.map(function () { return 0; }); data.forEach(function (b) { var f = b ^ r.shift(); r.push(0); div.forEach(function (c, i) { r[i] ^= mul(c, f); }); }); return r; }
  // البيانات مقسّمة على كتل، ولكل كتلة بايتات تصحيحها، ثم تتداخل الكتل
  function codewords(bytes, v) {
    var bits = [], put = function (x, n) { while (n--) bits.push((x >>> n) & 1); }, cap = capacity(v), i, k;
    put(4, 4); put(bytes.length, v > 9 ? 16 : 8); bytes.forEach(function (b) { put(b, 8); });
    put(0, Math.min(4, cap * 8 - bits.length)); while (bits.length % 8) bits.push(0);
    var data = []; for (i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    for (i = 0xEC; data.length < cap; i ^= 0xEC ^ 0x11) data.push(i);
    var nb = BLOCKS[v], short = nb - total(v) % nb, len = (total(v) / nb | 0) - ECW[v], div = divisor(ECW[v]), blocks = [], out = [];
    for (i = 0, k = 0; i < nb; i++) { var d = data.slice(k, k += len + (i < short ? 0 : 1)); blocks.push({ d: d, e: remainder(d, div) }); }
    for (i = 0; i <= len; i++) blocks.forEach(function (b) { if (i < b.d.length) out.push(b.d[i]); });
    for (i = 0; i < ECW[v]; i++) blocks.forEach(function (b) { out.push(b.e[i]); });
    return out;
  }
  var MASK = [function (x, y) { return (x + y) % 2; }, function (x, y) { return y % 2; }, function (x) { return x % 3; }, function (x, y) { return (x + y) % 3; }, function (x, y) { return ((x / 3 | 0) + (y / 2 | 0)) % 2; },
    function (x, y) { return x * y % 2 + x * y % 3; }, function (x, y) { return (x * y % 2 + x * y % 3) % 2; }, function (x, y) { return ((x + y) % 2 + x * y % 3) % 2; }];
  function penalty(m) {
    var n = m.length, p = 0, dark = 0, lines = [], x, y;
    for (y = 0; y < n; y++) { lines.push(m[y].map(Number).join('')); lines.push(m.map(function (r) { return +r[y]; }).join('')); }
    lines.forEach(function (l) {
      (l.match(/0{5,}|1{5,}/g) || []).forEach(function (r) { p += r.length - 2; });
      for (var i = 0; i + 11 <= n; i++) { var w = l.slice(i, i + 11); if (w === '10111010000' || w === '00001011101') p += 40; }
    });
    for (y = 0; y < n; y++) for (x = 0; x < n; x++) { dark += +m[y][x]; if (x && y && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x] && m[y][x] === m[y - 1][x - 1]) p += 3; }
    return p + Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10;
  }
  return function (text) {
    var bytes = Array.prototype.slice.call(new TextEncoder().encode(text)), v = 1, i, j, x, y;
    while (v < 11 && bytes.length * 8 + (v > 9 ? 20 : 12) > capacity(v) * 8) v++;
    if (v > 10) throw new Error('QR: text too long');
    var n = 17 + 4 * v, m = [], fixed = [];
    for (i = 0; i < n; i++) { m.push(new Array(n).fill(false)); fixed.push(new Array(n).fill(false)); }
    var set = function (x, y, on) { if (x < 0 || y < 0 || x >= n || y >= n) return; m[y][x] = !!on; fixed[y][x] = true; };
    for (i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    [[3, 3], [n - 4, 3], [3, n - 4]].forEach(function (c) { for (y = -4; y <= 4; y++) for (x = -4; x <= 4; x++) { var d = Math.max(Math.abs(x), Math.abs(y)); set(c[0] + x, c[1] + y, d !== 2 && d !== 4); } });
    var a = ALIGN[v], last = a.length - 1;
    a.forEach(function (cx, p) { a.forEach(function (cy, q) { if ((!p && !q) || (!p && q === last) || (p === last && !q)) return; for (y = -2; y <= 2; y++) for (x = -2; x <= 2; x++) set(cx + x, cy + y, Math.max(Math.abs(x), Math.abs(y)) !== 1); }); });
    var format = function (mask) {
      var r = mask, k; for (k = 0; k < 10; k++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      var b = (mask << 10 | r) ^ 0x5412, bit = function (k) { return (b >>> k) & 1; };
      for (k = 0; k < 6; k++) set(8, k, bit(k)); set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8)); for (k = 9; k < 15; k++) set(14 - k, 8, bit(k));
      for (k = 0; k < 8; k++) set(n - 1 - k, 8, bit(k)); for (k = 8; k < 15; k++) set(8, n - 15 + k, bit(k)); set(8, n - 8, 1);
    };
    format(0);
    if (v > 6) { var r = v; for (i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25); r = v << 12 | r; for (i = 0; i < 18; i++) { set(n - 11 + i % 3, i / 3 | 0, (r >>> i) & 1); set(i / 3 | 0, n - 11 + i % 3, (r >>> i) & 1); } }
    var cw = codewords(bytes, v), k = 0;
    for (var right = n - 1; right > 0; right -= 2) { if (right === 6) right = 5; for (i = 0; i < n; i++) for (j = 0; j < 2; j++) { x = right - j; y = ((right + 1) & 2) ? i : n - 1 - i; if (!fixed[y][x] && k < cw.length * 8) { m[y][x] = !!((cw[k >>> 3] >>> (7 - (k & 7))) & 1); k++; } } }
    var flip = function (mask) { for (y = 0; y < n; y++) for (x = 0; x < n; x++) if (!fixed[y][x] && !MASK[mask](x, y)) m[y][x] = !m[y][x]; };
    var best = 0, low = Infinity;
    for (i = 0; i < 8; i++) { flip(i); format(i); var s = penalty(m); if (s < low) { low = s; best = i; } flip(i); }
    flip(best); format(best);
    return m;
  };
})();
