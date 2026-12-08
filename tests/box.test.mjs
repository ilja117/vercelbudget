// npm test: «Скринька» (v6.47) — золоті скриньки за тиждень у межах лімітів і досягнуті цілі
import test from 'node:test';
import assert from 'node:assert/strict';
import calc from './calc.mjs';

const { weekWithinLimits, boxGoldDue } = calc;
globalThis.monthStartDay = () => 1;
const st = (ex, lim = { Їжа: 1000 }, goals = []) => ({ settings: { categoryLimits: lim }, expenses: ex, goals });

test('тиждень у межах лімітів', () => {
  // 2026-11-30 — понеділок; місяць з 1-го, тож у тижні є кінець листопада
  assert.equal(weekWithinLimits(st([{ date: '2026-12-02', category: 'Їжа', amount: 900 }]), '2026-11-30'), true);
  assert.equal(weekWithinLimits(st([{ date: '2026-12-02', category: 'Їжа', amount: 1200 }]), '2026-11-30'), false);
  // перевитрата листопада в цьому ж тижні теж рахується
  assert.equal(weekWithinLimits(st([{ date: '2026-11-10', category: 'Їжа', amount: 1100 }]), '2026-11-30'), false);
  // без лімітів золота за тиждень немає
  assert.equal(weekWithinLimits(st([], {}), '2026-11-30'), false);
});

test('золоті скриньки: тижні від старту і цілі', () => {
  const s = st([{ date: '2026-12-02', category: 'Їжа', amount: 100 }], { Їжа: 1000 }, [
    { id: 'a', reachedAt: '2026-12-08' }, { id: 'b', reachedAt: '2026-12-08', scope: 'p2' }, { id: 'c', reachedAt: 'раніше' }, { id: 'd', reachedAt: '2026-11-01' }
  ]);
  const ids = boxGoldDue(s, '2026-12-08', '2026-12-08').map(x => x.id).sort();
  // тиждень 30.11–6.12 закінчився за 2 дні до старту — рахується; 23–29.11 — ні; цілі c і d — до старту
  assert.deepEqual(ids, ['bx-p1-ga', 'bx-p1-w2026-11-30', 'bx-p2-ga', 'bx-p2-gb', 'bx-p2-w2026-11-30']);
});
