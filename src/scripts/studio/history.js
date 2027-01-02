// «نسخ الصفحة»: وش تغيّر في كل مرة انتشرت فيها، ويرجع لأي وحدة، أو لأصل الصفحة قبل أي تعديل.
import { S, api, h, sheet, toast, addButton, refresh, nameOf, asDay, why, canPage, mineDrafts, closeSheet } from './core.js';
import { reverted, toLead } from './edit.js';
import { tell } from './names.js';

const day = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
/** «اليوم 4:20 م»، «أمس…»، «19 نوفمبر…» */
export function when(iso) { const d = new Date(iso), n = Math.round((day(new Date()) - day(d)) / 864e5), t = d.toLocaleTimeString('ar-u-nu-latn', { hour: 'numeric', minute: '2-digit' }), p = (x) => String(x).padStart(2, '0'); return `${n <= 0 ? 'اليوم' : n === 1 ? 'أمس' : asDay(`${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`)} ${t}`; }
const who = (id) => (id === S.me.id ? 'منك' : `من ${S.members.find((m) => m.id === id)?.name ?? 'واحد من قسمك'}`);
const lines = (es, n = 4) => { const all = [...new Set(es.map((e) => tell(e, true).now))], rest = all.length - n; return h('ul', { class: 'st-what' }, all.slice(0, n).map((t) => h('li', { text: t })), rest > 0 ? h('li', { class: 'm', text: rest === 1 ? 'وشي ثاني' : `و${rest} غيرها` }) : ''); };

async function history() {
  const page = S.page, wrap = h('div', { class: 'st-hist' }, h('p', { text: 'لحظة…' })); sheet({ title: `نسخ «${nameOf(page)}»`, body: wrap });
  let rows; try { rows = await api('history?page=' + encodeURIComponent(page)); } catch (e) { return wrap.replaceChildren(h('p', { text: why(e) })); }
  if (!rows.length) return wrap.replaceChildren(h('p', { text: 'ما انتشر فيها شي من هنا للحين، فهي على أصلها.' }));
  const btn = (label, upto, title) => h('button', { type: 'button', class: 'st-chip', onclick: () => sure(page, upto, title) }, h('span', { text: label }));
  wrap.replaceChildren(h('ul', { class: 'st-list' }, rows.map((r, i) => h('li', {}, h('div', { class: 'tx' }, h('b', { text: i ? when(r.at) : `الحين، من ${when(r.at)}` }), h('small', { text: who(r.by) }), lines(r.edits ?? [])), i ? btn('ارجع لها', r.batch, `ترجع الصفحة مثل ما كانت ${when(r.at)}؟`) : '')),
    h('li', {}, h('div', { class: 'tx' }, h('b', { text: 'أصل الصفحة' }), h('small', { text: 'قبل أي تعديل من هنا' })), btn('رجّع الصفحة لأصلها', '', 'ترجع الصفحة لأصلها؟'))));
}
/** يسأل أول، ويقول وش بيتغيّر بالضبط */
async function sure(page, upto, title) {
  let dry; try { dry = await api('revert', { page, upto, dry: true }); } catch (e) { return toast(e.status === 404 ? 'هي كذا الحين، ما فيه شي يرجع.' : why(e)); }
  if (!dry.edits.length) return toast('هي كذا الحين، ما فيه شي يرجع.'); const left = mineDrafts().filter((d) => d.page === page).length;
  sheet({ title, over: true, body: [h('p', { text: toLead() ? 'طلبك يروح لقائدك، وإذا وافق ترجع.' : 'ترجع عند الزوار خلال 10 دقايق تقريبًا. ولو ندمت تلقى اللي قبلها هنا.' }), h('div', { class: 'st-note' }, h('small', { text: 'اللي بيتغيّر' }), lines(dry.edits, 8)), left ? h('small', { text: 'شغلك اللي ما نشرته يبقى معك.' }) : ''], actions: [
    { label: toLead() ? 'اطلبها من قائدك' : 'رجّعها', kind: 'main', run: async () => { const j = await api('revert', { page, upto }); await refresh(); closeSheet(); reverted(j); } }, { label: 'خلها' }] });
}

export function start() { addButton('more', { id: 'history', group: 'page', label: 'نسخ الصفحة', hint: 'وش تغيّر فيها، وترجع لأي وحدة', order: 60, when: () => canPage(S.dept, S.page), run: history }); }
