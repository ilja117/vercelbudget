// npm test: «Розподіл зарплати» (v6.53, paydayPlan)
import test from 'node:test';
import assert from 'node:assert/strict';
import calc from './calc.mjs';
const { paydayPlan } = calc;
globalThis.monthStartDay = () => 6;
const D = '2026-12-06';
const base = () => ({
  settings: { p1Pct: 50 },
  contributions: [{ id: 'c1', from: 'p1', date: '2026-11-07', amount: 19000 }, { id: 'c2', from: 'p2', date: '2026-11-08', amount: 19000 }],
  expenses: [{ id: 'e', date: '2026-11-10', amount: 30000 }],
  fixedExpenses: [
    { id: 'f1', title: 'Spotify', amount: 150, frequency: 'month', startDate: '2026-01-20', scope: 'p1' },
    { id: 'f2', title: 'Спортзал', amount: 1350, frequency: 'month', startDate: '2026-01-15', scope: 'p1' },
    { id: 'f3', title: 'Нетфлікс', amount: 300, frequency: 'month', startDate: '2026-01-15', scope: 'p2' },
    { id: 'f4', title: 'Зарплата', amount: 48000, frequency: 'month', startDate: '2026-01-06', scope: 'p1', kind: 'income' }
  ],
  goals: [{ id: 'g', scope: 'p1', title: 'Карпати', target: 30000, current: 0, deadline: '2027-06-01' }]
});

test('як минулого місяця: 19 000 на картку, регулярні, ціль, решта собі', () => {
  const p = paydayPlan(base(), 'p1', 48000, D);
  assert.equal(p.card, 19000);
  assert.equal(p.rec, 1500);
  assert.equal(p.goals.length, 1);
  assert.equal(p.goals[0].amount, 5000); // 30 000 за 6 місяців
  assert.equal(p.left, 48000 - 19000 - 1500 - 5000);
  assert.equal(p.perDay, Math.floor(22500 / 31)); // 6.12–5.01
  assert.equal(p.card + p.rec + p.goals[0].amount + p.left, 48000);
});

test('уже скинув цього місяця або є регулярний внесок — пропонує менше', () => {
  const st = base();
  st.contributions.push({ id: 'c3', from: 'p1', date: '2026-12-06', amount: 4000 });
  st.fixedExpenses.push({ id: 'f5', title: 'На картку', amount: 5000, frequency: 'month', startDate: '2026-01-20', scope: 'p1', kind: 'contribution' });
  const p = paydayPlan(st, 'p1', 48000, D);
  assert.equal(p.card, 10000); // 19 000 − 4 000 − 5 000
  assert.equal(p.rec, 6500);
});

test('без внесків минулого місяця — частка спільних витрат', () => {
  const st = base(); st.contributions = []; st.settings.p1Pct = 60;
  assert.equal(paydayPlan(st, 'p1', 48000, D).card, 18000);
  assert.equal(paydayPlan(st, 'p2', 48000, D).card, 12000);
});

test('малий дохід: не більше, ніж прийшло; спершу ріже ціль', () => {
  const p = paydayPlan(base(), 'p1', 20000, D);
  assert.ok(p.left >= 0);
  assert.equal(p.card + p.rec + p.goals.reduce((s, g) => s + g.amount, 0) + p.left, 20000);
  assert.equal(p.card, 18500);
  assert.equal(p.goals[0].amount, 0);
});
