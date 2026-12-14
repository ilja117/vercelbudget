// npm test: календар платежів (v6.65) — гроші на картці після кожного непроведеного платежу
import test from 'node:test';
import assert from 'node:assert/strict';
import calc from './calc.mjs';

const { payCalendar, fxCardEffect, v4Card } = calc;
globalThis.monthStartDay = () => 6;

test('payCalendar: старт — гроші на картці, далі по датах', () => {
  const st = {
    settings: { cardStart: 0 },
    contributions: [{ id: 'c1', from: 'p1', date: '2026-12-07', amount: 20000 }],
    expenses: [{ id: 'e1', date: '2026-12-08', amount: 2000, payer: 'card' }],
    personalExpenses: [],
    fixedExpenses: [
      { id: 'r', title: 'Оренда', amount: 15000, frequency: 'month', startDate: '2026-11-25', scope: 'shared', payer: 'card' },
      { id: 'c', title: 'Внесок', kind: 'contribution', amount: 5000, frequency: 'month', startDate: '2026-11-28', scope: 'p2' },
      { id: 's', title: 'Spotify', amount: 200, frequency: 'month', startDate: '2026-11-10', scope: 'shared', payer: 'card', paidPeriods: ['2026-12-10'] },
      { id: 'o', title: 'Своє', amount: 900, frequency: 'month', startDate: '2026-11-12', scope: 'p1', payer: 'p1' },
      { id: 'k', title: 'Зі спільної', amount: 300, frequency: 'month', startDate: '2026-11-12', scope: 'p2', payer: 'card' }
    ]
  };
  assert.equal(v4Card(st), 18000);
  const pc = payCalendar(st, '2026-12-06', '2027-01-05', '2026-12-14');
  assert.equal(pc.start, 18000);
  const by = Object.fromEntries(pc.rows.map(r => [r.fx.id, r]));
  assert.equal(by.s.paid, true); assert.equal(by.s.card, undefined);
  // 12-го прострочені рахуються сьогодні: своє зі своїх — 0, зі спільної −300
  assert.equal(by.o.at, '2026-12-14'); assert.equal(by.o.eff, 0);
  assert.equal(by.k.card, 17700);
  assert.equal(by.r.card, 2700);
  assert.equal(by.c.card, 7700);
  assert.equal(pc.end, 7700);
  assert.equal(pc.min, 2700);
  assert.equal(fxCardEffect({ kind: 'income', amount: 5 }), 0);
  assert.equal(fxCardEffect({ scope: 'shared', amount: 5 }), -5);
  // минулий період — без грошей на картці
  assert.equal(payCalendar(st, '2026-11-06', '2026-12-05', '2026-12-14').live, false);
});
