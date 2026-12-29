/* UsBudget — свята й річниці, допоміжні (esc, sumBy…), основа перемальовування renderBase, PIN-замок особистих сторінок (initPrivacy, isLocked), нормалізація дат.
   v6.46.1 (пункт 8): цілий вбудований <script> з index.html перенесено як є на те саме місце — порядок і поведінка ті самі. */
    // --- v4.3: свята, річниці та сезонні «моменти» ---
    // Православна Пасха за юліанською пасхалією, переведена в григоріанський календар (+13 діб, 1900–2099)
    function easterDate(y) {
      const a = y % 4, b = y % 7, c = y % 19, d = (19 * c + 15) % 30, e = (2 * a + 4 * b - d + 34) % 7;
      return new Date(y, Math.floor((d + e + 114) / 31) - 1, ((d + e + 114) % 31) + 1 + 13);
    }
    function nthWeekday(y, month, weekday, n) {
      const shift = (weekday - new Date(y, month, 1).getDay() + 7) % 7;
      return new Date(y, month, 1 + shift + (n - 1) * 7);
    }
    const yearsWord = n => { const m = n % 100, l = n % 10; return (m > 10 && m < 15) ? 'років' : l === 1 ? 'рік' : (l >= 2 && l <= 4) ? 'роки' : 'років'; };

    function getMoment(now) {
      const y = now.getFullYear(), day = new Date(y, now.getMonth(), now.getDate()), md = toLocalISO(day).slice(5);
      const s = state.settings || {};
      const same = str => !!str && str.length >= 10 && str.slice(5, 10) === md;
      const p1 = esc(getPartner1Name()), p2 = esc(getPartner2Name());

      if (same(s.anniversaryDate)) {
        const yrs = y - parseInt(s.anniversaryDate.slice(0, 4), 10);
        return { id: 'anniversary', pal: 'valentine', emoji: '💖', msg: `Вітаємо з річницею, ${p1} та ${p2}!${yrs > 0 ? ` ${yrs} ${yearsWord(yrs)} разом.` : ''} Любові та щастя на довгі роки.` };
      }
      if (same(s.partner1Bday)) return { id: 'bday1', pal: 'party', emoji: '🎂', msg: `З Днем народження, ${p1}! Нехай збуваються всі мрії.` };
      if (same(s.partner2Bday)) return { id: 'bday2', pal: 'party', emoji: '🎂', msg: `З Днем народження, ${p2}! Натхнення, здоров'я та приємних сюрпризів.` };

      const list = [
        { at: new Date(y, 0, 1), before: 1, after: 1, id: 'newyear', pal: 'newyear', emoji: '🎆', msg: 'З Новим роком! Нехай цей рік буде щедрим на радість і спільні плани.' },
        { at: new Date(y, 11, 6), before: 0, after: 0, id: 'nicholas', pal: null, emoji: '🎁', msg: 'З Днем святого Миколая! Чудових подарунків і гарного настрою.' },
        { at: new Date(y, 11, 25), before: 1, after: 1, id: 'christmas', pal: 'christmas', emoji: '🎄', msg: 'З Різдвом Христовим! Затишку й тепла вашій родині.' },
        { at: new Date(y, 1, 14), before: 1, after: 0, id: 'valentine', pal: 'valentine', emoji: '💘', msg: 'З Днем закоханих! Нехай у вас завжди буде що святкувати разом.' },
        { at: new Date(y, 2, 8), before: 1, after: 0, id: 'womens', pal: 'womens', emoji: '🌼', msg: 'З 8 Березня! Весняного настрою та теплих слів.' },
        { at: easterDate(y), before: 1, after: 1, id: 'easter', pal: 'easter', emoji: '🐣', msg: 'Христос воскрес! Світлого Великодня вам і вашим рідним.' },
        { at: nthWeekday(y, 4, 0, 2), before: 0, after: 0, id: 'mother', pal: 'mother', emoji: '💐', msg: 'З Днем матері! Дякуємо за любов і турботу.' },
        { at: nthWeekday(y, 4, 4, 3), before: 0, after: 0, id: 'vyshyvanka', pal: 'vyshyvanka', emoji: '🧵', msg: 'З Днем вишиванки! Носіть свою історію з гордістю.' },
        { at: new Date(y, 5, 28), before: 0, after: 0, id: 'constitution', pal: 'flag', emoji: '💙💛', msg: 'З Днем Конституції України!' },
        { at: new Date(y, 7, 24), before: 0, after: 0, id: 'independence', pal: 'flag', emoji: '💙💛', msg: 'З Днем Незалежності України! Слава Україні!' },
        { at: new Date(y, 9, 1), before: 0, after: 0, id: 'defenders', pal: null, emoji: '💙💛', msg: 'З Днем захисників і захисниць України! Дякуємо за можливість жити, працювати й будувати плани.' },
        { at: new Date(y, 9, 31), before: 0, after: 0, id: 'halloween', pal: 'halloween', emoji: '🎃', msg: 'Щасливого Геловіну! Солодощів без перевитрат.' }
      ];
      return list.find(h => day >= new Date(h.at.getFullYear(), h.at.getMonth(), h.at.getDate() - h.before) && day <= new Date(h.at.getFullYear(), h.at.getMonth(), h.at.getDate() + h.after)) || null;
    }

    function checkHolidaysAndAnniversaries() {
      const root = document.documentElement, box = document.getElementById('holiday-banner-container');
      const mom = getMoment(new Date());
      let pref = 'off'; try { pref = localStorage.getItem('usbudget_theme') || 'off'; } catch (e) {}
      // Палітра моменту діє лише при автоматичній темі
      root.removeAttribute('data-moment'); // v6.41: палітру свята дає сама тема (h-*) у «Авто»
      if (window.usbThemeApply) window.usbThemeApply();
      const logo = document.getElementById('app-logo');

      if (!box) return;
      if (pref === 'off') { box.innerHTML = ''; return; }
      let dismissed = ''; try { dismissed = localStorage.getItem('usbudget_banner_dismissed') || ''; } catch (e) {}
      const key = mom ? mom.id + '-' + new Date().getFullYear() : '';
      // v6.41: у день народження чи річниці — конфеті раз на день
      if (mom && /^(bday1|bday2|anniversary)$/.test(mom.id)) { let seen = ''; try { seen = localStorage.getItem('usbudget_party_fx') || ''; } catch (e) {} const today = getTodayString(); if (seen !== today && window.usbConfetti) { try { localStorage.setItem('usbudget_party_fx', today); } catch (e) {} setTimeout(() => window.usbConfetti(), 900); } }
      if (!mom || dismissed === key) { box.innerHTML = ''; return; }
      box.innerHTML = `
        <div class="p-3.5 sm:p-4 rounded-2xl flex items-center gap-3 g-on-pop" style="background: var(--g-pop);">
          <span class="shrink-0 inline-flex">${(window.usbHolidayCoin && usbHolidayCoin(36)) || ICON('sparkle', 22)}</span>
          <p class="flex-1 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white">${mom.msg}</p>
          <button type="button" onclick="dismissBanner('${key}')" aria-label="Закрити" class="shrink-0 w-9 h-9 rounded-xl text-slate-500 hover:bg-black/5 dark:hover:bg-white/10 transition">✕</button>
        </div>`;
    }
    function dismissBanner(key) { try { localStorage.setItem('usbudget_banner_dismissed', key); } catch (e) {} checkHolidaysAndAnniversaries(); }

    function renderBase() {
      const curr = getCurrency();
      updateFormOptions();
      populateSettingsForm();
      checkHolidaysAndAnniversaries();

      const periodIncomes = filterByPeriod(state.incomes);
      const periodExpenses = filterByPeriod(state.expenses);
      refreshToolbars();
      const listInc = applyListFilter(listFilters.incomes, periodIncomes), listExp = applyListFilter(listFilters.expenses, periodExpenses);
      toolbarSummary('incomes', listInc, periodIncomes, curr);
      toolbarSummary('expenses', listExp, periodExpenses, curr);

      // Доходи (таблиця та мобільні картки)
      const incTable = document.getElementById('incomes-table-body');
      const incMob = document.getElementById('incomes-mobile-list');

      const incHtml = listInc.length ? listInc.map(i => `
        <tr class="border-b border-slate-100 dark:border-slate-800/60">
          <td class="py-3 text-xs text-slate-500">${dayLabel(i.date) || '—'}</td>
          <td class="py-3 font-medium">${formatPartnerBadge(i.partner)}</td>
          <td class="py-3">${esc(i.source)}</td>
          <td class="py-3 font-semibold text-emerald-600">+${i.amount.toLocaleString(APP_LOCALE)}\u00a0${curr}</td>
          <td class="py-3 text-right whitespace-nowrap"><button onclick="openEdit('income', '${i.id}')" class="text-pink-600 text-xs font-medium inline-block py-2 px-2 -mr-2">Редагувати</button></td>
        </tr>
      `).join('') : `<tr><td colspan="5" class="py-4 text-center text-slate-400 text-xs">Немає записів за період</td></tr>`;
      if (incTable) incTable.innerHTML = incHtml;

      if (incMob) {
        incMob.innerHTML = listInc.length ? listInc.map(i => `
          <div class="p-3 rounded-xl border bg-slate-50 dark:bg-slate-900/40 flex justify-between items-center text-xs">
            <div>
              <div class="flex items-center gap-2 mb-1">
                ${formatPartnerBadge(i.partner)}
                <span class="text-xs text-slate-400">${dayLabel(i.date)}</span>
              </div>
              <span class="font-bold text-sm text-slate-900 dark:text-white">${esc(i.source)}</span>
            </div>
            <div class="text-right">
              <span class="font-bold text-emerald-600 text-sm block">+${i.amount.toLocaleString(APP_LOCALE)}\u00a0${curr}</span>
              <span class="block mt-1"><button onclick="openEdit('income', '${i.id}')" class="text-pink-600 text-xs font-medium inline-block py-2 px-2 -mr-2">Редагувати</button></span>
            </div>
          </div>
        `).join('') : `<p class="text-center text-slate-400 text-xs py-4">Немає доходів за період</p>`;
      }

      // Витрати (таблиця та мобільні картки)
      const expTable = document.getElementById('expenses-table-body');
      const expMob = document.getElementById('expenses-mobile-list');

      const expHtml = listExp.length ? listExp.map(e => `
        <tr class="border-b border-slate-100 dark:border-slate-800/60">
          <td class="py-3 text-xs text-slate-500">${dayLabel(e.date) || '—'}</td>
          <td class="py-3 font-medium">${esc(e.title)}${typeof reactChip === 'function' ? reactChip(e) : ''}</td>
          <td class="py-3"><span class="px-2.5 py-1 rounded-lg text-xs bg-slate-100 dark:bg-slate-700">${esc(e.category)}</span></td>
          <td class="py-3">${formatPartnerBadge(e.payer)}</td>
          <td class="py-3 text-xs text-slate-500">${getSplitName(e.split)}</td>
          <td class="py-3 font-semibold text-rose-600">-${e.amount.toLocaleString(APP_LOCALE)}\u00a0${curr}</td>
          <td class="py-3 text-right whitespace-nowrap"><button onclick="openEdit('expense', '${e.id}')" class="text-pink-600 text-xs font-medium inline-block py-2 px-2 -mr-2">Редагувати</button></td>
        </tr>
      `).join('') : `<tr><td colspan="7" class="py-4 text-center text-slate-400 text-xs">Немає записів за період</td></tr>`;
      if (expTable) expTable.innerHTML = expHtml;

      if (expMob) {
        // v6.39: один рядок на витрату — значок платника, назва, дата й категорія, сума; дотик — редагувати
        const payIc = v => { const k = slotFrom(v, getPartner1Name(), getPartner2Name()); return k === 'p1' || k === 'p2' ? mono(k) : `<span class="g-mono" style="background:${k === 'adj' ? 'var(--g-soft)' : 'var(--g-ink)'};color:${k === 'adj' ? 'var(--g-ink)' : 'var(--g-card)'}">${ICON(k === 'adj' ? 'settings' : 'card', 16)}</span>`; };
        expMob.innerHTML = listExp.length ? listExp.map(e => `
          <button type="button" onclick="openEdit('expense', '${e.id}')" class="g-exp-row" aria-label="${esc((e.title || e.category) + ', ' + nameOf(e.payer))}">
            <span class="g-exp-ic" title="${esc(nameOf(e.payer))}">${payIc(e.payer)}</span>
            <span class="flex-1 min-w-0 text-left"><span class="block font-semibold truncate">${esc(e.title || e.category)}</span><span class="block text-xs text-slate-500 truncate">${dayLabel(e.date)}${e.title && e.category && e.title !== e.category ? ' · ' + esc(e.category) : ''}</span>${typeof reactChip === 'function' && e.react ? `<span class="block">${reactChip(e)}</span>` : ''}</span>
            <span class="g-num whitespace-nowrap" style="font-size:15px">−${e.amount.toLocaleString(APP_LOCALE)}\u00a0${curr}</span>
          </button>
        `).join('') : `<p class="text-center text-slate-400 text-xs py-4">Немає витрат за період</p>`;
      }

      const totalIncome = periodIncomes.reduce((s, i) => s + i.amount, 0);
      const totalExpenses = periodExpenses.filter(e => e.kind !== 'savings').reduce((s, e) => s + e.amount, 0);
      const savings = Math.max(0, totalIncome - totalExpenses);
      const savingsRate = totalIncome > 0 ? Math.round((savings / totalIncome) * 100) : 0;

      document.getElementById('kpi-income').innerText = totalIncome.toLocaleString(APP_LOCALE) + '\u00a0' + curr;
      document.getElementById('kpi-expenses').innerText = totalExpenses.toLocaleString(APP_LOCALE) + '\u00a0' + curr;
      document.getElementById('kpi-savings-rate').innerText = savingsRate + '%';

      calculateSettlement(totalIncome, curr, periodIncomes, periodExpenses);
      // v6.43.4: сторінки партнерів малюємо, лише коли їх видно (switchTab малює при відкритті)
      if (!persDrawn || activeTabId === 'p1' || activeTabId === 'p2') { persDrawn = true; renderPersonalTabs(); }
      updatePrivacyStatus();
      renderFixedExpenses();
      renderDashboardLimits();
      renderCategoryLimitsEditor();
      renderGoals();
    }

    const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const sumBy = (arr, fn) => arr.reduce((s, x) => s + fn(x), 0);

    // v6.16: службове особистої вкладки (свій період, PIN, категорії) — під кнопкою «Налаштувати».
    // Увімкнений «Свій період» видно завжди, щоб було ясно, за які дати рахується.
    const ppSetupOpen = {};
    function applyPersonalSetup(k, rangeOn) {
      const open = !!ppSetupOpen[k], box = document.getElementById(`pp-${k}-setup`);
      if (!box) return;
      box.hidden = !open && !rangeOn;
      ['pinbox', 'cats-card'].forEach(id => { const el = document.getElementById(`pp-${k}-${id}`); if (el) el.style.display = open ? '' : 'none'; }); // клас flex перебиває hidden
    }
    function togglePersonalSetup(k) {
      ppSetupOpen[k] = !ppSetupOpen[k];
      renderPersonalTabs();
      if (ppSetupOpen[k]) { const el = document.getElementById(`pp-${k}-setup`); if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
    }

    function buildPersonalShells() {
      const card = 'bg-white dark:bg-slate-800/80 p-4 sm:p-6 rounded-2xl border shadow-xs';
      const inp = 'w-full p-3 sm:p-2.5 rounded-xl border bg-slate-50 dark:bg-slate-900 text-sm';
      const lbl = 'block text-xs font-medium mb-1.5 text-slate-600 dark:text-slate-300';
      const btn = 'w-full bg-pink-500 hover:bg-pink-600 text-white font-semibold py-3 sm:py-2.5 px-4 rounded-xl text-sm shadow-sm min-h-[48px] sm:min-h-[40px]';
      const th = 'pb-3 font-semibold';

      ['p1', 'p2'].forEach(k => {
        const el = document.getElementById('tab-' + k);
        if (!el) return;
        el.innerHTML = `
          <div id="pp-${k}-lock" class="pp-lockbox hidden"></div>
          <div id="pp-${k}-head" class="${card} flex flex-row items-center justify-between gap-3"></div>
          <div id="pp-${k}-kpi" class="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"></div>

          <div id="pp-${k}-setup" class="space-y-4 sm:space-y-6" data-fold="0" hidden>
          <div id="pp-${k}-range" class="${card}" data-fold="0"></div>
          <div id="pp-${k}-pinbox" class="${card} flex items-center justify-between gap-3" data-fold="0"></div>
          <div id="pp-${k}-cats-card" class="${card} space-y-4" data-fold="0">
            <div class="flex justify-between items-center border-b pb-3 flex-wrap gap-2">
              <h3 class="text-sm sm:text-base font-bold flex items-center gap-2"><span>🏷️</span> Власні категорії та ліміти</h3>
              <form onsubmit="addPersonalCategory('${k}', event)" class="flex gap-2 w-full sm:w-auto">
                <input type="text" id="pp-${k}-new-cat" placeholder="Нова категорія..." class="p-2.5 text-xs rounded-xl border bg-slate-50 dark:bg-slate-900 flex-1 sm:w-48">
                <button type="submit" class="bg-slate-800 text-white px-3.5 py-2.5 rounded-xl text-xs shrink-0">+ Додати</button>
              </form>
            </div>
            <div id="pp-${k}-categories-limits" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"></div>
          </div>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
            <div class="${card}" data-fold="0">
              <h3 class="text-base sm:text-lg font-bold mb-3 sm:mb-4">Мої витрати</h3>
              <div class="overflow-x-auto custom-scrollbar">
                <table class="w-full text-left text-sm hidden sm:table">
                  <thead><tr class="border-b text-slate-500"><th class="${th}">Дата</th><th class="${th}">Назва</th><th class="${th}">Категорія</th><th class="${th}">Сума</th><th class="${th} text-right">Дії</th></tr></thead>
                  <tbody id="pp-${k}-exp-body"></tbody>
                </table>
                <div id="pp-${k}-exp-mob" class="space-y-2 sm:hidden"></div>
              </div>
            </div>
            <div class="${card}" data-fold="0">
              <h3 class="text-base sm:text-lg font-bold mb-3 sm:mb-4">Мої доходи</h3>
              <div class="overflow-x-auto custom-scrollbar">
                <table class="w-full text-left text-sm hidden sm:table">
                  <thead><tr class="border-b text-slate-500"><th class="${th}">Дата</th><th class="${th}">Джерело</th><th class="${th}">Сума</th><th class="${th} text-right">Дії</th></tr></thead>
                  <tbody id="pp-${k}-inc-body"></tbody>
                </table>
                <div id="pp-${k}-inc-mob" class="space-y-2 sm:hidden"></div>
              </div>
            </div>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
            <div class="${card} space-y-4">
              <div class="flex justify-between items-center border-b pb-3">
                <h3 class="text-sm sm:text-base font-bold flex items-center gap-2"><span>💎</span> Особисті цілі</h3>
                <span class="text-[11px] text-slate-400">Скарбнички</span>
              </div>
              <form onsubmit="addPersonalGoal('${k}', event)" class="flex flex-wrap gap-2">
                <input type="text" id="pp-${k}-goal-title" required placeholder="Назва (iPad)" class="flex-1 min-w-[10rem] ${inp}">
                <input type="number" id="pp-${k}-goal-target" min="1" required placeholder="Ціль ₴" class="w-28 ${inp}">
                <button type="submit" class="bg-slate-800 text-white font-medium px-4 rounded-xl text-xs shrink-0 min-h-[44px]">+ Додати</button>
              </form>
              <div id="pp-${k}-goals-list" class="space-y-3 pt-1"></div>
            </div>

            <div class="${card} space-y-4">
              <div class="flex justify-between items-center border-b pb-3">
                <h3 class="text-sm sm:text-base font-bold flex items-center gap-2"><span>🔄</span> Мої регулярні</h3>
                <span class="text-[11px] text-slate-400">Spotify, зал...</span>
              </div>
              <button type="button" onclick="switchTab('fixed')" class="w-full py-2.5 rounded-xl border text-xs font-semibold min-h-[44px]">+ Додати в «Регулярні»</button>
              <div id="pp-${k}-fixed-list" class="space-y-2 pt-1"></div>
            </div>
          </div>

          <!-- v6.50: форми сховано — те саме робить «+» («Витратили гроші» / «Отримали гроші»); id лишаються для personal.js -->
          <div class="hidden">
            <div class="${card}">
              <h3 class="text-base sm:text-lg font-bold mb-3 sm:mb-4">Додати особисту витрату</h3>
              <form onsubmit="addPersonalExpense('${k}', event)" class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div><label class="${lbl}">Дата</label><input type="date" id="pp-${k}-exp-date" required value="${getTodayString()}" class="${inp}"></div>
                <div><label class="${lbl}">Назва</label><input type="text" id="pp-${k}-exp-title" required placeholder="Покупка" class="${inp}"></div>
                <div><label class="${lbl}">Сума (<span class="currency-symbol">₴</span>)</label><input type="number" id="pp-${k}-exp-amount" min="0.01" step="any" inputmode="decimal" required placeholder="800" class="${inp}"></div>
                <div class="sm:col-span-2"><label class="${lbl}">Категорія</label><select id="pp-${k}-exp-cat" class="${inp}"></select></div>
                <div class="flex items-end pt-1"><button type="submit" class="${btn}">+ Додати</button></div>
              </form>
            </div>

            <div class="${card}">
              <h3 class="text-base sm:text-lg font-bold mb-3 sm:mb-4">Додати власний дохід</h3>
              <form onsubmit="addPersonalIncome('${k}', event)" class="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div><label class="${lbl}">Дата</label><input type="date" id="pp-${k}-inc-date" required value="${getTodayString()}" class="${inp}"></div>
                <div><label class="${lbl}">Джерело</label><input type="text" id="pp-${k}-inc-source" required placeholder="Підробіток" class="${inp}"></div>
                <div><label class="${lbl}">Сума (<span class="currency-symbol">₴</span>)</label><input type="number" id="pp-${k}-inc-amount" min="0.01" step="any" inputmode="decimal" required placeholder="2000" class="${inp}"></div>
                <div class="flex items-end pt-1"><button type="submit" class="${btn}">+ Додати</button></div>
              </form>
            </div>
          </div>

          <div id="pp-${k}-struct" class="${card}">
            <h3 class="font-bold text-sm sm:text-base mb-3 sm:mb-4 flex items-center gap-2"><span>🍰</span> Структура особистих витрат</h3>
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
              <div class="relative h-56 sm:h-64"><canvas id="pp-${k}-chart"></canvas></div>
              <div id="pp-${k}-cats" class="space-y-3"></div>
            </div>
          </div>
        `;
      });
    }

    const unlocked = {};
    try { Object.assign(unlocked, JSON.parse(sessionStorage.getItem('usbudget_unlocked') || '{}')); } catch (e) {}
    let lastActivity = Date.now();
    const pinOf = k => (state.settings && state.settings.pins && state.settings.pins[k]) || null;
    const isLocked = k => !!pinOf(k) && !unlocked[k];
    const saveUnlocked = () => { try { sessionStorage.setItem('usbudget_unlocked', JSON.stringify(unlocked)); } catch (e) {} };

    async function pinHash(pin, salt) {
      const data = new TextEncoder().encode(salt + ':' + pin);
      if (window.crypto && crypto.subtle) {
        const buf = await crypto.subtle.digest('SHA-256', data);
        return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
      }
      let h = 5381; data.forEach(c => { h = ((h << 5) + h + c) >>> 0; });
      return 'f' + h.toString(16);
    }

    function initPrivacy() {
      ['click', 'keydown', 'touchstart', 'mousemove'].forEach(ev => document.addEventListener(ev, () => { lastActivity = Date.now(); }, { passive: true }));
      setInterval(() => {
        if (Date.now() - lastActivity < 5 * 60 * 1000) return;
        ['p1', 'p2'].forEach(k => { if (pinOf(k) && unlocked[k]) lockPartner(k); });
      }, 30000);
    }

    function renderLockBox(k) {
      const box = document.getElementById(`pp-${k}-lock`), el = document.getElementById('tab-' + k);
      if (!box || !el) return;
      const locked = isLocked(k);
      el.classList.toggle('pp-locked', locked);
      box.classList.toggle('hidden', !locked);
      if (!locked) return;
      if (!box.dataset.ready) {
        box.dataset.ready = '1';
        box.innerHTML = `
          <div class="bg-white dark:bg-slate-800 p-6 sm:p-8 rounded-2xl border shadow-xl max-w-sm mx-auto text-center space-y-4">
            <div class="flex justify-center">${ICON('lock', 40)}</div>
            <h3 id="pp-${k}-lock-title" class="text-lg font-bold"></h3>
            <input type="password" inputmode="numeric" maxlength="8" id="pp-${k}-pin" autocomplete="off" onkeydown="if(event.key==='Enter')unlockPartner('${k}')" class="w-full p-3.5 rounded-xl border bg-slate-50 dark:bg-slate-900 text-center text-lg tracking-widest">
            <button onclick="unlockPartner('${k}')" class="w-full bg-pink-500 hover:bg-pink-600 text-white font-semibold py-3 rounded-xl text-sm shadow-sm min-h-[48px]">Розблокувати</button>
            <p id="pp-${k}-pin-err" class="text-xs text-rose-500 min-h-4"></p>
            <button onclick="forgotPin('${k}')" class="text-xs text-slate-500 hover:underline">Забули PIN?</button>
          </div>`;
      }
    }

    async function unlockPartner(k) {
      const rec = pinOf(k), inp = document.getElementById(`pp-${k}-pin`);
      if (!rec || !inp) return;
      if (await pinHash(inp.value, rec.salt) === rec.hash) {
        unlocked[k] = true; saveUnlocked(); inp.value = ''; renderPersonalTabs();
      } else { const er = document.getElementById(`pp-${k}-pin-err`); if (er) er.innerText = 'Невірний PIN'; inp.value = ''; inp.focus();
        // v6.58: поле тремтить, телефон коротко вібрує
        inp.classList.remove('g-shake'); void inp.offsetWidth; inp.classList.add('g-shake');
        try { if (navigator.vibrate) navigator.vibrate([40, 40, 40]); } catch (e) {} }
    }

    function lockPartner(k) {
      delete unlocked[k]; saveUnlocked();
      ['head', 'range', 'kpi', 'inc-body', 'exp-body', 'cats', 'goals-list', 'fixed-list', 'categories-limits'].forEach(id => { const e = document.getElementById(`pp-${k}-${id}`); if (e) e.innerHTML = ''; });
      if (personalCharts[k]) { personalCharts[k].destroy(); delete personalCharts[k]; }
      renderPersonalTabs();
    }

    function buildPrivacySettings() {
      const host = document.getElementById('privacy-settings');
      if (!host) return;
      const inp = 'w-full p-3 sm:p-2.5 rounded-xl border bg-slate-50 dark:bg-slate-900 text-sm';
      host.innerHTML = ['p1', 'p2'].map(k => `
        <div class="p-4 sm:p-5 rounded-2xl border space-y-3">
          <div class="flex justify-between items-center"><span id="pin-name-${k}" class="font-semibold text-sm">${esc(k === 'p1' ? getPartner1Name() : getPartner2Name())}</span><span id="pin-st-${k}" class="text-xs"></span></div>
          <input type="password" inputmode="numeric" maxlength="8" id="pin-cur-${k}" placeholder="Поточний PIN" class="${inp}">
          <input type="password" inputmode="numeric" maxlength="8" id="pin-new-${k}" placeholder="Новий PIN (4-8 цифр)" class="${inp}">
          <div class="flex gap-2 pt-1">
            <button type="button" onclick="savePin('${k}')" class="flex-1 bg-pink-500 text-white py-3 rounded-xl text-sm font-semibold min-h-[44px]">Зберегти</button>
            <button type="button" onclick="removePin('${k}')" class="px-4 py-3 text-rose-600 border rounded-xl text-sm min-h-[44px]">Прибрати</button>
          </div>
        </div>`).join('');
    }

    function updatePrivacyStatus() {
      ['p1', 'p2'].forEach(k => {
        const has = !!pinOf(k), st = document.getElementById(`pin-st-${k}`);
        if (!st) return;
        st.innerHTML = has ? ICON('lock', 14) + ' Захищено' : ICON('unlock', 14) + ' Без захисту';
        st.className = 'text-xs inline-flex items-center gap-1 font-semibold';
        const nm = document.getElementById('pin-name-' + k); if (nm) nm.textContent = nameOf(k);
        document.getElementById(`pin-cur-${k}`).classList.toggle('hidden', !has);
      });
    }

    const PERS_KEYS = ['personalGoals', 'personalFixed', 'personalCategories', 'personalCategoryLimits', 'personalModes', 'personalAnchor', 'personalLimitKind'];
    const FREQ = { week: 'Щотижня', month: 'Щомісяця', quarter: 'Щокварталу', year: 'Щороку' };

    // v6.19: дата в списках як на головній — «20 лис»; інший рік — «20.11.2025»
    function dayLabel(iso) {
      const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
      if (!m) return iso ? esc(String(iso)) : '';
      // v6.56: «Сьогодні» / «Вчора» замість дати
      const t = toLocalISO(new Date()), d = m[0];
      if (d === t) return 'Сьогодні';
      if (d === addDays(t, -1)) return 'Вчора';
      return m[1] === String(new Date().getFullYear()) ? Number(m[3]) + ' ' + ['січ', 'лют', 'бер', 'кві', 'тра', 'чер', 'лип', 'сер', 'вер', 'жов', 'лис', 'гру'][Number(m[2]) - 1] : m[3] + '.' + m[2] + '.' + m[1];
    }

    function dateInPeriod() {
      const { start, end } = getPeriodRange(), n = new Date();
      return (n >= start && n <= end) ? toLocalISO(n) : toLocalISO(start);
    }

    function normalizeDates() {
      const t = getTodayString(); let changed = false;
      ['incomes', 'expenses', 'personalIncomes', 'personalExpenses'].forEach(p => (state[p] || []).forEach(x => { if (!x.date) { x.date = t; changed = true; } }));
      return changed;
    }

    function stripLocked(src) {
      const c = JSON.parse(JSON.stringify(src));
      ['p1', 'p2'].filter(isLocked).forEach(k => {
        c.personalIncomes = (c.personalIncomes || []).filter(x => x.owner !== k);
        c.personalExpenses = (c.personalExpenses || []).filter(x => x.owner !== k);
        c.goals = (c.goals || []).filter(g => g.scope !== k);
        c.fixedExpenses = (c.fixedExpenses || []).filter(f => f.scope !== k);
        PERS_KEYS.forEach(p => { if (c[p]) delete c[p][k]; });
      });
      if (c.settings) delete c.settings.pins;
      return c;
    }

    function protectLocked(prev, locked) {
      if (!state.settings) state.settings = Object.assign({}, defaultSettings);
      migrateGoals();
      migrateToV4();
      migrateV41();
      if (prev.settings && prev.settings.pins) state.settings.pins = prev.settings.pins; else delete state.settings.pins;
      if (prev.settings && prev.settings.inboxKeys) state.settings.inboxKeys = prev.settings.inboxKeys; // посилання телефонів не ламати
      locked.forEach(k => {
        ['personalIncomes', 'personalExpenses'].forEach(p => { state[p] = (prev[p] || []).filter(x => x.owner === k).concat((state[p] || []).filter(x => x.owner !== k)); });
        state.goals = (prev.goals || []).filter(g => g.scope === k).concat((state.goals || []).filter(g => g.scope !== k));
        state.fixedExpenses = (prev.fixedExpenses || []).filter(f => f.scope === k).concat((state.fixedExpenses || []).filter(f => f.scope !== k));
        PERS_KEYS.forEach(p => { if (prev[p] && prev[p][k] !== undefined) { state[p] = Object.assign({}, state[p]); state[p][k] = prev[p][k]; } });
      });
    }

    async function checkCurrentPin(k) {
      const rec = pinOf(k);
      if (!rec) return true;
      const cur = document.getElementById(`pin-cur-${k}`);
      if (cur && await pinHash(cur.value, rec.salt) === rec.hash) return true;
      showModal('Увага', 'Поточний PIN невірний.');
      return false;
    }

    async function savePin(k) {
      const n1 = document.getElementById(`pin-new-${k}`);
      if (!(await checkCurrentPin(k))) return;
      if (!/^\d{4,8}$/.test(n1.value)) { showModal('Увага', 'PIN має бути від 4 до 8 цифр.'); return; }
      const salt = Math.random().toString(36).slice(2) + Date.now().toString(36);
      state.settings.pins = Object.assign({}, state.settings.pins, { [k]: { salt, hash: await pinHash(n1.value, salt) } });
      unlocked[k] = true; saveUnlocked(); n1.value = '';
      const c = document.getElementById(`pin-cur-${k}`); if (c) c.value = '';
      saveToCloud(); renderAll();
      showModal('Збережено', 'PIN встановлено!');
    }

    async function removePin(k) {
      if (!pinOf(k)) return;
      if (!(await checkCurrentPin(k))) return;
      delete state.settings.pins[k]; delete unlocked[k]; saveUnlocked();
      const c = document.getElementById(`pin-cur-${k}`); if (c) c.value = '';
      saveToCloud(); renderAll();
      showModal('Готово', 'PIN знято.');
    }

    function forgotPin(k) {
      const name = k === 'p1' ? getPartner1Name() : getPartner2Name();
      showConfirmModal('Скинути PIN?', `Скидання PIN видалить особисті дані розділу «${name}». Спільні дані не зачіпаються.`, () => {
        state.personalIncomes = (state.personalIncomes || []).filter(x => x.owner !== k);
        state.personalExpenses = (state.personalExpenses || []).filter(x => x.owner !== k);
        state.goals = (state.goals || []).filter(g => g.scope !== k);
        state.fixedExpenses = (state.fixedExpenses || []).filter(f => f.scope !== k);
        ['personalGoals', 'personalFixed'].forEach(p => { if (state[p]) state[p][k] = []; });
        ['personalCategories', 'personalCategoryLimits', 'personalLimitKind'].forEach(p => { if (state[p]) delete state[p][k]; });
        state.limitMoves = (state.limitMoves || []).filter(m => m.scope !== k);
        if (state.settings.pins) delete state.settings.pins[k];
        delete unlocked[k]; saveUnlocked();
        saveToCloud(); renderAll();
      }, 'Видалити й скинути', true);
    }

    function buildFixedPayerField() {
      const sc = document.getElementById('fx-scope');
      if (!sc || document.getElementById('fx-payer')) return;
      const host = (sc.parentElement && sc.parentElement.querySelector('label')) ? sc.parentElement : sc;
      host.insertAdjacentHTML('afterend', '<div><label class="block text-xs font-medium mb-1.5 text-slate-600 dark:text-slate-300">Платить (для спільних)</label><select id="fx-payer" class="w-full p-3 sm:p-2.5 rounded-xl border bg-slate-50 dark:bg-slate-900 text-sm"></select></div>');
    }
