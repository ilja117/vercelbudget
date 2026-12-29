// Вихід з акаунта: видалити дані чи лишити автокопії, попередження про не надіслане (v6.81). Сервер :8766.
const { chromium, devices } = require('playwright'), fs = require('fs');
(async () => {
  const b = await chromium.launch(); let bad = 0; const errs = [], ok = (n, v, x) => { if (!v) bad++; console.log((v ? 'OK   ' : 'FAIL ') + n + (x !== undefined ? ' | ' + JSON.stringify(x) : '')); };
  const open = async () => {
    const c = await b.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block' }); let tree = null;
    await c.route('**/fakefb.js', r => r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(__dirname + '/netfb.js', 'utf8').replace('signOut:async()=>{}', "signOut:async()=>{localStorage.setItem('__out','1')}").replace("currentUser:{", "currentUser:localStorage.getItem('__out')?null:{") }));
    await c.exposeBinding('__srv', async (s, op) => { if (op) { const put = (p, v) => { const k = p.split('/').filter(Boolean); if (!k.length) { tree = v; return; } let o = tree = tree || {}; k.slice(0, -1).forEach(x => { o = o[x] = o[x] || {}; }); if (v === null) delete o[k.at(-1)]; else o[k.at(-1)] = v; }; if (op.t === 'set') put(op.p, op.v); else Object.keys(op.v).forEach(k => put(op.p + '/' + k, op.v[k])); } return tree; });
    const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto('http://localhost:8766/'); await p.waitForTimeout(1500);
    await p.evaluate(() => { localStorage.setItem('usbudget_theme', 'sk-cat'); localStorage.setItem('usbudget_push_owner', 'p1'); pushBackup('тест'); state.expenses.push({ id: 'q1', date: getTodayString(), title: 'Тест', amount: 10, category: 'Інше', payer: 'card' }); saveToCloud(); }); await p.waitForTimeout(400);
    return p;
  };
  const keys = p => p.evaluate(() => Object.keys(localStorage).filter(k => /usbudget_(state|base|backups|push_owner|theme)/.test(k)).sort().map(k => k.slice(9)).join());
  const run = async (p, sel) => { await p.evaluate(() => authSignOut()); await p.waitForTimeout(300); if (sel) { await p.locator('#edit-modal ' + sel).tap(); await p.waitForTimeout(2500); } };
  await Promise.all([
    (async () => { const p = await open(); await run(p); ok('усе надіслано — без попередження', await p.locator('[data-unsent]').count() === 0); if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT }); ok('не ширше за екран', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await p.locator('#edit-modal [data-close]').tap(); await run(p, '[data-wipe]');
      ok('вийти й видалити — лишився тільки вигляд', await keys(p) === 'theme', await keys(p)); ok('показано вхід', await p.locator('#auth-gate').isVisible()); })(),
    (async () => { const p = await open(); await p.evaluate(() => { __setOnline(false); state.expenses.push({ id: 'q2', date: getTodayString(), title: 'Офлайн', amount: 20, category: 'Інше', payer: 'card' }); saveToCloud(); }); await run(p); ok('є не надіслане — попередження', await p.locator('[data-unsent]').count() === 1); await p.locator('#edit-modal [data-keep]').tap(); await p.waitForTimeout(1500);
      ok('автокопії лишилися, решту прибрано', await keys(p) === 'backups,push_owner,theme', await keys(p)); ok('не надіслане — в копії', await p.evaluate(() => JSON.parse(localStorage.getItem('usbudget_backups'))[0].data.indexOf('q2') > 0)); })()
  ]);
  console.log('errors', errs); await b.close(); process.exit(bad || errs.length ? 1 : 0);
})();
