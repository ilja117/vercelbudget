import test from 'node:test';
import assert from 'node:assert/strict';
import { partnerMessage, wants, runNotify } from '../lib/notify.mjs';

const nb = s => s.replace(/\s/g, ' ');

test('partnerMessage: імʼя, сума, назва і категорія', () => {
  const m = partnerMessage({ partner1: 'Олена' }, { by: 'p1', amount: 2400, title: 'Сільпо', category: 'Продукти' });
  assert.equal(nb(m.body), 'Олена: 2 400 ₴ — Сільпо (Продукти)');
  assert.equal(nb(partnerMessage({}, { by: 'p2', amount: 85, category: 'Кафе' }).body), 'Партнер 2: 85 ₴ — Кафе');
  assert.equal(partnerMessage({}, { amount: 5 }), null);
  assert.equal(partnerMessage({}, { by: 'p1', amount: 0 }), null);
});

test('wants: лише партнер, поріг пристрою, за замовчуванням вимкнено', () => {
  const rec = { by: 'p1', amount: 850 }, sub = { subscription: {} };
  assert.equal(wants({ ...sub, owner: 'p2' }, rec), false);
  assert.equal(wants({ ...sub, owner: 'p2', partnerMin: 0 }, rec), true);
  assert.equal(wants({ ...sub, owner: 'p2', partnerMin: 1000 }, rec), false);
  assert.equal(wants({ ...sub, owner: 'p2', partnerMin: 500 }, rec), true);
  assert.equal(wants({ ...sub, owner: 'p1', partnerMin: 0 }, rec), false);
});

test('runNotify: надсилає один раз і лише партнеру', async () => {
  delete process.env.FIREBASE_SERVICE_ACCOUNT;
  const db = {
    'shared_budget_data/settings': { partner1: 'Олена' },
    'shared_budget_data/expenses/e1': { id: 'e1', by: 'p1', amount: 2400, title: 'Сільпо' },
    push_subs: { a: { subscription: { endpoint: 'A' }, owner: 'p1', partnerMin: 0 }, b: { subscription: { endpoint: 'B' }, owner: 'p2', partnerMin: 1000 } }
  };
  const fetchImpl = async (url, o = {}) => {
    const path = url.split('.firebaseio.com/')[1].replace(/\.json.*$/, '');
    if (o.method === 'PUT') { db[path] = JSON.parse(o.body); return { ok: true }; }
    return { ok: true, json: async () => db[path] ?? null };
  };
  const sent = [], push = { sendNotification: async (s, p) => sent.push([s.endpoint, JSON.parse(p).body]) };
  assert.deepEqual(await runNotify(['e1'], { fetchImpl, push }), { sent: 1 });
  assert.equal(sent[0][0], 'B');
  assert.deepEqual(await runNotify(['e1'], { fetchImpl, push }), { sent: 0 });
});
