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

test('debtHistory: останній рядок дорівнює боргу зараз, зміни сходяться', () => {
  const { debtHistory, v4Balance } = calc;
  const st = {
    settings: { p1Pct: 50, cardStart: 0 },
    contributions: [{ id: 'c1', from: 'p1', date: '2026-12-01', amount: 1000 }],
    expenses: [{ id: 'e1', date: '2026-12-02', amount: 1000, payer: 'card' }, { id: 'e2', date: '2026-12-03', amount: 400, payer: 'p2' }],
    personalExpenses: [],
    settlements: [{ id: 's1', date: '2026-12-05', from: 'p2', to: 'p1', amount: 300 }]
  };
  const h = debtHistory(st);
  assert.equal(h[h.length - 1].d1, Math.round(v4Balance(st).diff1));
  assert.equal(h.reduce((t, r) => t + r.delta, 0), h[h.length - 1].d1);
  assert.equal(h.find(r => r.date === '2026-12-02').d1, 500);
  assert.equal(h.find(r => r.date === '2026-12-03').d1, 300);
  assert.equal(h[h.length - 1].st.length, 1);
  assert.equal(h[h.length - 1].d1, 0);
});

test('debtDayDetail: зсуви записів дня дають зміну боргу за день', () => {
  const { debtHistory, debtDayDetail } = calc;
  const st = {
    settings: { p1Pct: 40, cardStart: 0 },
    contributions: [{ id: 'c1', from: 'p1', date: '2026-12-01', amount: 3000 }, { id: 'c2', from: 'p2', date: '2026-12-02', amount: 2000 }],
    expenses: [{ id: 'e1', date: '2026-12-02', amount: 1000, payer: 'card' }, { id: 'e2', date: '2026-12-02', amount: 700, payer: 'p2' }, { id: 'e3', date: '2026-12-03', amount: 4500, payer: 'card' }],
    personalExpenses: [{ id: 'q', owner: 'p1', date: '2026-12-03', amount: 300, fromCard: true }, { id: 'q2', owner: 'p2', date: '2026-12-03', amount: 200, paidBy: 'p1' }],
    settlements: [{ id: 's1', date: '2026-12-03', from: 'p2', to: 'p1', amount: 100 }]
  };
  debtHistory(st).forEach(r => {
    const s = debtDayDetail(st, r.date).reduce((t, x) => t + x.eff, 0);
    assert.ok(Math.abs(s - r.delta) < 1.01, r.date + ': ' + s + ' vs ' + r.delta);
  });
  const e2 = debtDayDetail(st, '2026-12-02').find(x => x.x.id === 'e2');
  assert.equal(e2.eff, -280); // p2 заплатив 700, частка p1 — 40% = 280 → на бік p2
});

test('monthInsights: разом, найбільша категорія, найдорожчий день, різниця з тими самими днями', () => {
  const st = { expenses: [
    { id: 'a', date: '2026-12-07', amount: 300, category: 'Кафе' },
    { id: 'b', date: '2026-12-08', amount: 900, category: 'Продукти' },
    { id: 'c', date: '2026-12-08', amount: 100, category: 'Продукти' },
    { id: 'd', date: '2026-12-09', amount: 500, category: 'Відкладено', kind: 'savings' },
    { id: 'e', date: '2026-11-07', amount: 400, category: 'Продукти' },
    { id: 'f', date: '2026-11-20', amount: 999, category: 'Продукти' }
  ], settings: { monthStartDay: 6 } };
  globalThis.state = st;
  const r = calc.monthInsights(st, '2026-12', '2026-11', 5);
  assert.equal(r.total, 1300);
  assert.deepEqual(r.top, { c: 'Продукти', sum: 1000, pct: 77 });
  assert.equal(r.delta, 900); // 1300 проти 400 за перші 5 днів
  assert.deepEqual(r.day, { d: '2026-12-08', v: 1000 });
  assert.equal(calc.monthInsights(st, '2027-01', '2026-12', 0), null);
});
