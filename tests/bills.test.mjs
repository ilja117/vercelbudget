// v6.80: платіж із виписки = регулярний платіж (matchBills)
import test from 'node:test';
import assert from 'node:assert/strict';
import calc from './calc.mjs';
const fx = (id, title, amount, day, x) => Object.assign({ id, title, amount, frequency: 'month', startDate: '2026-01-' + day, kind: 'expense', type: 'expense', scope: 'shared', payer: 'card', category: 'Комунальні', paidPeriods: [] }, x);
const it = (title, amount, date, x) => Object.assign({ title, amount, date, isIn: false, cat: 'Інше' }, x);
const m = (fxs, items, owner = 'card') => calc.matchBills({ fixedExpenses: fxs }, items, owner).map(r => r && [r.fx.id, r.occ, r.sure, r.key]);

test('за назвою, навіть латиницею, й з іншою сумою в межах 35%', () => {
  assert.deepEqual(m([fx('n', 'Netflix', 300, '10')], [it('NETFLIX.COM', 330, '2026-05-12')]), [['n', '2026-05-10', true, null]]);
  assert.deepEqual(m([fx('k', 'Київстар інтернет', 300, '10')], [it('KYIVSTAR', 300, '2026-05-09')]), [['k', '2026-05-10', true, null]].slice(0, 1));
  assert.deepEqual(m([fx('n', 'Netflix', 300, '10')], [it('NETFLIX.COM', 900, '2026-05-12')]), [null]);
});
test('без назви — лише та сама сума поруч, один варіант і не магазин', () => {
  const rent = fx('r', 'Оренда', 18000, '05');
  assert.deepEqual(m([rent], [it('Іван П.', 18000, '2026-05-07')]), [['r', '2026-05-05', false, null]]);
  assert.deepEqual(m([rent], [it('Іван П.', 18000, '2026-05-15')]), [null]);
  assert.deepEqual(m([rent], [it('Сільпо', 18000, '2026-05-05', { cat: 'Продукти' })]), [null]);
  assert.deepEqual(m([rent], [it('А', 18000, '2026-05-05'), it('Б', 18000, '2026-05-06')]), [null, null]);
});
test('один термін — одній операції; сплачений термін повертає ключ', () => {
  const s = fx('s', 'Spotify', 150, '01', { paidPeriods: ['2026-05-01'] });
  assert.deepEqual(m([s], [it('Spotify', 150, '2026-05-01'), it('Spotify', 150, '2026-06-02'), it('Spotify', 150, '2026-05-03')]), [['s', '2026-05-01', true, '2026-05-01'], ['s', '2026-06-01', true, null], null]);
});
test('чия картка: своє, спільне зі своїх, внесок, дохід; особисте партнера не чіпаємо', () => {
  const own2 = fx('a', 'Спортзал', 900, '03', { scope: 'p2', payer: '' });
  assert.deepEqual(m([own2], [it('Sportzal', 900, '2026-05-03')], 'p1'), [null]);
  assert.deepEqual(m([own2], [it('Sportzal', 900, '2026-05-03')], 'p2')[0][0], 'a');
  const put = fx('c', 'Внесок', 12000, '06', { kind: 'contribution', scope: 'p1' });
  assert.equal(m([put], [it('На картку', 12000, '2026-05-06')], 'p1')[0][0], 'c');
  assert.equal(m([put], [it('Від Олени', 12000, '2026-05-06', { isIn: true })], 'card')[0][0], 'c');
  const sal = fx('z', 'Зарплата', 40000, '05', { kind: 'income', scope: 'p1' });
  assert.equal(m([sal], [it('Зарплата за квітень', 43500, '2026-05-04', { isIn: true })], 'p1')[0][0], 'z');
  assert.equal(m([sal], [it('Зарплата', 40000, '2026-05-04')], 'p1')[0], null);
});
test('памʼять вибору: rule — саме цей, порожнє — не регулярний', () => {
  const f = [fx('x', 'Квартира', 5000, '05'), fx('y', 'Садок', 5000, '05')];
  assert.equal(m(f, [it('ФОП Коваль', 5000, '2026-05-05')])[0], null);
  assert.equal(m(f, [it('ФОП Коваль', 5200, '2026-05-05', { rule: 'y' })])[0][0], 'y');
  assert.equal(m(f, [it('Квартира', 5000, '2026-05-05', { rule: '' })])[0], null);
});
