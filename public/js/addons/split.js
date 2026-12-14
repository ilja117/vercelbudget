/* UsBudget — доповнення #usbudget-split (v6.59): «Куди йде дохід» у «Моє».
   Смужка: у спільне / на себе / відкладено / лишилось — у відсотках від доходу за період (personalOf).
   Порівняння з планом settings.personalSplit[p1|p2] = {shared, own, save} (без значення — 55/25/20).
   «Відкласти» кладе суму, якої бракує до плану, у першу незавершену особисту ціль (depositToPersonalGoal). */
    (function () {
      const L = (uk, en) => window.USB_LANG === 'en' ? en : uk;
      const DEF = { shared: 55, own: 25, save: 20 };
      const money = v => fmtMoney(Math.round(v));
      const planOf = k => {
        const p = ((state.settings || {}).personalSplit || {})[k];
        return p && [p.shared, p.own, p.save].every(n => isFinite(Number(n))) ? { shared: +p.shared, own: +p.own, save: +p.save } : DEF;
      };
      const goalOf = k => (state.goals || []).find(g => g.scope === k && (g.target || 0) > (g.current || 0));
      const ok = 'text-emerald-700 dark:text-emerald-400', bad = 'text-rose-600 dark:text-rose-400';
      const dot = c => `<i style="display:inline-block;width:10px;height:10px;border-radius:99px;background:${c};margin-right:6px;flex-shrink:0"></i>`;
      const C = { shared: 'var(--g-ink,#111)', own: '#7CC8F8', save: '#E9A23B', left: '#4FAE7B' };

      function html(k) {
        const d = personalOf(k), inc = d.income, plan = planOf(k);
        const head = `<h3 class="text-base font-bold">${L('Куди йде дохід', 'Where income goes')}</h3>`;
        const planForm = `<details class="mt-3 border-t pt-3"><summary class="text-sm cursor-pointer min-h-[36px] flex items-center">${L('План', 'Plan')}: ${plan.shared} / ${plan.own} / ${plan.save} · ${L('змінити', 'change')}</summary>
          <form data-split-form="${k}" class="mt-2 space-y-2" novalidate>
            <div class="grid grid-cols-3 gap-2">
              ${[['shared', L('У спільне, %', 'Shared, %')], ['own', L('На себе, %', 'For me, %')], ['save', L('Відкласти, %', 'Save, %')]].map(([n, t]) => `<label class="block text-xs text-slate-600 dark:text-slate-300">${t}<input type="number" step="1" min="0" max="100" inputmode="numeric" name="${n}" value="${plan[n]}" class="g-num w-full mt-1 p-2.5 rounded-xl border bg-slate-50 dark:bg-slate-900"></label>`).join('')}
            </div>
            <p data-split-err class="text-xs ${bad} min-h-4"></p>
            <button type="submit" class="g-btn-sm" style="padding:0 14px;font-size:13px">${L('Зберегти план', 'Save plan')}</button>
          </form></details>`;
        if (!(inc > 0)) return head + `<p class="text-sm text-slate-600 dark:text-slate-300 mt-2">${L('Додайте дохід за цей період — тоді покажу, яка частка йде у спільне, на себе й у відкладене.', 'Add income for this period to see what share goes to shared, to you and to savings.')}</p>` + planForm;

        const parts = { shared: Math.max(0, d.toShared), own: Math.max(0, d.spentOwn), save: Math.max(0, d.saved) };
        parts.left = Math.max(0, inc - parts.shared - parts.own - parts.save);
        const sum = Math.max(inc, parts.shared + parts.own + parts.save + parts.left);
        const pct = v => Math.round(v / inc * 100);
        const bar = `<div class="pd-bar" style="height:14px;margin-top:10px" role="img" aria-label="${L('У спільне', 'Shared')} ${pct(parts.shared)}%, ${L('на себе', 'for me')} ${pct(parts.own)}%, ${L('відкладено', 'saved')} ${pct(parts.save)}%">${['shared', 'own', 'save', 'left'].map(n => `<span style="width:${parts[n] / sum * 100}%;background:${C[n]}"></span>`).join('')}</div>`;

        const row = (n, title, note) => `<div class="flex items-start gap-2 py-2.5 border-t">
            <div class="flex-1 min-w-0"><b class="flex items-center text-sm">${dot(C[n])}${title}</b>${note ? `<span class="block text-xs mt-0.5 ${note.cls || 'text-slate-500'}">${note.t}</span>` : ''}</div>
            <div class="text-right shrink-0"><b class="g-num block text-sm">${pct(parts[n])}%</b><span class="block text-xs text-slate-500">${money(parts[n])}</span></div></div>`;
        const vsPlan = (n) => {
          const over = parts[n] - inc * plan[n] / 100;
          return over > 0.5
            ? { t: L('план ', 'plan ') + plan[n] + '% · ' + L('більше на ', 'over by ') + (pct(parts[n]) - plan[n]) + '%, +' + money(over), cls: bad }
            : { t: L('план ', 'plan ') + plan[n] + '% · ' + L('у межах плану', 'within plan'), cls: ok };
        };
        const need = inc * plan.save / 100 - parts.save, g = goalOf(k);
        const can = g ? Math.floor(Math.min(need, Math.max(0, d.left), g.target - (g.current || 0))) : 0;
        const saveNote = need <= 0.5
          ? { t: L('план ', 'plan ') + plan.save + '% · ' + L('виконано', 'done'), cls: ok }
          : { t: L('план ', 'plan ') + plan.save + '% = ' + money(inc * plan.save / 100) + ' · ' + L('ще ', 'still ') + money(need) };
        const saveBtn = need > 0.5 ? (can >= 1
          ? `<button type="button" data-split-save="${k}" data-amt="${can}" class="g-btn-sm mt-1" style="padding:0 14px;font-size:13px">${L('Відкласти ', 'Save ')}${money(can)}${L(' у «', ' to “')}${esc(g.title)}${L('»', '”')}</button>`
          : `<p class="text-xs text-slate-500 mt-1">${!g ? L('Створіть особисту ціль нижче — і тут з’явиться кнопка «Відкласти».', 'Create a personal goal below to get a “Save” button here.') : L('Вільних грошей за період уже немає.', 'No free money left this period.')}</p>`) : '';
        return head + bar
          + `<div class="mt-2">${row('shared', L('У спільне', 'Shared'), vsPlan('shared'))}${row('own', L('На себе', 'For me'), vsPlan('own'))}${row('save', L('Відкладено', 'Saved'), saveNote)}${saveBtn}${row('left', L('Лишилось', 'Left'), null)}</div>`
          + planForm;
      }

      function render() {
        ['p1', 'p2'].forEach(k => {
          const kpi = document.getElementById(`pp-${k}-kpi`); if (!kpi) return;
          let el = document.getElementById(`pp-${k}-split`);
          if (!el) {
            el = document.createElement('div'); el.id = `pp-${k}-split`; el.dataset.fold = '0';
            el.className = 'bg-white dark:bg-slate-800/80 p-4 sm:p-6 rounded-2xl border shadow-xs';
            kpi.after(el);
          }
          const locked = typeof isLocked === 'function' && isLocked(k);
          el.style.display = locked ? 'none' : '';
          if (!locked) { const open = el.querySelector('details') && el.querySelector('details').open; el.innerHTML = html(k); if (open) el.querySelector('details').open = true; }
        });
      }
      onPersonal(function () { try { render(); } catch (e) { console.error(e); } });

      document.addEventListener('click', ev => {
        const b = ev.target.closest('[data-split-save]'); if (!b) return;
        const k = b.dataset.splitSave, g = goalOf(k), amt = Number(b.dataset.amt) || 0; if (!g || amt < 1) return;
        const added = depositToPersonalGoal(k, g.id, amt, personalRangeOf(k) ? getTodayString() : dateInPeriod());
        if (added > 0) showModal(L('Відкладено', 'Saved'), money(added) + L(' відкладено в ціль «', ' saved to “') + g.title + L('».', '”.'));
      });
      document.addEventListener('submit', ev => {
        const f = ev.target.closest('[data-split-form]'); if (!f) return;
        ev.preventDefault();
        const k = f.dataset.splitForm, v = n => Math.round(Number(f.elements[n].value));
        const p = { shared: v('shared'), own: v('own'), save: v('save') };
        const err = f.querySelector('[data-split-err]');
        if (![p.shared, p.own, p.save].every(n => isFinite(n) && n >= 0 && n <= 100)) { err.textContent = L('Кожне число — від 0 до 100.', 'Each number must be 0–100.'); return; }
        if (p.shared + p.own + p.save !== 100) { err.textContent = L('Разом має бути 100%, зараз ', 'Must add up to 100%, now ') + (p.shared + p.own + p.save) + '%.'; return; }
        state.settings.personalSplit = Object.assign({}, state.settings.personalSplit || {}, { [k]: p });
        saveToCloud(); renderPersonalTabs();
      }, true);
    })();
