// أدوات مشتركة لصفحة الشغل: قراية ملفات المحتوى، وشروط كل خانة من src/content.config.ts، وقائمة صفحات الموقع.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { fromPath } from '../src/lib/studio-aid.js';
import { hiddenKeys } from '../src/lib/studio-hidden.js';

export const CONTENT = 'src/content';
export const PAGES_JSON = `${CONTENT}/studio/pages.json`;
export const readPages = () => (existsSync(PAGES_JSON) ? JSON.parse(readFileSync(PAGES_JSON, 'utf8')) : {});
/** كل ملفات المحتوى الظاهرة: { 'events/x.yaml': بياناته }. all: ومعها المشال من صفحة الشغل */
export function loadContent(all = false, dir = CONTENT) {
  const out = {}, off = all ? new Set() : hiddenKeys();
  for (const d of readdirSync(dir, { withFileTypes: true })) if (d.isDirectory() && d.name !== 'studio') for (const f of readdirSync(join(dir, d.name))) if (/^[^_].*\.yaml$/.test(f) && !off.has(`${d.name}/${f.slice(0, -5)}`)) out[`${d.name}/${f}`] = parse(readFileSync(join(dir, d.name, f), 'utf8')) ?? {};
  return out;
}
/** يمشي على كل قيمة: (المسار كمصفوفة، القيمة) */
export function eachValue(v, fn, path = []) {
  if (Array.isArray(v)) v.forEach((x, i) => eachValue(x, fn, [...path, i]));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) eachValue(x, fn, [...path, k]);
  else if (v !== null && v !== undefined) fn(path, v);
}
// خانات ما يعدّلها أحد من صفحة الشغل: كلمة ولي العهد (AGENTS.md، قاعدة 9)، وما يغيّر عمل الموقع لا كلامه، وما ينكتب داخل خاصية (ثغرة التظليل)
export const FIXED = (file, path) => (file === 'about/index.yaml' && /^leader\b/.test(path)) || /(^|\.)(storyMarks|storyPhotos|code|group|order|feature|low|consent|showName|hide)(\[|\.|$)/.test(path) || (file.startsWith('site/') && /^(stats|preview|certificatesOpen)\b/.test(path)) || (file.startsWith('quiz/') && /\.(points|to)$/.test(path)) || /(^|\.)(pdf|cv|clip|shareImage)$/.test(path);
export const isImage = (path) => /(^|\.)(image|wide|photo|logo)$/.test(path);

/** أسماء كل صفحات الموقع بلا .html، من ملفات المصدر (قبل البناء وبعده نفسها) */
export function sitePages(content = loadContent()) {
  const ids = (d) => Object.keys(content).filter((f) => f.startsWith(d + '/')).map((f) => f.slice(d.length + 1, -5));
  const top = readdirSync('src/pages').filter((f) => f.endsWith('.astro')).map((f) => f.slice(0, -6));
  return new Set([...top, 'knowledge', 'newsletter', ...ids('events').map((i) => `events/${i}`), ...ids('articles').map((i) => `knowledge/${i}`), ...Object.entries(content).filter(([f]) => f.startsWith('newsletter/')).map(([, d]) => `newsletter/${d.issue}`)]);
}

// شروط الخانات نفسها اللي يوقف عليها البناء: content.config.ts ينقرأ بلا Astro، ومنه limits للمتصفح وفحص كل ملف قبل حفظه
let kept;
export async function schemas() {
  if (kept) return kept;
  const { rolldown } = await import('rolldown');
  const stub = { name: 'stub', resolveId: (id) => (id === 'astro:content' || id === 'astro/loaders' ? '\0' + id : null), load: (id) => (id === '\0astro:content' ? 'export const defineCollection = (c) => c; export const getCollection = 0, getEntry = 0;' : id === '\0astro/loaders' ? 'export const glob = () => 0;' : null) };
  const b = await rolldown({ input: 'src/content.config.ts', plugins: [stub], platform: 'node', external: [/^node:/, 'astro/zod', 'js-yaml'], logLevel: 'silent' });
  const { output } = await b.generate({ format: 'esm', codeSplitting: false });
  // astro/zod ينقرأ من مكان المشروع: الكود المجمّع يشتغل من الذاكرة بلا ملف
  const code = output[0].code.replace(/(from\s*|import\s*)["'](astro\/zod|js-yaml)["']/g, (_, a, m) => a + JSON.stringify(import.meta.resolve(m)));
  return (kept = (await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'))).collections);
}
/** { news: { title: [min, max, 'text', مطلوبة؟] } }، ومسار العناصر بأقواس فاضية: faq[].q */
export async function limits() {
  const { z } = await import('astro/zod'), out = {};
  for (const [name, c] of Object.entries(await schemas())) {
    const at = (out[name] = {});
    const go = (s, path, req) => {
      if (!s) return;
      if (s.anyOf) { const l = s.anyOf.filter((x) => x.type !== 'null'); return go(l.find((x) => x.type === 'string') ?? l[0], path, req && l.length === s.anyOf.length); }
      if (s.type === 'object') for (const [k, x] of Object.entries(s.properties ?? {})) go(x, path ? `${path}.${k}` : k, (s.required ?? []).includes(k));
      else if (s.type === 'array') go(s.items, `${path}[]`, true);
      else if (path) at[path] = [s.minLength ?? s.minimum ?? 0, s.maxLength ?? s.maximum ?? null, s['x-date'] ? 'date' : s.format === 'uri' ? 'url' : s.enum ? 'select' : s.type === 'boolean' ? 'bool' : s.type === 'integer' || s.type === 'number' ? 'number' : 'text', req ? 1 : 0, ...(s.enum ? [s.enum] : [])].map((x) => (x === -9007199254740991 ? 0 : x === 9007199254740991 ? null : x));
    };
    go(z.toJSONSchema(c.schema, { io: 'input', unrepresentable: 'any', override: ({ zodSchema, jsonSchema }) => { if (zodSchema._zod.def.type === 'date') { jsonSchema.type = 'string'; jsonSchema['x-date'] = true; } } }), '', true);
  }
  return out;
}
export const limitKey = (path) => fromPath(path).replace(/\[\d+\]/g, '[]');
