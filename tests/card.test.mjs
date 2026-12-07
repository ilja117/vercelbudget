// npm test: гроші на картці за датою і витрачене за лімітами (v6.28)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const grab = re => { const m = src.match(re); assert.ok(m, String(re)); return m[0]; };
const code = ['v4Includer', 'cardDateOf', 'v4Card', 'v4CardUntil', 'limitSpentMap']
  .map(n => grab(new RegExp('function ' + n + '\\(\\w+(, \\w+)?\\) \\{[\\s\\S]*?\\n    \\}\\n'))).join('\n');
const { v4CardUntil, limitSpentMap } = new Function(code + '; return { v4CardUntil, limitSpentMap };')();

test('старий рахунок, оплачений після «Облік з», зменшує картку в день оплати', () => {
  const st = { settings: { modelStart: '2026-11-06', cardStart: 5000 }, contributions: [], personalExpenses: [],
    expenses: [{ date: '2026-10-28', paidOn: '2026-11-07', payer: 'card', amount: 1000 }] };
  assert.equal(v4CardUntil(st, '2026-11-05'), 5000);
  assert.equal(v4CardUntil(st, '2026-11-07'), 4000);
});

test('перенесений у ціль залишок вичерпує ліміт, звичайне відкладання — ні', () => {
  const m = limitSpentMap([
    { category: 'Продукти', amount: 2000 },
    { category: 'Скарбничка', amount: 3000, kind: 'savings', cats: { 'Продукти': 3000 } },
    { category: 'Скарбничка', amount: 500, kind: 'savings' },
  ]);
  assert.deepEqual(m, { 'Продукти': 5000 });
});

test('поза лімітами: без ліміту + понад ліміт + відкладене + особисте з картки; разом із «у межах» = усі витрати (v6.31)', () => {
  const ol = grab(/function outsideLimits\(\) \{.*\n/) + grab(/function outsideOf\(limits, ex, pe\) \{[\s\S]*?\n    \}\n/);
  const state = { settings: { categoryLimits: { 'Продукти': 10000, 'Ресторани': 5000 } },
    expenses: [{ category: 'Продукти', amount: 6400 }, { category: 'Ресторани', amount: 5600 }, { category: 'Подарунки', amount: 4000 },
      { category: 'Скарбничка', amount: 500, kind: 'savings' }],
    personalExpenses: [{ amount: 700, fromCard: true }, { amount: 900 }] };
  const outsideLimits = new Function('state', 'filterByPeriod', 'limitSpentMap', ol + '; return outsideLimits;')(state, a => a, limitSpentMap);
  const r = outsideLimits();
  assert.equal(r.within, 11400);
  assert.equal(r.total, 5800);
  assert.deepEqual(r.rows.map(x => [x.c, x.v, !!x.over]), [['Подарунки', 4000, false], ['Особисте зі спільної картки', 700, false], ['Ресторани', 600, true], ['Відкладено в цілі', 500, false]]);
  assert.equal(r.within + r.total, 6400 + 5600 + 4000 + 500 + 700);
});

test('гроші на день: сума на день, темп, прогноз і серія днів у межах (v6.32)', () => {
  const fns = ['curBudgetMonth', 'cardOutOn', 'dailyPlan'].map(n => grab(new RegExp('function ' + n + '\\(\\w+(, \\w+)?\\) \\{[\\s\\S]*?\\n    \\}\\n'))).join('\n');
  const helpers = `const monthStartDay = () => 6;
    const toLocalISO = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const parseLocalDate = s => { const p = String(s).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2], 12); };
    const addDays = (iso, n) => { const d = parseLocalDate(iso); return toLocalISO(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12)); };
    ${grab(/const daysFromTo = .*\n/)}`;
  const { dailyPlan } = new Function(code + helpers + fns + '; return { dailyPlan };')();
  const expenses = [];
  for (let d = 6; d <= 23; d++) expenses.push({ date: '2026-12-' + String(d).padStart(2, '0'), payer: 'card', amount: 800 });
  expenses.push({ date: '2026-12-10', payer: 'card', amount: 5000 }, { date: '2026-12-12', payer: 'p1', amount: 9999 });
  const st = { settings: { modelStart: '2026-12-06', cardStart: 0 }, contributions: [{ date: '2026-12-06', from: 'p1', amount: 30000 }], expenses, personalExpenses: [] };
  const r = dailyPlan(st, '2026-12-24');
  // на картці 30000 − 14400 − 5000 = 10600; до 5 січня 13 днів; з 6 грудня 19 днів
  assert.equal(r.card, 10600);
  assert.equal(r.left, 13);
  assert.equal(r.perDay, 815);
  assert.equal(r.avg, 1021);
  assert.deepEqual(r.fc, { ok: false, runout: '2027-01-03' });
  assert.equal(r.streak, 13); // 11–23 грудня; 10-го пішло 5800
  assert.equal(r.to, '2027-01-05');
});

test('розбір місяця: коли скінчились гроші, поза лімітами, менші внески, залишок лімітів, підказки (v6.33)', () => {
  const fn = n => grab(new RegExp('function ' + n + '\\(\\w+(, \\w+)*\\) \\{[\\s\\S]*?\\n    \\}\\n'));
  const helpers = `const monthStartDay = () => 6;
    const toLocalISO = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const parseLocalDate = s => { const p = String(s).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2], 12); };
    const addDays = (iso, n) => { const d = parseLocalDate(iso); return toLocalISO(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12)); };
    ${grab(/const daysFromTo = .*\n/)}${grab(/const monthKeyOf = [\s\S]*?\n    \};\n/)}${grab(/const monthFrom = .*\n/)}${grab(/const monthEnd = .*\n/)}`;
  const body = code + helpers + ['monthKeys', 'cardOutOn', 'outsideOf', 'monthlySummary', 'monthReview'].map(fn).join('\n');
  const { monthReview } = new Function(body + '; return { monthReview };')();
  const ex = [];
  const put = (d, category, amount) => ex.push({ date: d, category, amount, payer: 'card' });
  ['2026-09', '2026-10'].forEach(m => { put(m + '-06', 'Продукти', 18000); put(m + '-10', 'Ресторани', 6000); put(m + '-20', 'Аптека', 1500); });
  put('2026-11-06', 'Продукти', 18000); put('2026-11-10', 'Ресторани', 6000); put('2026-11-20', 'Аптека', 1500); put('2026-11-29', 'Подарунки', 2500);
  const st = { settings: { modelStart: '2026-09-06', cardStart: 0, categoryLimits: { 'Продукти': 20000, 'Ресторани': 5000 } },
    contributions: [{ date: '2026-09-06', from: 'p1', amount: 25500 }, { date: '2026-10-06', from: 'p1', amount: 25500 }, { date: '2026-11-06', from: 'p2', amount: 22500 }],
    expenses: ex, personalExpenses: [] };
  const r = monthReview(st, '2026-11');
  assert.deepEqual(r.runout, { date: '2026-11-10', days: 25 });
  assert.equal(r.outside, 5000);
  assert.deepEqual(r.rows.map(x => [x.c, x.v]), [['Подарунки', 2500], ['Аптека', 1500], ['Ресторани', 1000]]);
  assert.equal(r.contribLess, 3000);
  assert.equal(r.cardEnd, -5500);
  assert.equal(r.leftover, 2000);
  assert.deepEqual(r.leftCats, { 'Продукти': 2000 });
  assert.deepEqual(r.hints.map(h => [h.c, h.kind, h.v]), [['Ресторани', 'raise', 6000], ['Аптека', 'add', 1500]]);
  assert.equal(r.swept, false);
});

test('цілі: темп і прогноз; сезонні нагадування з торішнього місяця (v6.34)', () => {
  const fn = n => grab(new RegExp('function ' + n + '\\(\\w+(, \\w+)*\\) \\{[\\s\\S]*?\\n    \\}\\n'));
  const helpers = `const monthStartDay = () => 6;
    const toLocalISO = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const parseLocalDate = s => { const p = String(s).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2], 12); };
    const addDays = (iso, n) => { const d = parseLocalDate(iso); return toLocalISO(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12)); };
    ${grab(/const monthKeyOf = [\s\S]*?\n    \};\n/)}${grab(/const monthEnd = .*\n/)}`;
  const { goalEta, seasonalHints } = new Function(helpers + ['goalPace', 'goalEta', 'monthKeys', 'seasonalHints'].map(fn).join('\n') + '; return { goalEta, seasonalHints };')();
  const g = { target: 40000, current: 18000, deadline: '2027-03-01', history: [{ date: '2026-10-01', amount: 4000 }, { date: '2026-11-01', amount: 4000 }, { date: '2026-12-01', amount: 4000 }, { date: '2026-06-01', amount: 9000 }] };
  // 22 000 ÷ 4 000 = 5,5 → 6 місяців → червень 2027; до березня 3 місяці → по 7 400
  assert.deepEqual(goalEta(g, '2026-12-08'), { pace: 4000, months: 6, eta: '2027-06', late: true, need: 7400 });
  assert.equal(goalEta({ target: 100, current: 0, history: [] }, '2026-12-08'), null);
  const ex = [];
  for (let i = 0; i < 12; i++) { const d = new Date(2025, 11 + i, 10); ex.push({ date: d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-10', category: 'Продукти', amount: 5000 }); }
  ex.push({ date: '2025-12-20', category: 'Подарунки', amount: 6000 }, { date: '2025-12-21', category: 'Скарбничка', amount: 9000, kind: 'savings' });
  assert.deepEqual(seasonalHints({ expenses: ex }, '2026-12-08'), [{ c: 'Подарунки', v: 6000, target: '2026-12', goal: 6000 }]);
  assert.deepEqual(seasonalHints({ expenses: ex.slice(9) }, '2026-12-08'), []); // мало історії — мовчимо
});

test('куди пішли гроші: чесне порівняння за однакові дні, топ-5, дрібні, дні, категорії за рік (v6.35)', () => {
  const fn = n => grab(new RegExp('function ' + n + '\\(\\w+(, \\w+)*\\) \\{[\\s\\S]*?\\n    \\}\\n'));
  const helpers = `const monthStartDay = () => 6;
    const toLocalISO = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const parseLocalDate = s => { const p = String(s).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2], 12); };
    const addDays = (iso, n) => { const d = parseLocalDate(iso); return toLocalISO(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12)); };
    ${grab(/const monthKeyOf = [\s\S]*?\n    \};\n/)}${grab(/const monthFrom = .*\n/)}${grab(/const sharedSpendOf = .*\n/)}`;
  const f = new Function(helpers + ['categoryGrowth', 'topExpenses', 'smallGroups', 'daySpend', 'catsByMonth'].map(fn).join('\n') + '; return { categoryGrowth, topExpenses, smallGroups, daySpend, catsByMonth };')();
  const ex = [
    { date: '2026-11-08', category: 'Кафе', amount: 1000, title: 'a' }, { date: '2026-11-30', category: 'Кафе', amount: 5000, title: 'b' }, // друге — пізніше за 18-й день
    { date: '2026-12-07', category: 'Кафе', amount: 2800, title: 'c' }, { date: '2026-12-07', category: 'Продукти', amount: 9000, title: 'Пилосос' },
    { date: '2026-12-10', category: 'Скарбничка', amount: 50000, kind: 'savings' }];
  for (let i = 0; i < 6; i++) ex.push({ date: '2026-12-0' + (6 + (i % 3)), category: 'Кава', amount: 80 + i, title: 'кава' });
  const st = { expenses: ex };
  // 18 днів: 6.11–23.11 проти 6.12–23.12
  const g = f.categoryGrowth(st, '2026-12', '2026-11', 18);
  assert.deepEqual(g.find(r => r.cat === 'Кафе'), { cat: 'Кафе', cur: 2800, prev: 1000, delta: 1800, pct: 180 });
  assert.equal(f.categoryGrowth(st, '2026-12', '2026-11').find(r => r.cat === 'Кафе').prev, 6000);
  assert.deepEqual(f.topExpenses(st, '2026-12', 2).map(e => e.amount), [9000, 2800]);
  assert.deepEqual(f.smallGroups(st, '2026-12', 300), [{ c: 'Кава', n: 6, sum: 495, avg: 83 }]);
  assert.equal(f.daySpend(st, '2026-12')['2026-12-07'], 2800 + 9000 + 81 + 84);
  const cb = f.catsByMonth(st, ['2026-11', '2026-12'], 1);
  assert.deepEqual(cb, { cats: ['Продукти'], data: [[0, 9000]], other: [6000, 2800 + 495] });
});

test('швидкий запис: категорія за назвою і розбір «кава 85» (v6.36)', () => {
  const fn = n => grab(new RegExp('function ' + n + '\\(\\w+(, \\w+)*\\) \\{[\\s\\S]*?\\n    \\}\\n'));
  const { guessCategory, parseSpoken } = new Function(grab(/const titleKey = .*\n/) + fn('guessCategory') + fn('parseSpoken') + '; return { guessCategory, parseSpoken };')();
  const st = { expenses: [{ title: 'АТБ', category: 'Продукти', date: '2026-12-01' }, { title: 'атб №12', category: 'Побут', date: '2026-12-05' }, { title: 'Аптека', category: 'Ліки', date: '2026-12-02' }],
    settings: { importRules: [{ k: 'сільпо', cat: 'Продукти' }, { k: 'старе', cat: 'Видалена' }] } };
  const cats = ['Продукти', 'Побут', 'Кафе'];
  assert.deepEqual(guessCategory(st, 'АТБ', cats), { cat: 'Побут', from: 'last' }); // найновіший запис
  assert.deepEqual(guessCategory(st, 'Сільпо', cats), { cat: 'Продукти', from: 'rule' });
  assert.equal(guessCategory(st, 'Аптека', cats), null); // категорії «Ліки» немає серед спільних
  assert.equal(guessCategory(st, 'старе', cats), null);
  assert.deepEqual(parseSpoken('кава 85'), { amount: 85, title: 'кава' });
  assert.deepEqual(parseSpoken('продукти 412,50 гривень'), { amount: 412.5, title: 'продукти' });
  assert.deepEqual(parseSpoken('150 грн таксі'), { amount: 150, title: 'таксі' });
  assert.deepEqual(parseSpoken('гривня магазин'), { amount: 0, title: 'гривня магазин' });
});

test('мотивація: челендж (триває, зірвано, виконано) і підсумок року (v6.37)', () => {
  const fn = n => grab(new RegExp('function ' + n + '\\(\\w+(, \\w+)*\\) \\{[\\s\\S]*?\\n    \\}\\n'));
  const helpers = `const monthStartDay = () => 1;
    const toLocalISO = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const parseLocalDate = s => { const p = String(s).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2], 12); };
    const addDays = (iso, n) => { const d = parseLocalDate(iso); return toLocalISO(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12)); };
    ${grab(/const daysFromTo = .*\n/)}${grab(/const monthKeyOf = [\s\S]*?\n    \};\n/)}`;
  const { challengeStatus, yearReview } = new Function(helpers + fn('challengeStatus') + fn('yearReview') + '; return { challengeStatus, yearReview };')();
  const ex = [];
  for (let i = 1; i <= 90; i++) ex.push({ date: '2026-12-01'.slice(0, 0) + (() => { const d = new Date(2026, 11, 10 - i, 12); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })(), category: 'Кафе', amount: 200 });
  const st = { settings: { challenge: { cat: 'Кафе', days: 7, start: '2026-12-10' } }, expenses: ex };
  // 90 днів по 200 → 200/день; 12 грудня — день 3, повних днів 2
  assert.deepEqual((({ day, status, saved }) => ({ day, status, saved }))(challengeStatus(st, '2026-12-12')), { day: 3, status: 'active', saved: 400 });
  assert.deepEqual((({ status, saved }) => ({ status, saved }))(challengeStatus(st, '2026-12-20')), { status: 'done', saved: 1400 });
  const broke = { settings: st.settings, expenses: ex.concat([{ date: '2026-12-13', category: 'Кафе', amount: 250 }]) };
  const b = challengeStatus(broke, '2026-12-15');
  assert.equal(b.status, 'broken'); assert.equal(b.hit.date, '2026-12-13'); assert.equal(b.saved, 600);
  assert.equal(challengeStatus({ settings: {} }, '2026-12-12'), null);
  const y = yearReview({ expenses: [
    { date: '2026-03-12', category: 'Техніка', amount: 9000, title: 'Пилосос' }, { date: '2026-03-12', category: 'Продукти', amount: 1000 },
    { date: '2026-08-02', category: 'Продукти', amount: 2000 }, { date: '2025-12-31', category: 'Продукти', amount: 99999 },
    { date: '2026-05-01', category: 'Скарбничка', amount: 500, kind: 'savings' }],
    contributions: [{ date: '2026-01-06', from: 'p1', amount: 7000 }, { date: '2026-02-06', from: 'p2', amount: 5000 }], personalExpenses: [{ date: '2026-06-01', kind: 'savings', amount: 300 }] }, 2026);
  assert.deepEqual(y, { year: 2026, total: 12000, count: 3, topCat: { c: 'Техніка', v: 9000, pct: 75 }, topDay: { date: '2026-03-12', v: 10000 },
    big: { title: 'Пилосос', v: 9000, date: '2026-03-12' }, low: { key: '2026-08', v: 2000 }, put: { p1: 7000, p2: 5000 }, saved: 800 });
});
