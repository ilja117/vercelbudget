/* UsBudget — «Моє», особисті сторінки партнерів (v6.45.8, крок 5h розділення; раніше трьома шматками в головному скрипті index.html):
   особисті категорії, ліміти, цілі, регулярні (addPersonalCategory … deletePersonalFixed), доходи й витрати (addPersonalIncome, addPersonalExpense, deletePersonal),
   діаграма (PALETTE, renderPersonalChart), сторінка партнера (renderPersonalBase), особистий бюджет (filterPersonal, personalCarryOf, personalOf).
   Стоїть на місці третього шматка (після js/debts.js); перші два — лише оголошення, їх до завантаження ніхто не викликає. PIN-замок лишився в головному. Відступи як в index.html. */
    function addPersonalCategory(k, e) {
      e.preventDefault();
      const input = document.getElementById(`pp-${k}-new-cat`);
      const val = input.value.trim();
      if (!val || val in {}) return;
      if (!state.personalCategories) state.personalCategories = { p1: [], p2: [] };
      if (!state.personalCategories[k]) state.personalCategories[k] = [];
      if (state.personalCategories[k].includes(val)) { showModal('Увага', 'Категорія вже існує!'); return; }
      state.personalCategories[k].push(val);
      saveToCloud(); input.value = '';
      renderPersonalTabs();
    }

    function deletePersonalCategory(k, catName) {
      if (!state.personalCategories || !state.personalCategories[k]) return;
      state.personalCategories[k] = state.personalCategories[k].filter(c => c !== catName);
      dropGhostLimits(state); // v6.80: ліміт іде разом із категорією
      saveToCloud(); renderAll();
    }

    function updatePersonalCategoryLimit(k, cat, val) {
      if (!state.personalCategoryLimits) state.personalCategoryLimits = { p1: {}, p2: {} };
      if (!state.personalCategoryLimits[k]) state.personalCategoryLimits[k] = {};
      const num = parseFloat(val);
      if (isNaN(num) || num <= 0) delete state.personalCategoryLimits[k][cat];
      else state.personalCategoryLimits[k][cat] = num;
      saveToCloud(); renderPersonalTabs();
    }

    function addPersonalGoal(k, e) {
      e.preventDefault();
      const title = document.getElementById(`pp-${k}-goal-title`).value.trim();
      const target = parseFloat(document.getElementById(`pp-${k}-goal-target`).value) || 0;
      state.goals.push({ id: 'pgoal_' + Date.now(), title, target, current: 0, scope: k, deadline: '', history: [] });
      saveToCloud(); renderPersonalTabs();
      e.target.reset();
    }

    function depositToPersonalGoal(k, goalId, amount, date) {
      const g = state.goals.find(x => x.id === goalId && x.scope === k);
      if (!g) return;
      const add = Math.min(amount, Math.max(0, g.target - g.current));
      if (add <= 0) { showModal('Увага', 'Ціль уже досягнута.'); return 0; }
      const id = 'pexp_goal_' + Date.now(), day = date || getTodayString();
      g.current += add;
      (g.history = g.history || []).push({ date: day, partner: k, amount: add, src: id });
      (state.personalExpenses = state.personalExpenses || []).push({ id, owner: k, date: day, title: 'Внесок до цілі: ' + g.title, amount: add, category: 'Скарбничка', kind: 'savings' });
      saveToCloud(); renderAll();
      return add;
    }

    function deletePersonalGoal(k, goalId) {
      state.goals = state.goals.filter(x => !(x.id === goalId && x.scope === k));
      saveToCloud(); renderPersonalTabs();
    }

    function transferFreeBalanceToGoal(k, goalId) {
      const d = personalOf(k);
      // v6.29: не більше, ніж вільно зараз — гроші минулого місяця вже перенесені в поточний
      const off = currentPeriod.offset;
      currentPeriod.offset = 0; const nowTotal = personalOf(k).total; currentPeriod.offset = off;
      const free = Math.min(d.left, d.total, nowTotal);
      if (free < 1) { showModal('Нічого відкладати', 'Вільного залишку за цей період немає.'); return; }
      // v6.29: запис — у вибраному періоді (залишок рахувався саме за нього), а не сьогоднішньою датою
      const added = depositToPersonalGoal(k, goalId, Math.floor(free), personalRangeOf(k) ? getTodayString() : dateInPeriod());
      const g = (state.goals || []).find(x => x.id === goalId);
      if (added > 0) showModal('Відкладено', `${fmtMoney(added)} відкладено в ціль «${g ? g.title : ''}». «Вільний залишок» зменшився на цю суму.`);
    }

    function markPersonalFixedPaid(k, fxId) {
      const { periodKey } = getPeriodRange();
      const list = state.personalFixed[k] || [];
      const fx = list.find(x => x.id === fxId);
      if (!fx) return;
      if (!fx.paidPeriods) fx.paidPeriods = [];
      if (fx.paidPeriods.includes(periodKey)) {
        showConfirmModal('Скасувати оплату?', `Платіж «${fx.title}» за цей період буде прибрано з витрат.`, () => {
          const fx = (state.personalFixed[k] || []).find(x => x.id === fxId); if (!fx) return; // живий запис (v6.80)
          fx.paidPeriods = fx.paidPeriods.filter(p => p !== periodKey);
          state.personalExpenses = (state.personalExpenses || []).filter(e => e.id !== 'pexp_fx_' + fxId + '_' + periodKey);
          saveToCloud(); renderAll();
        }, 'Скасувати оплату', true);
        return;
      }
      fx.paidPeriods.push(periodKey);

      state.personalExpenses = state.personalExpenses || [];
      state.personalExpenses.push({
        id: 'pexp_fx_' + fxId + '_' + periodKey,
        owner: k, date: dateInPeriod(), title: fx.title + ' (передплата)',
        amount: fx.amount,
        category: 'Передплати'
      });
      saveToCloud(); renderPersonalTabs(); renderAll();
      showModal('Успіх', `Платіж ${fx.title} списано у витрати!`);
    }

    function deletePersonalFixed(k, fxId) {
      if (!state.personalFixed || !state.personalFixed[k]) return;
      state.personalFixed[k] = state.personalFixed[k].filter(x => x.id !== fxId);
      saveToCloud(); renderPersonalTabs();
    }

    function addPersonalIncome(k, e) {
      e.preventDefault();
      const amt = formAmount(document.getElementById(`pp-${k}-inc-amount`).value);
      if (!amt) return;
      state.personalIncomes = state.personalIncomes || [];
      state.personalIncomes.push({
        id: Date.now().toString(), owner: k,
        date: document.getElementById(`pp-${k}-inc-date`).value || getTodayString(),
        source: document.getElementById(`pp-${k}-inc-source`).value.trim(),
        amount: amt
      });
      saveToCloud(); renderAll(); e.target.reset();
      document.getElementById(`pp-${k}-inc-date`).value = getTodayString();
    }

    function addPersonalExpense(k, e) {
      e.preventDefault();
      const amt = formAmount(document.getElementById(`pp-${k}-exp-amount`).value);
      if (!amt) return;
      state.personalExpenses = state.personalExpenses || [];
      state.personalExpenses.push({
        id: Date.now().toString(), owner: k,
        date: document.getElementById(`pp-${k}-exp-date`).value || getTodayString(),
        title: document.getElementById(`pp-${k}-exp-title`).value.trim(),
        amount: amt,
        category: document.getElementById(`pp-${k}-exp-cat`).value
      });
      saveToCloud(); renderAll();
      const cat = document.getElementById(`pp-${k}-exp-cat`).value;
      e.target.reset();
      document.getElementById(`pp-${k}-exp-date`).value = getTodayString();
      document.getElementById(`pp-${k}-exp-cat`).value = cat;
    }

    function deletePersonal(kind, id) { goalBack(state[kind].find(x => x.id === id)); state[kind] = state[kind].filter(x => x.id !== id); unmarkPaid(id); saveToCloud(); renderAll(); }

    let PALETTE = usbChartColors();

    function renderPersonalChart(k, entries) {
      const canvas = document.getElementById(`pp-${k}-chart`);
      if (!canvas || canvas.offsetParent === null) return;
      if (typeof Chart === 'undefined') { loadChart(); return; }
      if (personalCharts[k]) personalCharts[k].destroy();
      const isDark = document.documentElement.classList.contains('dark');
      const curr = getCurrency(), has = entries.length > 0, total = entries.reduce((s, e) => s + e[1], 0);

      personalCharts[k] = new Chart(canvas.getContext('2d'), {
        type: 'doughnut',
        data: {
          labels: has ? entries.map(e => e[0]) : ['Без витрат'],
          datasets: [{ data: has ? entries.map(e => e[1]) : [1], backgroundColor: has ? PALETTE : [isDark ? '#334155' : '#e2e8f0'], borderWidth: 0 }]
        },
        options: {
          responsive: true, maintainAspectRatio: false, cutout: '62%',
          plugins: {
            legend: { position: 'bottom', labels: { color: isDark ? '#94a3b8' : '#64748b', font: { family: 'Plus Jakarta Sans', size: 11 } } },
            tooltip: { enabled: has, callbacks: { label: c => ` ${c.label}: ${Math.round(c.parsed).toLocaleString(APP_LOCALE)}\u00a0${curr} (${Math.round(c.parsed / total * 100)}%)` } }
          }
        }
      });
    }

    function renderPersonalBase() {
      PALETTE = usbChartColors();
      const curr = getCurrency();
      const f = n => Math.round(n).toLocaleString(APP_LOCALE) + '\u00a0' + curr;
      // v6.58: у вузьких плитках від 10 000 — коротко («12,4 тис. ₴»), точна сума — у підказці
      const fs = n => Math.abs(n) < 10000 ? f(n) : new Intl.NumberFormat(APP_LOCALE, { notation: 'compact', maximumFractionDigits: 1 }).format(n) + '\u00a0' + curr;
      const ft = n => `title="${f(n)}"`;
      const periodExpenses = filterByPeriod(state.expenses);
      const { periodKey } = getPeriodRange();
      const rowCls = 'border-b border-slate-100 dark:border-slate-800/60';
      const emptyExp = '<p class="text-center text-slate-500 text-xs py-4">Витрат за цей період немає. Додати: «+» → «Для мене».</p>';
      const emptyInc = '<p class="text-center text-slate-500 text-xs py-4">Доходів за цей період немає. Додати: «+» → «Дохід».</p>';

      ['p1', 'p2'].forEach(k => {
        const head = document.getElementById(`pp-${k}-head`);
        if (!head) return;
        const isP1 = k === 'p1';
        const name = esc(isP1 ? getPartner1Name() : getPartner2Name());
        const avatar = isP1 ? getPartner1Avatar() : getPartner2Avatar();
        const color = isP1 ? getPartner1Color() : getPartner2Color();
        const d = personalOf(k);

        const tabBtn = document.getElementById('btn-' + k);
        if (tabBtn) tabBtn.innerHTML = `<span>${avatar}</span> ${name}`;
        renderLockBox(k);
        if (isLocked(k)) { const t = document.getElementById(`pp-${k}-lock-title`); if (t) t.innerText = `${avatar} ${isP1 ? getPartner1Name() : getPartner2Name()}: розділ заблоковано`; return; }

        head.innerHTML = `
          <div class="flex items-center gap-3.5">
            <div class="w-9 h-9 rounded-xl flex items-center justify-center text-lg shrink-0" style="background:${color};color:${onColor(color)};font-family:Rubik,sans-serif;font-weight:800">${avatarInner(isP1 ? 'p1' : 'p2', 20)}</div>
            <div>
              <div class="flex items-center gap-2 flex-wrap">
                <h2 class="text-base sm:text-xl font-bold text-slate-900 dark:text-white">${name}</h2>

              </div>
            </div>
          </div>
          <div class="flex items-center gap-2 shrink-0 flex-wrap">

            ${pinOf(k) ? `<button onclick="lockPartner('${k}')" class="px-3 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-700/60 transition">🔒 Заблокувати</button>` : ''}
            <button type="button" onclick="togglePersonalSetup('${k}')" aria-expanded="${!!ppSetupOpen[k]}" aria-controls="pp-${k}-setup" class="px-3 py-2 rounded-xl text-xs font-semibold border min-h-[40px]">${ppSetupOpen[k] ? 'Готово' : 'Налаштування'}</button>
          </div>
        `;
        const pinBox = document.getElementById(`pp-${k}-pinbox`);
        if (pinBox) pinBox.innerHTML = `<div><div class="text-sm font-semibold">PIN-захист</div><div class="text-xs text-slate-500">${pinOf(k) ? 'Увімкнено: вкладку можна заблокувати кнопкою вгорі.' : 'Не встановлено: вкладку бачить кожен, хто відкрив застосунок.'}</div></div>
          <button type="button" onclick="switchTab('settings')" class="px-3 py-2 rounded-xl text-xs font-semibold border min-h-[40px] shrink-0">${pinOf(k) ? 'Змінити' : 'Встановити'}</button>`;

        const rangeBox = document.getElementById(`pp-${k}-range`);
        if (rangeBox) {
          const rr = Object.assign({ on: false, from: '', to: '' }, ((state.settings || {}).personalRange || {})[k] || {});
          applyPersonalSetup(k, rr.on);
          const okR = personalRangeOf(k), bad = rr.on && rr.from && rr.to && rr.to < rr.from;
          const dt = iso => parseLocalDate(iso).toLocaleDateString(APP_LOCALE, { day: 'numeric', month: 'short', year: 'numeric' });
          const dInp = 'w-full p-3 sm:p-2.5 rounded-xl border bg-slate-50 dark:bg-slate-900 text-sm';
          rangeBox.innerHTML = `
            <div class="flex items-center justify-between gap-4">
              <div><div class="text-sm font-semibold">Свій період</div><div class="text-xs text-slate-500">Рахувати особистий бюджет з дати й до дати, а не за календарний місяць</div></div>
              <label class="g-switch"><input type="checkbox" aria-label="Свій період" ${rr.on ? 'checked' : ''} onchange="setPersonalRange('${k}', 'on', this.checked)"><span></span></label>
            </div>
            ${rr.on ? `
              <div class="grid grid-cols-2 gap-3 mt-3">
                <div><label class="block text-xs font-medium mb-1.5 text-slate-600 dark:text-slate-300">З</label><input type="date" value="${esc(rr.from)}" onchange="setPersonalRange('${k}', 'from', this.value)" class="${dInp}"></div>
                <div><label class="block text-xs font-medium mb-1.5 text-slate-600 dark:text-slate-300">До</label><input type="date" value="${esc(rr.to)}" onchange="setPersonalRange('${k}', 'to', this.value)" class="${dInp}"></div>
              </div>
              <p class="text-xs mt-2 ${okR ? 'text-slate-500' : 'text-rose-600 font-semibold'}">${okR
                ? (okR.to ? `Рахується з ${dt(okR.from)} до ${dt(okR.to)} включно.` : `Рахується з ${dt(okR.from)} без кінцевої дати.`) + ' Перемикач місяців на цю вкладку не діє.'
                : bad ? 'Дата «до» раніша за «з». Поки рахується вибраний місяць.' : 'Вкажіть дату «з». Поки рахується вибраний місяць.'}</p>` : ''}`;
        }

        const kpi = (label, val, sub, cls = 'text-slate-900 dark:text-white') => `
          <div class="bg-white dark:bg-slate-800/80 p-4 sm:p-5 rounded-2xl border shadow-xs">
            <div class="text-slate-500 text-xs font-medium">${label}</div>
            <h3 class="text-lg sm:text-2xl font-bold mt-1.5 sm:mt-2 ${cls}">${val}</h3>
            <p class="text-xs text-slate-500 mt-1">${sub}</p>
          </div>`;
        const rate = d.income > 0 ? Math.round(d.left / d.income * 100) : 0;
        document.getElementById(`pp-${k}-kpi`).innerHTML = `
          <div class="g-hero" style="grid-column:1/-1">
            <div class="g-hero-label">Вільний залишок</div>
            <div class="g-num ${d.total < 0 ? 'text-rose-600' : ''}" style="font-size:48px;line-height:1.05;margin-top:4px">${f(d.total)}</div>
            <!-- v6.48: «Цей місяць / З минулих» і пояснення — js/addons/ledger.js -->
            ${d.saved ? `<p class="g-hero-sub">відкладено ${f(d.saved)}</p>` : ''}
            ${personalAnchorHtml(k)}
          </div>
          <div class="g-pstats" style="grid-column:1/-1">
            <div><span>Дохід</span><b class="g-num" ${ft(d.income)}>${fs(d.income)}</b></div>
            <div><span>У спільне</span><b class="g-num" ${ft(d.toShared)}>${fs(d.toShared)}</b></div>
            <div><span>Витрачено</span><b class="g-num" ${ft(d.spentOwn)}>${fs(d.spentOwn)}</b>${d.fromCard > 0 ? `<small>+ ${f(d.fromCard)} з картки</small>` : ''}</div>
          </div>`;

        const pGoals = state.goals.filter(g => g.scope === k);
        const goalsContainer = document.getElementById(`pp-${k}-goals-list`);
        if (goalsContainer) {
          goalsContainer.innerHTML = pGoals.length ? pGoals.map(g => {
            const pct = g.target > 0 ? Math.min(100, Math.round((g.current / g.target) * 100)) : 0;
            return `
              <div class="p-3 rounded-xl border bg-slate-50 dark:bg-slate-900/40 space-y-2">
                <div class="flex justify-between items-center text-xs">
                  <span class="font-bold flex items-center gap-2 min-w-0">${goalJar(pct, 36)}<span>${esc(g.title)}</span></span>
                  <div class="flex items-center gap-2">
                    <span class="text-slate-500">${g.current.toLocaleString(APP_LOCALE)} / ${g.target.toLocaleString(APP_LOCALE)}\u00a0${curr} (${pct}%)${g.deadline ? ' · до ' + g.deadline : ''}</span>
                    <button onclick="openEdit('goal', '${g.id}')" class="g-goal-edit" aria-label="Редагувати ціль">${ICON('pencil', 18)}</button>
                  </div>
                </div>
                <div class="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                  <div class="bg-pink-500 h-full rounded-full transition-all duration-500" style="width: ${pct}%"></div>
                </div>
                ${goalPlanHtml(g)}<div class="flex justify-end gap-2 text-[11px]">
                  <button type="button" data-gpay="${g.id}" class="px-3 py-2 min-h-[44px] rounded-xl bg-pink-500 text-white text-xs font-semibold">Поповнити</button>
                  <button onclick="transferFreeBalanceToGoal('${k}', '${g.id}')" class="px-3 py-2 min-h-[44px] rounded-xl bg-white dark:bg-slate-800 border text-slate-700 dark:text-slate-300 text-xs font-semibold">Відкласти залишок</button>
                </div>${goalHistoryHtml(g)}
              </div>
            `;
          }).join('') : emptyNote('Цілей ще немає. Додайте першу вище — наприклад, «Відпустка» на 30 000 ₴.');
        }

        const pFixed = (state.personalFixed && state.personalFixed[k]) || [];
        const fixedContainer = document.getElementById(`pp-${k}-fixed-list`);
        if (fixedContainer) {
          fixedContainer.innerHTML = pFixed.length ? pFixed.map(fx => {
            const isPaid = (fx.paidPeriods || []).includes(periodKey);
            return `
              <div class="p-2.5 rounded-xl border bg-slate-50 dark:bg-slate-900/40 flex justify-between items-center text-xs">
                <div>
                  <span class="font-bold block">${esc(fx.title)}</span>
                  <span class="text-slate-400">${fx.amount.toLocaleString(APP_LOCALE)}\u00a0${curr}</span>
                </div>
                <div class="flex items-center gap-2">
                  <button onclick="markPersonalFixedPaid('${k}', '${fx.id}')" class="px-3 py-1.5 rounded-lg font-semibold transition ${isPaid ? 'bg-emerald-100 text-emerald-800' : 'bg-pink-500 text-white'}">
                    ${isPaid ? '✅ Сплачено' : '💳 Сплатити'}
                  </button>
                  <button onclick="openEdit('pfixed', '${fx.id}', '${k}')" class="text-xs p-1" aria-label="Редагувати">✏️</button><button onclick="deletePersonalFixed('${k}', '${fx.id}')" class="text-rose-500">✕</button>
                </div>
              </div>
            `;
          }).join('') : emptyNote('Передплат ще немає. Додайте, наприклад, Spotify за 150 ₴ — і вона врахується в «Можна витратити на себе».');
        }

        const pCats = (state.personalCategories && state.personalCategories[k]) || ['Хобі', 'Догляд'];
        const pLimits = (state.personalCategoryLimits && state.personalCategoryLimits[k]) || {};
        const pEff = curLimits(k).lim; // v6.70: ліміт цього періоду з перекиданнями
        const pExpByCat = limitSpentMap(d.pe);

        // Ліміти місячні: для свого періоду множимо на кількість повних місяців у ньому (щонайменше 1)
        const pr = personalRangeOf(k);
        const limMul = pr ? Math.max(1, Math.round((parseLocalDate(pr.to || getTodayString()) - parseLocalDate(pr.from)) / 86400000 / 30.44)) : (currentPeriod.type === 'week' ? 12 / 52 : 1);
        const pCatLimitsBox = document.getElementById(`pp-${k}-categories-limits`);
        // v6.60: поділка «на сьогодні» — яка частка періоду минула (лише коли сьогодні в періоді)
        const paceOf = (() => {
          const t = getTodayString(), a = pr ? pr.from : toLocalISO(getPeriodRange().start), b = pr ? (pr.to || '') : toLocalISO(getPeriodRange().end);
          if (!b || t < a || t > b) return null;
          return (daysFromTo(a, t) + 1) / (daysFromTo(a, b) + 1);
        })();
        if (pCatLimitsBox) {
          pCatLimitsBox.innerHTML = pCats.map(cat => {
            const lim = pLimits[cat] || 0, limP = lim > 0 ? (pEff[cat] != null ? pEff[cat] : Math.round(lim * limMul)) : 0;
            const spent = pExpByCat[cat] || 0;
            const pct = limP > 0 ? Math.min(100, Math.round((spent / limP) * 100)) : 0;
            return `
              <div class="p-3 rounded-xl border bg-slate-50 dark:bg-slate-900/40 space-y-1.5">
                <div class="flex justify-between items-center text-xs">
                  <span class="font-semibold text-slate-700 dark:text-slate-300 flex-1 min-w-0 break-words">${esc(cat)}</span>
                  ${catPencil(k, cat)}
                  <button type="button" data-cat-del="${esc(cat)}" data-cat-scope="${k}" class="text-slate-400 hover:text-rose-500 text-xs min-w-[32px] min-h-[32px]" aria-label="Видалити категорію ${esc(cat)}">✕</button>
                </div>
                <div class="flex items-center gap-1.5">
                  <input type="number" min="0" value="${lim || ''}" placeholder="Ліміт ${curr}" aria-label="Ліміт на місяць: ${esc(cat)}"
                    data-cat-limit="${esc(cat)}" data-cat-scope="${k}"
                    class="w-full p-2 rounded-lg border bg-white dark:bg-slate-900 text-xs">
                </div>
                ${lim > 0 ? `
                  <div class="relative w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                    <div class="${spent >= limP ? 'bg-rose-500' : limP - spent <= limP * 0.2 ? 'bg-amber-500' : 'bg-emerald-500'} h-full transition-all" style="width: ${pct}%"></div>
                    ${paceOf != null ? `<i aria-hidden="true" style="position:absolute;top:0;bottom:0;left:calc(${Math.round(paceOf * 100)}% - 1px);width:2px;background:var(--g-ink,#111);opacity:.7"></i>` : ''}
                  </div>
                  <div class="text-xs text-slate-500 text-right">${spent > limP ? 'понад ліміт на ' + fmtMoney(spent - limP) : spent === limP ? 'рівно в ліміт' : 'лишилось ' + fmtMoney(limP - spent) + ' з ' + fmtMoney(limP)}</div>
                  ${paceOf != null && spent < limP && spent > limP * paceOf + 1 ? `<div class="text-xs text-amber-700 dark:text-amber-400 text-right">швидше за план: на сьогодні ${fmtMoney(Math.round(limP * paceOf))}</div>` : ''}
                  <div class="flex items-center justify-between gap-2 flex-wrap">${typeof limitKindChip === 'function' ? limitKindChip(k, cat) : ''}<button type="button" class="g-chip-btn" data-lim="${esc(cat)}" data-lim-scope="${k}">Деталі й перекинути</button></div>
                ` : ''}
              </div>
            `;
          }).join('');
        }

        const sel = document.getElementById(`pp-${k}-exp-cat`);
        if (sel) {
          const cur = sel.value;
          const allCats = Array.from(new Set([...getCategories(), ...pCats, 'Передплати']));
          sel.innerHTML = allCats.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
          if (allCats.includes(cur)) sel.value = cur;
        }

        const sharedRows = d.mode === 'integrated' ? d.shared.map(i => `<tr class="${rowCls}"><td class="py-3 text-xs text-slate-500">${dayLabel(i.date) || '—'}</td><td class="py-3">${esc(i.source)} <span class="text-[10px] text-slate-400">спільний</span></td><td class="py-3 font-semibold text-emerald-600">+${i.amount.toLocaleString(APP_LOCALE)}\u00a0${curr}</td><td></td></tr>`) : [];
        const ownRows = d.pi.map(i => `<tr class="${rowCls}"><td class="py-3 text-xs text-slate-500">${dayLabel(i.date) || '—'}</td><td class="py-3">${esc(i.source)}</td><td class="py-3 font-semibold text-emerald-600">+${i.amount.toLocaleString(APP_LOCALE)}\u00a0${curr}</td><td class="text-right"><button onclick="openEdit('pincome', '${i.id}', '${k}')" class="text-pink-600 text-xs font-medium inline-block py-2 px-2 -mr-2">Редагувати</button></td></tr>`);
        const allInc = sharedRows.concat(ownRows);

        document.getElementById(`pp-${k}-inc-body`).innerHTML = allInc.length ? allInc.join('') : emptyInc;
        document.getElementById(`pp-${k}-inc-mob`).innerHTML = allInc.length ? (d.mode === 'integrated' ? d.shared.map(i => `<div class="p-3 rounded-xl border bg-slate-50 dark:bg-slate-900/40 flex justify-between items-center text-xs"><div><span class="font-bold block">${esc(i.source)}</span><span class="text-xs text-slate-400">${dayLabel(i.date)} (спільний)</span></div><span class="font-bold text-emerald-600">+${i.amount.toLocaleString(APP_LOCALE)}\u00a0${curr}</span></div>`).join('') : '') + d.pi.map(i => `<div class="p-3 rounded-xl border bg-slate-50 dark:bg-slate-900/40 flex justify-between items-center text-xs cursor-pointer" role="button" tabindex="0" aria-label="Редагувати" onclick="openEdit('pincome', '${i.id}', '${k}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();this.click()}"><div><span class="font-bold block">${esc(i.source)}</span><span class="text-xs text-slate-400">${dayLabel(i.date)}</span></div><div class="text-right"><span class="font-bold text-emerald-600 whitespace-nowrap">+${i.amount.toLocaleString(APP_LOCALE)}\u00a0${curr} ›</span></div></div>`).join('') : emptyInc;

        const pe = applyListFilter(listFilters.pexp[k], d.pe);
        toolbarSummary('pexp:' + k, pe, d.pe, curr);
        const allExp = pe.map(x => `
          <tr class="${rowCls}">
            <td class="py-3 text-xs text-slate-500">${dayLabel(x.date) || '—'}</td>
            <td class="py-3 font-medium">${esc(x.title)}</td>
            <td class="py-3"><span class="px-2.5 py-1 rounded-lg text-xs bg-slate-100 dark:bg-slate-700">${esc(x.category)}</span></td>
            <td class="py-3 font-semibold text-rose-600">-${x.amount.toLocaleString(APP_LOCALE)}\u00a0${curr}</td>
            <td class="py-3 text-right"><button onclick="openEdit('pexpense', '${x.id}', '${k}')" class="text-pink-600 text-xs font-medium inline-block py-2 px-2 -mr-2">Редагувати</button></td>
          </tr>`);
        document.getElementById(`pp-${k}-exp-body`).innerHTML = allExp.length ? allExp.join('') : emptyExp;

        document.getElementById(`pp-${k}-exp-mob`).innerHTML = pe.length ? pe.map(x => `
          <div class="p-3 rounded-xl border bg-slate-50 dark:bg-slate-900/40 flex justify-between items-center text-xs cursor-pointer" role="button" tabindex="0" aria-label="Редагувати" onclick="openEdit('pexpense', '${x.id}', '${k}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();this.click()}">
            <div>
              <span class="px-2 py-0.5 rounded text-[10px] bg-slate-100 dark:bg-slate-700 font-semibold">${esc(x.category)}</span>
              <span class="font-bold block mt-1">${esc(x.title)}</span>
              <span class="text-xs text-slate-400">${dayLabel(x.date)}</span>
            </div>
            <div class="text-right">
              <span class="font-bold text-rose-600 whitespace-nowrap">-${x.amount.toLocaleString(APP_LOCALE)}\u00a0${curr} ›</span>
            </div>
          </div>
        `).join('') : emptyExp;

        const byCat = {}; d.pe.forEach(x => { byCat[x.category] = (byCat[x.category] || 0) + x.amount; });
        const entries = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
        const structCard = document.getElementById(`pp-${k}-struct`); if (structCard) structCard.hidden = !entries.length;
        renderPersonalChart(k, entries);
        document.getElementById(`pp-${k}-cats`).innerHTML = entries.length ? entries.map(([c, v], i) => {
          const pct = d.spent > 0 ? Math.round(v / d.spent * 100) : 0;
          return `<div><div class="flex justify-between text-xs mb-1"><span class="font-medium flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full" style="background:${PALETTE[i % PALETTE.length]}"></span>${esc(c)}</span><span class="text-slate-500">${f(v)} · ${pct}%</span></div><div class="h-2 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden"><div class="h-full rounded-full" style="width:${pct}%;background:${PALETTE[i % PALETTE.length]}"></div></div></div>`;
        }).join('') : '<p class="text-center text-slate-400 text-xs py-2">Додайте витрату за період</p>';
      });
    }

    // --- особистий бюджет: мій дохід − у спільне − витрачено − відкладено ---
    // Власний період особистого бюджету (з/до). Вимкнено або дати некоректні — рахується вибраний місяць, як у спільному
    function personalRangeOf(k) {
      const r = ((state.settings || {}).personalRange || {})[k];
      if (!r || !r.on || !r.from) return null;
      if (r.to && r.to < r.from) return null;
      return { from: r.from, to: r.to || '' };
    }
    function filterPersonal(k, items) {
      const r = personalRangeOf(k);
      if (!r) return filterByPeriod(items);
      return (items || []).filter(x => { const d = String(x.date || '').slice(0, 10); return !d || (d >= r.from && (!r.to || d <= r.to)); });
    }
    function setPersonalRange(k, field, value) {
      const s = state.settings = state.settings || {};
      const all = Object.assign({}, s.personalRange || {});
      const cur = Object.assign({ on: false, from: '', to: '' }, all[k] || {});
      if (field === 'on') {
        cur.on = !!value;
        if (cur.on && !cur.from) { const r = getPeriodRange(); cur.from = toLocalISO(r.start); cur.to = toLocalISO(r.end); }
      } else cur[field] = value || '';
      all[k] = cur;
      s.personalRange = all;
      saveToCloud(); renderAll();
    }

    // v6.27: «Звірити з карткою» у «Вільному залишку»
    const anchorOpen = {};
    function personalAnchorHtml(k) {
      const a = personalAnchorOf(k), cur = getCurrency(), dt = iso => parseLocalDate(iso).toLocaleDateString(APP_LOCALE, { day: 'numeric', month: 'short' });
      const line = a ? `<p class="g-hero-sub">Звірено з карткою ${dt(a.date)}: <b>${Math.round(a.amount).toLocaleString(APP_LOCALE)} ${cur}</b></p>` : '';
      // v6.50: посилання; ledger.js додає в цей рядок «Історія» і ставить його в кінець картки
      if (!anchorOpen[k]) return line + `<div class="g-hero-acts"><button type="button" class="g-chip-btn" title="Якщо число не збігається з банком — введіть суму з картки, і залишок вирівняється" onclick="togglePersonalAnchor('${k}')">Звірити з банком</button></div>`;
      const inp = 'p-2.5 rounded-xl border bg-white dark:bg-slate-900 text-sm', was = id => { const el = document.getElementById(id); return el ? el.value : null; };
      const vA = was('pa-amt-' + k) ?? (a ? a.amount : ''), vD = was('pa-date-' + k) || getTodayString();
      return line + `<div data-fold="0" style="margin-top:10px;display:grid;grid-template-columns:minmax(0,1fr);gap:8px;max-width:22rem">
          <label class="text-xs font-semibold">Скільки зараз на вашій картці?</label>
          <div style="display:flex;flex-wrap:wrap;gap:8px"><input id="pa-amt-${k}" type="number" inputmode="decimal" step="any" value="${esc(String(vA))}" placeholder="Сума з банку" class="${inp}" style="flex:1 1 8rem;min-width:0;font-size:16px">
          <input id="pa-date-${k}" type="date" value="${esc(vD)}" class="${inp}" style="flex:1 1 8rem;min-width:0;font-size:16px"></div>
          <p class="text-xs" style="opacity:.8">«Вільний залишок» стане цією сумою. Доходи й витрати не зміняться — різниця піде в «залишок з минулих місяців».</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="g-btn-sm" onclick="savePersonalAnchor('${k}')">Зберегти</button>
          <button type="button" class="g-btn-sm" style="background:transparent" onclick="togglePersonalAnchor('${k}')">Скасувати</button>
          ${a ? `<button type="button" class="g-btn-sm" style="background:transparent" onclick="savePersonalAnchor('${k}', true)">Прибрати звірку</button>` : ''}</div>
        </div>`;
    }
    function togglePersonalAnchor(k) { anchorOpen[k] = !anchorOpen[k]; renderAll(); }
    function savePersonalAnchor(k, remove) {
      const all = Object.assign({}, state.personalAnchor || {});
      if (remove) delete all[k];
      else {
        const raw = String((document.getElementById('pa-amt-' + k) || {}).value || '').replace(',', '.').trim(), n = Math.round(parseFloat(raw) * 100) / 100;
        const date = (document.getElementById('pa-date-' + k) || {}).value || getTodayString();
        if (raw === '' || !isFinite(n)) { showModal('Сума', 'Вкажіть суму, яка зараз на картці (можна 0 або з мінусом).'); return; }
        all[k] = { date, amount: n };
      }
      state.personalAnchor = all; anchorOpen[k] = false;
      saveToCloud(); renderAll();
    }

    // v6.26: залишок з минулих місяців (від «Облік з» до початку вибраного періоду) — переноситься в «Вільний залишок»
    // v6.27: звірка з карткою — state.personalAnchor[k] = {date, amount}: скільки було на картці людини в кінці дня date.
    // Тоді залишок на початок періоду = звірена сума ± записи між звіркою і початком періоду (доходи й витрати не змінюються)
    function personalAnchorOf(k) {
      const a = (state.personalAnchor || {})[k];
      return a && a.date && isFinite(Number(a.amount)) ? { date: a.date, amount: Number(a.amount) } : null;
    }
    function personalCarryOf(k) {
      const r = personalRangeOf(k), start = r ? r.from : toLocalISO(getPeriodRange().start), a = personalAnchorOf(k);
      if (a) {
        const leftOf = ok => personalOf(k, arr => (arr || []).filter(x => { const d = String(x.date || '').slice(0, 10); return d && ok(d); }), true).left;
        return a.amount + leftOf(d => d > a.date && d < start) - leftOf(d => d >= start && d <= a.date);
      }
      const m0 = (state.settings || {}).modelStart || '', ms = m0 ? monthFrom(monthKeyOf(m0)) : '';
      return personalOf(k, arr => (arr || []).filter(x => { const d = String(x.date || '').slice(0, 10); return d && d < start && d >= ms; }), true).left;
    }
    function personalOf(k, perFn, noCarry) {
      const per = perFn || (arr => filterPersonal(k, arr));
      const mine = arr => per((arr || []).filter(x => x.owner === k));
      const pi = mine(state.personalIncomes), pe = mine(state.personalExpenses);
      const contrib = sumBy(per((state.contributions || []).filter(c => c.from === k)), c => c.amount);
      const sharedPaid = sumBy(per(state.expenses.filter(e => e.payer === k)), e => e.amount);
      const tr = per((state.settlements || []).concat(v4Lent(state)));
      const transfers = sumBy(tr.filter(t => t.from === k), t => t.amount) - sumBy(tr.filter(t => t.to === k), t => t.amount);
      const income = sumBy(pi, x => x.amount);
      const spentOwn = sumBy(pe.filter(x => !x.fromCard && x.kind !== 'savings'), x => x.amount);
      const fromCard = sumBy(pe.filter(x => x.fromCard), x => x.amount);
      const saved = sumBy(pe.filter(x => !x.fromCard && x.kind === 'savings'), x => x.amount);
      const toShared = contrib + sharedPaid + transfers;
      const left = income - toShared - spentOwn - saved;
      const carry = noCarry ? 0 : Math.round(personalCarryOf(k) * 100) / 100, total = Math.round((left + carry) * 100) / 100;
      return { shared: [], pi, pe, extra: income, income, contrib, sharedPaid, toShared, share: toShared, spentOwn, spent: spentOwn, fromCard, saved, left, carry, total, mode: 'integrated' };
    }
