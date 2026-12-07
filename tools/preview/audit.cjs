// Повний огляд вигляду: node tools/preview/audit.cjs  (сервер з build.sh на :8766; W=360 — вузький телефон)
// Вкладки uk/en: помилки сторінки й консолі, вихід за край екрана, шрифт <12px, кнопки без назви чи менші 24px,
// NaN/undefined у тексті, неперекладене в en (імена з демо-даних пропускаються); вікна en; усі теми світлі й темні.
const { chromium } = require('playwright');
const URL = 'http://localhost:8766/', W = +(process.env.W || 390);
const TABS = ['dashboard', 'expenses', 'incomes', 'fixed', 'goals', 'p1', 'p2', 'settlement', 'analytics', 'settings'];
const NAMES = /^(Олена|Тарас|О|Т|Українська|Карпати|Дизайн|Розробка)$|Олена|Тарас/;
const WINDOWS = ["openQuickAdd()", "openQuickAdd(); document.querySelector('[data-add=expense]').click()", "openSimple('put')", "openSimple('debt')", "openSimple('income')", "state.expenses[0] && openEdit('expense', state.expenses[0].id)", "settleBalance('partner')"];
function scan(lang) { // виконується в сторінці
  const r = {}, vis = e => e.offsetParent !== null && getComputedStyle(e).visibility !== 'hidden';
  const sec = document.querySelector('.tab-content:not(.hidden)') || document.body;
  r.overflow = document.documentElement.scrollWidth - innerWidth;
  const small = new Set(), cyr = new Set(), nan = new Set(), tw = document.createTreeWalker(sec, NodeFilter.SHOW_TEXT); let n;
  while ((n = tw.nextNode())) {
    const t = n.textContent.trim(), e = n.parentElement; if (!t || !e || !vis(e) || e.closest('script,style,option,.sr-only')) continue;
    const fs = parseFloat(getComputedStyle(e).fontSize); if (fs < 12) small.add(fs + 'px «' + t.slice(0, 25) + '»');
    if (lang === 'en' && /[а-яіїєґ]/i.test(t)) cyr.add(t.slice(0, 60));
    if (/NaN|undefined|\[object|Infinity/.test(t)) nan.add(t.slice(0, 50));
  }
  r.small = [...small]; r.cyr = [...cyr]; r.nan = [...nan]; r.noname = []; r.tiny = [];
  sec.querySelectorAll('button,a,select,input:not([type=hidden])').forEach(e => {
    if (!vis(e)) return; const b = e.getBoundingClientRect(), id = (e.id || e.textContent.trim() || e.className.toString()).slice(0, 30);
    if (/^(BUTTON|A)$/.test(e.tagName) && !(e.getAttribute('aria-label') || e.title || e.textContent).trim()) r.noname.push(id);
    if (b.height && b.height < 24 && b.width < 24) r.tiny.push(`${id} ${Math.round(b.width)}x${Math.round(b.height)}`);
  });
  return r;
}
(async () => {
  const b = await chromium.launch(), out = [];
  const page = async (lang, dark) => {
    const ctx = await b.newContext({ viewport: { width: W, height: 844 }, serviceWorkers: 'block', colorScheme: dark ? 'dark' : 'light' }), p = await ctx.newPage(), errs = [];
    p.on('pageerror', e => errs.push(e.message));
    p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|favicon/.test(m.text())) errs.push(m.text().slice(0, 150)); });
    await p.addInitScript(([l, d]) => { localStorage.setItem('usbudget_lang', l); localStorage.setItem('usbudget_intro', '1'); if (d) localStorage.setItem('darkMode', 'true'); }, [lang, dark]);
    return { ctx, p, errs };
  };
  const report = (where, r, errs) => {
    const f = Object.entries(r).filter(([k, v]) => k === 'cyr' ? v.filter(t => !NAMES.test(t)).length : Array.isArray(v) ? v.length : v > 0);
    if (f.length || errs.length) out.push(`✗ ${where}: ${JSON.stringify(Object.fromEntries(f))}${errs.length ? ' ПОМИЛКИ: ' + errs.splice(0).join(' | ') : ''}`);
  };
  for (const lang of ['uk', 'en']) {
    const { ctx, p, errs } = await page(lang, 0);
    for (const t of TABS) {
      await p.goto(URL + '?tab=' + t); await p.waitForTimeout(1300);
      await p.evaluate(() => document.querySelectorAll('details').forEach(d => (d.open = true)));
      report(`${lang} ${t}`, await p.evaluate(scan, lang), errs);
    }
    if (lang === 'en') { // вікна
      await p.goto(URL + '?tab=dashboard'); await p.waitForTimeout(1300);
      for (const js of WINDOWS) {
        await p.evaluate(js).catch(e => errs.push(e.message)); await p.waitForTimeout(700);
        const cyr = await p.evaluate(() => { const m = document.getElementById('edit-modal') || document.getElementById('modal-backdrop'), o = [], tw = document.createTreeWalker(m, 4); let n; while ((n = tw.nextNode())) { const s = n.textContent.trim(); if (s && /[а-яіїєґ]/i.test(s) && n.parentElement.offsetParent) o.push(s.slice(0, 60)); } return o; });
        report('en вікно ' + js.slice(0, 30), { cyr }, errs);
        await p.evaluate(() => { typeof closeEdit === 'function' && closeEdit(); typeof closeModal === 'function' && closeModal(); }); await p.waitForTimeout(200);
      }
    }
    await ctx.close();
  }
  for (const dark of [0, 1]) { // усі теми на головній
    const { ctx, p, errs } = await page('uk', dark);
    await p.goto(URL + '?tab=dashboard'); await p.waitForTimeout(1300);
    if (dark) await p.evaluate(() => document.documentElement.classList.add('dark'));
    const ids = await p.evaluate(() => { switchTab('settings'); const r = [...document.querySelectorAll('[onclick^="setThemePref"]')].map(e => e.getAttribute('onclick').match(/'([^']+)'/)[1]); switchTab('dashboard'); return [...new Set(r)]; });
    for (const id of ids) {
      await p.evaluate(id => setThemePref(id), id); await p.waitForTimeout(250);
      const ov = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (ov > 0 || errs.length) out.push(`✗ тема ${id}${dark ? ' темна' : ''}: за край ${ov}px ${errs.splice(0).join(' | ')}`);
    }
    out.push(`  тем перевірено${dark ? ' (темні)' : ''}: ${ids.length}`);
    await ctx.close();
  }
  await b.close();
  const bad = out.filter(l => l.startsWith('✗'));
  console.log(out.join('\n')); console.log(bad.length ? `Зауважень: ${bad.length}` : `ok: огляд чистий (ширина ${W})`);
  process.exit(bad.length ? 1 : 0);
})();
