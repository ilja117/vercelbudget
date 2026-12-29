// npm test: «Рахунок» (v6.48) — сума після кожного запису сходиться з картою (v4Card) і з «Вільним залишком» (personalOf)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInThisContext } from 'node:vm';
import calc from './calc.mjs';

const { ledgerOf, ledgerRun, ledgerBalAt, ledgerSeries, ledgerSteps, v4Card, v4CardUntil, v4Lent } = calc;
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
globalThis.monthStartDay = () => 6;

const st = {
  settings: { modelStart: '2026-11-06', cardStart: 1000 },
  contributions: [{ id: 'c1', date: '2026-11-06', from: 'p1', amount: 5000 }, { id: 'c2', date: '2026-11-07', from: 'p2', amount: 4000 }, { id: 'c3', date: '2026-12-10', from: 'p1', amount: 3000 }, { id: 'c0', date: '2026-10-01', from: 'p1', amount: 999 }],
  expenses: [{ id: 'e1', date: '2026-11-10', payer: 'card', amount: 850, category: 'Продукти' }, { id: 'e2', date: '2026-11-12', payer: 'p2', amount: 600 },
    { id: 'e3', date: '2026-10-28', paidOn: '2026-11-08', payer: 'card', amount: 300 }, { id: 'e4', date: '2026-12-20', payer: 'card', amount: 2400, title: 'Оренда' }],
  personalExpenses: [{ id: 'x1', owner: 'p1', date: '2026-11-15', amount: 200, fromCard: true }, { id: 'x2', owner: 'p1', date: '2026-11-16', amount: 500 },
    { id: 'x3', owner: 'p2', date: '2026-11-20', amount: 150, paidBy: 'p1' }, { id: 'x4', owner: 'p2', date: '2026-12-01', amount: 1000, kind: 'savings' }],
  personalIncomes: [{ id: 'i1', owner: 'p1', date: '2026-11-25', amount: 20000 }, { id: 'i2', owner: 'p2', date: '2026-11-08', amount: 15000 }, { id: 'i3', owner: 'p2', date: '2026-10-20', amount: 7777 }],
  settlements: [{ id: 's1', date: '2026-12-02', from: 'p2', to: 'p1', amount: 700 }]
};

test('картка: остання сума = v4Card, на кожен день = v4CardUntil', () => {
  const L = ledgerOf(st, 'card'), run = ledgerRun(L);
  assert.equal(run[run.length - 1].after, v4Card(st));
  for (let d = '2026-11-01'; d <= '2026-12-31'; d = addDays(d, 1)) assert.equal(ledgerBalAt(L, d), v4CardUntil(st, d), d);
  assert.equal(run[0].before, 1000);
  run.forEach((x, i) => { if (i) assert.equal(x.before, run[i - 1].after); });
  assert.ok(!L.items.some(x => x.ref && x.ref.id === 'c0'), 'внесок до «Облік з» не рахується');
});

// personalOf з personal.js — той самий код, що в застосунку
const src = readFileSync(new URL('../public/js/personal.js', import.meta.url), 'utf8');
const grab = name => { const i = src.indexOf('    function ' + name + '('); const j = src.indexOf('\n    }\n', i); assert.ok(i > 0 && j > i, name); return src.slice(i, j + 6); };
let range = null, period = { start: new Date(2026, 11, 6, 12), end: new Date(2026, 0 + 12, 5 + 31, 12) };
Object.assign(globalThis, {
  state: st, sumBy: (a, f) => a.reduce((t, x) => t + f(x), 0), personalRangeOf: () => range,
  getPeriodRange: () => period, filterByPeriod: a => (a || []).filter(x => x.date >= calc.toLocalISO(period.start) && x.date <= calc.toLocalISO(period.end)), v4Lent
});
runInThisContext(grab('filterPersonal') + grab('personalAnchorOf') + grab('personalCarryOf') + grab('personalOf') + '\nglobalThis.personalOf = personalOf;');

test('свої гроші: на кінець періоду = «Вільний залишок» (personalOf.total), з і без звірки, і з «Свій період»', () => {
  const check = () => ['p1', 'p2'].forEach(k => {
    const end = range ? range.to : calc.toLocalISO(period.end);
    assert.equal(ledgerBalAt(ledgerOf(st, k), end), globalThis.personalOf(k).total, k + JSON.stringify({ range, a: st.personalAnchor }));
  });
  period = { start: new Date(2026, 10, 6, 12), end: new Date(2026, 11, 5, 12) }; check();
  period = { start: new Date(2026, 11, 6, 12), end: new Date(2027, 0, 5, 12) }; check();
  st.personalAnchor = { p1: { date: '2026-11-20', amount: 3000 }, p2: { date: '2026-12-08', amount: -50 } }; check();
  assert.equal(ledgerBalAt(ledgerOf(st, 'p1'), '2026-11-20'), 3000);
  range = { from: '2026-11-15', to: '2026-12-03' }; check();
  range = null; delete st.personalAnchor;
});

test('особисте, оплачене партнером: у власника мінус і плюс, у платника мінус', () => {
  const a = ledgerOf(st, 'p2').items.filter(x => x.ref && x.ref.id === 'x3'), b = ledgerOf(st, 'p1').items.filter(x => x.ref && x.ref.id === 'x3');
  assert.deepEqual(a.map(x => x.amount).sort(), [-150, 150]);
  assert.deepEqual(b.map(x => x.amount), [-150]);
});

test('графік і «звідки різниця» сходяться', () => {
  for (const acc of ['card', 'p1', 'p2']) {
    const L = ledgerOf(st, acc), s = ledgerSeries(L, '2026-11-01', '2026-12-31');
    assert.equal(s.length, 61);
    s.forEach(p => assert.equal(p.v, ledgerBalAt(L, p.d)));
    const w = ledgerSteps(L, '2026-11-10', '2026-12-10');
    assert.equal(Math.round((w.start + w.groups.reduce((t, g) => t + g.sum, 0)) * 100) / 100, w.end, acc);
  }
});

// v6.78: один порядок «новіші зверху» для головної, «Витрат» і суми після запису
test('порядок у межах дня: за часом створення, не за місцем у масиві; регулярні — перші в дні', () => {
  const { recStamp, ledgerSort } = calc, newerFirst = runInThisContext('newerFirst'), d = '2026-12-20';
  const bk = (n, t) => 'bk_' + t.toString(36) + '_0_' + n;
  const ids = ['exp_fx_fx_1799999999999_2026-12-20', '1766200000000', 'ct_1766200000001', bk(2, 1766200000002), bk(10, 1766200000002), '1766200000009'];
  assert.equal(recStamp({ id: ids[0] }), 0); assert.equal(recStamp({ id: '1' }), 0); assert.equal(recStamp(null), 0);
  assert.equal(recStamp({ id: 'ib_9f', ts: 5 }), 5);
  const shuffled = [3, 0, 5, 2, 4, 1].map((k, i) => ({ id: ids[k], date: d, i }));
  assert.deepEqual(shuffled.slice().sort(newerFirst).map(x => x.id), ids.slice().reverse());
  const L = ledgerSort(shuffled.map(x => ({ date: d, amount: -1, ref: x, i: x.i })));
  assert.deepEqual(L.map(x => x.ref.id), ids);
});
