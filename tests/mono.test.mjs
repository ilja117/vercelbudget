// npm test: monobank вебхук (v6.54)
import test from 'node:test';
import assert from 'node:assert/strict';
import { fromMono, monoItemId, setMonoWebhook } from '../lib/mono.mjs';

const hook = si => ({ type: 'StatementItem', data: { account: 'acc', statementItem: Object.assign({ id: 'ZuHWzqkKGVo=', time: 1765530000, description: 'Сільпо', mcc: 5411, amount: -41200, currencyCode: 980, balance: 1000000 }, si) } });

test('покупка: сума в гривнях, магазин, MCC, час', () => {
  const it = fromMono(hook({}));
  assert.equal(it.amount, 412); assert.equal(it.merchant, 'Сільпо'); assert.equal(it.mcc, '5411');
  assert.equal(it.kind, undefined); assert.equal(it.currency, ''); assert.equal(it.src, 'mono'); assert.equal(it.ts, 1765530000000);
});
test('надходження — kind in; копійки', () => {
  const it = fromMono(hook({ amount: 4800050, description: 'Від: ТОВ Ромашка' }));
  assert.equal(it.kind, 'in'); assert.equal(it.amount, 48000.5);
});
test('чуже і нулі — пропуск', () => {
  assert.equal(fromMono({ type: 'Other' }).error, 'not statement');
  assert.equal(fromMono(hook({ amount: 0 })).error, 'amount');
  assert.equal(fromMono(null).error, 'not statement');
});
test('повтор від monobank — той самий id', () => {
  const a = fromMono(hook({})), b = fromMono(hook({}));
  assert.equal(monoItemId('p1', a), monoItemId('p1', b));
  assert.notEqual(monoItemId('p1', a), monoItemId('p2', a));
  assert.notEqual(monoItemId('p1', a), monoItemId('p1', fromMono(hook({ id: 'other' }))));
});
test('підключення: правильний запит до monobank', async () => {
  let seen;
  const f = async (u, o) => { seen = { u, o }; return { ok: true, status: 200, json: async () => ({}) }; };
  const r = await setMonoWebhook('TOKEN', 'https://x.vercel.app/api/mono?k=abc', f);
  assert.equal(r.ok, true); assert.equal(seen.u, 'https://api.monobank.ua/personal/webhook');
  assert.equal(seen.o.headers['X-Token'], 'TOKEN'); assert.deepEqual(JSON.parse(seen.o.body), { webHookUrl: 'https://x.vercel.app/api/mono?k=abc' });
  const bad = await setMonoWebhook('T', 'u', async () => ({ ok: false, status: 403, json: async () => ({ errorDescription: 'Unknown \'X-Token\'' }) }));
  assert.equal(bad.ok, false); assert.match(bad.error, /X-Token/);
});
