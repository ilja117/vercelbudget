/* UsBudget — аналітика (v6.45.6, крок 5f розділення; раніше в головному скрипті index.html): підписи місяців, експорт (CSV, звіт для друку),
   вкладка «Аналітика» (renderAnalytics + доповнення v6.35: календар витрат, топ-5, дрібні витрати, категорії за рік; клік по дню календаря).
   Стоїть перед js/home.js; renderAnalytics ще раз доповнюють пізніші скрипти — тому в onRender/onTab він викликається обгорткою. Відступи як в index.html. */
// ===== v4.3: аналітика, експорт і звіт =====
    const MONTHS_SHORT = ['січ', 'лют', 'бер', 'кві', 'тра', 'чер', 'лип', 'сер', 'вер', 'жов', 'лис', 'гру'];
    const MONTHS_LONG = ['Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень', 'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень'];
    const mLabel = key => MONTHS_SHORT[Number(key.slice(5, 7)) - 1] + ' ' + key.slice(0, 4); // v6.68: «лис 2026», не «лис 26» (схоже на дату)
    const mLabelLong = key => MONTHS_LONG[Number(key.slice(5, 7)) - 1] + ' ' + key.slice(0, 4);
    const lockedSlots = () => ['p1', 'p2'].filter(isLocked);
    const anCharts = {};

    // --- експорт ---
    function exportRange() {
      const v = (document.getElementById('ex-period') || {}).value || 'month', { from, to, key } = monthRange();
      if (v === 'prev') { const pk = monthKeys(key, 2)[0]; return { from: monthFrom(pk), to: monthEnd(pk), label: mLabelLong(pk), months: [pk] }; }
      if (v === 'year') { const y = key.slice(0, 4); return { from: monthFrom(y + '-01'), to: monthEnd(y + '-12'), label: y + ' рік', months: monthKeys(y + '-12', 12) }; }
      if (v === 'all') {
        const dates = ['contributions', 'expenses', 'personalIncomes', 'personalExpenses', 'settlements'].reduce((a, c) => a.concat((state[c] || []).map(x => x.date).filter(Boolean)), []).sort();
        const first = monthKeyOf(dates[0] || from), lastKey = monthKeyOf(dates[dates.length - 1] || to);
        const span = Math.min(60, (Number(lastKey.slice(0, 4)) - Number(first.slice(0, 4))) * 12 + Number(lastKey.slice(5)) - Number(first.slice(5)) + 1);
        return { from: '0000-00-00', to: '9999-12-31', label: 'увесь час', months: monthKeys(lastKey, Math.max(1, span)) };
      }
      return { from, to, label: mLabelLong(key), months: [key] };
    }
    const exportName = (r, ext) => `usbudget_${r.label.replace(/\s+/g, '_')}.${ext}`;

    function downloadFile(data, name, mime) {
      const blob = new Blob([data], { type: mime }), url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    }

    function exportCSV() {
      const r = exportRange(), rows = exportRows(state, r.from, r.to, lockedSlots(), nameOf);
      if (!rows.length) { showModal('Немає записів', `За період «${r.label}» записів немає.`); return; }
      downloadFile(toCSV(rows), exportName(r, 'csv'), 'text/csv;charset=utf-8');
    }

    function loadXLSX() {
      if (window.XLSX) return Promise.resolve(window.XLSX);
      return new Promise((res, rej) => {
        const sc = document.createElement('script');
        sc.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';
        sc.onload = () => res(window.XLSX); sc.onerror = () => rej(new Error('load'));
        document.head.appendChild(sc);
      });
    }

    function exportXLSX() {
      const r = exportRange(), rows = exportRows(state, r.from, r.to, lockedSlots(), nameOf);
      if (!rows.length) { showModal('Немає записів', `За період «${r.label}» записів немає.`); return; }
      loadXLSX().then(X => {
        const wb = X.utils.book_new();
        X.utils.book_append_sheet(wb, X.utils.json_to_sheet(rows), 'Операції');
        const sum = monthlySummary(state, r.months).map(m => ({ 'Місяць': mLabelLong(m.key), ['Внески ' + getPartner1Name()]: m.contrib.p1, ['Внески ' + getPartner2Name()]: m.contrib.p2, 'Спільні витрати': m.shared, 'Відкладено': m.saved, 'Картка на кінець': m.cardEnd }));
        X.utils.book_append_sheet(wb, X.utils.json_to_sheet(sum), 'За місяцями');
        const cats = {};
        rows.filter(x => x['Тип'] === 'Спільна витрата').forEach(x => { cats[x['Категорія']] = (cats[x['Категорія']] || 0) - x['Сума']; });
        X.utils.book_append_sheet(wb, X.utils.json_to_sheet(Object.keys(cats).map(c => ({ 'Категорія': c, 'Сума': cats[c] }))), 'Категорії');
        X.writeFile(wb, exportName(r, 'xlsx'));
      }).catch(() => showModal('Не вдалося', 'Не вдалося завантажити модуль Excel. Перевірте інтернет або скористайтеся CSV: він теж відкривається в Excel.'));
    }

    function buildReportHtml(r) {
      const rows = exportRows(state, r.from, r.to, lockedSlots(), nameOf), sums = monthlySummary(state, r.months);
      const tot = sums.reduce((a, m) => ({ p1: a.p1 + m.contrib.p1, p2: a.p2 + m.contrib.p2, shared: a.shared + m.shared, saved: a.saved + m.saved }), { p1: 0, p2: 0, shared: 0, saved: 0 });
      const cats = {};
      sums.forEach(m => Object.keys(m.byCat).forEach(c => { cats[c] = (cats[c] || 0) + m.byCat[c]; }));
      const s = v4Settle(v4Balance(state)), money = n => fmtMoney(n).replace(/</g, '');
      const tr = cells => '<tr>' + cells.map(c => `<td>${c}</td>`).join('') + '</tr>';
      return `<!doctype html><html lang="uk"><head><meta charset="utf-8"><title>UsBudget — ${esc(r.label)}</title>
        <style>body{font-family:-apple-system,Segoe UI,Roboto,sans-serif;color:#1e293b;margin:24px;font-size:13px}h1{font-size:20px;margin:0 0 4px}h2{font-size:15px;margin:22px 0 8px}
        table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #e2e8f0;padding:6px 8px;text-align:left}th{color:#64748b;font-weight:600}td:last-child,th:last-child{text-align:right}
        .muted{color:#64748b}.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.box{border:1px solid #e2e8f0;border-radius:10px;padding:10px}.box b{display:block;font-size:16px;margin-top:4px}
        @media print{button{display:none}body{margin:10mm}}</style></head><body>
        <button onclick="window.print()" style="float:right;padding:8px 14px">🖨️ Друкувати / PDF</button>
        <h1>Звіт UsBudget: ${esc(r.label)}</h1><div class="muted">${esc(getPartner1Name())} та ${esc(getPartner2Name())} · сформовано ${getTodayString()}</div>
        <h2>Підсумок</h2><div class="grid">
          <div class="box">Внески ${esc(getPartner1Name())}<b>${money(tot.p1)}</b></div><div class="box">Внески ${esc(getPartner2Name())}<b>${money(tot.p2)}</b></div>
          <div class="box">Спільні витрати<b>${money(tot.shared)}</b></div><div class="box">Відкладено спільно<b>${money(tot.saved)}</b></div></div>
        <p class="muted">Баланс картки зараз: ${money(v4Card(state))} · між вами: ${s.debtor ? esc(nameOf(s.debtor)) + ' має доплатити ' + money(s.toPartner) : 'вирівняно'}</p>
        <h2>Спільні витрати за категоріями</h2><table><tr><th>Категорія</th><th>Сума</th></tr>${Object.keys(cats).sort((a, b) => cats[b] - cats[a]).map(c => tr([esc(c), money(cats[c])])).join('') || tr(['—', ''])}</table>
        <h2>Операції</h2><table><tr><th>Дата</th><th>Тип</th><th>Хто</th><th>Опис</th><th>Категорія</th><th>Сума</th></tr>${rows.map(x => tr([x['Дата'], esc(x['Тип']), esc(x['Хто']), esc(x['Опис']), esc(x['Категорія']), money(x['Сума'])])).join('') || tr(['—', '', '', '', '', ''])}</table>
        ${lockedSlots().length ? '<p class="muted">Особисті дані заблокованих розділів у звіт не включено.</p>' : ''}
        </body></html>`;
    }

    function printReport() {
      const html = buildReportHtml(exportRange()), win = window.open('', '_blank');
      if (win && win.document) { win.document.open(); win.document.write(html); win.document.close(); win.focus(); return; }
      downloadFile(html, exportName(exportRange(), 'html'), 'text/html;charset=utf-8');
      showModal('Звіт завантажено', 'Браузер заблокував нове вікно, тож звіт збережено файлом. Відкрийте його й натисніть «Друкувати / PDF».');
    }

    onTab(function (t) { if (t === 'analytics') renderAnalytics(); });
    onRender(function () { renderAnalytics(); });

    // Аналітика: таблиці з підписами клітинок, щоб на телефоні рядки ставали картками
    function renderAnalytics() {
      const sec = document.getElementById('tab-analytics');
      if (!sec || sec.classList.contains('hidden')) return;
      const n = Number((document.getElementById('an-range') || {}).value || 6), last = monthRange().key;
      const keys = monthKeys(last, n), rows = monthlySummary(state, keys), labels = keys.map(mLabel);
      const isDark = document.documentElement.classList.contains('dark'), tc = isDark ? '#A7A7A0' : '#5B5B55', col = usbChartColors();
      const chart = (id, cfg) => { const c = document.getElementById(id); if (!c) return; if (typeof Chart === 'undefined') { loadChart(); return; } if (anCharts[id]) anCharts[id].destroy(); anCharts[id] = new Chart(c.getContext('2d'), cfg); };
      const axes = { x: { ticks: { color: tc } }, y: { ticks: { color: tc } } };
      chart('an-trend', { type: 'bar', data: { labels, datasets: [
        { type: 'bar', label: 'Спільні витрати', data: rows.map(r => r.shared), backgroundColor: col[0], borderRadius: 8 },
        { type: 'line', label: 'Внески на картку', data: rows.map(r => r.contrib.p1 + r.contrib.p2), borderColor: col[1], backgroundColor: col[1], tension: 0.3 }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { color: tc } } }, scales: axes } });
      chart('an-card', { type: 'line', data: { labels, datasets: [{ label: 'Картка', data: rows.map(r => r.cardEnd), borderColor: col[0], backgroundColor: col[0], tension: 0.3 }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: axes } });
      { const cc = document.getElementById('an-card'), w = cc && cc.closest('.rounded-2xl'); if (w) w.style.display = rows.some(r => Math.round(r.cardEnd)) ? '' : 'none'; } // v6.39: порожній графік не показуємо
      const td = (label, html, cls) => `<td data-label="${label}" class="${cls || 'text-right'}">${html}</td>`;

      const prev = monthKeys(last, 2)[0], gDays = sameDaysOf(last), growth = categoryGrowth(state, last, prev, gDays).slice(0, 8), g = document.getElementById('an-growth');
      // v6.39: один рядок на категорію; підсумки — компактні таблиці без порожніх місяців
      if (g) g.innerHTML = growth.length ? `<div>${growth.map(r => `<div class="g-grow-row"><span class="flex-1 min-w-0 truncate">${esc(r.cat)}</span><span class="g-num">${fmtMoney(r.cur)}</span><span class="g-grow-d ${r.delta > 0 ? 'is-up' : r.delta < 0 ? 'is-down' : ''}">${r.delta > 0 ? '↑ +' : r.delta < 0 ? '↓ −' : ''}${r.delta ? fmtMoney(Math.abs(r.delta)) : '='}</span></div>`).join('')}</div><p class="text-xs text-slate-500 pt-2">Стрілка — різниця з ${esc(mLabel(prev))}${gDays ? ` за перші ${gDays} ${dayWord(gDays)}` : ''}</p>`
        : '<p class="text-xs text-slate-500 py-3 text-center">Немає спільних витрат за ці два місяці</p>';

      const t = document.getElementById('an-table');
      const mini = (head, list) => `<table class="g-mini-t"><thead><tr>${head.map((h, i) => `<th${i ? '' : ' class="text-left"'}>${h}</th>`).join('')}</tr></thead><tbody>${list.join('')}</tbody></table>`;
      if (t) {
        const full = rows.slice().reverse().filter(r => r.contrib.p1 + r.contrib.p2 + r.shared + r.saved > 0);
        t.innerHTML = full.length ? mini(['', 'Внески', 'Витрати', 'На картці'], full.map(r => `<tr><td class="text-left">${esc(mLabel(r.key))}</td><td>${fmtMoney(r.contrib.p1 + r.contrib.p2)}</td><td>${fmtMoney(r.shared)}</td><td>${fmtMoney(r.cardEnd)}</td></tr>`)) : '<p class="text-xs text-slate-500 py-3 text-center">Ще немає даних</p>';
      }

      const pBox = document.getElementById('an-personal');
      if (pBox) pBox.innerHTML = ['p1', 'p2'].map(k => {
        const head = `<div class="font-semibold text-sm mb-2 flex items-center gap-2">${mono(k)}${esc(nameOf(k))}</div>`;
        if (isLocked(k)) return `<div>${head}<p class="text-xs text-slate-500 flex items-center gap-1.5">${ICON('lock', 14)} Розділ заблоковано</p></div>`;
        const pr = keys.slice(-6).map(key => personalForMonth(state, k, key)).reverse().filter(r => r.income + r.toShared + r.spent + r.saved > 0);
        return `<div>${head}${pr.length ? mini(['', 'Дохід', 'На себе', 'Не витрачено'], pr.map(r => `<tr><td class="text-left">${esc(mLabel(r.key))}</td><td>${fmtMoney(r.income)}</td><td>${fmtMoney(r.spent)}</td><td><b>${r.rate === null ? '—' : r.rate + '%'}</b></td></tr>`)) : '<p class="text-xs text-slate-500">Ще немає даних</p>'}</div>`;
      }).join('');
    }

    // v6.35: календар, топ-5, дрібні витрати, категорії за рік — для місяця, вибраного вгорі
    const renderAnalyticsV34 = renderAnalytics;
    renderAnalytics = function () {
      renderAnalyticsV34();
      const sec = document.getElementById('tab-analytics'), box = document.getElementById('an-where');
      if (!sec || sec.classList.contains('hidden') || !box) return;
      const key = monthRange().key, from = monthFrom(key), to = monthEnd(key), today = getTodayString(), ds = daySpend(state, key);
      const card = (h, body) => `<div class="bg-white dark:bg-slate-800/80 p-4 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-700/60 shadow-xs"><h3 class="text-base font-bold mb-3">${h}</h3>${body}</div>`;
      const vals = Object.keys(ds).map(d => ds[d]).filter(v => v > 0), max = vals.length ? Math.max.apply(null, vals) : 0;
      const lvl = v => !v ? 0 : v >= max * 0.75 ? 4 : v >= max * 0.45 ? 3 : v >= max * 0.2 ? 2 : 1, MIX = [0, 22, 45, 70, 100];
      const lead = (parseLocalDate(from).getDay() + 6) % 7, cells = [];
      for (let i = 0; i < lead; i++) cells.push('<span></span>');
      for (let d = from; d <= to; d = addDays(d, 1)) {
        const v = ds[d] || 0, L = lvl(v), bg = L ? `background:color-mix(in srgb, #FF7A66 ${MIX[L]}%, transparent)` : '';
        cells.push(`<button type="button" class="g-cal-d${d === today ? ' g-cal-today' : ''}${d > today ? ' g-cal-future' : ''}" style="${bg}" data-cal="${d}" aria-label="${esc(fmtDay(d) + (v ? ' · ' + fmtMoney(v) : ''))}">${Number(d.slice(8, 10))}</button>`);
      }
      const wd = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'].map(x => `<span class="g-cal-wd">${x}</span>`).join('');
      const legend = `<p class="text-xs text-slate-500 mt-2 flex items-center gap-1.5"><span>Менше</span>${[1, 2, 3, 4].map(L => `<i class="g-cal-sw" style="background:color-mix(in srgb, #FF7A66 ${MIX[L]}%, transparent)"></i>`).join('')}<span>Більше</span></p>`;
      const top = topExpenses(state, key, 5), small = smallGroups(state, key, 300);
      const line = (l, r, sub) => `<div class="flex items-baseline justify-between gap-3 py-2 border-t text-sm"><span class="min-w-0"><span class="block truncate">${l}</span>${sub ? `<span class="block text-xs text-slate-500">${sub}</span>` : ''}</span><b class="g-num whitespace-nowrap">${r}</b></div>`;
      // v6.69: зверху — три висновки словами (monthInsights у calc.js)
      const ins = monthInsights(state, key, monthKeys(key, 2)[0], sameDaysOf(key)), insL = [];
      if (ins) {
        insL.push('Разом витратили ' + fmtMoney(ins.total) + (ins.delta != null && Math.abs(ins.delta) >= 1 ? ` — на ${fmtMoney(Math.abs(ins.delta))} ${ins.delta > 0 ? 'більше' : 'менше'}, ніж за ті самі дні минулого місяця` : ''));
        insL.push(`Найбільше — «${ins.top.c}»: ${fmtMoney(ins.top.sum)} (${ins.top.pct}%)`);
        if (ins.day) insL.push(`Найдорожчий день — ${fmtDay(ins.day.d)}: ${fmtMoney(ins.day.v)}`);
      }
      const insHtml = insL.length ? card('Висновки місяця', `<ul class="g-an-ins">${insL.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`) : '';
      box.innerHTML = insHtml + card('Календар витрат', vals.length ? `<div class="g-cal">${wd}${cells.join('')}</div>${legend}` : '<p class="text-xs text-slate-500">У цьому місяці ще немає спільних витрат.</p>')
        + (top.length ? card('Топ-5 витрат', top.map(e => line(esc(e.title || e.category), fmtMoney(e.amount), esc(fmtDay(e.date) + ' · ' + e.category))).join('')) : '')
        + card(`Дрібні витрати (до ${fmtMoney(300)})`, small.length ? small.map(r => line(esc(r.c), fmtMoney(r.sum), `${r.n} ${timesWord(r.n)} · у середньому ${fmtMoney(r.avg)}`)).join('') : '<p class="text-xs text-slate-500">Дрібних покупок (5 і більше в одній категорії) цього місяця немає.</p>');
      const yk = monthKeys(key, 12), cb = catsByMonth(state, yk, 5), col = usbChartColors(), isDark = document.documentElement.classList.contains('dark'), tc = isDark ? '#A7A7A0' : '#5B5B55';
      const c = document.getElementById('an-cats');
      if (c && typeof Chart === 'undefined') loadChart();
      if (c && typeof Chart !== 'undefined') {
        if (anCharts['an-cats']) anCharts['an-cats'].destroy();
        const sets = cb.cats.map((cat, i) => ({ label: cat, data: cb.data[i], backgroundColor: col[i % col.length], borderRadius: 4 }));
        if (cb.other.some(v => v > 0)) sets.push({ label: window.USB_LANG === 'en' ? 'Remaining categories' : 'Решта категорій', data: cb.other, backgroundColor: isDark ? '#55554F' : '#CFCFC8', borderRadius: 4 });
        anCharts['an-cats'] = new Chart(c.getContext('2d'), { type: 'bar', data: { labels: yk.map(mLabel), datasets: sets },
          options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { color: tc, boxWidth: 12 } } }, scales: { x: { stacked: true, ticks: { color: tc } }, y: { stacked: true, ticks: { color: tc } } } } });
      }
    };
    const timesWord = n => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? 'раз' : a >= 2 && a <= 4 && (b < 12 || b > 14) ? 'рази' : 'разів'; };
    document.addEventListener('click', ev => {
      const b = ev.target.closest('[data-cal]'); if (!b) return;
      const d = b.dataset.cal, list = sharedSpendOf(state, monthKeyOf(d)).filter(e => e.date === d), sum = list.reduce((t, e) => t + (Number(e.amount) || 0), 0);
      showModal(fmtDay(d) + ' · ' + fmtMoney(sum), list.length ? list.map(e => (e.title || e.category) + ' — ' + fmtMoney(e.amount)).join('\n') : 'Цього дня спільних витрат немає.');
    });

    // v6.69: аналітика — три розділи замість десяти карток підряд: «Огляд», «Графіки», «Звіти» (вибір пам'ятається)
    function setAnView(v) {
      const sec = document.getElementById('tab-analytics'); if (!sec) return;
      if (!['sum', 'chart', 'rep'].includes(v)) v = 'sum';
      sec.dataset.anview = v;
      sec.querySelectorAll('[data-anv]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.anv === v)));
      try { localStorage.setItem('usbudget_anview', v); } catch (e) {}
    }
    try { setAnView(localStorage.getItem('usbudget_anview') || 'sum'); } catch (e) { setAnView('sum'); }
    document.addEventListener('click', ev => {
      const b = ev.target.closest('[data-anv]'); if (!b) return;
      setAnView(b.dataset.anv);
      if (b.dataset.anv === 'chart') renderAnalytics(); // графіки, намальовані прихованими, мають нульовий розмір
    });
