// v6.38: сповіщення партнеру про нову спільну витрату («Олена: 2 400 ₴ — Сільпо»)
import { dbUrl } from './firebase-server.mjs';
import { limitAlert, wantsLimits, decLimits } from './limits.mjs';
import { kyivToday } from './schedule.mjs';

const safeKey = id => String(id).replace(/[.#$\/\[\]%?\\\s]/g, '_').slice(0, 120); // «%2e», «\» — теж не в адресу

// Текст сповіщення; null — якщо запис не підходить
export function partnerMessage(settings, rec) {
  if (!rec || (rec.by !== 'p1' && rec.by !== 'p2') || !(Number(rec.amount) > 0)) return null;
  const s = settings || {}, cur = s.currency || '₴';
  const name = String((rec.by === 'p1' ? s.partner1 : s.partner2) || (rec.by === 'p1' ? 'Партнер 1' : 'Партнер 2')).slice(0, 40);
  const money = Math.round(Number(rec.amount)).toLocaleString('uk-UA') + ' ' + cur;
  const title = String(rec.title || '').trim().slice(0, 60), cat = String(rec.category || '').trim().slice(0, 40);
  const what = title && cat && title !== cat ? `${title} (${cat})` : (title || cat);
  return { title: 'Нова спільна витрата', body: `${name}: ${money}${what ? ' — ' + what : ''}`, url: './?tab=expenses' };
}

// v6.71: перекидання спільного ліміту — партнеру («Олена: 500 ₴ з «Кафе» → «Продукти»»); rec — запис limitMoves або відкладання в ціль (mby, cats)
export function moveMessage(settings, rec, kind) {
  const s = settings || {}, by = kind === 'e' ? rec && rec.mby : rec && rec.by;
  if (!rec || (by !== 'p1' && by !== 'p2') || !(Number(rec.amount) > 0)) return null;
  if (kind === 'm' && (rec.scope || 'shared') !== 'shared') return null;
  if (kind === 'e' && (rec.kind !== 'savings' || !rec.cats)) return null;
  const cur = s.currency || '₴', name = String((by === 'p1' ? s.partner1 : s.partner2) || (by === 'p1' ? 'Партнер 1' : 'Партнер 2')).slice(0, 40);
  const money = Math.round(Number(rec.amount)).toLocaleString('uk-UA') + ' ' + cur, q = v => '«' + String(v || '').slice(0, 40) + '»';
  const where = kind === 'e' ? 'у ціль ' + q(String(rec.title || '').replace(/^.* → /, '')) : rec.to === '__other' ? 'на інші витрати' : 'в ' + q(rec.to);
  const src = kind === 'e' ? Object.keys(decLimits(rec.cats))[0] : rec.from;
  return { title: 'Перекидання ліміту', body: `${name}: ${money} з ${q(src)} ${where}`, url: './?tab=dashboard', by };
}
// Пристрій хоче сповіщення про перекидання: так, якщо не вимкнено (moves === false) і це телефон партнера
export const wantsMoves = (sub, by) => !!(sub && sub.subscription && (sub.owner === 'p1' || sub.owner === 'p2') && sub.owner !== by && sub.moves !== false);

// Поріг пристрою: null/не число — не сповіщати, 0 — усі, інакше від суми
export function wants(sub, rec) {
  if (!sub || !sub.subscription || sub.owner === rec.by) return false;
  const m = sub.partnerMin;
  if (m === null || m === undefined || m === '' || !Number.isFinite(Number(m))) return false;
  return Number(rec.amount) >= Number(m);
}

export async function runNotify(ids, { fetchImpl = fetch, push, pids, mids } = {}) {
  const list = [...new Set((Array.isArray(ids) ? ids : []).map(String))].slice(0, 3);
  const plist = [...new Set((Array.isArray(pids) ? pids : []).map(String))].slice(0, 3);
  const mlist = [...new Set((Array.isArray(mids) ? mids : []).map(String))].filter(x => /^[me]:/.test(x)).slice(0, 3);
  if (!list.length && !plist.length && !mlist.length) return { sent: 0 };
  const get = async path => { const r = await fetchImpl(await dbUrl(path, fetchImpl)); return r.ok ? r.json() : null; };
  const [settings, subs] = await Promise.all([get('shared_budget_data/settings'), get('push_subs')]);
  let sent = 0, all = null, moves;
  const send = async (key, s, msg) => {
    try { await push.sendNotification(s.subscription, JSON.stringify(msg)); sent++; }
    catch (e) { if (e && (e.statusCode === 404 || e.statusCode === 410)) await fetchImpl(await dbUrl('push_subs/' + key, fetchImpl), { method: 'DELETE' }); }
  };
  for (const id of list) {
    const k = safeKey(id);
    const [rec, done] = await Promise.all([get('shared_budget_data/expenses/' + k), get('notify_sent/' + k)]);
    if (done) continue;
    const msg = partnerMessage(settings, rec);
    if (!msg) continue;
    await fetchImpl(await dbUrl('notify_sent/' + k, fetchImpl), { method: 'PUT', body: JSON.stringify(Date.now()) });
    for (const [key, s] of Object.entries(subs || {})) if (wants(s, rec)) await send(key, s, msg);
    // v6.63: ліміт категорії — 80% і понад ліміт, кожне один раз за місяць (limit_sent/<початок місяця>_<категорія> = 'near'|'over')
    if (!(Number(decLimits((settings || {}).categoryLimits)[rec.category]) > 0)) continue;
    if (!all) { const ex = await get('shared_budget_data/expenses'); all = Object.values(ex || {}); }
    if (moves === undefined) moves = (await get('shared_budget_data/limitMoves')) || {}; // v6.70: ліміт з перекиданнями, як на екрані
    const a = limitAlert(settings, all, rec, kyivToday(), { moves });
    if (!a) continue;
    const was = await get('limit_sent/' + a.key);
    if (was === a.level || was === 'over') continue;
    await fetchImpl(await dbUrl('limit_sent/' + a.key, fetchImpl), { method: 'PUT', body: JSON.stringify(a.level) });
    for (const [key, s] of Object.entries(subs || {})) if (wantsLimits(s)) await send(key, s, a.msg);
  }
  // v6.64: особисті ліміти («Моє») — лише власнику; повтори — limit_sent/<власник>_<початок періоду>_<категорія>
  let pall = null;
  for (const id of plist) {
    const k = safeKey(id), rec = await get('shared_budget_data/personalExpenses/' + k);
    if (!rec || (rec.owner !== 'p1' && rec.owner !== 'p2')) continue;
    const limits = decLimits(await get('shared_budget_data/personalCategoryLimits/' + rec.owner));
    if (!(Number(limits[rec.category]) > 0)) continue;
    if (!pall) { const ex = await get('shared_budget_data/personalExpenses'); pall = Object.values(ex || {}); }
    if (moves === undefined) moves = (await get('shared_budget_data/limitMoves')) || {};
    const a = limitAlert(settings, pall.filter(x => x && x.owner === rec.owner), rec, kyivToday(), { limits, owner: rec.owner, range: ((settings || {}).personalRange || {})[rec.owner], moves });
    if (!a) continue;
    const was = await get('limit_sent/' + a.key);
    if (was === a.level || was === 'over') continue;
    await fetchImpl(await dbUrl('limit_sent/' + a.key, fetchImpl), { method: 'PUT', body: JSON.stringify(a.level) });
    for (const [key, s] of Object.entries(subs || {})) if (wantsLimits(s, rec.owner)) await send(key, s, a.msg);
  }
  // v6.71: перекидання спільних лімітів — партнеру, кожне один раз (notify_sent/mv_<id>)
  for (const mid of mlist) {
    const kind = mid[0], k = safeKey(mid.slice(2));
    const [rec, done] = await Promise.all([get('shared_budget_data/' + (kind === 'm' ? 'limitMoves/' : 'expenses/') + k), get('notify_sent/mv_' + k)]);
    if (done) continue;
    const msg = moveMessage(settings, rec, kind);
    if (!msg) continue;
    await fetchImpl(await dbUrl('notify_sent/mv_' + k, fetchImpl), { method: 'PUT', body: JSON.stringify(Date.now()) });
    const { by, ...m } = msg;
    for (const [key, s] of Object.entries(subs || {})) if (wantsMoves(s, by)) await send(key, s, m);
  }
  return { sent };
}
