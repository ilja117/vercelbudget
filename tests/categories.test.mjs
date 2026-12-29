// npm test: категорії (v6.80) — ліміт видаленої категорії не входить у прогноз; перейменування міняє назву всюди, суми ті самі
import test from 'node:test';
import assert from 'node:assert/strict';
import calc from './calc.mjs';
const { dropGhostLimits, renameCategoryIn, personalForecast, limitsFor } = calc;
globalThis.monthStartDay = () => 6;
const F = '2026-12-06', T = '2027-01-05';
const fc = (st, k) => personalForecast(st, k, F, T, limitsFor(st, 'shared', F, T, 1), limitsFor(st, k, F, T, 1));
const st = () => ({
  settings: { p1Pct: 50, categories: ['Продукти', "Здоров'я"], categoryLimits: { 'Продукти': 10000, "Здоров'я": 2000 }, limitKind: { 'Продукти': 'want' },
    importRules: [{ k: 'atb', cat: 'Продукти', for: 'shared' }, { k: 'x', cat: 'Продукти', for: 'p1' }], challenge: { cat: 'Продукти', days: 7 }, coverHide: { [F]: ['Продукти'] } },
  personalCategories: { p1: ['Кафе', 'Продукти'], p2: ['Книги'] }, personalCategoryLimits: { p1: { 'Кафе': 1000, 'Продукти': 500 }, p2: {} }, personalLimitKind: { p1: {}, p2: {} },
  expenses: [{ id: 'a', category: 'Продукти', amount: 100, date: '2026-12-10' }, { id: 's', kind: 'savings', category: 'Скарбничка', cats: { 'Продукти': 300 }, amount: 300, date: '2026-12-11' }],
  personalExpenses: [{ id: 'b', owner: 'p1', category: 'Продукти', amount: 5 }, { id: 'c', owner: 'p2', category: 'Продукти', amount: 6 }],
  fixedExpenses: [{ id: 'f', title: 'Вода', category: 'Продукти', amount: 50, frequency: 'month', startDate: '2026-01-10' }, { id: 'g', scope: 'p1', title: 'Сир', category: 'Продукти', amount: 7, frequency: 'month', startDate: '2026-01-10' }],
  limitMoves: [{ id: 'm', scope: 'shared', from: 'Продукти', to: "Здоров'я", amount: 400, date: '2026-12-12' }, { id: 'n', scope: 'p1', from: 'Продукти', to: 'Кафе', amount: 10, date: '2026-12-12' }]
});

test('ліміт категорії, якої немає у списку, прибирається з прогнозу', () => {
  const s = st(); s.limitMoves = [];
  assert.equal(fc(s, 'p1').shLimits, 12000);
  s.settings.categories = ['Продукти']; s.personalCategories.p1 = ['Продукти'];
  assert.equal(dropGhostLimits(s), true);
  assert.deepEqual(s.settings.categoryLimits, { 'Продукти': 10000 });
  const f = fc(s, 'p1'); assert.equal(f.shLimits, 10000); assert.equal(f.ownLimits, 500);
  assert.equal(dropGhostLimits(s), false);
});
test('без списку категорій ліміти не чіпаємо', () => {
  const s = st(); delete s.settings.categories; delete s.personalCategories;
  assert.equal(dropGhostLimits(s), false); assert.equal(s.settings.categoryLimits['Продукти'], 10000);
});
test('перейменування спільної: усюди нова назва, прогноз той самий, особисте p1 не зачеплено', () => {
  const s = st(), a = fc(s, 'p1');
  assert.equal(renameCategoryIn(s, 'shared', 'Продукти', '  Їжа  '), 'ok');
  assert.deepEqual(s.settings.categories, ['Їжа', "Здоров'я"]); assert.equal(s.settings.categoryLimits['Їжа'], 10000); assert.equal(s.settings.limitKind['Їжа'], 'want');
  assert.equal(s.expenses[0].category, 'Їжа'); assert.deepEqual(s.expenses[1].cats, { 'Їжа': 300 }); assert.equal(s.expenses[1].category, 'Скарбничка');
  assert.equal(s.personalExpenses[0].category, 'Продукти'); assert.equal(s.personalExpenses[1].category, 'Їжа');
  assert.equal(s.fixedExpenses[0].category, 'Їжа'); assert.equal(s.fixedExpenses[1].category, 'Продукти');
  assert.equal(s.limitMoves[0].from, 'Їжа'); assert.equal(s.limitMoves[1].from, 'Продукти');
  assert.deepEqual(s.settings.importRules.map(r => r.cat), ['Їжа', 'Продукти']); assert.equal(s.settings.challenge.cat, 'Їжа'); assert.deepEqual(s.settings.coverHide[F], ['Їжа']);
  const b = fc(s, 'p1'); assert.equal(b.need, a.need); assert.equal(b.sharedNeed, a.sharedNeed); assert.equal(dropGhostLimits(s), false);
});
test('перейменування особистої — лише в цієї людини', () => {
  const s = st(), a = fc(s, 'p1').need;
  assert.equal(renameCategoryIn(s, 'p1', 'Продукти', 'Смаколики'), 'ok');
  assert.equal(s.personalExpenses[0].category, 'Смаколики'); assert.equal(s.personalExpenses[1].category, 'Продукти'); assert.equal(s.expenses[0].category, 'Продукти');
  assert.equal(s.personalCategoryLimits.p1['Смаколики'], 500); assert.equal(s.limitMoves[1].from, 'Смаколики'); assert.equal(fc(s, 'p1').need, a);
});
test('непридатні назви', () => {
  const s = st(), R = (f, t) => renameCategoryIn(s, 'shared', f, t);
  assert.equal(R('Продукти', ' '), 'bad'); assert.equal(R('Продукти', '__proto__'), 'bad'); assert.equal(R('Продукти', '__other'), 'bad'); assert.equal(R('Продукти', 'x'.repeat(41)), 'bad');
  assert.equal(R('Продукти', "здоров'я"), 'taken'); assert.equal(R('Продукти', 'Скарбничка'), 'taken'); assert.equal(R('Немає', 'Щось'), 'gone'); assert.equal(R('Продукти', 'Продукти'), 'same');
  assert.equal(R('Продукти', 'продукти'), 'ok');
});
