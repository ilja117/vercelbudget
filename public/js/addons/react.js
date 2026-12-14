/* UsBudget — доповнення #usbudget-react (v6.66): реакції партнера на спільну витрату.
   У вікні «Редагувати» витрати — «Подобається» (серце) і «А це що?». Реакція лежить у самому записі: `react = { p1: 'heart' | 'ask', p2: … }`.
   Хто тримає телефон — `usbudget_push_owner` (як у «Скриньці» і сповіщеннях); якщо невідомо — спершу вибір «Хто ви?».
   У списку витрат біля запису — значок із реакцією (`reactChip`, викликає base.js), на головній — питання партнера до вас (`#g-react`). */
(function () {
  const HEART = '<path d="M12 20s-7-4.4-9-9a4.8 4.8 0 0 1 9-3 4.8 4.8 0 0 1 9 3c-2 4.6-9 9-9 9z"/>';
  const ASK = '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5v.4"/><path d="M12 17h.01"/>';
  const svg = (p, s, fill) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${fill ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const me = () => { try { const o = localStorage.getItem('usbudget_push_owner'); return o === 'p1' || o === 'p2' ? o : ''; } catch (e) { return ''; } };
  const other = k => k === 'p1' ? 'p2' : 'p1';
  const nm = k => k === 'p1' ? getPartner1Name() : getPartner2Name();

  // Значок у рядку витрати: «♥ Олена», «? Тарас»
  window.reactChip = function (e) {
    const r = e && e.react; if (!r) return '';
    return ['p1', 'p2'].filter(k => r[k] === 'heart' || r[k] === 'ask').map(k => `<span class="g-react-chip${r[k] === 'ask' ? ' is-ask' : ''}" title="${esc(nm(k) + ': ' + (r[k] === 'ask' ? 'А це що?' : 'Подобається'))}">${svg(r[k] === 'ask' ? ASK : HEART, 12, r[k] === 'heart')}${esc(nm(k))}</span>`).join('');
  };

  function setReact(id, k, v) {
    const e = (state.expenses || []).find(x => x.id === id); if (!e) return;
    const r = Object.assign({}, e.react || {});
    if (v) r[k] = v; else delete r[k];
    if (Object.keys(r).length) e.react = r; else delete e.react;
    saveToCloud(); renderAll();
  }

  function paint(box, id) {
    const e = (state.expenses || []).find(x => x.id === id); if (!e) return;
    const k = me(), r = e.react || {};
    if (!k) {
      box.innerHTML = `<div class="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">Реакція — хто ви?</div><div class="flex gap-2">${['p1', 'p2'].map(p => `<button type="button" class="g-react-btn" data-react-who="${p}">${esc(nm(p))}</button>`).join('')}</div>`;
      return;
    }
    const o = other(k), theirs = r[o] === 'ask' ? `<p class="text-xs mt-1.5 g-react-q">${esc(nm(o))} питає: «А це що?» <button type="button" class="underline font-semibold" data-react-clear="${o}">Пояснили — прибрати</button></p>` : r[o] === 'heart' ? `<p class="text-xs mt-1.5 text-slate-500">${esc(nm(o))}: подобається</p>` : '';
    box.innerHTML = `<div class="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">Ваша реакція</div><div class="flex gap-2">
      <button type="button" class="g-react-btn" data-react-set="heart" aria-pressed="${r[k] === 'heart'}">${svg(HEART, 16, r[k] === 'heart')}Подобається</button>
      <button type="button" class="g-react-btn" data-react-set="ask" aria-pressed="${r[k] === 'ask'}">${svg(ASK, 16)}А це що?</button></div>${theirs}`;
  }

  const prevEdit = openEdit;
  openEdit = function (kind, id, owner) {
    prevEdit.apply(this, arguments);
    if (kind !== 'expense') return;
    const m = document.getElementById('edit-modal'), err = m && m.querySelector('#edit-err'); if (!err) return;
    const box = document.createElement('div'); box.id = 'edit-react';
    err.before(box); paint(box, id);
    box.addEventListener('click', ev => {
      const b = ev.target.closest('button'); if (!b) return;
      if (b.dataset.reactWho) { try { localStorage.setItem('usbudget_push_owner', b.dataset.reactWho); } catch (e) {} paint(box, id); return; }
      const k = me(); if (!k) return;
      const e = (state.expenses || []).find(x => x.id === id); if (!e) return;
      if (b.dataset.reactSet) { const v = b.dataset.reactSet; setReact(id, k, (e.react || {})[k] === v ? '' : v); }
      else if (b.dataset.reactClear) setReact(id, b.dataset.reactClear, '');
      paint(box, id);
    });
  };

  // Головна: питання партнера «А це що?» до записів за останні 45 днів
  function renderAsks() {
    const hero = document.getElementById('g-hero'); if (!hero) return;
    let host = document.getElementById('g-react');
    if (!host) { hero.insertAdjacentHTML('afterend', '<div id="g-react" data-fold="0"></div>'); host = document.getElementById('g-react'); }
    const k = me(), o = k && other(k), from = addDays(getTodayString(), -45);
    const list = k ? (state.expenses || []).filter(e => e.react && e.react[o] === 'ask' && String(e.date || '') >= from).sort((a, b) => String(b.date).localeCompare(String(a.date))) : [];
    host.style.display = list.length ? '' : 'none';
    host.innerHTML = list.length ? `<div class="g-react-card"><b class="text-sm">${esc(nm(o))} питає: «А це що?»</b>${list.slice(0, 3).map(e => `<button type="button" class="g-react-row" onclick="openEdit('expense', '${e.id}')"><span class="min-w-0 truncate">${esc(e.title || e.category)}</span><span class="g-num whitespace-nowrap">${fmtMoney(e.amount)}</span></button>`).join('')}${list.length > 3 ? `<p class="text-xs text-slate-500 mt-1">і ще ${list.length - 3}</p>` : ''}<p class="text-xs text-slate-500 mt-1">Відкрийте запис, розкажіть, що це було, і натисніть «Пояснили — прибрати».</p></div>` : '';
  }
  onRender(renderAsks);
})();
