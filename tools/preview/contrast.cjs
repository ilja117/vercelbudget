const { chromium } = require('playwright');
const TABS = (process.env.TABS || 'dashboard,expenses,settlement,analytics,goals,settings').split(',');
(async () => {
  const b = await chromium.launch(), res = {};
  for (const dark of [0, 1]) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }), p = await ctx.newPage();
    await p.addInitScript(d => { localStorage.setItem('usbudget_intro', '1'); localStorage.setItem('usbudget_motion', 'off'); if (d) localStorage.setItem('darkMode', 'true'); }, dark);
    await p.goto('http://localhost:8766/'); await p.waitForTimeout(1200);
    if (dark) await p.evaluate(() => document.documentElement.classList.add('dark'));
    const ids = await p.evaluate(() => { switchTab('settings'); const r = [...document.querySelectorAll('[onclick^="setThemePref"]')].map(e => e.getAttribute('onclick').match(/'([^']+)'/)[1]); return [...new Set(r)]; });
    for (const id of ids) {
      await p.evaluate(id => setThemePref(id), id); await p.waitForTimeout(150);
      for (const t of TABS) {
        await p.evaluate(t => switchTab(t), t); await p.waitForTimeout(120);
        const bad = await p.evaluate(() => {
          const parse = c => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const a = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return [a[0], a[1], a[2], a.length > 3 ? a[3] : 1]; };
          const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
          const mix = (top, bot) => { const a = top[3]; return [top[0] * a + bot[0] * (1 - a), top[1] * a + bot[1] * (1 - a), top[2] * a + bot[2] * (1 - a), 1]; };
          const bgOf = el => { const stack = []; for (let e = el; e; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.backgroundImage !== 'none' && !/url\(/.test(cs.backgroundImage)) return null; const c = parse(cs.backgroundColor); if (c && c[3] > 0) { stack.push(c); if (c[3] >= 1) break; } } let bg = [255, 255, 255, 1]; if (document.documentElement.classList.contains('dark') && !stack.some(c => c[3] >= 1)) bg = parse(getComputedStyle(document.body).backgroundColor) || bg; for (let i = stack.length - 1; i >= 0; i--) bg = stack[i][3] >= 1 ? stack[i] : mix(stack[i], bg); return bg; };
          const out = [];
          document.querySelectorAll('body *').forEach(el => {
            if (!el.offsetParent && getComputedStyle(el).position !== 'fixed') return;
            const txt = [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent.trim()).join(' ').trim();
            if (!txt || el.closest('[aria-hidden="true"],.modal.hidden')) return;
            const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || +cs.opacity < .2) return;
            const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return;
            let fg = parse(cs.color), bg = bgOf(el); if (!fg || !bg) return;
            if (fg[3] < 1) fg = mix(fg, bg);
            const L1 = lum(fg), L2 = lum(bg), cr = (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05);
            const big = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.6 && +cs.fontWeight >= 700);
            if (cr < (big ? 3 : 4.5) - .05) out.push(cr.toFixed(2) + ' ' + el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 3).join('.') : '') + ' «' + txt.slice(0, 30) + '»');
          });
          return out;
        });
        bad.forEach(x => { const k = x.replace(/^[\d.]+ /, ''); (res[k] = res[k] || { min: 9, themes: new Set() }); res[k].min = Math.min(res[k].min, +x.split(' ')[0]); res[k].themes.add((dark ? 'D:' : '') + id + '/' + t); });
      }
    }
    await ctx.close();
  }
  const rows = Object.entries(res).sort((a, b) => a[1].min - b[1].min);
  console.log('проблем:', rows.length);
  rows.forEach(([k, v]) => console.log(v.min.toFixed(2), v.themes.size, k, '|', [...v.themes].slice(0, 4).join(' ')));
  await b.close();
})();
