const { chromium, devices } = require('playwright');
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1, serviceWorkers: 'block' });
 const p = await ctx.newPage(); const errs=[]; p.on('pageerror', e => errs.push(e.message));
 for (const t of (process.env.T||'dashboard,p1').split(',')) { await p.goto('http://localhost:8766/?tab=' + t); await p.waitForTimeout(1500);
  if (process.env.CLICK) { await p.click(process.env.CLICK).catch(()=>{}); await p.waitForTimeout(400); }
  await p.screenshot({ path: '/tmp/claude-0/s/089933326571/scratchpad/s-' + t + '.png', fullPage: !!process.env.FULL }); }
 console.log('errors', errs); await b.close(); })();
