// رموز شكل «الأبواب» البارزة. كل رمز طبقات فوق بعض، وكل طبقة لها نوع إضاءة:
// up بارز بحواف واضحة، dome كروي ناعم، thin بروز خفيف للتفاصيل الدقيقة، in محفور للداخل.
// الإضاءة نفسها فلاتر SVG في src/components/ReliefDefs.astro، وألوانها من متغيرات الهوية. اللوحة 200×200.
type Layer = ['up' | 'dome' | 'thin' | 'in', string];
const tube = (d: string, w = 15) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const cut = (d: string, w = 15, dash = '') => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
const sol = (d: string, r = 5) => `<path d="${d}" fill="currentColor" stroke="currentColor" stroke-width="${r}" stroke-linejoin="round"/>`;
const c = (x: number, y: number, r: number) => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor"/>`;
const ring = (x: number, y: number, r: number, w: number) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="currentColor" stroke-width="${w}"/>`;
const r = (x: number, y: number, w: number, h: number, q = 8, t = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q}" fill="currentColor"${t ? ` transform="${t}"` : ''}/>`;
const disc: Layer = ['in', c(100, 100, 92)];
const grid = (xs: number[], ys: number[], q: number) => ys.flatMap((y) => xs.map((x) => c(x, y, q))).join('');

export const RELIEF: Record<string, Layer[]> = {
  mark: [disc, ['up', tube('M36 142 74 88 98 126 134 72 146 92 160 60', 17)], ['up', sol('M142 56 172 36 174 74Z', 6)]],
  badge: [['up', tube('M62 14 100 66 138 14', 11)], ['up', r(38, 62, 124, 122, 14)], ['in', r(84, 74, 32, 9, 4.5)], ['dome', c(100, 114, 17)], ['dome', sol('M70 164c0-17 13-26 30-26s30 9 30 26Z', 4)]],
  steps: [['up', sol('M22 176V138H68V102H114V66H160V176Z', 8)], ['dome', c(137, 38, 21)]],
  talk: [['up', sol('M28 32H128a10 10 0 0 1 10 10V92a10 10 0 0 1-10 10H70L46 126V102H28a10 10 0 0 1-10-10V42A10 10 0 0 1 28 32Z', 4)], ['up', sol('M84 84H172a10 10 0 0 1 10 10V138a10 10 0 0 1-10 10H160V172L136 148H84a10 10 0 0 1-10-10V94A10 10 0 0 1 84 84Z', 4)], ['in', c(104, 116, 8) + c(128, 116, 8) + c(152, 116, 8)]],
  compass: [['up', c(100, 100, 90)], ['in', c(100, 100, 72)], ['up', `<g transform="rotate(38 100 100)">${sol('M100 38 118 100 100 162 82 100Z', 5)}</g>`], ['dome', c(100, 100, 12)], ['thin', c(100, 19, 4.5) + c(181, 100, 4.5) + c(100, 181, 4.5) + c(19, 100, 4.5)]],
  abacus: [['thin', cut('M30 62H170M30 100H170M30 138H170', 5)], ['up', `<rect x="22" y="24" width="156" height="152" rx="12" fill="none" stroke="currentColor" stroke-width="14"/>`], ['dome', [[48, 62], [72, 62], [148, 62], [48, 100], [124, 100], [148, 100], [48, 138], [72, 138], [96, 138]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="11" ry="16" fill="currentColor"/>`).join('')]],
  percent: [['up', tube('M54 158 146 42', 22)], ['up', ring(56, 60, 25, 19)], ['up', ring(144, 140, 25, 19)]],
  bag: [['up', tube('M72 66V48a10 10 0 0 1 10-10h36a10 10 0 0 1 10 10V66', 13)], ['up', r(20, 62, 160, 112, 16)], ['in', r(20, 108, 160, 7, 2)], ['dome', r(84, 98, 32, 28, 9)]],
  rawshan: [['up', sol('M34 176V90A66 66 0 0 1 166 90V176Z', 10)], ['in', sol('M54 160V92A46 46 0 0 1 146 92V160Z', 2)], ['thin', cut('M100 48V160M54 92H146M54 126H146', 8) + cut('M54 126 77 92 100 126 123 92 146 126M54 126 77 160 100 126 123 160 146 126', 5)], ['up', r(18, 164, 164, 20, 7)]],
  bolt: [disc, ['up', sol('M116 22 54 110H92L80 178 148 86H108Z', 10)]],
  paper: [['up', r(54, 20, 118, 150, 9, 'rotate(5 113 95)')], ['up', r(32, 26, 122, 154, 9)], ['in', r(48, 44, 90, 14, 4) + r(48, 134, 90, 8, 4) + r(48, 152, 58, 8, 4)], ['thin', r(50, 100, 14, 20, 3) + r(72, 90, 14, 30, 3) + r(94, 96, 14, 24, 3) + r(116, 74, 14, 46, 3)]],
  ask: [['up', tube('M140 72A41 41 0 1 0 78 107C93 116 99 122 99 138', 24)], ['dome', c(99, 175, 16)]],
  scales: [['up', tube('M100 34V162M62 170H138', 13)], ['thin', cut('M44 58 20 118M44 58 68 118M156 58 132 118M156 58 180 118', 4)], ['up', tube('M40 56C70 56 78 46 100 46S130 56 160 56', 12)], ['dome', sol('M14 118H74C72 140 58 148 44 148S16 140 14 118Z', 3) + sol('M126 118H186C184 140 170 148 156 148S128 140 126 118Z', 3)], ['dome', c(100, 34, 13)]],
  ripple: [['up', ring(100, 100, 84, 12)], ['up', ring(100, 100, 54, 13)], ['dome', c(100, 100, 27)]],
  star: [['up', r(40, 40, 120, 120, 5) + r(40, 40, 120, 120, 5, 'rotate(45 100 100)')], ['in', r(60, 60, 80, 80, 3) + r(60, 60, 80, 80, 3, 'rotate(45 100 100)')], ['dome', c(100, 100, 25)]],
  rings: [['up', ring(70, 76, 44, 16)], ['up', ring(130, 76, 44, 16)], ['up', ring(100, 128, 44, 16)]],
  book: [['up', sol('M100 62C82 46 50 42 20 48V152C50 146 82 150 100 164Z', 6)], ['up', sol('M100 62C118 46 150 42 180 48V152C150 146 118 150 100 164Z', 6)], ['in', cut('M38 74C56 71 70 73 84 80M38 98C56 95 70 97 84 104M38 122C56 119 70 121 84 128M162 74C144 71 130 73 116 80M162 98C144 95 130 97 116 104M162 122C144 119 130 121 116 128', 7)]],
  cap: [['up', sol('M50 98V142C50 162 150 162 150 142V98Z', 6)], ['up', sol('M100 36 188 82 100 128 12 82Z', 8)], ['thin', tube('M100 82 164 96V136', 7)], ['dome', c(164, 146, 12)]],
  medal: [['up', sol('M62 104 46 184 76 166 92 188 104 112Z', 5) + sol('M138 104 154 184 124 166 108 188 96 112Z', 5)], ['up', c(100, 78, 62)], ['in', c(100, 78, 44)], ['up', sol('M100 48 109 68 131 70 114 85 119 106 100 95 81 106 86 85 69 70 91 68Z', 4)]],
  people: [['dome', c(42, 84, 20) + sol('M14 162C14 132 26 118 42 118S70 132 70 162Z', 4) + c(158, 84, 20) + sol('M130 162C130 132 142 118 158 118S186 132 186 162Z', 4)], ['dome', c(100, 62, 28)], ['dome', sol('M54 170C54 126 74 108 100 108S146 126 146 170Z', 5)]],
  cal: [['up', r(24, 36, 152, 144, 14)], ['in', r(40, 82, 120, 84, 6)], ['up', tube('M64 22V52M136 22V52', 14)], ['dome', grid([60, 87, 113, 140], [103, 124, 145], 7.5)]],
  frame: [['up', r(16, 34, 168, 134, 10)], ['in', r(34, 52, 132, 98, 3)], ['up', sol('M36 148 78 96 104 126 124 106 164 148Z', 4)], ['dome', c(134, 78, 13)]],
  horn: [['up', sol('M52 122 66 172H92L80 122Z', 5)], ['up', sol('M22 80H62L134 34V168L62 122H22Z', 9)], ['up', tube('M160 74C172 88 172 114 160 128', 13)]],
  key: [['up', tube('M88 88 162 162M128 128 148 108M150 150 170 130', 18)], ['up', ring(62, 62, 36, 21)]],
  mail: [['up', r(18, 42, 164, 118, 12)], ['in', cut('M20 152 76 100M180 152 124 100', 6)], ['up', sol('M22 48 100 116 178 48Z', 8)]],
  arch: [['up', cut('M46 176V102A54 54 0 0 1 154 102V176', 40, '31 4.6')], ['dome', c(100, 146, 17)]],
  house: [['up', r(42, 84, 116, 94, 6)], ['up', sol('M100 26 182 100H18Z', 9)], ['in', sol('M82 176V132A18 18 0 0 1 118 132V176Z', 2)]],
  lock: [['up', c(100, 100, 88)], ['in', c(100, 78, 25) + sol('M88 88 74 152H126L112 88Z', 4)]],
  chart: [['up', r(22, 118, 34, 58, 7) + r(64, 88, 34, 88, 7) + r(106, 104, 34, 72, 7) + r(148, 40, 34, 136, 7)]],
};
// رمز كل قسم، لرأس الصفحات والقائمة
export const SECTION: Record<string, string> = { '': 'mark', about: 'house', team: 'people', alumni: 'cap', experts: 'medal', events: 'cal', albums: 'frame', behind: 'frame', news: 'horn', knowledge: 'book', newsletter: 'paper', membership: 'key', story: 'arch', quiz: 'ask', contact: 'mail', requests: 'badge', '404': 'lock' };
export const symOf = (path: string) => SECTION[path.replace(/^\/+|\/+$/g, '').replace(/\.html$/, '').replace(/^index$/, '').split('/')[0]] ?? 'mark';
