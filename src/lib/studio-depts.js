// أقسام النادي وصفحات كل قسم. يقرأها الخادم (worker/studio.js) وصفحة الشغل والسكربتات، فالصلاحية مكتوبة في مكان واحد.
// pages: أسماء الصفحات بلا .html (index للرئيسية). under: كل ما تحت المجلد. files: مجلدات المحتوى في src/content.
// الألبومات و«بدون رتوش» والصور عند الأنشطة والفعاليات، مع البراء (الاجتماع 31 ديسمبر، وعبدالرحمن 2 يناير 2027).
// all: عبدالرحمن وربى، لهم كل الصفحات، ومعها الصفحات التي ما لها قسم.
export const DEPTS = {
  events: { name: 'الأنشطة والفعاليات', pages: ['events', 'news', 'albums', 'behind'], under: ['events/'], files: ['events/', 'news/', 'photos/', 'programs/'] },
  hr: { name: 'الموارد البشرية', pages: ['about', 'story', 'team', 'membership'], under: [], files: ['about/', 'team/', 'members/', 'membership/', 'honors/'] },
  research: { name: 'الأبحاث', pages: ['knowledge', 'newsletter'], under: ['knowledge/', 'newsletter/'], files: ['articles/', 'newsletter/'] },
  pr: { name: 'العلاقات العامة', pages: ['contact', 'experts', 'alumni'], under: [], files: ['boards/', 'partners/'] },
  all: { name: 'الموقع كامل', pages: ['index', 'quiz'], under: [], files: ['site/', 'announcements/', 'record/', 'quiz/', 'quotes/'] },
};
// صفحات النظام ما يعدّلها أحد من هنا
export const SYSTEM = ['404', 'requests', 'certificates', 'verify', 'studio', 'look'];

// خانات داخل ملف قسم، وصاحبها قسم ثاني: نصوص صفحة التواصل محفوظة في about، وحسابات النادي في site
const PATHS = [['about/index.yaml', /^partner/, 'pr'], ['site/index.yaml', /^social\b/, 'pr']];

const KEYS = Object.keys(DEPTS).filter((k) => k !== 'all');
/** قسم الصفحة، أو null لصفحة نظام أو اسم غير صالح */
export function deptOfPage(page) {
  if (typeof page !== 'string' || !/^[a-z0-9][a-z0-9/-]{0,80}$/.test(page) || SYSTEM.includes(page) || page.startsWith('en/') || page === 'en') return null;
  return KEYS.find((k) => DEPTS[k].pages.includes(page) || DEPTS[k].under.some((u) => page.startsWith(u))) ?? 'all';
}
/** قسم ملف المحتوى (events/x.yaml) والخانة داخله، أو null لملف برّا القائمة */
export function deptOfFile(file, path = '') {
  if (typeof file !== 'string' || !/^[a-z]+\/[A-Za-z0-9._-]{1,80}\.yaml$/.test(file) || file.includes('..')) return null;
  const own = PATHS.find(([f, re]) => f === file && re.test(path)); if (own) return own[2];
  return Object.keys(DEPTS).find((k) => DEPTS[k].files.some((f) => file.startsWith(f))) ?? null;
}
export const canPage = (dept, page) => { const d = deptOfPage(page); return d !== null && (dept === 'all' || d === dept); };
export const canFile = (dept, file, path = '') => { const d = deptOfFile(file, path); return d !== null && (dept === 'all' || d === dept); };
