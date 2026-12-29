/* UsBudget — записи: вікно редагування (EDIT_KINDS, openEdit), пошук, сортування й фільтри списків доходів і витрат (v6.45.2, крок 5b розділення; раніше в головному скрипті index.html).
   Звичайний скрипт між частинами головного скрипта: порядок виконання той самий. Відступи як в index.html — шаблони HTML дають ту саму сторінку. */
    // --- v4.3: редагування записів, пошук і фільтри, єдина модель цілей ---
    const migrateGoals = () => migrateGoalsIn(state);

    function pNorm(v) { return v === 'Партнер 1' ? getPartner1Name() : v === 'Партнер 2' ? getPartner2Name() : v; }
    function optList(list, cur) { const l = list.slice(); if (cur && l.indexOf(cur) < 0) l.push(cur); return l.map(v => [v, v]); }
    const partnerOpts = cur => optList([getPartner1Name(), getPartner2Name()], pNorm(cur));
    const catOpts = cur => optList(state.settings.categories || [], cur);
    const pcatOpts = (k, cur) => optList(((state.personalCategories || {})[k] || []).concat(['Передплати', 'Скарбничка']), cur);

    const EDIT_KINDS = {
      income: { t: 'Редагувати дохід', coll: () => state.incomes, f: r => [
        { k: 'date', l: 'Дата', t: 'date' },
        { k: 'partner', l: 'Хто отримав', t: 'select', o: partnerOpts(r.partner), v: pNorm(r.partner) },
        { k: 'source', l: 'Джерело', t: 'text' },
        { k: 'amount', l: 'Сума', t: 'number' }] },
      expense: { t: 'Редагувати витрату', coll: () => state.expenses },   // поля (f) — у головному скрипті ("редагування: платник із картки")
      fixed: { t: 'Редагувати регулярний платіж', coll: () => state.fixedExpenses },   // поля (f) — у js/recurring.js
      goal: { t: 'Редагувати ціль', coll: () => state.goals, f: r => [
        { k: 'title', l: 'Назва', t: 'text' },
        { k: 'target', l: 'Сума цілі', t: 'number' },
        { k: 'current', l: 'Накопичено', t: 'number', zero: true },
        { k: 'deadline', l: 'Дедлайн (необов’язково)', t: 'date', opt: true }] },
      pincome: { t: 'Редагувати особистий дохід', coll: () => state.personalIncomes, f: r => [
        { k: 'date', l: 'Дата', t: 'date' },
        { k: 'source', l: 'Джерело', t: 'text' },
        { k: 'amount', l: 'Сума', t: 'number' }] },
      pexpense: { t: 'Редагувати особисту витрату', coll: () => state.personalExpenses, f: r => [
        { k: 'date', l: 'Дата', t: 'date' },
        { k: 'title', l: 'Назва', t: 'text' },
        { k: 'amount', l: 'Сума', t: 'number' },
        { k: 'category', l: 'Категорія', t: 'select', o: pcatOpts(r.owner, r.category) }] },
      pfixed: { t: 'Редагувати передплату', coll: o => (state.personalFixed || {})[o], f: r => [
        { k: 'title', l: 'Назва', t: 'text' },
        { k: 'amount', l: 'Сума', t: 'number' }] }
    };

    function closeEdit() { const m = document.getElementById('edit-modal'); if (m) m.remove(); }
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeEdit(); });

    function openEdit(kind, id, owner) {
      const K = EDIT_KINDS[kind];
      const rec = K && (K.coll(owner) || []).find(x => x.id === id);
      if (!rec) return;
      closeEdit();
      const fields = K.f(rec);
      const inp = 'w-full p-3 sm:p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm';
      const lbl = 'block text-xs font-medium mb-1.5 text-slate-600 dark:text-slate-300';
      const fieldHtml = fl => {
        const cur = fl.v !== undefined ? fl.v : (rec[fl.k] === undefined ? '' : rec[fl.k]);
        if (fl.t === 'select') return `<select id="ed-${fl.k}" class="${inp}">${fl.o.map(o => `<option value="${esc(o[0])}"${o[0] === cur ? ' selected' : ''}>${esc(o[1])}</option>`).join('')}</select>`;
        if (fl.t === 'number') return `<input type="number" step="any" inputmode="decimal" id="ed-${fl.k}" value="${esc(cur)}" class="${inp}">`;
        return `<input type="${fl.t}" id="ed-${fl.k}" value="${esc(cur)}" class="${inp}">`;
      };
      const m = document.createElement('div');
      m.id = 'edit-modal';
      m.className = 'fixed inset-0 z-[70] flex items-end sm:items-center justify-center sm:p-4 bg-black/50';
      m.innerHTML = `
        <form novalidate class="bg-white dark:bg-slate-800 w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl p-5 space-y-3.5 max-h-[92vh] overflow-y-auto">
          <h3 class="text-lg font-bold">${esc(K.t)}</h3>
          ${fields.map(fl => `<div><label class="${lbl}" for="ed-${fl.k}">${esc(fl.l)}</label>${fieldHtml(fl)}</div>`).join('')}
          <p id="edit-err" class="text-xs text-rose-500 min-h-4"></p>
          <div class="flex gap-2">
            <button type="button" id="edit-cancel" class="flex-1 py-3 rounded-xl border text-sm font-medium">Скасувати</button>
            <button type="submit" class="flex-1 py-3 rounded-xl bg-pink-500 hover:bg-pink-600 text-white text-sm font-semibold">Зберегти</button>
          </div>
        </form>`;
      document.body.appendChild(m);
      m.addEventListener('click', e => { if (e.target === m) closeEdit(); });
      m.querySelector('#edit-cancel').onclick = closeEdit;
      if (K.mount) K.mount(m, rec);
      const opened = JSON.stringify(rec), init = {};
      fields.forEach(fl => { init[fl.k] = m.querySelector('#ed-' + fl.k).value; });
      m.querySelector('form').onsubmit = ev => {
        ev.preventDefault();
        const err = msg => { m.querySelector('#edit-err').textContent = msg; };
        const out = {};
        for (const fl of fields) {
          const el = m.querySelector('#ed-' + fl.k);
          let v = el.value;
          if (fl.t === 'text') { v = v.trim(); if (!v && !fl.opt) return err('Заповніть поле «' + fl.l + '».'); }
          if (fl.t === 'number') {
            const n = Number(v);
            if (v === '' || !isFinite(n) || n < 0 || n > 1e9 || (n === 0 && !fl.zero)) return err('Перевірте поле «' + fl.l + '».');
            v = n;
          }
          if (fl.t === 'date') {
            if (!v && !fl.opt) return err('Вкажіть дату.');
            if (v && !/^\d{4}-\d{2}-\d{2}$/.test(v)) return err('Перевірте дату.');
          }
          out[fl.k] = v;
        }
        const before = clone(flattenState(state));
        // v6.79: поки вікно було відкрите, база могла замінити state — беремо живий запис; що змінив партнер, а ви не чіпали, лишаємо його
        const cur = (K.coll(owner) || []).find(x => x.id === id);
        if (!cur) return err('Цей запис щойно видалили на іншому телефоні.');
        if (JSON.stringify(cur) !== opened) fields.forEach(fl => { if (m.querySelector('#ed-' + fl.k).value === init[fl.k]) delete out[fl.k]; });
        Object.assign(cur, out);
        if (K.after) K.after(cur);
        if (kind === 'expense' || kind === 'pexpense') goalSyncIn(state, cur); // v6.80: внесок у ціль — сума в цілі та сама
        const after = flattenState(state), touched = {};
        Object.keys(Object.assign({}, before, after)).forEach(k => { if (JSON.stringify(before[k]) !== JSON.stringify(after[k])) touched[k] = before[k]; });
        closeEdit();
        saveToCloud(); renderAll(); renderGoals(); renderFixedExpenses();
        if (Object.keys(touched).length) showUndo(touched, 'Зміни збережено');
      };
      const first = m.querySelector('input,select');
      if (first) first.focus();
    }

    // --- пошук, сортування та фільтри списків ---
    const listFilters = {
      incomes: { q: '', sort: 'new', who: '' },
      expenses: { q: '', sort: 'new', cat: '', who: '' },
      pexp: { p1: { q: '', sort: 'new', cat: '' }, p2: { q: '', sort: 'new', cat: '' } }
    };
    const isSlot = (n, k) => n === k || n === (k === 'p1' ? getPartner1Name() : getPartner2Name()) || n === (k === 'p1' ? 'Партнер 1' : 'Партнер 2');
    const slotOf = n => isSlot(n, 'p1') ? 'p1' : isSlot(n, 'p2') ? 'p2' : '';
    const applyListFilter = (f, arr) => filterList(f, arr, slotOf);

    function makeToolbar(kind, slot) {
      const f = slot ? listFilters[kind][slot] : listFilters[kind];
      const el = document.createElement('div');
      el.className = 'g-tb is-shut flex flex-wrap items-center gap-2 mb-3'; // v6.50: сортування й фільтри — під кнопкою «Фільтр»
      el.dataset.toolbar = kind + (slot ? ':' + slot : '');
      const c = 'p-2.5 rounded-xl border bg-slate-50 dark:bg-slate-900 text-xs min-h-[40px]';
      el.innerHTML = `
        <input type="search" data-k="q" placeholder="Пошук…" aria-label="Пошук у записах" class="${c} flex-1 min-w-[140px]">
        <button type="button" data-k="more" aria-expanded="false" class="${c} font-semibold px-4">Фільтр</button>
        <select data-k="sort" aria-label="Порядок" class="${c} tb-x"><option value="new">Новіші</option><option value="old">Старіші</option><option value="big">Сума ↓</option><option value="small">Сума ↑</option></select>
        ${kind !== 'incomes' ? `<select data-k="cat" aria-label="Категорія" class="${c} tb-x"></select>` : ''}
        ${slot ? '' : `<select data-k="who" aria-label="Хто платив" class="${c} tb-x"></select>`}
        <span data-k="sum" class="w-full text-[11px] text-slate-500"></span>`;
      let t = null;
      el.addEventListener('click', e => {
        if (!e.target.closest('[data-k="more"]')) return;
        el.dataset.open = el.classList.toggle('is-shut') ? '' : '1';
        e.target.closest('[data-k="more"]').setAttribute('aria-expanded', el.dataset.open ? 'true' : 'false');
      });
      el.addEventListener('input', e => {
        const key = e.target.dataset && e.target.dataset.k;
        if (!key || key === 'sum') return;
        f[key] = e.target.value;
        clearTimeout(t);
        t = setTimeout(renderAll, e.target.type === 'search' ? 220 : 0);
      });
      return el;
    }

    function refreshToolbars() {
      document.querySelectorAll('[data-toolbar]').forEach(el => {
        const parts = el.dataset.toolbar.split(':'), kind = parts[0], slot = parts[1];
        const f = slot ? listFilters[kind][slot] : listFilters[kind];
        const q = el.querySelector('[data-k="q"]');
        if (q.value !== f.q) q.value = f.q;
        el.querySelector('[data-k="sort"]').value = f.sort;
        const on = f.sort !== 'new' || !!f.cat || !!f.who; // активний фільтр не ховати
        el.classList.toggle('is-shut', !on && !el.dataset.open);
        el.querySelector('[data-k="more"]').setAttribute('aria-expanded', el.classList.contains('is-shut') ? 'false' : 'true');
        const fill = (key, html) => {
          const s = el.querySelector(`[data-k="${key}"]`);
          if (!s) return;
          s.innerHTML = html;
          s.value = f[key] || '';
          if (s.value !== (f[key] || '')) f[key] = '';
        };
        if (kind !== 'incomes') {
          const cats = kind === 'pexp' ? (((state.personalCategories || {})[slot]) || []).concat(['Передплати', 'Скарбничка']) : (state.settings.categories || []);
          fill('cat', '<option value="">Усі категорії</option>' + cats.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join(''));
        }
        if (!slot) fill('who', `<option value="">${kind === 'incomes' ? 'Усі' : 'Усі платники'}</option><option value="p1">${esc(getPartner1Name())}</option><option value="p2">${esc(getPartner2Name())}</option>`);
      });
    }

    function toolbarSummary(key, shown, all, curr) {
      const el = document.querySelector(`[data-toolbar="${key}"] [data-k="sum"]`);
      if (!el) return;
      // v6.50: мало записів і нічого не шукають — панель не потрібна
      const tb = el.closest('[data-toolbar]'), q = tb.querySelector('[data-k="q"]');
      tb.style.display = all.length <= 10 && !(q && q.value) && tb.classList.contains('is-shut') ? 'none' : '';
      const sum = shown.reduce((s, x) => s + x.amount, 0);
      el.textContent = `Показано ${shown.length} із ${all.length} · ${Math.round(sum).toLocaleString(APP_LOCALE)}\u00a0${curr}`;
    }

    // Єдина модель цілей: усі цілі в state.goals, особисті мають scope 'p1' або 'p2'
    function unifyGoalForm() {
      const sc = document.getElementById('goal-scope');
      if (!sc) return;
      sc.value = 'shared';
      const host = sc.parentElement;
      (host && host.querySelector('label') ? host : sc).classList.add('hidden');
    }
