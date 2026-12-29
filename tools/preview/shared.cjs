// Самі покупки за числом: віконце ліміту (спільне й особисте), «Моє» → «У спільне» → «Що саме?», PIN партнера, uk/en (v6.82). Сервер на :8766.
const { chromium, devices } = require('playwright'), fs = require('fs');
(async () => {
  const b = await chromium.launch(); let bad = 0; const errs = [], shot = process.env.SHOT;
  const ok = (n, v, x) => { if (!v) bad++; console.log((v ? 'OK   ' : 'FAIL ') + n + (x !== undefined ? ' | ' + JSON.stringify(x) : '')); };
  for (const lang of ['uk', 'en']) {
    const c = await b.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block' }), p = await c.newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(l => localStorage.setItem('usbudget_lang', l), lang);
    await p.route('**/fakefb.js', r => r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(__dirname + '/livefb.js', 'utf8') }));
    await p.goto('http://localhost:8766/'); await p.waitForTimeout(2300);
    await p.evaluate(() => {
      const t = getTodayString(), old = addDays(toLocalISO(getPeriodRange().start), -3);
      state.expenses = Array.from({ length: 13 }, (_, i) => ({ id: 'e' + i, ts: i + 1, date: t, title: "Сіль & <b>м'ята</b> " + i, category: 'Продукти', payer: i % 3 ? 'card' : 'p1', amount: 100.5 + i, split: '50-50' }))
        .concat({ id: 'eo', date: old, title: 'Минулий місяць', category: 'Продукти', payer: 'p1', amount: 999, split: '50-50' }, { id: 'r', date: t, title: 'Кіно', category: 'Розваги', payer: 'p2', amount: 700, split: '50-50' });
      state.contributions = [{ id: 'c1', date: t, from: 'p1', amount: 5000, note: '' }, { id: 'c2', date: t, from: 'p2', amount: 3000 }];
      state.settlements = [{ id: 's1', date: t, from: 'p1', to: 'p2', amount: 400 }, { id: 's2', date: t, from: 'p2', to: 'p1', amount: 150 }];
      state.personalCategories.p1 = ['Хобі']; state.personalCategoryLimits.p1 = { 'Хобі': 2000 };
      state.personalExpenses = [{ id: 'x1', date: t, owner: 'p1', title: 'Фарби', category: 'Хобі', amount: 300 }, { id: 'x2', date: t, owner: 'p1', title: 'Пензлі', category: 'Хобі', amount: 200, fromCard: true },
        { id: 'x3', date: t, owner: 'p2', title: 'ТАЄМНИЙ подарунок', category: 'Інше', amount: 250, paidBy: 'p1' }, { id: 'x4', date: t, owner: 'p1', title: 'Нитки', category: 'Хобі', amount: 50, paidBy: 'p2' }];
      saveToCloud(); renderAll();
    });
    const T = s => p.evaluate(q => { const e = document.querySelector(q); return e ? e.textContent.replace(/\s+/g, ' ') : ''; }, s);
    const sumRows = q => p.evaluate(s => Math.round([...document.querySelectorAll(s + ' .lg-row .g-num')].reduce((t, e) => t + Number(e.textContent.replace('−', '-').replace(/,(?=\d{3})/g, '').replace(/[^\d.,-]/g, '').replace(',', '.')), 0) * 100) / 100, q);
    const wide = () => p.evaluate(() => { const d = document.querySelector('#edit-modal [role=dialog]'); return d.scrollWidth <= d.clientWidth; });
    // ліміт на головній
    await p.locator('[data-lim="Продукти"]:visible').first().tap(); await p.waitForTimeout(500);
    let spent = await p.evaluate(() => limitSpentMap(filterByPeriod(state.expenses))['Продукти']);
    ok(lang + ' ліміт: 10 видно, решта за кнопкою', await p.locator('[data-lim-buys] .lg-row:visible').count() === 10);
    if (shot) await p.screenshot({ path: shot + '-lim-' + lang + '.png' });
    await p.locator('[data-rec-more]').tap();
    ok(lang + ' ліміт: усі 13, сума = «Витрачено»', await p.locator('[data-lim-buys] .lg-row:visible').count() === 13 && await sumRows('[data-lim-buys]') === spent, [spent, await sumRows('[data-lim-buys]')]);
    ok(lang + ' назва показана як текст', /<b>м'ята/.test(await T('[data-lim-buys]')) && await wide());
    await p.locator('[data-lim-buys] .lg-row').first().tap(); await p.waitForTimeout(300);
    ok(lang + ' дотик відкриває запис', await p.locator('#ed-amount').inputValue() === '112.5', await p.locator('#ed-amount').inputValue());
    // «Моє»
    await p.evaluate(() => { closeEdit(); openLimit('p1', 'Хобі'); });
    ok(lang + ' особистий ліміт', await sumRows('[data-lim-buys]') === await p.evaluate(() => limitSpentMap(personalOf('p1').pe)['Хобі']), await T('[data-lim-buys]'));
    await p.evaluate(() => { closeEdit(); switchTab('p1'); }); await p.waitForTimeout(500);
    ok(lang + ' кнопка є й без доходу', await p.locator('[data-shared-open="p1"]:visible').count() === 1);
    await p.evaluate(() => { if (!state.personalIncomes.some(x => x.owner === 'p1')) state.personalIncomes.push({ id: 'i1', owner: 'p1', date: getTodayString(), source: 'Зарплата', amount: 30000 }); saveToCloud(); renderAll(); }); await p.waitForTimeout(400);
    if (shot) { await p.locator('#pp-p1-split').scrollIntoViewIfNeeded(); await p.screenshot({ path: shot + '-moje-' + lang + '.png' }); }
    await p.locator('[data-shared-open="p1"]:visible').tap(); await p.waitForTimeout(400);
    if (shot) await p.screenshot({ path: shot + '-shr0-' + lang + '.png' });
    for (const s of await p.locator('[data-shared] summary').all()) await s.tap();
    const n = await p.evaluate(() => [personalOf('p1').toShared, filterPersonal('p1', state.expenses).reduce((t, e) => t + e.amount, 0)]);
    ok(lang + ' «У спільне» сходиться', await sumRows('[data-shr=mine]') === n[0], [n[0], await sumRows('[data-shr=mine]')]);
    ok(lang + ' спільні покупки сходяться', await sumRows('[data-shr=cats]') === n[1] && !/Минулий/.test(await T('[data-shr=cats]')), n[1]);
    if (lang === 'en') ok('en перекладено', !/[а-яіїє]/i.test((await T('[data-shared]')).replace(/Сіль|м'ята|Продукти|Розваги|Кіно|Олена|Тарас|ТАЄМНИЙ подарунок|Нитки|гру|груд/g, '')), (await T('[data-shared]')).slice(0, 200));
    ok(lang + ' не вилазить за край', await wide());
    if (shot) await p.screenshot({ path: shot + '-shr-' + lang + '.png' });
    // PIN партнера: назви його особистого не видно
    const hid = await p.evaluate(() => { state.settings.pins = { p2: { h: 'x' } }; delete unlocked.p2; openShared('p1'); const t = document.querySelector('[data-shared]').textContent; state.settings.pins = { p1: { h: 'x' } }; delete unlocked.p1; closeEdit(); openShared('p1'); const n = !document.querySelector('[data-shared]'); return [!/ТАЄМНИЙ/.test(t), n]; });
    ok(lang + ' під PIN не видно', hid[0] && hid[1], hid);
    await c.close();
  }
  ok('без помилок сторінки', !errs.length, errs); await b.close(); process.exit(bad ? 1 : 0);
})();
