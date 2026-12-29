/* UsBudget — доповнення #usbudget-inbox (v6.45.9, крок 6 розділення: перенесено з index.html як є; реєструється через onRender/onTab/onPersonal). */
    // «Нові з картки» (v6.8): платежі з телефона (api/inbox.js) чекають у гілці бази inbox (до v6.15 — shared_budget_data/inbox), доки їх не підтвердять.
    (function () {
      let inbox = {}, listening = false, showAll = false, showOthers = false;
      // v6.14: кожен бачить свої платежі; «чий телефон» — той самий вибір, що й для нагадувань
      const ME = 'usbudget_push_owner';
      const me = () => { try { return localStorage.getItem(ME); } catch (e) { return null; } };
      const CODE = { '₴': 'UAH', '$': 'USD', '€': 'EUR', 'zł': 'PLN' };
      const appCode = () => CODE[(state.settings || {}).currency] || 'UAH';
      const e = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
      const pad = n => String(n).padStart(2, '0');
      const isoOf = ts => { const d = new Date(ts); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
      const whenOf = ts => { const d = new Date(ts), t = pad(d.getHours()) + ':' + pad(d.getMinutes()); return isoOf(ts) === getTodayString() ? 'сьогодні ' + t : pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + ' ' + t; };
      // v6.79: уже додане (повтор від банку або додав партнер) не показуємо вдруге
      const taken = id => ['expenses', 'personalExpenses', 'personalIncomes'].some(l => (state[l] || []).some(r => r && r.bank === 'inbox:' + id));
      const twinHtml = t => !t ? '' : `<p class="text-xs font-semibold text-amber-700 dark:text-amber-400 pt-1" data-ib-twin>${e(t.wait ? `Схоже на повтор: «${t.title}» теж чекає, телефон ${nameOf(t.who)}` : `Схоже на повтор: уже записано «${t.title}», ${String(t.date).split('-').reverse().slice(0, 2).join('.')}`)}</p>`;
      const btns = (t, ok) => { const a = 'class="g-btn-sm" style="padding:0 16px;font-size:13px"', b = 'class="px-3 rounded-lg border text-sm min-h-[40px]"';
        return `<button type="button" data-ib-ok ${t ? b : a}>${t ? 'Усе одно додати' : ok}</button>
            <button type="button" data-ib-skip ${t ? a : b}>Пропустити</button>`; };
      const items = () => Object.values(inbox || {}).filter(x => x && x.id && x.amount > 0 && !taken(x.id)).sort((a, b) => b.ts - a.ts);
      // v6.15: окрема гілка бази «inbox» — новий платіж не будить слухача всього бюджету
      const ref = id => db.ref('inbox' + (id ? '/' + id : ''));

      // Підказка категорії: правила й слова імпорту виписок
      function guess(it) {
        const rule = (typeof impRules === 'function' ? impRules() : []).find(r => r.k === impKey(it.merchant));
        // Новий магазин — «Особисте»; далі — як вибрали минулого разу (правило спільне з імпортом виписок)
        const partner = it.who === 'p1' ? 'p2' : 'p1';
        const forW = rule && (rule.for === 'shared' || rule.for === it.who || rule.for === partner) ? rule.for : it.who;
        const list = forW === 'shared' ? (state.settings.categories || []) : (((state.personalCategories || {})[forW] || []).concat(['Інше']));
        const g = rule && rule.cat ? rule.cat : impGuess({ title: it.merchant, mcc: it.mcc || '', bcat: '' });
        return { cat: impCatName(g, list), for: forW === 'shared' ? (rule.pay === 'card' ? 'shared:card' : 'shared:' + it.who) : forW === partner ? 'partner' : 'own' };
      }
      const ownerOf = (it, f) => f === 'partner' ? (it.who === 'p1' ? 'p2' : 'p1') : it.who;
      const catsFor = (it, f) => f === 'own' || f === 'partner' ? (((state.personalCategories || {})[ownerOf(it, f)] || []).concat(['Інше'])) : (state.settings.categories || []);
      const sel = (attr, opts, cur, label) => `<select ${attr} aria-label="${e(label)}" class="p-2 rounded-lg border bg-slate-50 dark:bg-slate-900 text-sm min-h-[40px] max-w-full">${opts.map(o => `<option value="${e(o[0])}"${o[0] === cur ? ' selected' : ''}>${e(o[1])}</option>`).join('')}</select>`;
      const draft = {};
      // v6.80: платіж із телефона, що є регулярним, — одразу як регулярний. Картка невідома: своя або спільна
      function billOf(it) {
        const r = impRules().find(x => x.k === impKey(it.merchant)), q = [{ amount: it.amount, date: isoOf(it.ts), title: it.merchant, isIn: it.kind === 'in', cat: impGuess({ title: it.merchant, mcc: it.mcc || '', bcat: '' }), rule: r ? r.fx : undefined }];
        const a = matchBills(state, q, it.who)[0], b = it.kind === 'in' ? null : matchBills(state, q, 'card')[0];
        return a && b && a.fx !== b.fx ? (a.sure === b.sure ? null : a.sure ? a : b) : a || b;
      }
      const billOpts = it => (state.fixedExpenses || []).filter(f => billFits(f, it.kind === 'in', it.who) || (it.kind !== 'in' && fxPayer(f) === 'card' && billFits(f, false, 'card'))).filter(f => { const n = billNear(f, isoOf(it.ts), 14); return n && !n.key; }).map(f => ['fx:' + f.id, 'Регулярний: ' + f.title]);
      // Чернетка й попередження про повтор; автоматичний вибір оновлюємо, якщо платіж тим часом позначили сплаченим
      function billDraft(it, d, field, usual) {
        const m = billOf(it), v = m && !m.key ? 'fx:' + m.fx.id : usual;
        if (d.auto === undefined || (d.auto && d[field] !== v)) { d[field] = v; d.auto = true; }
        if (/^fx:/.test(d[field]) && !billOpts(it).some(o => o[0] === d[field])) d[field] = usual;
        return m && m.key ? { title: m.fx.title, date: m.occ, wait: false } : null;
      }
      const billNote = (it, v) => { const f = /^fx:/.test(v) && state.fixedExpenses.find(x => x.id === v.slice(3)), n = f && billNear(f, isoOf(it.ts), 14); return n ? `<p class="text-xs text-slate-500 pt-1">${e('Буде позначено сплаченим за ' + n.occ.slice(8) + '.' + n.occ.slice(5, 7) + '.')}</p>` : ''; };

      function rowHtml(it) {
        if (it.kind === 'in') return inRowHtml(it);
        const d = draft[it.id] = draft[it.id] || Object.assign({ amount: it.amount }, guess(it));
        const paid = billDraft(it, d, 'for', d.usual = d.usual || d.for), isFx = /^fx:/.test(d.for);
        const foreign = it.currency && it.currency !== appCode(), twin = inboxTwin(it, state, items()) || paid;
        const forOpts = [['shared:' + it.who, 'Спільне · платить ' + nameOf(it.who)], ['shared:card', 'Спільне · зі спільної картки'], ['own', 'Особисте · ' + nameOf(it.who)], ['partner', 'Особисте · ' + nameOf(ownerOf(it, 'partner')) + ' (платив(ла) ' + nameOf(it.who) + ')']];
        return `<div class="py-3 border-t" data-ib="${e(it.id)}">
          <div class="flex items-baseline gap-3"><div class="flex-1 min-w-0"><div class="font-semibold truncate">${e(it.merchant)}</div>
            <div class="text-xs text-slate-500">${e(whenOf(it.ts))} · ${e(nameOf(it.who))}${it.card ? ' · ' + e(it.card) : ''}${foreign ? ' · ' + e(it.amount + ' ' + it.currency) + ' — перевірте суму' : ''}</div>${it.raw ? `<div class="text-xs text-slate-500 truncate" title="${e(it.raw)}">${e(it.raw)}</div>` : ''}${twinHtml(twin)}</div>
            <input type="number" step="any" inputmode="decimal" data-ib-amt value="${e(d.amount)}" aria-label="Сума" class="w-24 p-2 rounded-lg border bg-slate-50 dark:bg-slate-900 text-sm text-right g-num min-h-[40px]"></div>
          <div class="pt-2 flex flex-wrap gap-2 items-center">${isFx ? '' : sel('data-ib-cat', catsFor(it, d.for).map(c => [c, c]), d.cat, 'Категорія')}${sel('data-ib-for', forOpts.concat(billOpts(it)), d.for, 'Чиє')}
            ${btns(twin, isFx ? 'Провести' : 'Додати')}</div>${billNote(it, d.for)}</div>`;
      }

      // Надходження (v6.10): «+сума», додається як особистий дохід того, хто вибраний
      function inRowHtml(it) {
        const d = draft[it.id] = draft[it.id] || { amount: it.amount, owner: it.who };
        const paid = billDraft(it, d, 'owner', it.who);
        const foreign = it.currency && it.currency !== appCode(), twin = inboxTwin(it, state, items()) || paid;
        return `<div class="py-3 border-t" data-ib="${e(it.id)}">
          <div class="flex items-baseline gap-3"><div class="flex-1 min-w-0"><div class="font-semibold truncate">${e(it.merchant)}</div>
            <div class="text-xs text-slate-500"><b class="text-emerald-600">Надходження</b> · ${e(whenOf(it.ts))} · ${e(nameOf(it.who))}${foreign ? ' · ' + e(it.amount + ' ' + it.currency) + ' — перевірте суму' : ''}</div>${it.raw ? `<div class="text-xs text-slate-500 truncate" title="${e(it.raw)}">${e(it.raw)}</div>` : ''}${twinHtml(twin)}</div>
            <span class="font-bold text-emerald-600" aria-hidden="true">+</span><input type="number" step="any" inputmode="decimal" data-ib-amt value="${e(d.amount)}" aria-label="Сума" class="w-24 p-2 rounded-lg border bg-slate-50 dark:bg-slate-900 text-sm text-right g-num min-h-[40px]"></div>
          <div class="pt-2 flex flex-wrap gap-2 items-center">${sel('data-ib-owner', ['p1', 'p2'].map(k => [k, 'Особистий дохід · ' + nameOf(k)]).concat(billOpts(it)), d.owner, 'Чий дохід')}
            ${btns(twin, 'Додати як дохід')}</div>${billNote(it, d.owner)}</div>`;
      }

      function render() {
        const tab = document.getElementById('tab-dashboard'), recent = document.getElementById('g-recent');
        let box = document.getElementById('g-inbox');
        const all = items(), mine = me(), other = mine === 'p1' ? 'p2' : 'p1';
        const own = mine ? all.filter(x => x.who === mine) : all, others = mine ? all.filter(x => x.who !== mine) : [];
        const list = own.concat(showOthers ? others : []);
        if (!own.length && !others.length) { if (box) box.remove(); return; }
        if (!tab || !recent) return;
        if (!box) { box = document.createElement('div'); box.id = 'g-inbox'; box.dataset.fold = '0'; box.className = 'bg-white dark:bg-slate-800/80 rounded-2xl p-4'; }
        // місце тримає layout.js; тут — лише перша поява
        if (!box.isConnected) { recent.before(box); if (window.usbLayout) usbLayout.homeRun(); }
        const shown = showAll ? list : list.slice(0, 3);
        const top = `<div class="flex items-center justify-between mb-1"><h3 class="text-sm">Нові з картки · ${own.length}</h3></div>
          <p class="text-xs text-slate-500 mb-1">Прийшли з телефона. У бюджет потрапить лише те, що ви додасте.</p>
          ${mine ? `<p class="text-xs text-slate-500 mb-1"><span>Телефон: ${e(nameOf(mine))}</span> · <button type="button" data-ib-me="${other}" class="underline min-h-[32px]">змінити</button></p>`
            : `<div class="flex flex-wrap items-center gap-2 text-sm py-1"><span>Чий це телефон?</span>${['p1', 'p2'].map(k => `<button type="button" data-ib-me="${k}" class="px-3 rounded-lg border min-h-[36px]">${e(nameOf(k))}</button>`).join('')}</div>`}
          ${own.length ? '' : '<p class="text-xs text-slate-500 py-1">У вас нових немає.</p>'}`;
        const foot = `${others.length ? `<button type="button" data-ib-others class="text-xs font-semibold text-pink-600 min-h-[36px] px-2">${showOthers ? 'Сховати інший телефон' : 'Інший телефон: ' + e(nameOf(other)) + ' (' + others.length + ')'}</button>` : ''}
          ${list.length > 3 ? `<button type="button" data-ib-more class="text-xs font-semibold text-pink-600 min-h-[36px] px-2">${showAll ? 'Згорнути' : 'Показати всі (' + list.length + ')'}</button>` : ''}`;
        // v6.79: міняємо лише те, що змінилося — відкритий список вибору, фокус і місце на екрані лишаються
        if (!box.firstElementChild) box.innerHTML = '<div></div><div></div><div></div>';
        const [hd, rows, ft] = box.children, set = (el, h) => { if (el._h !== h) { el.innerHTML = h; el._h = h; } };
        set(hd, top); set(ft, foot);
        const old = new Map([...rows.children].map(r => [r.dataset.ib, r]));
        let prev = null;
        shown.forEach(it => {
          const h = rowHtml(it); let r = old.get(it.id); old.delete(it.id);
          const busy = r && document.activeElement && r.contains(document.activeElement) && document.activeElement.matches('input,select'); // людина саме вводить суму чи вибирає
          if (!r || (r._h !== h && !busy)) { const t = document.createElement('div'); t.innerHTML = h; const n = t.firstElementChild; n._h = h; if (r) r.replaceWith(n); r = n; }
          const next = prev ? prev.nextElementSibling : rows.firstElementChild;
          if (next !== r) rows.insertBefore(r, next);
          prev = r;
        });
        old.forEach(r => r.remove());
      }

      function accept(id) {
        const it = inbox[id], d = draft[id]; if (!it || !d) return;
        if (taken(id)) { drop(id); render(); return; }
        const amount = Math.round(Number(String(d.amount).replace(',', '.')) * 100) / 100;
        if (!(amount > 0)) { showModal('Сума', 'Вкажіть суму більше нуля.'); return; }
        const pick = it.kind === 'in' ? d.owner : d.for, fx = /^fx:/.test(pick) && (state.fixedExpenses || []).find(f => f.id === pick.slice(3)), was = billOf(it);
        const due = fx && billNear(fx, isoOf(it.ts), 14);
        if (/^fx:/.test(pick) && (!due || due.key)) { d.auto = true; render(); return; } // щойно позначили на іншому телефоні — показати попередження
        const before = clone(flattenState(state));
        if (fx) bookOccurrence(fx, due.occ, { amount, paidOn: isoOf(it.ts), ts: it.ts, bank: 'inbox:' + id, payer: fx.kind === 'income' || fx.kind === 'contribution' || fxPayer(fx) === 'card' || fxPayer(fx) === it.who ? undefined : it.who });
        else if (it.kind === 'in') (state.personalIncomes = state.personalIncomes || []).push({ id: 'ib_' + id, owner: d.owner, date: isoOf(it.ts), source: it.merchant, amount, bank: 'inbox:' + id, ts: it.ts });
        else {
          const rec = { id: 'ib_' + id, date: isoOf(it.ts), title: it.merchant, amount, category: d.cat, bank: 'inbox:' + id, ts: it.ts };
          if (d.for === 'own' || d.for === 'partner') (state.personalExpenses = state.personalExpenses || []).push(persRec(rec, ownerOf(it, d.for), it.who));
          else state.expenses.push(Object.assign(rec, { payer: d.for === 'shared:card' ? 'card' : it.who }, it.who === 'p1' || it.who === 'p2' ? { by: it.who } : {}));
          // Запам'ятати вибір для цього магазину
          const k = impKey(it.merchant), rules = (state.settings.importRules || []).slice(), j = rules.findIndex(x => x.k === k);
          const r = Object.assign({}, rules[j] || {}, { k, skip: false, cat: d.cat, for: d.for === 'own' || d.for === 'partner' ? ownerOf(it, d.for) : 'shared', pay: d.for === 'shared:card' ? 'card' : it.who });
          if (was && !was.key) r.fx = ''; // v6.80: запропонований регулярний відхилили — більше не пропонувати
          if (k) { if (j >= 0) rules[j] = r; else rules.push(r); state.settings.importRules = rules; }
        }
        if (fx && (!was || was.fx.id !== fx.id)) { // вибрали регулярний самі — запамʼятати цього отримувача
          const k = impKey(it.merchant), rules = (state.settings.importRules || []).slice(), j = rules.findIndex(x => x.k === k), g = draft[id];
          if (k) { const r = Object.assign({ k, skip: false, cat: g.cat || fx.category || 'Інше', for: 'shared' }, rules[j] || {}, { fx: fx.id }); if (j >= 0) rules[j] = r; else rules.push(r); state.settings.importRules = rules; }
        }
        const after = flattenState(state), touched = {};
        Object.keys(Object.assign({}, before, after)).forEach(k => { if (JSON.stringify(before[k]) !== JSON.stringify(after[k])) touched[k] = before[k]; });
        saveToCloud(); drop(id, it); renderAll(); // спершу зберегти: видалення з inbox одразу будить слухача всієї бази, і він затер би незбережений запис
        showUndo(touched, 'Додано: ' + it.merchant);
        restoreOnUndo(id, it);
        if (it.kind === 'in' && window.paydayOffer) paydayOffer('ib_' + id); // v6.53: «Розподілимо?»
      }
      function skip(id) {
        const it = inbox[id]; if (!it) return;
        drop(id, it); render();
        showUndo({}, 'Пропущено: ' + it.merchant);
        restoreOnUndo(id, it);
      }
      function drop(id) { delete inbox[id]; delete draft[id]; try { ref(id).remove(); } catch (err) {} }
      function restoreOnUndo(id, it) {
        const b = document.querySelector('#undo-toast button'); if (!b) return;
        const prev = b.onclick;
        b.onclick = () => { prev(); inbox[id] = it; try { ref(id).set(it); } catch (err) {} render(); };
      }

      document.addEventListener('click', ev => {
        const box = ev.target.closest('#g-inbox'); if (!box) return;
        if (ev.target.closest('[data-ib-more]')) { showAll = !showAll; render(); return; }
        if (ev.target.closest('[data-ib-others]')) { showOthers = !showOthers; render(); return; }
        const meBtn = ev.target.closest('[data-ib-me]');
        if (meBtn) { try { localStorage.setItem(ME, meBtn.dataset.ibMe); } catch (err) {} showOthers = false; render(); return; }
        const row = ev.target.closest('[data-ib]'); if (!row) return;
        if (ev.target.closest('[data-ib-ok]')) accept(row.dataset.ib);
        else if (ev.target.closest('[data-ib-skip]')) skip(row.dataset.ib);
      });
      document.addEventListener('change', ev => {
        const row = ev.target.closest('#g-inbox [data-ib]'); if (!row) return;
        const id = row.dataset.ib, d = draft[id], it = inbox[id]; if (!d || !it) return;
        if (ev.target.matches('[data-ib-cat]')) d.cat = ev.target.value;
        else if (ev.target.matches('[data-ib-owner]')) { d.owner = ev.target.value; d.auto = false; ev.target.blur(); render(); }
        else if (ev.target.matches('[data-ib-for]')) { const fxRow = [d.for, ev.target.value].some(v => /^fx:/.test(v)); d.for = ev.target.value; d.auto = false; const cs = catsFor(it, d.for); if (!/^fx:/.test(d.for) && cs.indexOf(d.cat) < 0) d.cat = impCatName(d.cat, cs);
          if (fxRow) { ev.target.blur(); render(); return; } // інший вигляд рядка: без категорії, з терміном
          // лише список категорій цього платежу: повне перемальовування зсувало сторінку (до v6.79)
          const c = row.querySelector('[data-ib-cat]'); if (c) c.outerHTML = sel('data-ib-cat', cs.map(x => [x, x]), d.cat, 'Категорія'); }
        row._h = rowHtml(it);
      });
      document.addEventListener('input', ev => { const row = ev.target.closest('#g-inbox [data-ib]'); if (row && ev.target.matches('[data-ib-amt]') && draft[row.dataset.ib]) draft[row.dataset.ib].amount = ev.target.value; });
      document.addEventListener('focusout', ev => { if (ev.target.matches && ev.target.matches('#g-inbox [data-ib-amt], #g-inbox select')) setTimeout(render, 0); });

      function listen() {
        if (listening || typeof db === 'undefined' || !db) return;
        const au = authApi(); if (AUTH_REQUIRED && au && !au.currentUser) return; // до входу база відмовить і слухач згасне назавжди
        listening = true;
        ref().on('value', s => { inbox = s.val() || {}; Object.keys(draft).forEach(k => { if (!inbox[k]) delete draft[k]; }); render(); });
        // Одноразово переносимо платежі зі старого місця (до v6.15 — shared_budget_data/inbox); старе стираємо лише після вдалого запису
        try {
          const old = db.ref(DB_ROOT + '/inbox');
          old.once('value').then(s => {
            const v = s.val();
            if (!v || typeof v !== 'object') return;
            return ref().update(v).then(() => { saveToCloud(); return old.remove(); });
          }).catch(err => console.warn('inbox move:', err));
        } catch (err) { console.warn('inbox move:', err); }
      }
      window.__inboxSet = v => { inbox = v || {}; render(); }; // для перевірок у перегляді

      // «Ще» → «Налаштування»: ключі для телефонів
      const genKey = () => { const a = new Uint8Array(32); crypto.getRandomValues(a); return Array.from(a, b => 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'[b % 62]).join(''); };
      const linkOf = k => location.origin + '/api/inbox?k=' + k;
      const send = (k, body, dry) => fetch('/api/inbox?k=' + encodeURIComponent(k) + (dry ? '&dry=1' : ''), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(r => r.json());
      document.addEventListener('click', ev => {
        if (!ev.target.closest('#ib-setup [data-ib-try]')) return;
        const out = document.getElementById('ib-try-out'), txt = (document.getElementById('ib-try').value || '').trim();
        const keys = state.settings.inboxKeys || {}, k = keys.p1 || keys.p2;
        if (!txt) { out.textContent = 'Вставте текст сповіщення.'; return; }
        if (!k) { out.textContent = 'Спершу створіть посилання.'; return; }
        out.textContent = 'Перевіряю…';
        send(k, { text: txt, src: 'android' }, true).then(j => {
          out.textContent = j.ignored ? 'Це не покупка — буде пропущено.' : j.item && j.item.kind === 'in' ? 'Надходження ' + j.item.amount + (j.item.currency ? ' ' + j.item.currency : '') + ', від: ' + j.item.merchant : j.item ? 'Сума ' + j.item.amount + (j.item.currency ? ' ' + j.item.currency : '') + ', магазин: ' + j.item.merchant : j.error === 'bad key' ? 'Сервер ще не бачить ключ. Зачекайте хвилину.' : 'Суму не знайдено.';
        }, () => { out.textContent = 'Немає зв’язку з сервером.'; });
      });
      let monoSt = null; // v6.54: які токени monobank є на Vercel
      document.addEventListener('click', async ev => {
        const b = ev.target.closest('#ib-setup [data-mono]'); if (!b) return;
        const k = b.dataset.mono, msg = b.parentElement.querySelector('[data-mono-msg]');
        msg.textContent = 'Підключаю…';
        try {
          const r = await fetch('/api/mono?setup=1', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, await authHeader()), body: JSON.stringify({ who: k }) });
          const j = await r.json();
          msg.textContent = j.ok ? 'Готово: наступна оплата карткою monobank з’явиться в «Нові з картки».'
            : j.error === 'no token' ? 'На Vercel немає MONO_TOKEN_' + k.toUpperCase() + '. Додайте його і зробіть Redeploy (крок 2).'
            : j.error === 'no key' ? 'Спершу натисніть «Створити посилання» біля свого імені вгорі.'
            : j.error === 'auth' ? 'Сервер не впізнав вхід. Вийдіть і увійдіть у застосунок ще раз.'
            : 'monobank відповів: ' + (j.error || 'помилка') + '. Перевірте токен і спробуйте за хвилину.';
        } catch (err) { msg.textContent = 'Немає зв’язку з сервером.'; }
      });
      function renderSetup() {
        const tab = document.getElementById('tab-settings'); if (!tab) return;
        let card = document.getElementById('ib-setup');
        if (!card) {
          card = document.createElement('div'); card.id = 'ib-setup'; card.dataset.fold = '0';
          card.className = 'bg-white dark:bg-slate-800/80 p-4 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-700/60 shadow-xs g-fold';
          // v6.39: згорнута, як інші картки налаштувань; вміст перемальовується, тому слухач — на самій картці
          const set = o => { card.classList.toggle('g-fold-open', o); const h = card.firstElementChild; if (h) h.setAttribute('aria-expanded', String(o)); };
          card._ibSet = set;
          const tog = ev => { const h = card.firstElementChild; if (!h || !(ev.target === h || h.contains(ev.target))) return; if (ev.type === 'keydown') { if (ev.key !== 'Enter' && ev.key !== ' ') return; ev.preventDefault(); } const o = !card.classList.contains('g-fold-open'); foldTo(card, o, set); try { localStorage.setItem('usbudget_fold_ib', o ? '1' : '0'); } catch (e2) {} };
          card.addEventListener('click', tog); card.addEventListener('keydown', tog);
          const head = tab.firstElementChild; if (head) head.after(card); else tab.prepend(card);
        }
        const keys = (state.settings || {}).inboxKeys || {};
        if (monoSt === null) { monoSt = {}; fetch('/api/mono?status=1').then(r => r.json()).then(j => { monoSt = j || {}; renderSetup(); }, () => {}); }
        const sig = JSON.stringify(keys) + nameOf('p1') + nameOf('p2') + JSON.stringify(monoSt);
        if (card.dataset.sig === sig) return;
        card.dataset.sig = sig;
        card.innerHTML = `<h3 class="text-base sm:text-lg font-bold">💳 Автоплатежі з телефона</h3>
          <p class="text-xs text-slate-500 mt-1 mb-3">Оплата Apple Pay чи Google Pay сама з'являється на головній у «Нові з картки». Кожен налаштовує свій телефон своїм посиланням.</p>
          ${['p1', 'p2'].map(k => `<div class="py-3 border-t flex flex-wrap items-center gap-2" data-ibk="${k}"><span class="font-semibold flex-1 min-w-[120px]">${e(nameOf(k))}</span>
            ${keys[k] ? `<button type="button" data-ibk-copy class="g-btn-sm" style="padding:0 14px;font-size:13px">Скопіювати посилання</button><button type="button" data-ibk-test class="px-3 rounded-lg border text-sm min-h-[40px]">Перевірити</button><button type="button" data-ibk-new class="px-3 rounded-lg border text-sm min-h-[40px]">Новий ключ</button><span data-ibk-msg class="basis-full text-xs text-slate-500"></span>`
              : `<button type="button" data-ibk-new class="g-btn-sm" style="padding:0 14px;font-size:13px">Створити посилання</button>`}</div>`).join('')}
          <details class="mt-3 border-t pt-3"><summary class="font-semibold text-sm cursor-pointer min-h-[36px]">Як налаштувати iPhone</summary>
            <ol class="list-decimal pl-5 mt-2 space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
              <li>Натисніть «Скопіювати посилання» біля свого імені.</li>
              <li>Відкрийте застосунок «Команди» → вкладка «Автоматизація» → «+» (або «Нова автоматизація»).</li>
              <li>Оберіть «Транзакція» (Transaction), позначте свої картки, «Запускати одразу» (Run Immediately) → «Далі».</li>
              <li>«Нова пуста автоматизація» → «Додати дію» → знайдіть «Отримати вміст URL» (Get Contents of URL).</li>
              <li>У поле URL вставте скопійоване посилання.</li>
              <li>Розкрийте стрілку біля дії: Метод — POST, Тіло запиту — JSON.</li>
              <li>Додайте 4 поля (Додати нове поле → Текст): amount = змінна «Сума» (Amount), merchant = «Продавець» (Merchant), card = «Картка або пропуск» (Card or Pass), src = iphone.</li>
              <li>«Готово». Заплатіть будь-що через Apple Pay — за кілька секунд платіж буде на головній.</li>
            </ol></details>
          <details class="mt-3 border-t pt-3"><summary class="font-semibold text-sm cursor-pointer min-h-[36px]">Як налаштувати Android</summary>
            <ol class="list-decimal pl-5 mt-2 space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
              <li>Встановіть MacroDroid із Google Play (безкоштовної версії досить).</li>
              <li>Натисніть «Скопіювати посилання» біля свого імені.</li>
              <li>У MacroDroid: «Додати макрос» (Add Macro). Назвіть його UsBudget.</li>
              <li>Тригер «+» → «Пристрій» → «Сповіщення» (Notification) → «Сповіщення отримано» (Notification Received). Оберіть застосунки банків, якими платите, і «Будь-який вміст». Дозвольте MacroDroid доступ до сповіщень.</li>
              <li>Дія «+» → «Мережа» (Connectivity / Web) → «HTTP-запит» (HTTP Request). Метод POST, у поле URL вставте скопійоване посилання.</li>
              <li>У «Параметри запиту» (Query parameters) додайте три: src = android; title = кнопка «…» (Magic text) → «Заголовок сповіщення» (Notification title); text = «…» → «Текст сповіщення» (Notification text).</li>
              <li>Збережіть макрос (галочка).</li>
              <li>Налаштування телефона → Батарея → MacroDroid → «Без обмежень», щоб телефон його не присипляв.</li>
              <li>Заплатіть будь-що: за кілька секунд платіж буде на головній. Зарахування, коди й повідомлення без суми сервер пропускає сам.</li>
            </ol>
            <div class="mt-3"><label for="ib-try" class="block text-sm font-semibold mb-1">Перевірити текст сповіщення</label>
              <p class="text-xs text-slate-500 mb-2">Вставте текст сповіщення банку, щоб побачити, що з нього вийде. Нічого не записується.</p>
              <textarea id="ib-try" rows="2" class="w-full p-2 rounded-lg border bg-slate-50 dark:bg-slate-900 text-sm" placeholder="Покупка 482.00 UAH Сільпо"></textarea>
              <div class="flex items-center gap-3 mt-2"><button type="button" data-ib-try class="g-btn-sm" style="padding:0 14px;font-size:13px">Перевірити текст</button><span id="ib-try-out" class="text-sm"></span></div></div>
          </details>
          <details class="mt-3 border-t pt-3" data-fold="0"><summary class="font-semibold text-sm cursor-pointer min-h-[36px]">monobank — без налаштування телефона</summary>
            <p class="text-sm text-slate-600 dark:text-slate-300 mt-2">Кожна оплата карткою monobank сама приходить у «Нові з картки», навіть якщо телефон вимкнено.</p>
            <ol class="list-decimal pl-5 mt-2 space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
              <li>Відкрийте api.monobank.ua у браузері, увійдіть через застосунок monobank (QR-код) і скопіюйте свій токен.</li>
              <li>Vercel → ваш проєкт → Settings → Environment Variables: додайте змінну з назвою, що стоїть біля вашого імені нижче, а значення — токен. Save, потім Deployments → Redeploy.</li>
              <li>Тут: «Створити посилання» біля свого імені (якщо ще немає), потім «Підключити monobank».</li>
            </ol>
            ${['p1', 'p2'].map(k => `<div class="py-3 border-t mt-2 flex flex-wrap items-center gap-2" data-mono-row="${k}"><span class="font-semibold flex-1 min-w-[120px]">${e(nameOf(k))}<span class="block text-xs font-normal text-slate-500">MONO_TOKEN_${k.toUpperCase()}</span><span class="block text-xs font-normal text-slate-500">${monoSt[k] ? 'токен на Vercel є' : monoSt[k] === false ? 'токена на Vercel ще немає' : ''}</span></span>
              <button type="button" data-mono="${k}" class="g-btn-sm" style="padding:0 14px;font-size:13px"${keys[k] ? '' : ' disabled'}>Підключити monobank</button><span class="w-full text-sm" data-mono-msg></span></div>`).join('')}
            <p class="text-xs text-slate-500 mt-2">Токен лише читає виписку — переказати гроші ним не можна. Зберігається тільки на Vercel; у застосунок і в чат його не вставляйте.</p>
          </details>
          <p class="text-xs text-slate-500 mt-3">«Новий ключ» вимикає старе посилання: тоді його треба вставити в телефон заново. Посилання нікому не пересилайте.</p>`;
        { const h = card.firstElementChild; h.classList.add('g-fold-head'); h.setAttribute('role', 'button'); h.tabIndex = 0; let o = false; try { o = localStorage.getItem('usbudget_fold_ib') === '1'; } catch (e2) {} card._ibSet(o); }
      }
      document.addEventListener('click', ev => {
        const row = ev.target.closest('#ib-setup [data-ibk]'); if (!row) return;
        const k = row.dataset.ibk, keys = Object.assign({}, state.settings.inboxKeys || {});
        if (ev.target.closest('[data-ibk-new]')) {
          const make = () => { keys[k] = genKey(); state.settings.inboxKeys = keys; saveToCloud(); renderSetup(); };
          if (keys[k]) showConfirmModal('Новий ключ', 'Старе посилання на телефоні ' + nameOf(k) + ' перестане працювати. Створити нове?', make, 'Створити');
          else make();
        } else if (ev.target.closest('[data-ibk-test]')) {
          const msg = row.querySelector('[data-ibk-msg]'); msg.textContent = 'Надсилаю…';
          send(keys[k], { amount: 1, merchant: 'Перевірка зв’язку', src: 'test' }).then(j => {
            msg.textContent = j.ok ? 'Працює: тестовий платіж 1 ₴ з’явиться на головній. Його можна пропустити.' : j.error === 'bad key' ? 'Сервер ще не бачить цей ключ. Зачекайте хвилину й спробуйте знову.' : 'Помилка сервера: ' + (j.error || '?');
          }, () => { msg.textContent = 'Немає зв’язку з сервером.'; });
        } else if (ev.target.closest('[data-ibk-copy]')) {
          const url = linkOf(keys[k]), b = ev.target.closest('button');
          const ok = () => { b.textContent = 'Скопійовано'; setTimeout(() => { b.textContent = 'Скопіювати посилання'; }, 2000); };
          (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(ok, () => showModal('Посилання', url));
        }
      });

      onRender(function () { listen(); render(); renderSetup(); });
      listen(); render(); renderSetup();
    })();
