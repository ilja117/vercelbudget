import test from 'node:test';
import assert from 'node:assert/strict';
import { readInput, askClaude, MODEL } from '../lib/ask.mjs';
import { handle } from '../api/ask.js';

const req = (body, auth = 'Bearer t') => new Request('http://x/api/ask', { method: 'POST', headers: { authorization: auth, 'content-type': 'application/json' }, body: JSON.stringify(body) });
const fake = res => ({ calls: [], messages: { create(p) { fake.last = p; return Promise.resolve(res); } } });
const ctx = { canSpend: 1000, currency: '₴' };

test('readInput перевіряє питання й дані', () => {
  assert.equal(readInput({}).error, 'empty question');
  assert.equal(readInput({ question: 'x'.repeat(501), context: ctx }).error, 'question too long');
  assert.equal(readInput({ question: 'Скільки?', context: [] }).error, 'no context');
  assert.equal(readInput({ question: 'Скільки?', context: { a: 'x'.repeat(130000) } }).error, 'context too large');
  assert.deepEqual(readInput({ question: ' Скільки? ', context: ctx }), { question: 'Скільки?', context: JSON.stringify(ctx) });
});

test('askClaude: модель, дані в запиті, текст відповіді, відмова', async () => {
  const r = await askClaude(fake({ stop_reason: 'end_turn', content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: 'Лишилось 1 000 ₴.' }] }), 'Скільки?', '{"canSpend":1000}');
  assert.deepEqual(r, { ok: true, text: 'Лишилось 1 000 ₴.' });
  assert.equal(fake.last.model, MODEL);
  assert.equal(MODEL, 'claude-haiku-5-5');
  assert.match(fake.last.messages[0].content, /"canSpend":1000/);
  assert.match(fake.last.messages[0].content, /Питання: Скільки\?/);
  assert.equal((await askClaude(fake({ stop_reason: 'refusal', content: [] }), 'q', '{}')).error, 'refusal');
});

test('api/ask: без ключа 503, без входу 401, погане питання 400, успіх 200', async () => {
  const old = process.env.ANTHROPIC_API_KEY;
  delete process.env.ANTHROPIC_API_KEY;
  assert.equal((await handle(req({ question: 'q', context: ctx }))).status, 503);
  process.env.ANTHROPIC_API_KEY = 'test';
  const ok = { verify: async () => 'uid', makeClient: () => fake({ stop_reason: 'end_turn', content: [{ type: 'text', text: 'Так.' }] }) };
  assert.equal((await handle(req({ question: 'q', context: ctx }), { ...ok, verify: async () => null })).status, 401);
  assert.equal((await handle(req({ question: '', context: ctx }), ok)).status, 400);
  const r = await handle(req({ question: 'q', context: ctx }), ok);
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { ok: true, text: 'Так.' });
  const busy = await handle(req({ question: 'q', context: ctx }), { ...ok, makeClient: () => ({ messages: { create: () => Promise.reject(Object.assign(new Error('x'), { status: 429 })) } }) });
  assert.equal(busy.status, 429);
  if (old === undefined) delete process.env.ANTHROPIC_API_KEY; else process.env.ANTHROPIC_API_KEY = old;
});
