// npm test: «Прогноз на місяць» у «Моє» (v6.74, personalForecast)
import test from 'node:test';
import assert from 'node:assert/strict';
import calc from './calc.mjs';
const { personalForecast, limitsFor } = calc;
globalThis.monthStartDay = () => 6;
const F = '2026-12-06', T = '2027-01-05';
const st = () => ({
  settings: { p1Pct: 60, categoryLimits: { 'Продукти': 10000, 'Комуналка': 3000 } },
  personalCategoryLimits: { p1: { 'Кафе': 2000 } },
  contributions: [{ id: 'c1', from: 'p1', date: '2026-12-07', amount: 5000 }, { id: 'c0', from: 'p1', date: '2026-11-30', amount: 9999 }],
  fixedExpenses: [
    { id: 'r', title: 'Оренда', amount: 12000, frequency: 'month', startDate: '2026-01-10' },
    { id: 'u', title: 'Світло', amount: 800, frequency: 'month', startDate: '2026-01-10', category: 'Комуналка' },
    { id: 'k', title: 'Кредит', amount: 3000, frequency: 'month', startDate: '2026-01-20', scope: 'p1' },
    { id: 'z', title: 'Кава щодня', amount: 100, frequency: 'month', startDate: '2026-01-20', scope: 'p1', category: 'Кафе' },
    { id: 'i', title: 'Зарплата', amount: 40000, frequency: 'month', startDate: '2026-01-08', scope: 'p1', kind: 'income' }
  ],
  personalFixed: { p1: [{ id: 'pf', title: 'Інтернет', amount: 300 }] }
});
const run = (s, k) => personalForecast(s, k, F, T, limitsFor(s, 'shared', F, T, 1), limitsFor(s, k, F, T, 1));

test('частка спільного: ліміти + платежі без ліміту, × частка внесків', () => {
  const f = run(st(), 'p1');
  assert.equal(f.sharedNeed, 13000 + 12000); // «Світло» вже в ліміті «Комуналка»
  assert.equal(f.myShare, 15000);
  assert.equal(f.put, 5000);
  assert.equal(f.toPut, 10000);
  assert.equal(run(st(), 'p2').myShare, 10000);
});
test('свої: кредит і передплата, платіж у категорії з лімітом не двічі; дохід за планом', () => {
  const f = run(st(), 'p1');
  assert.deepEqual(f.bills.map(b => b.title), ['Кредит', 'Інтернет']);
  assert.equal(f.billsSum, 3300);
  assert.equal(f.ownLimits, 2000);
  assert.equal(f.need, 15000 + 3300 + 2000);
  assert.equal(f.incomePlan, 40000);
});
test('v6.75: особисте, яке оплачує партнер, — у прогнозі того, хто платить', () => {
  const s = st();
  s.fixedExpenses.push({ id: 'b', title: 'Чоботи', amount: 1350, frequency: 'month', startDate: '2026-01-22', scope: 'p2', payer: 'p1', category: 'Одяг' });
  assert.ok(run(s, 'p1').bills.some(b => b.title === 'Чоботи'));
  assert.ok(!run(s, 'p2').bills.some(b => b.title === 'Чоботи'));
  const up = calc.personalUpcoming(s, 'p1', F, T).map(r => r.title), up2 = calc.personalUpcoming(s, 'p2', F, T).map(r => r.title);
  assert.ok(up.includes('Чоботи') && !up2.includes('Чоботи'));
});
