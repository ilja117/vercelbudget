/* UsBudget — дашборд: renderV4Dashboard (числа головної старого вигляду).
   v6.46.1 (пункт 8): цілий вбудований <script> з index.html перенесено як є на те саме місце — порядок і поведінка ті самі. */
    // --- дашборд ---
    function renderV4Dashboard() {
      const me = filterByPeriod(state.expenses), mc = filterByPeriod(state.contributions || []);
      const set = (id, html) => { const el = document.getElementById(id); if (el) el.innerHTML = html; };
      set('kpi-income', fmtMoney(sumBy(mc.filter(c => c.from === 'p1' || c.from === 'p2'), c => c.amount)));
      set('kpi-expenses', fmtMoney(sumBy(me.filter(e => e.kind !== 'savings'), e => e.amount)));
      const card = v4Card(state);
      const s = v4Settle(v4Balance(state));
      set('kpi-savings-rate', s.debtor ? `<span class="text-base sm:text-xl">${avatarOf(s.debtor)} −${fmtMoney(s.toPartner)}</span>` : '<span class="text-emerald-600">✓ Рівно</span>');
    }
