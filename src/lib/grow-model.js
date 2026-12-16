// حساب «كم ينمو ريالك؟». ملف واحد يُستخدم وقت البناء (حتى تظهر الأرقام بلا جافاسكربت) وفي المتصفح (نفس النص يُحقن في الصفحة).
// الادخار يُضاف آخر كل شهر، والعائد السنوي الافتراضي يُحسب شهريًا. مثال تعليمي، لا يمثّل أداء أي استثمار.

// قيمة الادخار بعد عدد من الأشهر
export function growValue(m, months, ratePct) {
  var i = ratePct / 1200;
  return i ? m * ((Math.pow(1 + i, months) - 1) / i) : m * months;
}

// الشهر الذي يصير بعده عائد الشهر أكبر من الادخار الشهري (نفس لحظة تضاعف المبلغ: «قاعدة 72»)
export function growCross(ratePct) {
  var i = ratePct / 1200;
  return i ? Math.log(2) / Math.log(1 + i) : Infinity;
}

// أقرب رقم «مريح» فوق القيمة، لسقف محور الرسم (مثل 150,000 بدل 137,912)
export function growNice(v) {
  if (!(v > 0)) return 1;
  var p = Math.pow(10, Math.floor(Math.log(v) / Math.LN10)), f = v / p, s = [1, 1.5, 2, 3, 4, 5, 6, 8, 10];
  for (var k = 0; k < s.length; k++) if (f <= s[k] + 1e-9) return s[k] * p;
  return 10 * p;
}

// مسارات الرسم داخل مساحة W×H: خط القيمة، خط الادخار وحده، والمساحة بينهما (نمو العائد)
export function growPaths(m, y, r, ax, W, H, PT, STEPS) {
  var n = y * 12, a = [], b = [], k, t, x;
  var Y = function (v) { return (H - ((H - PT) * v) / ax).toFixed(1); };
  for (k = 0; k <= STEPS; k++) {
    t = (n * k) / STEPS; x = ((W * k) / STEPS).toFixed(1);
    a.push(x + ',' + Y(growValue(m, t, r)));
    b.push(x + ',' + Y(m * t));
  }
  return { line: 'M' + a.join('L'), base: 'M' + b.join('L'), gap: 'M' + a.join('L') + 'L' + b.slice().reverse().join('L') + 'Z' };
}
