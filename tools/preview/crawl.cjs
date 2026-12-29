// Обхід: натискає кожну видиму кнопку вкладки (щоразу свіжий застосунок), потім — кожну кнопку вікна, що відкрилось.
// Падає на помилці сторінки, NaN/undefined у тексті, виході за край. TAB=dashboard [DARK=1] node crawl.cjs. Сервер перегляду на :8766.
const { chromium, devices } = require('playwright');
const TAB = process.env.TAB || 'dashboard', DARK = !!process.env.DARK, N = 6;
(async () => {
  const b = await chromium.launch(), bad = []; let done = 0;
  const open = async () => {
    const c = await b.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block', colorScheme: DARK ? 'dark' : 'light' }), p = await c.newPage();
    p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); p.on('dialog', d => d.dismiss().catch(() => {}));
    await p.route(u => u.hostname !== 'localhost', r => r.abort());
    await p.goto('http://localhost:8766/'); await p.waitForFunction(() => typeof state !== 'undefined' && state.expenses.length, null, { timeout: 15000 });
    await p.waitForTimeout(700);
    await p.evaluate(([t, d]) => { document.documentElement.classList.toggle('dark', d); switchTab(t); document.querySelectorAll('details').forEach(x => { x.open = true; }); }, [TAB, DARK]);
    await p.waitForTimeout(350); return p;
  };
  const list = (p, inWin) => p.evaluate(w => {
    const root = w ? ['#modal-backdrop', '#edit-modal', '#fx-ov'].map(s => document.querySelector(s)).find(e => e && !e.classList.contains('hidden') && getComputedStyle(e).display !== 'none') : document.body;
    if (!root) return [];
    const els = [...root.querySelectorAll('button, a[href], [role=button], summary, input[type=checkbox], select')].filter(e => e.getClientRects().length && !e.disabled && getComputedStyle(e).visibility !== 'hidden');
    els.forEach((e, i) => e.setAttribute('data-cr' + (w ? 'w' : ''), i)); return els.map(e => (e.getAttribute('aria-label') || e.textContent || e.id || '').trim().replace(/\s+/g, ' ').slice(0, 50));
  }, inWin);
  const click = (p, i, w) => p.evaluate(([i, w]) => { const e = document.querySelector(`[data-cr${w ? 'w' : ''}="${i}"]`); if (!e) return; if (e.tagName === 'SELECT') { e.selectedIndex = (e.selectedIndex + 1) % e.options.length; e.dispatchEvent(new Event('change', { bubbles: true })); } else if (e.target !== '_blank') e.click(); }, [i, w]);
  const check = async (p, name) => {
    await p.waitForTimeout(280); done++;
    await p.waitForFunction(() => document.body && document.readyState !== 'loading'); // вибір мови перезавантажує сторінку
    const r = await p.evaluate(() => ({ t: (document.body.innerText.match(/.{0,25}(NaN|undefined|\[object Object\]|Infinity|Invalid Date).{0,15}/) || [''])[0], w: document.documentElement.scrollWidth - innerWidth }));
    if (p.errs.length) bad.push(name + ': ' + p.errs.join(' | ')); if (r.t) bad.push(name + ': текст ' + r.t); if (r.w > 1) bad.push(name + ': за край ' + r.w); p.errs = [];
  };
  const p0 = await open(), names = await list(p0, false); await p0.context().close();
  let next = 0;
  await Promise.all(Array.from({ length: N }, async () => {
    while (next < names.length) {
      const i = next++; let p = null;
      try {
        p = await open(); await list(p, false); await click(p, i, false); await check(p, names[i]);
        const inner = await list(p, true);
        for (let j = 0; j < Math.min(inner.length, 14); j++) {
          if (j) { await p.context().close(); p = await open(); await list(p, false); await click(p, i, false); await p.waitForTimeout(280); await list(p, true); p.errs = []; }
          await click(p, j, true); await check(p, names[i] + ' → ' + inner[j]);
        }
      } catch (e) { bad.push(names[i] + ': ' + e.message.split('\n')[0]); }
      if (p) await p.context().close().catch(() => {});
    }
  }));
  console.log((bad.length ? 'FAIL ' : 'ok ') + TAB + (DARK ? ' темна' : '') + ': кнопок ' + names.length + ', натиснуто ' + done); bad.forEach(x => console.log('  ✗ ' + x));
  await b.close(); process.exit(bad.length ? 1 : 0);
})();
