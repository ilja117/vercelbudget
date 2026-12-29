// v6.79: головна не «стрибає»: платежі в «Нові з картки» не зсувають екран, свій порядок блоків тримається після кожного перемальовування;
// повтори позначено. Сервер :8766; запуск: node tools/preview/steady.cjs (LAY=0 — стандартний порядок)
const { chromium, devices } = require('playwright'); const fs = require('fs');
(async () => {
  const b = await chromium.launch(); const errs = [], res = []; const custom = process.env.LAY !== '0';
  const ctx = await b.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block' });
  await ctx.route('**/fakefb.js', r => r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(__dirname + '/livefb.js', 'utf8') }));
  await ctx.addInitScript(custom => {
    localStorage.setItem('usbudget_intro', '1'); localStorage.setItem('usbudget_push_owner', 'p1');
    if (custom) localStorage.setItem('usbudget_layout', JSON.stringify({ home: { order: ['up', 'recent', 'limits', 'debt', 'shop', 'compare', 'where', 'box'], st: { up: 'page', recent: 'more', shop: 'off' } } }));
    const ids = '.g-hero,#g-inbox,.g-debt-line,#g-limits-h,#g-recent,#g-shop,#g-up,#g-compare,#g-insights,#g-home-more,.g-lay-tool';
    window.__sig = () => [...document.querySelectorAll('#tab-dashboard ' + ids.split(',').join(',#tab-dashboard '))].map(e => e.id || e.className.split(' ')[0]).join(' ');
    window.__orders = new Set(); const f = () => { if (window.__watch) window.__orders.add(window.__sig()); requestAnimationFrame(f); }; requestAnimationFrame(f);
  }, custom);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/'); await p.waitForTimeout(2200);
  const ok = (n, c, x) => res.push((c ? 'OK   ' : 'FAIL ') + n + (x === undefined ? '' : ' | ' + x));
  const row = id => `#g-inbox [data-ib="${id}"]`, top = id => p.evaluate(s => Math.round(document.querySelector(s).offsetParent && document.querySelector(s).getBoundingClientRect().top), row(id));
  await p.evaluate(() => { const t = Date.now(); firebase.database().ref('inbox').set(Object.fromEntries([['a', 101, 0], ['b', 102, 3e5], ['c', 103, 36e5], ['d', 101, 4e5], ['e', 777, 5e5]].map(([id, amount, d]) => [id, { id, who: id === 'd' ? 'p2' : 'p1', ts: t - d, amount, merchant: 'Магазин ' + id, src: 'android' }]))); });
  await p.evaluate(() => { state.expenses.push({ id: 't_same', title: 'Вручну', amount: 777, category: 'Інше', date: getTodayString(), payer: 'p1' }); saveToCloud(); renderAll(); });
  await p.waitForTimeout(700);
  const tw = await p.evaluate(() => [...document.querySelectorAll('#g-inbox [data-ib]')].map(r => r.dataset.ib + ':' + ((r.querySelector('[data-ib-twin]') || {}).textContent || '')));
  ok('повтори: a (чекає в партнера), e (записано вручну), b чистий', /a:Схоже.*теж чекає/.test(tw[0]) && tw[1] === 'b:' && /e:Схоже.*Вручну/.test(tw[2]), tw.join(' ; '));
  await p.evaluate(s => document.querySelector(s).scrollIntoView({ block: 'center', behavior: 'instant' }), row('b')); await p.waitForTimeout(500);
  await p.evaluate(() => { window.__watch = true; });
  const t0 = await top('b'), node = await p.evaluateHandle(s => document.querySelector(s + ' [data-ib-for]'), row('b'));
  await p.selectOption(row('b') + ' [data-ib-for]', 'shared:p1'); await p.waitForTimeout(500);
  ok('зміна платника: рядок на місці', Math.abs(await top('b') - t0) <= 1, t0 + ' → ' + await top('b'));
  await p.evaluate(() => { const e = clone(state.expenses[0]); e.id = 't_zz'; firebase.database().ref('shared_budget_data/expenses/t_zz').set(e); }); await p.waitForTimeout(700);
  ok('запис партнера: рядок на місці, список вибору той самий', Math.abs(await top('b') - t0) <= 1 && await node.evaluate(n => n.isConnected && n.value === 'shared:p1'), t0 + ' → ' + await top('b'));
  await p.evaluate(s => document.querySelector(s).click(), row('e') + ' [data-ib-skip]'); await p.waitForTimeout(900);
  ok('«Пропустити» нижче: рядок на місці', Math.abs(await top('b') - t0) <= 1, t0 + ' → ' + await top('b'));
  const h = await p.evaluate(() => document.getElementById('g-inbox').getBoundingClientRect().top);
  await p.evaluate(s => document.querySelector(s).click(), row('b') + ' [data-ib-ok]'); await p.waitForTimeout(900);
  const h2 = await p.evaluate(() => document.getElementById('g-inbox').getBoundingClientRect().top);
  ok('«Додати»: картка на місці', Math.abs(h - h2) <= 1, h + ' → ' + h2);
  ok('додане записано один раз', await p.evaluate(() => state.expenses.filter(e => e.bank === 'inbox:b').length) === 1);
  await p.evaluate(() => firebase.database().ref('inbox/b').set({ id: 'b', who: 'p1', ts: Date.now(), amount: 102, merchant: 'Магазин b' })); await p.waitForTimeout(400);
  ok('уже додане не вертається', await p.evaluate(() => !document.querySelector('#g-inbox [data-ib="b"]')));
  for (const t of ['expenses', 'p1', 'dashboard']) { await p.evaluate(t => switchTab(t), t); await p.waitForTimeout(300); }
  const orders = await p.evaluate(() => [...window.__orders]);
  ok('порядок блоків не мінявся', orders.length === 1, orders.join(' || '));
  await p.reload(); await p.waitForTimeout(1800);
  ok('після перезапуску той самий', await p.evaluate(() => window.__sig()) .then(s => s.replace(' g-inbox', '')) === orders[0].replace(' g-inbox', ''));
  console.log(res.join('\n')); console.log('errors', errs); await b.close(); if (errs.length || res.some(r => r[0] === 'F')) process.exit(1);
})();
