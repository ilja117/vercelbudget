// npm test: пошук за сумою у списках і сума підписок за 12 місяців (v6.78)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInThisContext } from 'node:vm';
import './calc.mjs';

const grab = (file, name) => { const s = readFileSync(new URL('../public/js/' + file, import.meta.url), 'utf8'), i = s.indexOf('    function ' + name + '('), j = s.indexOf('\n    }\n', i); assert.ok(i > 0 && j > i, name); return s.slice(i, j + 6); };
Object.assign(globalThis, { getCurrency: () => '₴', nameOfAny: v => v || '', monthStartDay: () => 6 });
runInThisContext(grab('core.js', 'amountQuery') + grab('core.js', 'filterList') + grab('recurring.js', 'subsOf') + '\nglobalThis.filterList = filterList; globalThis.subsOf = subsOf;');

test('пошук: сума з комою, крапкою, пробілом і ₴; назва — як раніше', () => {
  const arr = [{ id: '1', date: '2026-12-01', title: 'Кава', amount: 454 }, { id: '2', date: '2026-12-02', title: 'Сік 454', amount: 79.89 },
    { id: '3', date: '2026-12-03', title: 'Оренда', amount: 1454 }, { id: '4', date: '2026-12-04', title: 'Таксі', amount: 1250.5 }, { id: '5', date: '2026-12-05', title: 'Хліб', amount: 454.2 }];
  const f = q => globalThis.filterList({ q, sort: 'old' }, arr, x => x).map(x => x.id).join('');
  assert.equal(f('454'), '125'); assert.equal(f('79,89'), '2'); assert.equal(f('79.89'), '2'); assert.equal(f('79,8'), '2');
  for (const q of ['1250', '1 250', '1\u00a0250,5 ₴', '1,250.50', '−1250,50']) assert.equal(f(q), '4', q);
  assert.equal(f('кава'), '1'); assert.equal(f('ОРЕН'), '3'); assert.equal(f('999'), ''); assert.equal(f(''), '12345');
});

test('підписки: справжні платежі за наступні 12 місяців — дата завершення, проведені, рік', () => {
  const fx = o => Object.assign({ category: 'Передплати', scope: 'shared', frequency: 'month', date: '2026-01-25', startDate: '2026-01-25' }, o);
  const y = (...l) => globalThis.subsOf({ fixedExpenses: l }, '2026-12-22').year;
  assert.equal(y(fx({ amount: 12333, endDate: '2026-12-31' })), 12333);
  assert.equal(y(fx({ amount: 100 })), 1200);
  assert.equal(y(fx({ amount: 12333, endDate: '2026-12-31', paidPeriods: ['2026-12-25'] })), 0);
  assert.equal(y(fx({ amount: 500, frequency: 'year' })), 500);
});
