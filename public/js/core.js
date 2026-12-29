/* UsBudget — основа: APP_LOCALE, хуки onRender/onTab/onPersonal і renderAll/switchTab/renderPersonalTabs, міграції, копії (на пристрої й на сервері), «Відмінити», перевірка форм, підсумки, ліміти (outsideLimits), період (getPeriodRange, filterByPeriod), вкладки (switchTabBase), вікна (showModal).
   v6.46.1 (пункт 8): цілий вбудований <script> з index.html перенесено як є на те саме місце — порядок і поведінка ті самі. */
    // Мова форматування чисел і дат (етап 5.4 додасть англійську)
    const APP_LOCALE = window.USB_LOCALE || 'uk-UA';
    // v6.68: дата з роком для людей: «1 лип. 2027 р.» / «1 Jul 2027»
    const fmtDateLong = iso => iso ? parseLocalDate(iso).toLocaleDateString(APP_LOCALE, { day: 'numeric', month: 'short', year: 'numeric' }) : '';
    // Firebase, стан і синхронізація — у js/sync.js (v6.44.2)

    // v6.45.0 (крок 5): одне перемальовування. renderAll = основа (renderBase) + доповнення в порядку реєстрації
    // через onRender(fn) — замість 12 обгорток «const prev = renderAll; renderAll = function () { prev(); … }».
    // Порядок той самий, що давали обгортки: основа → v4 → … → доповнення в кінці сторінки.
    const renderHooks = [];
    function onRender(fn) { renderHooks.push(fn); }
    function renderAll() {
      keepPlace(() => {
        renderBase();
        // v6.79: помилка одного доповнення не зупиняє решту (інакше порядок блоків головної лишався стандартним)
        for (const f of renderHooks) { try { f(); } catch (e) { console.error(e); setTimeout(() => { throw e; }, 0); } }
      });
    }
    // v6.79: перемальовування не зсуває те, на що людина дивиться: запам'ятовуємо видимий блок і повертаємо його на те саме місце екрана.
    // offsetTop, а не getBoundingClientRect: поява блоків анімується через transform.
    function keepPlace(fn) {
      const tab = window.scrollY > 0 && document.getElementById('tab-' + activeTabId);
      const seen = tab ? [...tab.children].filter(el => { const r = el.getBoundingClientRect(); return r.height > 0 && r.bottom > 90 && r.top < innerHeight - 90; }) : [];
      const el = seen.find(x => x.id === 'g-inbox') || seen[0];
      if (!el) return fn();
      const lay = el.dataset.lay, top = el.offsetTop - window.scrollY;
      fn();
      const now = el.isConnected ? el : lay && tab.querySelector(`[data-lay="${lay}"]`);
      if (now && now.offsetParent && Math.abs(now.offsetTop - window.scrollY - top) > 1) window.scrollTo({ top: now.offsetTop - top, behavior: 'instant' });
    }
    // Так само вкладки (switchTab → switchTabBase + onTab) і особисті сторінки (renderPersonalTabs → renderPersonalBase + onPersonal).
    const tabHooks = [], personalHooks = [];
    function onTab(fn) { tabHooks.push(fn); }
    function switchTab(t) { switchTabBase(t); for (const f of tabHooks) f(t); }
    function onPersonal(fn) { personalHooks.push(fn); }
    function renderPersonalTabs() { renderPersonalBase(); for (const f of personalHooks) f(); }

    let currentPeriod = { type: 'month', offset: 0 };
    let activeTabId = 'dashboard', persDrawn = false;
    const personalCharts = {};

    function getTodayString() { return toLocalISO(new Date()); }

    // v6.23: місяць бюджету від зарплати — settings.monthStartDay (1–28, без значення — 6).
    // «Листопад» = 6.11–5.12. На цьому пристрої можна дивитись календарний місяць (usbudget_calview = '1').
    function budgetStartDay() {
      const v = state && state.settings && state.settings.monthStartDay, d = v == null || v === '' ? 6 : Math.round(Number(v));
      return d >= 2 && d <= 28 ? d : 1;
    }
    function calView() { try { return localStorage.getItem('usbudget_calview') === '1'; } catch (e) { return false; } }
    function monthStartDay() { return calView() ? 1 : budgetStartDay(); }
    function toggleCalView() {
      try { if (calView()) localStorage.removeItem('usbudget_calview'); else localStorage.setItem('usbudget_calview', '1'); } catch (e) {}
      currentPeriod.offset = 0; updatePeriodUI(); renderAll();
    }

    // v6.43.4: та сама відповідь для того самого дня й налаштувань — без повторного форматування дат (сотні викликів за перемальовування)
    let periodMemo = null;
    function getPeriodRange() {
      const k = currentPeriod.type + '|' + currentPeriod.offset + '|' + monthStartDay() + '|' + new Date().toDateString() + '|' + APP_LOCALE;
      if (!periodMemo || periodMemo.k !== k) periodMemo = { k, r: getPeriodRangeRaw() };
      const r = periodMemo.r;
      return { start: new Date(r.start), end: new Date(r.end), label: r.label, periodKey: r.periodKey };
    }
    function getPeriodRangeRaw() {
      const now = new Date();
      let start, end, label, periodKey;

      if (currentPeriod.type === 'month') {
        const D = monthStartDay(), y = now.getFullYear();
        const m = now.getMonth() + currentPeriod.offset - (now.getDate() < D ? 1 : 0);
        start = new Date(y, m, D);
        end = new Date(y, m + 1, D - 1, 23, 59, 59);
        periodKey = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}`;
        label = start.toLocaleDateString(APP_LOCALE, { month: 'long', year: 'numeric' });
        label = label.charAt(0).toUpperCase() + label.slice(1);
      } else {
        const day = now.getDay();
        const diffToMon = now.getDate() - day + (day === 0 ? -6 : 1) + (currentPeriod.offset * 7);
        start = new Date(now.setDate(diffToMon));
        start.setHours(0, 0, 0, 0);
        end = new Date(start);
        end.setDate(start.getDate() + 6);
        end.setHours(23, 59, 59, 999);
        periodKey = toLocalISO(start);
        const opts = { day: 'numeric', month: 'short' };
        label = `${start.toLocaleDateString(APP_LOCALE, opts)} — ${end.toLocaleDateString(APP_LOCALE, { ...opts, year: 'numeric' })}`;
      }
      return { start, end, label, periodKey };
    }

    function setPeriodType(type) {
      currentPeriod.type = type;
      currentPeriod.offset = 0;
      updatePeriodUI();
      renderAll();
    }

    function shiftPeriod(dir) {
      currentPeriod.offset += dir;
      updatePeriodUI();
      renderAll();
    }

    function filterByPeriod(items) {
      const { start, end } = getPeriodRange();
      return (items || []).filter(item => {
        if (!item.date) return true;
        const d = parseLocalDate(item.date);
        return d >= start && d <= end;
      });
    }

    // Імена й аватари вставляються в HTML у багатьох місцях, тож прибираємо символи розмітки одразу тут.
    // Апостроф лишається (Мар'яна): імена не потрапляють в onclick-атрибути.
    const cleanLabel = (v, max) => Array.from(String(v || '').replace(/[<>"`]/g, '').trim()).slice(0, max).join('');
    function getPartner1Name() { return cleanLabel(state.settings && state.settings.partner1, 40) || 'Партнер 1'; }
    function getPartner2Name() { return cleanLabel(state.settings && state.settings.partner2, 40) || 'Партнер 2'; }

    function getPartner1Color() { return (state.settings && state.settings.partner1Color) || '#3B5BDB'; }
    function getPartner2Color() { return (state.settings && state.settings.partner2Color) || '#8FD3FF'; }
    function getCurrency() { return (state.settings && state.settings.currency) || '₴'; }
    function getCategories() {
      return (state.settings && Array.isArray(state.settings.categories) && state.settings.categories.length)
        ? state.settings.categories
        : defaultSettings.categories;
    }



    function migrateGoalsIn(st) {
      let changed = false;
      st.goals = st.goals || [];
      ['p1', 'p2'].forEach(k => {
        const arr = (st.personalGoals && st.personalGoals[k]) || [];
        if (!arr.length) return;
        arr.forEach(g => {
          let id = String(g.id);
          if (st.goals.some(x => String(x.id) === id)) id = 'pg_' + k + '_' + id;
          st.goals.push(Object.assign({ history: [], deadline: '' }, g, { id, scope: k }));
        });
        st.personalGoals[k] = [];
        changed = true;
      });
      st.goals.forEach(g => { if (!g.scope) { g.scope = 'shared'; changed = true; } });
      return changed;
    }

    // v6.78: пошук за сумою. «454» → 454,00–454,99; «79,89», «79.89», «1 250 ₴» — як написано. Не число → ''
    function amountQuery(q, cur) {
      let s = q.replace(/\s/g, '').replace(/^[-−+]/, '');
      if (cur && s.endsWith(cur.toLowerCase())) s = s.slice(0, -cur.length);
      s = s.replace(/^(\d{1,3})((?:,\d{3})+)(?=\.|$)/, (m, a, b) => a + b.replace(/,/g, '')).replace(',', '.'); // 1,250 — тисячі в англійському записі
      return /^\d+$/.test(s) ? s + '.' : /^\d+\.\d{0,2}$/.test(s) ? s : '';
    }
    function filterList(f, arr, slotOf) {
      const q = (f.q || '').trim().toLowerCase(), sum = amountQuery(q, getCurrency());
      const r = arr.filter(x => (!q || (sum && Math.abs(Number(x.amount) || 0).toFixed(2).startsWith(sum)) || [x.title, x.source, x.category, x.note, nameOfAny(x.from || x.partner || x.payer)].join(' ').toLowerCase().indexOf(q) >= 0)
        && (!f.cat || x.category === f.cat) && (!f.who || slotOf(x.from || x.partner || x.payer || '') === f.who));
      const pos = new Map(arr.map((x, i) => [x, i])), key = x => ({ id: x.id, ts: x.ts, date: x.date || '', i: pos.get(x) });
      const byNew = (a, b) => newerFirst(key(a), key(b)); // v6.78: той самий порядок, що в «Останніх записах»
      const cmp = {
        'new': byNew,
        old: (a, b) => byNew(b, a),
        big: (a, b) => b.amount - a.amount,
        small: (a, b) => a.amount - b.amount
      }[f.sort];
      return cmp ? r.slice().sort(cmp) : r;
    }
    function slotFrom(v, n1, n2) {
      if (v === 'p1' || v === n1 || v === 'Партнер 1') return 'p1';
      if (v === 'p2' || v === n2 || v === 'Партнер 2') return 'p2';
      if (v === 'card' || v === 'Спільно') return 'card';
      return v;
    }

    // Перехід на модель внесків: доходи стають особистими, імена партнерів замінюються на p1/p2
    function migrateToV4In(st, todayISO) {
      const s = st.settings = st.settings || {};
      if (s.modelVersion >= 4) return false;
      const n1 = s.partner1 || 'Партнер 1', n2 = s.partner2 || 'Партнер 2', slot = v => slotFrom(v, n1, n2);
      st.personalIncomes = st.personalIncomes || [];
      (st.incomes || []).forEach(i => {
        const o = slot(i.partner);
        if ((o === 'p1' || o === 'p2') && !st.personalIncomes.some(x => x.id === 'pinc_' + i.id))
          st.personalIncomes.push({ id: 'pinc_' + i.id, owner: o, date: i.date, source: i.source, amount: i.amount });
      });
      st.incomes = [];
      (st.expenses || []).forEach(e => { e.payer = slot(e.payer); delete e.split; });
      (st.fixedExpenses || []).forEach(f => { if (f.payer) f.payer = slot(f.payer); delete f.split; });
      (st.goals || []).forEach(g => (g.history || []).forEach(h => { h.partner = slot(h.partner); }));
      st.contributions = st.contributions || [];
      if (s.p1Pct === undefined) s.p1Pct = 50;
      if (s.cardStart === undefined) s.cardStart = 0;
      s.modelStart = todayISO;
      s.modelVersion = 4;
      return true;
    }

    // Особистий запис: з картки, зі своїх або оплачений партнером (paidBy)
    function persRec(rec, owner, payer) {
      if (payer === 'card') return Object.assign(rec, { owner, fromCard: true, title: rec.title + ' (з картки)' });
      if ((payer === 'p1' || payer === 'p2') && payer !== owner) return Object.assign(rec, { owner, fromCard: false, paidBy: payer, title: rec.title + ' (оплата: ' + nameOf(payer) + ')' });
      return Object.assign(rec, { owner, fromCard: false });
    }


    // Головне число (варіант А): скільки є на картці — залишок на початок періоду + цей період
    function heroMoney() {
      const r = getPeriodRange(), from = toLocalISO(r.start), to = toLocalISO(r.end), today = getTodayString();
      const cur = today >= from && today <= to;
      const card = cur ? v4Card(state) : v4CardUntil(state, to);
      const startD = new Date(r.start); startD.setDate(startD.getDate() - 1);
      const carry = v4CardUntil(state, toLocalISO(startD));
      return { card, carry, month: Math.round((card - carry) * 100) / 100, from, to };
    }
    const dayWord = n => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? 'день' : a >= 2 && a <= 4 && (b < 12 || b > 14) ? 'дні' : 'днів'; };
    // v6.25: остання дата запису, пов'язаного з партнером (записи не знають автора — беремо платника, власника, `by`)
    function lastRecordOf(st, k, until) {
      let last = '';
      const see = d => { if (d && d > last && (!until || d <= until)) last = d; };
      (st.expenses || []).forEach(e => { if (e.payer === k || e.by === k) see(e.date); });
      (st.contributions || []).forEach(c => { if (c.from === k) see(c.date); });
      (st.settlements || []).forEach(t => { if (t.from === k) see(t.date); });
      (st.personalExpenses || []).forEach(e => { if (e.owner === k || e.paidBy === k) see(e.date); });
      (st.personalIncomes || []).forEach(e => { if (e.owner === k) see(e.date); });
      return last;
    }
    const STALE_DAYS = 5;
    // Хто вніс запис: власник цього телефона, якщо його вибрано («Чий це телефон»)
    function byMe() { try { const o = localStorage.getItem('usbudget_push_owner'); return o === 'p1' || o === 'p2' ? { by: o } : {}; } catch (e) { return {}; } }
    function staleNote() {
      const today = getTodayString(), r = getPeriodRange();
      if (today < toLocalISO(r.start) || today > toLocalISO(r.end)) return '';
      // Свіжі витрати з картки без автора (внесені на телефоні без «Чий це телефон») — не знаємо, хто записує, тож не попереджаємо
      const since = toLocalISO(new Date(Date.now() - STALE_DAYS * 864e5));
      if ((state.expenses || []).some(e => e.payer === 'card' && !e.by && (e.date || '') > since && (e.date || '') <= today)) return '';
      const dn = n => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? 'день' : a >= 2 && a <= 4 && (b < 12 || b > 14) ? 'дні' : 'днів'; };
      return ['p1', 'p2'].map(k => {
        const last = lastRecordOf(state, k);
        const days = last ? Math.round((parseLocalDate(today) - parseLocalDate(last)) / 864e5) : null;
        if (last && days < STALE_DAYS) return '';
        return `<p class="g-hero-stale">${ICON('alert', 16)}<span>${last ? `${esc(nameOf(k))}: нових записів немає вже ${days} ${dn(days)} — залишок і ліміти можуть бути неточні.` : `${esc(nameOf(k))}: записів ще немає — залишок і ліміти можуть бути неточні.`}</span></p>`;
      }).join('');
    }

    // Назва для пошуку: у тестах і до старту сторінки повертає значення як є
    function nameOfAny(v) { try { return typeof nameOf === 'function' ? nameOf(v) : (v || ''); } catch (e) { return v || ''; } }






    // План цілі: скільки треба відкладати щомісяця й чи вистачає запланованого
    function goalPlan(g, plannedMonthly, today) {
      const left = Math.max(0, (g.target || 0) - (g.current || 0));
      if (left <= 0) return { status: 'done' };
      if (!g.deadline) return { status: plannedMonthly > 0 ? 'nodeadline' : 'none', left, planned: plannedMonthly };
      if (g.deadline < today) return { status: 'late', left };
      const months = Math.max(1, Math.ceil(Math.round((dateOf(g.deadline) - dateOf(today)) / 86400000) / 30.44));
      const need = left / months;
      return { status: plannedMonthly >= need - 0.5 ? 'ok' : 'short', left, months, need, planned: plannedMonthly, gap: Math.max(0, need - plannedMonthly) };
    }

    // Перехід на єдині регулярні операції: особисті передплати переносяться в загальний список
    // v5: старі стандартні кольори партнерів (рожевий і синій) → кольори стилю «Цінник». Обрані вручну не чіпаємо
    function migrateColorsV5() {
      const s = state.settings = state.settings || {}, OLD = { partner1Color: '#ec4899', partner2Color: '#3b82f6' }, NEW = { partner1Color: '#3B5BDB', partner2Color: '#8FD3FF' };
      let changed = false;
      Object.keys(OLD).forEach(k => { if (!s[k] || String(s[k]).toLowerCase() === OLD[k]) { if (s[k] !== NEW[k]) { s[k] = NEW[k]; changed = true; } } });
      return changed;
    }

    function migrateV41In(st) {
      const s = st.settings = st.settings || {};
      if (s.recV41) return false;
      st.fixedExpenses = st.fixedExpenses || [];
      st.fixedExpenses.forEach(f => { if (!f.kind) f.kind = 'expense'; if (!f.type) f.type = 'expense'; });
      ['p1', 'p2'].forEach(k => {
        ((st.personalFixed || {})[k] || []).forEach(p => {
          if (st.fixedExpenses.some(x => x.id === p.id)) return;
          st.fixedExpenses.push({ id: p.id, title: p.title, amount: p.amount, kind: 'expense', type: 'expense', scope: k, payer: k, category: 'Передплати', frequency: 'month', startDate: '', endDate: '', paidPeriods: (p.paidPeriods || []).slice() });
        });
        if (st.personalFixed) st.personalFixed[k] = [];
      });
      (st.goals || []).forEach(g => { if (g.target > 0 && g.current >= g.target && !g.reachedAt) g.reachedAt = 'раніше'; });
      s.recV41 = true;
      return true;
    }









    // Рядки для експорту; особисті дані заблокованих партнерів не потрапляють
    function exportRows(st, fromISO, toISO, locked, nm) {
      const inR = x => (x.date || '') >= fromISO && (x.date || '') <= toISO, rows = [];
      const add = (date, type, who, desc, cat, amount) => rows.push({ 'Дата': date || '', 'Тип': type, 'Хто': who, 'Опис': desc || '', 'Категорія': cat || '', 'Сума': amount });
      (st.contributions || []).filter(inR).forEach(c => add(c.date, 'Внесок на картку', nm(c.from), c.note, '', c.amount));
      (st.expenses || []).filter(inR).forEach(e => add(e.date, e.kind === 'savings' ? 'Спільне відкладання' : 'Спільна витрата', nm(e.payer), e.title, e.category, -e.amount));
      (st.settlements || []).filter(inR).forEach(t => add(t.date, 'Переказ між партнерами', nm(t.from) + ' → ' + nm(t.to), '', '', t.amount));
      ['p1', 'p2'].filter(k => locked.indexOf(k) < 0).forEach(k => {
        (st.personalIncomes || []).filter(x => x.owner === k && inR(x)).forEach(x => add(x.date, 'Особистий дохід', nm(k), x.source, '', x.amount));
        (st.personalExpenses || []).filter(x => x.owner === k && inR(x)).forEach(x => add(x.date, x.kind === 'savings' ? 'Особисте відкладання' : x.fromCard ? 'Особиста витрата з картки' : 'Особиста витрата', nm(k), x.title, x.category, -x.amount));
      });
      return rows.sort((a, b) => a['Дата'].localeCompare(b['Дата']));
    }

    // CSV для Excel з українськими налаштуваннями: «;», кома в дробах, BOM, захист від формул
    function toCSV(rows) {
      if (!rows.length) return '\ufeff';
      const cols = Object.keys(rows[0]);
      const cell = v => {
        if (typeof v === 'number') return String(v).replace('.', ',');
        let s = String(v === undefined || v === null ? '' : v);
        if (/^[=+\-@]/.test(s)) s = "'" + s;
        return /[";\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      };
      return '\ufeff' + [cols.join(';')].concat(rows.map(r => cols.map(c => cell(r[c])).join(';'))).join('\r\n');
    }



    // --- v4.3: автокопії ---
    const BK_KEY = 'usbudget_backups';
    function readBackups() { try { return JSON.parse(localStorage.getItem(BK_KEY) || '[]'); } catch (e) { return []; } }
    function writeBackups(list) {
      while (list.length) {
        try { localStorage.setItem(BK_KEY, JSON.stringify(list)); return; } catch (e) { list.pop(); }
      }
    }
    function pushBackup(label) {
      const list = readBackups();
      list.unshift({ date: getTodayString(), time: new Date().toTimeString().slice(0, 5), label: label || '', data: JSON.stringify(state) });
      while (list.length > 7) list.pop();
      writeBackups(list);
      renderBackups();
    }
    function makeDailyBackup() {
      const list = readBackups();
      if (list.some(b => b.date === getTodayString())) return;
      pushBackup('щоденна');
    }
    function renderBackups() {
      renderServerBackups();
      const box = document.getElementById('backups-list');
      if (!box) return;
      const list = readBackups();
      box.innerHTML = list.length ? list.map((b, i) => `
        <div class="flex items-center justify-between gap-3 py-2 border-b border-slate-100 dark:border-slate-800/60 text-sm">
          <div><div class="font-medium">${esc(b.date)} ${esc(b.time || '')}</div><div class="text-xs text-slate-500">${esc(b.label || '')} · ${Math.round(b.data.length / 1024)} КБ</div></div>
          <span class="flex gap-2"><button type="button" onclick="restoreContributionsFrom(${i})" class="text-xs font-semibold px-3 py-2 rounded-xl border min-h-[40px]">Повернути внески</button><button type="button" onclick="restoreBackup(${i})" class="text-xs font-semibold px-3 py-2 rounded-xl border min-h-[40px]">Відновити все</button></span>
        </div>`).join('') : '<p class="text-xs text-slate-500">Копій ще немає: перша з’явиться після синхронізації.</p>';
    }
    function restoreBackup(i) {
      const b = readBackups()[i];
      if (!b) return;
      showConfirmModal('Відновити копію?', `Поточні дані буде замінено копією від ${b.date} ${b.time || ''}. Перед цим створиться ще одна копія. Заблоковані особисті розділи не зачіпаються.`, () => {
        pushBackup('перед відновленням');
        const prev = JSON.parse(JSON.stringify(state)), locked = ['p1', 'p2'].filter(isLocked);
        state = Object.assign(state, JSON.parse(b.data));
        protectLocked(prev, locked);
        saveToCloud(); renderAll();
        showModal('Готово', 'Копію відновлено.');
      }, 'Відновити', true);
    }

    // --- v6.11: копії на сервері (api/backup.js): щоночі, «Зробити копію зараз», «Відновити» ---
    const srvBk = { list: null, at: 0, busy: false, msg: '', all: false };
    const BK_REASON = { auto: 'щоночі', manual: 'вручну', 'before-restore': 'перед відновленням' };
    async function srvBkCall(path, opts) {
      const r = await fetch('/api/backup' + path, Object.assign({}, opts, { headers: Object.assign({ 'Content-Type': 'application/json' }, await authHeader()) }));
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) throw new Error(r.status === 401 ? 'Увійдіть у застосунок ще раз.' : r.status === 503 ? 'Сервер не налаштовано.' : 'Помилка сервера: ' + (j.error || r.status));
      return j;
    }
    function srvBkLoad(force) {
      if (srvBk.busy || (!force && srvBk.list && Date.now() - srvBk.at < 60000)) return;
      srvBk.busy = true; renderServerBackups();
      srvBkCall('').then(j => { srvBk.list = j.list; srvBk.at = Date.now(); srvBk.msg = ''; }, e => { srvBk.msg = e.message; })
        .then(() => { srvBk.busy = false; renderServerBackups(); });
    }
    function renderServerBackups() {
      const box = document.getElementById('srv-backups');
      if (!box) return;
      if (!srvBk.list && !srvBk.busy && !srvBk.msg) { srvBkLoad(); return; }
      const p2 = n => String(n).padStart(2, '0');
      const when = ts => { const d = new Date(ts); return p2(d.getDate()) + '.' + p2(d.getMonth() + 1) + ' · ' + p2(d.getHours()) + ':' + p2(d.getMinutes()); };
      const list = srvBk.list || [], shown = srvBk.all ? list : list.slice(0, 5);
      box.innerHTML = `<div class="flex flex-wrap items-center justify-between gap-2"><h4 class="text-sm font-semibold">На сервері</h4>
          <button type="button" onclick="srvBkNow()" class="text-xs font-semibold px-3 py-2 rounded-xl border min-h-[40px]"${srvBk.busy ? ' disabled' : ''}>Зробити копію зараз</button></div>
        ${srvBk.busy ? '<p class="text-xs text-slate-500 py-2">Зачекайте…</p>' : ''}${srvBk.msg ? `<p class="text-xs text-rose-600 py-2">${esc(srvBk.msg)}</p>` : ''}
        ${shown.map(b => `<div class="flex items-center justify-between gap-3 py-2 border-b border-slate-100 dark:border-slate-800/60 text-sm">
          <div><div class="font-medium">${esc(when(b.ts))}</div><div class="text-xs text-slate-500">${esc(BK_REASON[b.reason] || '')} · записів: ${b.count}</div></div>
          <button type="button" onclick="srvBkRestore('${esc(b.id)}')" class="text-xs font-semibold px-3 py-2 rounded-xl border min-h-[40px]"${srvBk.busy ? ' disabled' : ''}>Відновити</button></div>`).join('')}
        ${srvBk.list && !list.length && !srvBk.busy ? '<p class="text-xs text-slate-500 py-2">Копій ще немає: перша з’явиться вночі або після «Зробити копію зараз».</p>' : ''}
        ${list.length > 5 ? `<button type="button" onclick="srvBk.all=!srvBk.all;renderServerBackups()" class="text-xs font-semibold text-pink-600 min-h-[36px] px-2">${srvBk.all ? 'Згорнути' : 'Показати всі (' + list.length + ')'}</button>` : ''}`;
    }
    function srvBkNow() {
      srvBk.busy = true; srvBk.msg = ''; renderServerBackups();
      srvBkCall('', { method: 'POST', body: JSON.stringify({ reason: 'manual' }) })
        .then(() => { srvBk.busy = false; srvBkLoad(true); }, e => { srvBk.busy = false; srvBk.msg = e.message; renderServerBackups(); });
    }
    function srvBkRestore(id) {
      const b = (srvBk.list || []).find(x => x.id === id); if (!b) return;
      const d = new Date(b.ts), at = String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + ' ' + d.toTimeString().slice(0, 5);
      showConfirmModal('Відновити копію?', `Дані повернуться до стану на ${at}. Зміни, зроблені після цього, зникнуть. Перед цим поточний стан збережеться окремою копією. Заблоковані особисті розділи не зачіпаються.`, async () => {
        srvBk.busy = true; srvBk.msg = ''; renderServerBackups();
        try {
          pushBackup('перед відновленням');
          await srvBkCall('', { method: 'POST', body: JSON.stringify({ reason: 'before-restore' }) });
          const j = await srvBkCall('?id=' + encodeURIComponent(id));
          const prev = clone(state), locked = ['p1', 'p2'].filter(isLocked);
          state = Object.assign(state, fromRemote(j.data));
          protectLocked(prev, locked);
          saveToCloud(); renderAll();
          showModal('Готово', 'Копію відновлено.');
        } catch (e) { srvBk.msg = e.message; }
        srvBk.busy = false; srvBkLoad(true);
      }, 'Відновити', true);
    }

    // --- v4.3: «Відмінити» після видалення ---
    let undoTimer = null;
    function hideUndo() { const t = document.getElementById('undo-toast'); if (t) t.style.display = 'none'; }
    // v6.62.1: порядок списків (id) — «Відмінити» ставить запис на його місце, а не в кінець
    const listOrder = () => { const o = {}; Object.keys(state).forEach(k => { if (Array.isArray(state[k])) o[k] = state[k].map(x => x && x.id); }); return o; };
    function showUndo(touched, text, order) {
      order = order || listOrder(); // для правок запис ще на місці
      let after = null; setTimeout(() => { after = snapshotFlat(state); }, 0); // стан одразу після дії: пізніше партнер міг щось додати (v6.80)
      let t = document.getElementById('undo-toast');
      if (!t) {
        t = document.createElement('div');
        t.id = 'undo-toast';
        t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite');
        // v6.29: поки палець чи фокус на повідомленні — не ховати
        const hold = () => clearTimeout(undoTimer), go = () => { clearTimeout(undoTimer); undoTimer = setTimeout(hideUndo, 4000); };
        t.addEventListener('mouseenter', hold); t.addEventListener('focusin', hold); t.addEventListener('mouseleave', go); t.addEventListener('focusout', go);
        t.className = 'fixed bottom-24 sm:bottom-6 z-[60] items-center gap-3 px-4 py-3 rounded-2xl bg-slate-900 text-white text-sm shadow-xl';
        // по центру без transform (його перебиває анімація появи); довга назва не виштовхує кнопку за екран
        t.style.cssText = 'left:0;right:0;margin:0 auto;width:max-content;max-width:calc(100vw - 32px)';
        document.body.appendChild(t);
      }
      t.innerHTML = '<span style="min-width:0;overflow-wrap:anywhere"></span><button type="button" class="font-semibold underline underline-offset-2 min-h-[32px]" style="flex-shrink:0">Відмінити</button>';
      t.firstChild.textContent = text;
      t.lastChild.onclick = () => {
        const cur = flattenState(state), back = {};
        Object.keys(touched).forEach(k => { back[k] = after && touched[k] != null ? mergeFlat(k, after[k], clone(touched[k]), cur[k]) : touched[k]; });
        applyFlatToState(state, back);
        Object.keys(order).forEach(k => { const ids = order[k], at = id => { const i = ids.indexOf(id); return i < 0 ? 1e9 : i; };
          if (Array.isArray(state[k])) state[k] = state[k].map((x, i) => [x, i]).sort((a, b) => (at(a[0] && a[0].id) - at(b[0] && b[0].id)) || a[1] - b[1]).map(a => a[0]); });
        saveToCloud(); renderAll(); hideUndo(); };
      t.style.display = 'flex';
      clearTimeout(undoTimer);
      undoTimer = setTimeout(hideUndo, 10000);
    }
    function installUndo() {
      ['deleteIncome', 'deleteExpense', 'deleteFixedExpense', 'deleteGoal', 'deletePersonal', 'deletePersonalGoal', 'deletePersonalFixed',
        'deleteCategory', 'deletePersonalCategory', 'deleteSettlement', 'deleteContribution', 'deleteLimitMove'].forEach(name => {
        const orig = window[name];
        if (typeof orig !== 'function') return;
        window[name] = function () {
          const before = clone(flattenState(state));
          // v6.62.1: порядок списків до видалення — «Відмінити» повертає запис на його місце, а не в кінець (перша ціль важлива для «Розподілу зарплати»)
          const order = listOrder();
          const r = orig.apply(this, arguments);
          const after = flattenState(state), touched = {};
          Object.keys(Object.assign({}, before, after)).forEach(k => { if (JSON.stringify(before[k]) !== JSON.stringify(after[k])) touched[k] = before[k]; });
          if (Object.keys(touched).length) showUndo(touched, 'Видалено', order);
          return r;
        };
      });
    }

    // --- v6.56: поля сум приймають і кому, і крапку (type=number мовчки викидав кому: «12,5» ставало 125) ---
    // Поле стає текстовим із цифровою клавіатурою; кома одразу стає крапкою, після неї — не більше 2 цифр.
    // Поля з step="1" (частка у %, день місяця) лишаються числовими.
    function moneyClean(v) {
      let s = String(v).replace(/[\s  ]/g, '').replace(/,/g, '.').replace(/[^\d.-]/g, '');
      const neg = s[0] === '-'; s = s.replace(/-/g, '');
      const i = s.indexOf('.');
      if (i >= 0) s = s.slice(0, i + 1) + s.slice(i + 1).replace(/\./g, '').slice(0, 2);
      return (neg ? '-' : '') + s;
    }
    function moneyField(inp) {
      if (inp.type !== 'number' || inp.step === '1') return;
      inp.type = 'text'; inp.inputMode = 'decimal'; inp.autocomplete = 'off'; inp.dataset.money = '1';
      if (inp.value) inp.value = moneyClean(inp.value);
    }
    function moneyScan(root) { if (root.querySelectorAll) { if (root.matches && root.matches('input[type=number]')) moneyField(root); root.querySelectorAll('input[type=number]').forEach(moneyField); } }
    document.addEventListener('input', e => {
      const t = e.target;
      if (!t || !t.dataset || !t.dataset.money) return;
      const c = moneyClean(t.value);
      if (c !== t.value) { const end = t.selectionEnd, d = t.value.length - c.length; t.value = c; try { t.setSelectionRange(Math.max(0, end - d), Math.max(0, end - d)); } catch (er) {} }
    }, true);
    moneyScan(document.body);
    new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) moneyScan(n); }))).observe(document.body, { childList: true, subtree: true });

    // --- v4.3: перевірка введення у всіх формах ---
    document.addEventListener('submit', e => {
      const f = e.target;
      if (!f || !f.querySelectorAll) return;
      const stop = msg => { e.preventDefault(); e.stopImmediatePropagation(); showModal('Увага', msg); };
      for (const inp of f.querySelectorAll('input')) {
        if (inp.type === 'text' && inp.required && !inp.value.trim()) { stop('Заповніть обов’язкові поля: пробіли не рахуються.'); inp.focus(); return; }
        if ((inp.type === 'number' || inp.dataset.money) && inp.value !== '') {
          const n = Number(inp.value);
          if (!isFinite(n) || n > 1e9 || (inp.min !== '' && n < Number(inp.min))) { stop('Перевірте число: воно має бути в межах від ' + (inp.min || '0') + ' до 1 000 000 000.'); inp.focus(); return; }
        }
      }
    }, true);

    function toggleDarkMode() {
      const html = document.documentElement;
      if (html.classList.contains('dark')) {
        html.classList.remove('dark');
        document.getElementById('theme-icon').innerHTML = '<svg class="g-ic" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>';
        localStorage.setItem('theme', 'light');
      } else {
        html.classList.add('dark');
        document.getElementById('theme-icon').innerHTML = '<svg class="g-ic" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
        localStorage.setItem('theme', 'dark');
      }
      renderPersonalTabs();
    }
    if (localStorage.getItem('theme') === 'dark') {
      document.documentElement.classList.add('dark');
      document.getElementById('theme-icon').innerHTML = '<svg class="g-ic" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
    }

    function switchTabBase(tabId) {
      activeTabId = tabId;
      document.querySelectorAll('.tab-content').forEach(el => el.classList.add('hidden'));
      document.querySelectorAll('.tab-btn').forEach(el => {
        el.className = 'tab-btn shrink-0 whitespace-nowrap px-4 py-2.5 rounded-xl font-semibold text-sm transition flex items-center gap-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800';
      });
      document.querySelectorAll('.mobile-tab-btn').forEach(el => {
        el.className = 'mobile-tab-btn flex flex-col items-center justify-center py-1 px-2 text-slate-500 dark:text-slate-400';
      });

      const targetTab = document.getElementById('tab-' + tabId);
      if (targetTab) targetTab.classList.remove('hidden');

      const activeBtn = document.getElementById('btn-' + tabId);
      if (activeBtn) {
        activeBtn.className = 'tab-btn shrink-0 whitespace-nowrap px-4 py-2.5 rounded-xl font-semibold text-sm transition flex items-center gap-2 bg-pink-500 text-white shadow-md shadow-pink-500/20';
      }

      const mobMap = { dashboard: 'mob-btn-dashboard', incomes: 'mob-btn-incomes', expenses: 'mob-btn-expenses', goals: 'mob-btn-goals' };
      if (mobMap[tabId]) {
        const mobEl = document.getElementById(mobMap[tabId]);
        if (mobEl) mobEl.className = 'mobile-tab-btn flex flex-col items-center justify-center py-1 px-2 text-pink-500 font-bold'; } else { const mm = document.getElementById('mob-btn-more'); if (mm) mm.className = 'mobile-tab-btn flex flex-col items-center justify-center py-1 px-2 text-pink-500 font-bold'; }

      window.scrollTo({ top: 0, behavior: 'smooth' });

      if (tabId === 'p1' || tabId === 'p2') {
        renderPersonalTabs();
        if (isLocked(tabId)) setTimeout(() => { const i = document.getElementById(`pp-${tabId}-pin`); if (i) i.focus(); }, 50);
      }
      if (tabId === 'settings') { populateSettingsForm(); renderBackups(); }
      if (tabId === 'fixed') renderFixedExpenses();
      if (tabId === 'expenses') renderCategoryLimitsEditor();
    }

    // v6.78: розділ — в адресі (#expenses) й історії браузера. «Назад»/«Вперед» — popstate в app.js: там адреса вже нова, тож тут не дублюється
    onTab(function (t) {
      if (((location.hash || '').slice(1) || 'dashboard') !== t) try { history.pushState(null, '', '#' + t); } catch (e) {}
    });

    function openModalBackdrop() {
      clearTimeout(closingModal);
      const backdrop = document.getElementById('modal-backdrop');
      const box = document.getElementById('modal-box');
      if (!backdrop || !box) return;
      backdrop.classList.remove('hidden');
      setTimeout(() => { backdrop.classList.remove('opacity-0'); box.classList.remove('scale-95'); }, 10);
    }
    function showModal(title, msg) {
      document.getElementById('modal-title').innerText = title;
      document.getElementById('modal-message').innerText = msg;
      document.getElementById('modal-cancel-btn').classList.add('hidden');
      const btn = document.getElementById('modal-confirm-btn');
      btn.innerText = 'Зрозуміло';
      btn.className = 'bg-pink-500 hover:bg-pink-600 text-white font-medium px-5 py-2.5 rounded-xl text-sm transition min-h-[44px]';
      btn.onclick = closeModal;
      openModalBackdrop();
    }
    function showConfirmModal(title, msg, onConfirm, confirmText = 'Підтвердити', isDanger = false) {
      document.getElementById('modal-title').innerText = title;
      document.getElementById('modal-message').innerText = msg;
      const cancelBtn = document.getElementById('modal-cancel-btn');
      cancelBtn.classList.remove('hidden');
      cancelBtn.onclick = closeModal;
      const btn = document.getElementById('modal-confirm-btn');
      btn.innerText = confirmText;
      btn.className = isDanger ? 'bg-rose-500 hover:bg-rose-600 text-white font-medium px-5 py-2.5 rounded-xl text-sm transition min-h-[44px]' : 'bg-pink-500 hover:bg-pink-600 text-white font-medium px-5 py-2.5 rounded-xl text-sm transition min-h-[44px]';
      btn.onclick = () => { closeModal(); if (typeof onConfirm === 'function') onConfirm(); };
      openModalBackdrop();
    }
    function closeModal() {
      const backdrop = document.getElementById('modal-backdrop');
      const box = document.getElementById('modal-box');
      if (!backdrop || !box) return;
      backdrop.classList.add('opacity-0');
      box.classList.add('scale-95');
      closingModal = setTimeout(() => { backdrop.classList.add('hidden'); }, 200);
    }
    let closingModal = 0; // v6.80: нове вікно одразу після «Підтвердити» зникало через 0,2 с

    function updateCategoryLimit(cat, val) {
      if (!state.settings.categoryLimits) state.settings.categoryLimits = {};
      const num = parseFloat(val);
      if (isNaN(num) || num <= 0) delete state.settings.categoryLimits[cat];
      else state.settings.categoryLimits[cat] = num;
      saveToCloud(); renderCategoryLimitsEditor(); renderDashboardLimits();
    }

    function renderCategoryLimitsEditor() {
      const container = document.getElementById('category-limits-editor');
      if (!container) return;
      const cats = getCategories(), limits = state.settings.categoryLimits || {}, curr = getCurrency();
      container.innerHTML = cats.map(cat => `
        <div class="p-3 rounded-xl border bg-slate-50 dark:bg-slate-900/50 space-y-1.5">
          <div class="flex items-center justify-between gap-2"><b class="text-xs font-semibold text-slate-700 dark:text-slate-300 min-w-0 break-words">${esc(cat)}</b>${catPencil('shared', cat)}</div>
          <div class="flex items-center gap-2">
            <input type="number" min="0" value="${limits[cat] || ''}" placeholder="Без ліміту" aria-label="Ліміт: ${esc(cat)}"
              data-cat-limit="${esc(cat)}"
              class="w-full p-2.5 rounded-lg border bg-white dark:bg-slate-900 text-xs">
            <span class="text-xs text-slate-500">${curr}</span>
          </div>
          ${limits[cat] > 0 && typeof limitKindChip === 'function' ? limitKindChip('shared', cat) : ''}
        </div>
      `).join('') + `
        <div class="p-3 rounded-xl border bg-slate-50 dark:bg-slate-900/50 space-y-1.5" data-fold="0">
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300" for="buffer-limit">Непередбачене (усе без ліміту)</label>
          <div class="flex items-center gap-2">
            <input id="buffer-limit" type="number" min="0" value="${state.settings.bufferLimit || ''}" placeholder="Без ліміту" onchange="updateBufferLimit(this.value)" class="w-full p-2.5 rounded-lg border bg-white dark:bg-slate-900 text-xs">
            <span class="text-xs text-slate-500">${curr}</span>
          </div>
          <p class="text-xs text-slate-500">Покупки в категоріях без ліміту й перевитрата лімітів.</p>
        </div>`;
    }



    // v6.30: куди пішли гроші поза лімітами — категорії без ліміту, перевищення лімітів, відкладене в цілі, особисте зі спільної картки
    // v6.33: те саме для будь-якого місяця — ліміти, спільні витрати, особисте; unplanned — без відкладеного (для буфера й підсумку)
    function outsideLimits() { return outsideOf(curLimits('shared').lim, filterByPeriod(state.expenses || []), filterByPeriod(state.personalExpenses || [])); }
    // v6.33: буфер «Непередбачене» — ліміт на все без ліміту й перевитрату (без відкладеного в цілі)
    // v6.70: ліміти поточного місяця з перекиданнями (calc.js limitsFor); для «Моє» зі «Своїм періодом» — його дати й кількість місяців
    function limitRangeOf(scope) {
      const pr = scope !== 'shared' && typeof personalRangeOf === 'function' ? personalRangeOf(scope) : null;
      if (pr) return { from: pr.from, to: pr.to || '9999-12-31', mul: Math.max(1, Math.round((parseLocalDate(pr.to || getTodayString()) - parseLocalDate(pr.from)) / 86400000 / 30.44)) };
      const p = getPeriodRange(); return { from: toLocalISO(p.start), to: toLocalISO(p.end), mul: 1 };
    }
    function curLimits(scope) { const r = limitRangeOf(scope); return Object.assign(limitsFor(state, scope, r.from, r.to, r.mul), { from: r.from, to: r.to, mul: r.mul }); }
    function bufferInfo() {
      // v6.70: + перекинуте на «Інші витрати»; v6.71.1: лише коли «Непередбачене» задано в налаштуваннях — інакше 1 ₴, перекинутий туди,
      // створював буфер, на який лягали всі витрати без ліміту («0 ₴, понад ліміт на 22 029 ₴»)
      const L = curLimits('shared'), lim = L.otherBase > 0 ? L.other : 0;
      if (!(lim > 0)) return null;
      const used = outsideLimits().unplanned;
      return { lim, used, left: Math.round((lim - used) * 100) / 100 };
    }
    function updateBufferLimit(val) {
      const num = parseFloat(val);
      if (isNaN(num) || num <= 0) delete state.settings.bufferLimit; else state.settings.bufferLimit = num;
      saveToCloud(); renderAll();
    }

    function renderDashboardLimits() {
      const container = document.getElementById('dashboard-limits-container');
      if (!container) return;
      const cats = getCategories(), limits = curLimits('shared').lim, periodExpenses = filterByPeriod(state.expenses), curr = getCurrency();
      const spentMap = limitSpentMap(periodExpenses);
      const activeCats = cats.filter(c => limits[c] && limits[c] > 0);

      if (!activeCats.length) {
        container.innerHTML = `<p class="text-xs text-slate-400 py-2">Ліміти на категорії ще не встановлено.</p>`;
        return;
      }

      container.innerHTML = activeCats.map(cat => {
        const limit = Math.round(limits[cat] * (currentPeriod.type === 'week' ? 12 / 52 : 1)), spent = Math.round((spentMap[cat] || 0) * 100) / 100, pct = Math.min(100, Math.round((spent / limit) * 100));
        // v6.29: ті самі пороги й слова, що в цінниках на головній (мало — лишилось ≤ 20%)
        const left = limit - spent;
        let barColor = 'bg-emerald-500', badgeBg = 'bg-emerald-100 text-emerald-800', statusText = 'Є запас';
        if (left < 0) { barColor = 'bg-rose-500'; badgeBg = 'bg-rose-100 text-rose-800'; statusText = 'Понад ліміт'; }
        else if (left === 0) { statusText = 'Рівно в ліміт'; } // v6.68: напр. оренда, сплачена повністю — не тривога
        else if (left / limit <= 0.2) { barColor = 'bg-amber-500'; badgeBg = 'bg-amber-100 text-amber-800'; statusText = 'Мало лишилось'; }
        return `
          <div class="space-y-1.5 p-3 rounded-xl border bg-slate-50 dark:bg-slate-900/40">
            <div class="flex justify-between items-center text-xs">
              <span class="font-bold">${esc(cat)}</span>
              <div class="flex items-center gap-2">
                <span class="text-slate-500">${left > 0 ? 'лишилось ' + fmtMoney(left) + ' з ' + fmtMoney(limit) : 'витрачено ' + fmtMoney(spent) + ' з ' + fmtMoney(limit)}</span>
                <span class="px-2 py-0.5 rounded-md font-semibold ${badgeBg}">${statusText}</span>
              </div>
            </div>
            <div class="w-full bg-slate-200 dark:bg-slate-700 h-2.5 rounded-full overflow-hidden">
              <div class="${barColor} h-full rounded-full transition-all duration-500" style="width: ${pct}%"></div>
            </div>
          </div>
        `;
      }).join('');
    }

    function deleteFixedExpense(id) {
      state.fixedExpenses = (state.fixedExpenses || []).filter(x => x.id !== id);
      saveToCloud(); renderAll(); renderFixedExpenses();
    }

    function updateFormOptions() {
      const p1 = getPartner1Name(), p2 = getPartner2Name(), p1Avatar = getPartner1Avatar(), p2Avatar = getPartner2Avatar();
      const curr = getCurrency(), categories = getCategories(), defSplit = state.settings.defaultSplit || '50-50';

      const incPartnerSel = document.getElementById('income-partner');
      if (incPartnerSel) {
        const curVal = incPartnerSel.value;
        incPartnerSel.innerHTML = `<option value="${p1}">${p1Avatar} ${p1}</option><option value="${p2}">${p2Avatar} ${p2}</option>`;
        incPartnerSel.value = (curVal === p1 || curVal === p2) ? curVal : p1;
      }

      const expPayerSel = document.getElementById('exp-payer');
      if (expPayerSel) {
        const curVal = expPayerSel.value;
        expPayerSel.innerHTML = `<option value="${p1}">${p1Avatar} ${p1}</option><option value="${p2}">${p2Avatar} ${p2}</option><option value="Спільно">Спільно</option>`;
        expPayerSel.value = (curVal === p1 || curVal === p2 || curVal === 'Спільно') ? curVal : p1;
      }

      const expSplitSel = document.getElementById('exp-split');
      if (expSplitSel) {
        const curVal = expSplitSel.value || defSplit;
        expSplitSel.innerHTML = `<option value="50-50">50 / 50 (Порівну)</option><option value="proportional">Пропорційно доходу</option><option value="100-p1">100% ${p1}</option><option value="100-p2">100% ${p2}</option>`;
        expSplitSel.value = curVal;
      }

      const expCatSel = document.getElementById('exp-category');
      if (expCatSel) {
        const curVal = expCatSel.value;
        expCatSel.innerHTML = categories.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
        expCatSel.value = categories.includes(curVal) ? curVal : (categories[0] || '');
      }

      const fxCatSel = document.getElementById('fx-category');
      if (fxCatSel) {
        const curVal = fxCatSel.value;
        fxCatSel.innerHTML = categories.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
        fxCatSel.value = categories.includes(curVal) ? curVal : (categories[0] || '');
      }

      document.querySelectorAll('.currency-symbol').forEach(el => { el.innerText = curr; });
      updateFixedPayerOptions();
      updateSettingsPreviews();
    }

    function deleteIncome(id) { state.incomes = state.incomes.filter(i => i.id !== id); saveToCloud(); renderAll(); }

    function deleteExpense(id) { state.expenses = state.expenses.filter(e => e.id !== id); unmarkPaid(id); saveToCloud(); renderAll(); }
