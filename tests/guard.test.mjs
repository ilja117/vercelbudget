// npm test: підказки після запису (v6.49, guardCheck)
import test from 'node:test';
import assert from 'node:assert/strict';
import calc from './calc.mjs';
const { guardCheck } = calc;
globalThis.monthStartDay = () => 6;
const T = '2026-12-12';
const st = {
  settings: { modelStart: '2026-11-06' },
  expenses: [{ id: 'a', date: '2026-12-11', title: 'Сільпо', category: 'Продукти', amount: 1240 }, ...[300, 450, 500, 800, 900].map((n, i) => ({ id: 'p' + i, date: '2026-12-0' + (i + 1), title: 'АТБ', category: 'Продукти', amount: n }))],
  personalExpenses: [{ id: 'm', owner: 'p1', date: '2026-12-11', title: 'Кава', category: 'Кава', amount: 95 }],
  personalIncomes: [{ id: 'i', owner: 'p1', date: '2026-12-05', amount: 21000 }],
  contributions: [{ id: 'c', from: 'p2', date: '2026-12-07', amount: 6000 }]
};
const ks = (coll, r) => guardCheck(st, coll, r, T).map(w => w.k);

test('дубль: та сама сума, день поруч, та сама назва чи категорія', () => {
  assert.deepEqual(ks('expenses', { id: 'n', date: T, title: 'сільпо ', category: 'Інше', amount: 1240 }), ['dup']);
  assert.deepEqual(ks('expenses', { id: 'n', date: '2026-12-09', title: 'Сільпо', category: 'Продукти', amount: 1240 }), []);
  assert.deepEqual(ks('personalExpenses', { id: 'n', owner: 'p2', date: T, title: 'Кава', amount: 95 }), []);
  assert.deepEqual(ks('personalExpenses', { id: 'n', owner: 'p1', date: T, title: 'Кава', amount: 95 }), ['dup']);
  assert.deepEqual(ks('contributions', { id: 'n', from: 'p2', date: '2026-12-08', amount: 6000 }), ['dup']);
  assert.deepEqual(ks('contributions', { id: 'n', from: 'p1', date: '2026-12-08', amount: 6000 }), []);
  assert.deepEqual(ks('personalIncomes', { id: 'n', owner: 'p1', date: '2026-12-08', amount: 21000 }), ['dup']);
  assert.deepEqual(guardCheck(st, 'expenses', st.expenses[0], T), [], 'сам із собою не дубль');
});
test('дати й «Облік з»', () => {
  assert.deepEqual(ks('expenses', { id: 'n', date: '2026-12-19', amount: 10 }), []);
  assert.deepEqual(ks('expenses', { id: 'n', date: '2026-12-20', amount: 10 }), ['future']);
  assert.deepEqual(ks('expenses', { id: 'n', date: '2025-12-12', amount: 10 }), ['old', 'beforeStart']);
  assert.deepEqual(ks('personalIncomes', { id: 'n', owner: 'p2', date: '2026-11-05', amount: 10 }), ['beforeStart']);
});
test('зайвий нуль: у 10+ разів більше за медіану категорії (від 5 записів, від 1000)', () => {
  const w = guardCheck(st, 'expenses', { id: 'n', date: T, category: 'Продукти', amount: 8000 }, T);
  assert.deepEqual(w.map(x => x.k), ['big']); assert.equal(w[0].x, 10); assert.equal(w[0].median, 800);
  assert.deepEqual(ks('expenses', { id: 'n', date: T, category: 'Продукти', amount: 7000 }), []);
});
