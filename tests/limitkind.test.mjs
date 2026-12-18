// npm test: v6.70 — важливі й неважливі ліміти, перекидання залишків (calc.js limitsFor/limitMoveRule, lib/limits.mjs moveDelta)
import test from 'node:test';
import assert from 'node:assert/strict';
import calc from './calc.mjs';
import { limitAlert, moveDelta } from '../lib/limits.mjs';

globalThis.monthStartDay = () => 6;
const F = '2026-12-06', T = '2027-01-05';
const base = () => ({ settings: { monthStartDay: 6, categoryLimits: { 'Розваги': 7000, 'Дім': 2000, 'Продукти': 10000 }, limitKind: { 'Розваги': 'want' }, bufferLimit: 0 }, expenses: [], limitMoves: [] });

test('Розваги 7000 — увесь залишок у «Дім» або на «Інші витрати»', () => {
  const st = base();
  st.limitMoves.push({ id: 'm1', date: '2026-12-10', scope: 'shared', from: 'Розваги', to: 'Дім', amount: 7000 });
  let r = calc.limitsFor(st, 'shared', F, T);
  assert.equal(r.lim['Розваги'], 0);
  assert.equal(r.lim['Дім'], 9000);
  assert.equal(r.other, 0);
  st.limitMoves = [{ id: 'm2', date: '2026-12-10', scope: 'shared', from: 'Розваги', to: '__other', amount: 7000 }];
  r = calc.limitsFor(st, 'shared', F, T);
  assert.equal(r.lim['Розваги'], 0);
  assert.equal(r.other, 7000); // «Непередбачене» з'являється на цей місяць
});

test('перекидання діють лише в своєму місяці; чужі scope не враховуються', () => {
  const st = base();
  st.limitMoves.push({ id: 'a', date: '2027-01-06', scope: 'shared', from: 'Розваги', to: 'Дім', amount: 500 });
  st.limitMoves.push({ id: 'b', date: '2026-12-10', scope: 'p1', from: 'Розваги', to: 'Дім', amount: 500 });
  const r = calc.limitsFor(st, 'shared', F, T);
  assert.equal(r.lim['Розваги'], 7000);
  assert.equal(r.lim['Дім'], 2000);
  assert.equal(r.moves.length, 0);
});

test('ліміт видалили: перекидання в нього — в «Інші витрати», з нього — не рахується', () => {
  const st = base();
  st.limitMoves.push({ id: 'a', date: '2026-12-10', scope: 'shared', from: 'Розваги', to: 'Кафе', amount: 300 });
  st.limitMoves.push({ id: 'b', date: '2026-12-11', scope: 'shared', from: 'Кафе', to: 'Дім', amount: 200 });
  const r = calc.limitsFor(st, 'shared', F, T);
  assert.equal(r.lim['Розваги'], 6700);
  assert.equal(r.other, 300);
  assert.equal(r.lim['Дім'], 2000);
});

test('особисті ліміти зі «Своїм періодом»: ліміт × місяці + перекидання', () => {
  const st = { settings: {}, personalCategoryLimits: { p1: { 'Хобі': 1000, 'Одяг': 500 } }, personalLimitKind: { p1: { 'Хобі': 'want' } },
    limitMoves: [{ id: 'x', date: '2026-12-20', scope: 'p1', from: 'Хобі', to: 'Одяг', amount: 400 }] };
  const r = calc.limitsFor(st, 'p1', '2026-12-01', '2027-01-31', 2);
  assert.deepEqual(r.lim, { 'Хобі': 1600, 'Одяг': 1400 });
  assert.equal(calc.limitKindOf(st, 'p1', 'Хобі'), 'want');
  assert.equal(calc.limitKindOf(st, 'p1', 'Одяг'), 'need');
});

test('правило: неважливий — завжди; важливий — коли рахунки сплачено або останні 7 днів', () => {
  const st = base();
  assert.deepEqual(calc.limitMoveRule(st, 'shared', 'Розваги', '2026-12-10', F, T), { ok: true });
  assert.deepEqual(calc.limitMoveRule(st, 'shared', 'Продукти', '2026-12-10', F, T), { ok: false });
  assert.deepEqual(calc.limitMoveRule(st, 'shared', 'Продукти', '2026-12-31', F, T), { ok: true, warn: 'late' });
  st.settings.categoryLimits['Оренда'] = 18300;
  st.fixedExpenses = [{ id: 'r', title: 'Оренда', category: 'Оренда', amount: 18000, frequency: 'month', startDate: '2026-01-07', paidPeriods: [] }];
  assert.deepEqual(calc.limitMoveRule(st, 'shared', 'Оренда', '2026-12-10', F, T), { ok: false });
  st.fixedExpenses[0].paidPeriods = ['2026-12-07'];
  assert.deepEqual(calc.limitMoveRule(st, 'shared', 'Оренда', '2026-12-10', F, T), { ok: true, warn: 'closed' });
});

test('перша розстановка: оренда, продукти, комуналка, транспорт, здоров’я — важливі', () => {
  assert.deepEqual(calc.guessLimitKinds(['Оренда', 'Продукти', 'Комунальні', 'Транспорт', 'Здоровʼя', 'Ресторани', 'Розваги', 'Інше']),
    { 'Оренда': 'need', 'Продукти': 'need', 'Комунальні': 'need', 'Транспорт': 'need', 'Здоровʼя': 'need', 'Ресторани': 'want', 'Розваги': 'want', 'Інше': 'want' });
});

test('сервер сповіщень рахує ліміт так само, як екран (з перекиданнями)', () => {
  const st = base();
  st.limitMoves = { a: { id: 'a', date: '2026-12-08', scope: 'shared', from: 'Розваги', to: 'Дім', amount: 1500 }, b: { id: 'b', date: '2026-12-09', scope: 'shared', from: 'Дім', to: '__other', amount: 500 } };
  const screen = calc.limitsFor(Object.assign({}, st, { limitMoves: Object.values(st.limitMoves) }), 'shared', F, T).lim;
  for (const cat of ['Розваги', 'Дім', 'Продукти']) {
    const d = moveDelta(st.limitMoves, 'shared', cat, F, T, st.settings.categoryLimits);
    assert.equal(st.settings.categoryLimits[cat] + d, screen[cat], cat);
  }
  // Розваги 7000 − 1500 = 5500: витрата 4500 — це 82%, а не 64% від ліміту з налаштувань
  const ex = [{ id: 'e', date: '2026-12-12', category: 'Розваги', amount: 4500 }];
  const a = limitAlert(st.settings, ex, ex[0], '2026-12-12', { moves: st.limitMoves });
  assert.equal(a.lim, 5500);
  assert.equal(a.level, 'near');
  assert.equal(limitAlert(st.settings, ex, ex[0], '2026-12-12'), null); // без перекидань — 64%, тиша
  // увесь ліміт перекинуто: витрата на «Розваги» — понад ліміт, а не «ліміту немає»
  const all = { z: { id: 'z', date: '2026-12-08', scope: 'shared', from: 'Розваги', to: 'Дім', amount: 7000 } };
  assert.equal(limitAlert(st.settings, ex, ex[0], '2026-12-12', { moves: all }).level, 'over');
  const o = calc.outsideOf(calc.limitsFor(Object.assign({}, st, { limitMoves: Object.values(all) }), 'shared', F, T).lim, ex, []);
  assert.deepEqual(o.rows, [{ c: 'Розваги', v: 4500, over: true }]);
});

test('v6.71: перекидання спільного ліміту — сповіщення партнеру, один раз; особисті й вимкнені — ні', async () => {
  const { runNotify, moveMessage } = await import('../lib/notify.mjs');
  delete process.env.FIREBASE_SERVICE_ACCOUNT;
  const db = {
    'shared_budget_data/settings': { partner1: 'Олена', partner2: 'Тарас', categoryLimits: {} },
    'shared_budget_data/limitMoves/lm_1': { id: 'lm_1', date: '2026-12-10', scope: 'shared', from: 'Розваги', to: 'Дім', amount: 7000, by: 'p1' },
    'shared_budget_data/limitMoves/lm_2': { id: 'lm_2', date: '2026-12-10', scope: 'p1', from: 'Хобі', to: 'Одяг', amount: 300, by: 'p1' },
    'shared_budget_data/limitMoves/lm_3': { id: 'lm_3', date: '2026-12-10', scope: 'shared', from: 'Кафе', to: '__other', amount: 500, by: 'p2' },
    'shared_budget_data/expenses/lm_4': { id: 'lm_4', date: '2026-12-10', title: 'Ліміт «Кафе» → Відпустка', amount: 1000, kind: 'savings', cats: { 'Кафе': 1000 }, mby: 'p1' },
    push_subs: { a: { subscription: { endpoint: 'A' }, owner: 'p1' }, b: { subscription: { endpoint: 'B' }, owner: 'p2' }, c: { subscription: { endpoint: 'C' }, owner: 'p1', moves: false } }
  };
  const fetchImpl = async (url, o = {}) => {
    const path = url.split('.firebaseio.com/')[1].replace(/\.json.*$/, '');
    if (o.method === 'PUT') { db[path] = JSON.parse(o.body); return { ok: true }; }
    return { ok: true, json: async () => db[path] ?? null };
  };
  const sent = [], push = { sendNotification: async (s, p) => sent.push([s.endpoint, JSON.parse(p).body]) };
  await runNotify([], { fetchImpl, push, mids: ['m:lm_1', 'm:lm_2', 'e:lm_4'] });
  assert.deepEqual(sent.map(x => [x[0], x[1].replace(/\s/g, ' ')]), [['B', 'Олена: 7 000 ₴ з «Розваги» в «Дім»'], ['B', 'Олена: 1 000 ₴ з «Кафе» у ціль «Відпустка»']], 'лише партнеру (B), особисте lm_2 — ні');
  sent.length = 0;
  await runNotify([], { fetchImpl, push, mids: ['m:lm_1', 'm:lm_3'] });
  assert.deepEqual(sent.map(x => [x[0], x[1].replace(/\s/g, ' ')]), [['A', 'Тарас: 500 ₴ з «Кафе» на інші витрати']], 'вдруге lm_1 не надсилаємо; C вимкнув');
  assert.equal(moveMessage({}, db['shared_budget_data/limitMoves/lm_2'], 'm'), null);
});

test('v6.71.1: без «Непередбаченого» в налаштуваннях перекинуте на «Інші витрати» не створює буфер', () => {
  const st = base();
  st.limitMoves.push({ id: 'm', date: '2026-12-10', scope: 'shared', from: 'Розваги', to: '__other', amount: 1 });
  const r = calc.limitsFor(st, 'shared', F, T);
  assert.equal(r.otherBase, 0);
  assert.equal(r.other, 1); // звільнено для покупок без ліміту; core.js bufferInfo() поверне null
  st.settings.bufferLimit = 500;
  const r2 = calc.limitsFor(st, 'shared', F, T);
  assert.equal(r2.otherBase, 500);
  assert.equal(r2.other, 501);
});

test('випадкові перекидання: гроші не зникають і не з’являються, ліміти не від’ємні, сервер = екран', () => {
  let seed = 7; const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
  const cats = ['Оренда', 'Продукти', 'Кафе', 'Розваги', 'Спорт', 'Дім'];
  for (let run = 0; run < 200; run++) {
    const lim0 = {}; cats.forEach(c => { if (rnd(5)) lim0[c] = (1 + rnd(40)) * 250; });
    const st = { settings: { categoryLimits: lim0, bufferLimit: rnd(2) ? 1000 : 0 }, expenses: [], limitMoves: [] };
    const spent = {}; cats.forEach(c => { spent[c] = rnd(3) ? rnd(9000) : 0; });
    for (let i = 0; i < 12; i++) {
      const L = calc.limitsFor(st, 'shared', F, T), src = Object.keys(L.lim)[rnd(Math.max(1, Object.keys(L.lim).length))];
      if (!src) break;
      const left = Math.floor(L.lim[src] - spent[src]); if (left < 1) continue; // як openLimitMove: не більше залишку
      const dests = Object.keys(L.lim).filter(c => c !== src).concat('__other'), to = dests[rnd(dests.length)];
      st.limitMoves.push({ id: 'r' + run + '_' + i, date: '2026-12-' + String(6 + rnd(20)).padStart(2, '0'), scope: 'shared', from: src, to, amount: 1 + rnd(left) });
    }
    const L = calc.limitsFor(st, 'shared', F, T);
    const sum0 = Object.values(lim0).reduce((t, v) => t + v, 0) + st.settings.bufferLimit;
    const sum1 = Object.values(L.lim).reduce((t, v) => t + v, 0) + L.other;
    assert.equal(Math.round(sum1 * 100), Math.round(sum0 * 100), 'сума лімітів + інші витрати не змінюється (прогін ' + run + ')');
    Object.values(L.lim).forEach(v => assert.ok(v >= 0));
    const mv = Object.fromEntries(st.limitMoves.map(m => [m.id, m]));
    Object.keys(L.lim).forEach(c => assert.equal(lim0[c] + moveDelta(mv, 'shared', c, F, T, lim0), L.lim[c], 'сервер = екран: ' + c));
  }
});
