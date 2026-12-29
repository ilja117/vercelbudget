// UsBudget — внесок у ціль (v6.80): сума, звідки гроші (свої, або ліміт категорії), дата й час; правка й видалення внеску.
// Внесок = запис-відкладання (kind 'savings'; з ліміту — з розкладкою cats, як «Перекинути залишок» у limits.js) + рядок goal.history з тим самим src.
// Сума внеску в цілі й у записі завжди одна: goalSyncIn (calc.js) викликається і після правки самого запису (records.js).
(function () {
  const inp = 'w-full p-3 sm:p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm';
  const lbl = 'block text-xs font-medium mb-1.5 text-slate-600 dark:text-slate-300';
  const isP = s => s === 'p1' || s === 'p2', r2 = v => Math.round(v * 100) / 100, p2 = n => String(n).padStart(2, '0');
  const hKey = h => h.src || h.date + '|' + h.amount;
  const goalOf = id => (state.goals || []).find(g => g.id === id);
  const inExp = id => (state.expenses || []).find(x => x.id === id), inPers = id => (state.personalExpenses || []).find(x => x.id === id);
  // Запис, з якого зроблено внесок; старі внески (до v6.79) src не мали — шукаємо за власником, датою й сумою
  const recOf = (g, h) => h.src ? inPers(h.src) || inExp(h.src) : (state.personalExpenses || []).find(x => x.kind === 'savings' && x.owner === h.partner && x.date === h.date && x.amount === h.amount && String(x.title || '').indexOf(g.title) >= 0);
  const timeOf = r => r && r.time ? r.time : '';
  function commit(fn, text) {
    const before = clone(flattenState(state)), order = {}; Object.keys(state).forEach(k => { if (Array.isArray(state[k])) order[k] = state[k].map(x => x && x.id); });
    fn();
    const after = flattenState(state), touched = {};
    Object.keys(Object.assign({}, before, after)).forEach(k => { if (JSON.stringify(before[k]) !== JSON.stringify(after[k])) touched[k] = before[k]; });
    closeEdit(); saveToCloud(); renderAll(); renderGoals();
    if (Object.keys(touched).length) showUndo(touched, text, order);
  }
  // Скільки лишилось у ліміті cat за місяць, до якого належить дата (skip — внесок, який зараз правимо)
  function limitLeft(scope, cat, date, skip) {
    const r = curBudgetMonth(date), L = limitsFor(state, scope, r.from, r.to, 1), inM = x => x.date >= r.from && x.date <= r.to && x.id !== skip;
    const sp = limitSpentMap(isP(scope) ? (state.personalExpenses || []).filter(x => x.owner === scope && inM(x)) : (state.expenses || []).filter(inM));
    return Math.max(0, r2((L.lim[cat] || 0) - (sp[cat] || 0)));
  }
  // Звідки: 'own:p1' | 'own:p2' — свої гроші; 'lim:<категорія>' — ліміт (особистий для особистої цілі, спільний — для спільної)
  function sources(scope, date, skip, keep) {
    const own = (isP(scope) ? [scope] : ['p1', 'p2']).map(k => ({ v: 'own:' + k, t: isP(scope) ? 'Свої гроші, без ліміту' : 'Свої гроші: ' + nameOf(k), left: Infinity }));
    const r = curBudgetMonth(date), lim = Object.keys(limitsFor(state, scope, r.from, r.to, 1).lim);
    return own.concat(lim.map(c => {
      const left = limitLeft(scope, c, date, skip), ok = c === keep || limitMoveRule(state, scope, c, getTodayString(), r.from, r.to).ok;
      return { v: 'lim:' + c, t: 'Ліміт «' + c + '» · ' + (ok ? fmtMoney(left) : 'заброньовано'), left: ok ? left : 0, off: !ok || left < 0.01 };
    }));
  }

  // editKey — ключ внеску з історії (правка); без нього — новий внесок
  window.openGoalPay = function (goalId, editKey) {
    const g = goalOf(goalId); if (!g) return;
    const scope = isP(g.scope) ? g.scope : 'shared', h0 = editKey ? (g.history || []).find(h => hKey(h) === editKey) : null;
    if (editKey && !h0) return;
    const rec0 = h0 && recOf(g, h0), cats0 = rec0 && rec0.cats ? Object.keys(rec0.cats) : [];
    // звідки гроші, можна міняти лише у звичайного внеску (не регулярного й не «залишку всіх лімітів»)
    const canSrc = !h0 || !!rec0 && cats0.length < 2 && !/_fx_/.test(rec0.id) && (isP(scope) ? rec0.owner === scope : true);
    const max = g.target > 0 ? r2(Math.max(0, g.target - g.current) + (h0 ? h0.amount : 0)) : Infinity;
    if (!h0 && max <= 0) { showModal('Увага', 'Ціль уже досягнута.'); return; }
    const now = new Date(), same = !h0 && Object.keys(limitBase(state, scope)).find(c => c.toLowerCase() === String(g.title).trim().toLowerCase());
    let src = h0 ? (cats0.length ? 'lim:' + cats0[0] : 'own:' + ((rec0 && rec0.owner) || h0.partner)) : same ? 'lim:' + same : 'own:' + (isP(scope) ? scope : localStorage.getItem('usbudget_push_owner') === 'p2' ? 'p2' : 'p1');
    closeEdit();
    const m = document.createElement('div');
    m.id = 'edit-modal'; m.dataset.gpay = '1';
    m.className = 'fixed inset-0 z-[70] flex items-end sm:items-center justify-center sm:p-4 bg-black/50';
    m.innerHTML = `<form novalidate class="bg-white dark:bg-slate-800 w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl p-5 space-y-3.5 max-h-[92vh] overflow-y-auto" role="dialog" aria-modal="true">
      <h3 class="text-lg font-bold">${h0 ? 'Змінити внесок' : 'Поповнити ціль'}</h3>
      <p class="text-sm text-slate-500"><b>${esc(g.title)}</b> <span class="g-num">${fmtMoney(g.current)}</span> / <span class="g-num">${fmtMoney(g.target)}</span></p>
      <div><label class="${lbl}" for="gp-amt">Сума, ${esc(getCurrency())}</label><input id="gp-amt" type="text" inputmode="decimal" autocomplete="off" value="${h0 ? h0.amount : ''}" class="${inp} g-num" style="font-size:22px"></div>
      ${canSrc ? `<div><label class="${lbl}" for="gp-src">За рахунок</label><select id="gp-src" class="${inp}"></select></div>` : ''}
      <div class="flex gap-2"><div class="flex-1 min-w-0"><label class="${lbl}" for="gp-date">Дата</label><input id="gp-date" type="date" max="${getTodayString()}" value="${esc(h0 ? h0.date : getTodayString())}" class="${inp}"></div>
        <div class="flex-1 min-w-0"><label class="${lbl}" for="gp-time">Час</label><input id="gp-time" type="time" value="${esc(h0 ? timeOf(h0) || timeOf(rec0) : p2(now.getHours()) + ':' + p2(now.getMinutes()))}" class="${inp}"></div></div>
      <p class="text-xs text-slate-500" data-note></p>
      <p class="text-xs text-rose-500 min-h-4" role="alert" data-err></p>
      <div class="flex gap-2"><button type="button" data-close class="flex-1 py-3 rounded-xl border text-sm font-medium">Скасувати</button><button type="submit" class="flex-1 py-3 rounded-xl bg-pink-500 hover:bg-pink-600 text-white text-sm font-semibold">${h0 ? 'Зберегти' : 'Поповнити'}</button></div>
      ${h0 ? '<button type="button" data-del class="w-full py-3 text-sm font-semibold text-rose-600 min-h-[44px]">Видалити внесок</button>' : ''}</form>`;
    document.body.appendChild(m);
    const $ = s => m.querySelector(s), skip = rec0 ? rec0.id : '', keep = cats0[0];
    const dateV = () => /^\d{4}-\d\d-\d\d$/.test($('#gp-date').value) ? $('#gp-date').value : getTodayString();
    const draw = () => {
      const list = sources(scope, dateV(), skip, keep), sel = $('#gp-src');
      if (sel) {
        if (!list.some(x => x.v === src && !x.off) && !(h0 && src === 'lim:' + keep)) src = list[0].v;
        if (!list.some(x => x.v === src)) list.push({ v: src, t: 'Ліміт «' + keep + '»', left: 0 }); // ліміт уже прибрали, а внесок із нього лишився
        sel.innerHTML = list.map(x => `<option value="${esc(x.v)}"${x.v === src ? ' selected' : ''}${x.off && x.v !== src ? ' disabled' : ''}>${esc(x.t)}</option>`).join('');
      }
      $('[data-note]').textContent = src.indexOf('lim:') === 0
        ? (isP(scope) ? 'Гроші підуть з вашого особистого бюджету в ціль, ліміт того місяця зменшиться на цю суму.' : 'Гроші підуть зі спільної картки в ціль, ліміт того місяця зменшиться на цю суму.')
        : list.length > (isP(scope) ? 1 : 2) ? 'Гроші підуть з особистого бюджету в ціль, ліміти не зміняться.' : isP(scope) ? 'Гроші підуть з особистого бюджету. Щоб вносити за рахунок ліміту, задайте особистий ліміт категорії в цій вкладці.' : 'Гроші підуть з особистого бюджету в ціль.';
    };
    draw();
    m.addEventListener('input', () => { $('[data-err]').textContent = ''; });
    if ($('#gp-src')) $('#gp-src').onchange = e => { src = e.target.value; draw(); };
    $('#gp-date').onchange = draw;
    m.addEventListener('click', e => { if (e.target === m) closeEdit(); });
    $('[data-close]').onclick = closeEdit;
    const gone = 'Цей внесок щойно змінили на іншому телефоні. Відкрийте його ще раз.';
    if ($('[data-del]')) $('[data-del]').onclick = () => {
      const live = goalOf(goalId), h = live && (live.history || []).find(x => hKey(x) === editKey);
      if (!h) { $('[data-err]').textContent = gone; return; }
      const rec = recOf(live, h);
      commit(() => {
        live.history = live.history.filter(x => x !== h); live.current = r2(Math.max(0, live.current - h.amount));
        if (rec) { state.personalExpenses = (state.personalExpenses || []).filter(x => x.id !== rec.id); state.expenses = state.expenses.filter(x => x.id !== rec.id && x.id.indexOf(rec.id + '_s') !== 0); unmarkPaid(rec.id); }
      }, 'Внесок видалено');
    };
    $('form').onsubmit = ev => {
      ev.preventDefault();
      const err = t => { $('[data-err]').textContent = t; }, amt = r2(parseFloat(String($('#gp-amt').value).replace(/[\s\u00a0]/g, '').replace(',', '.')) || 0);
      const date = $('#gp-date').value, time = $('#gp-time').value;
      if (!(amt > 0)) return err('Введіть суму внеску.');
      if (!/^\d{4}-\d\d-\d\d$/.test(date)) return err('Вкажіть дату.');
      if (date > getTodayString() && !(h0 && date === h0.date)) return err('Ця дата ще не настала.');
      if (amt > max) return err('До цілі бракує лише ' + fmtMoney(max) + '.');
      const cat = canSrc && src.indexOf('lim:') === 0 ? src.slice(4) : '';
      if (cat && !(h0 && cat === keep && amt <= h0.amount && date === h0.date)) { const left = limitLeft(scope, cat, date, skip); if (amt > left) return err('У ліміті «' + cat + '» лишилось ' + fmtMoney(left) + '.'); }
      const live = goalOf(goalId), h = h0 && live && (live.history || []).find(x => hKey(x) === editKey); // база могла замінити state, поки вікно відкрите
      if (!live || (h0 && !h)) return err(gone);
      const rec = h && recOf(live, h), id = rec ? rec.id : (cat ? 'lm_' : 'pexp_goal_') + Date.now(), when = { date, time, ts: new Date(date + 'T' + (time || '12:00')).getTime() };
      commit(() => {
        if (!h || rec) {
          let r;
          if (rec && !canSrc) r = Object.assign(rec, when, { amount: amt });
          else {
            const own = src.slice(4), base = Object.assign({ id }, rec || {}, when, { amount: amt, category: 'Скарбничка', kind: 'savings', title: cat ? 'Ліміт «' + cat + '» → ' + live.title : (isP(scope) ? 'Внесок до цілі: ' : 'Внесок у спільну ціль: ') + live.title });
            ['cats', 'owner', 'payer', 'mby', 'paidOn'].forEach(f => { delete base[f]; });
            if (cat) base.cats = { [cat]: amt };
            state.personalExpenses = (state.personalExpenses || []).filter(x => x.id !== id); state.expenses = (state.expenses || []).filter(x => x.id !== id);
            if (cat && !isP(scope)) { const by = localStorage.getItem('usbudget_push_owner'); base.payer = 'card'; if (isP(by)) base.mby = by; state.expenses.push(base); }
            else { base.owner = cat ? scope : own; state.personalExpenses.push(base); }
            r = base;
          }
          if (h) h.src = r.id; else (live.history = live.history || []).push({ date, time, partner: r.owner || 'card', amount: 0, src: r.id });
          if (h && canSrc) h.partner = r.owner || 'card';
          goalSyncIn(state, r);
        } else { live.current = r2(Math.max(0, live.current + amt - h.amount)); Object.assign(h, { amount: amt, date, time }); }
      }, h0 ? 'Внесок змінено' : 'Додано в ціль: ' + fmtMoney(amt));
    };
    if (!matchMedia('(pointer: coarse)').matches) $('#gp-amt').focus();
  };

  // Список внесків на картці цілі: останні 3, решта — під «Усі внески»; дотик відкриває правку
  window.goalHistoryHtml = function (g) {
    const list = (g.history || []).filter(h => h && Number(h.amount) > 0).map((h, i) => ({ h, i })).sort((a, b) => a.h.date < b.h.date ? 1 : a.h.date > b.h.date ? -1 : String(timeOf(b.h)).localeCompare(timeOf(a.h)) || b.i - a.i).map(x => x.h);
    if (!list.length) return '';
    const from = h => { const r = recOf(g, h), c = r && r.cats && Object.keys(r.cats); return c && c.length === 1 ? 'ліміт «' + c[0] + '»' : ''; };
    const row = h => `<button type="button" data-gpay="${esc(g.id)}" data-gpay-key="${esc(hKey(h))}" class="w-full flex justify-between items-center gap-3 py-2 min-h-[44px] text-left border-t border-slate-100 dark:border-slate-700/60" aria-label="${esc('Змінити внесок: ' + fmtMoney(h.amount) + ', ' + fmtDay(h.date))}">
      <span class="min-w-0"><span class="block break-words">${esc(nameOf(h.partner))}${from(h) ? ' · ' + esc(from(h)) : ''}</span><span class="block text-slate-500">${esc(fmtDateLong(h.date))}${timeOf(h) ? ', ' + esc(timeOf(h)) : ''}</span></span><b class="g-num shrink-0 text-emerald-700 dark:text-emerald-400">+${fmtMoney(h.amount)}</b></button>`;
    return `<div class="mt-3 text-xs"><span class="font-semibold text-slate-500">Останні внески</span>${list.slice(0, 3).map(row).join('')}${list.length > 3 ? `<details data-fold="0"><summary class="cursor-pointer font-semibold min-h-[44px] flex items-center">Усі внески (${list.length})</summary>${list.slice(3).map(row).join('')}</details>` : ''}</div>`;
  };
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button[data-gpay]'); if (b) openGoalPay(b.dataset.gpay, b.dataset.gpayKey || ''); });
})();
