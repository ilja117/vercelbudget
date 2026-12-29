// Підрахунки UsBudget (v6.44.1): борг, картка, гроші на день, регулярні платежі, місяці, аналітика, ліміти.
// Звичайний скрипт: функції стають глобальними, як і раніше в index.html. Підключено перед головним скриптом index.html.
// Решту (state, monthStartDay, nameOf…) беруть із головного скрипта під час виклику. Тести завантажують файл через tests/calc.mjs.

// --- v4.3: модель внесків (чисті функції, перевіряються тестами) ---
const clampPct = v => { if (v === null || v === undefined || v === '') return 50; const n = Number(v); return isFinite(n) ? Math.min(100, Math.max(0, n)) : 50; };

// Скільки кожен фактично заплатив за спільне від дати старту. Витрати зі своєї картки рахуються на того, хто платив.
// Витрати зі спільної картки (і особисте, куплене з неї) лягають на того, чиї внески лежали на картці в момент покупки
// (гроші, що були на старті, — за частками). Гроші, що ще лежать на картці, боргу не створюють.
// Далі: мінус особисте з картки, плюс прямі перекази між партнерами
// v6.20: особисте, оплачене партнером зі своїх, — як позика: рахується як переказ від платника власнику
function v4Lent(st) {
  return (st.personalExpenses || []).filter(e => !e.fromCard && (e.paidBy === 'p1' || e.paidBy === 'p2') && e.paidBy !== e.owner).map(e => ({ date: e.date, paidOn: e.paidOn, from: e.paidBy, to: e.owner, amount: e.amount }));
}

// v6.43: витрату зі спільної картки ділимо за тим, чиї гроші лежали на картці в момент покупки (по черзі за датою).
// Новий внесок не змінює, хто заплатив за минулі покупки, — тож сам внесок борг не змінює.
// v6.57: частка партнера діє з дати — settings.pctFrom = { 'YYYY-MM-DD': частка p1, % }. Без неї — p1Pct на весь час (як раніше).
function pctAt(set, d) {
  const h = set && set.pctFrom, keys = h ? Object.keys(h).filter(k => h[k] !== null && h[k] !== undefined).sort() : [];
  if (!keys.length) return clampPct(set && set.p1Pct) / 100;
  let k = keys[0];
  keys.forEach(x => { if (x <= (d || '')) k = x; });
  return clampPct(h[k]) / 100;
}

function v4Balance(st) {
  const inRange = v4Includer(st), set = st.settings || {}, S = set.modelStart || '';
  const pct1 = clampPct(set.p1Pct) / 100, pctOn = d => { const v = pctAt(set, d); return { p1: v, p2: 1 - v }; };
  const put = { p1: 0, p2: 0 }, fair = { p1: 0, p2: 0 }, start = Math.max(0, Number(set.cardStart) || 0);
  const p0 = pctOn(S), pool = { p1: p0.p1 * start, p2: p0.p2 * start };
  const owe = (a, d) => { const p = pctOn(d); fair.p1 += a * p.p1; fair.p2 += a * p.p2; };
  const dOf = x => ((x.date || '') < S && (x.paidOn || '') >= S ? x.paidOn : (x.date || ''));
  const ev = [];
  (st.contributions || []).filter(inRange).forEach(x => { if (x.from in pool) ev.push({ d: dOf(x), o: 0, add: x.from, a: x.amount }); });
  (st.expenses || []).filter(inRange).forEach(e => { if (e.payer in put) { put[e.payer] += e.amount; owe(Number(e.amount) || 0, dOf(e)); } else if (e.payer === 'card') ev.push({ d: dOf(e), o: 1, a: e.amount }); });
  (st.personalExpenses || []).filter(inRange).forEach(e => { if (e.fromCard && e.owner in put) ev.push({ d: dOf(e), o: 1, a: e.amount, owner: e.owner }); });
  ev.sort((x, y) => x.d < y.d ? -1 : x.d > y.d ? 1 : x.o - y.o);
  ev.forEach(x => {
    const a = Number(x.a) || 0;
    if (x.add) { pool[x.add] += a; return; }
    const pos = { p1: Math.max(0, pool.p1), p2: Math.max(0, pool.p2) }, P = pos.p1 + pos.p2, cov = Math.min(a, P), pct = pctOn(x.d);
    ['p1', 'p2'].forEach(k => { const sh = (P > 0 ? cov * pos[k] / P : 0) + (a - cov) * pct[k]; pool[k] -= sh; put[k] += sh; });
    if (x.owner) put[x.owner] -= a; else owe(a, x.d);
  });
  (st.settlements || []).concat(v4Lent(st)).filter(inRange).forEach(t => { if (t.from in put) put[t.from] += t.amount; if (t.to in put) put[t.to] -= t.amount; });
  const T = put.p1 + put.p2;
  return { put, T, pct1, fair, diff1: put.p1 - fair.p1 };
}

// v6.67: борг на кінець дня iso (записи з датою ≤ iso, як v4CardUntil)
function v4BalanceUntil(st, iso) {
  const upTo = x => cardDateOf(st, x) <= iso;
  return v4Balance(Object.assign({}, st, { contributions: (st.contributions || []).filter(upTo), expenses: (st.expenses || []).filter(upTo), personalExpenses: (st.personalExpenses || []).filter(upTo), settlements: (st.settlements || []).filter(upTo) }));
}
// v6.67: історія боргу — дні, коли борг змінився. d1 > 0: p2 винен p1 (як diff1), delta — зміна за день; що сталося того дня — лічильники й повернення
function debtHistory(st) {
  const inc = v4Includer(st), days = {};
  const mark = (x, kind) => { if (!inc(x)) return; const d = cardDateOf(st, x); if (!d) return; const o = days[d] = days[d] || { exp: 0, ct: 0, pers: 0, st: [] }; if (kind === 'st') o.st.push(x); else o[kind]++; };
  (st.expenses || []).forEach(x => mark(x, 'exp'));
  (st.contributions || []).forEach(x => mark(x, 'ct'));
  (st.personalExpenses || []).filter(e => e.fromCard || ((e.paidBy === 'p1' || e.paidBy === 'p2') && e.paidBy !== e.owner)).forEach(x => mark(x, 'pers'));
  (st.settlements || []).forEach(x => mark(x, 'st'));
  let prev = 0;
  const out = [];
  Object.keys(days).sort().forEach(d => {
    const d1 = Math.round(v4BalanceUntil(st, d).diff1), delta = d1 - prev;
    if (Math.abs(delta) >= 1 || days[d].st.length) out.push(Object.assign({ date: d, d1, delta }, days[d]));
    prev = d1;
  });
  return out;
}

// v6.67: що саме змінило борг за день d — записи того дня по одному, eff — зсув diff1 (> 0 — на бік p1). Сума eff = зміна за день
function debtDayDetail(st, d) {
  const inc = v4Includer(st), on = x => inc(x) && cardDateOf(st, x) === d, prev = addDays(d, -1);
  const lent = e => (e.paidBy === 'p1' || e.paidBy === 'p2') && e.paidBy !== e.owner;
  const items = [].concat(
    (st.contributions || []).filter(on).map(x => ({ kind: 'ct', x, c: 'contributions' })),
    (st.expenses || []).filter(on).map(x => ({ kind: 'exp', x, c: 'expenses' })),
    (st.personalExpenses || []).filter(e => on(e) && (e.fromCard || lent(e))).map(x => ({ kind: 'pers', x, c: 'personalExpenses' })),
    (st.settlements || []).filter(on).map(x => ({ kind: 'st', x, c: 'settlements' })));
  const upTo = x => cardDateOf(st, x) <= prev, base = {};
  ['contributions', 'expenses', 'personalExpenses', 'settlements'].forEach(c => { base[c] = (st[c] || []).filter(upTo); });
  let last = v4Balance(Object.assign({}, st, base)).diff1;
  items.forEach(it => {
    base[it.c] = base[it.c].concat([it.x]);
    const now = v4Balance(Object.assign({}, st, base)).diff1;
    it.eff = Math.round((now - last) * 100) / 100; last = now;
  });
  return items;
}

// Хто й скільки винен партнеру
function v4Settle(b) {
  if (Math.abs(b.diff1) < 1) return { debtor: null };
  const debtor = b.diff1 > 0 ? 'p2' : 'p1', creditor = debtor === 'p1' ? 'p2' : 'p1';
  return { debtor, creditor, toPartner: Math.round(Math.abs(b.diff1)) };
}

// Розрахунковий баланс спільної картки
function v4Card(st) {
  const inRange = v4Includer(st);
  let bal = Number(st.settings && st.settings.cardStart) || 0;
  (st.contributions || []).filter(inRange).forEach(c => { bal += c.amount; });
  (st.expenses || []).filter(inRange).forEach(e => { if (e.payer === 'card') bal -= e.amount; });
  (st.personalExpenses || []).filter(inRange).forEach(e => { if (e.fromCard) bal -= e.amount; });
  return Math.round(bal * 100) / 100;
}

// v6.24: гроші на картці на кінець дня iso (записи з датою ≤ iso)
function v4CardUntil(st, iso) {
  const upTo = x => cardDateOf(st, x) <= iso;
  return v4Card(Object.assign({}, st, { contributions: (st.contributions || []).filter(upTo), expenses: (st.expenses || []).filter(upTo), personalExpenses: (st.personalExpenses || []).filter(upTo) }));
}

// v6.32: гроші на день — поточний бюджетний місяць (незалежно від вибраного на екрані), витрати зі спільної картки
function curBudgetMonth(today) {
  const D = monthStartDay(), t = parseLocalDate(today), m = t.getMonth() - (t.getDate() < D ? 1 : 0);
  return { from: toLocalISO(new Date(t.getFullYear(), m, D, 12)), to: toLocalISO(new Date(t.getFullYear(), m + 1, D - 1, 12)) };
}

// v6.65: календар платежів — регулярні операції періоду з датою і грошима на картці після кожної непроведеної.
// Старт — гроші на картці зараз (v4Card); непроведені з минулих днів періоду рахуються сьогодні. Вплив на картку:
// внесок +, спільний зі спільної картки −, особистий «зі спільної картки» −, решта 0 (доходи, своє зі своїх).
function fxCardEffect(fx) {
  const a = Number(fx.amount) || 0;
  if (fx.kind === 'contribution') return a;
  if (fx.kind === 'income') return 0;
  return (fx.scope === 'shared' ? (fx.payer || 'card') : fx.payer) === 'card' ? -a : 0;
}
function payCalendar(st, from, to, today) {
  const rows = [];
  (st.fixedExpenses || []).forEach(fx => fxOccurrences(fx, from, to).forEach(o => rows.push({ fx, date: o, paid: !!paidKeyFor(fx, o), eff: fxCardEffect(fx) })));
  const live = today >= from && today <= to;
  rows.forEach(r => { r.at = !r.paid && r.date < today ? today : r.date; });
  rows.sort((a, b) => a.at.localeCompare(b.at) || (b.eff - a.eff));
  let bal = live ? v4Card(st) : null;
  const start = bal;
  rows.forEach(r => { if (live && !r.paid) { bal = Math.round((bal + r.eff) * 100) / 100; r.card = bal; } });
  const min = rows.reduce((m, r) => r.card != null && (m == null || r.card < m) ? r.card : m, null);
  return { rows, live, start, end: bal, min };
}

const daysFromTo = (a, b) => Math.round((parseLocalDate(b) - parseLocalDate(a)) / 864e5);

function cardOutOn(st, iso) {
  const inc = v4Includer(st), on = x => inc(x) && cardDateOf(st, x) === iso, s = a => a.reduce((t, x) => t + (Number(x.amount) || 0), 0);
  return s((st.expenses || []).filter(e => e.payer === 'card' && on(e))) + s((st.personalExpenses || []).filter(e => e.fromCard && on(e)));
}

function dailyPlan(st, today) {
  const r = curBudgetMonth(today), card = v4Card(st), left = daysFromTo(today, r.to) + 1, gone = daysFromTo(r.from, today) + 1;
  const perDay = card > 0 ? Math.floor(card / left) : 0;
  let spent = 0; for (let d = r.from; d <= today; d = addDays(d, 1)) spent += cardOutOn(st, d);
  const avg = Math.round(spent / gone);
  // Прогноз — лише з 3-го дня місяця (на початку темп випадковий) і коли є що витрачати
  let fc = null;
  if (gone >= 3 && avg > 0 && card > 0) {
    const end = Math.round(card - avg * (left - 1));
    fc = end >= 0 ? { ok: true, end } : { ok: false, runout: addDays(today, Math.floor(card / avg)) };
  }
  // Серія: завершені дні цього місяця (до вчора), коли з картки пішло не більше за денну суму того дня
  let streak = 0;
  for (let d = addDays(today, -1); d >= r.from; d = addDays(d, -1)) {
    // гроші, що були того дня: залишок на кінець дня + витрачене за день (внесок того ж дня теж рахується)
    const out = cardOutOn(st, d), had = v4CardUntil(st, d) + out, allow = had > 0 ? had / (daysFromTo(d, r.to) + 1) : 0;
    if (allow <= 0 || out > allow + 0.5) break;
    streak++;
  }
  return { card, left, perDay, avg, fc, streak, to: r.to, from: r.from };
}

// --- v4.3: облік від старту моделі та регулярні операції (чисті функції) ---
// Імпорт з банку (v5.5) писав час створення в id у base36: bk_<час>_…
// Баланс і картка рахують записи за датою від «Облік з»; платіж, проведений після старту, теж (paidOn)
function v4Includer(st) {
  const S = (st.settings && st.settings.modelStart) || '';
  return x => (x.date || '') >= S || (x.paidOn || '') >= S;
}

// v6.28: коли запис змінив гроші на картці — старий рахунок, оплачений після «Облік з», рахується за датою оплати
function cardDateOf(st, x) {
  const S = (st.settings && st.settings.modelStart) || '', d = x.date || '';
  return d < S && (x.paidOn || '') >= S ? x.paidOn : d;
}

const isoOf = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

const dateOf = s => { const p = String(s).split('-').map(Number); return new Date(p[0], (p[1] || 1) - 1, p[2] || 1, 12); };

const addDays = (iso, n) => { const d = dateOf(iso); return isoOf(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12)); };

const recStart = fx => fx.startDate || (fx.frequency === 'week' ? '2000-01-03' : '2000-01-01');

const PER_MONTH = { week: 52 / 12, month: 1, quarter: 1 / 3, year: 1 / 12 };

const monthlyOf = fx => fx.amount * (PER_MONTH[fx.frequency] || 1);

// Дати платежів регулярної операції в межах [from, to]
function fxOccurrences(fx, fromISO, toISO) {
  const out = [], start = recStart(fx), end = fx.endDate && fx.endDate < toISO ? fx.endDate : toISO;
  const from = fromISO > start ? fromISO : start;
  if (end < from) return out;
  const s = dateOf(start);
  if (fx.frequency === 'week') {
    const days = Math.round((dateOf(from) - s) / 86400000);
    let iso = addDays(start, Math.ceil(Math.max(0, days) / 7) * 7);
    for (let n = 0; n < 1000 && iso <= end; n++) { out.push(iso); iso = addDays(iso, 7); }
    return out;
  }
  const step = { month: 1, quarter: 3, year: 12 }[fx.frequency] || 1, f = dateOf(from);
  const diff = (f.getFullYear() - s.getFullYear()) * 12 + (f.getMonth() - s.getMonth());
  for (let k = Math.max(0, Math.floor(diff / step) - 1), n = 0; n < 1000; k++, n++) {
    const m = s.getMonth() + k * step, y = s.getFullYear() + Math.floor(m / 12), mm = ((m % 12) + 12) % 12;
    const iso = isoOf(new Date(y, mm, Math.min(s.getDate(), new Date(y, mm + 1, 0).getDate()), 12));
    if (iso > end) break;
    if (iso >= from) out.push(iso);
  }
  return out;
}

// Яким ключем позначено оплату цього платежу (новий — дата, старий — місяць або тиждень)
function paidKeyFor(fx, occ) {
  const p = fx.paidPeriods || [];
  if (p.indexOf(occ) >= 0) return occ;
  // v6.80: у місяці (для щотижневих — у тижні) одна дата платежу, тож після зміни «Перший платіж» сплачене лишається сплаченим
  const mon = d => addDays(d, -((dateOf(d).getDay() + 6) % 7)), same = fx.frequency === 'week' ? d => d.length > 7 && mon(d) === mon(occ) : d => d.slice(0, 7) === occ.slice(0, 7);
  return p.find(d => same(String(d))) || null;
}

function occStatus(paid, occ, today) {
  if (paid) return 'paid';
  if (occ < today) return 'overdue';
  return occ <= addDays(today, 3) ? 'soon' : 'upcoming';
}

// Скільки платежів лишилось до дати «до» (для кредитів)
function fxRemaining(fx) {
  if (!fx.endDate) return null;
  const left = fxOccurrences(fx, recStart(fx), fx.endDate).filter(o => !paidKeyFor(fx, o));
  return { count: left.length, sum: left.length * fx.amount };
}

// --- v4.3: аналітика й експорт (чисті функції) ---
// Ключ місяця бюджету для дати: якщо місяць починається з дня D, то 1..D-1 число — ще попередній місяць
const monthKeyOf = iso => {
  const s = String(iso || ''), D = monthStartDay();
  if (D === 1 || s.length < 10 || Number(s.slice(8, 10)) >= D) return s.slice(0, 7);
  const d = new Date(Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 2, 1);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
};

function monthKeys(lastKey, n) {
  const p = lastKey.split('-').map(Number), out = [];
  for (let i = n - 1; i >= 0; i--) { const d = new Date(p[0], p[1] - 1 - i, 1); out.push(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0')); }
  return out;
}

const monthFrom = key => key + '-' + String(monthStartDay()).padStart(2, '0');

const monthEnd = key => { const p = key.split('-').map(Number), D = monthStartDay(); return D === 1 ? key + '-' + String(new Date(p[0], p[1], 0).getDate()).padStart(2, '0') : toLocalISO(new Date(p[0], p[1], D - 1)); };

// Підсумки за місяцями: внески партнерів, спільні витрати, відкладене, баланс картки на кінець місяця
function monthlySummary(st, keys) {
  const inc = v4Includer(st), start = Number((st.settings || {}).cardStart) || 0, idx = {};
  const rows = keys.map((k, i) => { idx[k] = i; return { key: k, contrib: { p1: 0, p2: 0 }, shared: 0, saved: 0, byCat: {}, cardEnd: 0 }; });
  (st.contributions || []).forEach(c => { const r = rows[idx[monthKeyOf(c.date)]]; if (r && c.from in r.contrib) r.contrib[c.from] += c.amount; });
  (st.expenses || []).forEach(e => {
    const r = rows[idx[monthKeyOf(e.date)]];
    if (!r) return;
    if (e.kind === 'savings') r.saved += e.amount;
    else { r.shared += e.amount; r.byCat[e.category] = (r.byCat[e.category] || 0) + e.amount; }
  });
  rows.forEach(r => {
    const end = monthEnd(r.key);
    let bal = start;
    (st.contributions || []).forEach(c => { if (inc(c) && cardDateOf(st, c) <= end) bal += c.amount; });
    (st.expenses || []).forEach(e => { if (inc(e) && e.payer === 'card' && cardDateOf(st, e) <= end) bal -= e.amount; });
    (st.personalExpenses || []).forEach(e => { if (inc(e) && e.fromCard && cardDateOf(st, e) <= end) bal -= e.amount; });
    r.cardEnd = Math.round(bal * 100) / 100;
  });
  return rows;
}

// v6.33: розбір завершеного місяця — чому бракувало, залишок лімітів, підказки лімітів (за 3 місяці)
function monthReview(st, key) {
  const keys = monthKeys(key, 3), prevKey = keys[1], from = monthFrom(key), to = monthEnd(key), inM = k => x => monthKeyOf(x.date) === k;
  // v6.70: ліміти місяця — з перекиданнями (limitsFor); підказки «підняти ліміт» — від ліміту з налаштувань
  const base = (st.settings || {}).categoryLimits || {}, limits = limitsFor(st, 'shared', from, to).lim, ex = (st.expenses || []).filter(inM(key)), pe = (st.personalExpenses || []).filter(inM(key));
  // перший день, коли картка спорожніла після витрати (і місяць ще не скінчився)
  let runout = null;
  for (let d = from; d < to; d = addDays(d, 1)) if (cardOutOn(st, d) > 0 && v4CardUntil(st, d) <= 0) { runout = { date: d, days: daysFromTo(d, to) }; break; }
  const out = outsideOf(limits, ex, pe), rows = out.rows.filter(r => r.c !== 'Відкладено в цілі');
  const ms = monthlySummary(st, [prevKey, key]), c0 = ms[0].contrib.p1 + ms[0].contrib.p2, c1 = ms[1].contrib.p1 + ms[1].contrib.p2;
  const spent = limitSpentMap(ex), leftCats = {};
  // v6.71: у ціль наприкінці місяця пропонуємо лише залишки неважливих лімітів; залишок важливих лишається на картці
  Object.keys(limits).forEach(c => { const v = Math.max(0, (Number(limits[c]) || 0) - (spent[c] || 0)); if (v > 0 && limitKindOf(st, 'shared', c) === 'want') leftCats[c] = v; });
  const leftover = Math.floor(Object.keys(leftCats).reduce((t, c) => t + leftCats[c], 0));
  // підказки: категорія без ліміту чи понад ліміт у кожному з трьох місяців
  const byM = keys.map(k => { const m = {}; (st.expenses || []).filter(inM(k)).forEach(e => { if (e.kind !== 'savings') m[e.category] = (m[e.category] || 0) + (Number(e.amount) || 0); }); return m; });
  const hints = [];
  Object.keys(byM[2]).forEach(c => {
    const v = byM.map(m => m[c] || 0), avg = Math.round((v[0] + v[1] + v[2]) / 3), lim = Number(base[c]) || 0, up = Math.ceil(avg / 100) * 100;
    if (!(lim > 0) && v.every(x => x > 0) && avg >= 200) hints.push({ c, kind: 'add', avg, v: up });
    else if (lim > 0 && v.every(x => x > lim) && up > lim) hints.push({ c, kind: 'raise', avg, lim, v: up });
  });
  hints.sort((a, b) => b.avg - a.avg);
  return { runout, outside: Math.round(rows.reduce((t, r) => t + r.v, 0) * 100) / 100, rows, contribLess: c0 > 0 && c1 < c0 ? Math.round((c0 - c1) * 100) / 100 : 0,
    cardEnd: ms[1].cardEnd, leftover, leftCats, swept: leftover < 1 && (st.expenses || []).some(e => String(e.id).indexOf('sw_shared_' + key) === 0), hints: hints.slice(0, 3), prevKey };
}

// v6.34: сезонні нагадування — торішній цей і наступний місяць, категорія від 1000 і вдвічі більша за звичайне
function seasonalHints(st, today) {
  const cur = monthKeyOf(today), keys = monthKeys(cur, 13).slice(0, 12), by = {};
  keys.forEach(k => { by[k] = {}; });
  (st.expenses || []).forEach(e => { if (e.kind === 'savings') return; const k = monthKeyOf(e.date); if (by[k]) by[k][e.category] = (by[k][e.category] || 0) + (Number(e.amount) || 0); });
  if (keys.filter(k => Object.keys(by[k]).length).length < 6) return [];
  const next = monthKeys(monthKeyOf(addDays(monthEnd(cur), 1)), 1)[0], out = [];
  [[keys[0], cur], [keys[1], next]].forEach(([ly, target]) => Object.keys(by[ly]).forEach(c => {
    const v = by[ly][c], others = (keys.reduce((t, k) => t + (by[k][c] || 0), 0) - v) / 11;
    if (v >= 1000 && v >= 2 * others) out.push({ c, v: Math.round(v), target, goal: Math.ceil(v / 100) * 100 });
  }));
  return out.sort((a, b) => b.v - a.v).slice(0, 2);
}

// Спільні витрати за категоріями: поточний місяць проти попереднього, найбільше зростання першим
// v6.35: days — порівнювати лише перші N днів кожного місяця (чесно для неповного поточного)
function categoryGrowth(st, curKey, prevKey, days) {
  const inW = (e, key) => monthKeyOf(e.date) === key && (!days || (e.date || '') < addDays(monthFrom(key), days));
  const sum = key => { const m = {}; (st.expenses || []).forEach(e => { if (e.kind !== 'savings' && inW(e, key)) m[e.category] = (m[e.category] || 0) + e.amount; }); return m; };
  const a = sum(curKey), b = sum(prevKey);
  return Object.keys(Object.assign({}, a, b)).map(c => ({ cat: c, cur: a[c] || 0, prev: b[c] || 0, delta: (a[c] || 0) - (b[c] || 0), pct: b[c] ? Math.round(((a[c] || 0) - b[c]) / b[c] * 100) : null }))
    .sort((x, y) => y.delta - x.delta);
}

// v6.35: «Куди пішли гроші» — спільні витрати місяця без відкладеного
const sharedSpendOf = (st, key) => (st.expenses || []).filter(e => e.kind !== 'savings' && monthKeyOf(e.date) === key);

// v6.69: «Висновки місяця» в аналітиці — разом, проти тих самих днів минулого місяця, найбільша категорія, найдорожчий день
function monthInsights(st, key, prevKey, days) {
  const list = sharedSpendOf(st, key), total = list.reduce((t, e) => t + (Number(e.amount) || 0), 0);
  if (!total) return null;
  const by = {}; list.forEach(e => { by[e.category] = (by[e.category] || 0) + (Number(e.amount) || 0); });
  const c = Object.keys(by).sort((a, b) => by[b] - by[a])[0];
  const g = categoryGrowth(st, key, prevKey, days), cur = g.reduce((t, r) => t + r.cur, 0), was = g.reduce((t, r) => t + r.prev, 0);
  const ds = daySpend(st, key), dd = Object.keys(ds).filter(d => ds[d] > 0).sort((a, b) => ds[b] - ds[a] || a.localeCompare(b));
  return { total, top: { c, sum: by[c], pct: Math.round(by[c] / total * 100) }, delta: was ? cur - was : null, day: dd.length > 1 ? { d: dd[0], v: ds[dd[0]] } : null };
}

function topExpenses(st, key, n) {
  return sharedSpendOf(st, key).slice().sort((a, b) => (Number(b.amount) || 0) - (Number(a.amount) || 0) || String(a.date).localeCompare(b.date)).slice(0, n || 5);
}

function smallGroups(st, key, max) {
  const g = {};
  sharedSpendOf(st, key).forEach(e => { const v = Number(e.amount) || 0; if (v > 0 && v <= (max || 300)) { const r = g[e.category] = g[e.category] || { c: e.category, n: 0, sum: 0 }; r.n++; r.sum += v; } });
  return Object.keys(g).map(c => g[c]).filter(r => r.n >= 5).map(r => ({ c: r.c, n: r.n, sum: Math.round(r.sum * 100) / 100, avg: Math.round(r.sum / r.n) })).sort((a, b) => b.sum - a.sum);
}

function daySpend(st, key) {
  const m = {};
  sharedSpendOf(st, key).forEach(e => { m[e.date] = (m[e.date] || 0) + (Number(e.amount) || 0); });
  return m;
}

function catsByMonth(st, keys, top) {
  const tot = {}, per = keys.map(k => { const m = {}; sharedSpendOf(st, k).forEach(e => { m[e.category] = (m[e.category] || 0) + (Number(e.amount) || 0); tot[e.category] = (tot[e.category] || 0) + (Number(e.amount) || 0); }); return m; });
  const cats = Object.keys(tot).sort((a, b) => tot[b] - tot[a]).slice(0, top || 5);
  return { cats, data: cats.map(c => per.map(m => Math.round(m[c] || 0))), other: per.map(m => Math.round(Object.keys(m).filter(c => cats.indexOf(c) < 0).reduce((t, c) => t + m[c], 0))) };
}

// v6.37: челендж «без категорії» — settings.challenge = {cat, days, start}
function challengeStatus(st, today) {
  const ch = (st.settings || {}).challenge;
  if (!ch || !ch.cat || !ch.start || !(ch.days > 0)) return null;
  const end = addDays(ch.start, ch.days - 1), upTo = today < end ? today : end;
  const inCat = e => e.kind !== 'savings' && e.category === ch.cat;
  const hits = (st.expenses || []).filter(e => inCat(e) && e.date >= ch.start && e.date <= upTo).sort((a, b) => String(a.date).localeCompare(b.date));
  const base = (st.expenses || []).filter(e => inCat(e) && e.date < ch.start && e.date >= addDays(ch.start, -90)).reduce((t, e) => t + (Number(e.amount) || 0), 0) / 90;
  const day = Math.max(0, Math.min(ch.days, daysFromTo(ch.start, today) + 1));
  const status = hits.length ? 'broken' : today > end ? 'done' : 'active';
  const full = status === 'done' ? ch.days : status === 'broken' ? daysFromTo(ch.start, hits[0].date) : Math.max(0, day - 1);
  return { ch, end, day, status, hit: hits[0] || null, saved: Math.round(base * full) };
}

// v6.37: підсумок року (рік — за бюджетними місяцями)
function yearReview(st, year) {
  const inY = x => monthKeyOf(x.date).slice(0, 4) === String(year), amt = x => Number(x.amount) || 0;
  const ex = (st.expenses || []).filter(e => e.kind !== 'savings' && inY(e)), total = ex.reduce((t, e) => t + amt(e), 0);
  const by = (f) => { const m = {}; ex.forEach(e => { const k = f(e); m[k] = (m[k] || 0) + amt(e); }); return m; }, maxOf = m => Object.keys(m).sort((a, b) => m[b] - m[a])[0];
  const cats = by(e => e.category), days = by(e => e.date), months = by(e => monthKeyOf(e.date));
  const topCat = maxOf(cats), topDay = maxOf(days), big = ex.slice().sort((a, b) => amt(b) - amt(a))[0];
  const mk = Object.keys(months).filter(k => months[k] > 0), low = mk.length >= 2 ? mk.sort((a, b) => months[a] - months[b])[0] : null;
  const put = { p1: 0, p2: 0 };
  (st.contributions || []).filter(inY).forEach(c => { if (c.from in put) put[c.from] += amt(c); });
  const saved = (st.expenses || []).filter(e => e.kind === 'savings' && inY(e)).reduce((t, e) => t + amt(e), 0) + (st.personalExpenses || []).filter(e => e.kind === 'savings' && inY(e)).reduce((t, e) => t + amt(e), 0);
  const r = v => Math.round(v);
  return { year, total: r(total), count: ex.length, topCat: topCat ? { c: topCat, v: r(cats[topCat]), pct: total ? Math.round(cats[topCat] / total * 100) : 0 } : null,
    topDay: topDay ? { date: topDay, v: r(days[topDay]) } : null, big: big ? { title: big.title || big.category, v: r(amt(big)), date: big.date } : null,
    low: low ? { key: low, v: r(months[low]) } : null, put: { p1: r(put.p1), p2: r(put.p2) }, saved: r(saved) };
}

// Особистий підсумок за місяць (та сама формула, що й в особистій вкладці)
function personalForMonth(st, k, key) {
  const inM = x => monthKeyOf(x.date) === key;
  const sum = (arr, f) => (arr || []).filter(x => inM(x) && f(x)).reduce((s, x) => s + x.amount, 0);
  const income = sum(st.personalIncomes, x => x.owner === k);
  const toShared = sum(st.contributions, x => x.from === k) + sum(st.expenses, x => x.payer === k) + sum((st.settlements || []).concat(v4Lent(st)), x => x.from === k) - sum((st.settlements || []).concat(v4Lent(st)), x => x.to === k);
  const spent = sum(st.personalExpenses, x => x.owner === k && !x.fromCard && x.kind !== 'savings');
  const saved = sum(st.personalExpenses, x => x.owner === k && !x.fromCard && x.kind === 'savings');
  const kept = income - toShared - spent;
  return { key, income, toShared, spent, saved, left: kept - saved, rate: income > 0 ? Math.round(kept / income * 100) : null };
}

// v6.36: категорія за назвою — останній такий самий спільний запис, інакше правило імпорту
const titleKey = s => String(s || '').toLowerCase().replace(/[\d*#№.,:;/\\'"()«»\-]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40);

function guessCategory(st, title, cats) {
  const k = titleKey(title), ok = c => c && cats.indexOf(c) >= 0;
  if (k.length < 2) return null;
  const hit = (st.expenses || []).filter(e => titleKey(e.title) === k && ok(e.category)).sort((a, b) => String(b.date).localeCompare(a.date))[0];
  if (hit) return { cat: hit.category, from: 'last' };
  const r = ((st.settings || {}).importRules || []).find(x => x.k === k && !x.skip && ok(x.cat));
  return r ? { cat: r.cat, from: 'rule' } : null;
}

// v6.36: «кава 85» → { amount: 85, title: 'кава' }
function parseSpoken(t) {
  // v6.80: «1 200», «12,500» і «1.250,50» — тисячі, а не 1, 12.5 і 1.25
  const s = String(t || '').trim(), m = s.match(/(\d{1,3}(?:[\s.,]\d{3})+(?!\d)(?:[.,]\d{1,2}(?!\d))?|\d+(?:[.,]\d+)?)/);
  if (!m) return { amount: 0, title: s };
  const title = (s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length)).replace(/₴/g, ' ').replace(/(^|\s)(грн|гривень|гривні|гривня|hryvnias?|uah)(?=\s|$)/gi, ' ').replace(/\s+/g, ' ').trim();
  return { amount: Number(m[1].replace(/[\s.,](?=\d{3}(?!\d))/g, '').replace(',', '.')), title };
}

// --- v6.70: важливі й неважливі ліміти, перекидання залишків ---
// Ліміт місяця = ліміт з налаштувань (× mul для «Свого періоду») + перекинуте сюди − перекинуте звідси (st.limitMoves, дата в [from, to]).
// Перекидання в «Інші витрати» (to: '__other') і в ліміт, якого вже немає, поповнюють буфер «Непередбачене» (other).
// Перекидання з ліміту, якого вже немає, не рахується зовсім. Списання в ціль — запис-відкладання з `cats` (limitSpentMap), як раніше.
const LIMIT_OTHER = '__other';
const NEED_RE = /оренд|квартир|продукт|комун|транспорт|проїзд|пальн|здоров|лік|аптек|медиц|кредит|страхов|rent|grocer|utilit|transport|fuel|health|medic|pharm|loan|insur/i;
const hasKey = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
function limitBase(st, scope) {
  return scope === 'shared' ? (((st.settings || {}).categoryLimits) || {}) : (((st.personalCategoryLimits || {})[scope]) || {});
}
function limitKindMap(st, scope) {
  return scope === 'shared' ? (((st.settings || {}).limitKind) || {}) : (((st.personalLimitKind || {})[scope]) || {});
}
// Без позначки ліміт важливий
function limitKindOf(st, scope, cat) { return limitKindMap(st, scope)[cat] === 'want' ? 'want' : 'need'; }
// Перша розстановка: обов'язкове за назвою (оренда, продукти, комуналка, транспорт, здоров'я…), решта — бажане
function guessLimitKinds(cats) { const m = {}; (cats || []).forEach(c => { m[c] = NEED_RE.test(String(c)) ? 'need' : 'want'; }); return m; }
function limitMovesOf(st, scope, from, to) {
  return (st.limitMoves || []).filter(m => m && (m.scope || 'shared') === scope && String(m.date || '') >= from && String(m.date || '') <= to && Number(m.amount) > 0);
}
function limitsFor(st, scope, from, to, mul) {
  const base = limitBase(st, scope), k = mul || 1, lim = {}, r2 = v => Math.round(v * 100) / 100;
  Object.keys(base).forEach(c => { const v = Number(base[c]) || 0; if (v > 0) lim[c] = Math.round(v * k); });
  const otherBase = scope === 'shared' ? (Number((st.settings || {}).bufferLimit) || 0) : 0;
  let other = otherBase;
  const moves = limitMovesOf(st, scope, from, to).slice().sort((a, b) => String(a.date).localeCompare(b.date) || String(a.id).localeCompare(String(b.id)));
  moves.forEach(m => {
    // v6.80: не більше, ніж у ліміті зараз є (ліміт зменшили або обидва телефони перекинули те саме) — інакше з'являлись гроші нізвідки
    let a = Number(m.amount);
    if (m.from === LIMIT_OTHER) { a = Math.min(a, Math.max(0, other)); other -= a; } else if (hasKey(lim, m.from)) { a = Math.min(a, Math.max(0, lim[m.from])); lim[m.from] -= a; } else return;
    if (m.to !== LIMIT_OTHER && hasKey(lim, m.to)) lim[m.to] += a; else other += a;
  });
  Object.keys(lim).forEach(c => { lim[c] = Math.max(0, r2(lim[c])); });
  // otherBase — «Непередбачене» з налаштувань; без нього перекинуте на «Інші витрати» (other) просто звільняється для покупок без ліміту
  return { lim, other: Math.max(0, r2(other)), otherBase, moves };
}
// Чи можна перекинути залишок ліміту cat зараз: бажане — завжди; обов'язкове — коли ліміт закрито
// (регулярні платежі цієї категорії за місяць сплачено) або в останні 7 днів місяця, з попередженням
function limitMoveRule(st, scope, cat, today, from, to) {
  if (limitKindOf(st, scope, cat) === 'want') return { ok: true };
  // регулярні: спільні — fixedExpenses без scope / 'shared'; особисті — fixedExpenses зі scope власника і старі personalFixed
  const fx = scope === 'shared' ? (st.fixedExpenses || []).filter(f => !f.scope || f.scope === 'shared') : (st.fixedExpenses || []).filter(f => f.scope === scope).concat(((st.personalFixed || {})[scope]) || []);
  const occ = [];
  fx.filter(f => f.category === cat && (!f.kind || f.kind === 'expense')).forEach(f => fxOccurrences(f, from, to).forEach(o => occ.push(!!paidKeyFor(f, o))));
  if (occ.length && occ.every(Boolean)) return { ok: true, warn: 'closed' };
  if (today <= to && daysFromTo(today, to) < 7) return { ok: true, warn: 'late' };
  return { ok: false };
}

// v6.80: змінили запис-внесок (сума, дата, час) — та сама зміна в цілі та в розкладці за лімітами (cats)
function goalSyncIn(st, rec) {
  const r2 = v => Math.round(v * 100) / 100, amt = Number(rec && rec.amount) || 0;
  let hit = false;
  if (!rec || !(amt > 0)) return hit;
  (st.goals || []).forEach(g => (g.history || []).forEach(h => {
    if (!h || h.src !== rec.id) return;
    g.current = r2(Math.max(0, (Number(g.current) || 0) + amt - (Number(h.amount) || 0)));
    h.amount = amt; h.date = rec.date; if (rec.time) h.time = rec.time; hit = true;
  }));
  const cs = rec.cats ? Object.keys(rec.cats) : [], sum = cs.reduce((t, c) => t + (Number(rec.cats[c]) || 0), 0);
  if (hit && sum > 0 && Math.abs(sum - amt) >= 0.01) {
    let left = amt;
    cs.forEach((c, i) => { const v = i === cs.length - 1 ? r2(left) : r2(rec.cats[c] / sum * amt); rec.cats[c] = v; left -= v; });
  }
  return hit;
}

// --- v6.80: категорії — перейменування й ліміти без категорії ---
// Ліміт категорії, якої вже немає у списку, ніде не можна змінити, а в прогноз і підсумки він входив (до v6.80). Прибирає такі ліміти й позначки; → чи щось змінилось
function dropGhostLimits(st) {
  let ch = false;
  const clean = (map, list) => Object.keys(map || {}).forEach(c => { if (list.indexOf(c) < 0) { delete map[c]; ch = true; } });
  const s = st.settings || {};
  if (Array.isArray(s.categories) && s.categories.length) { clean(s.categoryLimits, s.categories); clean(s.limitKind, s.categories); }
  ['p1', 'p2'].forEach(k => {
    const list = (st.personalCategories || {})[k];
    if (Array.isArray(list)) { clean((st.personalCategoryLimits || {})[k], list); clean((st.personalLimitKind || {})[k], list); }
  });
  return ch;
}
// scope: 'shared' | 'p1' | 'p2'. Міняє назву всюди: список, ліміт і позначка, перекидання, записи, регулярні, правила імпорту, челендж.
// Особисті записи з категорією зі спільного списку (регулярні беруть її звідти) міняються разом зі спільною. → 'ok' | 'same' | 'bad' | 'taken' | 'gone'
function renameCategoryIn(st, scope, from, to) {
  to = String(to || '').trim().replace(/\s+/g, ' ');
  if (to === from) return 'same';
  if (!to || to.length > 40 || to === LIMIT_OTHER || to in {}) return 'bad';
  const s = st.settings || (st.settings = {}), shared = scope === 'shared', pc = st.personalCategories || {};
  const list = shared ? s.categories : pc[scope];
  if (!Array.isArray(list) || list.indexOf(from) < 0) return 'gone';
  if (list.some(c => c !== from && c.toLowerCase() === to.toLowerCase()) || ['Передплати', 'Скарбничка'].indexOf(to) >= 0) return 'taken';
  const key = m => { if (!m || !hasKey(m, from)) return m; const r = {}; Object.keys(m).forEach(c => { r[c === from ? to : c] = m[c]; }); return r; };
  const names = list.map(c => c === from ? to : c);
  if (shared) { s.categories = names; s.categoryLimits = key(s.categoryLimits || {}); if (s.limitKind) s.limitKind = key(s.limitKind); }
  else {
    pc[scope] = names;
    if ((st.personalCategoryLimits || {})[scope]) st.personalCategoryLimits[scope] = key(st.personalCategoryLimits[scope]);
    if ((st.personalLimitKind || {})[scope]) st.personalLimitKind[scope] = key(st.personalLimitKind[scope]);
  }
  // чий запис: спільний, особистий цієї людини або особистий зі «спільною» назвою, якої в її списку немає
  const mine = own => shared ? !own || own === 'shared' || (pc[own] || []).indexOf(from) < 0 : own === scope;
  const fix = (r, own) => { if (!r || !mine(own)) return; if (r.category === from) r.category = to; if (r.cats) r.cats = key(r.cats); };
  (st.expenses || []).forEach(r => fix(r, 'shared'));
  (st.personalExpenses || []).forEach(r => fix(r, r.owner));
  (st.fixedExpenses || []).forEach(r => fix(r, r.scope || 'shared'));
  ['p1', 'p2'].forEach(k => (((st.personalFixed || {})[k]) || []).forEach(r => fix(r, k)));
  (st.limitMoves || []).forEach(m => { if ((m.scope || 'shared') === scope) { if (m.from === from) m.from = to; if (m.to === from) m.to = to; } });
  if (s.importRules) s.importRules = s.importRules.map(r => r && r.cat === from && (r.for || 'shared') === scope ? Object.assign({}, r, { cat: to }) : r);
  if (shared) {
    if (s.challenge && s.challenge.cat === from) s.challenge = Object.assign({}, s.challenge, { cat: to });
    if (s.coverHide) { const h = {}; Object.keys(s.coverHide).forEach(d => { h[d] = (s.coverHide[d] || []).map(c => c === from ? to : c); }); s.coverHide = h; }
  }
  return 'ok';
}

// v6.28: витрачене за лімітами — без відкладань, але залишок, перенесений у ціль (`cats` на записі), ліміт вичерпує
function limitSpentMap(items) {
  const m = {}, add = (c, v) => { m[c] = (m[c] || 0) + (Number(v) || 0); };
  items.forEach(x => {
    if (x.kind !== 'savings') add(x.category, x.amount);
    else if (x.cats) Object.keys(x.cats).forEach(c => add(c, x.cats[c]));
  });
  Object.keys(m).forEach(c => { m[c] = Math.round(m[c] * 100) / 100; }); // без «понад ліміт на 0 ₴» від дробів
  return m;
}

function outsideOf(limits, ex, pe) {
  const spent = limitSpentMap(ex);
  const r2 = v => Math.round(v * 100) / 100, add = (a, f) => a.reduce((t, x) => t + (Number(f ? f(x) : x.amount) || 0), 0);
  const rows = []; let within = 0;
  Object.keys(spent).forEach(c => {
    const v = spent[c] || 0, lim = Number(limits[c]) || 0;
    // v6.70: ліміт, увесь перекинутий деінде (0 у limitsFor), лишається лімітом: витрата на нього — «понад ліміт»
    if (lim > 0 || (hasKey(limits, c) && lim === 0)) { within += Math.max(0, Math.min(v, lim)); if (v > lim) rows.push({ c, v: v - lim, over: true }); }
    else if (v > 0) rows.push({ c, v });
  });
  const sv = add(ex.filter(e => e.kind === 'savings' && !e.cats)); if (sv > 0) rows.push({ c: 'Відкладено в цілі', v: sv });
  const pc = add(pe.filter(e => e.fromCard)); if (pc > 0) rows.push({ c: 'Особисте зі спільної картки', v: pc });
  rows.forEach(r => { r.v = r2(r.v); }); rows.sort((a, b) => b.v - a.v);
  const total = r2(add(rows, r => r.v));
  return { has: Object.keys(limits).some(c => Number(limits[c]) > 0), within: r2(within), total, unplanned: r2(total - sv), rows };
}

function toLocalISO(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

function parseLocalDate(str) { const p = String(str).split('-').map(Number); return new Date(p[0], (p[1] || 1) - 1, p[2] || 1, 12); }

// --- цілі ---
// v6.34: прогноз цілі за фактичним темпом (внески за останні ~3 місяці)
function goalPace(g, today) {
  const since = addDays(today, -91), sum = (g.history || []).filter(h => (h.date || '') > since && (h.date || '') <= today).reduce((t, h) => t + (Number(h.amount) || 0), 0);
  return Math.round(sum / 3);
}

function goalEta(g, today) {
  const left = (Number(g.target) || 0) - (Number(g.current) || 0), pace = goalPace(g, today);
  if (!(left > 0) || !(pace > 0)) return null;
  const t = parseLocalDate(today), months = Math.ceil(left / pace), eta = toLocalISO(new Date(t.getFullYear(), t.getMonth() + months, 1, 12)).slice(0, 7);
  let late = false, need = 0;
  if (g.deadline) {
    const dl = parseLocalDate(g.deadline), mLeft = Math.max(1, (dl.getFullYear() - t.getFullYear()) * 12 + dl.getMonth() - t.getMonth());
    late = eta > g.deadline.slice(0, 7); need = Math.ceil(left / mLeft / 100) * 100;
  }
  return { pace, months, eta, late, need };
}


// --- v6.47: «Скринька» ---
// Тиждень пн–нд без перевитрати жодного ліміту спільних категорій: перевірка на неділю і,
// якщо бюджетний місяць змінився всередині тижня, ще на останній день старого місяця.
function weekWithinLimits(st, monday) {
  const base = (st.settings || {}).categoryLimits || {};
  if (!Object.keys(base).some(c => Number(base[c]) > 0)) return false;
  const sun = addDays(monday, 6), checks = [sun], r = curBudgetMonth(sun);
  if (r.from > monday) checks.push(addDays(r.from, -1));
  return checks.every(d => {
    const m = curBudgetMonth(d), sp = limitSpentMap((st.expenses || []).filter(e => e.date >= m.from && e.date <= d));
    const lim = limitsFor(st, 'shared', m.from, m.to).lim; // v6.80: з перекиданнями, як на екрані
    return Object.keys(lim).every(c => (sp[c] || 0) <= lim[c]);
  });
}

// Золоті скриньки, що належать: за два останні завершені тижні в межах лімітів (обом) і за досягнуті цілі
// (спільна — обом, особиста — власнику). start — день, коли «Скриньку» ввімкнули: тиждень, що закінчився
// не раніше ніж за 7 днів до нього, ще рахується. id скриньки однаковий на обох телефонах — дублів не буде.
function boxGoldDue(st, today, start) {
  const out = [], t = parseLocalDate(today), mon = addDays(today, -((t.getDay() + 6) % 7));
  [7, 14].forEach(back => {
    const m = addDays(mon, -back);
    if (addDays(m, 6) >= addDays(start, -7) && weekWithinLimits(st, m)) ['p1', 'p2'].forEach(k => out.push({ to: k, src: 'w' + m }));
  });
  (st.goals || []).forEach(g => {
    if (!/^\d{4}-\d\d-\d\d$/.test(g.reachedAt || '') || g.reachedAt < start) return;
    (g.scope === 'p1' || g.scope === 'p2' ? [g.scope] : ['p1', 'p2']).forEach(k => out.push({ to: k, src: 'g' + g.id }));
  });
  return out.map(x => Object.assign(x, { id: 'bx-' + x.to + '-' + String(x.src).replace(/[.#$\/\[\]]/g, '_') }));
}

// v6.48: «Рахунок» — рух грошей спільної картки ('card') чи своїх грошей партнера ('p1'|'p2') із сумою після кожного запису.
// Картка: як v4Card (cardStart + внески − з картки, дата — cardDateOf). Свої гроші: як personalOf/personalCarryOf —
// дохід + переказ мені − внесок на картку − спільне зі своїх − своє (не з картки) − переказ від мене; від звірки
// (personalAnchor) або від початку місяця «Облік з». balAt(день) = гроші на кінець дня.
function ledgerOf(st, acc) {
  const items = [], S = (st.settings || {}), num = x => Number(x.amount) || 0, nm = k => (S.names || {})[k] || k;
  const add = (date, amount, g, title, ref, extra) => { if (date) items.push(Object.assign({ date: String(date).slice(0, 10), amount: Math.round(amount * 100) / 100, g, title, ref, i: items.length }, extra || {})); };
  let base = 0;
  if (acc === 'card') {
    const inc = v4Includer(st);
    base = Number(S.cardStart) || 0;
    (st.contributions || []).filter(inc).forEach(c => add(cardDateOf(st, c), num(c), 'contrib', c.note || '', { kind: 'contribution', id: c.id, ts: c.ts }, { who: c.from }));
    (st.expenses || []).filter(e => e.payer === 'card' && inc(e)).forEach(e => add(cardDateOf(st, e), -num(e), 'shared', e.title || e.category || '', { kind: 'expense', id: e.id, ts: e.ts }, { cat: e.category }));
    (st.personalExpenses || []).filter(e => e.fromCard && inc(e)).forEach(e => add(cardDateOf(st, e), -num(e), 'pcard', e.title || e.category || '', { kind: 'pexpense', id: e.id, ts: e.ts, owner: e.owner }, { who: e.owner, cat: e.category }));
    return { acc, base, items: ledgerSort(items) };
  }
  const k = acc;
  (st.personalIncomes || []).filter(x => x.owner === k).forEach(x => add(x.date, num(x), 'income', x.source || '', { kind: 'pincome', id: x.id, ts: x.ts, owner: k }));
  (st.contributions || []).filter(c => c.from === k).forEach(c => add(c.date, -num(c), 'toCard', c.note || '', { kind: 'contribution', id: c.id, ts: c.ts }));
  (st.expenses || []).filter(e => e.payer === k).forEach(e => add(e.date, -num(e), 'sharedOwn', e.title || e.category || '', { kind: 'expense', id: e.id, ts: e.ts }, { cat: e.category }));
  (st.settlements || []).forEach(t => { if (t.from === k) add(t.date, -num(t), 'transfer', '', null, { who: t.to, dir: 'out' }); if (t.to === k) add(t.date, num(t), 'transfer', '', null, { who: t.from, dir: 'in' }); });
  (st.personalExpenses || []).filter(e => !e.fromCard).forEach(e => {
    const lent = (e.paidBy === 'p1' || e.paidBy === 'p2') && e.paidBy !== e.owner, ref = { kind: 'pexpense', id: e.id, ts: e.ts, owner: e.owner };
    if (e.owner === k) {
      add(e.date, -num(e), e.kind === 'savings' ? 'saved' : 'own', e.title || e.category || '', ref, { cat: e.category });
      if (lent) add(e.date, num(e), 'transfer', e.title || e.category || '', ref, { who: e.paidBy, dir: 'paidForMe' });
    } else if (lent && e.paidBy === k) add(e.date, -num(e), 'transfer', e.title || e.category || '', ref, { who: e.owner, dir: 'paidForThem' });
  });
  let list = ledgerSort(items);
  const a = (st.personalAnchor || {})[k];
  if (a && a.date && isFinite(Number(a.amount))) {
    base = Number(a.amount) - list.filter(x => x.date <= a.date).reduce((t, x) => t + x.amount, 0);
    return { acc, base: Math.round(base * 100) / 100, items: list, anchor: { date: a.date, amount: Number(a.amount) } };
  }
  const m0 = S.modelStart || '', ms = m0 ? monthFrom(monthKeyOf(m0)) : '';
  return { acc, base: 0, items: list.filter(x => x.date >= ms), since: ms };
}
// v6.78: коли запис створено — поле ts (платежі з телефона, проведені регулярні) або id (Date.now(); у «bk_…», виписка, —
// base36). Такі записи, зроблені до v6.78, часу не мають (0) — вони перші в дні. Порядок у масиві не годиться: після бази він іде за ключами, а не за часом
function recStamp(r) {
  if (r && r.ts > 0) return Number(r.ts);
  const id = String((r && r.id) || ''), b = id.match(/^bk_([0-9a-z]{8})_\d+_(\d+)/);
  if (b) return parseInt(b[1], 36) + Number(b[2]) / 1000;
  const m = /_fx_/.test(id) ? null : id.match(/^\D*(\d{13})(?!\d)/);
  return m ? Number(m[1]) : 0;
}
// Спільний порядок «новіші зверху» для списків: дата → час створення → місце в масиві (i)
const newerFirst = (a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : recStamp(b) - recStamp(a) || b.i - a.i;

// у межах дня — спершу надходження, далі в порядку створення; after — гроші після запису
function ledgerSort(items) {
  return items.sort((x, y) => x.date < y.date ? -1 : x.date > y.date ? 1 : (y.amount > 0) - (x.amount > 0) || recStamp(x.ref) - recStamp(y.ref) || x.i - y.i);
}
function ledgerRun(L) {
  let bal = L.base;
  return L.items.map(x => { const before = Math.round(bal * 100) / 100; bal += x.amount; return Object.assign({}, x, { before, after: Math.round(bal * 100) / 100 }); });
}
function ledgerBalAt(L, iso) {
  return Math.round(L.items.reduce((t, x) => x.date <= iso ? t + x.amount : t, L.base) * 100) / 100;
}
// гроші на кінець кожного дня з from по to
function ledgerSeries(L, from, to) {
  const out = [];
  let bal = ledgerBalAt(L, addDays(from, -1)), j = 0;
  const its = L.items.filter(x => x.date >= from && x.date <= to);
  for (let d = from, n = 0; d <= to && n < 800; d = addDays(d, 1), n++) {
    while (j < its.length && its[j].date === d) bal += its[j++].amount;
    out.push({ d, v: Math.round(bal * 100) / 100 });
  }
  return out;
}
// «Звідки різниця»: було на кінець дня перед from → групи записів → стало на кінець to (start + Σ груп = end)
function ledgerSteps(L, from, to) {
  const start = ledgerBalAt(L, addDays(from, -1)), end = ledgerBalAt(L, to), groups = {};
  L.items.filter(x => x.date >= from && x.date <= to).forEach(x => {
    const key = x.g === 'transfer' ? (x.amount >= 0 ? 'transferIn' : 'transferOut') : x.g;
    (groups[key] = groups[key] || { g: key, sum: 0, items: [] }).items.push(x);
    groups[key].sum = Math.round((groups[key].sum + x.amount) * 100) / 100;
  });
  return { start, end, groups: Object.values(groups).filter(g => g.sum || g.items.length) };
}

// v6.49: підказки після запису (js/addons/guard.js). coll: expenses|personalExpenses|personalIncomes|contributions.
// Повертає [{k: 'dup', other} | {k: 'future'} | {k: 'old'} | {k: 'beforeStart', start} | {k: 'big', x, median}]
function guardCheck(st, coll, r, today, skipIds) {
  const out = [], d = String(r.date || '').slice(0, 10), amt = Number(r.amount) || 0, skip = skipIds || new Set();
  if (!d || !(amt > 0)) return out;
  const near = (a, n) => a && Math.abs(daysFromTo(a.slice(0, 10), d)) <= n, norm = s => String(s || '').trim().toLowerCase();
  const peers = c => (st[c] || []).filter(x => x.id !== r.id && !skip.has(x.id) && Math.abs((Number(x.amount) || 0) - amt) < 0.005);
  let dup = null;
  if (coll === 'expenses' || coll === 'personalExpenses') {
    const who = coll === 'expenses' ? null : r.owner;
    dup = peers('expenses').concat(peers('personalExpenses')).find(x => near(x.date, 1) && (who === null || !x.owner || x.owner === who)
      && (norm(x.title) === norm(r.title) || norm(x.category) === norm(r.category)));
  } else if (coll === 'contributions') dup = peers('contributions').find(x => x.from === r.from && near(x.date, 1));
  else if (coll === 'personalIncomes') dup = peers('personalIncomes').find(x => x.owner === r.owner && near(x.date, 3));
  if (dup) out.push({ k: 'dup', other: dup });
  if (d > addDays(today, 7)) out.push({ k: 'future' });
  else if (d < addDays(today, -45)) out.push({ k: 'old' });
  const S = (st.settings || {}).modelStart || '';
  if (S && d < S) out.push({ k: 'beforeStart', start: S });
  if (r.category && (coll === 'expenses' || coll === 'personalExpenses')) {
    const same = (st[coll] || []).filter(x => x.id !== r.id && !skip.has(x.id) && x.category === r.category).map(x => Number(x.amount) || 0).filter(n => n > 0).sort((a, b) => a - b);
    if (same.length >= 5) {
      const median = same[Math.floor(same.length / 2)], x = Math.floor(amt / median);
      if (amt >= 1000 && x >= 10) out.push({ k: 'big', x, median });
    }
  }
  return out;
}

// --- v6.53: «Розподіл зарплати» — підказка, куди піти доходу ---
// owner p1|p2, amount — сума доходу, date — дата доходу. До наступного початку місяця бюджету.
// card — скільки скинути на спільну картку (як минулого місяця, мінус регулярні внески), goals — особисті цілі з дедлайном,
// rec — регулярні з власних грошей до кінця місяця (лише показ), left — що лишається собі, perDay — на день.
// v6.60: план «Куди йде дохід» — settings.personalSplit[p1|p2] = {shared, own, save}, без значення 55/25/20
const SPLIT_DEF = { shared: 55, own: 25, save: 20 };
function splitPlanOf(st, k) {
  const p = (((st || {}).settings || {}).personalSplit || {})[k];
  return p && [p.shared, p.own, p.save].every(n => n !== '' && n != null && isFinite(Number(n))) ? { shared: +p.shared, own: +p.own, save: +p.save } : Object.assign({}, SPLIT_DEF);
}

// v6.60: регулярні людини, що ще попереду з from до to включно (не сплачені): свої, свої внески на картку, спільні зі своїх
function personalUpcoming(st, owner, from, to) {
  const recs = [];
  if (!from || !to || to < from) return recs;
  (st.fixedExpenses || []).forEach(fx => {
    const kind = fx.kind === 'income' ? 'income' : fx.kind === 'contribution' ? 'contribution' : 'out';
    if (kind === 'income') return;
    // v6.75: особисте, яке оплачує партнер, — платіж того, хто платить (власнику він повертає через борг)
    const other = fx.payer === 'p1' || fx.payer === 'p2' ? fx.payer : '', personal = fx.scope === 'p1' || fx.scope === 'p2';
    const mine = personal ? (kind === 'out' && other && other !== fx.scope ? other === owner : fx.scope === owner) : (fx.payer === owner || (kind === 'contribution' && fx.from === owner));
    if (!mine) return;
    fxOccurrences(fx, from, to).forEach(o => { if (!paidKeyFor(fx, o)) recs.push({ title: fx.title, amount: Number(fx.amount) || 0, kind, date: o, ...(fx.type === 'savings' ? { goalId: fx.goalId || '' } : {}) }); });
  });
  return recs;
}

function paydayPlan(st, owner, amount, date) {
  const cur = curBudgetMonth(date), prev = curBudgetMonth(addDays(cur.from, -1)), to = cur.to;
  const inRange = (d, a, b) => d >= a && d <= b, r100 = v => Math.max(0, Math.round(v / 100) * 100);
  const recs = personalUpcoming(st, owner, date, to);
  const recContrib = recs.filter(r => r.kind === 'contribution').reduce((s, r) => s + r.amount, 0);
  const rec = recs.reduce((s, r) => s + r.amount, 0);
  const lastPut = (st.contributions || []).filter(c => c.from === owner && inRange(c.date || '', prev.from, prev.to)).reduce((s, c) => s + (Number(c.amount) || 0), 0);
  const thisPut = (st.contributions || []).filter(c => c.from === owner && inRange(c.date || '', cur.from, cur.to)).reduce((s, c) => s + (Number(c.amount) || 0), 0);
  let base = lastPut;
  if (!base) { // минулого місяця внесків не було — частка спільних витрат минулого місяця
    const pct = clampPct((st.settings || {}).p1Pct) / 100, share = owner === 'p1' ? pct : 1 - pct;
    base = (st.expenses || []).filter(e => inRange(e.date || '', prev.from, prev.to)).reduce((s, e) => s + (Number(e.amount) || 0), 0) * share;
  }
  let card = Math.min(r100(base - recContrib - thisPut), r100(amount - rec));
  // v6.80: регулярне відкладання в ціль, що ще попереду, — уже частина плану, вдруге не радимо
  const inGoal = id => recs.filter(r => r.goalId === id).reduce((s, r) => s + r.amount, 0), saving = recs.filter(r => r.goalId !== undefined).reduce((s, r) => s + r.amount, 0);
  const goals = [];
  (st.goals || []).filter(g => g.scope === owner && (g.target || 0) > (g.current || 0) && g.deadline && g.deadline > date).forEach(g => {
    const left = g.target - (g.current || 0) - inGoal(g.id), months = Math.max(1, Math.ceil(daysFromTo(date, g.deadline) / 30.44));
    goals.push({ id: g.id, title: g.title, amount: Math.max(0, Math.min(left, Math.ceil((g.target - (g.current || 0)) / months / 100) * 100 - inGoal(g.id))), deadline: g.deadline });
  });
  goals.splice(2);
  // v6.60: «спершу заплати собі» — у цілі щонайменше «Відкласти, %» з плану (якщо є незавершена ціль)
  const want = Math.max(0, r100(amount * splitPlanOf(st, owner).save / 100) - saving);
  let gSum = goals.reduce((s, g) => s + g.amount, 0);
  if (want > gSum) {
    const open = (st.goals || []).filter(g => g.scope === owner && (g.target || 0) > (g.current || 0));
    const g0 = goals.length ? open.find(g => g.id === goals[0].id) : open[0];
    if (g0) {
      if (!goals.length) goals.push({ id: g0.id, title: g0.title, amount: 0, deadline: g0.deadline || '' });
      const room = g0.target - (g0.current || 0) - inGoal(g0.id), add = Math.min(want - gSum, room - goals[0].amount);
      if (add > 0) { goals[0].amount += add; goals[0].plan = true; }
    }
  }
  let free = amount - card - rec - goals.reduce((s, g) => s + g.amount, 0);
  for (let i = goals.length - 1; i >= 0 && free < 0; i--) { const cut = Math.min(goals[i].amount, -free); goals[i].amount -= cut; free += cut; }
  if (free < 0) { const cut = Math.min(card, -free); card -= cut; free += cut; }
  const days = Math.max(1, daysFromTo(date, to) + 1);
  return { card: Math.max(0, card), goals, rec, recs, recContrib, left: Math.round(free), perDay: Math.floor(Math.max(0, free) / days), to, lastPut, want };
}

// v6.74: «Прогноз на місяць» у «Моє» — скільки грошей людині k треба на період from..to.
// Спільне: (спільні ліміти + «Непередбачене» + спільні регулярні, чия категорія без ліміту) × частка k (pctAt на from);
// свої: регулярні зі scope k і personalFixed (без ліміту на їхню категорію — інакше вони вже в ліміті) + особисті ліміти.
// shLim / myLim — результат limitsFor(...) (core.js curLimits), щоб брати ті самі ліміти, що й на екрані.
function personalForecast(st, k, from, to, shLim, myLim) {
  const num = v => Number(v) || 0, sum = a => a.reduce((t, x) => t + num(x.amount), 0);
  const has = (L, c) => !!c && !!L && Object.prototype.hasOwnProperty.call(L.lim || {}, c);
  const limSum = L => Object.values((L && L.lim) || {}).reduce((t, v) => t + num(v), 0) + num(L && L.other);
  const fxs = st.fixedExpenses || [], isOut = f => f.kind !== 'income' && f.kind !== 'contribution';
  const pct = pctAt(st.settings || {}, from), share = k === 'p1' ? pct : 1 - pct;
  const occ = f => fxOccurrences(f, from, to).length;
  const shBills = [];
  fxs.filter(f => (!f.scope || f.scope === 'shared') && isOut(f) && !has(shLim, f.category)).forEach(f => { const n = occ(f); if (n) shBills.push({ title: f.title, amount: n * num(f.amount) }); });
  const shLimits = limSum(shLim), sharedNeed = shLimits + sum(shBills);
  const myShare = Math.round(sharedNeed * share);
  const put = sum((st.contributions || []).filter(c => c.from === k && String(c.date || '') >= from && String(c.date || '') <= to));
  const bills = [];
  // v6.75: свої платежі, крім тих, що оплачує партнер, + особисті партнера, які платить k
  const payerOf = f => (f.payer === 'p1' || f.payer === 'p2') ? f.payer : f.scope;
  fxs.filter(f => (f.scope === 'p1' || f.scope === 'p2') && payerOf(f) === k && isOut(f) && !(f.scope === k && has(myLim, f.category))).forEach(f => { const n = occ(f); if (n) bills.push({ title: f.title, amount: n * num(f.amount) }); });
  (((st.personalFixed || {})[k]) || []).filter(f => !has(myLim, f.category)).forEach(f => { if (num(f.amount) > 0) bills.push({ title: f.title, amount: num(f.amount) }); });
  const billsSum = sum(bills), ownLimits = limSum(myLim);
  const incomePlan = fxs.filter(f => f.scope === k && f.kind === 'income').reduce((t, f) => t + occ(f) * num(f.amount), 0);
  return { share, shLimits, shBills, sharedNeed, myShare, put, toPut: Math.max(0, myShare - put), bills, billsSum, ownLimits, need: myShare + billsSum + ownLimits, incomePlan };
}

// v6.80: платіж із виписки чи телефона = регулярний платіж?
const fxPayer = fx => fx.scope === 'p1' || fx.scope === 'p2' ? (fx.payer === 'card' || fx.payer === 'p1' || fx.payer === 'p2' ? fx.payer : fx.scope) : (fx.payer || 'card');
// Чи міг цей платіж пройти карткою owner (p1|p2|card): 2 — так і заплановано, 1 — платить інший (тоді потрібна схожа назва), 0 — ні
function billFits(fx, isIn, owner) {
  if (fx.kind === 'contribution') return isIn ? (owner === 'card' ? 2 : 0) : (fx.scope === owner ? 2 : 0);
  if (fx.kind === 'income') return isIn && fx.scope === owner ? 2 : 0;
  if (isIn) return 0;
  if (fxPayer(fx) === owner) return 2;
  return owner === 'card' || !fx.scope || fx.scope === 'shared' || fx.scope === owner ? 1 : 0; // особисте партнера в чужій виписці не показуємо
}
const BILL_LAT = { а: 'a', б: 'b', в: 'v', г: 'h', ґ: 'g', д: 'd', е: 'e', є: 'ie', ж: 'zh', з: 'z', и: 'y', і: 'i', ї: 'i', й: 'i', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch', ь: '', ю: 'iu', я: 'ia' };
const BILL_STOP = /^(оплат|плат[іи]ж|плата|переказ|послуг|рахун|картк|внесо|регул|місяч|щоміс|особис|спільн|payme|monob|моноб|приват|privat)/;
const billWords = s => String(s || '').toLowerCase().split(/[^a-zа-яіїєґ0-9]+/).filter(w => w.length >= 4 && !/^\d+$/.test(w) && !BILL_STOP.test(w)).map(w => w.replace(/[а-яіїєґ]/g, c => BILL_LAT[c] === undefined ? c : BILL_LAT[c]).slice(0, 5));
const billNameHit = (a, b) => { const B = billWords(b); return billWords(a).some(w => B.indexOf(w) >= 0); };
// Найближчий до дати термін платежу, не далі n днів → { occ, key (сплачено), days } | null
function billNear(fx, date, n) {
  const w = fx.frequency === 'week' ? Math.min(n, 3) : n;
  return fxOccurrences(fx, addDays(date, -w), addDays(date, w)).map(o => ({ occ: o, key: paidKeyFor(fx, o), days: Math.abs(daysFromTo(o, date)) })).sort((a, b) => a.days - b.days || (a.occ < b.occ ? -1 : 1))[0] || null;
}
// items: [{ amount, date, title, isIn, cat?, rule? }] — cat: здогад категорії магазину; rule: id регулярного, який вибрали минулого разу ('' — не регулярний).
// Повертає масив тієї ж довжини: { fx, occ, key, sure } | null; кожен термін — лише одній операції; sure = збіглася назва або минулий вибір.
function matchBills(st, items, owner) {
  const out = items.map(() => null), used = {}, pairs = [];
  items.forEach((it, i) => {
    if (it.rule === '') return;
    (st.fixedExpenses || []).forEach(fx => {
      const plan = Number(fx.amount) || 0, fit = billFits(fx, it.isIn, owner);
      if (!fit || !(plan > 0)) return;
      const name = it.rule === fx.id || billNameHit(fx.title, it.title), diff = Math.abs(plan - it.amount), exact = diff < 0.005;
      if (it.rule && it.rule !== fx.id && (st.fixedExpenses || []).some(x => x.id === it.rule)) return;
      if (name ? diff > plan * 0.35 + 0.005 : !exact || fit < 2 || (it.cat && it.cat !== 'Інше' && it.cat !== fx.category)) return;
      const n = billNear(fx, it.date, name ? 14 : 5); if (!n) return;
      pairs.push({ i, fx, n, name, id: fx.id + '|' + n.occ, score: (it.rule === fx.id ? 200 : 0) + (exact ? 50 : 40 * (1 - diff / plan)) - n.days });
    });
  });
  const take = p => { out[p.i] = { fx: p.fx, occ: p.n.occ, key: p.n.key, sure: p.name }; used[p.id] = 1; }, free = p => !out[p.i] && !used[p.id];
  pairs.filter(p => p.name).sort((a, b) => b.score - a.score).forEach(p => { if (free(p)) take(p); });
  // без назви — лише коли варіант один: дві однакові суми поруч не вгадуємо
  const rest = pairs.filter(p => !p.name && free(p));
  rest.filter(p => !rest.some(q => q !== p && (q.i === p.i || q.id === p.id))).forEach(take);
  return out;
}

// v6.79: «Нові з картки» — чи схожий платіж уже записано (або чекає з іншого сповіщення чи телефона). Лише підказка, нічого не ховає.
// Свої записи — та сама сума й дата ±1 день; записи з телефона — до 10 хв, або той самий день під іншою назвою. → { title, date, wait, who } | null
function inboxTwin(it, st, waiting) {
  if (!it || it.src === 'test' || !(it.amount > 0)) return null;
  const same = a => Math.abs((Number(a) || 0) - it.amount) < 0.005, day = toLocalISO(new Date(it.ts)), near = [addDays(day, -1), day, addDays(day, 1)];
  const norm = s => String(s || '').trim().toLowerCase();
  const phone = (ts, title) => Math.abs(ts - it.ts) <= 6e5 || (toLocalISO(new Date(ts)) === day && norm(title) !== norm(it.merchant));
  const lists = it.kind === 'in' ? ['personalIncomes', 'incomes', 'contributions', 'settlements'] : ['expenses', 'personalExpenses', 'contributions', 'settlements'];
  for (const l of lists) for (const r of st[l] || []) {
    if (!r || !same(r.amount) || r.bank === 'inbox:' + it.id) continue;
    const title = r.title || r.source || r.note || r.category || (l === 'settlements' ? 'Повернення боргу' : l === 'contributions' ? 'Внесок на картку' : '');
    const fromPhone = r.ts && String(r.bank || '').indexOf('inbox:') === 0;
    if (fromPhone ? phone(r.ts, title) : near.indexOf(r.date) >= 0 || near.indexOf(r.paidOn) >= 0) return { title, date: r.paidOn || r.date, wait: false };
  }
  // серед тих, що чекають, позначаємо лише пізніший із пари
  const w = (waiting || []).find(x => x && x.id !== it.id && x.src !== 'test' && (x.kind || '') === (it.kind || '') && same(x.amount) && (x.ts < it.ts || (x.ts === it.ts && x.id < it.id)) && phone(x.ts, x.merchant));
  return w ? { title: w.merchant, date: toLocalISO(new Date(w.ts)), wait: true, who: w.who } : null;
}
