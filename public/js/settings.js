/* UsBudget — налаштування (v6.45.7, крок 5g розділення; раніше в головному скрипті index.html): форма (populateSettingsForm + доповнення v4.3),
   партнери (savePartnerSettings, renamePartnerRefs), категорії, фінансові параметри (saveFinanceSettings), JSON-копія, очищення,
   confirmResetToDemo (потрібна заглушці перегляду). Стоїть на місці першого шматка: populateSettingsForm далі доповнює головний скрипт (v4.3.1). Відступи як в index.html. */
    function populateSettingsForm() {
      const s = state.settings || defaultSettings;
      document.getElementById('settings-p1-name').value = s.partner1 || 'Партнер 1';
      document.getElementById('settings-p2-name').value = s.partner2 || 'Партнер 2';
      document.getElementById('settings-p1-avatar').value = s.partner1Avatar || '👩';
      document.getElementById('settings-p2-avatar').value = s.partner2Avatar || '👨';
      document.getElementById('settings-p1-bday').value = s.partner1Bday || '';
      document.getElementById('settings-p2-bday').value = s.partner2Bday || '';
      document.getElementById('settings-anniversary').value = s.anniversaryDate || '';
      document.getElementById('settings-p1-color').value = s.partner1Color || '#3B5BDB';
      document.getElementById('settings-p2-color').value = s.partner2Color || '#8FD3FF';
      document.getElementById('settings-currency').value = s.currency || '₴';
      document.getElementById('settings-default-split').value = s.defaultSplit || '50-50';
      updateSettingsPreviews();
      renderCategoriesList();
    }

    // Записи зберігають ім'я партнера текстом, тож після перейменування старі доходи й витрати
    // «губилися» з розрахунків. Переносимо всі посилання зі старого імені на нове.
    function renamePartnerRefs(map) {
      const keys = Object.keys(map).filter(k => map[k] !== k);
      if (!keys.length) return;
      const fix = r => { if (!r || typeof r !== 'object') return; ['partner', 'payer', 'from', 'to'].forEach(f => { if (keys.indexOf(r[f]) >= 0) r[f] = map[r[f]]; }); };
      COLL.forEach(c => (state[c] || []).forEach(r => { fix(r); (r.history || []).forEach(fix); }));
    }

    function savePartnerSettings(e, quiet) {
      if (e) e.preventDefault();
      const old1 = getPartner1Name(), old2 = getPartner2Name();
      const new1 = cleanLabel(document.getElementById('settings-p1-name').value, 40) || 'Партнер 1';
      const new2 = cleanLabel(document.getElementById('settings-p2-name').value, 40) || 'Партнер 2';
      if (new1 === new2) { showModal('Однакові імена', 'Імена партнерів мають відрізнятися: за ними застосунок розрізняє, хто платив.'); return; }
      state.settings.partner1 = new1;
      state.settings.partner2 = new2;
      renamePartnerRefs({ [old1]: new1, [old2]: new2 });
      state.settings.partner1Avatar = cleanLabel(document.getElementById('settings-p1-avatar').value, 8);
      state.settings.partner2Avatar = cleanLabel(document.getElementById('settings-p2-avatar').value, 8);
      state.settings.partner1Bday = document.getElementById('settings-p1-bday').value;
      state.settings.partner2Bday = document.getElementById('settings-p2-bday').value;
      state.settings.anniversaryDate = document.getElementById('settings-anniversary').value;
      state.settings.partner1Color = document.getElementById('settings-p1-color').value;
      state.settings.partner2Color = document.getElementById('settings-p2-color').value;
      saveToCloud(); renderAll();
      if (quiet) { const m = document.getElementById('pp-saved'); if (m) { m.textContent = 'Збережено'; m.style.opacity = '1'; clearTimeout(m._t); m._t = setTimeout(() => { m.style.opacity = '0'; }, 1600); } }
      else showModal('Збережено', 'Профілі та дати оновлено!');
    }

    function renderCategoriesList() {
      const container = document.getElementById('settings-categories-list');
      if (!container) return;
      const categories = getCategories();
      container.innerHTML = categories.map(cat => `
        <span class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-100 dark:bg-slate-700 border">
          <span>${esc(cat)}</span>
          ${catPencil('shared', cat)}
          <button type="button" data-cat-del="${esc(cat)}" class="text-slate-400 hover:text-rose-500 font-bold min-w-[32px] min-h-[32px]" aria-label="Видалити категорію ${esc(cat)}">✕</button>
        </span>
      `).join('');
    }

    function addCategory(e) {
      e.preventDefault();
      const input = document.getElementById('new-category-input'), val = input.value.trim();
      if (!val || val in {}) return;
      if (!state.settings.categories) state.settings.categories = [...defaultSettings.categories];
      if (state.settings.categories.includes(val)) { showModal('Увага', 'Категорія вже існує!'); return; }
      state.settings.categories.push(val);
      saveToCloud(); input.value = '';
      renderCategoriesList(); updateFormOptions();
    }

    // v6.80: за назвою, а не за номером (партнер міг змінити список); разом із категорією зникає її ліміт
    function deleteCategory(cat) {
      if (!Array.isArray(state.settings.categories)) state.settings.categories = getCategories().slice();
      if (state.settings.categories.length <= 1) { showModal('Увага', 'Залишіть хоча б одну категорію.'); return; }
      state.settings.categories = state.settings.categories.filter(c => c !== cat);
      dropGhostLimits(state);
      saveToCloud(); renderAll(); renderCategoriesList(); renderCategoryLimitsEditor(); updateFormOptions();
    }

    function resetCategoriesToDefault() {
      showConfirmModal('Відновлення', 'Відновити типові категорії? Ваші власні категорії зникнуть зі списку разом з їхніми лімітами, записи залишаться.', () => {
        state.settings.categories = [...defaultSettings.categories];
        dropGhostLimits(state);
        saveToCloud(); renderAll(); renderCategoriesList(); renderCategoryLimitsEditor(); updateFormOptions();
        showModal('Готово', 'Категорії відновлено!');
      });
    }

    function exportDataToJson() {
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(stripLocked(state), null, 2));
      const dl = document.createElement('a');
      dl.setAttribute("href", dataStr);
      dl.setAttribute("download", `usbudget_v4.3_${getTodayString()}.json`);
      document.body.appendChild(dl); dl.click(); dl.remove();
    }

    function importDataFromJson(event) {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const imp = JSON.parse(e.target.result);
          const listsOk = imp && typeof imp === 'object' && COLL.every(c => imp[c] === undefined || Array.isArray(imp[c])) && (imp.settings === undefined || isMap(imp.settings));
          if (listsOk && (imp.incomes || imp.expenses || imp.settings)) {
            pushBackup('перед масовою зміною');
        const prev = JSON.parse(JSON.stringify(state)), locked = ['p1', 'p2'].filter(isLocked);
            state = Object.assign(state, safeState(imp));
            protectLocked(prev, locked);
            saveToCloud(); renderAll();
            showModal('Успіх', 'Дані імпортовано!');
          } else { showModal('Помилка', 'Невірний формат.'); }
        } catch (err) { showModal('Помилка', err.message); }
      };
      reader.readAsText(file);
    }

    // Кнопки в інтерфейсі немає; демо-дані завантажує tools/preview/fakefb.js
    function confirmResetToDemo() {
      showConfirmModal('Демо-дані', 'Завантажити демо-записи?', () => {
        const t = getTodayString();
        pushBackup('перед масовою зміною');
        const prev = JSON.parse(JSON.stringify(state)), locked = ['p1', 'p2'].filter(isLocked);
        state.settings = { ...defaultSettings, partner1: 'Олена', partner2: 'Тарас', partner1Bday: '1998-05-14', partner2Bday: '1997-11-20', anniversaryDate: '2021-09-18', categoryLimits: { 'Оренда': 18000, 'Продукти': 10000, 'Ресторани': 5000 } };
        state.incomes = [{ id: '1', date: t, partner: 'Олена', source: 'Дизайн', amount: 48000 }, { id: '2', date: t, partner: 'Тарас', source: 'Розробка', amount: 55000 }];
        state.expenses = [{ id: '1', date: t, title: 'Оренда', category: 'Оренда', payer: 'Тарас', amount: 18000, split: 'proportional' }, { id: '2', date: t, title: 'Продукти', category: 'Продукти', payer: 'Олена', amount: 6400, split: '50-50' }];
        state.goals = [{ id: '1', title: 'Карпати', target: 35000, current: 22000, scope: 'shared', deadline: '2027-07-01', history: [{date: t, partner: 'Олена', amount: 12000}, {date: t, partner: 'Тарас', amount: 10000}] }];
        state.personalGoals = { p1: [{ id: 'p1_g1', title: 'Новий iPad', target: 20000, current: 8000 }], p2: [{ id: 'p2_g1', title: 'Плейстейшн', target: 18000, current: 12000 }] };
        state.personalFixed = { p1: [{ id: 'pf1', title: 'Spotify Premium', amount: 150, paidPeriods: [] }], p2: [{ id: 'pf2', title: 'YouTube Premium', amount: 200, paidPeriods: [] }] };
        protectLocked(prev, locked);
        saveToCloud(); renderAll();
        showModal('Готово', 'Демо-дані завантажено!');
      });
    }

    function confirmClearAllData() {
      showConfirmModal('Очищення', 'Видалити всі записи?', () => {
        pushBackup('перед масовою зміною');
        const prev = JSON.parse(JSON.stringify(state)), locked = ['p1', 'p2'].filter(isLocked);
        state.incomes = []; state.expenses = []; state.fixedExpenses = []; state.goals = []; state.personalIncomes = []; state.personalExpenses = []; state.contributions = []; state.settlements = [];
        state.personalGoals = { p1: [], p2: [] }; state.personalFixed = { p1: [], p2: [] };
        protectLocked(prev, locked);
        saveToCloud(); renderAll();
        showModal('Очищено', 'Усі записи видалено.');
      }, 'Очистити все', true);
    }

    // --- налаштування ---
    const populateSettingsFormV3 = populateSettingsForm;
    populateSettingsForm = function () {
      populateSettingsFormV3();
      const put = (id, v) => { const el = document.getElementById(id); if (el && document.activeElement !== el) el.value = v; };
      put('settings-p1-pct', getPct1());
      put('settings-card-start', state.settings.cardStart || 0);
      put('settings-model-start', state.settings.modelStart || '');
      put('settings-month-start', budgetStartDay());
      const l1 = document.getElementById('pct-label-p1');
      if (l1) l1.textContent = `Частка ${getPartner1Name()}, %`;
      const v2 = document.getElementById('pct-view-p2');
      if (v2) v2.textContent = `${getPartner2Name()}: ${100 - getPct1()}%`;
    };

    function saveFinanceSettings(e) {
      if (e) e.preventDefault();
      const v = id => (document.getElementById(id) || {}).value;
      state.settings.currency = v('settings-currency') || state.settings.currency;
      // v6.57: нова частка діє з початку поточного місяця; минулі місяці лишаються за старою (settings.pctFrom)
      const oldPct = clampPct(state.settings.p1Pct), newPct = clampPct(v('settings-p1-pct'));
      let pctMsg = '';
      if (newPct !== oldPct) {
        const from = monthFrom(monthKeyOf(getTodayString())), h = Object.assign({}, state.settings.pctFrom || {});
        if (!Object.keys(h).length) h['0000-01-01'] = oldPct;
        Object.keys(h).forEach(k => { if (k > from) h[k] = null; });
        h[from] = newPct;
        state.settings.pctFrom = h;
        pctMsg = ` Нова частка діє з ${dayLabel(from)}; минулі місяці рахуються за старою.`;
      }
      state.settings.p1Pct = newPct;
      state.settings.cardStart = parseFloat(v('settings-card-start')) || 0;
      if (v('settings-model-start')) state.settings.modelStart = v('settings-model-start');
      if (v('settings-month-start')) {
        const md = Number(v('settings-month-start'));
        if (!(Number.isInteger(md) && md >= 1 && md <= 28)) { showModal('День місяця', 'Вкажіть число від 1 до 28: не в кожному місяці є 29–31 число.'); return; }
        state.settings.monthStartDay = md;
      }
      saveToCloud(); updatePeriodUI(); renderAll();
      showModal('Збережено', 'Фінансові параметри оновлено.' + pctMsg);
    }
