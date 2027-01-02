// رسومات الأشكال الخمسة لقصة التأسيس (معاينة رئيس النادي، 2 يناير 2027). كلها مرسومة بالكود وقت البناء وبألوان الهوية فقط.
// الحكاية في الرسم عن عالم المال، وليست سيرة المؤسسين: أول ادخار، ثم العلم، ثم السوق، ثم الصبر، ثم النمو، ثم البناء، ثم اقتصاد مزدهر.
// الألوان أصناف (g1 الأفتح إلى g7 الأغمق، hi الأبيض) وقيمها في src/styles/five.css، فيتبدّل الرسم مع الوضع الداكن ومع كل شكل.
const f = (v: number) => String(+v.toFixed(1));
const R = (k: string, x: number, y: number, w: number, h: number, r = 0) => `<rect class="${k}" x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}"${r ? ` rx="${r}"` : ''}/>`;
const C = (k: string, x: number, y: number, r: number) => `<circle class="${k}" cx="${f(x)}" cy="${f(y)}" r="${f(r)}"/>`;
const E = (k: string, x: number, y: number, a: number, b: number) => `<ellipse class="${k}" cx="${f(x)}" cy="${f(y)}" rx="${f(a)}" ry="${f(b)}"/>`;
const P = (k: string, d: string) => `<path class="${k}" d="${d}"/>`;
const L = (k: string, d: string, w: number) => `<path class="l ${k}" stroke-width="${w}" d="${d}"/>`;
const G = (t: string, inner: string, a = '') => `<g transform="${t}"${a}>${inner}</g>`;
const at = (x: number, y: number, s: number, inner: string) => G(`translate(${f(x)} ${f(y)})${s === 1 ? '' : ` scale(${s})`}`, inner);
const seq = <T,>(n: number, fn: (i: number) => T) => Array.from({ length: n }, (_, i) => fn(i));
/** شبكة نوافذ في مسار واحد */
const grid = (k: string, x: number, y: number, cols: number, rows: number, w: number, h: number, gx: number, gy: number, skip: (i: number, j: number) => boolean = () => false) => {
  let d = '';
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) if (!skip(i, j)) d += `M${f(x + i * (w + gx))} ${f(y + j * (h + gy))}h${f(w)}v${f(h)}h${f(-w)}z`;
  return P(k, d);
};

// ---------- قطع صغيرة ----------
/** عملة بلا رمز عملة حقيقية: عليها نبتة */
const coin = (x: number, y: number, r: number, thick = true) => at(x, y, +(r / 100).toFixed(3), (thick ? C('g6', 7, 7, 100) : '') + C('g4', 0, 0, 100) + `<circle class="l s6" stroke-width="5" r="82"/>`
  + P('g6', 'M-5 52V-4C-5-10 5-10 5-4V52ZM-2 6C-50 8-58-26-56-44-20-46 0-30-2 6ZM2-10C0-44 24-62 58-60 60-34 44-8 2-10Z'));
const stack = (x: number, y: number, n: number, a = 22) => seq(n, (i) => { const Y = y - i * 9; return P('g6', `M${x - a} ${Y - 11}V${Y - 4}A${a} 7 0 0 0 ${x + a} ${Y - 4}V${Y - 11}Z`) + E('g4', x, Y - 11, a, 7) + `<ellipse class="l s5" stroke-width="1.6" cx="${x}" cy="${Y - 11}" rx="${a * .62}" ry="4"/>`; }).join('');
const sprout = (x: number, y: number, s: number) => at(x, y, s, L('s5', 'M0 0V-26', 4) + P('g5', 'M0-16C-20-14-26-26-26-36-10-38 0-32 0-16Z') + P('g4', 'M0-22C0-38 12-46 26-44 26-30 16-20 0-22Z'));
const tree = (x: number, y: number, h: number, fruit = 0, a = 'g5', b = 'g4') => {
  const r = h * .3, cy = y - h + r;
  const at2 = [[-.55, .25], [.5, -.1], [-.1, -.45], [.15, .5], [-.75, -.2], [.75, .4]];
  return P('g7', `M${f(x - h * .035)} ${y}L${f(x - h * .02)} ${f(cy)}H${f(x + h * .02)}L${f(x + h * .035)} ${y}Z`) + C(a, x - r * .55, cy + r * .3, r * .75) + C(a, x + r * .6, cy + r * .25, r * .72) + C(a, x, cy - r * .1, r) + P(b, `M${f(x - r * .2)} ${f(cy - r * .95)}A${f(r * .95)} ${f(r * .95)} 0 0 1 ${f(x + r * .85)} ${f(cy - r * .35)}A${f(r * 1.1)} ${f(r * 1.1)} 0 0 0 ${f(x - r * .2)} ${f(cy - r * .95)}Z`)
    + at2.slice(0, fruit).map(([i, j]) => C('co', x + i * r, cy + j * r, Math.max(3.2, h * .038))).join('');
};
const palm = (x: number, y: number, h: number) => L('s7', `M${x} ${y}C${x + 2} ${y - h * .4} ${x - 3} ${y - h * .7} ${x} ${y - h}`, h * .07)
  + seq(6, (i) => { const a = (-200 + i * 44) * Math.PI / 180, r = h * .48, X = x + Math.cos(a) * r, Y = y - h + Math.sin(a) * r * .55 + r * .28; return L('s5', `M${x} ${y - h}Q${f((x + X) / 2)} ${f(Math.min(y - h, Y) - r * .28)} ${f(X)} ${f(Y)}`, h * .08); }).join('');
const tower = (x: number, y: number, w: number, h: number, k: string, win: string, cut = 0, side = 1) => {
  // الزاوية المقصوصة من لغة الموقع
  const c = Math.min(cut, w);
  const d = side > 0 ? `M${x} ${y}V${y - h}H${x + w - c}L${x + w} ${y - h + c}V${y}Z` : `M${x} ${y}V${y - h + c}L${x + c} ${y - h}H${x + w}V${y}Z`;
  const cols = Math.max(2, Math.floor((w - 8) / 9)), g = (w - 10 - cols * 4.5) / Math.max(1, cols - 1), rows = Math.floor((h - c - 20) / 12);
  return P(k, d) + grid(win, x + 5, y - h + c + 8, cols, Math.max(1, rows), 4.5, 6, g, 6, (i, j) => (i * 7 + j * 5 + Math.round(x)) % 4 === 0);
};
const awning = (x: number, y: number, w: number, h: number, a: string, n = 6) => { const s = w / n; return seq(n, (i) => P(i % 2 ? 'hi' : a, `M${f(x + 6 + i * (w - 12) / n)} ${y}H${f(x + 6 + (i + 1) * (w - 12) / n)}L${f(x + (i + 1) * s)} ${y + h}A${f(s / 2)} ${f(s / 2)} 0 0 1 ${f(x + i * s)} ${y + h}Z`)).join(''); };
const stall = (x: number, w: number, a: string) => R('g7', x + 5, -82, 5, 82) + R('g7', x + w - 10, -82, 5, 82) + R('g2', x + 10, -62, w - 20, 26)
  + seq(4, (i) => C(i % 2 ? 'co' : 'g5', x + 20 + i * (w - 40) / 3, -43, 8)).join('') + seq(3, (i) => C(i % 2 ? 'g5' : 'co', x + 28 + i * (w - 56) / 2, -52, 7)).join('')
  + R('g6', x, -38, w, 38, 2) + R('g5', x + 7, -30, w - 14, 22, 1) + R('g7', x - 2, -40, w + 4, 6) + awning(x - 4, -106, w + 8, 26, a) + R('g7', x + 1, -110, w - 2, 6, 2);

// ---------- سبعة مشاهد: الأرض عند الصفر، والعرض من ‎-130 إلى 130 تقريبًا ----------
const jar = coin(2, -158, 17) + P('gl', 'M-44-106C-54-100-58-90-58-76V-14A14 14 0 0 0-44 0H44A14 14 0 0 0 58-14V-76C58-90 54-100 44-106Z')
  + [[-38, -19], [-4, -19], [32, -19], [-22, -48], [14, -49], [40, -50], [-6, -78]].map(([x, y]) => coin(x, y, 18)).join('') + L('sh', 'M-46-82V-40', 6) + L('s6', 'M-44-106C-54-100-58-90-58-76V-14A14 14 0 0 0-44 0H44A14 14 0 0 0 58-14V-76C58-90 54-100 44-106Z', 4)
  + R('g6', -50, -122, 100, 17, 4) + R('g2', -20, -122, 40, 5) + stack(98, 0, 2) + stack(-100, 0, 1);
const book = (x: number, w: number, h: number, k: string, b: string) => R(k, x, -h, w, h, 2) + R(b, x, -h + 12, w, 5) + R(b, x, -24, w, 5) + R(b, x + w / 2 - 2, -h + 28, 4, h - 64);
const books = book(-112, 28, 98, 'g5', 'g2') + book(-82, 22, 124, 'g6', 'co') + book(-58, 32, 106, 'g4', 'g6') + book(-24, 22, 140, 'g7', 'g3') + book(0, 30, 116, 'g5', 'hi') + book(32, 22, 132, 'g3', 'g6') + G('translate(62 0) rotate(11)', book(0, 26, 116, 'g6', 'co'))
  + P('g7', 'M-66 0V-7C-40-16-14-14 2-5 18-14 44-16 70-7V0Z') + P('hi', 'M2-9C-14-24-40-26-64-18V-9C-40-16-14-14 2-4 18-14 44-16 68-9V-18C44-26 18-24 2-9Z') + L('s3', 'M-52-17C-36-20-20-19-8-13M56-17C40-20 24-19 12-13', 2);
const market = L('s5', 'M-116-126C-60-100 50-100 116-128', 2) + seq(9, (i) => { const t = (i + .5) / 9, x = -116 + 232 * t, y = -126 + 4 * 21 * t * (1 - t) - 1; return P(i % 2 ? 'co' : 'g5', `M${f(x - 8)} ${f(y)}H${f(x + 8)}L${f(x)} ${f(y + 15)}Z`); }).join('')
  + stall(-118, 108, 'g5') + stall(8, 104, 'g4') + R('g3', -14, -18, 20, 18, 2) + C('g5', -9, -20, 6) + C('co', 2, -21, 6);
const glass = R('g7', -46, -10, 92, 10, 3) + R('g7', -46, -176, 92, 10, 3) + R('g5', -42, -166, 6, 156) + R('g5', 36, -166, 6, 156)
  + P('gl', 'M-30-166H30V-140C30-112 6-104 6-88 6-72 30-64 30-36V-10H-30V-36C-30-64-6-72-6-88-6-104-30-112-30-140Z') + P('co', 'M-27-134H27C24-112 5-104 4-90H-4C-5-104-24-112-27-134Z') + R('co', -1.5, -92, 3, 60) + P('co', 'M-30-10V-22C-14-36 14-36 30-22V-10Z') + sprout(0, -30, .95)
  + L('s6', 'M-30-166V-140C-30-112-6-104-6-88-6-72-30-64-30-36V-10M30-166V-140C30-112 6-104 6-88 6-72 30-64 30-36V-10', 3)
  + sprout(-86, 0, .8) + sprout(-112, 0, .55) + sprout(82, 0, 1) + sprout(112, 0, .7) + C('g3', 62, -4, 5) + C('g3', -62, -3, 4);
const orchard = tree(-92, 0, 82, 2, 'g4', 'g3') + tree(96, 0, 104, 3, 'g5', 'g4') + tree(0, 0, 172, 6, 'g5', 'g4') + stack(46, 0, 1, 15) + P('g4', 'M-60 0L-56-12-52 0ZM-54 0L-49-15-45 0ZM62 0L66-11 69 0Z');
const works = R('g7', 64, -176, 7, 176) + L('s7', 'M67-178V-196M-44-166H118M67-196-40-166M67-196 112-166', 3.5) + L('s5', 'M-22-166V-136', 2) + R('g4', -37, -136, 30, 20, 2) + R('g5', 96, -166, 18, 18)
  + R('g2', -96, -102, 132, 102) + L('s6', 'M-96 0V-102H36V0M-96-68H36M-96-34H36M-63 0V-102M-30 0V-102M3 0V-102', 4) + R('g5', -94, -32, 29, 30) + R('g4', -61, -32, 29, 30) + R('g5', -28, -32, 29, 30) + R('g4', 5, -32, 29, 30) + R('g5', -94, -66, 29, 30) + R('g4', -61, -66, 29, 30) + R('g3', -28, -66, 29, 30) + R('g3', -94, -100, 29, 30)
  + R('g6', 84, -26, 40, 26, 2) + R('co', 90, -20, 12, 8);
const city = tower(-142, 0, 40, 92, 'g4', 'g6', 12, -1) + tower(-30, 0, 46, 196, 'g6', 'co', 30) + tower(70, 0, 42, 150, 'g5', 'g2', 20, -1) + tower(-98, 0, 52, 138, 'g5', 'g2', 18) + tower(24, 0, 44, 116, 'g3', 'g6', 0) + tower(112, 0, 34, 84, 'g6', 'co', 10)
  + P('g7', 'M-60 0V-30A28 28 0 0 1-4-30V0Z') + L('s4', 'M-32-58V-72', 3) + grid('co', -52, -26, 5, 1, 5, 14, 5, 0) + palm(-112, 0, 46) + palm(56, 0, 40) + palm(128, 0, 34);
const port = R('g6', -106, -12, 62, 12, 2) + P('g2', 'M-92-12-86-112H-64L-58-12Z') + P('g5', 'M-90.400-38-89-62H-61L-59.600-38ZM-87.600-86-86.800-100H-63.200L-62.400-86Z') + R('g7', -92, -118, 34, 7, 2) + R('co', -84, -134, 18, 16, 1) + P('g7', 'M-90-134H-60L-75-150Z') + P('g2 o5', 'M-66-132 70-164V-112L-66-120Z')
  + P('g6', 'M-26-20H128L112 0H-8Z') + P('g2', 'M92-20V-48H114V-20Z') + R('g5', 96, -60, 8, 12) + seq(4, (i) => R(['g5', 'co', 'g3', 'g5'][i], -12 + i * 25, -36, 23, 15) + (i < 3 ? R(['co', 'g3', 'g5'][i], -2 + i * 25, -52, 23, 15) : '')).join('') + grid('g6', 96, -43, 3, 1, 4, 6, 2, 0);
export const SCENES = [jar, books, market, glass, orchard, works, city];
const BOX = 'viewBox="-150 -205 300 225"';
const scene = (i: number, extra = '') => `<svg class="f5-a" ${BOX} focusable="false">${extra}${[jar, books, market, glass, orchard, works, port, city][i]}</svg>`;

// ---------- ١ نهر يكبر ----------
const mound = P('g2', 'M-150 20C-120-6-70-8 0-8S120-6 150 20Z') + P('g3 o5', 'M-96 20C-60 4-20 2 20 4S90 10 110 20Z');
const boat = `<svg viewBox="-44 -52 88 80" focusable="false">${coin(0, -19, 15)}${P('hi', 'M-40-8 0-2 40-8 26 20H-26Z')}${P('g2', 'M0-2 40-8 26 20H0Z')}${P('hi', 'M-16-5 0-40 0-2Z')}${P('g3', 'M16-5 0-40 0-2Z')}${L('s6', 'M-40-8-16-5 0-40 16-5 40-8 26 20H-26ZM-16-5 0-2 16-5M0-40V-2', 2.6)}</svg>`;
const river = `<svg class="f5-rv" aria-hidden="true" focusable="false"><path class="g2" data-bank/><path class="wt" data-water/><path class="l sw" data-flow stroke-width="2.500"/></svg><i class="f5-cov"></i>`
  + seq(7, (i) => `<div class="f5-sc" data-sc>${scene(i, mound)}</div>`).join('')
  + `<div class="f5-sea"><svg viewBox="-600 -210 1200 330" preserveAspectRatio="xMidYMax slice" focusable="false">${P('g1', 'M-600 30C-420-60-260-40-120-20S160-60 320-30 520-20 600 10V70H-600Z')}${P('g2', 'M-600 30C-460-10-330-14-200 6S180-6 330 4 520 20 600 34V70H-600Z')}`
  + `<g data-rise>${at(-420, 14, .7, city)}</g><g data-rise>${G('translate(430 16) scale(-.74 .74)', city)}</g><g data-rise>${at(-186, 12, 1, city)}</g><g data-rise>${G('translate(190 12) scale(-.92 .92)', city)}</g>${tree(-318, 18, 60, 2)}${tree(328, 18, 54, 2)}${tree(-548, 26, 62)}${tree(560, 28, 58)}${tree(-52, 18, 40, 1, 'g4', 'g3')}${tree(60, 18, 46, 2)}`
  + `${P('wt', 'M-600 44C-480 20-360 18-240 24S-80 14 40 16 240 26 340 22 500 30 600 46V84C500 116 380 98 250 108S20 124-120 110-360 120-480 104-560 98-600 84Z')}${L('sw', 'M-420 48H-330M-300 64H-250M-90 46H-10M40 66H150M240 46H300M330 74H420M-210 84H-110M-20 92H40M190 92H260', 3)}</svg></div>`
  + `<div class="f5-boat" data-boat>${boat}</div>`;

// ---------- ٢ الصورة تبتعد ----------
const win = (x: number, y: number, w: number, h: number, k = 'g6') => R('hi', x - w / 2 - 4, y - h / 2 - 4, w + 8, h + 8, 1) + R(k, x - w / 2, y - h / 2, w, h) + P('g3 o5', `M${x - w / 2} ${y - h / 2}H${x + w * .1}L${x - w / 2} ${y + h * .3}Z`) + R('hi', x - 1.5, y - h / 2, 3, h) + R('hi', x - w / 2, y - 1.5, w, 3) + R('g6', x - w / 2 - 8, y + h / 2 + 4, w + 16, 6);
const room = R('g1', -200, -200, 400, 400) + seq(9, (i) => R('g2 o5', -200 + i * 48, -200, 22, 270)).join('')
  + R('g6', -176, -118, 128, 8) + [['g5', 16, 44], ['g4', 12, 52], ['g6', 18, 40], ['g3', 12, 48], ['g5', 14, 54], ['g7', 16, 42]].reduce((s, [k, w, h]: any) => ({ x: s.x + w + 1, t: s.t + R(k, s.x, -118 - h, w, h) }), { x: -164, t: '' } as any).t + tree(-64, -118, 36)
  + R('hi', 62, -168, 108, 82) + R('g6', 62, -168, 108, 82).replace('class="g6"', 'class="l s6" stroke-width="5"') + P('g3', 'M67-91 96-130 116-108 134-140 165-91Z') + C('co', 148, -148, 8)
  + P('g2 o5', 'M-138-28-196 70H-40L-98-28Z') + R('g7', -174, 62, 52, 8, 3) + L('s7', 'M-148 64-168 8-128-32', 5) + P('g5', 'M-146-44-98-20-112-4C-132-4-152-22-146-44Z')
  + R('g6', 92, 50, 92, 20, 2) + R('g2', 98, 55, 86, 9) + R('g4', 100, 32, 78, 18, 2) + R('hi', 106, 36, 72, 9) + R('g7', 90, 14, 88, 18, 2) + R('g2', 96, 18, 82, 9) + sprout(132, 14, .9)
  + R('g6', -200, 70, 400, 14) + R('g7', -200, 84, 400, 116) + R('g6', -150, 104, 130, 60, 2) + R('g6', 20, 104, 130, 60, 2) + R('co', -94, 128, 18, 6, 3) + R('co', 76, 128, 18, 6, 3);
const jarBack = P('gl', 'M-70-62C-82-54-84-44-84-32V54A16 16 0 0 0-68 70H68A16 16 0 0 0 84 54V-32C84-44 82-54 70-62Z') + coin(-46, 35, 34) + coin(46, 35, 34);
const jarFront = L('sh o5', 'M-68-34V22', 7) + L('s6', 'M-70-62C-82-54-84-44-84-32V54A16 16 0 0 0-68 70H68A16 16 0 0 0 84 54V-32C84-44 82-54 70-62Z', 5) + R('g6', -76, -80, 152, 20, 5);
const house = R('g4', -176, -236, 352, 430) + P('g5 o5', 'M140-236H176V194H140Z') + R('g6', -190, -252, 380, 20, 3) + seq(11, (i) => R('g6', -176 + i * 33.5, -232, 16, 9)).join('') + R('g5', -176, 78, 352, 8) + R('g5', -176, -84, 352, 8)
  + [-118, 118].map((x) => win(x, -2, 54, 88) + win(x, -158, 54, 84) + win(x, 140, 60, 62)).join('') + win(0, -158, 54, 84) + R('g7', -30, 104, 60, 90, 2) + R('g6', -24, 110, 48, 84) + C('co', 14, 154, 4) + awning(-44, 90, 88, 18, 'g6');
const houseFront = `<path class="hi" fill-rule="evenodd" d="M-66-66H66V66H-66ZM-58.600-58.600V58.600H58.600V-58.600Z"/>` + R('g6', -92, -66, 24, 132, 1) + R('g6', 68, -66, 24, 132, 1) + grid('g5', -88, -58, 1, 9, 16, 9, 0, 5) + grid('g5', 72, -58, 1, 9, 16, 9, 0, 5) + R('g7', -78, 64, 156, 9, 1) + seq(5, (i) => sprout(-52 + i * 26, 66, .42)).join('');
const ROW: [number, number, number, string, string][] = [[-262, 62, 96, 'g5', 'g2'], [-196, 54, 132, 'g3', 'g6'], [-138, 80, 104, 'g6', 'co'], [56, 62, 142, 'g5', 'g2'], [122, 70, 100, 'g3', 'g6'], [196, 70, 126, 'g6', 'co']];
const street = ROW.map(([x, w, h, k, wk]) => R(k, x, 56 - h, w, h) + R('g7', x - 3, 53 - h, w + 6, 6, 1) + grid(wk, x + 9, 56 - h + 14, Math.floor((w - 10) / 17), Math.floor((h - 44) / 22), 8, 12, 9, 10) + R('g7', x + w / 2 - 7, 34, 14, 22)).join('')
  + P('g3', 'M-300 54H300V170C200 236-200 236-300 170Z') + P('g1', 'M-300 106C-120 80 120 80 300 106C120 124-120 124-300 106Z')
  + at(-124, 88, .62, stall(-50, 104, 'g5')) + at(118, 88, .62, stall(-50, 104, 'g4')) + tree(-62, 76, 52, 3) + tree(66, 76, 46, 2) + tree(-208, 84, 62, 3) + tree(214, 86, 66, 3)
  + [-90, 180].map((x) => R('g7', x, 40, 3, 50) + C('co', x + 1.5, 38, 5)).join('') + tree(-30, 176, 48, 2, 'g4', 'g3') + tree(36, 168, 40, 0, 'g4', 'g3');
const town = '<g data-f>' + P('g2', 'M-320 30C-260-50-190-58-130-20-80-74 0-84 60-34 130-82 220-64 320 20V60H-320Z')
  + seq(13, (i) => { const x = -250 + i * 36; if (Math.abs(x + 12) < 82) return ''; const h = 34 + ((i * 37) % 44), k = ['g5', 'g3', 'g6', 'g4'][i % 4]; return R(k, x, 18 - h, 30, h) + R('g7', x - 1, 16 - h, 32, 3) + grid(k === 'g6' ? 'co' : k === 'g5' ? 'g2' : 'g6', x + 5, 24 - h, 3, Math.floor((h - 14) / 11), 4, 6, 4, 5); }).join('') + '</g>'
  + P('g3', 'M-320 16H320V120C220 210-220 210-320 120Z') + P('g4', 'M-320 62C-200 40-90 60-20 84S-200 150-320 120Z') + P('g4 o5', 'M60 70C160 44 250 52 320 66V130C220 150 120 120 60 70Z')
  + P('wt', 'M320 28C220 40 190 52 130 58S20 76 40 104 160 150 90 214H10C50 160-60 130-30 92S90 50 140 46 250 32 320 28Z') + L('sw', 'M150 54C120 58 80 66 50 76M30 112C60 124 80 140 78 160', 1.8)
  + seq(3, (r) => seq(6 - r, (i) => tree(-210 + i * 30 + r * 14, 78 + r * 22, 26 + r * 3, 2)).join('')).join('') + seq(5, (i) => tree(150 + i * 28, 92 + (i % 2) * 12, 27, 2, i % 2 ? 'g5' : 'g6', 'g4')).join('')
  + P('g6', 'M-44 82C-20 62 36 62 62 92L56 96C34 74-18 74-38 88Z') + R('g6', -16, 78, 4, 18) + R('g6', 26, 78, 4, 18);
const TW: [number, number, number, string, string, number, number][] = [[-286, 44, 66, 'g3', 'g6', 0, 1], [-246, 38, 104, 'g5', 'g2', 14, -1], [-204, 46, 82, 'g4', 'g6', 0, 1], [-166, 40, 148, 'g6', 'co', 22, 1], [-122, 44, 112, 'g5', 'g2', 0, 1], [-84, 40, 176, 'g4', 'g6', 26, -1], [-36, 48, 206, 'g6', 'co', 32, 1], [18, 42, 150, 'g5', 'g2', 18, 1], [64, 42, 184, 'g3', 'g6', 24, -1], [112, 46, 118, 'g6', 'co', 0, 1], [154, 38, 158, 'g5', 'g2', 20, 1], [200, 44, 96, 'g4', 'g6', 12, 1], [248, 40, 72, 'g5', 'g2', 0, 1]];
const metro = '<g data-f>' + P('g2', 'M-340 30C-270-40-200-20-140-40S0-80 90-50 250-50 340 20V60H-340Z') + TW.map(([x, w, h, k, wk, c, s]) => tower(x, 22, w, h, k, wk, c, s)).join('') + '</g>' + P('g3', 'M-340 18H340V120H-340Z')
  + seq(9, (i) => { const x = -236 + i * 20 + (i > 4 ? 250 : 0); return tree(x, 40 + (i % 3) * 6, 24, 1); }).join('')
  + P('wt', 'M-340 78C-220 64-120 88 0 84S220 66 340 80V330H-340Z') + L('sw', 'M-220 104H-170M-120 118H-50M40 112H96M150 128H220M-180 142H-120M-20 146H50M100 164H150M-90 176H-40', 2.4) + at(-150, 118, .46, P('g6', 'M-60-16H70L54 8H-44Z') + R('g5', -44, -32, 24, 15) + R('co', -18, -32, 24, 15) + R('g3', 8, -32, 24, 15) + R('hi', 40, -42, 18, 26)) + at(140, 104, .34, P('hi', 'M-60-16H70L54 8H-44Z') + R('co', -44, -32, 24, 15) + R('g5', -18, -32, 24, 15) + R('g6', 40, -42, 18, 26));
const big = `<path class="g2" fill-rule="evenodd" d="M-900-900H900V900H-900ZM-88 0A88 88 0 0 0 88 0A88 88 0 0 0-88 0Z"/>` + seq(5, (i) => `<circle class="l s3 o5" stroke-width="1.2" r="${122 + i * 15}" stroke-dasharray="${3 + i * 2} ${5 + i}"/>`).join('')
  + `<path class="g4" fill-rule="evenodd" d="M-110 0A110 110 0 0 0 110 0A110 110 0 0 0-110 0ZM-88 0A88 88 0 0 1 88 0A88 88 0 0 1-88 0Z"/><circle class="l s6" stroke-width="2.500" r="88"/><circle class="l s6" stroke-width="9" stroke-dasharray="1.800 3.960" r="103"/><circle class="l s5" stroke-width="2" r="110"/>`;
const zoom = `<div class="f5-win"><svg viewBox="-200 -200 400 400" preserveAspectRatio="xMidYMid slice" focusable="false"><rect class="g1" x="-900" y="-900" width="1800" height="1800"/>`
  + `<g data-l="5">${metro}</g><g data-l="4">${town}</g><g data-l="3">${street}</g><g data-l="2">${house}</g><g data-l="1">${room}${jarBack}</g><g data-l="0">${coin(0, 0, 118)}</g><g data-l="1">${jarFront}</g><g data-l="2">${houseFront}</g><g data-l="6">${big}</g></svg></div>`;

// ---------- ٣ كوكب يدور ----------
// كل قطعة معها شريحتها من الأرض: القوس وحزّ العملة، فيدور الكوكب كله بلا طبقة كبيرة
const cloud = P('g2', 'M-60 0A18 18 0 0 1-44-30 28 28 0 0 1 8-40 22 22 0 0 1 44-24 14 14 0 0 1 56 0Z');
const planet = `<i class="f5-halo"></i>` + seq(7, (i) => `<div class="f5-cl" data-cl>${`<svg viewBox="-80 -50 160 60" focusable="false">${cloud}</svg>`}</div>`).join('') + `<i class="f5-ball"></i><div class="f5-rim" data-rim></div>`
  + [jar, books, market, glass, orchard, works, city].map((s) => `<div class="f5-st" data-st><svg class="f5-a" ${BOX} focusable="false">${s}</svg></div>`).join('')
  + seq(6, (i) => `<div class="f5-st sm" data-mid><svg class="f5-a" ${BOX} focusable="false">${[stack(-30, 0, 3, 24) + sprout(40, 0, 1.3), tree(-30, 0, 70, 1) + tree(36, 0, 50, 0, 'g4', 'g3'), palm(-24, 0, 78) + stack(36, 0, 2, 20), sprout(-50, 0, 1) + sprout(0, 0, 1.4) + sprout(50, 0, 1.800), tree(-44, 0, 84, 3) + tree(40, 0, 96, 3), tower(-56, 0, 44, 88, 'g5', 'g2', 14) + tower(-4, 0, 50, 120, 'g6', 'co', 18, -1) + palm(70, 0, 50)][i]}</svg></div>`).join('');

// ---------- ٤ ورقة تنفتح ----------
const hatch = (id: string, gap: number, w: number, a: number) => `<pattern id="${id}" width="${gap}" height="${gap}" patternUnits="userSpaceOnUse" patternTransform="rotate(${a})"><rect class="pp" width="${gap}" height="${gap}"/><path class="l in" stroke-width="${w}" d="M0 ${gap / 2}H${gap}"/></pattern>`;
const paper = `<svg class="f5-defs" width="0" height="0" focusable="false"><defs>${hatch('f5h3', 5, .8, 35)}${hatch('f5h4', 3.6, .9, 35)}${hatch('f5h5', 3, 1.25, -35)}${hatch('f5h6', 2.6, 1.6, -35)}</defs></svg>`
  + [jar, books, market, glass, orchard, works, city].map((s) => `<div class="f5-vg" data-vg><svg class="f5-ro" data-ro viewBox="-200 -200 400 400" focusable="false"></svg><svg class="f5-ro b" data-ro viewBox="-200 -200 400 400" focusable="false"></svg><i></i><svg class="f5-a f5-en" ${BOX} focusable="false">${s}</svg></div>`).join('');

// ---------- ٥ مدينة تنبني ----------
const U = 26, ix = (x: number, y: number) => (x - y) * .866 * U, iy = (x: number, y: number, z: number) => (x + y) * .5 * U - z * U;
const q = (pts: number[][]) => 'M' + pts.map(([x, y, z]) => `${f(ix(x, y))} ${f(iy(x, y, z))}`).join('L') + 'Z';
type Tri = [string, string, string];
const A: Tri = ['hi', 'g1', 'g2'], B: Tri = ['g3', 'g4', 'g5'], D: Tri = ['g4', 'g5', 'g6'], K: Tri = ['g5', 'g6', 'g7'];
const box = (x: number, y: number, z: number, w: number, d: number, h: number, [t, l, r]: Tri) => P(l, q([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]])) + P(r, q([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]])) + P(t, q([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]]));
const wins = (x: number, y: number, z: number, w: number, d: number, h: number, a: string, b: string) => {
  const ww = .22, gp = .2, hh = .3, hg = .28; let L1 = '', R1 = '';
  const nx = Math.floor((w - .2) / (ww + gp)), ny = Math.floor((d - .2) / (ww + gp)), nz = Math.floor((h - .25) / (hh + hg)), sx = (w - nx * (ww + gp) + gp) / 2, sy = (d - ny * (ww + gp) + gp) / 2;
  for (let k = 0; k < nz; k++) { const Z = z + h - .25 - (k + 1) * hh - k * hg; for (let i = 0; i < nx; i++) { const X = x + sx + i * (ww + gp); L1 += q([[X, y + d, Z], [X + ww, y + d, Z], [X + ww, y + d, Z + hh], [X, y + d, Z + hh]]); } for (let i = 0; i < ny; i++) { const Y = y + sy + i * (ww + gp); R1 += q([[x + w, Y, Z], [x + w, Y + ww, Z], [x + w, Y + ww, Z + hh], [x + w, Y, Z + hh]]); } }
  return P(a, L1) + P(b, R1);
};
const bld = (x: number, y: number, w: number, d: number, h: number, t: Tri, a: string, b: string, z = 0) => box(x, y, z, w, d, h, t) + wins(x, y, z, w, d, h, a, b) + box(x + .15, y + .15, z + h, w - .3, d - .3, .12, t);
const flat = (k: string, x: number, y: number, w: number, d: number, z = 0) => P(k, q([[x, y, z], [x + w, y, z], [x + w, y + d, z], [x, y + d, z]]));
const disc = (x: number, y: number, z: number, r: number, h: number) => { const X = ix(x, y), Y = iy(x, y, z), a = r * 1.225 * U, b = a * .577, H = h * U; return P('g6', `M${f(X - a)} ${f(Y - H)}V${f(Y)}A${f(a)} ${f(b)} 0 0 0 ${f(X + a)} ${f(Y)}V${f(Y - H)}Z`) + E('g4', X, Y - H, a, b) + `<ellipse class="l s6" stroke-width="2" cx="${f(X)}" cy="${f(Y - H)}" rx="${f(a * .78)}" ry="${f(b * .78)}"/>`; };
const itree = (x: number, y: number, s: number, fr = 0) => at(ix(x, y), iy(x, y, 0), s, E('g5 o5', 3, 1, 12, 5) + R('g7', -1.5, -14, 3, 14) + C('g5', 0, -24, 13) + P('g4', 'M-4-36A12.500 12.500 0 0 1 12-22 16 16 0 0 0-4-36Z') + [[-5, -20], [5, -28], [4, -17], [-6, -30]].slice(0, fr).map(([a, b]) => C('co', a, b, 2.6)).join(''));
const isprout = (x: number, y: number) => at(ix(x, y), iy(x, y, 0), .42, sprout(0, 0, 1).replace(/^<g[^>]*>|<\/g>$/g, ''));
const istall = (x: number, y: number, k: string) => box(x, y, 0, .9, .8, .35, D) + P('g7', q([[x + .06, y + .8, .35], [x + .12, y + .8, .35], [x + .12, y + .8, .95], [x + .06, y + .8, .95]]) + q([[x + .8, y + .8, .35], [x + .86, y + .8, .35], [x + .86, y + .8, .95], [x + .8, y + .8, .95]])) + seq(3, (i) => C(i % 2 ? 'co' : 'hi', ix(x + .25 + i * .22, y + .6), iy(x + .25 + i * .22, y + .6, .42), 3)).join('')
  + seq(4, (i) => { const a = x - .05 + i * .25; return P(i % 2 ? 'hi' : k, q([[a, y, 1.15], [a + .25, y, 1.15], [a + .25, y + .95, .85], [a, y + .95, .85]])); }).join('') + P('g7', q([[x + .95, y, 1.15], [x + .95, y + .95, .85], [x + .95, y + .95, .78], [x + .95, y, 1.08]]));
const clock = box(4.3, .9, 0, .9, .9, 3.4, A) + box(4.2, .8, 3.4, 1.1, 1.1, .16, K) + box(4.45, 1.05, 3.56, .6, .6, .5, D) + (() => { const X = ix(4.75, 1.8), Y = iy(4.75, 1.8, 2.75); return G(`matrix(.866 .5 0 1 ${f(X)} ${f(Y)})`, C('g6', 0, 0, 9) + C('hi', 0, 0, 7) + L('s7', 'M0 1V-5M0 0H4', 1.6)); })() + (() => { const X = ix(5.2, 1.35), Y = iy(5.2, 1.35, 2.75); return G(`matrix(.866 -.5 0 1 ${f(X)} ${f(Y)})`, C('g6', 0, 0, 9) + C('g1', 0, 0, 7) + L('s7', 'M0 1V-5M0 0H4', 1.6)); })();
const library = box(.6, 3.2, 0, 2.2, 2.3, .18, A) + box(.8, 3.4, .18, 1.8, 1.9, 1.5, A) + seq(4, (i) => P('g5', q([[.95 + i * .44, 5.3, .22], [1.15 + i * .44, 5.3, .22], [1.15 + i * .44, 5.3, 1.45], [.95 + i * .44, 5.3, 1.45]]))).join('') + seq(4, (i) => P('g6', q([[2.6, 3.55 + i * .44, .22], [2.6, 3.75 + i * .44, .22], [2.6, 3.75 + i * .44, 1.45], [2.6, 3.55 + i * .44, 1.45]]))).join('')
  + box(.65, 3.25, 1.68, 2.1, 2.2, .14, K)
  + P('g5', q([[.75, 5.35, 1.82], [2.65, 5.35, 1.82], [1.7, 5.35, 2.5]])) + P('hi', q([[1.05, 5.36, 1.9], [2.35, 5.36, 1.9], [1.7, 5.36, 2.36]])) + P('g6', q([[2.65, 3.35, 1.82], [2.65, 5.35, 1.82], [1.7, 5.35, 2.5], [1.7, 3.35, 2.5]])) + seq(3, (i) => P('g4', q([[2.5 - i * .27, 3.35, 1.95 + i * .19], [2.5 - i * .27, 5.35, 1.95 + i * .19], [2.44 - i * .27, 5.35, 2 + i * .19], [2.44 - i * .27, 3.35, 2 + i * .19]]))).join('');
const pc = (s: number, k: number, inner: string) => `<g data-p="${s}" data-k="${k}">${inner}</g>`;
const plots = flat('g4', 6.3, 3.5, 3.2, 2.4) + seq(4, (i) => flat('g3', 6.45 + i * .78, 3.65, .52, 2.1)).join('');
const TR: number[][] = seq(12, (i) => [6.7 + (i % 4) * .78, 3.95 + Math.floor(i / 4) * .75]);
// الترتيب من الأبعد للأقرب حتى يغطي القريب البعيد
const isle = box(0, 0, -1.1, 10, 10, .4, ['g2', 'g6', 'g7']) + box(0, 0, -.7, 10, 10, .7, ['g2', 'g4', 'g5']) + flat('g1', 0, 2.4, 10, .7) + flat('g1', 5.4, 0, .7, 10) + flat('g1', 0, 6.3, 10, .7) + `<path class="l s3" stroke-width="1.5" stroke-dasharray="7 7" d="${'M' + f(ix(0, 2.75)) + ' ' + f(iy(0, 2.75, 0)) + 'L' + f(ix(10, 2.75)) + ' ' + f(iy(10, 2.75, 0)) + 'M' + f(ix(5.75, 0)) + ' ' + f(iy(5.75, 0, 0)) + 'L' + f(ix(5.75, 10)) + ' ' + f(iy(5.75, 10, 0)) + 'M' + f(ix(0, 6.65)) + ' ' + f(iy(0, 6.65, 0)) + 'L' + f(ix(10, 6.65)) + ' ' + f(iy(10, 6.65, 0))}"/>`;
const iso = `<div class="f5-iso"><svg viewBox="-250 -215 500 500" preserveAspectRatio="xMidYMid meet" focusable="false"><g data-cam>${isle}`
  + pc(6, 0, bld(.5, .4, 1.5, 1.6, 6.2, K, 'co', 'g4')) + pc(6, 1, bld(2.4, .5, 1.5, 1.5, 4.6, D, 'g2', 'g3')) + pc(3, 0, clock) + pc(6, 2, bld(6.4, .4, 1.5, 1.6, 5.4, B, 'g6', 'g7')) + pc(5, 0, bld(8.2, .5, 1.4, 1.5, 2.4, A, 'g5', 'g6'))
  + pc(1, 0, library) + pc(4, 3, itree(3.3, 3.6, .9, 2) + itree(4.7, 3.5, .8, 1)) + pc(0, 0, flat('hi', 3, 3.6, 2.2, 2.3) + flat('g1', 3.15, 3.75, 1.9, 2) + disc(4.1, 4.75, 0, .78, .2)) + pc(0, 1, disc(4.05, 4.7, .24, .78, .2)) + pc(0, 2, disc(4.12, 4.76, .48, .78, .2))
  + pc(3, 1, plots) + pc(3, 2, TR.map(([x, y]) => isprout(x, y)).join('')) + pc(4, 0, TR.slice(0, 4).map(([x, y]) => itree(x, y, .8, 2)).join('')) + pc(4, 1, TR.slice(4, 8).map(([x, y]) => itree(x, y, .8, 3)).join('')) + pc(4, 2, TR.slice(8).map(([x, y]) => itree(x, y, .8, 2)).join(''))
  + pc(5, 1, bld(.5, 7.4, 1.8, 2, 2.8, D, 'g2', 'g3')) + pc(2, 0, istall(2.9, 7.3, 'g5') + istall(4.1, 7.3, 'g4')) + pc(2, 1, istall(2.9, 8.6, 'g4') + istall(4.1, 8.6, 'g5')) + pc(5, 2, bld(6.5, 7.4, 1.4, 1.2, 1.3, A, 'g5', 'g6')) + pc(6, 3, bld(8.2, 7.4, 1.3, 1.2, 1.9, B, 'g6', 'g7')) + pc(4, 4, itree(6.7, 9.3, .9, 2) + itree(7.9, 9.3, 1, 3) + itree(9.1, 9.2, .85, 1)) + `</g></svg></div>`;

/** كل شكل في قالب لحاله، فما ينحط في الصفحة إلا المختار */
export const ART = [river, zoom, planet, paper, iso];
