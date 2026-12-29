import test from 'node:test';
import assert from 'node:assert/strict';
import calc from './calc.mjs';
import { parseMoney, normalize, whoByKey, itemId, isDuplicate, claimPayment } from '../lib/inbox.mjs';

test('суми з iPhone і Android у різних форматах', () => {
  const c = (s, a, cur) => { const r = parseMoney(s); assert.equal(r.amount, a, s); if (cur !== undefined) assert.equal(r.currency, cur, s); };
  c('₴482,00', 482, 'UAH');
  c('1 234,56 ₴', 1234.56, 'UAH');
  c('1 234,5 грн', 1234.5, 'UAH');
  c('UAH 1,234.50', 1234.5, 'UAH');
  c('$12.99', 12.99, 'USD');
  c('-150,00 €', 150, 'EUR');
  c('1,234', 1234, null);
  c('1.234.567', 1234567, null);
  c('Покупка 89.90 UAH Сільпо', 89.9, 'UAH');
  c(250, 250, null);
  assert.equal(parseMoney('немає суми'), null);
});

test('тіло запиту: суму обов’язково, решта підчищається', () => {
  assert.deepEqual(normalize({ amount: '₴482,00', merchant: '  Сільпо\n', card: 'Mono Black', src: 'iphone' }), { amount: 482, currency: 'UAH', merchant: 'Сільпо', card: 'Mono Black', src: 'iphone' });
  assert.equal(normalize({ text: 'Оплата 99,5 грн АТБ' }).amount, 99.5);
  assert.equal(normalize({ merchant: 'X' }).error, 'amount');
  assert.equal(normalize({ amount: '0' }).error, 'amount');
  assert.equal(normalize({ amount: 99999999 }).error, 'amount');
  assert.equal(normalize({ amount: 5, src: 'evil' }).src, 'phone');
  assert.equal(normalize({ amount: 5, merchant: 'a'.repeat(500) }).merchant.length, 80);
});

test('ключ: лише точний збіг, короткі відкидаються', () => {
  const keys = { p1: 'A'.repeat(32), p2: 'B'.repeat(32) };
  assert.equal(whoByKey(keys, 'A'.repeat(32)), 'p1');
  assert.equal(whoByKey(keys, 'B'.repeat(32)), 'p2');
  assert.equal(whoByKey(keys, 'C'.repeat(32)), null);
  assert.equal(whoByKey(keys, ''), null);
  assert.equal(whoByKey({ p1: 'short' }, 'short'), null);
  assert.equal(whoByKey(null, 'A'.repeat(32)), null);
});

test('повтор за ту саму хвилину — той самий id', () => {
  const it = { amount: 10, merchant: 'Кава' };
  assert.equal(itemId('p1', it, 60000 * 5 + 1), itemId('p1', it, 60000 * 5 + 59000));
  assert.notEqual(itemId('p1', it, 60000 * 5), itemId('p2', it, 60000 * 5));
  assert.notEqual(itemId('p1', it, 60000 * 5), itemId('p1', it, 60000 * 6));
});

test('приймач: ключ → запис у inbox; чужий ключ → 401', async () => {
  const { generateKeyPairSync } = await import('node:crypto');
  const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  process.env.FIREBASE_SERVICE_ACCOUNT = JSON.stringify({ client_email: 't@t', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }) });
  const db = { 'shared_budget_data/settings/inboxKeys': { p1: 'K'.repeat(32), p2: 'L'.repeat(32) }, 'inbox': null };
  const puts = [];
  globalThis.fetch = async (url, o = {}) => {
    if (url.startsWith('https://oauth2')) return new Response(JSON.stringify({ access_token: 'tok', expires_in: 3600 }));
    const path = new URL(url).pathname.slice(1).replace(/\.json$/, '');
    if (path === 'inbox_seen' && o.method === 'PUT') { db[path] = JSON.parse(o.body); return new Response('{}'); } // журнал (v6.79)
    if (o.method === 'PUT') { puts.push([path, JSON.parse(o.body)]); return new Response('{}'); }
    return new Response(JSON.stringify(db[path] ?? null));
  };
  const { POST } = await import('../api/inbox.js');
  const req = (k, body) => new Request('https://x.test/api/inbox?k=' + k, { method: 'POST', body: JSON.stringify(body) });
  let r = await POST(req('L'.repeat(32), { amount: '₴482,00', merchant: 'Сільпо', src: 'iphone' }));
  assert.equal(r.status, 200);
  assert.equal(puts.length, 1);
  assert.match(puts[0][0], /^inbox\/[0-9a-f]{16}$/);
  assert.equal(puts[0][1].who, 'p2');
  assert.equal(puts[0][1].amount, 482);
  r = await POST(req('Z'.repeat(32), { amount: 5 }));
  assert.equal(r.status, 401);
  r = await POST(req('K'.repeat(32), { merchant: 'без суми' }));
  assert.equal(r.status, 400);
  assert.equal(puts.length, 1);
  delete process.env.FIREBASE_SERVICE_ACCOUNT;
});

test('Android: сирий текст сповіщення різних банків', () => {
  const n = (title, text) => normalize({ title, text, src: 'android' });
  let r = n('Приват24', 'Покупка 482.00 UAH Сільпо. Картка *1234. Бал. 10 234.56 UAH');
  assert.equal(r.amount, 482); assert.equal(r.merchant, 'Сільпо'); assert.equal(r.currency, 'UAH'); assert.match(r.raw, /Приват24/);
  r = n('monobank', '🛒 Сільпо -482.00₴ Баланс 5 000.00₴'); assert.equal(r.amount, 482); assert.equal(r.merchant, 'Сільпо');
  r = n('ПриватБанк', 'Списання 1 200,00 UAH. NOVA POSHTA. Залишок 3 400,00 UAH'); assert.equal(r.amount, 1200); assert.equal(r.merchant, 'NOVA POSHTA');
  r = n('Starbucks', '₴155.00 with Visa •••• 1234'); assert.equal(r.amount, 155); assert.equal(r.merchant, 'Starbucks');
  r = n('', 'Оплата 89,90 грн, АТБ-маркет, картка **5678 14:32'); assert.equal(r.amount, 89.9); assert.equal(r.merchant, 'АТБ-маркет');
  const inc = n('Приват24', 'Зарахування 5000.00 UAH від Іван');
  assert.equal(inc.kind, 'in'); assert.equal(inc.amount, 5000); assert.equal(inc.merchant, 'Іван');
  assert.equal(n('monobank', 'Код підтвердження 1234').error, 'not purchase');
  assert.equal(n('monobank', 'Вітаємо!').error, 'amount');
});

test('дубль: та сама сума тієї ж людини за 2 хвилини', () => {
  const ex = { a: { who: 'p1', amount: 482, ts: 1000000 } };
  assert.equal(isDuplicate(ex, 'p1', { amount: 482 }, 1000000 + 90000), true);
  assert.equal(isDuplicate(ex, 'p1', { amount: 482 }, 1000000 + 180000), false);
  assert.equal(isDuplicate(ex, 'p2', { amount: 482 }, 1000000 + 1000), false);
  assert.equal(isDuplicate(ex, 'p1', { amount: 483 }, 1000000 + 1000), false);
});

test('приймач Android: параметри з посилання, dry, дубль', async () => {
  const { generateKeyPairSync } = await import('node:crypto');
  const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  process.env.FIREBASE_SERVICE_ACCOUNT = JSON.stringify({ client_email: 't@t', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }) });
  const db = { 'shared_budget_data/settings/inboxKeys': { p1: 'K'.repeat(32) }, 'inbox': {} };
  const puts = [];
  globalThis.fetch = async (url, o = {}) => {
    if (url.startsWith('https://oauth2')) return new Response(JSON.stringify({ access_token: 'tok', expires_in: 3600 }));
    const path = new URL(url).pathname.slice(1).replace(/\.json$/, '');
    if (path === 'inbox_seen' && o.method === 'PUT') { db[path] = JSON.parse(o.body); return new Response('{}'); }
    if (o.method === 'PUT') { const v = JSON.parse(o.body); puts.push(v); db['inbox'][v.id] = v; return new Response('{}'); }
    return new Response(JSON.stringify(db[path] ?? null));
  };
  const { POST } = await import('../api/inbox.js?android');
  const q = (extra) => new Request('https://x.test/api/inbox?k=' + 'K'.repeat(32) + '&src=android&title=' + encodeURIComponent('Приват24') + '&text=' + encodeURIComponent('Покупка 482.00 UAH Сільпо. Бал. 9 000.00 UAH') + extra, { method: 'POST' });
  let j = await (await POST(q('&dry=1'))).json();
  assert.equal(j.dry, true); assert.equal(j.item.amount, 482); assert.equal(j.item.merchant, 'Сільпо'); assert.equal(puts.length, 0);
  j = await (await POST(q(''))).json();
  assert.equal(j.ok, true); assert.equal(puts.length, 1); assert.equal(puts[0].src, 'android');
  j = await (await POST(q(''))).json();
  assert.equal(j.ignored, 'duplicate'); assert.equal(puts.length, 1);
  db.inbox = {}; // додали чи пропустили — друге сповіщення не вертає платіж
  j = await (await POST(q(''))).json();
  assert.equal(j.ignored, 'duplicate'); assert.equal(puts.length, 1);
  delete process.env.FIREBASE_SERVICE_ACCOUNT;
});

test('справжні сповіщення monobank, Privat24 і Google Гаманця', () => {
  const n = (title, text) => normalize({ title, text, src: 'android' });
  // вхідний переказ — надходження з ім'ям відправника
  let i = n('👉💳 0.50₴', 'Від: Сергій Зоммер\nБаланс 9 247.64₴ 🥷');
  assert.equal(i.kind, 'in'); assert.equal(i.amount, 0.5); assert.equal(i.merchant, 'Сергій Зоммер');
  i = n('Privat24', '+2₴ Зарахування переказу: від ILLIA MIROSHNYCHENKO\n5*36 18:49\nБал. 23 825.68₴\nКред. ліміт 20 000₴');
  assert.equal(i.kind, 'in'); assert.equal(i.amount, 2); assert.equal(i.merchant, 'ILLIA MIROSHNYCHENKO');
  assert.equal(n('Privat24', '+500₴ Переказ з картки. 5*36 10:00 Бал. 900₴').merchant, 'Надходження');
  // реклама банку — пропустити
  assert.equal(n('Ви виграли промокод!', '100 грн на monoмаркеті').error, 'not purchase');
  // вихідний переказ на картку — витрата з зрозумілою назвою
  i = n('👈💳 2.00₴', '545708******9236\nБаланс 9 236.14₴');
  assert.equal(i.kind, undefined); assert.equal(i.amount, 2); assert.equal(i.merchant, 'Переказ на картку');
  // реакція на переказ — без суми
  assert.equal(n('Відповідь на ваш переказ', 'Сергій З. реагує: «🐷»').error, 'amount');
  // вихідний переказ людині: ініціал не губиться
  let r = n('👈💳 1.00₴', 'Сергій З.\nБаланс 9 247.14₴ 🥷');
  assert.equal(r.amount, 1); assert.equal(r.merchant, 'Сергій З');
  // покупка в monobank: сума з назви, баланс відкинуто
  r = n('📦 2 006.13₴', 'AliExpress\nБаланс 9 248.14₴ 🥷');
  assert.equal(r.amount, 2006.13); assert.equal(r.merchant, 'AliExpress');
  // Privat24: категорія банку, маска картки, час, баланс і ліміт відкинуто
  r = n('Privat24', '-30₴ Транспорт. IPAY   *KYIVTR, KYIV\n5*36 22:30\nБал. 23 824.68₴\nКред. ліміт 20 000₴');
  assert.equal(r.amount, 30); assert.equal(r.merchant, 'IPAY *KYIVTR KYIV');
  // Google Гаманець: магазин у заголовку, картка в тексті
  r = n('IPAY   *KYIVTR', '30,00 грн – Mastercard PrivatBank ••9236');
  assert.equal(r.amount, 30); assert.equal(r.merchant, 'IPAY *KYIVTR');
  // той самий платіж від банку й Гаманця — дубль
  assert.equal(isDuplicate({ a: { who: 'p1', amount: 30, ts: 1000 } }, 'p1', { amount: 30 }, 1000 + 20000), true);
  // переказ собі: −2 з mono і +2 на Приват — не дубль
  assert.equal(isDuplicate({ a: { who: 'p1', amount: 2, ts: 1000 } }, 'p1', { amount: 2, kind: 'in' }, 1000 + 20000), false);
});

test('Privat24: «+сума» — надходження, «-сума» — витрата', () => {
  const n = t => normalize({ title: 'Privat24', text: t, src: 'android' });
  for (const t of ['+500₴ Поповнення картки 5*36 10:00 Бал. 900₴', '+500.00 UAH Переказ з карти на карту. 5*36 Бал. 1 400₴', '+1 250,50₴ Зарплата 5*36 Бал. 9 000₴', '+30₴ Кешбек 5*36']) assert.equal(n(t).kind, 'in', t);
  assert.equal(n('+500.00 UAH Переказ з карти на карту. 5*36 Бал. 1 400₴').merchant, 'Надходження');
  assert.equal(n('+1 250,50₴ Зарплата 5*36 Бал. 9 000₴').merchant, 'Зарплата');
  const r = n('-500₴ Продукти. SILPO 5*36 12:00 Бал. 400₴');
  assert.equal(r.amount, 500); assert.equal(r.merchant, 'SILPO');
});

// v6.79: журнал побачених платежів. База-заглушка з ETag, як у Firebase REST
function fakeDb(init) {
  let val = init || null, v = 1;
  return {
    get val() { return val; },
    fetch: async (url, o = {}) => {
      await new Promise(r => setTimeout(r, 1));
      if (o.method === 'PUT') { if (o.headers['if-match'] !== 'e' + v) return { ok: false, status: 412 }; val = JSON.parse(o.body); v++; return { ok: true, status: 200 }; }
      const body = JSON.parse(JSON.stringify(val)), tag = 'e' + v;
      return { ok: true, status: 200, json: async () => body, headers: { get: () => tag } };
    }
  };
}
const T = Date.parse('2026-12-26T14:44:00Z'), MIN = 60000;
const claim = (db, who, id, dt, x) => claimPayment({ who, id, ts: T + dt, it: { amount: 208, merchant: 'Галинка', src: 'phone', ...x }, url: 'u', fetchImpl: db.fetch, now: T + dt });

test('повтор: два сповіщення водночас (банк + Google Wallet) — один платіж', async () => {
  const db = fakeDb(), r = await Promise.all([claim(db, 'p1', 'a', 0), claim(db, 'p1', 'b', 300)]);
  assert.deepEqual(r.map(x => x.dup).sort(), [false, true]);
  assert.ok(r.every(x => x.ok));
});
test('повтор: monobank ще раз шле той самий рядок через годину, коли платіж уже додано', async () => {
  const db = fakeDb();
  assert.equal((await claim(db, 'p1', 'm1', 0, { src: 'mono' })).dup, false);
  assert.equal((await claim(db, 'p1', 'm1', 60 * MIN, { src: 'mono' })).dup, true);
});
test('повтор: monobank і сповіщення телефона про ту саму оплату; дві справжні однакові покупки лишаються двома', async () => {
  const db = fakeDb();
  assert.equal((await claim(db, 'p1', 'm1', 0, { src: 'mono' })).dup, false);
  assert.equal((await claim(db, 'p1', 'a1', 4 * MIN)).dup, true);
  assert.equal((await claim(db, 'p1', 'm2', 5 * MIN, { src: 'mono' })).dup, false);
  assert.equal((await claim(db, 'p1', 'a2', 8 * MIN)).dup, true);
});
test('не повтор: інша людина, інша сума, надходження, пізніше за 2 хв', async () => {
  const db = fakeDb();
  await claim(db, 'p1', 'a', 0);
  assert.equal((await claim(db, 'p2', 'b', 1000)).dup, false);
  assert.equal((await claim(db, 'p1', 'c', 1000, { amount: 209 })).dup, false);
  assert.equal((await claim(db, 'p1', 'd', 1000, { kind: 'in' })).dup, false);
  assert.equal((await claim(db, 'p1', 'e', 3 * MIN)).dup, false);
});
test('журнал: старше 7 днів прибирається; база недоступна — платіж не губиться', async () => {
  const db = fakeDb({ old: { who: 'p1', ts: T - 8 * 864e5, amount: 1 } });
  await claim(db, 'p1', 'a', 0);
  assert.deepEqual(Object.keys(db.val), ['a']);
  assert.deepEqual(await claimPayment({ who: 'p1', id: 'x', ts: T, it: { amount: 5 }, url: 'u', fetchImpl: async () => ({ ok: false }) }), { dup: false, ok: false });
});
test('запит на оплату — ще не покупка; сама оплата проходить', () => {
  assert.equal(normalize({ title: 'Privat24', text: 'NovaPay запитує оплату 2883.98 грн' }).error, 'not purchase');
  assert.equal(normalize({ title: 'Privat24', text: 'Оплата 2883.98 грн NovaPay' }).amount, 2883.98);
});

test('inboxTwin: підказка про схожий запис', () => {
  const ts = new Date(2026, 11, 26, 16, 44).getTime(), it = { id: 'a', who: 'p1', ts, amount: 208, merchant: 'Марина С' };
  const tw = (st, w) => calc.inboxTwin(it, st, w || []);
  assert.equal(tw({}), null);
  assert.equal(tw({ expenses: [{ id: 'e', amount: 208, title: 'Галинка', date: '2026-12-25' }] }).title, 'Галинка'); // вручну, сусідній день
  assert.equal(tw({ expenses: [{ id: 'e', amount: 208, title: 'Галинка', date: '2026-12-23' }] }), null);
  assert.equal(tw({ expenses: [{ id: 'e', amount: 207, title: 'Галинка', date: '2026-12-26' }] }), null);
  const ib = (dt, title) => ({ personalExpenses: [{ id: 'ib_z', bank: 'inbox:z', ts: ts + dt, date: '2026-12-26', amount: 208, title }] });
  assert.ok(tw(ib(-5 * MIN, 'Марина С')));             // та сама оплата з телефона партнера
  assert.equal(tw(ib(-120 * MIN, 'Марина С')), null);  // той самий магазин за 2 години — інша покупка
  assert.ok(tw(ib(-120 * MIN, 'Галинка')));
  const b = { ...it, id: 'b', who: 'p2', ts: ts - MIN };
  assert.equal(tw({}, [it, b]).wait, true);
  assert.equal(calc.inboxTwin(b, {}, [it, b]), null);  // позначено лише пізніший
});
