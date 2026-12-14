/* UsBudget — доповнення #usbudget-usage (v6.51): «Чим ви користуєтесь».
   Телефон сам рахує, що відкривають (лише localStorage, нікуди не надсилає); необов'язкові частини можна сховати.
   Сховане лише не показується — дані лишаються. */
    (function () {
      const L = (uk, en) => window.USB_LANG === 'en' ? en : uk;
      const KEY = 'usbudget_usage', HIDE = 'usbudget_hide', DAY = 864e5;
      // що рахуємо: [ключ, назва, можна сховати]
      const ITEMS = [
        ['home', ['Головна', 'Home']], ['records', ['Записи', 'Records']], ['mine', ['Моє', 'Mine']], ['debts', ['Борги', 'Debts']],
        ['fixed', ['Регулярні', 'Recurring']], ['goals', ['Цілі', 'Goals']], ['ledger', ['Історія рахунку', 'Account history']],
        ['why', ['«Звідки це число?»', '“Where is this from?”']],
        ['analytics', ['Аналітика', 'Analytics'], 1], ['whatif', ['«Що якщо купити?»', '“What if I buy?”'], 1],
        ['box', ['Скринька й ігри', 'Surprise box & games'], 1], ['shop', ['Список покупок', 'Shopping list'], 1],
        ['challenge', ['Челендж і підсумок року', 'Challenge & year review'], 1]
      ];
      const TAB = { dashboard: 'home', expenses: 'records', p1: 'mine', p2: 'mine', settlement: 'debts', fixed: 'fixed', goals: 'goals', analytics: 'analytics' };
      const iso = d => toLocalISO(d);
      function load() { try { const u = JSON.parse(localStorage.getItem(KEY) || 'null'); if (u && u.days) return u; } catch (e) {} return { start: iso(new Date()), days: {} }; }
      function hidden() { try { return JSON.parse(localStorage.getItem(HIDE) || '[]'); } catch (e) { return []; } }
      function setHidden(a) { try { localStorage.setItem(HIDE, JSON.stringify(a)); } catch (e) {} apply(); }
      function hit(k) {
        const u = load(), d = iso(new Date()), cut = iso(new Date(Date.now() - 60 * DAY));
        (u.days[d] = u.days[d] || {})[k] = (u.days[d][k] || 0) + 1;
        Object.keys(u.days).forEach(x => { if (x < cut) delete u.days[x]; });
        try { localStorage.setItem(KEY, JSON.stringify(u)); } catch (e) {}
      }
      function counts() {
        const u = load(), from = iso(new Date(Date.now() - 29 * DAY)), c = {};
        Object.keys(u.days).forEach(d => { if (d >= from) Object.keys(u.days[d]).forEach(k => { c[k] = (c[k] || 0) + u.days[d][k]; }); });
        return { c, start: u.start, days: Math.floor((Date.now() - parseLocalDate(u.start)) / DAY) };
      }
      function apply() { const h = hidden(); ITEMS.forEach(([k, , opt]) => { if (opt) document.documentElement.classList.toggle('g-hide-' + k, h.includes(k)); }); }

      // лічба: вкладки, вікна, натискання
      onTab(function (t) { if (TAB[t]) hit(TAB[t]); if (t === 'settings') render(); });
      const CLICK = [['#g-box-card', 'box'], ['#g-shop', 'shop'], ['#g-motiv, .g-ch-card', 'challenge'], ['[data-whatif]', 'whatif'], ['[data-why]', 'why']];
      document.addEventListener('click', e => { for (const [sel, k] of CLICK) if (e.target.closest(sel)) { hit(k); break; } }, true);
      const wrapLedger = () => { const f = window.openLedger; if (typeof f !== 'function' || f.__usage) return; const w = function () { hit('ledger'); return f.apply(this, arguments); }; w.__usage = 1; window.openLedger = w; };

      function render() {
        const tab = document.getElementById('tab-settings'); if (!tab) return;
        let card = document.getElementById('g-usage');
        if (!card) {
          card = document.createElement('div'); card.id = 'g-usage'; card.dataset.fold = '0';
          card.className = 'bg-white dark:bg-slate-800/80 p-4 sm:p-6 rounded-2xl';
          card.addEventListener('change', e => { const k = e.target.dataset && e.target.dataset.use; if (!k) return; const h = hidden().filter(x => x !== k); if (!e.target.checked) h.push(k); setHidden(h); });
          card.addEventListener('click', e => { if (!e.target.closest('[data-use-hide]')) return; setHidden(Array.from(new Set(hidden().concat(unused())))); render(); });
          tab.appendChild(card);
        }
        const { c, start, days } = counts(), h = hidden(), un = days >= 30 ? unused().filter(k => !h.includes(k)) : [];
        const name = k => { const it = ITEMS.find(x => x[0] === k); return L(it[1][0], it[1][1]); };
        card.innerHTML = `<h3 class="text-base font-bold">${L('Розділи: що показувати', 'Sections: what to show')}</h3>
          <p class="text-xs text-slate-500">${L('Число — скільки разів ви відкривали розділ на цьому телефоні. Перемикач — показувати розділ чи сховати.', 'The number is how many times you opened the section on this phone. The switch shows or hides the section.')}</p>
          <p class="text-xs text-slate-500 mb-2">${days >= 30 ? L('за 30 днів, цей телефон', 'last 30 days, this phone') : L('рахую з ', 'counting since ') + esc(parseLocalDate(start).toLocaleDateString(window.USB_LANG === 'en' ? 'en-GB' : 'uk-UA', { day: 'numeric', month: 'short' })) + L(' · цей телефон, нікуди не надсилається', ' · this phone only, nothing is sent')}</p>
          ${ITEMS.map(([k, , opt]) => `<div class="flex items-center gap-3 py-2 border-t text-sm"><span class="flex-1 min-w-0">${esc(name(k))}</span><b class="g-num" style="font-size:14px">${c[k] || 0}</b>${opt
            ? `<label class="g-switch"><input type="checkbox" data-use="${k}" aria-label="${esc(L('Показувати: ', 'Show: ') + name(k))}" ${h.includes(k) ? '' : 'checked'}><span></span></label>`
            : '<span style="width:44px" aria-hidden="true"></span>'}</div>`).join('')}
          ${un.length ? `<div class="mt-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-900/40 text-sm">${L('За місяць не відкривали: ', 'Not opened in a month: ')}<b>${esc(un.map(name).join(', '))}</b>
            <div class="mt-2"><button type="button" class="g-btn-sm" style="padding:0 14px;font-size:13px" data-use-hide>${L('Сховати їх', 'Hide them')}</button></div></div>` : ''}
          <p class="text-xs text-slate-500 mt-2">${L('Сховане не видаляється: дані лишаються, увімкнути можна тут же.', 'Hidden parts are not deleted: data stays, and you can turn them back on here.')}</p>`;
        if (window.orderSettings) window.orderSettings();
      }
      function unused() { const { c } = counts(); return ITEMS.filter(([k, , opt]) => opt && !c[k]).map(x => x[0]); }

      apply();
      document.addEventListener('DOMContentLoaded', () => { apply(); wrapLedger(); });
      onRender(function () { wrapLedger(); });
      window.__usage = { hit, counts, hidden, setHidden, render };
    })();
