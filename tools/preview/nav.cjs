// Адреса й історія браузера, PIN (v6.78): node tools/preview/nav.cjs  (сервер з build.sh на :8766)
// «Назад»/«Вперед», оновлення сторінки, відкрите вікно, #quick; замок PIN після «Назад», оновлення й повторного блокування.
const { chromium } = require('playwright');
let bad = 0;
const ok = (n, c, x = '') => { if (!c) bad++; console.log((c ? 'OK   ' : 'FAIL ') + n + (x !== '' ? ' | ' + x : '')); };
(async () => { const b = await chromium.launch(), errs = [];
 const p = await (await b.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' })).newPage(); p.on('pageerror', e => errs.push(e.message));
 await p.addInitScript(() => { localStorage.setItem('usbudget_intro', '1'); localStorage.setItem('usbudget_motion', 'off'); });
 await p.goto('http://localhost:8766/'); await p.waitForTimeout(1000);
 const st = () => p.evaluate(() => activeTabId + location.hash + ':' + [...document.querySelectorAll('.tab-content:not(.hidden)')].map(e => e.id));
 const L0=await p.evaluate(()=>history.length);for(const t of ['expenses','goals','goals','p1']){await p.click(`[data-side="${t}"]`);await p.waitForTimeout(100);}
 ok('чотири кліки (один повторний) = 3 записи',await p.evaluate(()=>history.length)-L0===3);
 const w=()=>p.waitForTimeout(250);
 await p.goBack();await w();ok('Назад',(await st())==='goals#goals:tab-goals',await st());await p.goBack();await w();await p.goBack();await w();ok('Назад до головної',(await st()).startsWith('dashboard'),await st());
 await p.goForward();await w();ok('Вперед',(await st())==='expenses#expenses:tab-expenses',await st());
 ok('бічне меню позначене',await p.evaluate(()=>document.querySelector('#g-side [aria-current]').dataset.side)==='expenses');
 await p.evaluate(()=>openEdit('expense',state.expenses[0].id));await p.goBack();await w();ok('Назад при відкритому вікні закриває лише вікно',(await st()).startsWith('expenses')&&!await p.evaluate(()=>!!document.getElementById('edit-modal')),await st());
 await p.goBack();await w();ok('ще раз Назад',(await st()).startsWith('expenses')||(await st()).startsWith('dashboard'),await st());
 await p.evaluate(()=>switchTab('goals'));await p.reload();await p.waitForTimeout(1200);ok('оновлення лишає розділ',(await st()).startsWith('goals#goals'),await st());
 // PIN
 await p.evaluate(async()=>{const salt='s';state.settings.pins={p1:{salt,hash:await pinHash('1234',salt)}};localStorage.setItem('usbudget_state',JSON.stringify(state));renderAll();switchTab('p1');});await w();
 const lock=()=>p.evaluate(()=>isLocked('p1')&&document.getElementById('tab-p1').classList.contains('pp-locked')&&!!document.getElementById('pp-p1-pin').offsetParent&&!document.getElementById('pp-p1-exp-body').offsetParent&&!document.getElementById('pp-p1-exp-mob').offsetParent);
 ok('PIN: замок при відкритті',await lock());await p.evaluate(()=>switchTab('goals'));await p.goBack();await w();ok('PIN: замок після «Назад»',await lock(),await st());
 await p.reload();await p.waitForTimeout(1200);ok('PIN: замок після оновлення #p1',await lock(),await st());
 await p.fill('#pp-p1-pin','1111');await p.keyboard.press('Enter');await w();ok('PIN: хибний не пускає',await lock());await p.fill('#pp-p1-pin','1234');await p.keyboard.press('Enter');await w();ok('PIN: вірний відкриває',!await p.evaluate(()=>isLocked('p1')));
 await p.evaluate(()=>{switchTab('goals');lockPartner('p1');});await p.goBack();await w();ok('PIN: заблоковано → «Назад» знову питає',await lock());
 await p.evaluate(()=>{location.hash='#quick'});await w();ok('#quick відкриває запис і не лишається в адресі',await p.evaluate(()=>!!document.getElementById('edit-modal')&&location.hash!=='#quick'),await st());
 console.log('помилки сторінки', errs.length, errs.slice(0, 3)); await b.close(); process.exit(bad || errs.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
