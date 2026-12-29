// v6.80: категорії в застосунку — перейменувати, відмінити, видалити разом з лімітом (прогноз зменшується), апостроф у назві,
// «ліміт-привид» зі старої версії зникає після відповіді бази. Сервер :8766; запуск: node tools/preview/cats.cjs
const { chromium, devices } = require('playwright'); const fs = require('fs');
(async () => {
  const b = await chromium.launch(), res = [], errs = [];
  const ctx = await b.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block' });
  await ctx.route('**/fakefb.js', r => r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(__dirname + '/livefb.js', 'utf8') }));
  await ctx.addInitScript(() => localStorage.setItem('usbudget_intro', '1'));
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => { errs.push('dialog ' + d.message()); d.dismiss(); });
  await p.goto('http://localhost:8766/'); await p.waitForTimeout(1800);
  const ok = (n, c, x) => res.push((c ? 'OK   ' : 'FAIL ') + n + ' | ' + JSON.stringify(x));
  const ev = (f, a) => p.evaluate(f, a), wait = ms => p.waitForTimeout(ms);
  const fc = () => ev(() => { const r = getPeriodRange(), a = toLocalISO(r.start), z = toLocalISO(r.end); const f = personalForecast(state, 'p1', a, z, limitsFor(state, 'shared', a, z, 1), limitsFor(state, 'p1', a, z, 1)); return { sh: f.shLimits, own: f.ownLimits, need: f.need }; });
  const click = s => ev(s => { const e = document.querySelector(s); if (!e) throw new Error('немає ' + s); e.click(); }, s);
  const rename = async to => { await ev(v => { document.getElementById('cat-new').value = v; document.querySelector('#edit-modal form').requestSubmit(); }, to); await wait(400); };
  await ev(() => { state.limitMoves = []; state.settings.categoryLimits = { 'Продукти': 9000, 'Розваги': 2000 }; state.personalCategories.p1 = ['Хобі', "Здоров'я');window.__x=1;('"]; state.personalCategoryLimits.p1 = { 'Хобі': 700 };
    state.expenses.push({ id: 'cx', title: 'Молоко', amount: 90, category: 'Продукти', date: getTodayString(), payer: 'card' }); saveToCloud(); renderAll(); }); await wait(500);
  const base = await fc();
  await ev(() => openLimit('shared', 'Продукти')); await click('#edit-modal [data-cat-ren]'); await wait(300);
  await p.screenshot({ path: (process.env.OUT || '/tmp') + '/cat-rename.png' });
  await rename('Розваги'); ok('зайнята назва — пояснення, вікно відкрите', await ev(() => /вже є/.test(document.getElementById('cat-err').textContent)), 1);
  await rename('Їжа й дім');
  const r1 = await ev(() => { const r = JSON.parse(JSON.stringify(state)); return [r.settings.categories.includes('Їжа й дім'), r.settings.categories.includes('Продукти'), r.settings.categoryLimits, r.expenses.find(e => e.id === 'cx').category, r.expenses.filter(e => e.category === 'Продукти').length]; });
  ok('перейменовано всюди', r1[0] && !r1[1] && r1[2]['Їжа й дім'] === 9000 && r1[3] === 'Їжа й дім' && !r1[4], r1); ok('прогноз не змінився', (await fc()).need === base.need, [base, await fc()]);
  await click('#undo-toast button'); await wait(400);
  ok('«Відмінити» повертає', await ev(() => state.settings.categories.includes('Продукти') && !state.settings.categories.includes('Їжа й дім') && state.expenses.find(e => e.id === 'cx').category === 'Продукти' && state.settings.categoryLimits['Продукти'] === 9000), 1);
  await ev(() => switchTab('settings')); await wait(400); await ev(() => { renderCategoriesList(); renderCategoryLimitsEditor(); });
  await click('#settings-categories-list [data-cat-del="Розваги"]'); await wait(400);
  const d = await fc(); ok('видалили категорію — прогноз спільних менший на 2000', d.sh === base.sh - 2000, [base.sh, d.sh]);
  await click('#undo-toast button'); await wait(400); ok('відмінили — ліміт повернувся', (await fc()).sh === base.sh, await fc());
  await ev(() => { const i = document.querySelector('#category-limits-editor [data-cat-limit="Розваги"]'); i.value = '2500'; i.dispatchEvent(new Event('change', { bubbles: true })); }); await wait(300);
  ok('ліміт із поля зберігається', await ev(() => state.settings.categoryLimits['Розваги'] === 2500), 1);
  await ev(() => switchTab('p1')); await wait(500);
  const odd = "Здоров'я');window.__x=1;('";
  await ev(o => { const i = [...document.querySelectorAll('[data-cat-limit]')].find(e => e.dataset.catLimit === o); i.value = '300'; i.dispatchEvent(new Event('change', { bubbles: true })); }, odd); await wait(300);
  ok('апостроф у назві: ліміт ставиться, чужий код не виконується', await ev(o => state.personalCategoryLimits.p1[o] === 300 && !window.__x, odd), await fc());
  await ev(o => [...document.querySelectorAll('[data-cat-ren]')].find(e => e.dataset.catRen === o).click(), odd); await rename("Здоров'я");
  ok('особисту перейменовано', await ev(() => state.personalCategories.p1.includes("Здоров'я") && state.personalCategoryLimits.p1["Здоров'я"] === 300), 1);
  await ev(() => [...document.querySelectorAll('[data-cat-del][data-cat-scope="p1"]')].find(e => e.dataset.catDel === 'Хобі').click()); await wait(400);
  ok('видалили особисту — свої ліміти 300', (await fc()).own === 300, await fc());
  // дані старої версії: ліміт без категорії
  await ev(() => firebase.database().ref('shared_budget_data/personalCategoryLimits/p1').set({ 'Давно видалена': 5000 })); await wait(700);
  ok('ліміт-привид зникає і в базі', (await fc()).own === 0 && await ev(() => !Object.keys(state.personalCategoryLimits.p1).length), await fc());
  for (const t of ['settings', 'p1']) { await ev(t => switchTab(t), t); await wait(300); const o = await ev(() => document.documentElement.scrollWidth - innerWidth); ok('без виходу за край ' + t, o <= 0, o); }
  console.log(res.join('\n') + '\nerrors ' + JSON.stringify(errs)); await b.close();
  if (errs.length || res.some(r => r.startsWith('FAIL'))) process.exit(1);
})();
