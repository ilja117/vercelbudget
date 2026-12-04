// npm test: гроші на картці за датою і витрачене за лімітами (v6.28)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const grab = re => { const m = src.match(re); assert.ok(m, String(re)); return m[0]; };
const code = ['v4Includer', 'cardDateOf', 'v4Card', 'v4CardUntil', 'limitSpentMap']
  .map(n => grab(new RegExp('function ' + n + '\\(\\w+(, \\w+)?\\) \\{[\\s\\S]*?\\n    \\}\\n'))).join('\n');
const { v4CardUntil, limitSpentMap } = new Function(code + '; return { v4CardUntil, limitSpentMap };')();

test('старий рахунок, оплачений після «Облік з», зменшує картку в день оплати', () => {
  const st = { settings: { modelStart: '2026-11-06', cardStart: 5000 }, contributions: [], personalExpenses: [],
    expenses: [{ date: '2026-10-28', paidOn: '2026-11-07', payer: 'card', amount: 1000 }] };
  assert.equal(v4CardUntil(st, '2026-11-05'), 5000);
  assert.equal(v4CardUntil(st, '2026-11-07'), 4000);
});

test('перенесений у ціль залишок вичерпує ліміт, звичайне відкладання — ні', () => {
  const m = limitSpentMap([
    { category: 'Продукти', amount: 2000 },
    { category: 'Скарбничка', amount: 3000, kind: 'savings', cats: { 'Продукти': 3000 } },
    { category: 'Скарбничка', amount: 500, kind: 'savings' },
  ]);
  assert.deepEqual(m, { 'Продукти': 5000 });
});

test('поза лімітами: без ліміту + понад ліміт + відкладене + особисте з картки; разом із «у межах» = усі витрати (v6.31)', () => {
  const ol = grab(/function outsideLimits\(\) \{[\s\S]*?\n    \}\n/);
  const state = { settings: { categoryLimits: { 'Продукти': 10000, 'Ресторани': 5000 } },
    expenses: [{ category: 'Продукти', amount: 6400 }, { category: 'Ресторани', amount: 5600 }, { category: 'Подарунки', amount: 4000 },
      { category: 'Скарбничка', amount: 500, kind: 'savings' }],
    personalExpenses: [{ amount: 700, fromCard: true }, { amount: 900 }] };
  const outsideLimits = new Function('state', 'filterByPeriod', 'limitSpentMap', ol + '; return outsideLimits;')(state, a => a, limitSpentMap);
  const r = outsideLimits();
  assert.equal(r.within, 11400);
  assert.equal(r.total, 5800);
  assert.deepEqual(r.rows.map(x => [x.c, x.v, !!x.over]), [['Подарунки', 4000, false], ['Особисте зі спільної картки', 700, false], ['Ресторани', 600, true], ['Відкладено в цілі', 500, false]]);
  assert.equal(r.within + r.total, 6400 + 5600 + 4000 + 500 + 700);
});
