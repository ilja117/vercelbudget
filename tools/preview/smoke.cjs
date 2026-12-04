// Перевірка «нічого не падає»: node tools/preview/smoke.cjs  (сервер з build.sh має працювати на :8766)
// Відкриває всі вкладки й головні вікна українською та англійською; виводить помилки сторінки. Код виходу 1 — є помилки.
const { chromium } = require('playwright'); // браузер і Playwright вже є в середовищі
const TABS = ['dashboard', 'expenses', 'incomes', 'fixed', 'goals', 'p1', 'p2', 'settlement', 'analytics', 'settings'];
const OPEN = {
  'Що сталося?': "openQuickAdd()",
  'Витратили гроші': "openQuickAdd(); document.querySelector('[data-add=expense]').click()",
  'Скинули на картку': "openSimple('put')", 'Повернули борг': "openSimple('debt')", 'Отримали гроші': "openSimple('income')",
  'Звідки: головне число': "why('left')", 'Звідки: внески': "why('income')", 'Звідки: витрати': "why('expenses')", 'Звідки: картка': "why('card')", 'Звідки: борг': "why('debt')",
  'Редагувати витрату': "state.expenses[0] && openEdit('expense', state.expenses[0].id)",
  'Редагувати внесок': "(state.contributions = state.contributions || []).length || state.contributions.push({ id: 'smoke1', date: getTodayString(), from: 'p1', amount: 100, note: '' }); openEdit('contribution', state.contributions[0].id)",
  'Повернення боргу': "settleBalance('partner')",
  'Запитати про бюджет': "openAsk()",
};
(async () => {
  const b = await chromium.launch(); let bad = 0;
  for (const lang of ['uk', 'en']) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }), p = await ctx.newPage(), errs = [];
    p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(l => { localStorage.setItem('usbudget_lang', l); localStorage.setItem('usbudget_intro', '1'); }, lang);
    const note = where => { if (errs.length) { console.log(`✗ ${lang} · ${where}: ${errs.join(' | ')}`); bad += errs.length; errs.length = 0; } };
    for (const t of TABS) { await p.goto('http://localhost:8766/?tab=' + t); await p.waitForTimeout(900); note('вкладка ' + t); }
    await p.goto('http://localhost:8766/?tab=dashboard'); await p.waitForTimeout(1200);
    for (const [name, js] of Object.entries(OPEN)) {
      // why() живе всередині скрипта #usbudget-simple — викликаємо через кнопку з data-why
      const code = js.startsWith("why(") ? `(() => { const b = document.createElement('button'); b.dataset.why = ${js.slice(4, -1)}; document.body.append(b); b.click(); b.remove(); })()` : js;
      try { await p.evaluate(code); } catch (e) { errs.push(e.message.split('\n')[0]); }
      await p.waitForTimeout(250);
      const open = await p.evaluate(() => !!document.getElementById('edit-modal') || !document.getElementById('modal-backdrop').classList.contains('hidden'));
      if (!open && !errs.length) errs.push('вікно не відкрилось');
      note('вікно «' + name + '»');
      await p.evaluate(() => { if (typeof closeEdit === 'function') closeEdit(); if (typeof closeModal === 'function') closeModal(); });
      await p.waitForTimeout(250);
    }
    await ctx.close();
  }
  console.log(bad ? `Помилок: ${bad}` : 'ok: вкладки й вікна без помилок (uk, en)');
  await b.close(); process.exit(bad ? 1 : 0);
})();
