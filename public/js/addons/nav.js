/* UsBudget — доповнення #usbudget-nav-v5 (v6.45.9, крок 6 розділення: перенесено з index.html як є; реєструється через onRender/onTab/onPersonal). */
    // v5.9: 4 розділи (Головна, Записи, Борги, Ще); кожен пам'ятає останній підрозділ
    const NAV_GROUPS = {
      home: { tabs: ['dashboard'] },
      rec: { tabs: ['expenses', 'incomes'], labels: { expenses: 'Витрати', incomes: 'Внески' } },
      me: { tabs: ['p1', 'p2'] },
      more: { tabs: ['settlement', 'fixed', 'goals', 'analytics', 'settings'], labels: { settlement: 'Борги', fixed: 'Регулярні', goals: 'Цілі', analytics: 'Аналітика', settings: 'Налаштування' } }
    };
    const navLast = {};
    const groupOf = tab => Object.keys(NAV_GROUPS).find(g => NAV_GROUPS[g].tabs.indexOf(tab) >= 0) || 'home';
    function subLabel(g, t) {
      if (t === 'p1' || t === 'p2') return t === 'p1' ? getPartner1Name() : getPartner2Name();
      return NAV_GROUPS[g].labels[t];
    }
    function openGroup(g) {
      let t = g === 'me' ? '' : navLast[g]; // «Моє» завжди відкриває особисте власника телефона
      if (!t && g === 'me') { try { t = localStorage.getItem('usbudget_push_owner') || ''; } catch (e) {} }
      switchTab(NAV_GROUPS[g].tabs.indexOf(t) >= 0 ? t : NAV_GROUPS[g].tabs[0]);
    }
    function updateGroupNav(tab) {
      const g = groupOf(tab);
      navLast[g] = tab;
      document.querySelectorAll('.g-tab, .g-mtab').forEach(a => {
        if (a.dataset.group === g) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      });
      const box = document.getElementById('g-subnav');
      if (!box) return;
            const tabs = NAV_GROUPS[g].tabs;
      requestAnimationFrame(moveNavIndicator);
      box.classList.toggle('hidden', tabs.length < 2);
      box.innerHTML = tabs.length < 2 ? '' : tabs.filter(t => t !== 'settings').map(t =>
        `<button type="button" role="tab" class="g-sub" aria-selected="${t === tab}" onclick="switchTab('${t}')">${esc(subLabel(g, t))}</button>`).join('');
    }
    // Частина блоків малюється після заміни емодзі, тож проходимо ще раз наприкінці
    onRender(function () { try { renderInsights(); } catch (e) {} try { iconify(); } catch (e) {} try { animateMoney(); } catch (e) {} });

    // v6.76: другий колір був кольором теми місяця — у темних темах зливався з першим; тепер сталі, помітно різні
    const INS_COL = ['var(--g-ink)', '#8FD3FF', '#C6F06A', '#FF7A66', '#E9A23B', '#B8B2A7'];
    function renderInsights() {
      const host = document.getElementById('g-insights'); if (!host) return;
      const exp = filterByPeriod(state.expenses || []).filter(e => e.kind !== 'savings');
      const by = {}; exp.forEach(e => { const c = e.category || 'Інше'; by[c] = (by[c] || 0) + (Number(e.amount) || 0); });
      const total = Object.values(by).reduce((a, b) => a + b, 0);
      let rows = Object.keys(by).map(c => ({ c, v: by[c] })).sort((a, b) => b.v - a.v);
      if (rows.length > 6) { const rest = rows.slice(5).reduce((a, r) => a + r.v, 0); rows = rows.slice(0, 5).concat([{ c: 'Решта', v: rest }]); }
      const pct = v => total ? Math.round(v / total * 100) : 0;
      // v6.39: лише смужка і три головні категорії; «Темп місяця» прибрано (прогноз і «на день» — у верхній картці)
      const where = total ? `
        <div class="g-ins-bar" role="img" aria-label="Частки категорій">${rows.map((r, i) => `<span style="flex:${r.v} 1 0;background:${INS_COL[i % INS_COL.length]}"></span>`).join('')}</div>
        <ul class="g-ins-chips">${rows.slice(0, 3).map((r, i) => `<li><span class="g-ins-dot" style="background:${INS_COL[i % INS_COL.length]}"></span>${esc(r.c)} <b>${pct(r.v)}%</b></li>`).join('')}</ul>`
        : '<p class="text-sm text-slate-500">Спільних витрат за цей період ще немає.</p>';
      host.innerHTML = `
        <section class="bg-white dark:bg-slate-800/80 p-4 sm:p-6 rounded-2xl" aria-labelledby="g-ins-where"><div class="flex items-center justify-between mb-3"><h3 id="g-ins-where">Куди пішли гроші</h3><button type="button" onclick="switchTab('analytics')" class="text-xs font-semibold text-pink-600 min-h-[36px] px-2">Докладно</button></div>${where}</section>`;
    }

    // Головна сума перелічується від старого значення, цінник гойдається; змінені ліміти перештамповуються
    let heroPrev = null; const tagPrev = {};
    const motionOnV5 = () => document.documentElement.classList.contains('g-motion') && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    function animateMoney() {
      const hero = document.querySelector('#g-hero .g-hero'), num = hero && hero.querySelector('.g-num');
      if (num) {
        const txt = num.textContent, to = Number(txt.replace(/[^\d-]/g, '')) || 0, from = heroPrev;
        heroPrev = to;
        if (from !== null && from !== to && motionOnV5()) {
          const suffix = ' ' + getCurrency(), t0 = performance.now(), D = 650;
          hero.classList.remove('g-swing'); void hero.offsetWidth; hero.classList.add('g-swing');
          const step = now => {
            const k = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - k, 4);
            num.textContent = Math.round(from + (to - from) * e).toLocaleString(APP_LOCALE) + suffix;
            if (k < 1 && num.isConnected) requestAnimationFrame(step); else num.textContent = txt;
          };
          requestAnimationFrame(step);
        }
      }
      document.querySelectorAll('#g-hero .g-ltag').forEach(tg => {
        const cat = tg.querySelector('.g-ltag-cat').textContent, val = tg.querySelector('.g-ltag-sum').textContent;
        if (tagPrev[cat] !== undefined && tagPrev[cat] !== val && motionOnV5()) { tg.classList.add('g-restamp'); }
        tagPrev[cat] = val;
      });
    }
    // Бігунок під активним розділом у нижньому меню
    function moveNavIndicator() {
      const nav = document.getElementById('g-mnav'); if (!nav) return;
      let ind = nav.querySelector('.g-mnav-ind');
      if (!ind) { ind = document.createElement('span'); ind.className = 'g-mnav-ind'; ind.setAttribute('aria-hidden', 'true'); nav.prepend(ind); nav.classList.add('g-has-ind'); }
      const a = nav.querySelector('.g-mtab[aria-current="page"]'); if (!a) { ind.style.opacity = 0; return; }
      ind.style.width = a.offsetWidth + 'px'; ind.style.transform = `translateX(${a.offsetLeft}px)`; ind.style.opacity = 1;
    }
    addEventListener('resize', moveNavIndicator);
    onTab(function (t) { updateGroupNav(t); try { iconify(); } catch (e) {} });

    document.addEventListener('DOMContentLoaded', () => {
      updateGroupNav(activeTabId || 'dashboard');
      const lc = document.getElementById('g-limits-card'), exp = document.getElementById('tab-expenses');
      if (lc && exp && exp.firstElementChild) exp.firstElementChild.after(lc);
      // Невидимий заголовок h2 у кожному розділі: правильна структура для програм читання з екрана
      const TITLES = { dashboard: 'Головна', expenses: 'Витрати', incomes: 'Внески', fixed: 'Регулярні платежі', goals: 'Цілі', p1: 'Особисте', p2: 'Особисте', settlement: 'Борги', settings: 'Налаштування', analytics: 'Аналітика' };
      Object.keys(TITLES).forEach(t => { const sec = document.getElementById('tab-' + t); if (sec && !sec.querySelector(':scope > h2.sr-only')) sec.insertAdjacentHTML('afterbegin', `<h2 class="sr-only">${TITLES[t]}</h2>`); });
      const set = document.getElementById('tab-settings');
      if (set && !document.getElementById('g-lang')) {
        const cur = window.USB_LANG || 'uk';
        set.insertAdjacentHTML('afterbegin', `<div id="g-lang" class="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-white dark:bg-slate-800/80"><span class="font-semibold" id="g-lang-label">Мова інтерфейсу</span><span class="flex gap-2" role="group" aria-labelledby="g-lang-label">${[['uk', 'Українська'], ['en', 'English']].map(([v, l]) => `<button type="button" class="g-sub" aria-pressed="${cur === v}" onclick="setAppLanguage('${v}')" lang="${v}">${l}</button>`).join('')}</span></div>`);
      }
    });
