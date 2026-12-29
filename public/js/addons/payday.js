/* UsBudget — доповнення #usbudget-payday (v6.53): «Розподіл зарплати».
   Прийшов дохід ≥ 1000 — вікно «Розподілимо?»: на спільну картку, в особисті цілі, регулярні до кінця місяця (лише показ), решта собі.
   Підказки — paydayPlan (calc.js). «Записати все» = внесок на картку + внески в цілі (як «+500» у цілі), дохід позначається dist. */
    (function () {
      const L = (uk, en) => window.USB_LANG === 'en' ? en : uk;
      const MIN = 1000, money = v => fmtMoney(Math.round(v));
      const fmtD = iso => parseLocalDate(iso).toLocaleDateString(window.USB_LANG === 'en' ? 'en-GB' : 'uk-UA', { day: 'numeric', month: 'short' });
      const incOf = id => (state.personalIncomes || []).find(x => x.id === id);

      function openPayday(id) {
        const inc = incOf(id); if (!inc || !(inc.owner === 'p1' || inc.owner === 'p2')) return;
        const amount = Number(inc.amount) || 0, date = inc.date || getTodayString(), p = paydayPlan(state, inc.owner, amount, date);
        closeEdit();
        const m = document.createElement('div');
        m.id = 'edit-modal'; m.dataset.payday = id;
        m.className = 'fixed inset-0 z-[70] flex items-end sm:items-center justify-center sm:p-4 bg-black/50';
        const field = (key, title, sub, val) => `<div class="flex items-center gap-3 py-2.5 border-t"><div class="flex-1 min-w-0"><b class="block text-sm">${esc(title)}</b><span class="block text-xs text-slate-500">${sub}</span></div>
          <input type="number" inputmode="decimal" step="any" min="0" data-pd="${key}" value="${val}" aria-label="${esc(title)}" class="g-num w-28 p-2.5 rounded-xl border bg-slate-50 dark:bg-slate-900 text-right" style="font-size:16px"></div>`;
        const share = inc.owner === 'p1' ? clampPct(state.settings.p1Pct) : 100 - clampPct(state.settings.p1Pct);
        m.innerHTML = `<form novalidate class="bg-white dark:bg-slate-800 w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl p-5 space-y-2 max-h-[92vh] overflow-y-auto">
          <p class="text-xs font-bold uppercase tracking-wide text-slate-500">${L('Прийшло', 'Received')} · ${esc(nameOf(inc.owner))} · ${esc(fmtD(date))}</p>
          <div class="g-num" style="font-size:34px;line-height:1.1">${money(amount)}</div>
          <h3>${L('Розподілимо?', 'Split it?')}</h3>
          <p class="text-sm text-slate-600 dark:text-slate-300">${L('Суми підказані з минулого місяця, можна змінити.', 'Amounts are suggested from last month; you can change them.')}</p>
          ${field('card', L('На спільну картку', 'To the shared card'), p.lastPut ? L('минулого місяця ', 'last month ') + money(p.lastPut) : L('ваша частка ', 'your share ') + share + '%', p.card)}
          ${p.goals.map((g, i) => field('g' + i, L('Ціль «', 'Goal “') + g.title + L('»', '”'), g.plan || !g.deadline ? L('спершу собі: план ', 'pay yourself first: plan ') + splitPlanOf(state, inc.owner).save + L('% від доходу', '% of income') : L('щоб встигнути до ', 'to make it by ') + esc(fmtD(g.deadline)), g.amount)).join('')}
          ${p.rec ? `<div class="flex items-center gap-3 py-2.5 border-t"><div class="flex-1 min-w-0"><b class="block text-sm">${L('Регулярні до ', 'Recurring until ')}${esc(fmtD(p.to))}</b><span class="block text-xs text-slate-500 truncate">${esc(p.recs.map(r => r.title).filter((t, i, a) => a.indexOf(t) === i).join(', '))} · ${L('запишуться у свої дні', 'recorded on their days')}</span></div><b class="g-num w-28 text-right pr-2.5">${money(p.rec)}</b></div>` : ''}
          <p data-pd-shared class="text-xs -mt-1 pb-1"></p>
          <div class="flex items-center gap-3 py-2.5 border-t"><div class="flex-1 min-w-0"><b class="block text-sm">${L('Лишається собі', 'Left for you')}</b><span class="block text-xs text-slate-500" data-pd-day></span></div><b class="g-num w-28 text-right pr-2.5" data-pd-left></b></div>
          <div class="pd-bar" aria-hidden="true"></div>
          <p data-pd-err class="text-xs text-rose-500 min-h-4"></p>
          <div class="flex gap-2"><button type="button" data-pd-later class="flex-1 py-3 rounded-xl border text-sm font-medium">${L('Пізніше', 'Later')}</button>
            <button type="submit" class="flex-1 py-3 rounded-xl bg-pink-500 text-white text-sm font-semibold">${L('Записати все', 'Record all')}</button></div>
        </form>`;
        document.body.appendChild(m);
        m.addEventListener('click', e => { if (e.target === m) closeEdit(); });
        m.querySelector('[data-pd-later]').onclick = closeEdit;
        const val = k => { const el = m.querySelector(`[data-pd="${k}"]`); const n = el ? Number(String(el.value).replace(',', '.')) : 0; return n > 0 && n < 1e9 ? n : 0; };
        const days = Math.max(1, daysFromTo(date, p.to) + 1);
        // v6.60: межа на спільне — скільки відсотків доходу місяця піде у спільне з цим внеском (план «Куди йде дохід»)
        const cm = curBudgetMonth(date), mo = personalOf(inc.owner, arr => (arr || []).filter(x => { const d = String(x.date || '').slice(0, 10); return d >= cm.from && d <= cm.to; }), true);
        const plan = splitPlanOf(state, inc.owner), limit = mo.income * plan.shared / 100 - mo.toShared - (p.recContrib || 0);
        const upd = () => {
          const goals = p.goals.reduce((s, g, i) => s + val('g' + i), 0), card = val('card'), left = amount - card - goals - p.rec;
          const sh = m.querySelector('[data-pd-shared]');
          if (mo.income > 0) {
            const pc = Math.round((mo.toShared + (p.recContrib || 0) + card) / mo.income * 100), over = pc > plan.shared;
            sh.textContent = L('У спільне цього місяця буде ', 'Shared this month will be ') + pc + L('% доходу (план ', '% of income (plan ') + plan.shared + '%)' + (over ? (limit > 0 ? L(' · до межі ', ' · up to the limit ') + money(limit) : L(' · межу вже пройдено', ' · limit already passed')) : '');
            sh.style.color = over ? '#BE123C' : '';
          }
          m.querySelector('[data-pd-left]').textContent = (left < 0 ? '−' : '') + money(Math.abs(left));
          m.querySelector('[data-pd-left]').style.color = left < 0 ? '#BE123C' : '';
          m.querySelector('[data-pd-day]').textContent = left > 0 ? L('≈ ', '≈ ') + money(Math.floor(left / days)) + L(' на день до ', ' a day until ') + fmtD(p.to) : L('більше, ніж прийшло', 'more than you received');
          const part = v => Math.max(0, v) / amount * 100;
          m.querySelector('.pd-bar').innerHTML = `<span style="width:${part(card)}%;background:var(--g-ink,#111)"></span><span style="width:${part(p.rec)}%;background:#9B8B7B"></span><span style="width:${part(goals)}%;background:#E9A23B"></span><span style="width:${part(left)}%;background:#4FAE7B"></span>`;
        };
        m.querySelectorAll('[data-pd]').forEach(el => el.addEventListener('input', upd)); upd();
        m.querySelector('form').onsubmit = ev => {
          ev.preventDefault();
          const card = Math.round(val('card') * 100) / 100, before = clone(flattenState(state)), t = Date.now(), parts = [];
          if (card > 0) { (state.contributions = state.contributions || []).push({ id: 'pd_' + t, date, from: inc.owner, amount: card, note: L('Розподіл зарплати', 'Payday split') }); parts.push(L('на картку ', 'to card ') + money(card)); }
          p.goals.forEach((g0, i) => {
            const g = (state.goals || []).find(x => x.id === g0.id), add = g ? Math.min(val('g' + i), Math.max(0, g.target - (g.current || 0))) : 0;
            if (!(add > 0)) return;
            g.current = (g.current || 0) + add;
            (g.history = g.history || []).push({ date, partner: inc.owner, amount: add, src: 'pd_goal_' + t + '_' + i });
            (state.personalExpenses = state.personalExpenses || []).push({ id: 'pd_goal_' + t + '_' + i, owner: inc.owner, date, title: 'Внесок до цілі: ' + g.title, amount: add, category: 'Скарбничка', kind: 'savings' });
            parts.push('«' + g.title + '» ' + money(add));
          });
          const i2 = incOf(id); if (i2) i2.dist = 1;
          const after = flattenState(state), touched = {};
          Object.keys(Object.assign({}, before, after)).forEach(k => { if (JSON.stringify(before[k]) !== JSON.stringify(after[k])) touched[k] = before[k]; });
          closeEdit(); saveToCloud(); renderAll();
          showUndo(touched, L('Розподілено: ', 'Split: ') + (parts.join(', ') || L('усе собі', 'all for you')));
        };
      }

      // Після запису доходу (форма «+» чи «Нові з картки») — відкрити розподіл
      function offer(id) { const inc = incOf(id); if (inc && !inc.dist && Number(inc.amount) >= MIN) setTimeout(() => { if (!document.getElementById('edit-modal')) openPayday(id); }, 450); }

      // «Моє»: посилання «Розподілити дохід», поки свіжий дохід цього місяця не розподілено
      function decorate() {
        const t = getTodayString(), from = addDays(t, -10);
        ['p1', 'p2'].forEach(k => {
          const acts = document.querySelector('#pp-' + k + '-kpi .g-hero > .g-hero-acts');
          if (!acts || acts.querySelector('[data-pd-open]')) return;
          const inc = (state.personalIncomes || []).filter(x => x.owner === k && !x.dist && Number(x.amount) >= MIN && x.date >= from && x.date <= t).sort((a, b) => b.date.localeCompare(a.date))[0];
          if (inc) acts.insertAdjacentHTML('afterbegin', `<button type="button" class="g-chip-btn" data-pd-open="${esc(inc.id)}">${L('Розподілити ', 'Split ')}${money(inc.amount)}</button>`);
        });
      }
      document.addEventListener('click', e => { const b = e.target.closest('[data-pd-open]'); if (b) openPayday(b.dataset.pdOpen); });
      onRender(decorate);
      window.openPayday = openPayday; window.paydayOffer = offer;
    })();
