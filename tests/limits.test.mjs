// npm test: v6.63 — попередження про ліміти (lib/limits.mjs) рахують так само, як екран (calc.js), і надходять раз
import test from 'node:test';
import assert from 'node:assert/strict';
import { runInThisContext as V } from 'node:vm';
import calc from './calc.mjs';
import { periodOf, spentOn, limitAlert, wantsLimits } from '../lib/limits.mjs';
import { runNotify } from '../lib/notify.mjs';

let D = 6;
globalThis.monthStartDay = () => D;
const monthKeyOf = V('monthKeyOf'), monthFrom = V('monthFrom'), monthEnd = V('monthEnd');
const nb = s => s.replace(/\s/g, ' ');

test('місяць і «витрачено» — як на екрані (500 випадкових)', () => {
  let seed = 3; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const day = () => `2026-${String(1 + Math.floor(R() * 12)).padStart(2, '0')}-${String(1 + Math.floor(R() * 28)).padStart(2, '0')}`;
  for (let i = 0; i < 500; i++) {
    D = [1, 2, 6, 15, 28][Math.floor(R() * 5)];
    const d = day(), p = periodOf(d, D), k = monthKeyOf(d);
    assert.deepEqual(p, { from: monthFrom(k), to: monthEnd(k) }, 'D=' + D + ' ' + d);
    const ex = Array.from({ length: 12 }, (_, j) => R() < .15 ? { date: day(), kind: 'savings', amount: 100, cats: { 'Їжа': 40 + j } } : { date: day(), category: R() < .5 ? 'Їжа' : 'Кафе', amount: 1 + Math.round(R() * 900) });
    const want = calc.limitSpentMap(ex.filter(x => x.date >= p.from && x.date <= p.to))['Їжа'] || 0;
    assert.ok(Math.abs(spentOn(ex, 'Їжа', p.from, p.to) - want) < 0.01);
  }
});

test('limitAlert: 80% — «майже», понад — «перевищено», не поточний місяць — нічого', () => {
  const s = { categoryLimits: { 'Продукти': 8000 }, monthStartDay: 6 };
  const ex = [{ date: '2026-12-08', category: 'Продукти', amount: 5000 }, { date: '2026-12-13', category: 'Продукти', amount: 2200 }];
  const a = limitAlert(s, ex, ex[1], '2026-12-14');
  assert.equal(a.level, 'near');
  assert.equal(nb(a.msg.body), 'Продукти: витрачено 7 200 ₴ з 8 000 ₴ — лишилось 800 ₴ до 5 січня');
  ex.push({ date: '2026-12-14', category: 'Продукти', amount: 1250 });
  const b = limitAlert(s, ex, ex[2], '2026-12-14');
  assert.equal(b.level, 'over');
  assert.equal(nb(b.msg.body), 'Продукти: 8 450 ₴ з 8 000 ₴ — понад ліміт на 450 ₴');
  assert.equal(limitAlert(s, ex, ex[0], '2027-01-10'), null, 'минулий місяць');
  assert.equal(limitAlert(s, [ex[0]], ex[0], '2026-12-14'), null, '62% — ще рано');
  assert.equal(limitAlert({}, ex, ex[2], '2026-12-14'), null, 'без ліміту');
  assert.equal(wantsLimits({ subscription: {}, owner: 'p1' }), true);
  assert.equal(wantsLimits({ subscription: {}, owner: 'p1', limits: false }), false);
});

test('runNotify: попередження про ліміт обом телефонам, один раз на рівень', async () => {
  delete process.env.FIREBASE_SERVICE_ACCOUNT;
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Kyiv', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const db = {
    'shared_budget_data/settings': { partner1: 'Олена', categoryLimits: { 'Продукти': 1000 }, monthStartDay: 1 },
    'shared_budget_data/expenses': { e1: { id: 'e1', by: 'p1', amount: 850, category: 'Продукти', date: today }, e2: { id: 'e2', by: 'p1', amount: 300, category: 'Продукти', date: today } },
    push_subs: { a: { subscription: { endpoint: 'A' }, owner: 'p1' }, b: { subscription: { endpoint: 'B' }, owner: 'p2', limits: false, partnerMin: 0 } }
  };
  db['shared_budget_data/expenses/e1'] = db['shared_budget_data/expenses'].e1;
  db['shared_budget_data/expenses/e2'] = db['shared_budget_data/expenses'].e2;
  const exAll = db['shared_budget_data/expenses'];
  db['shared_budget_data/expenses'] = { e1: exAll.e1 };
  const fetchImpl = async (url, o = {}) => {
    const path = url.split('.firebaseio.com/')[1].replace(/\.json.*$/, '');
    if (o.method === 'PUT') { db[path] = JSON.parse(o.body); return { ok: true }; }
    return { ok: true, json: async () => db[path] ?? null };
  };
  const sent = [], push = { sendNotification: async (s, p) => sent.push([s.endpoint, JSON.parse(p).title]) };
  await runNotify(['e1'], { fetchImpl, push });
  assert.deepEqual(sent, [['B', 'Нова спільна витрата'], ['A', 'Ліміт майже вичерпано']]);
  db['shared_budget_data/expenses'] = exAll; sent.length = 0;
  await runNotify(['e2'], { fetchImpl, push });
  assert.deepEqual(sent, [['B', 'Нова спільна витрата'], ['A', 'Ліміт перевищено']]);
  sent.length = 0;
  db['shared_budget_data/expenses/e3'] = { id: 'e3', by: 'p1', amount: 10, category: 'Продукти', date: today };
  db['shared_budget_data/expenses'].e3 = db['shared_budget_data/expenses/e3'];
  await runNotify(['e3'], { fetchImpl, push });
  assert.deepEqual(sent, [['B', 'Нова спільна витрата']], 'вдруге «перевищено» не надсилаємо');
});

test('назва категорії з «/» (у базі закодована) і особисті ліміти лише власнику', async () => {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Kyiv', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const pe = { id: 'p1x', owner: 'p1', amount: 900, category: 'Косметика/Догляд', date: today };
  const db = {
    'shared_budget_data/settings': { categoryLimits: { 'Кафе%2Fресторани': 1000 }, monthStartDay: 1 },
    'shared_budget_data/expenses': { e1: { id: 'e1', by: 'p2', amount: 950, category: 'Кафе/ресторани', date: today } },
    'shared_budget_data/expenses/e1': { id: 'e1', by: 'p2', amount: 950, category: 'Кафе/ресторани', date: today },
    'shared_budget_data/personalExpenses': { p1x: pe, q: { id: 'q', owner: 'p2', amount: 5000, category: 'Косметика/Догляд', date: today } },
    'shared_budget_data/personalExpenses/p1x': pe,
    'shared_budget_data/personalCategoryLimits/p1': { 'Косметика%2FДогляд': 1000 },
    push_subs: { a: { subscription: { endpoint: 'A' }, owner: 'p1' }, b: { subscription: { endpoint: 'B' }, owner: 'p2' } }
  };
  const fetchImpl = async (url, o = {}) => {
    const path = decodeURIComponent(url.split('.firebaseio.com/')[1].replace(/\.json.*$/, ''));
    if (o.method === 'PUT') { db[path] = JSON.parse(o.body); return { ok: true }; }
    return { ok: true, json: async () => db[path] ?? null };
  };
  const sent = [], push = { sendNotification: async (s, p) => sent.push([s.endpoint, JSON.parse(p).title, nb(JSON.parse(p).body)]) };
  await runNotify(['e1'], { fetchImpl, push });
  assert.deepEqual(sent.map(x => x[1]), ['Ліміт майже вичерпано', 'Ліміт майже вичерпано'], 'спільний — обом');
  sent.length = 0;
  await runNotify([], { fetchImpl, push, pids: ['p1x'] });
  assert.deepEqual(sent.map(x => x.slice(0, 2)), [['A', 'Особистий ліміт майже вичерпано']], 'особистий — лише власнику, чужі витрати не рахуються');
  assert.match(sent[0][2], /^Косметика\/Догляд: витрачено 900 ₴ з 1 000 ₴ — лишилось 100 ₴ до /);
  // «Свій період» на 2 місяці: ліміт удвічі більший — 900 з 2 000 ще рано
  const st = { personalRange: {} };
  assert.equal(limitAlert(st, [pe], pe, today, { limits: { 'Косметика/Догляд': 1000 }, owner: 'p1', range: { on: true, from: '2026-01-01', to: '2026-03-01' } }), null);
});
