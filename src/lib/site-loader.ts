// يقرأ إعدادات الموقع، ويحسب «أرقام النادي» اللي مصدرها سجل الحضور (from في src/content/site/index.yaml) بدل ما تنكتب باليد.
// بلا ذاكرة بين مرات البناء: لو تغيّر السجل وحده تتغيّر الأرقام معه.
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import type { Loader } from 'astro/loaders';
import yaml from 'js-yaml';
import { sumOf, type Counted } from './kinds';

const SITE = 'src/content/site/index.yaml', RECORD = 'src/content/record/index.yaml';
export const siteLoader: Loader = {
  name: 'site-settings',
  async load({ store, parseData, config, watcher }) {
    const file = (p: string) => fileURLToPath(new URL(p, config.root));
    const read = async (p: string) => yaml.load(await readFile(file(p), 'utf8')) as any;
    const run = async () => {
      const site = await read(SITE), meetings: Counted[] = (await read(RECORD)).meetings ?? [];
      const from: Record<string, number> = { meetings: meetings.length, attendance: sumOf(meetings) };
      const stats = (site.stats ?? []).map((s: any) => {
        if (!s.from || s.from === 'text') return s;
        if (!(s.from in from)) throw new Error(`${SITE}: مصدر الرقم «${s.from}» غير معروف`);
        return { ...s, value: from[s.from].toLocaleString('en-US') };
      });
      const data = await parseData({ id: 'index', data: { ...site, stats }, filePath: SITE });
      store.clear();
      store.set({ id: 'index', data });
    };
    await run();
    watcher?.add([file(SITE), file(RECORD)]);
    watcher?.on('change', (p) => { if (p === file(SITE) || p === file(RECORD)) run().catch((e) => console.error(e)); });
  },
};
