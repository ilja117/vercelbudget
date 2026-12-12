// npm test: формула боргу з public/js/calc.js
import test from 'node:test';
import assert from 'node:assert/strict';
import calc from './calc.mjs';

const { v4Balance, v4Settle } = calc;

const base = (o = {}) => ({ settings: { modelStart: '2026-01-01', p1Pct: 50, cardStart: 0 }, contributions: [], expenses: [], personalExpenses: [], settlements: [], ...o });
const ct = (from, amount) => ({ date: '2026-02-01', from, amount });
const ex = (payer, amount) => ({ date: '2026-02-02', payer, amount });

test('картка витрачена повністю: як різниця внесків', () => {
  const s = v4Settle(v4Balance(base({ contributions: [ct('p1', 80), ct('p2', 20)], expenses: [ex('card', 100)] })));
  assert.equal(s.debtor, 'p2'); assert.equal(s.toPartner, 30);
});

test('невитрачені гроші на картці боргу не створюють', () => {
  const s = v4Settle(v4Balance(base({ contributions: [ct('p1', 5000), ct('p2', 3000)], expenses: [ex('card', 4000)] })));
  assert.equal(s.debtor, 'p2'); assert.equal(s.toPartner, 500);
  assert.equal(v4Settle(v4Balance(base({ contributions: [ct('p1', 5000), ct('p2', 3000)] }))).debtor, null);
});

test('витрата зі своєї картки: партнер винен свою частку', () => {
  const s = v4Settle(v4Balance(base({ expenses: [ex('p1', 1000)] })));
  assert.equal(s.debtor, 'p2'); assert.equal(s.toPartner, 500);
});

test('особисте з картки лягає на власника', () => {
  const b = v4Balance(base({ contributions: [ct('p1', 100), ct('p2', 100)], personalExpenses: [{ date: '2026-02-03', owner: 'p1', amount: 100, fromCard: true }] }));
  const s = v4Settle(b);
  assert.equal(s.debtor, 'p1'); assert.equal(s.toPartner, 50);
});

test('кінцева частка і перекази', () => {
  const st = base({ expenses: [ex('p1', 1000)], settlements: [{ date: '2026-02-05', from: 'p2', to: 'p1', amount: 500 }] });
  assert.equal(v4Settle(v4Balance(st)).debtor, null);
  st.settings.p1Pct = 70; st.settlements = [];
  const s = v4Settle(v4Balance(st)); assert.equal(s.debtor, 'p2'); assert.equal(s.toPartner, 300);
});

test('сума заплаченого дорівнює спільним витратам, початок до облікової дати ігнорується', () => {
  const b = v4Balance(base({ contributions: [ct('p1', 300), ct('p2', 100)], expenses: [ex('card', 200), ex('p2', 50), { date: '2025-12-01', payer: 'p1', amount: 999 }], settings: { modelStart: '2026-01-01', p1Pct: 50, cardStart: 100 } }));
  assert.ok(Math.abs(b.T - 250) < 1e-9);
});

test('особисте, оплачене партнером зі своїх, — борг власника платнику', () => {
  const pe = (owner, paidBy, amount) => ({ date: '2026-02-03', owner, paidBy, amount, fromCard: false });
  let s = v4Settle(v4Balance(base({ personalExpenses: [pe('p2', 'p1', 300)] })));
  assert.equal(s.debtor, 'p2'); assert.equal(s.creditor, 'p1'); assert.equal(s.toPartner, 300);
  s = v4Settle(v4Balance(base({ personalExpenses: [pe('p2', 'p1', 300), pe('p1', 'p2', 100)] })));
  assert.equal(s.debtor, 'p2'); assert.equal(s.toPartner, 200);
  // своє зі своїх боргу не дає; повернення боргу закриває
  assert.equal(v4Settle(v4Balance(base({ personalExpenses: [pe('p1', 'p1', 500)] }))).debtor, null);
  assert.equal(v4Settle(v4Balance(base({ personalExpenses: [pe('p2', 'p1', 300)], settlements: [{ date: '2026-02-04', from: 'p2', to: 'p1', amount: 300 }] }))).debtor, null);
});

test('v6.43: новий внесок після покупок борг не змінює', () => {
  const st = base({ settings: { modelStart: '2026-01-01', p1Pct: 60, cardStart: 0 },
    contributions: [{ date: '2026-02-01', from: 'p1', amount: 600 }, { date: '2026-02-01', from: 'p2', amount: 400 }],
    expenses: [{ date: '2026-02-05', payer: 'card', amount: 1000 }, { date: '2026-02-06', payer: 'p1', amount: 500 }] });
  const before = v4Settle(v4Balance(st));
  st.contributions.push({ date: '2026-03-08', from: 'p1', amount: 27810 });
  assert.deepEqual(v4Settle(v4Balance(st)), before);
  st.contributions.push({ date: '2026-03-09', from: 'p2', amount: 5000 });
  assert.deepEqual(v4Settle(v4Balance(st)), before);
});

test('v6.43: покупка ділиться за тим, чиї гроші були на картці тоді', () => {
  // p1 поклав 1000, витратили 1000 — заплатив p1; потім p2 поклав 1000, витратили 1000 — заплатив p2
  const st = base({ contributions: [{ date: '2026-02-01', from: 'p1', amount: 1000 }, { date: '2026-02-10', from: 'p2', amount: 1000 }],
    expenses: [{ date: '2026-02-02', payer: 'card', amount: 1000 }, { date: '2026-02-11', payer: 'card', amount: 1000 }] });
  assert.equal(v4Settle(v4Balance(st)).debtor, null);
});

test('випадкові дані: «заплачено» разом = спільні витрати, пізній внесок борг не змінює', () => {
  let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = a => a[Math.floor(R() * a.length)], amt = () => Math.round(R() * 5000) + 1;
  const d = () => '2026-' + String(1 + Math.floor(R() * 12)).padStart(2, '0') + '-' + String(1 + Math.floor(R() * 28)).padStart(2, '0');
  for (let i = 0; i < 500; i++) {
    const st = base({ settings: { modelStart: '2026-01-01', p1Pct: Math.round(R() * 100), cardStart: R() < .5 ? 0 : amt() } });
    for (let j = 0; j < 30; j++) {
      const r = R(), who = pick(['p1', 'p2']);
      if (r < .3) st.contributions.push({ date: d(), from: who, amount: amt() });
      else if (r < .7) st.expenses.push({ date: d(), payer: pick(['p1', 'p2', 'card', 'card']), amount: amt() });
      else if (r < .9) st.personalExpenses.push({ date: d(), owner: who, amount: amt(), fromCard: R() < .6, paidBy: R() < .2 ? pick(['p1', 'p2']) : undefined });
      else st.settlements.push({ date: d(), from: who, to: who === 'p1' ? 'p2' : 'p1', amount: amt() });
    }
    const b = v4Balance(st), shared = st.expenses.reduce((t, e) => t + e.amount, 0);
    assert.ok(Math.abs(b.T - shared) < 1e-6 && Number.isFinite(b.diff1));
    const before = v4Settle(b);
    st.contributions.push({ date: '2027-01-01', from: pick(['p1', 'p2']), amount: amt() });
    assert.deepEqual(v4Settle(v4Balance(st)), before);
  }
});

// v6.57: нова частка діє з дати зміни, минуле рахується за старою
test('частка з дати: минулі витрати — за старою часткою', () => {
  const e1 = { date: '2026-01-10', payer: 'p1', amount: 1000 }, e2 = { date: '2026-02-10', payer: 'p1', amount: 1000 };
  const st = base({ expenses: [e1, e2] });
  st.settings.p1Pct = 70; st.settings.pctFrom = { '0000-01-01': 50, '2026-02-06': 70 };
  assert.equal(Math.round(v4Balance(st).diff1), 2000 - (500 + 700));
  delete st.settings.pctFrom; // без історії — як раніше: 70% на весь час
  assert.equal(Math.round(v4Balance(st).diff1), 2000 - 1400);
});

test('частка з дати: однакова історія не змінює борг (і для картки з перевитратою)', () => {
  const st = base({ contributions: [ct('p1', 300), ct('p2', 100)], expenses: [ex('card', 700), ex('p2', 50)], settings: { modelStart: '2026-01-01', p1Pct: 60, cardStart: 200 } });
  const a = v4Balance(st).diff1;
  st.settings.pctFrom = { '0000-01-01': 60, '2026-01-20': 60 };
  assert.ok(Math.abs(v4Balance(st).diff1 - a) < 1e-9);
  st.settings.pctFrom = { '0000-01-01': 60, '2026-03-01': 20 }; // зміна після всіх записів — борг той самий
  assert.ok(Math.abs(v4Balance(st).diff1 - a) < 1e-9);
});
