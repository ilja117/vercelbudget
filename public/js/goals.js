/* UsBudget — цілі (v6.45.5, крок 5e розділення; раніше в головному скрипті index.html): додати, видалити, список спільних цілей (renderGoals),
   внесок у спільну ціль з особистого бюджету (contributeGoal). Лише оголошення функцій — викликаються після завантаження
   (installUndo обгортає deleteGoal на DOMContentLoaded). Плани цілей і залишки лімітів — у js/recurring.js. Відступи як в index.html. */
    function addGoal(e) {
      e.preventDefault();
      const scope = 'shared';
      state.goals.push({
        id: 'goal_' + Date.now(),
        title: document.getElementById('goal-title').value.trim(),
        target: parseFloat(document.getElementById('goal-target').value) || 0,
        current: 0,
        scope: scope,
        deadline: document.getElementById('goal-deadline').value || '',
        history: []
      });
      saveToCloud(); renderGoals();
      document.getElementById('goal-form').reset();
    }

    function deleteGoal(id) {
      state.goals = state.goals.filter(g => g.id !== id);
      saveToCloud(); renderGoals(); renderAll();
    }

    // v6.61: банка цілі, що наповнюється (колір прогресу теми), і порожній стан з талісманом теми
    let goalJarN = 0;
    function goalJar(pct, size) {
      const id = 'gj' + (++goalJarN), h = 24 * Math.max(0, Math.min(100, pct || 0)) / 100, body = 'M11 12h18v18a6 6 0 0 1-6 6h-6a6 6 0 0 1-6-6z';
      return `<svg width="${size || 40}" height="${size || 40}" viewBox="0 0 40 40" aria-hidden="true" class="g-jar shrink-0"><defs><clipPath id="${id}"><path d="${body}"/></clipPath></defs>`
        + `<path d="${body}" fill-opacity=".08" style="fill:var(--g-ink)"/>`
        + `<rect x="9" y="${(36 - h).toFixed(1)}" width="22" height="${h.toFixed(1)}" clip-path="url(#${id})" style="fill:var(--g-pop, #FFD43B)"/>`
        + `<path d="${body}" fill="none" style="stroke:var(--g-ink)" stroke-width="2"/><rect x="9" y="6" width="22" height="6" rx="2" style="fill:var(--g-ink)"/>`
        + `<path d="M15 17v12" stroke="#fff" stroke-opacity=".6" stroke-width="2" stroke-linecap="round"/></svg>`;
    }
    function emptyNote(text) {
      return `<div class="g-empty col-span-full"><span class="g-empty-m" aria-hidden="true"></span><p>${text}</p></div>`;
    }

    function renderGoals() {
      const container = document.getElementById('goals-container');
      if (!container) return;
      const curr = getCurrency();
      const p1 = getPartner1Name(), p2 = getPartner2Name();

      const sharedGoals = state.goals.filter(g => (g.scope || 'shared') === 'shared');
      container.innerHTML = sharedGoals.length ? sharedGoals.map(g => {
        const percent = g.target > 0 ? Math.min(100, Math.round((g.current / g.target) * 100)) : 0;
        let scopeBadge = '<span class="px-2 py-0.5 rounded-full text-[11px] font-semibold inline-flex items-center gap-1" style="background:var(--g-pop);color:#111">' + emojiIcon('👥', 12) + ' Спільна</span>';
        if (g.scope === 'p1') scopeBadge = `<span class="px-2 py-0.5 rounded text-[10px] bg-pink-100 text-pink-800">👩 ${p1}</span>`;
        if (g.scope === 'p2') scopeBadge = `<span class="px-2 py-0.5 rounded text-[10px] bg-blue-100 text-blue-800">👨 ${p2}</span>`;

        const historyHtml = (g.history || []).length ? `
          <div class="mt-3 pt-3 border-t border-slate-100 dark:border-slate-700/60 text-xs space-y-1">
            <span class="font-semibold text-slate-500">Останні внески:</span>
            ${g.history.slice(-3).reverse().map(h => `<div class="flex justify-between text-slate-600 dark:text-slate-400"><span>${esc(nameOf(h.partner))} (${esc(fmtDateLong(h.date))}):</span><span class="font-medium text-emerald-600">+${h.amount.toLocaleString(APP_LOCALE)}\u00a0${curr}</span></div>`).join('')}
          </div>
        ` : '';

        return `
          <div class="bg-white dark:bg-slate-800/80 p-4 sm:p-6 rounded-2xl border shadow-xs space-y-3.5">
            <div class="flex justify-between items-start">
              <div>
                <div class="flex items-center gap-2 mb-1 flex-wrap">
                  ${goalJar(percent, 40)}<h4 class="font-bold text-sm sm:text-base">${esc(g.title)}</h4>
                  ${scopeBadge}
                </div>
                <p class="text-xs text-slate-500">${g.current.toLocaleString(APP_LOCALE)} з ${g.target.toLocaleString(APP_LOCALE)}\u00a0${curr} · ${percent}% ${g.deadline ? `· До: ${esc(fmtDateLong(g.deadline))}` : ''}</p>
              </div>
              <span class="flex items-center"><button onclick="openEdit('goal', '${g.id}')" class="g-goal-edit" aria-label="Редагувати ціль">${ICON('pencil', 18)}</button></span>
            </div>
            <div class="w-full bg-slate-100 dark:bg-slate-700 h-3 rounded-full overflow-hidden">
              <div class="bg-pink-500 h-full rounded-full transition-all duration-500" style="width: ${percent}%"></div>
            </div>
            <div class="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-1">
              <label for="gc-amt-${g.id}" class="text-xs font-semibold text-slate-600 dark:text-slate-300">Додати в ціль: сума і хто вносить</label>
              <div class="flex flex-wrap items-center gap-1.5">
                <input type="number" min="1" id="gc-amt-${g.id}" placeholder="Сума" class="w-24 p-2.5 rounded-xl border bg-white dark:bg-slate-900 text-xs">
                <button onclick="contributeGoal('${g.id}', 'p1')" class="bg-pink-500 hover:bg-pink-600 text-white px-3 py-2.5 rounded-xl text-xs font-semibold transition shadow-sm inline-flex items-center gap-1.5">${mono('p1')}<span>${esc(getPartner1Name())}</span></button>
                <button onclick="contributeGoal('${g.id}', 'p2')" class="bg-pink-500 hover:bg-pink-600 text-white px-3 py-2.5 rounded-xl text-xs font-semibold transition shadow-sm inline-flex items-center gap-1.5">${mono('p2')}<span>${esc(getPartner2Name())}</span></button>
              </div>
            </div>
            ${goalPlanHtml(g)}${historyHtml}
          </div>
        `;
      }).join('') : emptyNote('Спільних цілей ще немає. Додайте першу — наприклад, «Відпустка» на 30 000 ₴, і тут з’явиться банка, що наповнюється.');
    }

    // Внесок у спільну ціль списується з особистого бюджету того, хто вніс
    function contributeGoal(id, k) {
      const g = state.goals.find(x => x.id === id), inp = document.getElementById('gc-amt-' + id);
      const amt = inp ? parseFloat(inp.value) : 0;
      if (!g || !(amt > 0)) { showModal('Увага', 'Введіть суму внеску.'); return; }
      // v6.28: з особистого списується лише те, що лягло в ціль
      const add = g.target > 0 ? Math.min(amt, Math.max(0, g.target - g.current)) : amt;
      if (add <= 0) { showModal('Увага', 'Ціль уже досягнута.'); return; }
      const eid = 'pexp_sg_' + Date.now();
      g.current += add;
      (g.history = g.history || []).push({ date: getTodayString(), partner: k, amount: add, src: eid });
      (state.personalExpenses = state.personalExpenses || []).push({ id: eid, owner: k, date: getTodayString(), title: 'Внесок у спільну ціль: ' + g.title, amount: add, category: 'Скарбничка', kind: 'savings' });
      saveToCloud(); renderAll();
    }
