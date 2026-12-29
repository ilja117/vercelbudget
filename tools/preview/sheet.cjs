// v6.79.1: список усередині вікна («Імпорт з банку») гортається вгору й униз, а вікно не тягнеться за пальцем;
// свайп униз за заголовок вікно закриває. Справжні дотики через CDP. Сервер :8766; запуск: node tools/preview/sheet.cjs
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(), res = [], errs = [];
  const ctx = await b.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block' });
  await ctx.addInitScript(() => localStorage.setItem('usbudget_intro', '1'));
  await ctx.route('**/xlsx.full.min.js', r => r.fulfill({ contentType: 'application/javascript', path: require.resolve('xlsx/dist/xlsx.full.min.js') }));
  const p = await ctx.newPage(), cdp = await ctx.newCDPSession(p); p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/'); await p.waitForTimeout(1800);
  const ok = (n, c, x) => res.push((c ? 'OK   ' : 'FAIL ') + n + ' | ' + JSON.stringify(x));
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const shift = () => p.evaluate(() => { const m = document.getElementById('edit-modal'), l = document.getElementById('imp-list'); return { open: !!m, moved: m ? Math.round(new DOMMatrix(getComputedStyle(m.firstElementChild).transform).f) : null, top: l && Math.round(l.scrollTop) }; });
  // провести пальцем; повертає найбільший зсув вікна під час руху й стан після
  const drag = async (x, y0, y1) => {
    let max = 0; await touch('touchStart', x, y0);
    for (let i = 1; i <= 12; i++) { await touch('touchMove', x, y0 + (y1 - y0) * i / 12); await p.waitForTimeout(16); max = Math.max(max, (await shift()).moved || 0); }
    await touch('touchEnd'); await p.waitForTimeout(700); return Object.assign(await shift(), { max });
  };
  const open = async () => {
    await p.evaluate(() => openBankImport(true)); await p.waitForTimeout(500);
    const rows = Array.from({ length: 40 }, (_, i) => `"${String(i % 28 + 1).padStart(2, '0')}.12.2026 12:00:00","Магазин ${i}",5411,-${50 + i}.00,-${50 + i}.00,UAH,—,—,—,1000.00`);
    await p.setInputFiles('#imp-file', { name: 'r.csv', mimeType: 'text/csv', buffer: Buffer.from('"Дата i час операції","Деталі операції",MCC,"Сума в валюті картки (UAH)","Сума в валюті операції",Валюта,Курс,"Сума комісій (UAH)","Сума кешбеку (UAH)","Залишок після операції"\n' + rows.join('\n')) });
    await p.waitForTimeout(700);
    return p.evaluate(() => { const r = document.getElementById('imp-list').getBoundingClientRect(); return { x: 60, a: r.top + 20, z: r.bottom - 20, n: document.getElementById('imp-list').children.length }; });
  };
  const L = await open(); ok('виписка завантажена', L.n >= 1 && L.z - L.a > 60, [L, await p.evaluate(() => [document.getElementById('imp-info').textContent, document.getElementById('imp-err').textContent])]);
  const down = await drag(L.x, L.z, L.a), down2 = await drag(L.x, L.z, L.a);
  ok('список гортається вниз', down2.top > down.top && down.top > 0 && down2.max === 0, down2);
  const up = await drag(L.x, L.a, L.z);
  ok('список гортається вгору, вікно на місці', up.open && up.max === 0 && up.top < down2.top, up);
  await p.evaluate(() => { document.getElementById('imp-list').scrollTop = 0; });
  const edge = await drag(L.x, L.a, L.z);
  ok('на самому верху списку вікно теж не їде', edge.open && edge.max === 0, edge);
  const h = await p.evaluate(() => { const r = document.querySelector('#edit-modal h3').getBoundingClientRect(); return [r.left + 20, r.top + 8]; });
  const close = await drag(h[0], h[1], h[1] + 300);
  ok('свайп за заголовок закриває', !close.open && close.max > 100, close);
  await p.evaluate(() => openEdit('expense', state.expenses[0].id)); await p.waitForTimeout(500);
  const h2 = await p.evaluate(() => { const r = document.querySelector('#edit-modal h3').getBoundingClientRect(); return [r.left + 20, r.top + 8]; });
  const c2 = await drag(h2[0], h2[1], h2[1] + 300);
  ok('звичайне вікно закривається свайпом', !c2.open, c2);
  console.log(res.join('\n') + '\nerrors ' + JSON.stringify(errs)); await b.close();
  if (errs.length || res.some(r => r.startsWith('FAIL'))) process.exit(1);
})();
