// UsBudget — важливі й неважливі ліміти, перекидання залишків (v6.70).
// Підрахунок — calc.js (limitsFor, limitKindOf, limitMoveRule, guessLimitKinds); ліміт місяця на екрані — core.js curLimits(scope).
// Дані: settings.limitKind і personalLimitKind[p1|p2] — { категорія: 'want' } (без позначки — важливий);
// limitMoves — { id, date, scope, from, to: категорія | '__other', amount, by }; списання в ціль — запис-відкладання з cats (як раніше).

// Видалення перекидання — звичайна функція, щоб installUndo (core.js) обгорнув її «Відмінити»
function deleteLimitMove(id) { state.limitMoves = (state.limitMoves || []).filter(m => m.id !== id); saveToCloud(); renderAll(); }

// Перша розстановка позначок (один раз для спільних і для кожного з «Моє»): оренда, продукти, комуналка… — важливі, решта — неважливі
function migrateLimitKinds() {
  const done = Object.assign({}, state.settings.limitKindInit || {});
  let ch = false;
  const wantOnly = m => { const r = {}; Object.keys(m).forEach(c => { if (m[c] === 'want') r[c] = 'want'; }); return r; };
  const cats = Object.keys(state.settings.categoryLimits || {}).filter(c => Number(state.settings.categoryLimits[c]) > 0);
  if (!done.shared && cats.length) {
    state.settings.limitKind = Object.assign(wantOnly(guessLimitKinds(cats)), state.settings.limitKind || {});
    done.shared = 1; ch = true;
  }
  ['p1', 'p2'].forEach(k => {
    const pl = ((state.personalCategoryLimits || {})[k]) || {}, pc = Object.keys(pl).filter(c => Number(pl[c]) > 0);
    if (done[k] || !pc.length) return;
    state.personalLimitKind = Object.assign({ p1: {}, p2: {} }, state.personalLimitKind || {});
    state.personalLimitKind[k] = Object.assign(wantOnly(guessLimitKinds(pc)), state.personalLimitKind[k] || {});
    done[k] = 1; ch = true;
  });
  if (ch) state.settings.limitKindInit = done;
  return ch;
}

function setLimitKind(scope, cat, kind) {
  if (scope === 'shared') {
    const m = Object.assign({}, state.settings.limitKind || {});
    if (kind === 'want') m[cat] = 'want'; else delete m[cat];
    state.settings.limitKind = m;
  } else {
    state.personalLimitKind = Object.assign({ p1: {}, p2: {} }, state.personalLimitKind || {});
    const m = Object.assign({}, state.personalLimitKind[scope] || {});
    if (kind === 'want') m[cat] = 'want'; else delete m[cat];
    state.personalLimitKind[scope] = m;
  }
  saveToCloud(); renderAll();
  const box = document.getElementById('edit-modal');
  if (box && !box.dataset.move && box.dataset.lim === cat && box.dataset.scope === scope) openLimit(scope, cat);
}

// v6.80: олівець «Перейменувати» біля назви категорії (Налаштування, ліміти, «Моє»); вікно — openCatRename
function catPencil(scope, cat) {
  return `<button type="button" data-cat-ren="${esc(cat)}" data-cat-scope="${scope}" class="inline-flex items-center justify-center text-slate-500 min-w-[32px] min-h-[32px] shrink-0" aria-label="${esc('Перейменувати категорію ' + cat)}">${ICON('pencil', 16)}</button>`;
}

// Перемикач «Важливий / Неважливий» для редакторів лімітів (core.js, personal.js) і віконця ліміту
function limitKindChip(scope, cat) {
  const k = limitKindOf(state, scope, cat), b = (v, t) => `<button type="button" data-lkind="${v}" aria-pressed="${k === v}">${t}</button>`;
  return `<div class="g-lkind" role="group" aria-label="${esc('Тип ліміту: ' + cat)}" data-lkind-scope="${scope}" data-lkind-cat="${esc(cat)}">${b('need', 'Важливий')}${b('want', 'Неважливий')}</div>`;
}

(function () {
  const inp = 'w-full p-3 sm:p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm';
  const lbl = 'block text-xs font-medium mb-1.5 text-slate-600 dark:text-slate-300';
  function modal(inner, data) {
    closeEdit();
    const m = document.createElement('div');
    m.id = 'edit-modal';
    m.className = 'fixed inset-0 z-[70] flex items-end sm:items-center justify-center sm:p-4 bg-black/50';
    m.innerHTML = `<div class="bg-white dark:bg-slate-800 w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl p-5 space-y-3.5 max-h-[92vh] overflow-y-auto" role="dialog" aria-modal="true">${inner}</div>`;
    Object.assign(m.dataset, data || {});
    document.body.appendChild(m);
    m.addEventListener('click', e => { if (e.target === m) closeEdit(); });
    return m;
  }
  const isP = s => s === 'p1' || s === 'p2';
  const me = () => { try { const o = localStorage.getItem('usbudget_push_owner'); return o === 'p1' || o === 'p2' ? o : null; } catch (e) { return null; } };
  const today = () => getTodayString();
  const r2 = v => Math.round(v * 100) / 100;
  // Записи періоду, з яких рахується «витрачено» (як на головній і в «Моє»)
  const itemsOf = scope => isP(scope) ? personalOf(scope).pe : filterByPeriod(state.expenses || []);
  const spentOf = scope => limitSpentMap(itemsOf(scope));
  const dateFor = L => { const t = today(); return t >= L.from && t <= L.to ? t : L.to; };
  const goalOuts = (scope, cat) => itemsOf(scope).filter(x => x.kind === 'savings' && x.cats && x.cats[cat] != null);
  const lname = c => c === LIMIT_OTHER ? 'Інші витрати' : c;
  const row = (l, v, cls) => `<div class="flex justify-between gap-3 py-2 border-b border-slate-100 dark:border-slate-700/60 text-sm ${cls || ''}"><span>${l}</span><b class="shrink-0 g-num">${v}</b></div>`;
  const signed = v => (v > 0 ? '+' : '−') + fmtMoney(Math.abs(v));

  function stateOf(scope, cat) {
    const L = curLimits(scope), base = Math.round((Number(limitBase(state, scope)[cat]) || 0) * L.mul), lim = L.lim[cat] || 0;
    const sp = spentOf(scope)[cat] || 0, gout = goalOuts(scope, cat).reduce((t, x) => t + (Number(x.cats[cat]) || 0), 0);
    return { L, base, lim, spent: r2(sp - gout), gout: r2(gout), left: r2(lim - sp) };
  }

  // Віконце ліміту: витрачено / ліміт, позначка, «Перекинути залишок», перекидання цього місяця
  window.openLimit = function (scope, cat) {
    const S = stateOf(scope, cat), L = S.L;
    if (!(S.lim > 0) && !(S.base > 0)) return;
    const moves = L.moves.filter(m => m.from === cat || m.to === cat);
    const ins = moves.filter(m => m.to === cat).reduce((t, m) => t + Number(m.amount), 0), outs = moves.filter(m => m.from === cat).reduce((t, m) => t + Number(m.amount), 0);
    const hist = moves.map(m => ({ date: m.date, t: m.from === cat ? `→ ${lname(m.to)}` : `← ${lname(m.from)}`, v: m.from === cat ? -m.amount : +m.amount, by: m.by, del: `deleteLimitMove('${m.id}')` }))
      .concat(goalOuts(scope, cat).map(x => ({ date: x.date, t: '→ ціль «' + String(x.title || '').replace(/^(Ліміт «[^»]*»|Залишок лімітів) → /, '') + '»', v: -Number(x.cats[cat]), by: null, del: isP(scope) ? `deletePersonal('personalExpenses', '${x.id}')` : `deleteExpense('${x.id}')` })))
      .sort((a, b) => String(b.date).localeCompare(a.date));
    // v6.82: самі покупки, з яких склалося «Витрачено»
    const buys = itemsOf(scope).filter(x => x.kind !== 'savings' && x.category === cat).map(isP(scope) ? recOfPersonal : recOfExpense);
    const m = modal(`
      <div class="flex items-center gap-2"><h3 class="text-lg font-bold min-w-0 break-words">${esc(cat)}</h3>${catPencil(scope, cat)}</div>
      ${limitKindChip(scope, cat)}
      <p class="text-xs text-slate-500">${limitKindOf(state, scope, cat) === 'need' ? 'Важливий: гроші під нього заброньовані до кінця місяця.' : 'Неважливий: залишок можна будь-коли перекинути в ціль, інший ліміт чи на інші витрати.'}</p>
      <div>
        ${row('Ліміт з налаштувань', fmtMoney(S.base))}
        ${ins ? row('Перекинуто сюди', '+' + fmtMoney(ins)) : ''}${outs ? row('Перекинуто звідси', '−' + fmtMoney(outs)) : ''}
        ${ins || outs ? row('Ліміт цього місяця', fmtMoney(S.lim), 'font-semibold') : ''}
        ${row('Витрачено', fmtMoney(S.spent))}${S.gout ? row('Списано в цілі', fmtMoney(S.gout)) : ''}
        ${row(S.left < 0 ? 'Понад ліміт' : 'Лишилось', fmtMoney(Math.abs(S.left)), 'font-semibold' + (S.left < 0 ? ' text-rose-600' : ''))}
      </div>
      ${S.left >= 1 ? `<button type="button" class="w-full py-3 rounded-xl bg-pink-500 text-white text-sm font-semibold min-h-[48px]" data-lmove>Перекинути залишок</button>` : ''}
      <div data-lim-buys><h4 class="text-sm font-bold mb-1">Покупки</h4>${buys.length ? recRows(buys) : '<p class="text-sm text-slate-500">За цей період покупок ще немає.</p>'}</div>
      ${hist.length ? `<div><h4 class="text-sm font-bold mb-1">Перекидання цього місяця</h4>${hist.map(h => `<div class="flex items-center justify-between gap-2 py-2 border-t text-sm">
          <span class="min-w-0"><span class="block break-words">${esc(h.t)}</span><span class="block text-xs text-slate-500">${esc(fmtDay(h.date) + (h.by ? ' · ' + nameOf(h.by) : ''))}</span></span>
          <span class="flex items-center gap-2 shrink-0"><b class="g-num">${signed(h.v)}</b><button type="button" class="g-chip-btn" onclick="closeEdit(); ${h.del}">Відмінити</button></span></div>`).join('')}</div>` : ''}
      <button type="button" class="w-full py-3 rounded-xl border text-sm font-medium" data-close>Закрити</button>`, { lim: cat, scope });
    m.querySelector('[data-close]').onclick = closeEdit;
    const mv = m.querySelector('[data-lmove]'); if (mv) mv.onclick = () => openLimitMove(scope, cat);
  };

  // «Перекинути»: у ціль (гроші з картки чи особистого бюджету в ціль), в інший ліміт (лише план), на інші витрати (буфер «Непередбачене»)
  window.openLimitMove = function (scope, cat, preset) {
    const S = stateOf(scope, cat), L = S.L, max = Math.floor(S.left);
    if (max < 1) { showModal('Нічого перекидати', `У ліміті «${cat}» залишку немає.`); return; }
    const rule = limitMoveRule(state, scope, cat, today(), L.from, L.to);
    if (!rule.ok) { showModal('Поки не можна', `«${cat}» — важливий ліміт: гроші під нього заброньовані. Перекинути його залишок можна, коли рахунки цієї категорії за місяць сплачено, або в останні 7 днів місяця. Якщо ці гроші справді зайві, позначте ліміт як неважливий.`); return; }
    const goals = goalsFor(scope).filter(g => !(g.current >= g.target));
    const others = Object.keys(L.lim).filter(c => c !== cat);
    let dest = preset || (goals.length ? 'goal' : others.length ? 'limit' : 'other');
    const warn = rule.warn === 'closed' ? 'Рахунки цієї категорії за місяць уже сплачено, тож залишок вільний.' : rule.warn === 'late' ? 'До кінця місяця менше тижня. Переконайтеся, що на обов’язкове ще вистачить.' : '';
    const m = modal(`
      <h3 class="text-lg font-bold">${esc('Перекинути з «' + cat + '»')}</h3>
      <p class="text-sm text-slate-500">${esc('Лишилось ' + fmtMoney(max))}</p>
      <div class="g-lkind g-lmove-dest" role="group" aria-label="Куди перекинути">
        <button type="button" data-dest="goal" ${goals.length ? '' : 'disabled'}>У ціль</button><button type="button" data-dest="limit" ${others.length ? '' : 'disabled'}>В інший ліміт</button><button type="button" data-dest="other">На інші витрати</button>
      </div>
      <div><label class="${lbl}" for="lm-amount">Сума, ${esc(getCurrency())}</label><input id="lm-amount" type="text" inputmode="decimal" value="${max}" class="${inp} g-num" style="font-size:22px"></div>
      <div data-pick></div>
      <p class="text-xs text-slate-500" data-note></p>
      ${warn ? `<p class="text-xs font-semibold text-amber-700 dark:text-amber-400">${warn}</p>` : ''}
      <div class="flex gap-2"><button type="button" class="flex-1 py-3 rounded-xl border text-sm font-medium" data-close>Скасувати</button><button type="button" class="flex-1 py-3 rounded-xl bg-pink-500 text-white text-sm font-semibold" data-go>Перекинути</button></div>`, { lim: cat, scope, move: '1' });
    const pick = m.querySelector('[data-pick]'), note = m.querySelector('[data-note]');
    const draw = () => {
      m.querySelectorAll('[data-dest]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.dest === dest)));
      if (dest === 'goal') pick.innerHTML = `<label class="${lbl}" for="lm-goal">Ціль</label><select id="lm-goal" class="${inp}">${goals.map(g => `<option value="${g.id}">${esc(g.title)}</option>`).join('')}</select>`;
      else if (dest === 'limit') pick.innerHTML = `<label class="${lbl}" for="lm-to">Ліміт</label><select id="lm-to" class="${inp}">${others.map(c => `<option value="${esc(c)}">${esc(c + (limitKindOf(state, scope, c) === 'need' ? ' · важливий' : ''))}</option>`).join('')}</select>`;
      else pick.innerHTML = '';
      note.textContent = dest === 'goal' ? (isP(scope) ? 'Гроші підуть з вашого особистого бюджету в ціль, ліміт на цей місяць зменшиться.' : 'Гроші підуть зі спільної картки в ціль, ліміт на цей місяць зменшиться.')
        : dest === 'limit' ? 'Гроші лишаються на картці: цей ліміт меншає, вибраний — більшає. Діє лише цього місяця.'
        : isP(scope) || !(L.otherBase > 0) ? 'Ліміт меншає, і ці гроші можна витратити на покупки без ліміту. Діє лише цього місяця.' : 'Поповнить «Непередбачене» — на покупки без ліміту. Діє лише цього місяця.';
    };
    m.querySelectorAll('[data-dest]').forEach(b => { b.onclick = () => { if (!b.disabled) { dest = b.dataset.dest; draw(); } }; });
    draw();
    m.querySelector('[data-close]').onclick = closeEdit;
    m.querySelector('[data-go]').onclick = () => {
      const raw = parseFloat(String(m.querySelector('#lm-amount').value).replace(/[\s\u00a0]/g, '').replace(',', '.'));
      const amt = Math.min(max, Math.round((raw || 0) * 100) / 100);
      if (!(amt >= 1)) { m.querySelector('#lm-amount').focus(); return; }
      const id = 'lm_' + Date.now(), date = dateFor(L), by = me();
      if (dest === 'goal') {
        const gid = m.querySelector('#lm-goal').value; if (!gid) return;
        const go = () => {
          const g = (state.goals || []).find(x => x.id === gid); if (!g) { closeEdit(); return; } // жива ціль: база могла замінити state (v6.79)
          const rec = { id, date, paidOn: today(), title: 'Ліміт «' + cat + '» → ' + g.title, amount: amt, category: 'Скарбничка', kind: 'savings', cats: { [cat]: amt } };
          if (by && !isP(scope)) rec.mby = by; // v6.71: хто перекинув — для сповіщення партнеру
          if (isP(scope)) (state.personalExpenses = state.personalExpenses || []).push(Object.assign(rec, { owner: scope }));
          else state.expenses.push(Object.assign(rec, { payer: 'card' }));
          g.current += amt;
          (g.history = g.history || []).push({ date: today(), partner: isP(scope) ? scope : 'card', amount: amt, src: id });
          closeEdit(); saveToCloud(); renderAll();
        };
        // На спільній картці менше, ніж треба на обов'язкове, — попереджаємо
        if (!isP(scope)) {
          const sp = spentOf('shared'), need = Object.keys(L.lim).filter(c => limitKindOf(state, 'shared', c) === 'need').reduce((t, c) => t + Math.max(0, L.lim[c] - (sp[c] || 0)), 0), card = v4Card(state);
          if (card - amt < need) { showConfirmModal('На обов’язкове може не вистачити', `На картці ${fmtMoney(card)}, а на обов’язкове цього місяця треба ще ${fmtMoney(need)}. Усе одно перекинути ${fmtMoney(amt)} у «${g.title}»?`, go, 'Перекинути'); return; }
        }
        go();
        return;
      }
      const to = dest === 'limit' ? m.querySelector('#lm-to').value : LIMIT_OTHER;
      const rec = { id, date, scope, from: cat, to, amount: amt };
      if (by) rec.by = by;
      (state.limitMoves = state.limitMoves || []).push(rec);
      closeEdit(); saveToCloud(); renderAll();
    };
  };

  // v6.71: «Покрити з …» на головній — перекидання з неважливого в перевищений важливий
  function coverFrom(from, to, amt) {
    const L = curLimits('shared'), sp = spentOf('shared'), left = Math.floor((L.lim[from] || 0) - (sp[from] || 0)), a = Math.min(amt, left);
    if (!(a >= 1)) return;
    const rec = { id: 'lm_' + Date.now(), date: dateFor(L), scope: 'shared', from, to, amount: a }, by = me();
    if (by) rec.by = by;
    (state.limitMoves = state.limitMoves || []).push(rec);
    saveToCloud(); renderAll();
  }

  // v6.80: нова назва — одразу в записах, регулярних, ліміті й правилах імпорту; «Відмінити» повертає стару
  function openCatRename(scope, cat) {
    const m = modal(`
      <h3 class="text-lg font-bold">Перейменувати категорію</h3>
      <form novalidate class="space-y-3.5">
        <div><label class="${lbl}" for="cat-new">Нова назва</label><input id="cat-new" type="text" maxlength="40" autocomplete="off" class="${inp}" value="${esc(cat)}"></div>
        <p class="text-xs text-slate-500">Назва зміниться і в уже записаних витратах, лімітах та регулярних платежах. Суми не зміняться.</p>
        <p id="cat-err" class="text-xs text-rose-500 min-h-4" role="alert"></p>
        <div class="flex gap-2"><button type="button" data-close class="flex-1 py-3 rounded-xl border text-sm font-medium">Скасувати</button>
        <button type="submit" class="flex-1 py-3 rounded-xl bg-pink-500 text-white text-sm font-semibold">Зберегти</button></div>
      </form>`);
    m.querySelector('[data-close]').onclick = closeEdit;
    m.querySelector('form').onsubmit = ev => {
      ev.preventDefault();
      if (scope === 'shared' && !Array.isArray(state.settings.categories)) state.settings.categories = getCategories().slice();
      const before = clone(flattenState(state)), order = listOrder(), r = renameCategoryIn(state, scope, cat, m.querySelector('#cat-new').value);
      const msg = { bad: 'Введіть назву до 40 символів.', taken: 'Така категорія вже є.', gone: 'Цієї категорії вже немає: її змінили на іншому телефоні.' }[r];
      if (msg) { m.querySelector('#cat-err').textContent = msg; return; }
      closeEdit();
      if (r === 'same') return;
      const after = flattenState(state), touched = {};
      Object.keys(Object.assign({}, before, after)).forEach(p => { if (JSON.stringify(before[p]) !== JSON.stringify(after[p])) touched[p] = before[p]; });
      saveToCloud(); renderAll(); renderCategoriesList(); renderCategoryLimitsEditor(); updateFormOptions();
      showUndo(touched, 'Категорію перейменовано', order);
    };
  }
  document.addEventListener('change', e => {
    const c = e.target.dataset && e.target.dataset.catLimit; if (c === undefined) return;
    if (isP(e.target.dataset.catScope)) updatePersonalCategoryLimit(e.target.dataset.catScope, c, e.target.value); else updateCategoryLimit(c, e.target.value);
  });

  document.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const t = e.target.closest && e.target.closest('div[data-lim]');
    if (t && !t.closest('#edit-modal')) { e.preventDefault(); openLimit(t.dataset.limScope || 'shared', t.dataset.lim); }
  });
  document.addEventListener('click', e => {
    const rn = e.target.closest('[data-cat-ren]'); if (rn) { openCatRename(rn.dataset.catScope || 'shared', rn.dataset.catRen); return; }
    const dl = e.target.closest('[data-cat-del]'); if (dl) { if (isP(dl.dataset.catScope)) deletePersonalCategory(dl.dataset.catScope, dl.dataset.catDel); else deleteCategory(dl.dataset.catDel); return; }
    const hd = e.target.closest('[data-cover-hide]');
    if (hd) {
      // лише поточний місяць; записи минулих місяців прибираємо
      const from = curLimits('shared').from, prev = ((state.settings.coverHide || {})[from]) || [];
      state.settings.coverHide = { [from]: prev.concat(prev.indexOf(hd.dataset.coverHide) < 0 ? [hd.dataset.coverHide] : []) };
      saveToCloud(); renderAll(); return;
    }
    const cv = e.target.closest('[data-cover-from]');
    if (cv) { coverFrom(cv.dataset.coverFrom, cv.dataset.coverTo, Number(cv.dataset.coverAmt)); return; }
    const k = e.target.closest('[data-lkind]');
    if (k) { const g = k.closest('[data-lkind-scope]'); if (g && !g.closest('.g-lmove-dest')) { setLimitKind(g.dataset.lkindScope, g.dataset.lkindCat, k.dataset.lkind); return; } }
    const t = e.target.closest('[data-lim]');
    if (t && !t.closest('#edit-modal')) openLimit(t.dataset.limScope || 'shared', t.dataset.lim);
  });
})();
