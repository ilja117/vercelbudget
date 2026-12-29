/* UsBudget — доповнення #usbudget-split (v6.59): «Куди йде дохід» у «Моє».
   Смужка: у спільне / на себе / відкладено / лишилось — у відсотках від доходу за період (personalOf).
   Порівняння з планом settings.personalSplit[p1|p2] = {shared, own, save} (без значення — 55/25/20).
   «Відкласти» кладе суму, якої бракує до плану, у першу незавершену особисту ціль (depositToPersonalGoal).
   v6.60: «Можна витратити на себе» у «Вільному залишку» (мінус несплачені регулярні й особисті передплати до кінця періоду
   і мінус «ще відкласти» за планом), межа на спільне з урахуванням запланованих внесків, смужки за 6 місяців. */
    (function () {
      const L = (uk, en) => window.USB_LANG === 'en' ? en : uk;
      const money = v => fmtMoney(Math.round(v));
      const planOf = k => splitPlanOf(state, k);
      const fmtD = iso => parseLocalDate(iso).toLocaleDateString(window.USB_LANG === 'en' ? 'en-GB' : 'uk-UA', { day: 'numeric', month: 'short' });
      // Поточний період «Моє» (з сьогоднішнім днем) і його кінець; минулий чи майбутній — null
      function nowRange(k) {
        const t = getTodayString(), r = personalRangeOf(k);
        if (r) return t >= r.from && (!r.to || t <= r.to) ? { today: t, end: r.to || toLocalISO(getPeriodRange().end) } : null;
        const pr = getPeriodRange(), a = toLocalISO(pr.start), b = toLocalISO(pr.end);
        return t >= a && t <= b ? { today: t, end: b } : null;
      }
      // Що ще піде до кінця періоду: регулярні (свої, внески, спільні зі своїх) і особисті передплати з «Моє»
      function ahead(k, nr) {
        const recs = personalUpcoming(state, k, nr.today, nr.end);
        const pk = getPeriodRange().periodKey;
        const pfx = ((state.personalFixed || {})[k] || []).filter(fx => !(fx.paidPeriods || []).includes(pk));
        return {
          contrib: recs.filter(r => r.kind === 'contribution').reduce((t, r) => t + r.amount, 0),
          bills: recs.filter(r => r.kind !== 'contribution').reduce((t, r) => t + r.amount, 0) + pfx.reduce((t, fx) => t + (Number(fx.amount) || 0), 0)
        };
      }
      function safeHtml(k) {
        const nr = nowRange(k); if (!nr) return '';
        const d = personalOf(k), plan = planOf(k), a = ahead(k, nr);
        const need = Math.max(0, d.income * plan.save / 100 - d.saved), out = a.bills + a.contrib;
        const can = d.total - out - need, days = Math.max(1, daysFromTo(nr.today, nr.end) + 1), till = fmtD(nr.end);
        const parts = [money(d.total) + L(' вільних', ' free')];
        if (out >= 1) parts.push(money(out) + L(' ще платежі й внески до ', ' bills and transfers until ') + till);
        if (need >= 1) parts.push(money(need) + L(' відкласти за планом ', ' to save per plan ') + plan.save + '%');
        // v6.69: одне головне число — «Вільно до кінця періоду»; «Вільний залишок» і решта — під «Звідки це число?»
        const day = can >= 1 ? `<p class="g-hero-day"><b>≈ ${money(Math.floor(can / days))}${L(' на день', ' a day')}</b> · ${L('до ', 'until ')}${till}</p>` : '';
        const why = `<p class="g-hero-sub g-pf-body">${L('Вільний залишок', 'Free balance')} <b>${money(d.total)}</b>${parts.length > 1 ? ' − ' + parts.slice(1).join(' − ') : ''}</p>`;
        return { can, html: `<div data-safe>${day}<button type="button" class="g-pf-why" onclick="const h=this.closest('.g-hero'),o=h.classList.toggle('is-open');this.setAttribute('aria-expanded',o);(window.__pfOpen=window.__pfOpen||{})['${k}']=o" aria-expanded="${!!(window.__pfOpen || {})[k]}">${L('Звідки це число?', 'Where does this number come from?')}</button>${why}</div>` };
      }
      const dotOf = good => good === null
        ? `<span class="g-month-dot" style="border:2px dashed rgba(127,127,127,.6)" title="${L('Місяць ще триває', 'Month still in progress')}"></span>`
        : good
        ? `<span class="g-month-dot" style="background:#4FAE7B"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg></span>`
        : `<span class="g-month-dot" style="border:2.5px solid #FF7A66"></span>`;
      // Останні 6 місяців: частки доходу (у спільне / на себе / відкладено / лишилось)
      function historyHtml(k) {
        const keys = monthKeys(monthKeyOf(getTodayString()), 6), loc = window.USB_LANG === 'en' ? 'en-GB' : 'uk-UA';
        const cols = keys.map(key => {
          const a = monthFrom(key), b = monthEnd(key);
          const d = personalOf(k, arr => (arr || []).filter(x => { const t = String(x.date || '').slice(0, 10); return t >= a && t <= b; }), true);
          return { key, d };
        }).filter(c => c.d.income > 0);
        if (cols.length < 2) return '';
        const plan = planOf(k), cur = monthKeyOf(getTodayString());
        const bars = cols.map(({ key, d }) => {
          const live = key === cur; // v6.62: поточний місяць ще не скінчився — не оцінюємо
          const inc = d.income, p = { shared: Math.max(0, d.toShared), own: Math.max(0, d.spentOwn), save: Math.max(0, d.saved) };
          p.left = Math.max(0, inc - p.shared - p.own - p.save);
          const sum = Math.max(inc, p.shared + p.own + p.save + p.left), sh = Math.round(p.shared / inc * 100);
          const name = new Date(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1, 15).toLocaleDateString(loc, { month: 'short' }).replace('.', '');
          return `<div class="flex flex-col items-center gap-1 min-w-0" title="${L('У спільне ', 'Shared ')}${sh}%">
            <b class="g-num text-xs ${!live && sh > plan.shared ? bad : ''}">${sh}%</b>
            <div style="width:100%;max-width:34px;height:72px;border-radius:10px;overflow:hidden;display:flex;flex-direction:column-reverse;background:rgba(127,127,127,.15)">
              ${['shared', 'own', 'save', 'left'].map(n => `<span style="height:${p[n] / sum * 100}%;background:${C[n]}"></span>`).join('')}</div>
            <span class="text-xs text-slate-500">${esc(name)}</span>${dotOf(live ? null : sh <= plan.shared)}</div>`;
        }).join('');
        // v6.61: серія повних місяців у межах плану (поточний ще триває — не рахуємо)
        let streak = 0;
        for (let i = cols.length - 1; i >= 0; i--) {
          if (cols[i].key === cur) continue;
          if (Math.max(0, cols[i].d.toShared) / cols[i].d.income * 100 <= plan.shared) streak++; else break;
        }
        const mw = n => window.USB_LANG === 'en' ? (n === 1 ? 'month' : 'months') : (n % 10 === 1 && n % 100 !== 11 ? 'місяць' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'місяці' : 'місяців');
        const streakHtml = streak >= 2 ? `<p class="text-xs font-semibold ${ok} mt-2">${streak} ${mw(streak)}${L(' поспіль у межах плану', ' in a row within plan')}</p>` : '';
        return `<div class="mt-3 border-t pt-3"><b class="block text-sm">${L('За останні місяці', 'Recent months')}</b>
          <span class="block text-xs text-slate-500">${L('Число зверху — скільки доходу пішло у спільне (план ', 'Top number — share of income that went to shared (plan ')}${plan.shared}%). ${L('Пунктирний кружечок — місяць ще триває, оцінка буде після його кінця.', 'Dashed circle — the month is still running, it is rated when it ends.')}</span>
          <div class="grid gap-2 mt-2" style="grid-template-columns:repeat(${cols.length},minmax(0,1fr))" role="img" aria-label="${L('Частка у спільне за місяцями', 'Shared share by month')}: ${cols.map(c => Math.round(Math.max(0, c.d.toShared) / c.d.income * 100) + '%').join(', ')}">${bars}</div>${streakHtml}</div>`;
      }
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
        // v6.82: з чого склалося «У спільне» і що купили разом — shared.js
        const what = `<button type="button" class="text-sm font-semibold underline underline-offset-4 min-h-[44px]" data-shared-open="${k}">${L('Що саме?', 'What exactly?')}</button>`;
        if (!(inc > 0)) return head + `<p class="text-sm text-slate-600 dark:text-slate-300 mt-2">${L('Додайте дохід за цей період — тоді покажу, яка частка йде у спільне, на себе й у відкладене.', 'Add income for this period to see what share goes to shared, to you and to savings.')}</p>` + (d.toShared || filterPersonal(k, state.expenses).length ? `<p class="text-sm mt-2">${L('У спільне', 'Shared')}: <b>${money(d.toShared)}</b></p>${what}` : '') + planForm;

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
            ? { t: L('план ', 'plan ') + plan[n] + '% = ' + money(inc * plan[n] / 100) + ' · ' + L('більше на ', 'over by ') + (pct(parts[n]) - plan[n]) + '%, +' + money(over), cls: bad }
            : { t: L('план ', 'plan ') + plan[n] + '% = ' + money(inc * plan[n] / 100) + ' · ' + L('у межах плану', 'within plan'), cls: ok };
        };
        const shNote = vsPlan('shared'), nr = nowRange(k);
        if (nr) { // v6.60: межа на спільне з урахуванням запланованих внесків на картку
          const a = ahead(k, nr), room = inc * plan.shared / 100 - parts.shared;
          if (a.contrib >= 1) {
            const will = Math.round((parts.shared + a.contrib) / inc * 100);
            const tail = L('заплановано внесків ще ', 'planned transfers ') + money(a.contrib) + L(' → буде ', ' → will be ') + will + '%';
            if (room > 0.5) shNote.t = L('план ', 'plan ') + plan.shared + '% · ' + tail + (will > plan.shared ? L(', більше плану', ', over plan') : '');
            else shNote.t += ' · ' + tail;
            if (will > plan.shared) shNote.cls = bad;
          } else if (room >= 1) shNote.t = L('план ', 'plan ') + plan.shared + '% · ' + L('до межі ще ', 'up to the limit ') + money(room);
        }
        const need = inc * plan.save / 100 - parts.save, g = goalOf(k);
        const can = g ? Math.floor(Math.min(need, Math.max(0, d.left), g.target - (g.current || 0))) : 0;
        const saveNote = need <= 0.5
          ? { t: L('план ', 'plan ') + plan.save + '% · ' + L('виконано', 'done'), cls: ok }
          : { t: L('план ', 'plan ') + plan.save + '% = ' + money(inc * plan.save / 100) + ' · ' + L('ще ', 'still ') + money(need) };
        const saveBtn = need > 0.5 ? (can >= 1
          ? `<button type="button" data-split-save="${k}" data-amt="${can}" class="g-btn-sm mt-1" style="padding:0 14px;font-size:13px">${L('Відкласти ', 'Save ')}${money(can)}${L(' у «', ' to “')}${esc(g.title)}${L('»', '”')}</button>`
          : `<p class="text-xs text-slate-500 mt-1">${!g ? L('Створіть особисту ціль нижче — і тут з’явиться кнопка «Відкласти».', 'Create a personal goal below to get a “Save” button here.') : L('Вільних грошей за період уже немає.', 'No free money left this period.')}</p>`) : '';
        // v6.62: «Чому так?» — план на ваших числах
        const pm = n => money(Math.round(inc * plan[n] / 100));
        const why = `<details class="g-why-box"><summary>${L('Чому так?', 'Why this way?')}</summary>
          <p>${L('Дохід за період', 'Income this period')} ${money(inc)} ${L('за планом', 'by the plan')} ${plan.shared} / ${plan.own} / ${plan.save}:</p>
          <p>${L('у спільне', 'shared')} ${plan.shared}% = ${pm('shared')} · ${L('на себе', 'for me')} ${plan.own}% = ${pm('own')} · ${L('відкласти', 'save')} ${plan.save}% = ${pm('save')}</p>
          ${plan.save > 0 ? `<p>${L('Спершу відкладіть ', 'Save ')}${pm('save')}${L(' — лишиться ', ' first — ')}${money(Math.round(inc - inc * plan.save / 100))}${L(' на все інше. Так ціль росте щомісяця, навіть якщо до кінця місяця вільних грошей не лишиться.', ' is left for everything else. This way the goal grows every month, even if no free money is left by month end.')}</p>` : ''}
          <p class="text-slate-500">${L('Числа плану можна змінити нижче.', 'You can change the plan below.')}</p></details>`;
        return head + bar
          + `<div class="mt-2">${row('shared', L('У спільне', 'Shared'), shNote)}<div>${what}</div>${row('own', L('На себе', 'For me'), vsPlan('own'))}${row('save', L('Відкладено', 'Saved'), saveNote)}${saveBtn}${row('left', L('Лишилось', 'Left'), null)}</div>`
          + why + historyHtml(k) + planForm;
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
          const hero = kpi.querySelector('.g-hero');
          if (hero && !locked) {
            const old = hero.querySelector('[data-safe]'); if (old) old.remove();
            const h = safeHtml(k), num = hero.querySelector(':scope > .g-num'), lab = hero.querySelector(':scope > .g-hero-label');
            if (h && num) {
              hero.classList.add('g-pfold'); hero.classList.toggle('is-open', !!(window.__pfOpen || {})[k]);
              if (lab) lab.textContent = h.can >= 1 ? L('Вільно до кінця періоду', 'Free until the end of the period') : L('Бракує до кінця періоду', 'Short until the end of the period');
              num.textContent = money(Math.abs(h.can) >= 1 ? Math.abs(h.can) : 0);
              num.classList.toggle('text-rose-600', h.can <= -1);
              num.insertAdjacentHTML('afterend', h.html);
            }
          }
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
