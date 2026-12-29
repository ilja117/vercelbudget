      // v6.48: «Рахунок» — історія грошей спільної картки й своїх грошей кожного: сума після кожного запису (як виписка банку),
      // графік по днях із поясненням «учора → цей день», «Звідки різниця» між датами, звірка з банком із підказками причин.
      // Підрахунки — ledgerOf/ledgerRun/ledgerBalAt/ledgerSeries/ledgerSteps у calc.js (тест tests/ledger.test.mjs).
      // Також: «До → Після» у вікні редагування запису, «лишилось …» під витратами з картки, рядок «ще не списано» на головній
      // і пояснення мінуса в «Моє». Даних не додає (звірка — наявні personalAnchor і reconcileCardAmount).
      (function () {
        const L = (uk, en) => window.USB_LANG === 'en' ? en : uk;
        const today = () => getTodayString();
        const r2 = n => Math.round(n * 100) / 100;
        const money = n => (n < 0 ? '−' : '') + Math.round(Math.abs(n)).toLocaleString(APP_LOCALE) + '\u00a0' + getCurrency();
        const signed = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.round(Math.abs(n)).toLocaleString(APP_LOCALE) + '\u00a0' + getCurrency(); // v6.68: зі знаком ₴
        const fmtD = iso => { try { return window.USB_LANG === 'en' ? parseLocalDate(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : fmtDay(iso); } catch (e) { return iso; } };
        const accName = a => a === 'card' ? L('Спільна картка', 'Shared card') : nameOf(a);
        const ui = { acc: 'card', span: 'month', from: '', to: '', sel: '', step: '', more: 0, bank: '' };

        const titleOf = x => {
          const t = x.title ? esc(x.title) : '';
          switch (x.g) {
            case 'contrib': return x.who === 'adj' ? L('Коригування (звірка)', 'Adjustment (reconcile)') : L('Внесок · ', 'Top-up · ') + esc(nameOf(x.who));
            case 'pcard': return (t || L('Особисте', 'Personal')) + ' · ' + L('особисте ', 'personal, ') + esc(nameOf(x.who));
            case 'income': return t || L('Дохід', 'Income');
            case 'toCard': return L('Внесок на спільну картку', 'Top-up to the shared card');
            case 'sharedOwn': return (t || L('Спільна витрата', 'Shared expense')) + ' · ' + L('спільне', 'shared');
            case 'saved': return L('Відкладено', 'Saved') + (t ? ': ' + t : '');
            case 'transfer':
              if (x.dir === 'out') return L('Переказ → ', 'Transfer → ') + esc(nameOf(x.who));
              if (x.dir === 'in') return L('Переказ від ', 'Transfer from ') + esc(nameOf(x.who));
              if (x.dir === 'paidForMe') return esc(nameOf(x.who)) + L(' заплатив(ла) за вас', ' paid for you') + (t ? ': ' + t : '');
              return L('Заплатили за ', 'Paid for ') + esc(nameOf(x.who)) + (t ? ': ' + t : '');
            default: return t || L('Витрата', 'Expense');
          }
        };
        const GROUP = {
          contrib: () => L('Внески', 'Top-ups'), shared: () => L('Спільні витрати', 'Shared expenses'), pcard: () => L('Особисте з картки', 'Personal from card'),
          income: () => L('Доходи', 'Income'), toCard: () => L('На спільну картку', 'To the shared card'), sharedOwn: () => L('Спільне зі своїх', 'Shared, paid myself'),
          own: () => L('Свої витрати', 'My expenses'), saved: () => L('Відкладено', 'Saved'), transferIn: () => L('Отримано від партнера', 'From partner'), transferOut: () => L('Віддано партнеру', 'To partner')
        };

        function range() {
          const t = today();
          if (ui.span === '7') return { from: addDays(t, -6), to: t };
          if (ui.span === '90') return { from: addDays(t, -89), to: t };
          if (ui.span === 'custom' && ui.from && ui.to && ui.from <= ui.to) return { from: ui.from, to: ui.to };
          const r = getPeriodRange(), from = toLocalISO(r.start), end = toLocalISO(r.end);
          return { from, to: t >= from && t <= end ? t : end };
        }
        // v6.80: особисте під PIN не показуємо й тут — ні рахунку, ні назв покупок зі спільної картки
        const shut = k => (k === 'p1' || k === 'p2') && isLocked(k);
        const ledger = () => { const Lg = ledgerOf(state, ui.acc); Lg.items = Lg.items.map(x => x.ref && shut(x.ref.owner) ? Object.assign({}, x, { title: '', cat: '', ref: null }) : x); return Lg; };
        const planned = (Lg, d) => Lg.items.filter(x => x.date > d);

        // --- вікно ---
        function openLedger(acc) {
          if (acc) ui.acc = acc;
          if (shut(ui.acc)) ui.acc = 'card';
          ui.sel = ''; ui.step = ''; ui.more = 0;
          closeEdit();
          const m = document.createElement('div');
          m.id = 'edit-modal'; m.dataset.ledger = '1';
          m.className = 'fixed inset-0 z-[70] flex items-end sm:items-center justify-center sm:p-4 bg-black/50';
          m.innerHTML = `<div class="bg-white dark:bg-slate-800 w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl p-5 space-y-4 max-h-[92vh] overflow-y-auto" role="dialog" aria-modal="true" aria-labelledby="lg-h">
            <div class="flex items-center gap-3"><h3 id="lg-h" class="flex-1 text-lg font-bold">${L('Історія рахунку', 'Account history')}</h3><button type="button" data-lg="close" aria-label="${L('Закрити', 'Close')}" class="min-w-[40px] min-h-[40px] rounded-lg border text-lg leading-none">×</button></div>
            <div id="lg-body" class="space-y-4"></div></div>`;
          document.body.appendChild(m);
          m.addEventListener('click', e => { if (e.target === m) closeEdit(); });
          m.addEventListener('click', onClick);
          m.addEventListener('change', onChange);
          m.addEventListener('input', e => { if (e.target.id === 'lg-bank') { ui.bank = e.target.value; renderBank(); } });
          render();
          const f = m.querySelector('[data-lg="close"]'); if (f) f.focus();
        }
        const modalEl = () => { const m = document.getElementById('edit-modal'); return m && m.dataset.ledger ? m : null; };

        function onChange(e) {
          const t = e.target;
          if (t.id === 'lg-from' || t.id === 'lg-to') { ui[t.id === 'lg-from' ? 'from' : 'to'] = t.value; ui.sel = ''; ui.step = ''; render(); }
        }
        function onClick(e) {
          const b = e.target.closest('[data-lg]'); if (!b) return;
          const a = b.dataset.lg, v = b.dataset.v;
          if (a === 'close') return closeEdit();
          if (a === 'acc') { ui.acc = v; ui.sel = ''; ui.step = ''; ui.more = 0; ui.bank = ''; return render(); }
          if (a === 'span') { ui.span = v; ui.sel = ''; ui.step = ''; ui.more = 0; if (v === 'custom' && !ui.from) { const r = range(); ui.from = r.from; ui.to = r.to; } return render(); }
          if (a === 'day') { ui.sel = v; return render('day'); }
          if (a === 'step') { ui.step = ui.step === v ? '' : v; return render('steps'); }
          if (a === 'more') { ui.more += 40; return render(); }
          if (a === 'open') { const it = JSON.parse(b.dataset.ref); closeEdit(); return openEdit(it.kind, it.id, it.owner); }
          if (a === 'align') return align();
        }
        function onChart(e) {
          const svg = e.currentTarget, s = JSON.parse(svg.dataset.days), box = svg.getBoundingClientRect();
          const i = Math.max(0, Math.min(s.length - 1, Math.round((e.clientX - box.left) / box.width * (s.length - 1))));
          ui.sel = s[i]; render('day');
        }

        function render(only) {
          const m = modalEl(); if (!m) return;
          const body = m.querySelector('#lg-body'), Lg = ledger(), rg = range(), t = today();
          if (!ui.sel || ui.sel < rg.from || ui.sel > rg.to) ui.sel = rg.to;
          const series = ledgerSeries(Lg, rg.from, rg.to);
          if (only === 'day') { body.querySelector('#lg-chart').innerHTML = chartHtml(series); body.querySelector('#lg-chart svg').addEventListener('click', onChart); body.querySelector('#lg-day').innerHTML = dayHtml(Lg); return; }
          if (only === 'steps') { body.querySelector('#lg-steps').innerHTML = stepsHtml(Lg, rg); return; }
          const chip = (kind, v, label, on) => `<button type="button" data-lg="${kind}" data-v="${v}" aria-pressed="${on}" class="lg-chip${on ? ' lg-on' : ''}">${label}</button>`;
          const now = ledgerBalAt(Lg, t), plan = planned(Lg, t), planSum = r2(plan.reduce((s, x) => s + x.amount, 0));
          const sub = ui.acc === 'card' ? L('за записами: початкова сума + внески − витрати з картки', 'from records: starting sum + top-ups − card spending')
            : Lg.anchor ? L('звірено з банком ', 'matched with the bank on ') + fmtD(Lg.anchor.date) + L(', далі — за записами', ', then from records')
              : Lg.since ? L('за записами з ', 'from records since ') + fmtD(Lg.since) + L(' (до цього — 0)', ' (0 before that)') : L('за всіма записами', 'from all records');
          body.innerHTML = `
            <div class="lg-chips" role="group" aria-label="${L('Рахунок', 'Account')}">${['card', 'p1', 'p2'].filter(a => !shut(a)).map(a => chip('acc', a, esc(accName(a)), ui.acc === a)).join('')}</div>
            <div class="lg-card">
              <div class="text-xs text-slate-500">${ui.acc === 'card' ? L('На спільній картці зараз', 'On the shared card now') : L('Свої гроші зараз', 'Own money now')}</div>
              <div class="g-num" style="font-size:34px;line-height:1.1">${money(now)}</div>
              <p class="text-xs text-slate-500 mt-1">${sub}</p>
              ${plan.length ? `<p class="text-sm mt-2">${L('Ще не списано', 'Not charged yet')} (${plan.length}): <b>${signed(planSum)}</b> → ${L('після цього', 'after that')} <b>${money(now + planSum)}</b></p>` : ''}
            </div>
            <div class="lg-chips" role="group" aria-label="${L('Період', 'Period')}">${[['7', L('7 днів', '7 days')], ['month', L('Місяць', 'Month')], ['90', L('3 міс.', '3 mo.')], ['custom', L('Свої дати', 'Custom')]].map(s => chip('span', s[0], s[1], ui.span === s[0])).join('')}</div>
            ${ui.span === 'custom' ? `<div class="flex gap-2"><label class="flex-1 text-xs">${L('З', 'From')}<input id="lg-from" type="date" value="${esc(ui.from)}" class="lg-inp"></label><label class="flex-1 text-xs">${L('По', 'To')}<input id="lg-to" type="date" value="${esc(ui.to)}" class="lg-inp"></label></div>` : ''}
            <div class="lg-card"><div class="text-xs text-slate-500">${esc(accName(ui.acc))} · ${fmtD(rg.from)} – ${fmtD(rg.to)}</div><div id="lg-chart">${chartHtml(series)}</div><p class="text-xs text-slate-500">${L('Торкніться дня на графіку — нижче буде, що його змінило.', 'Tap a day on the chart to see what changed it.')}</p></div>
            <div id="lg-day" class="lg-card">${dayHtml(Lg)}</div>
            <div id="lg-steps" class="lg-card">${stepsHtml(Lg, rg)}</div>
            <div class="lg-card">${listHtml(Lg, rg)}</div>
            <div class="lg-card" id="lg-bank-card">
              <h4 class="font-bold">${L('Звірити з банком', 'Match with the bank')}</h4>
              <p class="text-xs text-slate-500 mb-2">${L('Скільки зараз на ', 'How much is on ') + (ui.acc === 'card' ? L('спільній картці', 'the shared card') : L('картці ', 'the card of ') + esc(nameOf(ui.acc))) + L(' у банку?', ' in the bank app?')}</p>
              <input id="lg-bank" type="number" inputmode="decimal" step="any" value="${esc(ui.bank)}" placeholder="${L('Сума з банку', 'Amount from the bank')}" class="lg-inp" style="font-size:16px">
              <div id="lg-bank-out" aria-live="polite"></div>
            </div>`;
          body.querySelector('#lg-chart svg').addEventListener('click', onChart);
          renderBank();
        }

        function chartHtml(s) {
          if (!s.length) return '';
          const W = 320, H = 150, P = 8, vals = s.map(p => p.v), lo = Math.min(0, ...vals), hi = Math.max(0, ...vals), span = hi - lo || 1;
          const x = i => s.length > 1 ? P + i * (W - 2 * P) / (s.length - 1) : W / 2, y = v => P + (hi - v) / span * (H - 2 * P - 14);
          const pts = s.map((p, i) => x(i).toFixed(1) + ',' + y(p.v).toFixed(1)).join(' ');
          const si = Math.max(0, s.findIndex(p => p.d === ui.sel)), sel = s[si];
          const lbl = (i, anchor) => `<text x="${x(i).toFixed(1)}" y="${H - 1}" font-size="11" text-anchor="${anchor}" fill="currentColor" opacity=".6">${fmtD(s[i].d)}</text>`;
          const min = vals.indexOf(Math.min(...vals)), max = vals.indexOf(Math.max(...vals));
          return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${L('Графік грошей по днях', 'Money by day')}" data-days='${JSON.stringify(s.map(p => p.d))}' style="display:block;cursor:pointer;touch-action:manipulation;color:var(--g-ink, #3b2a3f)">
            ${lo < 0 ? `<line x1="${P}" x2="${W - P}" y1="${y(0).toFixed(1)}" y2="${y(0).toFixed(1)}" stroke="currentColor" opacity=".35" stroke-dasharray="4 3"/>` : ''}
            <polygon points="${x(0).toFixed(1)},${y(Math.max(lo, 0)).toFixed(1)} ${pts} ${x(s.length - 1).toFixed(1)},${y(Math.max(lo, 0)).toFixed(1)}" fill="#f07b5f" opacity=".14"/>
            <polyline points="${pts}" fill="none" stroke="#f07b5f" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
            <line x1="${x(si).toFixed(1)}" x2="${x(si).toFixed(1)}" y1="${P}" y2="${H - 14}" stroke="currentColor" stroke-dasharray="3 3" opacity=".7"/>
            <circle cx="${x(si).toFixed(1)}" cy="${y(sel.v).toFixed(1)}" r="5" fill="currentColor"/>
            ${max !== si && max > 0 && max < s.length - 1 ? `<text x="${Math.min(W - 40, Math.max(P, x(max) - 20)).toFixed(1)}" y="${Math.max(10, y(vals[max]) - 4).toFixed(1)}" font-size="10" fill="currentColor" opacity=".6">${signed(vals[max]).replace('+', '')}</text>` : ''}
            ${min !== si && min !== max && min > 0 && min < s.length - 1 ? `<text x="${Math.min(W - 40, Math.max(P, x(min) - 20)).toFixed(1)}" y="${Math.min(H - 16, y(vals[min]) + 12).toFixed(1)}" font-size="10" fill="currentColor" opacity=".6">${signed(vals[min]).replace('+', '')}</text>` : ''}
            ${lbl(0, 'start')}${s.length > 2 ? lbl(Math.floor((s.length - 1) / 2), 'middle') : ''}${s.length > 1 ? lbl(s.length - 1, 'end') : ''}
          </svg>`;
        }

        const rowHtml = (x, withAfter) => {
          const btn = x.ref ? ` data-lg="open" data-ref='${esc(JSON.stringify(x.ref))}'` : '';
          const tag = x.ref ? 'button type="button"' : 'div';
          return `<${tag} class="lg-row"${btn}><span class="flex-1 min-w-0 text-left"><span class="block truncate font-semibold">${titleOf(x)}</span>${x.date > today() ? `<span class="lg-pill">${L('ще не списано', 'not charged yet')}</span>` : ''}</span>
            <span class="text-right whitespace-nowrap"><span class="g-num block ${x.amount < 0 ? 'lg-neg' : x.amount > 0 ? 'lg-pos' : ''}" style="font-size:15px">${signed(x.amount)}</span>${withAfter ? `<span class="lg-after">${L('лишилось ', 'left ')}${money(x.after)}</span>` : ''}</span></${tag.split(' ')[0]}>`;
        };

        function dayHtml(Lg) {
          const d = ui.sel, prev = addDays(d, -1), a = ledgerBalAt(Lg, prev), b = ledgerBalAt(Lg, d), its = ledgerRun(Lg).filter(x => x.date === d);
          const dd = r2(b - a), isT = d === today();
          const pv = `<div class="flex gap-2 items-center mb-2"><button type="button" class="lg-nav" data-lg="day" data-v="${prev}" aria-label="${L('Попередній день', 'Previous day')}">‹</button>
            <h4 class="flex-1 font-bold text-center">${isT ? L('Сьогодні', 'Today') : fmtD(d)}</h4>
            <button type="button" class="lg-nav" data-lg="day" data-v="${addDays(d, 1)}" aria-label="${L('Наступний день', 'Next day')}" ${d >= range().to ? 'disabled' : ''}>›</button></div>`;
          return pv + `<p class="text-sm">${L('Кінець попереднього дня', 'End of previous day')} <b>${money(a)}</b> → ${L('кінець цього дня', 'end of this day')} <b>${money(b)}</b>
            ${dd ? `<span class="lg-pill ${dd < 0 ? 'lg-pill-r' : ''}">${signed(dd)}</span>` : ''}</p>
            ${its.length ? `<div class="mt-2">${its.map(x => rowHtml(x, true)).join('')}</div>` : `<p class="text-xs text-slate-500 mt-2">${L('Цього дня записів не було — сума не змінилась.', 'No records this day — the sum did not change.')}</p>`}`;
        }

        function stepsHtml(Lg, rg) {
          const w = ledgerSteps(Lg, rg.from, rg.to), order = ['contrib', 'income', 'transferIn', 'shared', 'pcard', 'toCard', 'sharedOwn', 'own', 'saved', 'transferOut'];
          const gs = w.groups.sort((a, b) => order.indexOf(a.g) - order.indexOf(b.g));
          let cur = w.start;
          const steps = [{ k: 'start', label: L('Було', 'Start') + ' · ' + fmtD(addDays(rg.from, -1)), a: 0, b: w.start, v: w.start }]
            .concat(gs.map(g => { const s = { k: g.g, label: GROUP[g.g] ? GROUP[g.g]() : g.g, a: cur, b: cur + g.sum, v: g.sum, n: g.items.length }; cur += g.sum; return s; }))
            .concat([{ k: 'end', label: L('Стало', 'End') + ' · ' + fmtD(rg.to), a: 0, b: w.end, v: w.end }]);
          const all = steps.reduce((t, s) => t.concat([s.a, s.b]), [0]), lo = Math.min(...all), hi = Math.max(...all), sp = hi - lo || 1, pc = v => (v - lo) / sp * 100;
          const bar = s => { const l = pc(Math.min(s.a, s.b)), wd = Math.max(1.5, Math.abs(pc(s.b) - pc(s.a))); const col = s.k === 'start' || s.k === 'end' ? 'var(--g-ink, #3b2a3f)' : s.k === 'saved' ? '#f5c24b' : s.v >= 0 ? '#3fae7a' : '#f07b5f'; return `<span class="lg-track"><span style="left:${l.toFixed(1)}%;width:${wd.toFixed(1)}%;background:${col}"></span></span>`; };
          const open = gs.find(g => g.g === ui.step);
          return `<h4 class="font-bold">${L('Звідки різниця', 'Where the difference comes from')}</h4>
            <p class="text-xs text-slate-500 mb-2">${fmtD(addDays(rg.from, -1))}: ${money(w.start)} → ${fmtD(rg.to)}: ${money(w.end)} (${signed(w.end - w.start)})</p>
            ${steps.map(s => {
              const inner = `<span class="lg-step-l"><span class="block truncate">${esc(s.label)}${s.n ? ` <span class="text-slate-500">· ${s.n}</span>` : ''}</span><b class="g-num ${s.k === 'start' || s.k === 'end' ? '' : s.v < 0 ? 'lg-neg' : 'lg-pos'}">${s.k === 'start' || s.k === 'end' ? money(s.v) : signed(s.v)}</b></span>${bar(s)}`;
              return s.n ? `<button type="button" class="lg-step${ui.step === s.k ? ' lg-on' : ''}" data-lg="step" data-v="${s.k}" aria-expanded="${ui.step === s.k}">${inner}</button>` : `<div class="lg-step">${inner}</div>`;
            }).join('')}
            ${open ? `<div class="mt-2">${open.items.slice().sort((a, b) => a.amount - b.amount).map(x => rowHtml(Object.assign({}, x), false)).join('')}</div>` : gs.length ? `<p class="text-xs text-slate-500 mt-2">${L('Торкніться сходинки — побачите її записи.', 'Tap a step to see its records.')}</p>` : ''}`;
        }

        function listHtml(Lg, rg) {
          const its = ledgerRun(Lg).filter(x => x.date >= rg.from && x.date <= rg.to).reverse(), lim = 40 + ui.more;
          let last = '';
          const rows = its.slice(0, lim).map(x => { const h = x.date !== last ? `<p class="lg-dayh">${x.date === today() ? L('Сьогодні', 'Today') : fmtD(x.date)}</p>` : ''; last = x.date; return h + rowHtml(x, true); }).join('');
          return `<h4 class="font-bold">${L('Записи і сума після кожного', 'Records and the sum after each')}</h4>
            ${its.length ? rows : `<p class="text-xs text-slate-500 mt-2">${L('За ці дні записів немає.', 'No records for these days.')}</p>`}
            ${its.length > lim ? `<button type="button" class="g-btn-sm mt-2" data-lg="more">${L('Показати ще', 'Show more')} (${its.length - lim})</button>` : ''}`;
        }

        // --- звірка з банком: різниця з записами на сьогодні + можливі причини ---
        function hints(acc, bank) {
          const Lg = ledgerOf(state, acc), t = today(), rec = ledgerBalAt(Lg, t), diff = r2(bank - rec), out = [];
          if (Math.abs(diff) < 1) return { rec, diff, out: [L('Збігається з банком — усе записано.', 'Matches the bank — everything is recorded.')] };
          const plan = planned(Lg, t);
          if (acc === 'card') {
            out.push(diff > 0 ? L('Можливо, не записано внесок на картку або повернення коштів.', 'Maybe a top-up or a refund is not recorded.')
              : L('Можливо, не записано покупку з картки чи комісію банку.', 'Maybe a card purchase or a bank fee is not recorded.'));
            if (!(Number((state.settings || {}).cardStart) || 0) && (state.settings || {}).modelStart) out.push(L('Початкова сума картки на ', 'The card’s starting sum on ') + fmtD(state.settings.modelStart) + L(' — 0. Якщо тоді на картці вже були гроші, різниця звідси.', ' is 0. If there was money then, that’s the difference.'));
          } else {
            const inc = (state.personalIncomes || []).filter(x => x.owner === acc && x.date && x.date <= t).map(x => x.date).sort().pop();
            if (diff > 0) {
              if (!inc || inc < curBudgetMonth(t).from) out.push(inc ? L('Цього місяця дохід ще не записано (останній — ', 'No income recorded this month (last — ') + fmtD(inc) + L('). Можливо, зарплату чи переказ не внесли.', '). Maybe a salary or transfer is missing.') : L('Доходів ще не записано — можливо, зарплату не внесли.', 'No income recorded yet — maybe the salary is missing.'));
              if (!Lg.anchor && Lg.since) out.push(L('Гроші, що були на картці до ', 'Money you had before ') + fmtD(Lg.since) + L(', ніде не записані — «Вирівняти» їх врахує.', ' is not recorded anywhere — “Align” will count it.'));
              out.push(L('Або витрату записано двічі чи з неправильною сумою.', 'Or an expense is recorded twice or with a wrong amount.'));
            } else {
              out.push(L('Можливо, частину витрат ще не записано — гляньте виписку банку за останні дні.', 'Maybe some spending is not recorded — check the bank statement for the last days.'));
              if (!Lg.anchor && Lg.since) out.push(L('Або на ', 'Or on ') + fmtD(Lg.since) + L(' на картці був мінус чи борг.', ' the card was negative or in debt.'));
            }
          }
          if (plan.length) out.push(L('Записи з пізнішою датою (', 'Records dated later (') + plan.length + ', ' + signed(plan.reduce((s, x) => s + x.amount, 0)) + L(') не враховано: банк їх ще не списав.', ') are not counted: the bank has not charged them yet.'));
          return { rec, diff, out };
        }
        function renderBank() {
          const m = modalEl(), box = m && m.querySelector('#lg-bank-out'); if (!box) return;
          const n = parseFloat(String(ui.bank).replace(',', '.'));
          if (!isFinite(n)) { box.innerHTML = ''; return; }
          const h = hints(ui.acc, n);
          box.innerHTML = `<div class="flex gap-2 mt-3"><div class="lg-tile"><span class="text-xs text-slate-500">${L('За записами', 'From records')}</span><b class="g-num block ${h.rec < 0 ? 'lg-neg' : ''}">${money(h.rec)}</b></div><div class="lg-tile lg-tile-g"><span class="text-xs text-slate-500">${L('У банку', 'In the bank')}</span><b class="g-num block">${money(n)}</b></div></div>
            ${Math.abs(h.diff) >= 1 ? `<p class="text-sm mt-2">${L('Різниця', 'Difference')} <b>${money(Math.abs(h.diff))}</b> — ${h.diff > 0 ? L('у банку більше.', 'the bank has more.') : L('у банку менше.', 'the bank has less.')} ${L('Можливо:', 'Possibly:')}</p>` : ''}
            <ul class="lg-hints">${h.out.map(s => `<li>${s}</li>`).join('')}</ul>
            ${Math.abs(h.diff) >= 1 ? `<button type="button" class="g-btn-sm mt-2" data-lg="align">${ui.acc === 'card' ? L('Записати різницю', 'Record the difference') : L('Вирівняти на ', 'Align to ') + money(n)}</button>
            <p class="text-xs text-slate-500 mt-1">${ui.acc === 'card' ? L('Різниця стане окремим записом — його можна змінити чи видалити.', 'The difference becomes a separate record you can edit or delete.') : L('Записи не зміняться: сума з банку стане точкою відліку на сьогодні.', 'Records stay the same: the bank sum becomes the starting point for today.')}</p>` : ''}`;
        }
        function align() {
          const n = Math.round(parseFloat(String(ui.bank).replace(',', '.')) * 100) / 100; if (!isFinite(n)) return;
          if (ui.acc === 'card') { const acc = ui.acc; closeEdit(); reconcileCardAmount(n, () => { ui.bank = ''; ui.acc = acc; }); return; }
          const all = Object.assign({}, state.personalAnchor || {}); all[ui.acc] = { date: today(), amount: n };
          state.personalAnchor = all; ui.bank = '';
          saveToCloud(); renderAll();
        }

        // --- «До → Після» у вікні редагування ---
        function beforeAfter(kind, id) {
          const out = [];
          ['card', 'p1', 'p2'].forEach(acc => {
            ledgerRun(ledgerOf(state, acc)).filter(x => x.ref && x.ref.kind === kind && x.ref.id === id).forEach(x => out.push({ acc, x }));
          });
          return out;
        }
        const baseOpenEdit = window.openEdit;
        if (typeof baseOpenEdit === 'function') {
          window.openEdit = function (kind, id, owner) {
            baseOpenEdit.apply(this, arguments);
            try {
              const m = document.getElementById('edit-modal'), err = m && m.querySelector('#edit-err');
              const ba = beforeAfter(kind, id);
              if (!err || !ba.length) return;
              err.insertAdjacentHTML('beforebegin', `<div class="lg-ba">${ba.map(o => `<div class="lg-flow"><div><span class="text-xs text-slate-500">${esc(accName(o.acc))} · ${L('до', 'before')}</span><b class="g-num block">${money(o.x.before)}</b></div><span aria-hidden="true">→</span><div class="text-right"><span class="text-xs text-slate-500">${L('після', 'after')}${o.x.date > today() ? ' · ' + L('ще не списано', 'not charged yet') : ''}</span><b class="g-num block">${money(o.x.after)}</b></div></div>`).join('')}
                <button type="button" class="text-xs font-semibold underline py-2" onclick="openLedger('${ba[0].acc}')">${L('Уся історія рахунку', 'Full account history')}</button></div>`);
            } catch (e) { console.warn('ledger before/after', e); }
          };
        }

        // --- на екранах ---
        function decorate() {
          const t = today();
          // головна: кнопка й «ще не списано»
          const hero = document.querySelector('#g-hero .g-hero');
          if (hero && !hero.querySelector('.lg-entry')) {
            const Lg = ledgerOf(state, 'card'), plan = planned(Lg, t), ps = r2(plan.reduce((s, x) => s + x.amount, 0));
            hero.insertAdjacentHTML('beforeend', `<div class="lg-entry">${plan.length ? `<p class="g-hero-sub">${L('На картці зараз ', 'On the card now ')}<b>${money(ledgerBalAt(Lg, t))}</b> · ${L('ще не списано ', 'not charged yet ')}<b>${signed(ps)}</b></p>` : ''}</div>`);
            // v6.50: посилання в один рядок з «Звідки це число?» (рядок ставить simple.js)
            let acts = hero.querySelector('.g-hero-acts');
            if (!acts) { hero.insertAdjacentHTML('beforeend', '<div class="g-hero-acts"></div>'); acts = hero.querySelector('.g-hero-acts'); }
            hero.appendChild(acts);
            acts.insertAdjacentHTML('beforeend', `<button type="button" class="g-chip-btn" onclick="openLedger('card')">${L('Історія', 'History')}</button>`);
          }
          // «Моє»: пояснення мінуса/плюса і кнопка
          ['p1', 'p2'].forEach(k => {
            const h = document.querySelector('#pp-' + k + '-kpi .g-hero');
            if (!h || h.querySelector('.lg-entry')) return;
            let d; try { d = personalOf(k); } catch (e) { return; }
            const Lg = ledgerOf(state, k), plan = planned(Lg, t), ps = r2(plan.reduce((s, x) => s + x.amount, 0)), now = ledgerBalAt(Lg, t);
            let why = '';
            if (d.total >= 0 && d.left < 0) why = L('Цього місяця пішло на ', 'This month ') + money(-d.left) + L(' більше, ніж прийшло. Це покрив залишок з минулих місяців — гроші є, просто місяць поки в мінусі.', ' more went out than came in. Money left from earlier months covers it — the money is there, the month is just negative so far.');
            else if (d.total < 0 && !Lg.anchor) why = L('Мінус — це за записами', 'The minus comes from records') + (Lg.since ? L(' з ', ' since ') + fmtD(Lg.since) : '') + L(': витрат і внесків більше, ніж записаних доходів. Якщо в банку гроші є — швидше за все, не записано дохід або гроші, що були до цієї дати. Звірте з банком — покажемо різницю й причини.', ': more spending and top-ups than recorded income. If the bank shows money, likely some income or money you had before that date is not recorded. Match with the bank to see the difference and reasons.');
            else if (d.total < 0) why = L('Після звірки з банком витрат записано більше, ніж грошей і доходів. Звірте ще раз, якщо в банку інакше.', 'Since the bank match, more spending than money and income is recorded. Match again if the bank shows otherwise.');
            h.insertAdjacentHTML('beforeend', `<div class="lg-entry">
              <div class="lg-two"><div><span>${L('Цей місяць', 'This month')}</span><b class="g-num ${d.left < 0 ? 'lg-neg' : ''}">${signed(d.left)}</b><small>${L('прийшло − пішло', 'in − out')}</small></div><div><span>${L('З минулих місяців', 'From earlier months')}</span><b class="g-num ${d.carry < 0 ? 'lg-neg' : ''}">${signed(d.carry)}</b><small>${Lg.anchor ? L('від звірки ', 'from match ') + fmtD(Lg.anchor.date) : Lg.since ? L('від ', 'since ') + fmtD(Lg.since) : ''}</small></div></div>
              ${why ? `<p class="g-hero-sub lg-why">${why}</p>` : ''}
              ${plan.length ? `<p class="g-hero-sub">${L('На картці зараз ', 'On the card now ')}<b>${money(now)}</b> · ${L('ще не списано ', 'not charged yet ')}<b>${signed(ps)}</b></p>` : ''}
              </div>`);
            let acts = h.querySelector(':scope > .g-hero-acts');
            if (!acts) { h.insertAdjacentHTML('beforeend', '<div class="g-hero-acts"></div>'); acts = h.querySelector(':scope > .g-hero-acts'); }
            h.appendChild(acts);
            acts.insertAdjacentHTML('beforeend', `<button type="button" class="g-chip-btn" onclick="openLedger('${k}')">${L('Історія і графік', 'History & chart')}</button>`);
          });
          // список спільних витрат: «лишилось …» під витратою з картки
          const rows = document.querySelectorAll('.g-exp-row');
          if (rows.length) {
            const after = {};
            ledgerRun(ledgerOf(state, 'card')).forEach(x => { if (x.ref && x.ref.kind === 'expense') after[x.ref.id] = x; });
            rows.forEach(r => {
              if (r.querySelector('.lg-after')) return;
              const id = ((r.getAttribute('onclick') || '').match(/openEdit\('expense', '([^']+)'/) || [])[1], x = id && after[id], num = r.querySelector(':scope > .g-num');
              if (!x || !num) return;
              const col = document.createElement('span');
              col.className = 'lg-amtcol';
              num.replaceWith(col); col.appendChild(num);
              col.insertAdjacentHTML('beforeend', `<span class="lg-after">${x.date > t ? L('ще не списано', 'not charged yet') : L('лишилось ', 'left ') + money(x.after)}</span>`);
            });
          }
          if (modalEl()) render();
        }

        window.openLedger = openLedger;
        window.__ledger = { ui, hints, render };
        onRender(decorate);
        onTab(function () { setTimeout(decorate, 0); });
      })();
