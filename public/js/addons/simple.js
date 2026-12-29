/* UsBudget — доповнення #usbudget-simple (v6.45.9, крок 6 розділення: перенесено з index.html як є; реєструється через onRender/onTab/onPersonal). */
    // v5.8–5.9: кнопка «+» питає, що сталося; «звідки це число?»; головна з трьох блоків і «Детальніше»
    (function () {
      const openQuickExpense = openQuickAdd;
      const inp = 'w-full p-3 sm:p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm';
      const lbl = 'block text-xs font-medium mb-1.5 text-slate-600 dark:text-slate-300';
      const sumOf = (a, f) => a.reduce((t, x) => t + (Number(x.amount) || 0), 0);
      const other = k => k === 'p1' ? 'p2' : 'p1';
      const lastWho = () => { try { return localStorage.getItem('usbudget_qa_who') || pushOwner(); } catch (e) { return 'p1'; } };

      function modal(inner) {
        closeEdit();
        const m = document.createElement('div');
        m.id = 'edit-modal';
        m.className = 'fixed inset-0 z-[70] flex items-end sm:items-center justify-center sm:p-4 bg-black/50';
        m.innerHTML = `<div class="bg-white dark:bg-slate-800 w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl p-5 space-y-3.5 max-h-[92vh] overflow-y-auto">${inner}</div>`;
        document.body.appendChild(m);
        m.addEventListener('click', e => { if (e.target === m) closeEdit(); });
        return m;
      }

      // Записує зміну й дає «Скасувати»
      function commit(change, text) {
        const before = clone(flattenState(state));
        change();
        const after = flattenState(state), touched = {};
        Object.keys(Object.assign({}, before, after)).forEach(k => { if (JSON.stringify(before[k]) !== JSON.stringify(after[k])) touched[k] = before[k]; });
        closeEdit(); saveToCloud(); renderAll();
        showUndo(touched, text);
      }

      const whoChips = (name, sel) => ['p1', 'p2'].map(k => `<label class="g-chip"><input type="radio" name="${name}" value="${k}"${k === sel ? ' checked' : ''}><span>${esc(nameOf(k))}</span></label>`).join('');

      // v6.52: «+» одразу відкриває витрату; угорі — вкладки «Витрата / На картку / Борг / Дохід» (замість вікна «Що сталося?»)
      const QTABS = [['expense', 'Витрата'], ['put', 'Внесок'], ['debt', 'Борг'], ['income', 'Дохід']];
      function withTabs(m, on) {
        const h = m.querySelector('h3'); if (!h || m.querySelector('.g-qtabs')) return;
        h.classList.add('sr-only');
        h.insertAdjacentHTML('beforebegin', `<div class="g-qtabs" role="tablist" aria-label="Що сталося?">${QTABS.map(([id, l]) => `<button type="button" role="tab" data-add="${id}" aria-selected="${id === on}" class="g-qtab${id === on ? ' is-on' : ''}">${l}</button>`).join('')}</div>`);
        m.querySelectorAll('[data-add]').forEach(b => { b.onclick = () => {
          const id = b.dataset.add; if (id === on) return;
          // v6.53: без повторної анімації й без клавіатури — вікно лише міняє вміст
          const html = document.documentElement; html.classList.add('g-qswitch'); clearTimeout(withTabs.t); withTabs.t = setTimeout(() => html.classList.remove('g-qswitch'), 400);
          id === 'expense' ? openQuickAdd() : openSimple(id);
        }; });
      }
      openQuickAdd = function () { openQuickExpense(); const m = document.getElementById('edit-modal'); if (m) withTabs(m, 'expense'); };

      // Крок 2: коротка форма (внесок, борг, дохід)
      function openSimple(kind) {
        const s = v4Settle(v4Balance(state)), debt = kind === 'debt' && s.debtor;
        const who = debt ? s.debtor : lastWho();
        const T = {
          put: { h: 'Внесок на спільну картку', who: 'Хто вніс', btn: 'Записати внесок' },
          debt: { h: 'Повернули борг', who: 'Хто віддав гроші', btn: 'Записати повернення' },
          income: { h: 'Отримали гроші', who: 'Хто отримав', btn: 'Записати дохід' }
        }[kind];
        const m = modal(`
          <form novalidate class="space-y-3.5">
            <h3>${T.h}</h3>
            <fieldset class="g-chips"><legend class="${lbl}">${T.who}</legend>${whoChips('qs-who', who)}</fieldset>
            ${kind === 'debt' ? `<p id="qs-to" class="text-sm text-slate-600 dark:text-slate-300"></p>` : ''}
            <div><label class="${lbl}" for="qs-amount">Сума, ${esc(getCurrency())}</label><input id="qs-amount" type="number" inputmode="decimal" step="any" placeholder="0" value="${debt ? s.toPartner : ''}" class="${inp} g-num" style="font-size:24px"></div>
            ${kind === 'income' ? `<div><label class="${lbl}" for="qs-src">Що це</label><input id="qs-src" type="text" placeholder="Наприклад: зарплата, аванс" class="${inp}"></div>` : ''}
            <div><label class="${lbl}" for="qs-date">Дата</label><input id="qs-date" type="date" value="${getTodayString()}" class="${inp}"></div>
            ${kind === 'income' ? `<p class="text-xs text-slate-500">Дохід записується в «Моє» вибраної людини і не чіпає спільну картку.</p>` : ''}
            <p id="qs-err" class="text-xs text-rose-500 min-h-4"></p>
            <div class="flex gap-2">
              <button type="button" id="qs-back" class="flex-1 py-3 rounded-xl border text-sm font-medium">Скасувати</button>
              <button type="submit" class="flex-1 py-3 rounded-xl bg-pink-500 text-white text-sm font-semibold">${T.btn}</button>
            </div>
          </form>`);
        const f = m.querySelector('form'), val = id => m.querySelector('#' + id).value, who$ = () => (f.querySelector('input[name="qs-who"]:checked') || {}).value || 'p1';
        const toLine = () => { const el = m.querySelector('#qs-to'); if (el) el.textContent = 'Кому: ' + nameOf(other(who$())); };
        toLine(); f.querySelectorAll('input[name="qs-who"]').forEach(r => { r.onchange = toLine; });
        withTabs(m, kind);
        m.querySelector('#qs-back').onclick = closeEdit;
        f.onsubmit = ev => {
          ev.preventDefault();
          const amount = Number(val('qs-amount')), date = val('qs-date') || getTodayString(), w = who$();
          if (!(amount > 0) || amount > 1e9) { m.querySelector('#qs-err').textContent = 'Вкажіть суму.'; return; }
          try { localStorage.setItem('usbudget_qa_who', w); } catch (e) {}
          if (kind === 'put') commit(() => (state.contributions = state.contributions || []).push({ id: 'ct_' + Date.now(), date, from: w, amount, note: '' }), `Внесок на картку: ${nameOf(w)} — ${fmtMoney(amount)}`);
          else if (kind === 'debt') commit(() => (state.settlements = state.settlements || []).push({ id: 'st_' + Date.now(), date, from: w, to: other(w), amount }), `Борг повернуто: ${nameOf(w)} → ${nameOf(other(w))}, ${fmtMoney(amount)}`);
          else { const iid = Date.now().toString(); commit(() => (state.personalIncomes = state.personalIncomes || []).push({ id: iid, owner: w, date, source: val('qs-src').trim() || 'Дохід', amount }), `Дохід: ${nameOf(w)} — ${fmtMoney(amount)}`); if (window.paydayOffer) paydayOffer(iid); } // v6.53: одразу «Розподілимо?»
        };
        setTimeout(() => { const a = m.querySelector('#qs-amount'); if (a && !document.documentElement.classList.contains('g-qswitch')) a.focus(); }, 50);
      }

      // «Звідки це число?»
      const row = (label, value, cls) => `<div class="flex justify-between gap-3 py-2 border-b border-slate-100 dark:border-slate-700/60 text-sm ${cls || ''}"><span>${label}</span><b class="shrink-0 g-num">${value}</b></div>`;
      const sub = (label, value) => `<div class="flex justify-between gap-3 py-1 pl-4 text-xs text-slate-500"><span>${label}</span><span class="shrink-0">${value}</span></div>`;

      // v6.34: «Що буде, якщо купити…» — нічого не записує, лише рахує
      function whatIf() {
        const m = modal(`<h3>Що буде, якщо купити…</h3>
          <div><label class="${lbl}" for="wi-amount">Сума, ${esc(getCurrency())}</label><input id="wi-amount" type="number" inputmode="decimal" step="any" placeholder="0" class="${inp} g-num" style="font-size:24px"></div>
          <div id="wi-out" class="space-y-1.5" aria-live="polite"></div>
          <div class="flex gap-2"><button type="button" id="wi-close" class="flex-1 py-3 rounded-xl border text-sm font-medium">Закрити</button>
            <button type="button" id="wi-rec" class="flex-1 py-3 rounded-xl bg-pink-500 text-white text-sm font-semibold">Записати покупку</button></div>`);
        const out = m.querySelector('#wi-out'), amt$ = m.querySelector('#wi-amount');
        const calc = () => {
          const amt = Number(amt$.value), today = getTodayString();
          if (!(amt > 0)) { out.innerHTML = '<p class="text-sm text-slate-500">Введіть суму — покажу, як зміняться гроші на картці, ліміти й цілі.</p>'; return; }
          const r = curBudgetMonth(today), after = Math.round((v4Card(state) - amt) * 100) / 100, left = daysFromTo(today, r.to) + 1, L = [];
          L.push(after >= 0 ? `На картці лишиться ${fmtMoney(after)} — ≈ ${fmtMoney(Math.floor(after / left))}/день до ${fmtDay(r.to)}` : `Картка піде в мінус на ${fmtMoney(-after)}`);
          const inM = x => { const d = x.date || ''; return d >= r.from && d <= r.to; }, LF = limitsFor(state, 'shared', r.from, r.to), limits = LF.lim;
          const ex = (state.expenses || []).filter(inM), sp = limitSpentMap(ex), bl = LF.otherBase > 0 ? LF.other : 0;
          const need = Object.keys(limits).filter(c => Number(limits[c]) > 0).reduce((t, c) => t + Math.max(0, Number(limits[c]) - (sp[c] || 0)), 0)
            + (bl > 0 ? Math.max(0, bl - outsideOf(limits, ex, (state.personalExpenses || []).filter(inM)).unplanned) : 0);
          if (need > 0) { const short = Math.round(need - Math.max(0, after)); L.push(short > 0 ? `На ліміти потрібно ще ${fmtMoney(need)} — бракуватиме ${fmtMoney(short)}` : `На ліміти потрібно ще ${fmtMoney(need)} — вистачить`); }
          goalsFor('shared').filter(g => g.current < g.target).map(g => ({ g, p: goalPace(g, today) })).filter(x => x.p > 0).slice(0, 2).forEach(x => {
            const mo = amt / x.p;
            L.push(`Якщо взяти з «${x.g.title}» — ціль відсунеться ${mo < 1 ? 'менш ніж на місяць' : 'на ~' + Math.round(mo) + ' міс.'}`);
          });
          out.innerHTML = L.map((t, i) => `<p class="text-sm py-1.5 border-t${i === 0 && after < 0 ? ' font-semibold text-rose-600' : ''}">${esc(t)}</p>`).join('');
        };
        amt$.addEventListener('input', calc); calc();
        m.querySelector('#wi-close').onclick = closeEdit;
        m.querySelector('#wi-rec').onclick = () => { const v = amt$.value; openQuickExpense(); setTimeout(() => { const a = document.getElementById('qa-amount'); if (a && v) { a.value = v; a.dispatchEvent(new Event('input')); } }, 80); };
        setTimeout(() => amt$.focus(), 50);
      }

      function why(kind) {
        const fmtMoney = fmtMoneyK; // v6.56: тут видно копійки
        const per = filterByPeriod(state.contributions || []), ex = filterByPeriod(state.expenses), pe = filterByPeriod(state.personalExpenses || []).filter(e => e.fromCard);
        const by = (a, k, key) => sumOf(a.filter(x => x[key] === k));
        const names = ['p1', 'p2'];
        let title = '', body = '', note = '';
        if (kind === 'left') {
          // v6.28: «Внесено» — лише внески партнерів; коригування звірки — окремим рядком; відкладене — окремо від витрат
          const budget = sumOf(per.filter(c => names.indexOf(c.from) >= 0)), spent = sumOf(ex) + sumOf(pe);
          const exS = ex.filter(e => e.kind === 'savings'), exN = ex.filter(e => e.kind !== 'savings'), ol = outsideLimits();
          // Розкладка великого числа — ті самі записи, що рахує картка (від «Облік з», за датою, коли гроші пішли з картки); записи з пізнішою датою — окремим рядком
          const hm = heroMoney(), inc = v4Includer(state), inP = x => { const d = cardDateOf(state, x); return inc(x) && d >= hm.from && d <= hm.to; };
          const perI = (state.contributions || []).filter(inP), adjI = by(perI, 'adj', 'from');
          const fromCard = by((state.expenses || []).filter(inP), 'card', 'payer') + sumOf((state.personalExpenses || []).filter(e => e.fromCard).filter(inP));
          const ahead = Math.round((hm.card - hm.carry - sumOf(perI) + fromCard) * 100) / 100;
          title = 'Можна ще витратити';
          body = row('Було на картці на початку місяця (' + parseLocalDate(hm.from).toLocaleDateString(APP_LOCALE, { day: 'numeric', month: 'short' }) + ')', fmtMoney(hm.carry))
            + row('Внески на картку цього місяця', '+ ' + fmtMoney(sumOf(perI))) + names.map(k => sub(nameOf(k), fmtMoney(by(perI, k, 'from')))).join('')
            + (adjI ? sub('Коригування (звірка з банком)', fmtMoney(adjI)) : '')
            + row('Витратили зі спільної картки', '− ' + fmtMoney(fromCard))
            + (ahead ? row('Записи з пізнішою датою', (ahead < 0 ? '− ' : '+ ') + fmtMoney(Math.abs(ahead))) : '')
            + row(hm.card >= 0 ? 'Є на картці зараз' : 'Картка в мінусі', fmtMoney(Math.abs(hm.card)), 'text-base')
            + '<div class="pt-3 text-xs text-slate-500">Підсумок місяця</div>'
            + (Math.abs(budget + adjI - sumOf(perI)) >= 0.01 ? '<p class="text-xs text-slate-500">Тут усі записи місяця за їхньою датою — і ті, що раніше за дату «Рахувати з». Вище — лише гроші, що пройшли через картку.</p>' : '')
            + row('Внески на картку цього місяця', fmtMoney(budget)) + names.map(k => sub(nameOf(k), fmtMoney(by(per, k, 'from')))).join('')
            + row('Витратили разом', '− ' + fmtMoney(spent))
            + sub('Зі спільної картки', fmtMoney(by(exN, 'card', 'payer')))
            + names.map(k => sub('Зі своєї картки: ' + nameOf(k), fmtMoney(by(exN, k, 'payer')))).join('')
            + (sumOf(exS) ? sub('Відкладено в цілі', fmtMoney(sumOf(exS))) : '')
            + (sumOf(pe) ? sub('Особисте, куплене зі спільної картки', fmtMoney(sumOf(pe))) : '')
            + (ol.has && ol.total > 0 ? sub('З них у межах лімітів', fmtMoney(ol.within)) + sub('З них поза лімітами', fmtMoney(ol.total)) + ol.rows.map(r => sub('— ' + esc(r.c) + (r.over ? ': понад ліміт' : ''), fmtMoney(r.v))).join('') : '')
            + (budget ? row(Math.round((budget - spent) * 100) >= 0 ? 'Лишилось з внесків цього місяця' : 'Витратили більше, ніж внесли', fmtMoney(Math.abs(budget - spent)), 'text-base') : '');
          const today3 = getTodayString(), dp = hm.card > 0 && today3 >= hm.from && today3 <= hm.to ? dailyPlan(state, today3) : null;
          if (dp) body += '<div class="pt-3 text-xs text-slate-500">На день</div>' + row('Можна витрачати на день', fmtMoney(dp.perDay)) + sub(fmtMoney(dp.card) + ' ÷ ' + dp.left + ' ' + dayWord(dp.left) + ' до ' + fmtDay(dp.to), '')
            + (dp.avg ? row('Зараз іде з картки в середньому', fmtMoney(dp.avg) + '/день') : '');
          note = 'Велике число — гроші на спільній картці разом із залишком з минулих місяців. Витрати зі своїх карток гроші з неї не забирають — їх ураховує борг.';
        } else if (kind === 'income') {
          title = 'Внески на картку';
          body = names.map(k => row(nameOf(k), fmtMoney(by(per, k, 'from')))).join('') + row('Разом за місяць', fmtMoney(sumOf(per.filter(c => names.indexOf(c.from) >= 0))), 'text-base');
          note = 'Це переказ на спільну картку, не зарплата. Зарплати записуються в «Моє».';
        } else if (kind === 'expenses') {
          title = 'Спільні витрати';
          const exN = ex.filter(e => e.kind !== 'savings'), sv = sumOf(ex) - sumOf(exN);
          body = row('Зі спільної картки', fmtMoney(by(exN, 'card', 'payer'))) + names.map(k => row('Зі своєї картки: ' + nameOf(k), fmtMoney(by(exN, k, 'payer')))).join('') + row('Разом за місяць', fmtMoney(sumOf(exN)), 'text-base')
            + (sv ? sub('Окремо відкладено в цілі (не входить у витрати)', fmtMoney(sv)) : '');
          note = 'Особисті покупки сюди не входять. Хто платив своєю карткою, потрапляє в «Хто кому винен».';
        } else if (kind === 'card') {
          const inR = v4Includer(state), c = (state.contributions || []).filter(inR), e = (state.expenses || []).filter(inR).filter(x => x.payer === 'card'), p = (state.personalExpenses || []).filter(inR).filter(x => x.fromCard);
          title = 'Лишилось на картці';
          body = row('Було на старті', fmtMoney(Number(state.settings.cardStart) || 0)) + row('Внески на картку', '+ ' + fmtMoney(sumOf(c))) + row('Витратили зі спільної картки', '− ' + fmtMoney(sumOf(e)))
            + (sumOf(p) ? row('Особисте, куплене з картки', '− ' + fmtMoney(sumOf(p))) : '') + row('Має бути на картці', fmtMoney(v4Card(state)), 'text-base');
          note = 'Це розрахунок від дати «Рахувати з дати» в налаштуваннях. Якщо в банку інакше, звірте суму: Записи → На картку.';
        } else if (kind === 'debt') {
          const b = v4Balance(state), s = v4Settle(b), pct = k => (k === 'p1' ? b.pct1 : 1 - b.pct1);
          title = 'Хто кому винен';
          body = names.map(k => row('Заплачено: ' + nameOf(k), fmtMoney(b.put[k])) + sub(state.settings.pctFrom ? 'Частка з урахуванням змін' : 'Частка ' + Math.round(pct(k) * 100) + '%', fmtMoney(b.fair[k]))).join('')
            + names.map(k => { const v = sumOf(v4Lent(state).filter(v4Includer(state)).filter(t => t.from === k)); return v ? row('Особисте за партнера: ' + nameOf(k) + ' → ' + nameOf(k === 'p1' ? 'p2' : 'p1'), fmtMoney(v)) : ''; }).join('')
            + row(s.debtor ? 'Борг' : 'Результат', s.debtor ? nameOf(s.debtor) + ' → ' + nameOf(s.creditor) + ' · ' + fmtMoney(s.toPartner) : 'Боргу немає', 'text-base');
          note = 'Кожен покриває свою частку спільних витрат. «Заплачено» — що людина вже покрила: спільне, оплачене своєю карткою, і її частина витрат зі спільної картки (за тим, чиї внески були на картці в момент покупки), мінус її особисте зі спільної картки. Хто покрив менше за свою частку, винен різницю. Гроші, що лежать на картці, боргу не створюють.';
        } else return;
        const m = modal(`<h3>${title}</h3><div>${body}</div><p class="text-xs text-slate-500">${note}</p><button type="button" id="why-close" class="w-full py-3 rounded-xl border text-sm font-medium">Зрозуміло</button>`);
        m.querySelector('#why-close').onclick = closeEdit;
      }


      // Головна: головне число, борг, останні записи; решта — у «Детальніше»
      function recentRows() {
        const money = (n, sign) => sign + Number(n).toLocaleString(APP_LOCALE) + '\u00a0' + getCurrency();
        const it = [];
        (state.expenses || []).forEach((e, i) => it.push({ d: e.date || '', id: e.id, ts: e.ts, i, t: e.title || e.category || 'Витрата', sub: nameOf(e.payer), v: money(e.amount, '−') }));
        (state.contributions || []).forEach((c, i) => it.push({ d: c.date || '', id: c.id, ts: c.ts, i, t: 'Внесок на картку', sub: nameOf(c.from), v: money(c.amount, '+'), plus: true }));
        (state.settlements || []).forEach((t, i) => it.push({ d: t.date || '', id: t.id, ts: t.ts, i, t: 'Повернули борг', sub: nameOf(t.from) + ' → ' + nameOf(t.to), v: money(t.amount, '') }));
        return it.map(r => Object.assign(r, { date: r.d })).sort(newerFirst).slice(0, 3); // v6.78: той самий порядок, що у «Витратах»
      }
      // v6.37: челендж і підсумок року на головній
      const chTitle = ch => (ch.days === 7 ? 'Тиждень' : ch.days === 14 ? 'Два тижні' : ch.days === 30 ? 'Місяць' : ch.days + ' ' + dayWord(ch.days)) + ' без «' + ch.cat + '»';
      const yearNow = () => { const t = getTodayString(), m = Number(t.slice(5, 7)), d = Number(t.slice(8, 10)); return m === 12 && d >= 15 ? Number(t.slice(0, 4)) : m === 1 ? Number(t.slice(0, 4)) - 1 : 0; };
      function renderMotiv(recent) {
        let box = document.getElementById('g-motiv');
        if (!box) {
          box = document.createElement('div'); box.id = 'g-motiv'; box.className = 'space-y-3';
          box.addEventListener('click', ev => {
            const t = ev.target.closest('[data-motiv]'); if (!t) return;
            const a = t.dataset.motiv, ch = state.settings.challenge;
            if (a === 'stop') showConfirmModal('Завершити челендж?', 'Челендж зникне з головної.', () => { delete state.settings.challenge; saveToCloud(); renderAll(); }, 'Завершити');
            else if (a === 'close') { delete state.settings.challenge; saveToCloud(); renderAll(); }
            else if (a === 'again' && ch) { state.settings.challenge = Object.assign({}, ch, { start: getTodayString() }); saveToCloud(); renderAll(); }
            else if (a === 'year') openYear(yearNow(), 0);
            else if (a === 'year-x') { try { localStorage.setItem('usbudget_year_seen', String(yearNow())); } catch (e) {} renderAll(); }
          });
        }
        if (!box.isConnected) recent.before(box); // далі місце тримає layout.js (v6.79)
        const st = challengeStatus(state, getTodayString()), y = yearNow(), parts = [];
        if (st) {
          const pct = Math.round(Math.min(st.day, st.ch.days) / st.ch.days * 100);
          const body = st.status === 'broken' ? `<p class="text-sm mt-1">Челендж зірвано ${esc(fmtDay(st.hit.date))} (${esc(st.hit.category)} ${fmtMoney(st.hit.amount)})${st.saved > 0 ? ` · до того заощаджено ~${fmtMoney(st.saved)}` : ''}</p>
              <div class="flex gap-2 mt-3"><button type="button" class="g-btn-sm" style="padding:0 14px;font-size:13px" data-motiv="again">Спробувати знову</button><button type="button" class="px-3 rounded-lg border text-sm min-h-[40px]" data-motiv="close">Закрити</button></div>`
            : st.status === 'done' ? `<p class="text-sm mt-1 font-semibold">Виконано!${st.saved > 0 ? ` Заощаджено ~${fmtMoney(st.saved)}` : ''}</p><div class="flex gap-2 mt-3"><button type="button" class="px-3 rounded-lg border text-sm min-h-[40px]" data-motiv="close">Закрити</button></div>`
            : `<p class="text-sm mt-1"><span>День ${st.day} з ${st.ch.days}</span>${st.saved > 0 ? ` · заощаджено ~${fmtMoney(st.saved)}` : ''}</p>
              <div class="g-hero-split" style="height:10px" aria-hidden="true"><span style="flex:${pct} 1 0;background:var(--g-ink)"></span><span style="flex:${100 - pct} 1 0;background:color-mix(in srgb, var(--g-ink) 18%, transparent)"></span></div>
              <button type="button" class="text-xs font-semibold text-pink-600 min-h-[36px] px-0 mt-1" data-motiv="stop">Завершити</button>`;
          parts.push(`<div class="bg-white dark:bg-slate-800/80 rounded-2xl p-4"><h3 class="text-sm">${esc(chTitle(st.ch))}</h3>${body}</div>`);
          if (st.status === 'done') { const k = 'usbudget_ch_fx'; let seen = ''; try { seen = localStorage.getItem(k) || ''; } catch (e) {} if (seen !== st.ch.start + st.ch.cat) { try { localStorage.setItem(k, st.ch.start + st.ch.cat); } catch (e) {} if (window.usbConfetti) setTimeout(window.usbConfetti, 300); } }
        }
        let seenY = ''; try { seenY = localStorage.getItem('usbudget_year_seen') || ''; } catch (e) {}
        if (y && seenY !== String(y) && yearReview(state, y).count > 0) parts.push(`<div class="bg-white dark:bg-slate-800/80 rounded-2xl p-4 flex items-center gap-3"><h3 class="text-sm flex-1">Ваш ${y} рік</h3><button type="button" class="g-btn-sm" style="padding:0 14px;font-size:13px" data-motiv="year">Подивитись</button><button type="button" data-motiv="year-x" aria-label="Сховати" class="min-w-[36px] min-h-[36px] rounded-lg border text-base leading-none">×</button></div>`);
        box.innerHTML = parts.join('');
      }
      // Підсумок року: екрани з талісманом
      function openYear(year, i) {
        const r = yearReview(state, year), big = (n, t) => `<div class="g-num" style="font-size:34px;line-height:1.1;margin:6px 0">${n}</div><p class="text-sm text-slate-600 dark:text-slate-300">${t}</p>`;
        const S = [
          { h: `Ваш ${year} рік разом`, b: big(fmtMoney(r.total), `Стільки ви разом витратили за рік · записів: ${r.count}`) },
          r.topCat && { h: 'Найбільше пішло на', b: big(esc('«' + r.topCat.c + '»'), `${fmtMoney(r.topCat.v)} · ${r.topCat.pct}% усіх витрат`) },
          r.topDay && { h: 'Найдорожчий день', b: big(esc(fmtDay(r.topDay.date)), fmtMoney(r.topDay.v) + (r.big ? ` · найбільша покупка: «${esc(r.big.title)}», ${fmtMoney(r.big.v)}` : '')) },
          r.low && { h: 'Найекономніший місяць', b: big(esc(mLabelLong(r.low.key)), `Витратили ${fmtMoney(r.low.v)}`) },
          (r.put.p1 + r.put.p2 > 0 || r.saved > 0) && { h: 'Разом у спільне', b: ['p1', 'p2'].map(k => `<p class="text-sm py-1.5 border-t flex justify-between gap-3"><span>${esc(nameOf(k))}</span><b class="g-num">${fmtMoney(r.put[k])}</b></p>`).join('') + (r.saved > 0 ? `<p class="text-sm py-1.5 border-t flex justify-between gap-3"><span>Відклали в цілі</span><b class="g-num">${fmtMoney(r.saved)}</b></p>` : '') },
          { h: 'Дякуємо за рік разом!', b: `<p class="text-sm text-slate-600 dark:text-slate-300">Наступного року — ще більше спільних цілей.</p>` }
        ].filter(Boolean);
        i = Math.max(0, Math.min(i || 0, S.length - 1));
        const st = S[i], last = i === S.length - 1;
        const m = modal(`<div style="width:84px;height:84px;margin:0 auto;background:var(--g-hero-mascot) center/contain no-repeat" aria-hidden="true"></div>
          <h3 class="text-center">${st.h}</h3><div class="text-center">${st.b}</div>
          <div class="flex gap-1.5 justify-center" aria-hidden="true">${S.map((_, k) => `<span style="width:${k === i ? 22 : 8}px;height:8px;border-radius:99px;background:${k === i ? 'var(--g-ink, #111)' : 'var(--g-tag-line, #ccc)'}"></span>`).join('')}</div>
          <div class="flex gap-2">${i ? '<button type="button" id="yr-back" class="flex-1 py-3 rounded-xl border text-sm font-medium">Назад</button>' : ''}<button type="button" id="yr-next" class="flex-1 py-3 rounded-xl bg-pink-500 text-white text-sm font-semibold">${last ? 'Зрозуміло' : 'Далі'}</button></div>`);
        const bk = m.querySelector('#yr-back'); if (bk) bk.onclick = () => openYear(year, i - 1);
        m.querySelector('#yr-next').onclick = () => { if (last) { closeEdit(); try { localStorage.setItem('usbudget_year_seen', String(year)); } catch (e) {} renderAll(); } else openYear(year, i + 1); };
        if (last && window.usbConfetti) window.usbConfetti();
      }
      window.openYear = openYear;
      // Аналітика: почати челендж, підсумок року будь-коли
      const renderAnalyticsV36 = renderAnalytics;
      renderAnalytics = function () {
        renderAnalyticsV36();
        const box = document.getElementById('an-where'); if (!box || box.closest('.hidden')) return;
        const t = getTodayString(), y = Number(t.slice(0, 4)), active = challengeStatus(state, t), cats = state.settings.categories || [];
        const c = document.createElement('div');
        c.className = 'bg-white dark:bg-slate-800/80 p-4 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-700/60 shadow-xs g-ch-card'; c.dataset.fold = '0';
        c.innerHTML = `<h3 class="text-base font-bold mb-1">Челендж</h3>` + (active && active.status === 'active'
          ? `<p class="text-sm">Зараз: ${esc(chTitle(active.ch))}, день ${active.day} з ${active.ch.days}.</p>`
          : `<p class="text-xs text-slate-500 mb-3">Кілька днів без однієї категорії. Покажу, скільки це заощадить.</p>
            <div class="flex flex-wrap gap-2"><select id="ch-cat" aria-label="Категорія" class="flex-1 min-w-0 p-2.5 rounded-xl border bg-white dark:bg-slate-900 text-sm">${(() => { const w = cats.find(x => typeof limitKindOf === 'function' && limitKindOf(state, 'shared', x) === 'want') || cats.find(x => !/оренд|комунал|кредит|здоров/i.test(x)); return cats.map(x => `<option value="${esc(x)}"${x === w ? ' selected' : ''}>${esc(x)}</option>`).join(''); })()}</select>
            <select id="ch-days" aria-label="Скільки днів" class="p-2.5 rounded-xl border bg-white dark:bg-slate-900 text-sm"><option value="7">7 днів</option><option value="14">14 днів</option><option value="30">30 днів</option></select>
            <button type="button" id="ch-start" class="g-btn-sm" style="padding:0 16px;font-size:13px">Почати</button></div>`)
          + `<div class="pt-4 mt-4 border-t flex flex-wrap gap-2">${[y - 1, y].filter(Y => yearReview(state, Y).count > 0).map(Y => `<button type="button" class="px-3 rounded-lg border text-sm min-h-[40px]" data-year="${Y}">Підсумок ${Y} року</button>`).join('')}</div>`;
        box.appendChild(c);
        const go = c.querySelector('#ch-start');
        if (go) go.onclick = () => { state.settings.challenge = { cat: c.querySelector('#ch-cat').value, days: Number(c.querySelector('#ch-days').value), start: getTodayString() }; saveToCloud(); renderAll(); switchTab('dashboard'); };
        c.querySelectorAll('[data-year]').forEach(b => { b.onclick = () => openYear(Number(b.dataset.year), 0); });
      };

      // v6.36: спільний список покупок (колекція shopping)
      let shopOpen = false;
      function renderShop(recent) {
        let box = document.getElementById('g-shop');
        if (!box) {
          box = document.createElement('div'); box.id = 'g-shop'; box.dataset.fold = '0'; box.className = 'bg-white dark:bg-slate-800/80 rounded-2xl p-4';
          box.innerHTML = `<button type="button" id="g-shop-open" class="g-btn-ghost">+ Список покупок</button><h3 class="text-sm mb-1">Список покупок</h3><div id="g-shop-list"></div>
            <form id="g-shop-form" class="flex gap-2 mt-2"><input id="g-shop-new" type="text" maxlength="80" placeholder="Додати: молоко, хліб…" aria-label="Що купити" class="flex-1 min-w-0 p-3 rounded-xl border bg-slate-50 dark:bg-slate-900 text-sm"><button type="submit" class="g-btn-sm" style="padding:0 16px;font-size:18px" aria-label="Додати">+</button></form>
            <div id="g-shop-act" class="flex flex-wrap gap-2 mt-3"></div>`;
          box.querySelector('#g-shop-form').onsubmit = ev => {
            ev.preventDefault();
            const inp = box.querySelector('#g-shop-new'), list = inp.value.split(',').map(x => x.trim()).filter(Boolean);
            if (!list.length) return;
            state.shopping = (state.shopping || []).concat(list.map((text, i) => Object.assign({ id: 'sh_' + Date.now() + '_' + i, text, done: false, at: getTodayString() }, byMe())));
            inp.value = ''; saveToCloud(); renderAll(); inp.focus();
          };
          box.addEventListener('change', ev => { const c = ev.target.closest('[data-shop]'); if (!c) return; const it = (state.shopping || []).find(x => x.id === c.dataset.shop); if (it) { it.done = c.checked; saveToCloud(); renderAll(); } });
          box.addEventListener('click', ev => {
            if (ev.target.closest('#g-shop-open')) { shopOpen = true; renderShop(recent); const i = box.querySelector('#g-shop-new'); if (i) i.focus(); return; }
            const done = (state.shopping || []).filter(x => x.done);
            if (ev.target.closest('#g-shop-rec')) { openQuickExpense(); setTimeout(() => { const t = document.getElementById('qa-title'); if (t) { t.value = done.map(x => x.text).join(', ').slice(0, 120); t.dispatchEvent(new Event('input')); } const a = document.getElementById('qa-amount'); if (a) a.focus(); }, 80); }
            else if (ev.target.closest('#g-shop-clear')) { state.shopping = (state.shopping || []).filter(x => !x.done); saveToCloud(); renderAll(); }
          });
        }
        if (!box.isConnected) recent.after(box); // далі місце тримає layout.js (v6.79)
        const items = (state.shopping || []).slice().sort((a, b) => (a.done - b.done) || String(a.id).localeCompare(b.id)), nDone = items.filter(x => x.done).length;
        box.classList.toggle('g-shop-mini', !items.length && !shopOpen); // v6.39: порожній список — лише кнопка
        box.querySelector('#g-shop-list').innerHTML = items.length ? items.map(x => `<label class="g-shop-row${x.done ? ' is-done' : ''}"><input type="checkbox" data-shop="${esc(x.id)}"${x.done ? ' checked' : ''}><span class="min-w-0 break-words">${esc(x.text)}</span></label>`).join('')
          : '<p class="text-sm text-slate-500 py-1">Список порожній. Що треба купити?</p>';
        box.querySelector('#g-shop-act').innerHTML = nDone ? `<button type="button" id="g-shop-rec" class="g-btn-sm" style="padding:0 14px;font-size:13px">Записати витрату</button><button type="button" id="g-shop-clear" class="px-3 rounded-lg border text-sm min-h-[40px]">Прибрати куплене (${nDone})</button>` : '';
      }
      function homeLayout() {
        const host = document.getElementById('g-hero'), tab = document.getElementById('tab-dashboard');
        if (!host || !tab) return;
        let more = document.getElementById('g-home-more'), recent = document.getElementById('g-recent');
        if (!more) {
          recent = document.createElement('div'); recent.id = 'g-recent'; recent.className = 'bg-white dark:bg-slate-800/80 rounded-2xl p-4';
          more = document.createElement('details'); more.id = 'g-home-more'; more.className = 'g-more';
          more.innerHTML = '<summary>Детальніше <span class="text-slate-500">· платежі й порівняння</span></summary><div id="g-home-more-body" class="space-y-4 pt-3"></div>';
          try { more.open = localStorage.getItem('usbudget_home_more') === '1'; } catch (e) {}
          more.addEventListener('toggle', () => { try { localStorage.setItem('usbudget_home_more', more.open ? '1' : '0'); } catch (e) {} });
          host.after(recent); recent.after(more);
          const ins = document.getElementById('g-insights'); if (ins) more.querySelector('#g-home-more-body').appendChild(ins);
        }
        const body = more.querySelector('#g-home-more-body'), ins = document.getElementById('g-insights');
        // v6.77: блоки, які переставляє layout.js (той самий вузол між перемальовуваннями), не видаляємо
        const KEEP = /^g-(recent|shop|motiv|box-card|insights)$/;
        [...body.children].forEach(c => { if (c !== ins && !KEEP.test(c.id || '')) c.remove(); });
        // v6.76: ліміти — одразу на головній (під боргом), а не в «Детальніше»
        [...host.children].forEach(c => { if (!c.classList.contains('g-hero') && !c.classList.contains('g-debt-line') && !c.querySelector('#g-limits-h')) body.insertBefore(c, ins && ins.parentElement === body ? ins : null); });
        const lim = [...host.children].find(c => c.querySelector('#g-limits-h')); if (lim) host.appendChild(lim);
        renderShop(recent);
        renderMotiv(recent);
        const rows = recentRows();
        recent.innerHTML = `<div class="flex items-center justify-between mb-1"><h3 class="text-sm">Останні записи</h3><button type="button" onclick="switchTab('expenses')" class="text-xs font-semibold text-pink-600 min-h-[36px] px-2">Усі</button></div>`
          + (rows.length ? rows.map(r => `<div class="flex items-center gap-3 py-2.5 border-t"><div class="flex-1 min-w-0"><div class="font-semibold truncate">${esc(r.t)}</div><div class="text-xs text-slate-500">${esc((r.d ? dayLabel(r.d) + ' · ' : '') + r.sub)}</div></div><span class="g-num${r.plus ? ' text-emerald-600' : ''}" style="font-size:15px">${esc(r.v)}</span></div>`).join('')
            : '<p class="text-sm text-slate-500 py-3">Записів ще немає. Натисніть «+».</p>');
      }

      // Знайомство: три екрани при першому відкритті на пристрої; повторно — з шпаргалки в «Борги»
      const INTRO = [
        { ic: 'home', h: 'Спільний бюджет для двох', t: 'Тут видно, скільки ще можна витратити цього місяця і хто кому винен. Усе записується разом, а рахунок за вас веде застосунок.' },
        { ic: 'receipt', h: 'Як додати запис', t: 'Натисніть «+» і виберіть, що сталося: витратили гроші, скинули на спільну картку, повернули борг чи отримали гроші. Далі кілька полів, і готово.' },
        { ic: 'scale', h: 'Що означають числа', t: 'Можна ще витратити — гроші на спільній картці разом із залишком з минулих місяців. Хто кому винен — різниця за частками. Під кожним числом є «Звідки це число?».' }
      ];
      window.openIntro = function (i) {
        i = i || 0;
        const st = INTRO[i], last = i === INTRO.length - 1;
        const m = modal(`
          <span class="g-chip-ic" style="width:52px;height:52px;border-radius:16px">${ICON(st.ic, 28)}</span>
          <h3>${st.h}</h3>
          <p class="text-sm text-slate-600 dark:text-slate-300">${st.t}</p>
          <div class="flex gap-1.5 justify-center" aria-hidden="true">${INTRO.map((_, k) => `<span style="width:${k === i ? 22 : 8}px;height:8px;border-radius:99px;background:${k === i ? 'var(--g-ink, #111)' : 'var(--g-tag-line, #ccc)'}"></span>`).join('')}</div>
          <div class="flex gap-2">
            ${last ? '' : '<button type="button" id="in-skip" class="flex-1 py-3 rounded-xl border text-sm font-medium">Пропустити</button>'}
            <button type="button" id="in-next" class="flex-1 py-3 rounded-xl bg-pink-500 text-white text-sm font-semibold">${last ? 'Зрозуміло' : 'Далі'}</button>
          </div>`);
        const sk = m.querySelector('#in-skip'); if (sk) sk.onclick = closeEdit;
        m.querySelector('#in-next').onclick = () => last ? closeEdit() : openIntro(i + 1);
      };
      let introSeen = false; try { introSeen = localStorage.getItem('usbudget_intro') === '1'; } catch (e) {}
      if (!introSeen) setTimeout(() => {
        if (document.getElementById('edit-modal')) return;
        try { localStorage.setItem('usbudget_intro', '1'); } catch (e) {}
        openIntro(0);
      }, 1500);
      const KPI = { 'kpi-income': 'income', 'kpi-expenses': 'expenses', 'kpi-savings-rate': 'debt' };
      function arm() {
        Object.keys(KPI).forEach(id => {
          const h = document.getElementById(id), card = h && h.closest('.rounded-2xl');
          if (card && !card.dataset.why) { card.dataset.why = KPI[id]; card.classList.add('g-why-card'); card.setAttribute('role', 'button'); card.tabIndex = 0; card.insertAdjacentHTML('beforeend', '<span class="sr-only">Звідки це число?</span>'); }
        });
        const hero = document.querySelector('#g-hero .g-hero');
        // v6.62.1: без числа (внесків ще немає) — «Звідки це число?» і «Що якщо купити?» не показуємо
        if (hero && hero.querySelector('.g-num') && !hero.querySelector('.g-hero-acts')) hero.insertAdjacentHTML('beforeend', '<div class="g-hero-acts"><button type="button" class="g-why g-chip-btn" data-why="left">Звідки це число?</button><button type="button" class="g-why g-chip-btn" data-whatif>Що якщо купити?</button></div>');
        const link = (host, k) => { if (host && !host.querySelector('.g-why')) host.insertAdjacentHTML('beforeend', ` <button type="button" class="g-why" data-why="${k}">Звідки це число?</button>`); };
        link(document.querySelector('#balance-box > div'), 'debt');
        const cb = document.getElementById('card-balance'); link(cb && cb.parentElement.nextElementSibling, 'card');
      }
      document.addEventListener('click', e => { const t = e.target.closest('[data-why]'); if (t) why(t.dataset.why); });
      document.addEventListener('click', e => { if (e.target.closest('[data-whatif]')) whatIf(); });
      document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('g-why-card')) { e.preventDefault(); why(e.target.dataset.why); } });
      onRender(function () { homeLayout(); arm(); });
      homeLayout(); arm();
      window.openSimple = openSimple; // для кнопки «Записати внесок» на головній (v6.19)
    })();
