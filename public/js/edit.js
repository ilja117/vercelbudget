/* UsBudget — поля вікна редагування: витрата (платник із картки), внесок — доповнюють EDIT_KINDS з js/records.js; поля регулярних — у js/recurring.js.
   v6.46.1 (пункт 8): цілий вбудований <script> з index.html перенесено як є на те саме місце — порядок і поведінка ті самі. */
    // --- редагування: платник із картки, без правила розподілу, внески ---
    EDIT_KINDS.expense.f = r => [
      { k: 'date', l: 'Дата', t: 'date' },
      { k: 'title', l: 'Назва', t: 'text' },
      { k: 'amount', l: 'Сума', t: 'number' },
      { k: 'category', l: 'Категорія', t: 'select', o: catOpts(r.category) },
      { k: 'payer', l: 'Хто сплатив', t: 'select', o: payerOpts() }];
    EDIT_KINDS.contribution = { t: 'Редагувати внесок', coll: () => state.contributions, f: r => [
      { k: 'date', l: 'Дата', t: 'date' },
      { k: 'from', l: 'Хто вніс', t: 'select', o: [['p1', getPartner1Name()], ['p2', getPartner2Name()]].concat(r.from === 'adj' ? [['adj', 'Коригування']] : []) },
      { k: 'amount', l: 'Сума', t: 'number' },
      { k: 'note', l: 'Примітка (необов’язково)', t: 'text', opt: true }] };

    // v6.67: повернення боргу — напрям одним полем, «кому» виставляє after
    EDIT_KINDS.settlement = { t: 'Редагувати повернення боргу', coll: () => state.settlements, f: r => [
      { k: 'date', l: 'Дата', t: 'date' },
      { k: 'from', l: 'Хто кому віддав', t: 'select', o: [['p1', getPartner1Name() + ' → ' + getPartner2Name()], ['p2', getPartner2Name() + ' → ' + getPartner1Name()]] },
      { k: 'amount', l: 'Сума', t: 'number' },
      { k: 'note', l: 'Примітка (необов’язково)', t: 'text', opt: true }], after: r => { r.to = r.from === 'p1' ? 'p2' : 'p1'; if (!r.note) delete r.note; } };

    // Панель пошуку стоїть над списком і на телефоні
    function buildListToolbars() {
      const put = (tbodyId, kind, slot) => {
        const tb = document.getElementById(tbodyId), table = tb && tb.closest('table');
        let host = table && table.parentElement;
        if (!host) return;
        const prev = host.previousElementSibling;
        if (prev && /mobile-list$|-mob$/.test(prev.id || '')) host = prev;
        host.insertAdjacentElement('beforebegin', makeToolbar(kind, slot));
      };
      put('expenses-table-body', 'expenses');
      ['p1', 'p2'].forEach(k => put(`pp-${k}-exp-body`, 'pexp', k));
      const ch = document.getElementById('contrib-toolbar-host');
      if (ch) ch.appendChild(makeToolbar('incomes'));
    }

    function relabelNav() {
      document.querySelectorAll(`[onclick*="switchTab('incomes')"]`).forEach(b => { b.innerHTML = b.innerHTML.replace('Доходи', 'На картку'); });
      document.querySelectorAll(`[onclick*="switchTab('settlement')"]`).forEach(b => { b.innerHTML = b.innerHTML.replace('Взаєморозрахунки', 'Борги').replace('Розрахунки', 'Борги'); });
    }

    onRender(function () {
      renderV4Dashboard();
      renderContributions();
    });
