// Регулярні платежі у виписці й у «Нові з картки» (v6.80): позначити, звірити вже сплачене, повторний імпорт, відміна. Сервер :8766.
const { chromium, devices } = require('playwright'), fs = require('fs');
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block' }), errs = [];
  let bad = 0; const ok = (n, v, x) => { if (!v) bad++; console.log((v ? 'OK   ' : 'FAIL ') + n + (x !== undefined ? ' | ' + JSON.stringify(x) : '')); };
  await c.route('**/fakefb.js', r => r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(__dirname + '/livefb.js', 'utf8') }));
  await c.route('**/xlsx.full.min.js', r => r.fulfill({ contentType: 'application/javascript', path: require.resolve('xlsx/dist/xlsx.full.min.js') }));
  await c.addInitScript(() => { localStorage.setItem('usbudget_intro', '1'); localStorage.setItem('usbudget_push_owner', 'p1'); });
  const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/'); await p.waitForTimeout(2200);
  const D = await p.evaluate(() => {
    const t = getTodayString(), d = n => addDays(t, -n), F = (id, title, amount, date, x) => Object.assign({ id, title, amount, frequency: 'month', startDate: date, endDate: '', kind: 'expense', type: 'expense', scope: 'shared', payer: 'card', category: 'Розваги', paidPeriods: [] }, x);
    state.expenses = []; state.personalExpenses = []; state.personalIncomes = []; state.contributions = []; state.settings.importRules = [];
    state.fixedExpenses = [F('fxn', 'Netflix', 300, d(4)), F('fxr', 'Оренда', 18000, d(6), { category: 'Комунальні' }), F('fxs', 'Spotify', 150, d(5)), F('fxm', 'Megogo', 200, d(2), { payer: 'p1' }), F('fxz', 'Зарплата', 40000, d(3), { kind: 'income', scope: 'p1' })];
    bookOccurrence(state.fixedExpenses[2], d(5)); // Spotify вже позначили руками
    state.expenses.push({ id: 'man1', date: d(1), title: 'Продукти', amount: 777, category: 'Продукти', payer: 'card' });
    saveToCloud(); renderAll(); return [0, 1, 2, 3, 4, 5, 6].map(d);
  });
  const dd = i => D[i].split('-').reverse().join('.');
  const csv = 'Дата,Опис,MCC,Сума в валюті картки\n' + [[dd(3), 'NETFLIX.COM', 5815, -330], [dd(5), 'Іван П.', 4829, -18000], [dd(4), 'Spotify AB', 5815, -165], [dd(1), 'Сільпо', 5411, -777], [dd(2), 'АТБ', 5411, -210]].map(r => r[0] + ' 12:00:00,' + r.slice(1).join(',')).join('\n');
  const load = async (text, owner) => { await p.evaluate(() => openBankImport()); await p.selectOption('#imp-owner', owner); await p.setInputFiles('#imp-file', { name: 'v.csv', mimeType: 'text/csv', buffer: Buffer.from(text) }); await p.waitForTimeout(900); };
  const rows = () => p.evaluate(() => [...document.querySelectorAll('#imp-list [data-i]')].map(r => [r.querySelector('.font-medium').textContent, r.querySelector('[data-on]').checked, (r.querySelector('[data-for]') || {}).value || '', (r.querySelector('p') || {}).textContent || r.querySelector('.text-xs').textContent]));
  const st = () => p.evaluate(() => ({ e: state.expenses.map(x => [x.title, x.amount, x.payer, x.date]), paid: state.fixedExpenses.map(f => f.paidPeriods.length), srv: Object.keys(window.__tree.shared_budget_data.expenses).length }));
  await load(csv, 'card'); let r = await rows(); r.forEach(x => console.log('     ', JSON.stringify(x)));
  const by = t => r.find(x => x[0].indexOf(t) === 0);
  ok('Netflix, Оренда, Spotify впізнані; Сільпо — повтор; АТБ — витрата', by('NETFLIX')[2] === 'fx:fxn' && by('Іван')[2] === 'fx:fxr' && by('Spotify')[2] === 'fx:fxs' && !by('Сільпо')[1] && by('АТБ')[2] === 'shared');
  ok('кнопка', /Додати 3/.test(await p.textContent('#imp-go')), await p.textContent('#imp-go'));
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT });
  ok('без виходу за край', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector('#imp-list').scrollWidth <= innerWidth));
  await p.tap('#imp-go'); await p.waitForTimeout(600); let s = await st();
  ok('записи без повторів, суми з банку', s.e.length === 5 && s.srv === 5 && s.paid.join() === '1,1,1,0,0' && s.e.some(x => /Netflix/.test(x[0]) && x[1] === 330) && s.e.some(x => /Spotify/.test(x[0]) && x[1] === 165), s);
  await load(csv, 'card'); r = await rows(); ok('повторний імпорт — лише схоже на записане вручну', r.length === 1 && !r[0][1], r); await p.evaluate(() => closeEdit());
  await p.waitForTimeout(300);
  // з особистої картки p1: своє спільне й зарплата
  await load('Дата,Опис,MCC,Сума в валюті картки\n' + `${dd(2)} 10:00:00,MEGOGO,5815,-200\n${dd(3)} 10:00:00,Зарплата,4829,41500\n${dd(1)} 09:00:00,Кава,5814,-80`, 'p1'); r = await rows();
  ok('Megogo й зарплата з картки p1', r[0][2] === 'fx:fxm' && r[1][2] === 'fx:fxz' && r[2][2] === 'shared', r);
  await p.locator('#imp-list [data-i="0"] [data-for]').selectOption('shared'); await p.waitForTimeout(100); // відмовились: звичайна витрата
  await p.tap('#imp-go'); await p.waitForTimeout(500);
  let q = await p.evaluate(() => [state.fixedExpenses[3].paidPeriods.length, state.fixedExpenses[4].paidPeriods.length, state.personalIncomes.map(x => x.amount), (state.settings.importRules.find(x => x.k === 'megogo') || {}).fx]);
  ok('відмова запамʼятана, зарплата з фактичною сумою', q[0] === 0 && q[1] === 1 && q[2].join() === '41500' && q[3] === '', q);
  await p.locator('#undo-toast button').last().tap(); await p.waitForTimeout(400);
  q = await p.evaluate(() => [state.fixedExpenses[4].paidPeriods.length, state.personalIncomes.length]); ok('«Відмінити» знімає позначку', q.join() === '0,0', q);
  // «Нові з картки»
  await p.evaluate(() => { switchTab('dashboard'); return firebase.database().ref('inbox/k1').set({ id: 'k1', who: 'p1', ts: Date.now() - 2 * 864e5, amount: 200, merchant: 'MEGOGO' }); }); await p.waitForTimeout(500);
  q = await p.evaluate(() => { const r = document.querySelector('#g-inbox [data-ib="k1"]'); return [r.querySelector('[data-ib-for]').value, r.querySelector('[data-ib-ok]').textContent.trim(), !!r.querySelector('[data-ib-cat]')]; });
  ok('з телефона — одразу як регулярний', q.join() === 'fx:fxm,Провести,false', q);
  await p.locator('#g-inbox [data-ib="k1"]').scrollIntoViewIfNeeded(); if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT.replace('.png', '2.png') });
  await p.selectOption('#g-inbox [data-ib-for]', 'own'); await p.waitForTimeout(150); ok('можна передумати', await p.locator('#g-inbox [data-ib-cat]').count() === 1);
  await p.selectOption('#g-inbox [data-ib-for]', 'fx:fxm'); await p.waitForTimeout(150);
  await p.locator('#g-inbox [data-ib-ok]').tap(); await p.waitForTimeout(500);
  q = await p.evaluate(() => [state.fixedExpenses[3].paidPeriods.length, state.expenses.filter(x => /Megogo/i.test(x.title)).map(x => [x.payer, x.amount, x.bank]), !!document.querySelector('#g-inbox [data-ib="k1"]')]);
  ok('проведено один раз', q[0] === 1 && q[1].length === 1 && q[1][0][0] === 'p1' && !q[2], q);
  await load('Дата,Опис,MCC,Сума в валюті картки\n' + `${dd(2)} 10:00:00,MEGOGO,5815,-200`, 'p1'); r = await rows(); ok('потім виписка — не дублює', r.length === 1 && !r[0][1], r); await p.evaluate(() => closeEdit());
  await p.evaluate(() => firebase.database().ref('inbox/k2').set({ id: 'k2', who: 'p1', ts: Date.now(), amount: 210, merchant: 'MEGOGO' })); await p.waitForTimeout(500);
  ok('ще один із телефона — попередження', /повтор/i.test(await p.textContent('#g-inbox [data-ib="k2"]')));
  console.log('errors', errs); await b.close(); process.exit(bad || errs.length ? 1 : 0);
})();
