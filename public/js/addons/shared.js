/* UsBudget — доповнення #usbudget-shared (v6.82): список самих записів за числом.
   recRows(rows) — рядки записів (перші 10, решта — «Показати ще»), дотик відкриває запис; бере й віконце ліміту (limits.js).
   openShared(k) — «Моє» → «У спільне» → «Що саме?»: з чого склалося число (ті самі записи, що в personalOf)
   і на що пішли спільні гроші за той самий період, за категоріями. */
(function () {
  const L = (uk, en) => window.USB_LANG === 'en' ? en : uk;
  const other = k => k === 'p1' ? 'p2' : 'p1';
  const nameOf = k => k === 'p1' ? getPartner1Name() : getPartner2Name();
  const payer = p => p === 'card' ? L('Спільна картка', 'Shared card') : p === 'p1' || p === 'p2' ? nameOf(p) : String(p || '');
  const sum = a => Math.round(a.reduce((t, x) => t + (Number(x.v) || 0), 0) * 100) / 100;

  window.recOfExpense = e => ({ t: e.title || e.category || L('Витрата', 'Expense'), who: payer(e.payer), date: e.date, ts: e.ts, id: e.id, v: e.amount, ref: { kind: 'expense', id: e.id } });
  window.recOfPersonal = e => ({ t: e.title || e.category || L('Витрата', 'Expense'), who: e.fromCard ? payer('card') : e.paidBy && e.paidBy !== e.owner ? payer(e.paidBy) : '', date: e.date, ts: e.ts, id: e.id, v: e.amount, ref: { kind: 'pexpense', id: e.id, owner: e.owner } });

  window.recRows = function (rows) {
    const MAX = 10, one = x => {
      const tag = x.ref ? 'button' : 'div';
      return `<${tag}${x.ref ? ` type="button" data-rec-open="${esc(JSON.stringify(x.ref))}"` : ''} class="lg-row"><span class="flex-1 min-w-0 text-left"><span class="block break-words font-semibold text-sm">${esc(x.t)}</span><span class="block text-xs text-slate-500">${esc(fmtDay(x.date) + (x.who ? ' · ' + x.who : ''))}</span></span><b class="g-num text-sm shrink-0">${x.v < 0 ? '−' : ''}${fmtMoneyK(Math.abs(x.v))}</b></${tag}>`;
    };
    const all = rows.map((x, i) => Object.assign({ i }, x)).sort(newerFirst);
    return all.slice(0, MAX).map(one).join('') + (all.length > MAX
      ? `<div data-rec-rest style="display:none">${all.slice(MAX).map(one).join('')}</div><button type="button" class="text-sm font-semibold underline underline-offset-4 min-h-[44px]" data-rec-more>${L('Показати ще', 'Show more')} (${all.length - MAX})</button>` : '');
  };

  // Групи, з яких складається personalOf(k).toShared
  window.sharedGroups = function (k) {
    const per = a => filterPersonal(k, a || []), o = other(k), shut = isLocked(o);
    const lent = per(state.personalExpenses).filter(e => !e.fromCard && (e.paidBy === 'p1' || e.paidBy === 'p2') && e.paidBy !== e.owner);
    const move = (s, sign) => ({ t: sign > 0 ? L('Переказ → ', 'Transfer → ') + nameOf(s.to) : L('Переказ від ', 'Transfer from ') + nameOf(s.from), date: s.date, ts: s.ts, id: s.id, v: sign * s.amount, ref: { kind: 'settlement', id: s.id } });
    const loan = (e, sign) => {
      const hide = e.owner === o && shut; // особисте партнера під PIN — без назви
      return { t: hide ? L('Особисте партнера', 'Partner’s personal') : e.title || e.category || L('Витрата', 'Expense'), who: sign > 0 ? L('за ', 'for ') + nameOf(o) : L('заплатив(ла) ', 'paid by ') + nameOf(o), date: e.date, ts: e.ts, id: e.id, v: sign * e.amount, ref: hide ? null : { kind: 'pexpense', id: e.id, owner: e.owner } };
    };
    const st = per(state.settlements);
    return [
      { t: L('Внески на картку', 'Top-ups to the card'), rows: per(state.contributions).filter(c => c.from === k).map(c => ({ t: c.note || L('Внесок', 'Top-up'), date: c.date, ts: c.ts, id: c.id, v: c.amount, ref: { kind: 'contribution', id: c.id } })) },
      { t: L('Спільні покупки зі своїх', 'Shared purchases, own money'), rows: per(state.expenses).filter(e => e.payer === k).map(e => Object.assign(recOfExpense(e), { who: e.title && e.title !== e.category ? e.category : '' })) },
      { t: L('Віддано партнеру', 'Given to partner'), rows: st.filter(s => s.from === k).map(s => move(s, 1)).concat(lent.filter(e => e.paidBy === k).map(e => loan(e, 1))) },
      { t: L('Отримано від партнера', 'Received from partner'), rows: st.filter(s => s.to === k).map(s => move(s, -1)).concat(lent.filter(e => e.owner === k).map(e => loan(e, -1))) }
    ].filter(g => g.rows.length).map(g => Object.assign(g, { sum: sum(g.rows) }));
  };

  const fold = g => `<details class="border-t"><summary class="flex items-center justify-between gap-3 min-h-[48px] cursor-pointer text-sm"><span class="min-w-0 break-words"><b>${esc(g.t)}</b> <span class="text-xs text-slate-500">(${g.rows.length})</span></span><b class="g-num shrink-0">${g.sum < 0 ? '−' : ''}${fmtMoneyK(Math.abs(g.sum))} ›</b></summary><div class="pb-2 pl-3">${recRows(g.rows)}</div></details>`;

  window.openShared = function (k) {
    if (isLocked(k)) return;
    const mine = sharedGroups(k), total = sum(mine.map(g => ({ v: g.sum }))), by = {};
    filterPersonal(k, state.expenses).forEach(e => { const c = e.kind === 'savings' ? L('Відкладено в цілі', 'Saved to goals') : e.category || L('Інше', 'Other'); (by[c] = by[c] || []).push(recOfExpense(e)); });
    const cats = Object.keys(by).map(c => ({ t: c, rows: by[c], sum: sum(by[c]) })).sort((a, b) => b.sum - a.sum);
    const none = t => `<p class="text-sm text-slate-500 py-2">${t}</p>`;
    const head = (t, v) => `<div class="flex items-baseline justify-between gap-3 mb-1"><h4 class="text-sm font-bold">${t}</h4><b class="g-num shrink-0" style="font-size:18px">${v < 0 ? '−' : ''}${fmtMoneyK(Math.abs(v))}</b></div>`;
    closeEdit();
    const m = document.createElement('div');
    m.id = 'edit-modal'; m.dataset.shared = k;
    m.className = 'fixed inset-0 z-[70] flex items-end sm:items-center justify-center sm:p-4 bg-black/50';
    m.innerHTML = `<div class="bg-white dark:bg-slate-800 w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl p-5 space-y-5 max-h-[92vh] overflow-y-auto" role="dialog" aria-modal="true" aria-labelledby="shr-h">
      <h3 id="shr-h" class="text-lg font-bold">${L('Спільне', 'Shared')} · ${esc(nameOf(k))}</h3>
      <div data-shr="mine">${head(L('Пішло у спільне', 'Went to shared'), total)}${mine.length ? mine.map(fold).join('') : none(L('За цей період нічого.', 'Nothing this period.'))}</div>
      <div data-shr="cats">${head(L('На що витратили разом', 'What you spent on together'), sum(cats.map(c => ({ v: c.sum }))))}
        <p class="text-xs text-slate-500 mb-2">${L('Усі спільні покупки за цей період: і з картки, і зі своїх грошей обох.', 'All shared purchases this period: from the card and from either partner’s own money.')}</p>
        ${cats.length ? cats.map(fold).join('') : none(L('Спільних покупок ще немає.', 'No shared purchases yet.'))}</div>
      <button type="button" class="w-full py-3 rounded-xl border text-sm font-medium" data-shr-close>${L('Закрити', 'Close')}</button></div>`;
    document.body.appendChild(m);
    m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-shr-close]')) closeEdit(); });
  };

  document.addEventListener('click', e => {
    const s = e.target.closest('[data-shared-open]'); if (s) return openShared(s.dataset.sharedOpen);
    const more = e.target.closest('[data-rec-more]'); if (more) { more.previousElementSibling.style.display = ''; more.remove(); return; }
    const r = e.target.closest('[data-rec-open]'); if (!r) return;
    const x = JSON.parse(r.dataset.recOpen); closeEdit(); openEdit(x.kind, x.id, x.owner);
  });
})();
