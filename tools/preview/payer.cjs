// Зміна платника вже сплаченого регулярного: запис і борг змінюються, «Відмінити» повертає (v6.83). Сервер перегляду на :8766.
const { chromium, devices } = require('playwright'), fs = require('fs');
(async () => {
  const b = await chromium.launch(), errs = []; let bad = 0;
  const ok = (n, v, x) => { if (!v) bad++; console.log((v ? 'OK   ' : 'FAIL ') + n + (x !== undefined ? ' | ' + JSON.stringify(x) : '')); };
  const c = await b.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block' }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.route('**/fakefb.js', r => r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(__dirname + '/livefb.js', 'utf8') }));
  await p.goto('http://localhost:8766/'); await p.waitForTimeout(2200);
  await p.evaluate(() => {
    const t = getTodayString(), old = addDays(toLocalISO(getPeriodRange().start), -5), F = (id, x) => Object.assign({ id, title: id, amount: 1000, frequency: 'month', startDate: old, endDate: '', kind: 'expense', type: 'expense', scope: 'shared', payer: 'p1', category: 'Комунальні', paidPeriods: [] }, x);
    state.expenses = []; state.personalExpenses = []; state.contributions = []; state.settlements = []; state.settings.p1Pct = 50; state.settings.pctFrom = null; state.settings.modelStart = addDays(old, -30);
    state.fixedExpenses = [F('Світло'), F('Вода'), F('Спорт', { scope: 'p1', payer: 'p1', category: 'Інше' }), F('Старий', { payer: 'p2' })];
    bookOccurrence(state.fixedExpenses[0], old); bookOccurrence(state.fixedExpenses[0], t); bookOccurrence(state.fixedExpenses[2], t);
    bookOccurrence(state.fixedExpenses[3], t, { payer: 'p1' }); // регулярний уже на p2, а запис лишився на p1 (помилка до v6.83)
    state.expenses.push(Object.assign({}, state.expenses.find(x => x.id === 'exp_fx_Світло_' + t), { id: 'exp_fx_Світло_' + t + '_s1', amount: 100 })); // частина після «Розділити»
    saveToCloud(); renderAll();
  });
  const st = () => p.evaluate(() => ({ e: state.expenses.map(x => [x.title.split(' ')[0], x.amount, x.payer]), pe: state.personalExpenses.map(x => [x.title, x.paidBy || '', !!x.fromCard]), debt: Math.round(v4Balance(state).owe * 100) / 100, all: JSON.stringify(v4Balance(state)), srv: Object.values(window.__tree.shared_budget_data.expenses).map(x => x.payer).sort().join() }));
  const edit = async (id, payer, past) => { await p.evaluate(i => openEdit('fixed', i), id); if (payer) await p.selectOption('#ed-payer', payer); if (past) await p.selectOption('#ed-past', past); };
  const save = async () => { await p.locator('#edit-modal button[type=submit]').click(); await p.waitForTimeout(400); };
  let a = await st(); console.log('     ', a.all.slice(0, 300));
  await edit('Світло'); ok('без зміни платника питання немає', !await p.locator('#ed-past').count()); await p.evaluate(() => closeEdit());
  await edit('Вода', 'p2'); ok('несплачений — питання немає', !await p.locator('#ed-past').count()); await p.evaluate(() => closeEdit());
  await edit('Світло', 'p2'); ok('питання про сплачене, за замовчуванням — виправити', await p.locator('#ed-past').inputValue() === 'one', await p.locator('#ed-past-box').innerText());
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT }); await save();
  let s = await st(); ok('цей місяць (і частина) на p2, минулий — на p1; борг змінився; у базі так само', s.e.filter(x => x[0] === 'Світло').map(x => x[2]).join() === 'p1,p2,p2' && s.all !== a.all && s.srv === s.e.map(x => x[2]).sort().join(), s.e);
  await p.evaluate(() => { const u = [...document.querySelectorAll('button')].find(x => /Відмінити/.test(x.textContent) && x.offsetParent); u.click(); }); await p.waitForTimeout(400);
  s = await st(); ok('«Відмінити» повертає борг', s.all === a.all);
  await edit('Світло', 'card', 'all'); await save(); s = await st(); ok('усі сплачені — на картку', s.e.filter(x => x[0] === 'Світло').every(x => x[2] === 'card'), s.e);
  await edit('Світло', 'p1', 'none'); await save(); s = await st(); ok('лише майбутні — записи ті самі', s.e.filter(x => x[0] === 'Світло').every(x => x[2] === 'card'));
  await edit('Старий'); ok('старий випадок: видно, на кому записано', await p.locator('#ed-past').inputValue() === 'none', await p.locator('#ed-past-box p').innerText());
  await p.selectOption('#ed-past', 'one'); await save(); let s2 = await st(); ok('старий випадок виправлено', s2.e.find(x => x[0] === 'Старий')[2] === 'p2' && s2.all !== s.all);
  await edit('Спорт', 'p2'); await save(); s = await st(); ok('особистий: заплатив партнер → борг', s.pe[0][1] === 'p2' && /оплата: /.test(s.pe[0][0]) && s.all !== s2.all, s.pe);
  await edit('Спорт', 'card'); await save(); s = await st(); ok('особистий: з картки', s.pe[0][2] && !s.pe[0][1] && !/оплата/.test(s.pe[0][0]), s.pe);
  await edit('Спорт', 'p1'); await save(); s = await st(); ok('особистий: знову зі своїх', !s.pe[0][2] && !s.pe[0][1] && s.all === s2.all, s.pe);
  // кнопка «Запис»
  await p.evaluate(() => { state.settings.showPersonalRec = true; state.fixedExpenses.push({ id: 'ch', title: 'Чоботя', amount: 1350, frequency: 'month', startDate: getTodayString(), kind: 'expense', type: 'expense', scope: 'p2', payer: 'p1', category: 'Інше', paidPeriods: [] }); bookOccurrence(state.fixedExpenses[4], getTodayString()); saveToCloud(); switchTab('fixed'); renderAll(); }); await p.waitForTimeout(400);
  const row = t => p.locator('.g-rec:visible').filter({ hasText: t }).first(); s = await st();
  await row('Чоботя').locator('button', { hasText: 'Запис' }).tap(); await p.waitForTimeout(300);
  ok('«Запис» відкриває витрату партнера', await p.locator('#ed-amount').inputValue() === '1350' && /Чоботя/.test(await p.locator('#ed-title').inputValue())); await p.evaluate(() => closeEdit());
  await p.evaluate(() => { state.personalExpenses = state.personalExpenses.filter(x => x.owner !== 'p2'); saveToCloud(); renderAll(); }); await p.waitForTimeout(300);
  ok('загублений: «Запису немає»', /Запису немає/.test(await row('Чоботя').innerText()) && (await st()).all !== s.all);
  if (process.env.SHOT) { await row('Чоботя').scrollIntoViewIfNeeded(); await p.screenshot({ path: process.env.SHOT }); }
  await row('Чоботя').locator('button', { hasText: 'Запису немає' }).tap(); await p.waitForTimeout(300); if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT.replace('.png', '2.png') });
  await p.locator('#modal-confirm-btn').tap(); await p.waitForTimeout(400); s2 = await st();
  ok('відновлено: борг той самий, без дублів', s2.all === s.all && await p.evaluate(() => state.personalExpenses.filter(x => x.owner === 'p2').length === 1 && state.fixedExpenses[4].paidPeriods.length === 1), s2.pe);
  await p.evaluate(() => { localStorage.setItem('usbudget_lang', 'en'); }); await p.reload(); await p.waitForTimeout(2200);
  await p.evaluate(() => { const fx = { id: 'E', title: 'E', amount: 10, frequency: 'month', startDate: getTodayString(), kind: 'expense', type: 'expense', scope: 'shared', payer: 'p1', paidPeriods: [] }; state.fixedExpenses.push(fx); bookOccurrence(fx, addDays(getTodayString(), -40)); bookOccurrence(fx, getTodayString()); renderAll(); openEdit('fixed', 'E'); });
  await p.selectOption('#ed-payer', 'card'); await p.waitForTimeout(400); const en = (await p.locator('#ed-past-box').textContent()).replace(/Олена|Тарас/g, ''); ok('англійською', !/[а-яіїє]/i.test(en), en);
  ok('без помилок сторінки', !errs.length, errs); await b.close(); process.exit(bad ? 1 : 0);
})();
