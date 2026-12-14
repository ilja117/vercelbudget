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
    else if (x.cats && x.cats[cat] != null) s += Number(x.cats[cat]) || 0;
  }
  return Math.round(s * 100) / 100;
}

const money = (v, cur) => Math.round(v).toLocaleString('uk-UA') + ' ' + cur;

// Попередження для нової витрати rec: null — якщо ліміту немає, місяць не поточний або ще менше 80%
export function limitAlert(settings, expenses, rec, today) {
  const s = settings || {}, cat = rec && rec.category, lim = Number(((s.categoryLimits || {})[cat]));
  if (!cat || !(lim > 0) || !rec || rec.kind === 'savings' || !(Number(rec.amount) > 0)) return null;
  const D = startDay(s), date = String(rec.date || '').slice(0, 10), p = periodOf(date, D);
  if (!(today >= p.from && today <= p.to)) return null; // лише поточний місяць
  const spent = spentOn(expenses, cat, p.from, p.to), cur = s.currency || '₴';
  const level = spent > lim ? 'over' : spent >= lim * 0.8 ? 'near' : null;
  if (!level) return null;
  const t = p.to, till = Number(t.slice(8, 10)) + ' ' + MON[Number(t.slice(5, 7)) - 1], name = String(cat).slice(0, 40);
  const msg = level === 'over'
    ? { title: 'Ліміт перевищено', body: `${name}: ${money(spent, cur)} з ${money(lim, cur)} — понад ліміт на ${money(spent - lim, cur)}`, url: './?tab=dashboard' }
    : { title: 'Ліміт майже вичерпано', body: `${name}: витрачено ${money(spent, cur)} з ${money(lim, cur)} — лишилось ${money(lim - spent, cur)} до ${till}`, url: './?tab=dashboard' };
  return { level, cat, spent, lim, key: p.from + '_' + String(cat).replace(/[.#$\/\[\]]/g, '_'), msg };
}

// Пристрій хоче попередження про ліміти: так, якщо не вимкнено (limits === false)
export const wantsLimits = sub => !!(sub && sub.subscription && (sub.owner === 'p1' || sub.owner === 'p2') && sub.limits !== false);
