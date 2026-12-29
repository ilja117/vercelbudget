/* UsBudget — доповнення #usbudget-msum (v6.45.9, крок 6 розділення: перенесено з index.html як є; реєструється через onRender/onTab/onPersonal). */
    // «Підсумок місяця» (v6.13): 1–5 числа на головній — минулий місяць проти позаминулого; «Зрозуміло» ховає до наступного місяця
    (function () {
      const GEN = ['січня', 'лютого', 'березня', 'квітня', 'травня', 'червня', 'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'];
      const LOCM = ['січні', 'лютому', 'березні', 'квітні', 'травні', 'червні', 'липні', 'серпні', 'вересні', 'жовтні', 'листопаді', 'грудні'];
      const SEEN = 'usbudget_msum';
      const seen = () => { try { return localStorage.getItem(SEEN); } catch (e) { return null; } };
      const e = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
      const pctTxt = (a, b) => b ? Math.round((a - b) / b * 100) : null;

      // v6.33: «Чому так вийшло», залишок лімітів у ціль, підказки лімітів
      const HINT_OFF = 'usbudget_limhint_off';
      const hintsOff = () => { try { return JSON.parse(localStorage.getItem(HINT_OFF) || '[]'); } catch (err) { return []; } };
      function reviewHtml(key, pi) {
        const r = monthReview(state, key), why = [], off = hintsOff();
        if (r.runout) why.push(`Гроші на картці закінчились ~${fmtDay(r.runout.date)}, за ${r.runout.days} ${dayWord(r.runout.days)} до кінця місяця`);
        if (r.outside > 0) why.push(`Поза лімітами ${fmtMoney(r.outside)}: ${r.rows.slice(0, 2).map(x => x.c + (x.over ? ' (понад ліміт)' : '') + ' ' + fmtMoney(x.v)).join(', ')}`);
        if (r.contribLess > 0) why.push(`Внесли на ${fmtMoney(r.contribLess)} менше, ніж у ${LOCM[pi]}`);
        const short = r.runout || r.cardEnd < 0;
        let h = `<h4 class="text-sm font-semibold mt-3 mb-1">Чому так вийшло</h4>`;
        h += why.map(t => `<p class="text-sm py-1 border-t">${e(t)}</p>`).join('');
        if (!short) h += `<p class="text-sm py-1 border-t">Грошей вистачило на весь місяць</p>`;
        const goals = goalsFor('shared').filter(g => !(g.current >= g.target));
        if (r.swept) h += `<p class="text-xs text-emerald-600 mt-2">✓ Залишок лімітів за цей місяць уже перенесено в ціль</p>`;
        else if (r.leftover >= 1 && goals.length) {
          // v6.71: залишок кожного неважливого ліміту окремо — у ціль; залишок важливих лишається на картці
          const lc = Object.keys(r.leftCats).sort((a, b) => r.leftCats[b] - r.leftCats[a]);
          h += `<div class="mt-3 p-3 rounded-xl border flex flex-col gap-2 text-sm"><span>Неважливі ліміти: лишилось <b class="g-num">${fmtMoney(r.leftover)}</b></span>
          <select data-msum-goal aria-label="Ціль для залишку" class="w-full min-w-0 p-2 rounded-lg border bg-white dark:bg-slate-900 text-sm">${goals.map(g => `<option value="${g.id}">${e(g.title)}</option>`).join('')}</select>
          ${lc.map(c => `<div class="flex items-center justify-between gap-2 py-1 border-t"><span class="min-w-0 break-words">${e(c)} · <b class="g-num">${fmtMoney(Math.floor(r.leftCats[c]))}</b></span><button type="button" data-msum-sweep="${key}" data-cat="${e(c)}" class="g-chip-btn shrink-0">У ціль</button></div>`).join('')}
          ${lc.length > 1 ? `<button type="button" data-msum-sweep="${key}" class="g-btn-sm" style="padding:0 14px;font-size:13px">Усе в ціль · ${fmtMoney(r.leftover)}</button>` : ''}</div>`;
        }
        r.hints.filter(x => off.indexOf(x.c) < 0).forEach(x => {
          const t = x.kind === 'add' ? `«${x.c}» без ліміту 3 місяці поспіль, у середньому ${fmtMoney(x.avg)}` : `«${x.c}» 3 місяці поспіль понад ліміт ${fmtMoney(x.lim)}, у середньому ${fmtMoney(x.avg)}`;
          h += `<div class="mt-2 p-3 rounded-xl border flex items-start gap-2 text-sm"><div class="flex-1 min-w-0"><p>${e(t)}</p>
            <button type="button" data-hint-set="${e(x.c)}" data-v="${x.v}" class="g-btn-sm mt-2" style="padding:0 14px;font-size:13px">${x.kind === 'add' ? 'Додати ліміт ' : 'Підняти до '}${fmtMoney(x.v)}</button></div>
            <button type="button" data-hint-x="${e(x.c)}" aria-label="Сховати підказку" class="min-w-[36px] min-h-[36px] rounded-lg border text-base leading-none">×</button></div>`;
        });
        return h;
      }

      function render() {
        const old = document.getElementById('g-msum'), today = getTodayString();
        const [prevKey, key] = monthKeys(monthKeyOf(today), 3).slice(0, 2), pi = Number(prevKey.slice(5, 7)) - 1, ki = Number(key.slice(5, 7)) - 1;
        const ms = monthlySummary(state, [prevKey, key]), prev = ms[0], m = ms[1];
        const day = Math.round((parseLocalDate(today) - parseLocalDate(monthFrom(monthKeyOf(today)))) / 864e5) + 1;
        const show = day <= 5 && seen() !== key && (m.shared > 0 || m.contrib.p1 + m.contrib.p2 > 0);
        const recent = document.getElementById('g-recent');
        if (!show || !recent) { if (old) old.remove(); return; }
        let box = old;
        if (!box) { box = document.createElement('div'); box.id = 'g-msum'; box.dataset.fold = '0'; box.className = 'bg-white dark:bg-slate-800/80 rounded-2xl p-4'; }
        const target = document.getElementById('g-inbox') || recent;
        if (!box.isConnected) target.before(box); // місце тримає layout.js (v6.79)
        const p = pctTxt(m.shared, prev.shared);
        const cmp = p === null ? '' : p < 0 ? `— на ${-p}% менше, ніж у ${LOCM[pi]}.` : p > 0 ? `— на ${p}% більше, ніж у ${LOCM[pi]}.` : `— стільки ж, як у ${LOCM[pi]}.`;
        const top = Object.keys(m.byCat).sort((a, b) => m.byCat[b] - m.byCat[a]).slice(0, 3);
        const row = (l, r, x) => `<div class="flex items-baseline justify-between gap-3 py-1.5 border-t text-sm"><span class="min-w-0 truncate">${l}</span><span class="whitespace-nowrap"><b class="g-num">${r}</b>${x || ''}</span></div>`;
        box.innerHTML = `<h3 class="text-sm">Підсумок ${GEN[ki]}</h3>
          <p class="text-sm mt-1 mb-2"><span>Разом витратили</span> <b class="g-num">${fmtMoney(m.shared)}</b> <span>${cmp}</span></p>
          ${top.map(c => { const q = pctTxt(m.byCat[c], prev.byCat[c] || 0); return row(e(c), fmtMoney(m.byCat[c]), q === null ? '' : ` <span class="text-xs text-slate-500">${q > 0 ? '↑' : q < 0 ? '↓' : ''}${Math.abs(q)}%</span>`); }).join('')}
          ${['p1', 'p2'].map(k => row('Внески на картку · ' + e(nameOf(k)), fmtMoney(m.contrib[k]))).join('')}
          ${m.saved > 0 ? row('Відкладено', fmtMoney(m.saved)) : ''}
          ${reviewHtml(key, pi)}
          <div class="pt-3 flex flex-wrap gap-2"><button type="button" data-msum-more class="g-btn-sm" style="padding:0 16px;font-size:13px">Детальніше</button>
            <button type="button" data-msum-ok class="px-3 rounded-lg border text-sm min-h-[40px]">Зрозуміло</button></div>`;
      }
      // v6.34: сезонні нагадування на головній
      const NOMM = ['січень', 'лютий', 'березень', 'квітень', 'травень', 'червень', 'липень', 'серпень', 'вересень', 'жовтень', 'листопад', 'грудень'];
      const SEASON_OFF = 'usbudget_season_off';
      const seasonOff = () => { try { return JSON.parse(localStorage.getItem(SEASON_OFF) || '[]'); } catch (err) { return []; } };
      const goalTitle = h => h.c + ' — ' + NOMM[Number(h.target.slice(5, 7)) - 1];
      function renderSeason() {
        const old = document.getElementById('g-season'), recent = document.getElementById('g-recent'), off = seasonOff();
        const list = recent ? seasonalHints(state, getTodayString()).filter(h => off.indexOf(h.target + '|' + h.c) < 0 && !(state.goals || []).some(g => g.title === goalTitle(h))) : [];
        if (!list.length) { if (old) old.remove(); return; }
        let box = old;
        if (!box) { box = document.createElement('div'); box.id = 'g-season'; box.dataset.fold = '0'; box.className = 'bg-white dark:bg-slate-800/80 rounded-2xl p-4 space-y-3'; }
        if (!box.isConnected) recent.before(box);
        box.innerHTML = list.map(h => `<div class="flex items-start gap-2"><div class="flex-1 min-w-0"><p class="text-sm">Торік у ${LOCM[Number(h.target.slice(5, 7)) - 1]} «${e(h.c)}» забрали <b class="g-num">${fmtMoney(h.v)}</b>. Почати відкладати?</p>
          <button type="button" data-season-goal="${e(h.target + '|' + h.c)}" data-v="${h.goal}" class="g-btn-sm mt-2" style="padding:0 14px;font-size:13px">Створити ціль ${fmtMoney(h.goal)}</button></div>
          <button type="button" data-season-x="${e(h.target + '|' + h.c)}" aria-label="Сховати підказку" class="min-w-[36px] min-h-[36px] rounded-lg border text-base leading-none">×</button></div>`).join('');
      }
      document.addEventListener('click', ev => {
        const sg = ev.target.closest('[data-season-goal]'), sx = ev.target.closest('[data-season-x]');
        if (sg) {
          const [target, c] = sg.dataset.seasonGoal.split('|'), h = { c, target };
          (state.goals = state.goals || []).push({ id: 'goal_' + Date.now(), title: goalTitle(h), target: Number(sg.dataset.v), current: 0, scope: 'shared', deadline: monthEnd(target), history: [] });
          saveToCloud(); renderAll();
        } else if (sx) { const o = seasonOff(); o.push(sx.dataset.seasonX); try { localStorage.setItem(SEASON_OFF, JSON.stringify(o)); } catch (err) {} renderSeason(); }
      });
      document.addEventListener('click', ev => {
        if (!ev.target.closest('#g-msum')) return;
        if (ev.target.closest('[data-msum-more]')) switchTab('analytics');
        else if (ev.target.closest('[data-msum-sweep]')) { const b = ev.target.closest('[data-msum-sweep]'), sel = document.querySelector('#g-msum [data-msum-goal]'); sweepMonth(b.dataset.msumSweep, sel && sel.value, b.dataset.cat); }
        else if (ev.target.closest('[data-hint-set]')) { const b = ev.target.closest('[data-hint-set]'), hc = b.dataset.hintSet; if (getCategories().indexOf(hc) < 0) state.settings.categories = getCategories().concat(hc); state.settings.categoryLimits = state.settings.categoryLimits || {}; state.settings.categoryLimits[b.dataset.hintSet] = Number(b.dataset.v); saveToCloud(); renderAll(); }
        else if (ev.target.closest('[data-hint-x]')) { const o = hintsOff(); o.push(ev.target.closest('[data-hint-x]').dataset.hintX); try { localStorage.setItem(HINT_OFF, JSON.stringify(o)); } catch (err) {} render(); }
        else if (ev.target.closest('[data-msum-ok]')) { try { localStorage.setItem(SEEN, monthKeys(monthKeyOf(getTodayString()), 2)[0]); } catch (err) {} render(); }
      });
      onRender(function () { render(); try { renderSeason(); } catch (err) { console.warn('season:', err); } });
      render(); renderSeason();
    })();
