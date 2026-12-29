// npm test: v6.80 — виправлене після загальної перевірки (синхронізація, регулярні, ліміти, імпорт, сервер)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInThisContext } from 'node:vm';
import calc from './calc.mjs';
import { paidKeyFor as srvPaid } from '../lib/schedule.mjs';
import { moveDelta, spentOn, limitAlert } from '../lib/limits.mjs';
import { fromMono } from '../lib/mono.mjs';
import { toPrune, KEEP_MAX } from '../lib/backup.mjs';
globalThis.monthStartDay = () => 6;
const src = readFileSync(new URL('../public/js/sync.js', import.meta.url), 'utf8');
const core = src.slice(src.indexOf('// ==== SYNC CORE START'), src.indexOf('// ==== SYNC CORE END'));
const S = runInThisContext(`(() => { const defaultSettings = {}; ${core}; return { flattenState, fromRemote, toTree, applyFlatToState, mergeFlat, perKey, safePending, diffFlat, safeState, goalMetaOf }; })()`);
const F = '2026-12-06', T = '2027-01-05';

test('розкладка cats: ключі без заборонених знаків у базі, назад — як були', () => {
  const st = { expenses: [{ id: 'e', kind: 'savings', amount: 500, cats: { 'Косметика/Догляд': 300, 'a.b': 200 } }] };
  const flat = S.flattenState(st);
  assert.ok(Object.keys(flat['expenses/e'].cats).every(k => !/[.#$/[\]]/.test(k)));
  assert.deepEqual(S.fromRemote(S.toTree(flat, true)).expenses[0].cats, st.expenses[0].cats);
  const s2 = { expenses: [] }; S.applyFlatToState(s2, flat); assert.deepEqual(s2.expenses[0].cats, st.expenses[0].cats);
  assert.equal(spentOn([Object.assign({ date: '2026-12-10' }, flat['expenses/e'])], 'Косметика/Догляд', F, T), 300, 'сервер рахує так само');
});
test('видалення останнього запису без інтернету — справжнє; відсутній список — ні', () => {
  const base = { 'shopping/a': { id: 'a' } };
  assert.deepEqual(S.safePending(base, {}, ['shopping']), { 'shopping/a': null });
  assert.deepEqual(S.safePending(base, {}, []), {});
});
test('обидва поклали в ту саму ціль — сума обох; повтор не подвоює; відміна забирає лише своє', () => {
  const h = (src, amount) => ({ src, amount }), base = { id: 'g', current: 1000, history: [] };
  const local = { id: 'g', current: 1500, history: [h('a', 500)] }, remote = { id: 'g', current: 1700, history: [h('b', 700)] };
  const m = S.mergeFlat('goals/g', base, local, remote);
  assert.equal(m.current, 2200); assert.equal(m.history.length, 2);
  assert.equal(S.mergeFlat('goals/g', base, local, m).current, 2200);
  assert.equal(S.mergeFlat('goals/g', local, base, m).current, 1700);
  assert.deepEqual(S.mergeFlat('goals/g', base, local, base), local);
});
test('ліміти й категорії: правки обох лишаються', () => {
  assert.deepEqual(S.mergeFlat('settings/categoryLimits', { a: 1, b: 2, c: 3 }, { a: 5, b: 2 }, { a: 1, b: 9, c: 3, d: 4 }), { a: 5, b: 9, d: 4 });
  assert.deepEqual(S.mergeFlat('settings/categories', ['x', 'y'], ['x', 'z'], ['x', 'y', 'w']), ['x', 'w', 'z']);
  assert.deepEqual(S.perKey({ 'settings/categoryLimits': { a: 5, b: 2 }, 'settings/x': 1 }, { 'settings/categoryLimits': { a: 1, b: 2, c: 3 } }),
    { 'settings/categoryLimits/a': 5, 'settings/categoryLimits/c': null, 'settings/x': 1 });
});
test('зміна «Перший платіж» не скидає сплачене (застосунок = сервер)', () => {
  for (const f of [calc.paidKeyFor, srvPaid]) {
    assert.equal(f({ frequency: 'month', paidPeriods: ['2026-12-10'] }, '2026-12-15'), '2026-12-10');
    assert.equal(f({ frequency: 'month', paidPeriods: ['2026-12-10'] }, '2027-01-15'), null);
    assert.equal(f({ frequency: 'month', paidPeriods: ['2026-12'] }, '2026-12-15'), '2026-12');
    assert.equal(f({ frequency: 'week', paidPeriods: ['2026-12-08'] }, '2026-12-10'), '2026-12-08');
    assert.equal(f({ frequency: 'week', paidPeriods: ['2026-12-08'] }, '2026-12-15'), null);
  }
});
test('перекидання не створює грошей, коли ліміт-джерело зменшили', () => {
  const st = { settings: { categoryLimits: { A: 100, B: 500 } }, expenses: [], limitMoves: [{ id: 'm', scope: 'shared', from: 'A', to: 'B', amount: 800, date: '2026-12-10' }] };
  const L = calc.limitsFor(st, 'shared', F, T);
  assert.deepEqual({ ...L.lim }, { A: 0, B: 600 });
  assert.equal(moveDelta(st.limitMoves, 'shared', 'B', F, T, st.settings.categoryLimits), 100);
});
test('дробові копійки не дають «понад ліміт на 0»', () => {
  assert.equal(calc.limitSpentMap([33.1, 33.2, 33.7].map(amount => ({ category: 'A', amount }))).A, 100);
});
test('голосовий запис: тисячі', () => {
  for (const [t, a] of [['кава 1 200', 1200], ['оренда 12,500', 12500], ['сервіс 1.250,50', 1250.5], ['кава 85', 85], ['хліб 32,50', 32.5], ['таксі 1500', 1500], ['1 200 000 авто', 1200000]])
    assert.equal(calc.parseSpoken(t).amount, a, t);
});
test('розподіл зарплати: регулярне відкладання в ціль не резервується двічі', () => {
  const st = { settings: { p1Pct: 50 }, contributions: [], expenses: [], goals: [{ id: 'g', scope: 'p1', title: 'Г', target: 30000, current: 0, deadline: '2027-06-01' }],
    fixedExpenses: [{ id: 's', title: 'У ціль', amount: 9600, frequency: 'month', startDate: '2026-01-20', scope: 'p1', type: 'savings', goalId: 'g' }] };
  const p = calc.paydayPlan(st, 'p1', 48000, F);
  assert.equal(p.rec, 9600); assert.equal(p.goals.reduce((s, g) => s + g.amount, 0), 0); assert.equal(p.left, 48000 - 9600);
});
test('сервер: зіпсований час платежу, назва категорії з «?», ручні копії не витісняють нічних', () => {
  const it = fromMono({ type: 'StatementItem', data: { account: 'x', statementItem: { id: '1', time: 1e20, amount: -1000, description: 'АТБ' } } });
  assert.ok(!it.error && Math.abs(it.ts - Date.now()) < 5000);
  const now = 1.7e12, meta = { n1: { ts: now - 864e5, reason: 'auto' } };
  for (let i = 0; i < KEEP_MAX + 5; i++) meta['m' + i] = { ts: now - i, reason: 'manual' };
  const old = toPrune(meta, now); assert.equal(old.length, 5); assert.ok(!old.includes('n1'));
});
test('чужа копія: знаки розмітки в id, валюті й кольорі не проходять, звичайні значення — без змін', () => {
  const s = S.safeState({ expenses: [{ id: 'x");a=1;//', date: '2026-12-01', title: "М'ясо <b>" }], settings: { currency: '<img onerror=1>', partner1Color: '#3B5BDB' } });
  assert.equal(s.expenses[0].id, 'xa=1//'); assert.equal(s.expenses[0].title, "М'ясо <b>"); assert.equal(s.settings.currency, 'img onerror=1'); assert.equal(s.settings.partner1Color, '#3B5BDB');
  const ok = { id: 'sw_shared_2026-12_1798000000000', date: '2026-12-01', payer: 'card' };
  assert.deepEqual(S.safeState({ expenses: [{ ...ok }] }).expenses[0], ok);
});
test('правка внеску: ціль, історія й розкладка ліміту міняються разом', () => {
  const rec = { id: 'a', date: '2026-12-11', time: '14:30', amount: 700, kind: 'savings', cats: { A: 600, B: 400 } };
  const st = { goals: [{ id: 'g', current: 3000, history: [{ src: 'a', amount: 1000, date: '2026-12-10' }] }] };
  assert.equal(calc.goalSyncIn(st, rec), true);
  assert.equal(st.goals[0].current, 2700); assert.deepEqual(st.goals[0].history[0], { src: 'a', amount: 700, date: '2026-12-11', time: '14:30' });
  assert.deepEqual(rec.cats, { A: 420, B: 280 });
  assert.equal(calc.goalSyncIn(st, { id: 'zz', amount: 5 }), false);
});
test('правка внеску одним і новий внесок іншого — обидві зміни в сумі цілі', () => {
  const b = { id: 'g', current: 1000, history: [{ src: 'a', amount: 1000 }] }, l = { id: 'g', current: 600, history: [{ src: 'a', amount: 600 }] };
  const r = { id: 'g', current: 1500, history: [{ src: 'a', amount: 1000 }, { src: 'b', amount: 500 }] };
  const m = S.mergeFlat('goals/g', b, l, r); assert.equal(m.current, 1100); assert.equal(S.mergeFlat('goals/g', b, l, m).current, 1100);
});
test('v6.81: внески в ціль — окремими ключами, сума = opening + внески', () => {
  const put = (t, u) => { t = structuredClone(t); Object.keys(u).forEach(p => { const k = p.split('/'), l = k.pop(); let o = t; k.forEach(x => { o = o[x] = Array.isArray(o[x]) ? { ...o[x] } : o[x] || {}; }); if (u[p] === null) delete o[l]; else o[l] = u[p]; }); return t; };
  // стара ціль: внески масивом, два однакові без src
  const h = { date: '2026-01-01', partner: 'p1', amount: 100 }, db = { goals: { g: { id: 'g', title: 'Т', target: 9000, current: 1000, history: [h, { ...h }, { src: 'a', date: '2026-01-02', partner: 'p2', amount: 300 }] } } };
  const st = S.fromRemote(db), prev = S.flattenState(st), meta = S.goalMetaOf(db);
  const save = fn => { const n = structuredClone(prev); fn(n['goals/g']); return S.perKey(S.diffFlat(prev, n), prev, meta); };
  const cur = t => S.fromRemote(t).goals[0];
  const A = save(g => { g.current += 500; g.history.push({ src: 'x.1', date: '2026-02-01', partner: 'p1', amount: 500 }); }), B = save(g => { g.current += 200; g.history.push({ src: 'y', date: '2026-02-01', partner: 'p2', amount: 200 }); });
  const both = cur(put(put(db, A), B)); assert.equal(both.current, 1700); assert.equal(both.history.length, 5); assert.equal(both.opening, undefined);
  const D = save(g => { g.current -= 300; g.history = g.history.filter(x => x.src !== 'a'); });
  assert.equal(cur(put(put(put(db, D), D), A)).current, 1200); // видалили обидва — віднято раз
  const M = save(g => { g.current = 5000; }); assert.equal(cur(put(put(db, A), M)).current, 5500); // суму виправили вручну
  const E = save(g => { g.history[2].amount = 50; g.current -= 250; }); assert.equal(cur(put(put(db, A), E)).current, 1250); // правка старого внеску
  // версія до v6.81 бачить масив, дописує внесок у нього й пише ціль цілком — нічого не губиться
  const t1 = put(db, A), g1 = t1.goals.g; assert.ok(Array.isArray(g1.history)); assert.equal(g1.current, 1500);
  g1.history.push({ src: 'o', date: '2026-02-02', partner: 'p2', amount: 40 }); g1.current += 40; assert.equal(cur(t1).current, 1540); assert.equal(cur(t1).history.length, 5);
  const T = save(g => { g.history.splice(1, 1); g.current -= 100; }); assert.equal(cur(put(db, T)).history.length, 2);
  assert.deepEqual(Object.keys(save(g => { g.title = 'Н'; })).sort(), ['goals/g/opening', 'goals/g/title']);
  assert.equal(S.fromRemote({ goals: { z: { history: { q: { amount: 5 } }, current: 5 } } }).goals.length, 0);
});
