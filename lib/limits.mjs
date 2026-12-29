// v6.63: попередження про ліміт категорії після нової спільної витрати («Продукти: лишилось 800 ₴ до 5 січня»).
// Підрахунок — як на екрані (calc.js: limitSpentMap, monthKeyOf/monthFrom/monthEnd) за місяць бюджету від settings.monthStartDay.

const MON = ['січня', 'лютого', 'березня', 'квітня', 'травня', 'червня', 'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'];
const pad = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());

export function startDay(settings) {
  const v = settings && settings.monthStartDay, d = v == null || v === '' ? 6 : Math.round(Number(v));
  return d >= 2 && d <= 28 ? d : 1;
}

// Межі місяця бюджету, до якого належить дата
export function periodOf(date, D) {
  const y = Number(date.slice(0, 4)), m = Number(date.slice(5, 7)) - 1, day = Number(date.slice(8, 10));
  const sm = D === 1 || day >= D ? m : m - 1;
  return { from: iso(new Date(y, sm, D === 1 ? 1 : D, 12)), to: iso(new Date(y, sm + 1, D === 1 ? 0 : D - 1, 12)) };
}

// Витрачено на категорію — як limitSpentMap у calc.js (відкладене з розкладкою cats теж іде в ліміти)
export function spentOn(expenses, cat, from, to) {
  let s = 0;
  for (const x of expenses || []) {
    const d = String((x && x.date) || '').slice(0, 10);
    if (!x || d < from || d > to) continue;
    if (x.kind !== 'savings') { if (x.category === cat) s += Number(x.amount) || 0; }
    else if (x.cats) s += Number(decLimits(x.cats)[cat]) || 0;
  }
  return Math.round(s * 100) / 100;
}

// Назви категорій у базі закодовані (sync.js encKey: «Кафе/ресторани» → «Кафе%2Fресторани»)
const decKey = k => String(k).replace(/%([0-9A-F]{2})/g, (m, h) => String.fromCharCode(parseInt(h, 16)));
export const decLimits = o => { const r = {}; Object.keys(o || {}).forEach(k => { r[decKey(k)] = o[k]; }); return r; };

const money = (v, cur) => Math.round(v).toLocaleString('uk-UA') + ' ' + cur;

// v6.70: ліміт з перекиданнями (як calc.js limitsFor): + перекинуте сюди − перекинуте звідси за [from, to];
// перекидання з ліміту, якого вже немає, не рахується; scope — 'shared' | 'p1' | 'p2'
// v6.80: не більше, ніж у ліміті-джерелі є на той момент; mul — «Свій період», buffer — «Непередбачене»
export function moveDelta(moves, scope, cat, from, to, limits, mul = 1, buffer = 0) {
  const lim = {}; let other = Number(buffer) || 0;
  for (const c of Object.keys(limits || {})) if (Number(limits[c]) > 0) lim[c] = Math.round(Number(limits[c]) * mul);
  const start = lim[cat] || 0, sorted = Object.values(moves || {}).filter(Boolean).sort((a, b) => String(a.date).localeCompare(b.date) || String(a.id).localeCompare(String(b.id)));
  for (const m of sorted) {
    const date = String((m && m.date) || '').slice(0, 10), want = Number(m && m.amount) || 0;
    if (!m || (m.scope || 'shared') !== scope || date < from || date > to || !(want > 0)) continue;
    if (m.from !== '__other' && !(m.from in lim)) continue;
    const a = Math.min(want, Math.max(0, m.from === '__other' ? other : lim[m.from]));
    if (m.from === '__other') other -= a; else lim[m.from] -= a;
    if (m.to !== '__other' && m.to in lim) lim[m.to] += a; else other += a;
  }
  return Math.round(((lim[cat] || 0) - start) * 100) / 100;
}

// Попередження для нової витрати rec: null — якщо ліміту немає, місяць не поточний або ще менше 80%
// opt (v6.64, особисті): { limits, range: settings.personalRange[k], owner } — інакше спільні settings.categoryLimits
export function limitAlert(settings, expenses, rec, today, opt) {
  const s = settings || {}, o = opt || {}, cat = rec && rec.category;
  let mul = 1, lim = Number(((o.limits || decLimits(s.categoryLimits))[cat]));
  if (!cat || !(lim > 0) || !rec || rec.kind === 'savings' || !(Number(rec.amount) > 0)) return null;
  const D = startDay(s), date = String(rec.date || '').slice(0, 10), r = o.range;
  let p = periodOf(date, D);
  if (r && r.on && r.from && !(r.to && r.to < r.from)) {
    // «Свій період» у «Моє»: ліміт × кількість місяців у ньому (як personal.js limMul)
    p = { from: r.from, to: r.to || '9999-12-31' };
    const days = (Date.parse((r.to || today) + 'T12:00:00Z') - Date.parse(r.from + 'T12:00:00Z')) / 864e5;
    mul = Math.max(1, Math.round(days / 30.44)); lim *= mul;
  }
  if (!(today >= p.from && today <= p.to) || !(date >= p.from && date <= p.to)) return null; // лише поточний період
  if (o.moves) lim = Math.max(0, Math.round(lim) + moveDelta(o.moves, o.owner || 'shared', cat, p.from, p.to, o.limits || decLimits(s.categoryLimits), mul, o.owner ? 0 : s.bufferLimit));
  const spent = spentOn(expenses, cat, p.from, p.to), cur = s.currency || '₴';
  const level = spent > lim ? 'over' : spent >= lim * 0.8 ? 'near' : null;
  if (!level) return null;
  const t = p.to, till = t === '9999-12-31' ? '' : ' до ' + Number(t.slice(8, 10)) + ' ' + MON[Number(t.slice(5, 7)) - 1], name = String(cat).slice(0, 40);
  const own = o.owner ? 'Особистий ліміт' : 'Ліміт', url = o.owner ? './?tab=' + o.owner : './?tab=dashboard';
  const msg = level === 'over'
    ? { title: own + ' перевищено', body: `${name}: ${money(spent, cur)} з ${money(lim, cur)} — понад ліміт на ${money(spent - lim, cur)}`, url }
    : { title: own + ' майже вичерпано', body: `${name}: витрачено ${money(spent, cur)} з ${money(lim, cur)} — лишилось ${money(lim - spent, cur)}${till}`, url };
  return { level, cat, spent, lim, key: (o.owner ? o.owner + '_' : '') + p.from + '_' + String(cat).replace(/[.#$\/\[\]%?\\]/g, '_'), msg };
}

// Пристрій хоче попередження про ліміти: так, якщо не вимкнено (limits === false)
export const wantsLimits = (sub, owner) => !!(sub && sub.subscription && (sub.owner === 'p1' || sub.owner === 'p2') && sub.limits !== false && (!owner || sub.owner === owner));
