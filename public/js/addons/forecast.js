/* UsBudget — доповнення #usbudget-forecast (v6.74): «Прогноз на місяць» у «Моє».
   Скільки треба на місяць бюджету: частка спільних лімітів і платежів за відсотком внесків (скинути на картку),
   свої обов'язкові (регулярні, кредити, передплати) і особисті ліміти — проти доходу. Підрахунок — personalForecast (calc.js).
   Картка #pp-<k>-forecast — після «Куди йде дохід» (#pp-<k>-split). */
    (function () {
      const L = (uk, en) => window.USB_LANG === 'en' ? en : uk;
      const money = v => fmtMoney(Math.round(v));
      const ok = 'text-emerald-700 dark:text-emerald-400', bad = 'text-rose-600 dark:text-rose-400';
      const sub = t => `<span class="block text-xs text-slate-500 dark:text-slate-400">${t}</span>`;
      const row = (title, amt, note) => `<div class="flex justify-between gap-3 py-2 border-t"><div class="min-w-0"><b class="block text-sm">${title}</b>${note || ''}</div><b class="g-num text-sm whitespace-nowrap">${money(amt)}</b></div>`;
      const list = items => items.slice(0, 4).map(b => esc(b.title) + ' ' + money(b.amount)).join(' · ') + (items.length > 4 ? ` · ${L('ще', 'more')} ${items.length - 4}` : '');

      function html(k) {
        const p = getPeriodRange(), from = toLocalISO(p.start), to = toLocalISO(p.end);
        const f = personalForecast(state, k, from, to, limitsFor(state, 'shared', from, to, 1), limitsFor(state, k, from, to, 1));
        const got = personalOf(k, a => a.filter(x => (x.date || '') >= from && (x.date || '') <= to), true).income || 0; // v6.80: за цей місяць, не за «Свій період»
        const income = Math.max(got, f.incomePlan), pct = Math.round(f.share * 100);
        const loc = window.USB_LANG === 'en' ? 'en-GB' : 'uk-UA';
        const month = p.start.toLocaleDateString(loc, { month: 'long' });
        let shNote = sub(`${L('ліміти', 'limits')} ${money(f.shLimits)}${f.shBills.length ? ` + ${L('спільні платежі', 'shared bills')} ${money(f.sharedNeed - f.shLimits)}` : ''} → × ${pct}%`);
        shNote += sub(f.put >= 1 ? `${L('уже скинуто', 'already transferred')} ${money(f.put)} · ` + (f.toPut >= 1 ? `<b>${L('ще', 'still')} ${money(f.toPut)}</b>` : `<span class="${ok}">${L('частку внесено', 'share covered')}</span>`) : `<b>${L('скинути на картку', 'transfer to the card')} ${money(f.toPut)}</b>`);
        const rows = row(`${L('У спільне', 'Shared')} (${L('твоя частка', 'your share')} ${pct}%)`, f.myShare, shNote)
          + row(L("Обов'язкові свої", 'Own fixed bills'), f.billsSum, sub(f.bills.length ? list(f.bills) : L('Немає регулярних платежів — додайте кредит чи передплату в «Регулярних».', 'No recurring bills — add a loan or subscription in “Recurring”.')))
          + row(L('Особисті ліміти', 'Personal limits'), f.ownLimits, f.ownLimits >= 1 ? '' : sub(L('Лімітів ще немає', 'No limits yet')));
        const left = income - f.need;
        const total = `<div class="flex justify-between gap-3 pt-3 mt-1 border-t" style="border-top-width:2px"><b class="text-sm">${L('Потрібно на місяць', 'Needed this month')}</b><b class="g-num text-base whitespace-nowrap">${money(f.need)}</b></div>`
          + (income > 0
            ? `<p class="text-sm mt-1">${L('Дохід', 'Income')} ${money(income)}${f.incomePlan > got ? ` <span class="text-xs text-slate-500">(${L('очікуваний', 'expected')})</span>` : ''} → ${left >= 0 ? `<b class="${ok}">${L('лишиться', 'left over')} ${money(left)}</b>` : `<b class="${bad}">${L('бракує', 'short by')} ${money(-left)}</b>`}</p>`
            : `<p class="text-sm mt-1 text-slate-600 dark:text-slate-300">${L('Додайте дохід — покажу, скільки лишиться.', 'Add income to see what is left over.')}</p>`);
        // v6.76: згорнуто — заголовок і один рядок «потрібно · лишиться/бракує»; розгорнуто — розкладка
        const short = `${L('потрібно', 'need')} ${money(f.need)}` + (income > 0 ? ` · ${left >= 0 ? `<span class="${ok}">${L('лишиться', 'left over')} ${money(left)}</span>` : `<span class="${bad}">${L('бракує', 'short by')} ${money(-left)}</span>`}` : '');
        const open = !!(window.__fcOpen || {})[k];
        return `<details data-fc="${k}"${open ? ' open' : ''}><summary class="cursor-pointer list-none flex items-center justify-between gap-3 min-h-[44px]"><span class="min-w-0"><b class="block text-base">${L('Прогноз на ', 'Forecast for ')}${esc(month)}</b><span class="block text-sm">${short}</span></span><span class="g-fc-chev" aria-hidden="true"></span></summary>${sub(L('Скільки грошей треба на цей місяць за лімітами й платежами', 'How much you need this month by limits and bills'))}<div class="mt-2">${rows}</div>${total}</details>`;
      }

      function render() {
        ['p1', 'p2'].forEach(k => {
          const anchor = document.getElementById(`pp-${k}-split`) || document.getElementById(`pp-${k}-kpi`); if (!anchor) return;
          let el = document.getElementById(`pp-${k}-forecast`);
          if (!el) {
            el = document.createElement('div'); el.id = `pp-${k}-forecast`; el.dataset.fold = '0';
            el.className = 'bg-white dark:bg-slate-800/80 p-4 sm:p-6 rounded-2xl border shadow-xs';
          }
          if (anchor.nextElementSibling !== el) anchor.after(el);
          const locked = typeof isLocked === 'function' && isLocked(k);
          el.style.display = locked ? 'none' : '';
          if (!locked) el.innerHTML = html(k);
        });
      }
      onPersonal(function () { try { render(); } catch (e) { console.error(e); } });
      document.addEventListener('toggle', ev => { const d = ev.target; if (d && d.dataset && d.dataset.fc) (window.__fcOpen = window.__fcOpen || {})[d.dataset.fc] = d.open; }, true);
    })();
