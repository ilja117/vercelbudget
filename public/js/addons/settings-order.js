/* UsBudget — доповнення #usbudget-settings-order (v6.45.9, крок 6 розділення: перенесено з index.html як є; реєструється через onRender/onTab/onPersonal). */
    // v6.18: налаштування по групах. Картки знаходимо за id (текст перекладається, id — ні).
    (function () {
      const GROUPS = [
        ['Пара і бюджет', ['set-partners', 'set-finance', 'set-cats']],
        ['Телефон і сповіщення', ['app-card', 'ib-setup']],
        ['Вигляд', ['set-theme', 'g-lang', 'g-usage']],
        ['Безпека і копії', ['g-account-card', 'set-pin', 'set-autobk', 'set-file']]
      ];
      function orderSettings() {
        const tab = document.getElementById('tab-settings'); if (!tab) return;
        const head = document.getElementById('set-couple'); if (head) head.style.display = 'none'; // замість нього — заголовки груп
        GROUPS.forEach(([title, ids], i) => {
          let h = document.getElementById('set-g' + i);
          if (!h) { h = document.createElement('h2'); h.id = 'set-g' + i; h.className = 'text-xs uppercase tracking-wide text-slate-500 font-semibold px-1 pt-2'; h.textContent = title; }
          tab.appendChild(h);
          ids.forEach(id => { const el = document.getElementById(id); if (el) tab.appendChild(el); });
        });
      }
      onTab(function (t) { if (t === 'settings') orderSettings(); });
      document.addEventListener('DOMContentLoaded', () => setTimeout(orderSettings, 0));
      window.orderSettings = orderSettings;
    })();
