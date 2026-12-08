// Страховка «нічого не змінилось» (крок 0 плану docs/SPLIT_PLAN.md). Сервер з build.sh має працювати на :8766.
//   node tools/preview/same.cjs save   — зняти еталон (до змін)  → tools/preview/same-base.json
//   node tools/preview/same.cjs        — порівняти з еталоном; код виходу 1, якщо щось інше
// Знімає: тексти всіх вкладок і вікон «Звідки це число?» (uk, en); вигляд (розміри, кольори, шрифти кожного
// видимого елемента) вкладок головна/борги/налаштування в 3 темах, світлих і темних. Дата застигла (15.06.2026),
// рух вимкнено — щоб еталон не залежав від дня і анімацій. ONLY=text|look — лише частина.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const BASE = path.join(__dirname, 'same-base.json'), SAVE = process.argv[2] === 'save', ONLY = process.env.ONLY || '';
const URL = 'http://localhost:8766/?tab=', NOW = new Date('2026-06-15T12:00:00');
const TABS = ['dashboard', 'expenses', 'incomes', 'fixed', 'goals', 'p1', 'p2', 'settlement', 'analytics', 'settings'];
const WHY = ['left', 'income', 'expenses', 'card', 'debt'];
const LOOK_TABS = ['dashboard', 'settlement', 'settings'], THEMES = ['auto', 'off', 'sk-hamster'];
const PROPS = ['display', 'color', 'background-color', 'background-image', 'font-family', 'font-size', 'font-weight', 'border-radius', 'box-shadow', 'padding', 'margin', 'opacity'];

async function page(b, { lang = 'uk', theme = 'auto', dark = 0 } = {}) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await ctx.clock.setFixedTime(NOW);
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(([l, t, d]) => {
    localStorage.setItem('usbudget_lang', l); localStorage.setItem('usbudget_intro', '1'); localStorage.setItem('usbudget_motion', 'off');
    localStorage.setItem('usbudget_theme', t); localStorage.setItem('theme', d ? 'dark' : 'light');
  }, [lang, theme, dark]);
  return { ctx, p, errs };
}
const norm = s => s.replace(/[ \t ]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();

async function texts(b, out) {
  for (const lang of ['uk', 'en']) {
    const { ctx, p, errs } = await page(b, { lang });
    for (const t of TABS) {
      await p.goto(URL + t); await p.waitForTimeout(1300);
      out['текст ' + lang + ' · ' + t] = norm(await p.evaluate(() => document.body.innerText));
    }
    await p.goto(URL + 'dashboard'); await p.waitForTimeout(1300);
    for (const k of WHY) {
      await p.evaluate(k => { const x = document.createElement('button'); x.dataset.why = k; document.body.append(x); x.click(); x.remove(); }, k);
      await p.waitForTimeout(500);
      out['вікно ' + lang + ' · звідки ' + k] = norm(await p.evaluate(() => { const m = document.getElementById('edit-modal') || document.getElementById('modal-backdrop'); return m ? m.innerText : ''; }));
      await p.evaluate(() => { if (typeof closeEdit === 'function') closeEdit(); if (typeof closeModal === 'function') closeModal(); });
      await p.waitForTimeout(250);
    }
    if (errs.length) out['помилки ' + lang] = errs.join('\n');
    await ctx.close();
  }
}

async function looks(b, out) {
  for (const theme of THEMES) for (const dark of [0, 1]) {
    const { ctx, p, errs } = await page(b, { theme, dark });
    for (const t of LOOK_TABS) {
      await p.goto(URL + t); await p.waitForTimeout(1300);
      out['вигляд ' + theme + (dark ? ' темна' : ' світла') + ' · ' + t] = await p.evaluate(PROPS => {
        const name = e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/).slice(0, 3).join('.') : '');
        const res = [];
        for (const e of document.body.querySelectorAll('*')) {
          if (e.closest('svg') && e.tagName !== 'svg') continue;
          const r = e.getBoundingClientRect(); if (!r.width && !r.height) continue;
          const cs = getComputedStyle(e); if (cs.visibility === 'hidden') continue;
          res.push(name(e) + ' | ' + [r.x, r.y, r.width, r.height].map(v => Math.round(v)).join(',') + ' | ' + PROPS.map(k => cs.getPropertyValue(k)).join(' ; '));
        }
        return res;
      }, PROPS);
    }
    if (errs.length) out['помилки ' + theme + dark] = errs.join('\n');
    await ctx.close();
  }
}

function diffText(a, b) {
  const x = a.split('\n'), y = b.split('\n'); let i = 0; while (i < x.length && x[i] === y[i]) i++;
  return `рядок ${i + 1}: було «${(x[i] || '').slice(0, 120)}» → стало «${(y[i] || '').slice(0, 120)}»`;
}
function diffLook(a, b) {
  const lines = []; for (let i = 0; i < Math.max(a.length, b.length) && lines.length < 4; i++) if (a[i] !== b[i]) lines.push(`  #${i}\n    було  ${(a[i] || '—').slice(0, 300)}\n    стало ${(b[i] || '—').slice(0, 300)}`);
  return `елементів ${a.length} → ${b.length}\n` + lines.join('\n');
}

(async () => {
  const b = await chromium.launch(), now = {};
  if (ONLY !== 'look') await texts(b, now);
  if (ONLY !== 'text') await looks(b, now);
  await b.close();
  if (SAVE) { fs.writeFileSync(BASE, JSON.stringify(now)); console.log(`еталон збережено: ${Object.keys(now).length} знімків`); return; }
  if (!fs.existsSync(BASE)) { console.log('немає еталона — спершу: node tools/preview/same.cjs save'); process.exit(1); }
  const base = JSON.parse(fs.readFileSync(BASE, 'utf8')); let bad = 0, n = 0;
  for (const k of new Set([...Object.keys(base), ...Object.keys(now)])) {
    if (ONLY && !k.startsWith(ONLY === 'text' ? 'текст' : 'вигляд') && !(ONLY === 'text' && k.startsWith('вікно')) && !k.startsWith('помилки')) continue;
    n++;
    const a = base[k], c = now[k];
    if (JSON.stringify(a) === JSON.stringify(c)) continue;
    bad++;
    if (a === undefined || c === undefined) console.log(`✗ ${k}: ${a === undefined ? 'нове' : 'зникло'}${typeof (a || c) === 'string' ? '\n  ' + (a || c).slice(0, 300) : ''}`);
    else console.log(`✗ ${k}: ` + (Array.isArray(a) ? diffLook(a, c) : diffText(a, c)));
  }
  console.log(bad ? `Різниць: ${bad} з ${n}` : `ok: усе як в еталоні (${n} знімків)`);
  process.exit(bad ? 1 : 0);
})();
