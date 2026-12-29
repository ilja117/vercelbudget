/* UsBudget — борги й спільна картка (v6.45.3, крок 5c розділення; раніше в головному скрипті index.html): історія повернень боргу (renderSettlementHistory),
   модель внесків і картки, баланс між партнерами (вкладка «Борги»). Стоїть одразу після js/records.js — модель виконується в тому самому порядку, що й раніше;
   історію повернень перенесено сюди з початку головного скрипта (лише оголошення, викликаються після завантаження). Відступи як в index.html. */
    // --- v4.3: підтверджені взаєморозрахунки ---

    const slotName = k => k === 'p1' ? getPartner1Name() : getPartner2Name();

    function deleteSettlement(id) { state.settlements = (state.settlements || []).filter(x => x.id !== id); saveToCloud(); renderAll(); }
    function renderSettlementHistory() {
      const box = document.getElementById('settlement-history');
      if (!box) return;
      const curr = getCurrency(), list = (state.settlements || []).slice().reverse();
      const wrap = box.closest('details'); if (wrap) wrap.style.display = list.length ? '' : 'none'; // v6.69: список повернень — у картці історії, лише коли вони є
      box.innerHTML = list.length ? list.map(x => {
        const sub = [dayLabel(x.date), x.note ? esc(x.note) : ''].filter(Boolean).join(' · ');
        return `<button type="button" onclick="openEdit('settlement', '${x.id}')" class="w-full flex items-center justify-between gap-3 py-2.5 border-b border-slate-100 dark:border-slate-800/60 text-sm text-left min-h-[48px]" aria-label="${esc(slotName(x.from) + ' → ' + slotName(x.to) + ', ' + fmtMoney(x.amount))}">
          <span class="min-w-0"><span class="block font-medium">${esc(slotName(x.from))} → ${esc(slotName(x.to))}</span><span class="block text-xs text-slate-500 truncate">${sub}</span></span>
          <span class="flex items-center gap-2 whitespace-nowrap"><b class="g-num">${x.amount.toLocaleString(APP_LOCALE)}\u00a0${curr}</b>${ICON('pencil', 16)}</span>
        </button>`;
      }).join('') : '<p class="text-center text-slate-400 text-xs py-3">Повернень боргу ще не було</p>';
    }

    // v6.67: історія боргу — після кожного дня, коли він змінився (debtHistory у calc.js); дотик — записи дня з їхнім зсувом (debtDayDetail)
    let debtHistAll = false;
    const debtWho = d1 => Math.abs(d1) < 1 ? 'Боргу немає' : (d1 > 0 ? slotName('p2') + ' → ' + slotName('p1') : slotName('p1') + ' → ' + slotName('p2')) + ' · ' + fmtMoney(Math.abs(d1));
    const debtShift = v => Math.abs(v) < 1 ? 'не вплинуло' : slotName(v > 0 ? 'p1' : 'p2') + ' +' + fmtMoney(Math.abs(v));
    function renderDebtHistory() {
      const box = document.getElementById('debt-history');
      if (!box) return;
      const h = debtHistory(state), list = h.slice().reverse().slice(0, debtHistAll ? h.length : 8);
      box.innerHTML = list.length ? list.map(r => `<details class="g-debt-day" data-day="${r.date}" ontoggle="debtDayOpen(this)">
          <summary><span class="flex items-baseline justify-between gap-3"><span class="text-xs text-slate-500 whitespace-nowrap">${dayLabel(r.date)}</span><b class="text-right">${esc(debtWho(r.d1))}</b></span>
            <span class="block text-xs text-slate-500 mt-0.5">${Math.abs(r.d1 - r.delta) < 1 ? 'До цього дня боргу не було' : 'Було: ' + esc(debtWho(r.d1 - r.delta))}</span>
            <span class="block text-xs mt-0.5"><span class="g-debt-shift">${esc(debtShift(r.delta))}</span>${r.st.length ? ` <span class="g-debt-shift g-debt-paid">${ICON('check', 12)} повернення ${fmtMoney(r.st.reduce((t, x) => t + (Number(x.amount) || 0), 0))}</span>` : ''} <span class="text-slate-500 underline">Що змінило?</span></span></summary>
          <div class="g-debt-body"></div></details>`).join('') + (h.length > 8 ? `<button type="button" class="w-full text-sm font-semibold py-3 min-h-[44px]" onclick="debtHistAll = !debtHistAll; renderDebtHistory();">${debtHistAll ? 'Згорнути' : 'Показати всі (' + h.length + ')'}</button>` : '')
        : '<p class="text-center text-slate-400 text-xs py-3">Ще немає записів, що впливають на борг</p>';
    }
    function debtDayOpen(el) {
      const body = el.querySelector('.g-debt-body'); if (!el.open || !body || body.dataset.done) return;
      body.dataset.done = '1';
      const name = k => nameOf(k);
      const lbl = it => {
        const x = it.x;
        if (it.kind === 'ct') return ['Внесок на картку · ' + name(x.from), '', `openEdit('contribution', '${x.id}')`];
        if (it.kind === 'st') return ['Повернення: ' + name(x.from) + ' → ' + name(x.to), '', `openEdit('settlement', '${x.id}')`];
        if (it.kind === 'pers') return [(x.title || x.category || 'Особисте') + ' · особисте ' + name(x.owner), x.fromCard ? 'зі спільної картки' : 'платник: ' + name(x.paidBy), ''];
        return [x.title || x.category, x.payer === 'card' ? 'зі спільної картки' : 'платник: ' + name(x.payer), `openEdit('expense', '${x.id}')`];
      };
      body.innerHTML = debtDayDetail(state, el.dataset.day).map(it => {
        const [t, sub, open] = lbl(it);
        const inner = `<span class="min-w-0"><span class="block break-words">${esc(t)} · ${fmtMoney(it.x.amount)}</span>${sub ? `<span class="block text-xs text-slate-500">${esc(sub)}</span>` : ''}</span><span class="g-debt-shift whitespace-nowrap">${esc(debtShift(it.eff))}</span>`;
        return open ? `<button type="button" class="g-debt-it" onclick="${open}">${inner}</button>` : `<div class="g-debt-it">${inner}</div>`;
      }).join('');
    }

// ===== v4.3: модель внесків, спільна картка, накопичувальний баланс =====
    currentPeriod = { type: 'month', offset: 0 };   // тижневий перегляд прибрано
    const getPct1 = () => clampPct(state.settings.p1Pct);
    const nameOf = v => v === 'p1' ? getPartner1Name() : v === 'p2' ? getPartner2Name() : v === 'card' ? 'Спільна картка' : v === 'adj' ? 'Коригування' : (v || '');
    const avatarOf = v => v === 'p1' ? getPartner1Avatar() : v === 'p2' ? getPartner2Avatar() : v === 'card' ? '💳' : '⚙️';
    const payerOpts = () => [['card', 'Спільна картка'], ['p1', getPartner1Avatar() + ' ' + getPartner1Name() + ' (зі своїх)'], ['p2', getPartner2Avatar() + ' ' + getPartner2Name() + ' (зі своїх)']];
    const fmtMoney = n => Math.round(n).toLocaleString(APP_LOCALE) + '\u00a0' + getCurrency(); // v6.58: «₴» не відривається від числа
    // v6.56: з копійками, якщо вони є (для «Звідки це число?»): 1 250,50 ₴; ціле — без «,00»
    const fmtMoneyK = n => { const r = Math.round((Number(n) || 0) * 100) / 100; return r.toLocaleString(APP_LOCALE, Number.isInteger(r) ? {} : { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '\u00a0' + getCurrency(); };

    function migrateToV4() {
      if (state.settings && state.settings.modelVersion >= 4) return false;
      pushBackup('перед переходом на модель внесків');
      return migrateToV4In(state, getTodayString());
    }

    function updatePeriodUI() {
      const lbl = document.getElementById('period-label'), r = getPeriodRange();
      if (lbl) lbl.innerText = r.label;
      const chip = document.getElementById('period-range');
      if (!chip) return;
      const on = currentPeriod.type === 'month' && budgetStartDay() > 1;
      chip.style.display = on ? '' : 'none';
      if (!on) return;
      const o = { day: 'numeric', month: 'short' }, cal = calView();
      chip.textContent = (cal ? 'Календарний: ' : 'З зарплати: ') + r.start.toLocaleDateString(APP_LOCALE, o) + ' – ' + r.end.toLocaleDateString(APP_LOCALE, o);
      chip.title = cal ? 'Показати від дня зарплати' : 'Показати календарний місяць';
    }

    function getSplitName() { const p = getPct1(); return `${p}/${100 - p}`; }

    function fillSelect(id, opts, fallback) {
      const sel = document.getElementById(id);
      if (!sel) return;
      const cur = sel.value;
      sel.innerHTML = opts.map(o => `<option value="${esc(o[0])}">${esc(o[1])}</option>`).join('');
      sel.value = opts.some(o => o[0] === cur) ? cur : fallback;
    }

    const updateFormOptionsV3 = updateFormOptions;
    updateFormOptions = function () {
      updateFormOptionsV3();
      fillSelect('exp-payer', payerOpts(), 'card');
      fillSelect('exp-split', [['shared', 'Спільна витрата'], ['p1', getPartner1Avatar() + ' Особисте: ' + getPartner1Name()], ['p2', getPartner2Avatar() + ' Особисте: ' + getPartner2Name()]], 'shared');
      fillSelect('contrib-from', [['p1', getPartner1Avatar() + ' ' + getPartner1Name()], ['p2', getPartner2Avatar() + ' ' + getPartner2Name()]], 'p1');
      const cd = document.getElementById('contrib-date');
      if (cd && !cd.value) cd.value = getTodayString();
    };

    function updateFixedPayerOptions() { fillSelect('fx-payer', payerOpts(), 'card'); }

    // Сума з форми: копійки, лише більше нуля; інакше — 0 і підказка
    function formAmount(val) {
      const n = Math.round(parseFloat(String(val || '').replace(',', '.')) * 100) / 100;
      if (n > 0 && n < 1e9) return n;
      showModal('Сума', 'Вкажіть суму більше нуля.'); return 0;
    }

    function addExpense(e) {
      e.preventDefault();
      const v = id => (document.getElementById(id) || {}).value || '';
      const payer = v('exp-payer') || 'card', forWhom = v('exp-split') || 'shared';
      const rec = { id: Date.now().toString(), date: v('exp-date') || getTodayString(), title: v('exp-title').trim(), amount: formAmount(v('exp-amount')), category: v('exp-category') };
      if (!rec.amount) return;
      if (forWhom === 'shared') {
        state.expenses.push(Object.assign(rec, { payer }, byMe()));
      } else {
        (state.personalExpenses = state.personalExpenses || []).push(persRec(rec, forWhom, payer));
      }
      saveToCloud(); renderAll();
      e.target.reset();
    }

    // --- внески на спільну картку ---
    function addContribution(e) {
      e.preventDefault();
      const v = id => document.getElementById(id).value, amount = formAmount(v('contrib-amount'));
      if (!amount) return;
      (state.contributions = state.contributions || []).push({ id: 'ct_' + Date.now(), date: v('contrib-date') || getTodayString(), from: v('contrib-from'), amount, note: v('contrib-note').trim() });
      saveToCloud(); renderAll();
      e.target.reset();
      document.getElementById('contrib-date').value = getTodayString();
    }

    function renderContributions() {
      const box = document.getElementById('contrib-list');
      if (!box) return;
      const curr = getCurrency(), all = filterByPeriod(state.contributions || []), list = applyListFilter(listFilters.incomes, all);
      toolbarSummary('incomes', list, all, curr);
      const bal = document.getElementById('card-balance');
      if (bal) bal.textContent = fmtMoney(v4Card(state));
      box.innerHTML = list.length ? list.map(c => `
        <div class="flex items-center justify-between gap-3 p-3 rounded-xl border bg-slate-50 dark:bg-slate-900/40 text-sm">
          <div class="min-w-0">
            <div class="flex items-center gap-2 flex-wrap">${formatPartnerBadge(c.from)}<span class="text-[11px] text-slate-400">${dayLabel(c.date)}</span></div>
            ${c.note ? `<div class="text-xs text-slate-500 mt-1 truncate">${esc(c.note)}</div>` : ''}
          </div>
          <div class="text-right shrink-0">
            <div class="font-bold text-emerald-600">+${c.amount.toLocaleString(APP_LOCALE)}\u00a0${curr}</div>
            <div class="mt-1 text-xs"><button onclick="openEdit('contribution', '${c.id}')" class="text-pink-600 text-xs font-medium inline-block py-2 px-2 -mr-2">Редагувати</button></div>
          </div>
        </div>`).join('') : '<p class="text-center text-slate-400 text-xs py-4">Внесків за цей місяць немає</p>';
    }

    // Звірка з банком: різниця записується одним записом
    function reconcileCard(e) {
      e.preventDefault();
      const actual = parseFloat(document.getElementById('card-actual').value);
      if (!isFinite(actual)) return;
      reconcileCardAmount(actual, () => { document.getElementById('card-actual').value = ''; });
    }
    // v6.48: банк бачить лише вже списане — порівнюємо з картою на сьогодні (записи з пізнішою датою ще не списані)
    function reconcileCardAmount(actual, done) {
      const diff = Math.round((actual - v4CardUntil(state, getTodayString())) * 100) / 100;
      if (Math.abs(diff) < 1) { showModal('Збігається', 'Сума на картці збігається з банком — записувати нічого не треба.'); return; }
      const cats = state.settings.categories || [];
      const cat = cats.indexOf('Інше') >= 0 ? 'Інше' : (cats[0] || 'Інше');
      const msg = diff < 0
        ? `У банку на ${fmtMoney(-diff)} менше, ніж записано. Різницю запишемо як спільну витрату «Дрібні покупки (звірка)» зі спільної картки.`
        : `У банку на ${fmtMoney(diff)} більше, ніж записано. Різницю запишемо окремим рядком «Коригування (звірка з банком)».`;
      showConfirmModal('Звірити з банком?', msg, () => {
        if (Math.abs(Math.round((actual - v4CardUntil(state, getTodayString())) * 100) / 100 - diff) >= 0.01) { reconcileCardAmount(actual, done); return; } // v6.80: записи змінились — питаємо з новою різницею
        if (diff < 0) state.expenses.push({ id: 'rc_' + Date.now(), date: getTodayString(), title: 'Дрібні покупки (звірка)', category: cat, payer: 'card', amount: -diff });
        else (state.contributions = state.contributions || []).push({ id: 'rc_' + Date.now(), date: getTodayString(), from: 'adj', amount: diff, note: 'Коригування балансу (звірка)' });
        if (done) done();
        saveToCloud(); renderAll();
      }, 'Записати');
    }

    // --- баланс між партнерами ---
    function calculateSettlement() {
      renderSettlementHistory(); renderDebtHistory();
      const box = document.getElementById('balance-box');
      if (!box) return;
      const b = v4Balance(state), s = v4Settle(b), pct1 = getPct1();
      // v6.39: смужка на людину — заплачене проти своєї частки (v6.43.1: уся смужка = частка, понад частку — повна)
      const row = k => {
        const pct = k === 'p1' ? b.pct1 : 1 - b.pct1, share = b.fair[k], put = b.put[k], short = put < share - 0.5;
        return `<div class="py-2">
          <div class="flex justify-between gap-3 text-sm"><span class="font-semibold">${avatarOf(k)} ${esc(nameOf(k))}</span><span class="g-num">${fmtMoney(put)} <span class="text-slate-500 font-normal">з ${fmtMoney(share)}</span>${Math.abs(put - share) >= 1 ? `<span class="g-debt-diff${put > share ? ' is-over' : ''}">${put > share ? '+' : '−'}${fmtMoney(Math.abs(put - share))}</span>` : ''}</span></div>
          <div class="g-debt-track" role="img" aria-label="Заплачено ${fmtMoney(put)} з частки ${fmtMoney(share)}"><span class="g-debt-share" style="width:100%"></span><span class="g-debt-put${short ? ' is-short' : put > share + 0.5 ? ' is-over' : ''}" style="width:${share > 0 ? Math.round(Math.max(0, Math.min(put, share)) / share * 100) : 0}%"></span></div>
        </div>`;
      };
      // v6.69: зверху — лише хто кому і скільки та кнопка; смужки й пояснення — у розгортці «Хто скільки заплатив»
      box.innerHTML = `
        <div class="p-4 sm:p-5 rounded-2xl border bg-slate-50 dark:bg-slate-900/40 space-y-3">
          ${s.debtor ? `<div><div class="text-sm font-semibold text-slate-600 dark:text-slate-300">${avatarOf(s.debtor)} Борг: ${esc(nameOf(s.debtor))} → ${esc(nameOf(s.creditor))}</div><div class="g-num" style="font-size:36px;line-height:1.1">${fmtMoney(s.toPartner)}</div></div>` : '<div class="g-empty g-quits"><span class="g-empty-m" aria-hidden="true"></span><div><b class="text-lg sm:text-xl font-bold block">Боргу немає</b><p>Ви квити — ніхто нікому не винен.</p></div></div>'}
          ${s.debtor ? `<button type="button" onclick="settleBalance('partner')" class="w-full bg-pink-500 hover:bg-pink-600 text-white font-semibold py-3 px-4 rounded-xl text-sm min-h-[48px]">Записати повернення боргу · ${fmtMoney(s.toPartner)}</button>` : ''}
          <details class="g-debt-more"><summary class="cursor-pointer text-sm font-semibold min-h-[44px] flex items-center">Хто скільки заплатив</summary>
            <div>${row('p1')}${row('p2')}</div>
            <p class="text-xs text-slate-500 flex flex-wrap gap-x-4 gap-y-1 mt-1"><span><i class="g-debt-key"></i>заплачено</span><span><i class="g-debt-key is-share"></i>частка ${pct1}/${100 - pct1}</span></p>
            <p class="text-xs text-slate-500 mt-2">Кожен покриває свою частку спільних витрат — частки задаються в налаштуваннях. Хто покрив менше за свою частку, винен різницю. Гроші, скинуті на спільну картку, борг не змінюють: його змінюють покупки (своїми чи з картки) і повернення боргу.</p>
            <p class="text-xs text-slate-500 mt-1">Рахуємо з ${state.settings.modelStart ? esc(parseLocalDate(state.settings.modelStart).toLocaleDateString(APP_LOCALE, { day: 'numeric', month: 'long', year: 'numeric' })) : 'початку'}</p>
          </details>
        </div>`;
    }

    function settleBalance(mode) {
      const s = v4Settle(v4Balance(state));
      if (!s.debtor) return;
      const text = `${nameOf(s.debtor)} → ${nameOf(s.creditor)}: ${fmtMoney(s.toPartner)}. Після цього боргу не буде.`;
      showConfirmModal('Записати повернення боргу?', text, () => {
        const n = v4Settle(v4Balance(state)); // v6.80: поки вікно відкрите, партнер міг уже записати повернення
        if (n.debtor !== s.debtor || Math.abs(n.toPartner - s.toPartner) >= 0.01) { showModal('Борг змінився', 'Поки вікно було відкрите, дані оновились. Перевірте суму й запишіть ще раз.'); renderAll(); return; }
        (state.settlements = state.settlements || []).push({ id: 'st_' + Date.now(), date: getTodayString(), from: s.debtor, to: s.creditor, amount: s.toPartner });
        saveToCloud(); renderAll();
      }, 'Записати');
    }
