/* UsBudget — регулярні операції (v6.45.4, крок 5d розділення; раніше в головному скрипті index.html): форма, «Оплачено»/скасування, список,
   редагування (EDIT_KINDS.fixed), перенесення залишків лімітів у ціль (renderSweep). Звичайний скрипт між частинами головного: порядок виконання той самий.
   Відступи як в index.html — шаблони HTML дають ту саму сторінку. */
// ===== v4.3: регулярні операції, плани цілей, залишки лімітів =====
    const migrateV41 = () => migrateV41In(state);
    const REC_KIND = {
      // v6.29: кнопка лише позначає, що вже сталося (гроші застосунок не переказує) — тому минулий час, як «Отримано»
      expense: { icon: '📉', pay: 'Оплачено', done: 'Оплачено', sign: '−' },
      savings: { icon: '💎', pay: 'Відкладено', done: 'Відкладено', sign: '−' },
      debt: { icon: '💳', pay: 'Оплачено', done: 'Оплачено', sign: '−' },
      income: { icon: '💰', pay: 'Отримано', done: 'Отримано', sign: '+' },
      contribution: { icon: '🏦', pay: 'Переказано', done: 'Переказано', sign: '→' }
    };
    const recKindOf = fx => fx.kind === 'income' || fx.kind === 'contribution' ? fx.kind : (fx.type || 'expense');
    const eidFor = (fx, key) => ({ income: 'pinc_fx_', contribution: 'ct_fx_' }[fx.kind] || (fx.scope === 'shared' ? 'exp_fx_' : 'pexp_fx_')) + fx.id + '_' + key;
    const goalsFor = scope => (state.goals || []).filter(g => (g.scope || 'shared') === (scope || 'shared'));
    const monthRange = () => { const r = getPeriodRange(); return { from: toLocalISO(r.start), to: toLocalISO(r.end), key: r.periodKey }; };

    // --- форма ---
    function onRecKindChange() {
      const kind = (document.getElementById('rec-kind') || {}).value || 'expense';
      const isExp = ['expense', 'savings', 'debt'].indexOf(kind) >= 0;
      const show = (name, on) => { const el = document.querySelector(`[data-rec="${name}"]`); if (el) el.classList.toggle('hidden', !on); };
      const p = [['p1', getPartner1Avatar() + ' ' + getPartner1Name()], ['p2', getPartner2Avatar() + ' ' + getPartner2Name()]];
      fillSelect('rec-scope', isExp ? [['shared', 'Спільний']].concat(p.map(o => [o[0], 'Особистий: ' + o[1]])) : p, isExp ? 'shared' : 'p1');
      const lbl = document.getElementById('rec-scope-label');
      if (lbl) lbl.textContent = kind === 'income' ? 'Чий дохід' : kind === 'contribution' ? 'Хто вносить' : 'Для кого';
      const scope = document.getElementById('rec-scope').value;
      fillSelect('rec-payer', scope === 'shared' ? payerOpts() : [['card', 'Спільна картка'], [scope, (scope === 'p1' ? getPartner1Avatar() : getPartner2Avatar()) + ' Зі своїх']], scope === 'shared' ? 'card' : scope);
      fillSelect('rec-category', (state.settings.categories || []).concat(['Передплати', 'Скарбничка']).map(c => [c, c]), (state.settings.categories || [])[0] || 'Передплати');
      fillSelect('rec-goal', [['', '— без цілі —']].concat(goalsFor(scope).map(g => [g.id, g.title])), '');
      show('payer', isExp); show('category', isExp); show('goal', kind === 'savings');
      const rs = document.getElementById('rec-start');
      if (rs && !rs.value) rs.value = getTodayString();
    }

    function addRecurring(e) {
      e.preventDefault();
      const v = id => (document.getElementById(id) || {}).value || '';
      const kind = v('rec-kind'), isExp = ['expense', 'savings', 'debt'].indexOf(kind) >= 0, scope = v('rec-scope'), payer = isExp ? v('rec-payer') : '';
      if (isExp && scope !== 'shared' && payer !== 'card' && payer !== scope) { showModal('Увага', 'Особистий платіж оплачує картка або сам власник.'); return; }
      if (v('rec-end') && v('rec-end') < v('rec-start')) { showModal('Увага', 'Дата «до» раніша за перший платіж.'); return; }
      const fx = { id: 'fx_' + Date.now(), title: v('rec-title').trim(), amount: formAmount(v('rec-amount')), frequency: v('rec-frequency') || 'month',
        startDate: v('rec-start') || getTodayString(), endDate: v('rec-end'), paidPeriods: [], kind: isExp ? 'expense' : kind, scope };
      if (!fx.amount) return;
      if (isExp) { fx.type = kind; fx.payer = payer; fx.category = v('rec-category'); if (kind === 'savings' && v('rec-goal')) fx.goalId = v('rec-goal'); }
      (state.fixedExpenses = state.fixedExpenses || []).push(fx);
      saveToCloud(); renderAll();
      e.target.reset(); onRecKindChange();
    }

    // --- проведення та скасування ---
    function payOccurrence(id, occ) {
      const fx = (state.fixedExpenses || []).find(x => x.id === id);
      if (!fx) return;
      fx.paidPeriods = fx.paidPeriods || [];
      const key = paidKeyFor(fx, occ), K = REC_KIND[recKindOf(fx)];
      if (key) {
        showConfirmModal('Прибрати позначку?', `«${fx.title}» за ${parseLocalDate(occ).toLocaleDateString(APP_LOCALE, { day: 'numeric', month: 'long' })} знову стане неоплаченим, а запис зникне з обліку.`, () => {
          const eid = eidFor(fx, key);
          fx.paidPeriods = fx.paidPeriods.filter(p => p !== key);
          ['expenses', 'personalExpenses', 'personalIncomes', 'contributions'].forEach(c => { state[c] = (state[c] || []).filter(x => x.id !== eid); });
          unmarkPaid(eid);
          saveToCloud(); renderAll();
        }, 'Прибрати', true);
        return;
      }
      const today = getTodayString(), eid = eidFor(fx, occ), before = clone(flattenState(state));
      fx.paidPeriods.push(occ);
      if (fx.kind === 'income') (state.personalIncomes = state.personalIncomes || []).push({ id: eid, owner: fx.scope, date: occ, paidOn: today, source: fx.title, amount: fx.amount });
      else if (fx.kind === 'contribution') (state.contributions = state.contributions || []).push({ id: eid, from: fx.scope, date: occ, paidOn: today, amount: fx.amount, note: fx.title });
      else {
        const rec = { id: eid, date: occ, paidOn: today, title: fx.title + ' (регулярний)', amount: fx.amount, category: fx.category || 'Інше' };
        if (fx.type === 'savings') rec.kind = 'savings';
        if (fx.scope === 'shared') state.expenses.push(Object.assign(rec, { payer: fx.payer || 'card' }));
        else { rec.owner = fx.scope; if (fx.payer === 'card') rec.fromCard = true; (state.personalExpenses = state.personalExpenses || []).push(rec); }
        const g = fx.type === 'savings' && fx.goalId && (state.goals || []).find(x => x.id === fx.goalId);
        if (g) { g.current += fx.amount; (g.history = g.history || []).push({ date: today, partner: fx.scope === 'shared' ? (fx.payer || 'card') : fx.scope, amount: fx.amount, src: eid }); }
      }
      const after = flattenState(state), touched = {};
      Object.keys(Object.assign({}, before, after)).forEach(k => { if (JSON.stringify(before[k]) !== JSON.stringify(after[k])) touched[k] = before[k]; });
      saveToCloud(); renderAll();
      if (K) showUndo(touched, `${K.done}: ${fx.title}`);
    }

    // Видалення згенерованого запису знімає позначку і повертає внесок у ціль
    function unmarkPaid(eid) {
      (state.fixedExpenses || []).forEach(fx => { fx.paidPeriods = (fx.paidPeriods || []).filter(p => eidFor(fx, p) !== eid); });
      ['p1', 'p2'].forEach(k => ((state.personalFixed || {})[k] || []).forEach(fx => { fx.paidPeriods = (fx.paidPeriods || []).filter(p => 'pexp_fx_' + fx.id + '_' + p !== eid); }));
      (state.goals || []).forEach(g => { g.history = (g.history || []).filter(h => { if (h.src && h.src === eid) { g.current = Math.max(0, g.current - h.amount); return false; } return true; }); });
    }
    function deleteContribution(id) { state.contributions = (state.contributions || []).filter(x => x.id !== id); unmarkPaid(id); saveToCloud(); renderAll(); }

    // --- відображення ---
    function recRow(fx, occ, today, compact) {
      const curr = getCurrency(), key = paidKeyFor(fx, occ), st = occStatus(!!key, occ, today), K = REC_KIND[recKindOf(fx)] || REC_KIND.expense;
      const badge = { paid: ['bg-emerald-100 text-emerald-800', emojiIcon('✅', 12) + ' ' + K.done], overdue: ['bg-rose-100 text-rose-800', emojiIcon('⚠️', 12) + ' Прострочено'], soon: ['bg-amber-100 text-amber-800', emojiIcon('⏰', 12) + ' Скоро'], upcoming: ['bg-slate-100 text-slate-600', 'Заплановано'] }[st];
      const who = fx.scope === 'shared' ? 'спільний' + (fx.payer && fx.payer !== 'card' ? ' · зі своїх ' + esc(nameOf(fx.payer)) : ' · з картки') : avatarOf(fx.scope) + ' ' + esc(nameOf(fx.scope));
      const rem = recKindOf(fx) === 'debt' ? fxRemaining(fx) : null;
      const goal = fx.goalId && (state.goals || []).find(g => g.id === fx.goalId);
      return `
        <div class="g-rec p-3 rounded-xl border bg-slate-50 dark:bg-slate-900/40 text-sm">
          <div class="flex items-baseline justify-between gap-3">
            <div class="font-semibold min-w-0 flex items-center gap-1.5"><span class="shrink-0 flex">${emojiIcon(K.icon, 16)}</span><span class="truncate">${esc(fx.title)}</span></div>
            <div class="g-num shrink-0" style="font-size:16px">${K.sign}${fx.amount.toLocaleString(APP_LOCALE)}\u00a0${curr}</div>
          </div>
          <div class="text-[11px] text-slate-500 mt-0.5">${fmtDay(occ)} · ${FREQ[fx.frequency] || fx.frequency}${compact ? '' : ' · ' + who}${goal ? ' · в ціль «' + esc(goal.title) + '»' : ''}${rem ? ` · лишилось ${rem.count} ${(n => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? 'платіж' : a >= 2 && a <= 4 && (b < 12 || b > 14) ? 'платежі' : 'платежів'; })(rem.count)} (${fmtMoney(rem.sum)})` : ''}</div>
          <div class="flex flex-wrap items-center gap-2 mt-2 text-xs">
            <span class="px-2 py-1 rounded-md ${badge[0]}">${badge[1]}</span>
            <span class="flex-1"></span>
            ${compact ? '' : `<button onclick="openEdit('fixed', '${fx.id}')" class="g-icbtn" aria-label="Редагувати">${ICON('pencil', 18)}</button><button onclick="deleteFixedExpense('${fx.id}')" class="g-icbtn text-rose-600" aria-label="Видалити"><svg class="g-ic" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`}
            <button onclick="payOccurrence('${fx.id}', '${occ}')" class="min-h-[40px] px-4 rounded-full font-semibold ${key ? 'border text-slate-500' : 'bg-pink-500 text-white'}">${key ? 'Скасувати' : K.pay}</button>
          </div>
        </div>`;
    }

    function visibleRec(fx) { return fx.scope === 'shared' || !isLocked(fx.scope); }
    // Особисті (платежі, відкладання, кредити й доходи одного партнера) у «Регулярних» — лише з увімкненим налаштуванням. Внески на картку завжди видно
    const isPersonalRec = fx => fx.scope !== 'shared' && fx.kind !== 'contribution';
    const showPersonalRec = () => !!(state.settings && state.settings.showPersonalRec);
    function setShowPersonalRec(on) { state.settings.showPersonalRec = !!on; saveToCloud(); renderAll(); }

    // v6.36: підписки — регулярні платежі з категорією «Передплати»
    function subsOf(st, today) {
      const list = (st.fixedExpenses || []).filter(fx => fx.category === 'Передплати' && (!fx.kind || fx.kind === 'expense') && (!fx.endDate || fx.endDate >= today))
        .map(fx => ({ fx, month: Math.round(monthlyOf(fx)), next: fxOccurrences(fx, today, addDays(today, 400))[0] || '' }))
        .sort((a, b) => b.month - a.month);
      const month = list.reduce((t, x) => t + x.month, 0);
      return { list, month, year: Math.round(month * 12) };
    }
    function renderSubs() {
      const box = document.getElementById('rec-subs');
      if (!box) return;
      const today = getTodayString(), all = (state.fixedExpenses || []).filter(visibleRec), showP = showPersonalRec();
      const s = subsOf({ fixedExpenses: showP ? all : all.filter(fx => !isPersonalRec(fx)) }, today);
      box.innerHTML = s.list.length ? `<div class="p-3 rounded-xl border mb-2.5" data-fold="0"><div class="flex items-baseline justify-between gap-3"><b class="text-sm">Підписки</b><span class="text-sm g-num whitespace-nowrap">${fmtMoney(s.month)}/міс · ${fmtMoney(s.year)}/рік</span></div>
        ${s.list.map(x => `<div class="flex items-baseline justify-between gap-3 py-1.5 border-t text-sm mt-1.5"><span class="min-w-0 truncate">${esc(x.fx.title)}${x.fx.scope && x.fx.scope !== 'shared' ? ' · ' + esc(nameOf(x.fx.scope)) : ''}</span><span class="whitespace-nowrap"><b class="g-num">${fmtMoney(x.fx.amount)}</b>${x.next ? ' · наступна ' + fmtDay(x.next) : ''}</span></div>`).join('')}</div>` : '';
    }
    function renderRecurring() {
      const list = document.getElementById('rec-list');
      if (!list) return;
      renderSubs(); renderPayCal();
      const today = getTodayString(), { from, to } = monthRange(), all = (state.fixedExpenses || []).filter(visibleRec);
      const showP = showPersonalRec(), items = showP ? all : all.filter(fx => !isPersonalRec(fx)), hiddenN = all.length - items.length;
      const sw = document.getElementById('rec-show-personal');
      if (sw) sw.checked = showP;
      const hint = document.getElementById('rec-personal-hint');
      if (hint) hint.textContent = showP ? 'Особисті платежі партнерів теж у списку' : hiddenN ? `Приховано особистих: ${hiddenN}. Їх видно у вкладках партнерів` : 'Особисті видно у вкладках партнерів';
      const rows = [], idle = [];
      let outSum = 0, outPaid = 0, inSum = 0, ctSum = 0;
      items.forEach(fx => {
        const occs = fxOccurrences(fx, from, to);
        if (!occs.length) { idle.push(fx); return; }
        occs.forEach(o => {
          rows.push({ fx, o });
          const paid = !!paidKeyFor(fx, o);
          if (fx.kind === 'income') inSum += fx.amount; else if (fx.kind === 'contribution') ctSum += fx.amount; else { outSum += fx.amount; if (paid) outPaid += fx.amount; }
        });
      });
      rows.sort((a, b) => a.o.localeCompare(b.o));
      const sum = document.getElementById('rec-summary');
      if (sum) sum.textContent = `Платежі ${fmtMoney(outSum)} (проведено ${fmtMoney(outPaid)}) · доходи ${fmtMoney(inSum)} · внески ${fmtMoney(ctSum)}`;
      const nextOf = fx => fxOccurrences(fx, to, addDays(to, 800))[0];
      list.innerHTML = (rows.length ? rows.map(r => recRow(r.fx, r.o, today)).join('') : '<p class="text-center text-slate-400 text-xs py-4">У цьому місяці регулярних операцій немає</p>')
        + (idle.length ? `<div class="pt-2 text-xs text-slate-500 space-y-1">${idle.map(fx => {
            const n = nextOf(fx), ended = fx.endDate && fx.endDate < from;
            return `<div class="flex justify-between gap-2"><span>${emojiIcon((REC_KIND[recKindOf(fx)] || REC_KIND.expense).icon, 14)} ${esc(fx.title)}</span><span>${ended ? 'завершено' : n ? 'наступний: ' + n : 'не заплановано'} <button onclick="openEdit('fixed', '${fx.id}')" class="ml-1">✏️</button><button onclick="deleteFixedExpense('${fx.id}')" class="ml-1 text-rose-500">✕</button></span></div>`;
          }).join('')}</div>` : '');
      // Прострочені з минулих місяців (за останні 90 днів)
      const od = document.getElementById('rec-overdue');
      if (od) {
        const past = [];
        items.forEach(fx => fxOccurrences(fx, addDays(from, -90), addDays(from, -1)).forEach(o => { if (!paidKeyFor(fx, o)) past.push({ fx, o }); }));
        od.innerHTML = past.length ? `<div class="p-3 rounded-xl border border-rose-200 bg-rose-50/40 space-y-2 mb-3"><div class="text-xs font-semibold text-rose-700">⚠️ Непроведені з минулих місяців: ${past.length}</div>${past.map(r => recRow(r.fx, r.o, today)).join('')}</div>` : '';
      }
    }
    // v6.65: календар платежів — сітка періоду і скільки лишиться на картці після кожного непроведеного платежу
    function renderPayCal() {
      const box = document.getElementById('rec-cal');
      if (!box) return;
      const today = getTodayString(), { from, to } = monthRange(), showP = showPersonalRec();
      const pc = payCalendar(state, from, to, today);
      const seen = r => visibleRec(r.fx) && (showP || !isPersonalRec(r.fx));
      const rows = pc.rows.filter(r => seen(r) || (!r.paid && r.eff));
      const card = document.getElementById('rec-cal-card');
      if (card) card.style.display = rows.length ? '' : 'none';
      if (!rows.length) { box.innerHTML = ''; return; }
      const byDay = {};
      rows.forEach(r => { (byDay[r.date] = byDay[r.date] || []).push(r); });
      const lead = (parseLocalDate(from).getDay() + 6) % 7, cells = [];
      for (let i = 0; i < lead; i++) cells.push('<span></span>');
      for (let d = from; d <= to; d = addDays(d, 1)) {
        const list = byDay[d] || [], out = list.some(r => r.eff < 0), inn = list.some(r => r.eff > 0), done = list.length && list.every(r => r.paid);
        const dot = list.length ? `<i class="g-pc-dot${done ? ' g-pc-done' : inn && !out ? ' g-pc-in' : ''}"></i>` : '';
        const lbl = fmtDay(d) + (list.length ? ': ' + list.map(r => seen(r) ? r.fx.title : 'Особисте з картки').join(', ') : '');
        cells.push(list.length ? `<button type="button" class="g-cal-d g-pc-d${d === today ? ' g-cal-today' : ''}" data-paycal="${d}" aria-label="${esc(lbl)}">${Number(d.slice(8, 10))}${dot}</button>`
          : `<span class="g-cal-d g-pc-d${d === today ? ' g-cal-today' : ''}" aria-hidden="true">${Number(d.slice(8, 10))}</span>`);
      }
      const wd = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'].map(x => `<span class="g-cal-wd">${x}</span>`).join('');
      const sign = r => r.eff > 0 ? '+' : r.eff < 0 ? '−' : '';
      const line = r => {
        const t = seen(r) ? esc(r.fx.title) + (r.fx.scope && r.fx.scope !== 'shared' ? ' · ' + esc(nameOf(r.fx.scope)) : '') : 'Особисте з картки · ' + esc(nameOf(r.fx.scope));
        const late = !r.paid && r.date < today, after = r.card == null ? '' : r.eff ? (r.card < 0 ? `<span class="text-rose-600">бракуватиме ${fmtMoney(-r.card)}</span>` : `на картці лишиться ${fmtMoney(r.card)}`) : 'не з картки';
        const sub = r.paid ? (REC_KIND[recKindOf(r.fx)] || REC_KIND.expense).done : (late ? 'прострочено · ' : '') + after;
        return `<div class="flex items-baseline justify-between gap-3 py-1.5 border-t text-sm${r.paid ? ' opacity-60' : ''}" data-paycal-row="${r.date}"><span class="min-w-0"><span class="block truncate">${fmtDay(r.date)} · ${t}</span><span class="block text-xs text-slate-500">${sub}</span></span><b class="g-num whitespace-nowrap">${sign(r)}${fmtMoney(r.fx.amount)}</b></div>`;
      };
      const head = pc.live ? `<p class="text-sm">Зараз на картці <b class="g-num">${fmtMoney(pc.start)}</b> · ${pc.end < 0 ? `Після всіх платежів забракне <b class="g-num text-rose-600">${fmtMoney(-pc.end)}</b>` : `Після всіх платежів лишиться <b class="g-num">${fmtMoney(pc.end)}</b>`}</p>`
        + (pc.min != null && pc.min < 0 ? `<p class="text-xs text-rose-600">У якийсь день грошей на картці забракне — до нього варто скинути внески.</p>` : '') : '';
      box.innerHTML = head + `<div class="g-cal">${wd}${cells.join('')}</div><p class="text-xs text-slate-500">Крапка — день платежу; зелена — надходження на картку, сіра — уже проведено.</p><div>${rows.map(line).join('')}</div>`;
    }
    document.addEventListener('click', ev => {
      const b = ev.target.closest('[data-paycal]'); if (!b) return;
      const row = document.querySelector(`[data-paycal-row="${b.dataset.paycal}"]`);
      if (row) { row.scrollIntoView({ block: 'center', behavior: 'smooth' }); row.classList.add('g-pc-hl'); setTimeout(() => row.classList.remove('g-pc-hl'), 1600); }
    });
    function renderFixedExpenses() { renderRecurring(); }

    function renderPersonalRecurring() {
      const today = getTodayString(), mr = monthRange();
      ['p1', 'p2'].forEach(k => {
        const box = document.getElementById(`pp-${k}-fixed-list`);
        if (!box || isLocked(k)) return;
        const pr = personalRangeOf(k), from = pr ? pr.from : mr.from, to = pr ? (pr.to || (today > pr.from ? today : pr.from)) : mr.to;
        const rows = [];
        (state.fixedExpenses || []).filter(fx => fx.scope === k).forEach(fx => fxOccurrences(fx, from, to).forEach(o => rows.push({ fx, o })));
        rows.sort((a, b) => a.o.localeCompare(b.o));
        box.innerHTML = rows.length ? rows.map(r => recRow(r.fx, r.o, today, true)).join('') : `<p class="text-center text-slate-400 text-xs py-3">${pr ? 'У цьому періоді немає' : 'Цього місяця немає'}</p>`;
      });
    }

    function goalPlanHtml(g) {
      const base = goalPlanBase(g), e = g.current >= g.target ? null : goalEta(g, getTodayString());
      if (!e) return base;
      const when = MONTHS_SHORT[Number(e.eta.slice(5, 7)) - 1] + ' ' + e.eta.slice(0, 4);
      return base + `<div class="text-[11px] mt-1 ${e.late ? 'text-amber-600' : 'text-slate-500'}">Темп ≈ ${fmtMoney(e.pace)}/міс — зберете ~${when}${e.late ? ', пізніше за дедлайн' : ''}</div>`;
    }
    function goalPlanBase(g) {
      const planned = (state.fixedExpenses || []).filter(fx => fx.type === 'savings' && fx.goalId === g.id && (!fx.endDate || fx.endDate >= getTodayString())).reduce((s, fx) => s + monthlyOf(fx), 0);
      const p = goalPlan(g, planned, getTodayString());
      const line = (cls, text) => `<div class="text-[11px] mt-2 ${cls}">${text}</div>`;
      if (p.status === 'done') return line('text-emerald-600 font-semibold', emojiIcon('🎉', 14) + ' Ціль досягнуто');
      if (p.status === 'late') return line('text-rose-600', `${emojiIcon('⌛', 14)} Дедлайн минув, лишилось ${fmtMoney(p.left)}`);
      if (p.status === 'nodeadline') return line('text-slate-500', `${emojiIcon('💎', 14)} Відкладається ≈ ${fmtMoney(p.planned)}/міс · без дедлайну`);
      if (p.status === 'ok') return line('text-emerald-600', `${emojiIcon('✅', 14)} Встигаєте: треба ≈ ${fmtMoney(p.need)}/міс, заплановано ${fmtMoney(p.planned)}/міс`);
      // v6.68: заплановано мало, але за нинішнім темпом встигаєте — без попередження
      const e = p.status === 'short' ? goalEta(g, getTodayString()) : null;
      if (e && !e.late) return line('text-emerald-600', `${emojiIcon('✅', 14)} Встигаєте за нинішнім темпом: треба ≈ ${fmtMoney(p.need)}/міс до ${esc(fmtDateLong(g.deadline))}`);
      if (p.status === 'short') return line('text-amber-600', `${emojiIcon('⚠️', 14)} Треба ≈ ${fmtMoney(p.need)}/міс до ${esc(fmtDateLong(g.deadline))}, заплановано ${fmtMoney(p.planned)}/міс · не вистачає ${fmtMoney(p.gap)}/міс`);
      return '';
    }

    function checkGoalsReached() {
      let changed = false;
      (state.goals || []).forEach(g => {
        if (g.target > 0 && g.current >= g.target && !g.reachedAt) {
          g.reachedAt = getTodayString(); changed = true;
          if (!(g.scope && g.scope !== 'shared' && isLocked(g.scope))) showModal('Ціль досягнуто!', `«${g.title}»: зібрано ${fmtMoney(g.current)}. Вітаємо!`);
        } else if (g.reachedAt && g.current < g.target) { delete g.reachedAt; changed = true; }
      });
      if (changed) saveToCloud();
    }

    // --- залишки лімітів у ціль ---
    function limitRemainderByCat(scope) {
      const limits = scope === 'shared' ? (state.settings.categoryLimits || {}) : ((state.personalCategoryLimits || {})[scope] || {});
      const spent = limitSpentMap(scope === 'shared' ? filterByPeriod(state.expenses) : personalOf(scope).pe), out = {};
      Object.keys(limits).forEach(c => { const v = Math.max(0, (Number(limits[c]) || 0) - (spent[c] || 0)); if (v > 0) out[c] = v; });
      return out;
    }
    const limitRemainder = scope => { const r = limitRemainderByCat(scope); return Object.keys(r).reduce((s, c) => s + r[c], 0); };
    const sweepId = scope => 'sw_' + scope + '_' + monthRange().key;

    function renderSweep(scope, anchorId) {
      const anchor = document.getElementById(anchorId);
      if (!anchor) return;
      if (scope !== 'shared' && isLocked(scope)) { const h = document.getElementById('sweep-' + scope); if (h) h.innerHTML = ''; return; }
      let host = document.getElementById('sweep-' + scope);
      if (!host) { host = document.createElement('div'); host.id = 'sweep-' + scope; anchor.insertAdjacentElement('afterend', host); }
      const rem = Math.floor(limitRemainder(scope)), goals = goalsFor(scope).filter(g => !(g.current >= g.target));
      const done = scope === 'shared' ? state.expenses.some(e => e.id === sweepId(scope)) : (state.personalExpenses || []).some(e => e.id === sweepId(scope));
      if (done) { host.innerHTML = '<p class="text-xs text-emerald-600 mt-3">✓ Залишок лімітів за цей місяць уже перенесено в ціль</p>'; return; }
      if (rem < 1 || !goals.length) { host.innerHTML = ''; return; }
      // v6.50: у поточному місяці — лише за останній тиждень (раніше залишок ще знадобиться)
      const pr = getPeriodRange(), td = getTodayString(), endIso = toLocalISO(pr.end);
      if (td >= toLocalISO(pr.start) && td <= endIso && daysFromTo(td, endIso) > 7) { host.innerHTML = ''; return; }
      const sel = document.getElementById('sweep-goal-' + scope), cur = sel ? sel.value : '';
      host.innerHTML = `
        <div class="mt-3 p-3 rounded-xl border bg-slate-50 dark:bg-slate-900/40 flex flex-col sm:flex-row sm:items-center gap-2 text-xs">
          <span class="flex-1">Невитрачений залишок лімітів за місяць: <b>${fmtMoney(rem)}</b></span>
          <select id="sweep-goal-${scope}" aria-label="Ціль для залишку" class="p-2 rounded-lg border bg-white dark:bg-slate-900 text-xs">${goals.map(g => `<option value="${g.id}"${g.id === cur ? ' selected' : ''}>${esc(g.title)}</option>`).join('')}</select>
          <button onclick="sweepLimits('${scope}')" class="px-3 py-2 rounded-lg bg-pink-500 text-white font-semibold">Перенести в ціль</button>
        </div>`;
    }

    function sweepLimits(scope) {
      const amount = Math.floor(limitRemainder(scope)), gid = (document.getElementById('sweep-goal-' + scope) || {}).value;
      const g = (state.goals || []).find(x => x.id === gid);
      if (!g || amount < 1) return;
      const src = scope === 'shared' ? 'зі спільної картки' : 'з вашого особистого бюджету';
      showConfirmModal('Перенести залишок?', `${fmtMoney(amount)} буде відкладено ${src} у ціль «${g.title}».`, () => {
        const id = sweepId(scope), today = getTodayString();
        // cats — залишок кожного ліміту, який цей перенос закриває (для підрахунку лімітів; гроші — amount)
        const cats = limitRemainderByCat(scope);
        const rec = { id, date: dateInPeriod(), paidOn: today, title: 'Залишок лімітів → ' + g.title, amount, category: 'Скарбничка', kind: 'savings', cats };
        if (scope === 'shared') state.expenses.push(Object.assign(rec, { payer: 'card' }));
        else (state.personalExpenses = state.personalExpenses || []).push(Object.assign(rec, { owner: scope }));
        g.current += amount;
        (g.history = g.history || []).push({ date: today, partner: scope === 'shared' ? 'card' : scope, amount, src: id });
        saveToCloud(); renderAll();
      }, 'Перенести');
    }

    // v6.33: залишок лімітів завершеного місяця — у ціль (з «Підсумку місяця»); запис датований останнім днем того місяця
    function sweepMonth(key, gid) {
      const g = (state.goals || []).find(x => x.id === gid), r = monthReview(state, key), amount = r.leftover;
      if (!g || amount < 1 || r.swept) return;
      showConfirmModal('Перенести залишок?', `${fmtMoney(amount)} буде відкладено зі спільної картки у ціль «${g.title}».`, () => {
        const id = 'sw_shared_' + key, today = getTodayString();
        state.expenses.push({ id, date: monthEnd(key), paidOn: today, title: 'Залишок лімітів → ' + g.title, amount, category: 'Скарбничка', kind: 'savings', cats: r.leftCats, payer: 'card' });
        g.current += amount;
        (g.history = g.history || []).push({ date: today, partner: 'card', amount, src: id });
        saveToCloud(); renderAll();
      }, 'Перенести');
    }

    // --- редагування регулярної операції ---
    EDIT_KINDS.fixed.f = r => {
      const isExp = !r.kind || r.kind === 'expense';
      const f = [
        { k: 'title', l: 'Назва', t: 'text' },
        { k: 'amount', l: 'Сума', t: 'number' },
        { k: 'frequency', l: 'Частота', t: 'select', o: Object.keys(FREQ).map(v => [v, FREQ[v]]) },
        { k: 'startDate', l: 'Перший платіж', t: 'date', opt: true },
        { k: 'endDate', l: 'Діє до (необов’язково)', t: 'date', opt: true }];
      if (isExp) {
        f.push({ k: 'category', l: 'Категорія', t: 'select', o: optList((state.settings.categories || []).concat(['Передплати', 'Скарбничка']), r.category) });
        f.push({ k: 'payer', l: 'Хто платить', t: 'select', o: r.scope === 'shared' ? payerOpts() : [['card', 'Спільна картка'], [r.scope, avatarOf(r.scope) + ' Зі своїх']] });
        if (r.type === 'savings') f.push({ k: 'goalId', l: 'Ціль', t: 'select', o: [['', '— без цілі —']].concat(goalsFor(r.scope).map(g => [g.id, g.title])) });
      }
      return f;
    };

    const updateFormOptionsV40 = updateFormOptions;
    updateFormOptions = function () { updateFormOptionsV40(); onRecKindChange(); };

    // Особиста вкладка перемальовується й окремо (при відкритті), тож регулярні та залишки малюються разом із нею
    onPersonal(function () {
      renderPersonalRecurring();
      ['p1', 'p2'].forEach(k => renderSweep(k, `pp-${k}-categories-limits`));
    });

    onRender(function () {
      renderSweep('shared', 'dashboard-limits-container');
      // v6.39: смужки лімітів — на головній (плитки); тут лишається тільки «Перенести залишок у ціль», коли є що переносити
      const lc = document.getElementById('g-limits-card'), sw = document.getElementById('sweep-shared');
      if (lc) { [...lc.children].forEach(c => { if (c !== sw) c.style.display = 'none'; }); lc.style.display = sw && sw.innerHTML.trim() ? '' : 'none'; }
      checkGoalsReached();
    });
