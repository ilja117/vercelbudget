// npm test: аудит v6.62.1 — числа сходяться між собою на сотнях випадкових наборів записів
// (борг, картка, «Історія рахунку», межі місяців, гроші на день). Зерно стале — результат той самий щоразу.
import test from 'node:test';
import assert from 'node:assert/strict';
import { runInThisContext as V } from 'node:vm';
import calc from './calc.mjs';

const { v4Balance, v4Card, v4CardUntil, v4Includer, ledgerOf, ledgerBalAt, ledgerSteps, dailyPlan } = calc;
const addDays = V('addDays'), monthKeyOf = V('monthKeyOf'), monthFrom = V('monthFrom'), monthEnd = V('monthEnd');
let D = 6;
globalThis.monthStartDay = () => D;

let seed = 1;
const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = a => a[Math.floor(R() * a.length)], amt = () => Math.round(R() * 5000) + 1;
const day = () => `2026-${String(1 + Math.floor(R() * 12)).padStart(2, '0')}-${String(1 + Math.floor(R() * 28)).padStart(2, '0')}`;
const sum = a => a.reduce((t, x) => t + x, 0), near = (a, b) => Math.abs(a - b) < 0.02;

function randomState() {
  const st = { settings: { modelStart: R() < .5 ? '' : day(), cardStart: R() < .5 ? 0 : amt(), p1Pct: pick([50, 60, 30, 100, 0]), pctFrom: R() < .3 ? { [day()]: pick([40, 70]) } : undefined },
    contributions: [], expenses: [], personalExpenses: [], settlements: [], personalIncomes: [] };
  const n = 5 + Math.floor(R() * 25);
  for (let i = 0; i < n; i++) {
    const d = day(), po = R() < .2 ? day() : undefined, r = R();
    if (r < .25) st.contributions.push({ id: 'c' + i, from: pick(['p1', 'p2', 'p2', 'adj']), date: d, amount: amt(), paidOn: po });
    else if (r < .6) st.expenses.push({ id: 'e' + i, payer: pick(['card', 'card', 'p1', 'p2']), date: d, amount: amt(), paidOn: po, kind: R() < .1 ? 'savings' : undefined });
    else if (r < .8) st.personalExpenses.push({ id: 'pe' + i, owner: pick(['p1', 'p2']), date: d, amount: amt(), fromCard: R() < .4, paidBy: R() < .2 ? pick(['p1', 'p2']) : undefined, paidOn: po });
    else if (r < .9) { const f = pick(['p1', 'p2']); st.settlements.push({ id: 's' + i, from: f, to: f === 'p1' ? 'p2' : 'p1', date: d, amount: amt() }); }
    else st.personalIncomes.push({ id: 'pi' + i, owner: pick(['p1', 'p2']), date: d, amount: amt() });
  }
  return st;
}

test('500 випадкових наборів: борг, картка, рахунок, місяці, гроші на день сходяться', () => {
  for (let it = 0; it < 500; it++) {
    D = pick([1, 6, 15, 28]);
    const st = randomState(), inc = v4Includer(st), ctx = JSON.stringify(st.settings);
    // борг: «заплачено» разом = «частки» разом = усі спільні витрати
    const b = v4Balance(st), shared = sum(st.expenses.filter(inc).map(e => e.amount));
    assert.ok(near(b.put.p1 + b.put.p2, b.fair.p1 + b.fair.p2), 'заплачено = частки ' + ctx);
    assert.ok(near(b.fair.p1 + b.fair.p2, shared), 'частки = спільні витрати ' + ctx);
    // картка: незалежний підрахунок
    const card = (Number(st.settings.cardStart) || 0) + sum(st.contributions.filter(inc).map(c => c.amount))
      - sum(st.expenses.filter(inc).filter(e => e.payer === 'card').map(e => e.amount)) - sum(st.personalExpenses.filter(inc).filter(e => e.fromCard).map(e => e.amount));
    assert.ok(near(v4Card(st), card), 'картка ' + ctx);
    // «Історія рахунку» картки = картка на будь-який день
    const L = ledgerOf(st, 'card');
    assert.ok(near(ledgerBalAt(L, '2099-01-01'), card), 'рахунок = картка ' + ctx);
    const d1 = day();
    assert.ok(near(ledgerBalAt(L, d1), v4CardUntil(st, d1)), 'рахунок на ' + d1 + ' ' + ctx);
    const ls = ledgerSteps(L, d1, addDays(d1, 20));
    assert.ok(near(ls.start + sum(ls.groups.map(g => g.sum)), ls.end), '«Звідки різниця» сходиться ' + ctx);
    // місяць бюджету: день належить своєму місяцю, місяці йдуть без проміжків
    const d2 = day(), mk = monthKeyOf(d2);
    assert.ok(monthFrom(mk) <= d2 && d2 <= monthEnd(mk), 'день у своєму місяці, D=' + D + ' ' + d2);
    assert.equal(monthFrom(monthKeyOf(addDays(monthEnd(mk), 1))), addDays(monthEnd(mk), 1), 'місяці без проміжків, D=' + D);
    // гроші на день не більші за гроші на картці
    const t = day(), dp = dailyPlan(st, t);
    assert.ok(dp.from <= t && t <= dp.to && dp.left >= 1, 'поточний місяць, D=' + D + ' ' + t);
    if (dp.card > 0) assert.ok(dp.perDay * dp.left <= dp.card + 0.01, 'на день × днів ≤ картка');
  }
});
