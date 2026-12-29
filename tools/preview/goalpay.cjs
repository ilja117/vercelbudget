// Внесок у ціль за рахунок ліміту: додати, змінити суму/дату/час/джерело, видалити, «Відмінити» (v6.80). Сервер перегляду на :8766.
const { chromium, devices } = require('playwright'), fs = require('fs');
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block' }), p = await c.newPage(), errs = [];
  let bad = 0; const ok = (n, v, x) => { if (!v) bad++; console.log((v ? 'OK   ' : 'FAIL ') + n + (x !== undefined ? ' | ' + JSON.stringify(x) : '')); };
  p.on('pageerror', e => errs.push(e.message));
  await p.route('**/fakefb.js', r => r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(__dirname + '/livefb.js', 'utf8') }));
  await p.goto('http://localhost:8766/'); await p.waitForTimeout(2500);
  await p.evaluate(() => {
    state.personalCategories.p1 = ['Подорожі/відпустка', 'Хобі']; state.personalCategoryLimits.p1 = { 'Подорожі/відпустка': 3500 }; state.personalLimitKind = { p1: { 'Подорожі/відпустка': 'want' }, p2: {} };
    state.goals = state.goals.filter(g => g.scope !== 'p1').concat({ id: 'pgoal_1', title: 'Море', target: 30000, current: 0, scope: 'p1', deadline: '', history: [] });
    saveToCloud(); switchTab('p1'); renderAll();
  });
  const st = () => p.evaluate(() => { const g = state.goals.find(x => x.id === 'pgoal_1'), h = g.history[0], r = h && (state.personalExpenses.find(x => x.id === h.src)); const m = curBudgetMonth(getTodayString());
    const t = window.__tree.shared_budget_data; return { cur: g.current, n: g.history.length, h: h && [h.amount, h.date, h.time], r: r && [r.amount, r.date, r.time, r.cats || null, r.title], sp: limitSpentMap(state.personalExpenses.filter(x => x.owner === 'p1' && x.date >= m.from))['Подорожі/відпустка'] || 0, srv: t.goals.pgoal_1.current }; });
  const save = () => p.locator('#edit-modal button[type=submit]').click().then(() => p.waitForTimeout(400));
  const errT = () => p.evaluate(() => (document.querySelector('#edit-modal [data-err]') || {}).textContent);
  const today = await p.evaluate(() => getTodayString()), yest = await p.evaluate(() => addDays(getTodayString(), -1));
  await p.waitForTimeout(400); await p.evaluate(() => { const c = document.querySelector('button[data-gpay="pgoal_1"]').closest('.g-fold'); if (c) c.querySelector('.g-fold-head').click(); }); await p.waitForTimeout(600);
  await p.locator('button[data-gpay="pgoal_1"]').first().scrollIntoViewIfNeeded(); await p.locator('button[data-gpay="pgoal_1"]').first().tap();
  await p.fill('#gp-amt', '4000'); await p.selectOption('#gp-src', 'lim:Подорожі/відпустка'); await save();
  ok('більше за ліміт — не дає', /лишилось 3\s500/.test(await errT()), await errT());
  await p.fill('#gp-amt', '2500,50'); await p.fill('#gp-time', '14:30');
  await p.screenshot({ path: process.env.SHOT || '/tmp/gp1.png' }); await save();
  let s = await st(); ok('внесок 2 500,50 з ліміту', s.cur === 2500.5 && s.sp === 2500.5 && s.h[2] === '14:30' && s.srv === 2500.5, s);
  const edit = async () => { await p.locator('button[data-gpay-key]').first().scrollIntoViewIfNeeded(); await p.locator('button[data-gpay-key]').first().tap(); await p.waitForTimeout(200); };
  await edit(); await p.fill('#gp-amt', '3000'); await p.fill('#gp-date', yest); await p.fill('#gp-time', '09:05'); await save();
  s = await st(); ok('сума, дата й час змінені', s.cur === 3000 && s.sp === 3000 && s.h[1] === yest && s.r[2] === '09:05' && s.n === 1 && s.srv === 3000, s);
  if (process.env.SHOT) { await p.locator('button[data-gpay-key]').first().scrollIntoViewIfNeeded(); await p.screenshot({ path: process.env.SHOT.replace('.png', '2.png') }); }
  await edit(); await p.selectOption('#gp-src', 'own:p1'); await save();
  s = await st(); ok('перемкнули на свої гроші — ліміт вільний', s.cur === 3000 && s.sp === 0 && !s.r[3] && s.n === 1, s);
  await p.locator('#undo-toast button').last().tap(); await p.waitForTimeout(400); s = await st(); ok('«Відмінити» вертає ліміт', s.cur === 3000 && s.sp === 3000 && s.n === 1, s);
  await p.evaluate(() => { const h = state.goals.find(g => g.id === 'pgoal_1').history[0]; openEdit('pexpense', h.src, 'p1'); document.getElementById('ed-amount').value = '1000'; document.querySelector('#edit-modal form').requestSubmit(); }); await p.waitForTimeout(400);
  s = await st(); ok('правка самого запису міняє й ціль', s.cur === 1000 && s.sp === 1000 && s.srv === 1000, s);
  await edit(); await p.locator('#edit-modal [data-del]').tap(); await p.waitForTimeout(400); s = await st(); ok('видалення', s.cur === 0 && s.n === 0 && s.sp === 0, s);
  await p.locator('#undo-toast button').last().tap(); await p.waitForTimeout(400); s = await st(); ok('відміна видалення', s.cur === 1000 && s.n === 1 && s.sp === 1000, s);
  // спільна ціль зі спільного ліміту
  const sh = await p.evaluate(() => { switchTab('goals'); const g = state.goals.find(x => (x.scope || 'shared') === 'shared'); g.target = g.current + 50000; state.settings.categoryLimits = { 'Розваги': 5000 }; state.settings.limitKind = { 'Розваги': 'want' }; saveToCloud(); renderAll(); return [g.id, g.current]; });
  await p.locator(`button[data-gpay="${sh[0]}"]:not([data-gpay-key])`).tap(); await p.fill('#gp-amt', '100'); await p.selectOption('#gp-src', 'lim:Розваги'); await save();
  const r = await p.evaluate(id => { const g = state.goals.find(x => x.id === id), h = g.history.at(-1), e = state.expenses.find(x => x.id === h.src); return [g.current, e && e.payer, e && e.cats]; }, sh[0]);
  ok('спільна ціль зі спільного ліміту', r[0] === sh[1] + 100 && r[1] === 'card' && r[2]['Розваги'] === 100, r);
  await p.setViewportSize({ width: 360, height: 740 }); await p.locator('button[data-gpay-key]:visible').first().tap();
  ok('без виходу за край', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector('#edit-modal form').scrollWidth <= innerWidth));
  console.log('errors', errs); await b.close(); process.exit(bad || errs.length ? 1 : 0);
})();
