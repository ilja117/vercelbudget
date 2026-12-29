/* UsBudget — доповнення #usbudget-layout (v6.77): свій порядок блоків на «Головній» і в «Моє».
   Кнопка «Налаштувати …» внизу сторінки вмикає режим, де біля кожного блоку стрілки ↑↓ і стан:
   головна — «Видно» / «У «Детальніше»» / «Сховано»; «Моє» — «Видно» / «Сховано».
   Зберігається лише на цьому телефоні: localStorage usbudget_layout = { home: {order, st}, mine: {order, st} }.
   Велике число зверху (#g-hero, «Вільно до кінця періоду») і челендж / підсумок року (#g-motiv) не переставляються.
   Біжить останнім в onRender / onPersonal: блоки, які інші скрипти перемальовують заново (борг, ліміти, платежі, порівняння),
   мітимо data-lay; свіжий (без мітки) замінює старий. */
    (function () {
      const L = (uk, en) => window.USB_LANG === 'en' ? en : uk;
      const KEY = 'usbudget_layout';
      const HOME = [
        ['debt', ['Борг', 'Debt'], 'page', () => document.querySelector('#g-hero > .g-debt-line')],
        ['limits', ['Ліміти', 'Limits'], 'page', () => { const h = document.querySelector('#g-hero #g-limits-h'); return h && h.closest('section'); }],
        ['inbox', ['Нові з картки', 'New from card'], 'page', () => document.getElementById('g-inbox')], // v6.79: до цього картку ставив inbox.js «перед останніми записами», і вона стрибала
        ['recent', ['Останні записи', 'Latest entries'], 'page', () => document.getElementById('g-recent')],
        ['shop', ['Список покупок', 'Shopping list'], 'page', () => document.getElementById('g-shop')],
        ['up', ['Найближчі платежі', 'Upcoming payments'], 'more', () => document.querySelector('#g-home-more-body > #g-up, #g-hero > #g-up')],
        ['compare', ['Проти минулого місяця', 'Versus last month'], 'more', () => document.querySelector('#g-home-more-body > #g-compare, #g-hero > #g-compare')],
        ['where', ['Куди пішли гроші', 'Where the money went'], 'more', () => document.getElementById('g-insights')],
        ['box', ['Скринька', 'Surprise box'], 'more', () => document.getElementById('g-box-card')]
      ];
      // регенеровані блоки (нові вузли на кожне перемальовування)
      const FRESH = { debt: 1, limits: 1, up: 1, compare: 1 };
      const MINE = [
        ['split', ['Куди йде дохід', 'Where income goes'], k => document.getElementById(`pp-${k}-split`)],
        ['forecast', ['Прогноз на місяць', 'Monthly forecast'], k => document.getElementById(`pp-${k}-forecast`)],
        ['exp', ['Мої витрати', 'My expenses'], k => cardOf(`pp-${k}-exp-mob`)],
        ['inc', ['Мої доходи', 'My income'], k => cardOf(`pp-${k}-inc-mob`)],
        ['goals', ['Особисті цілі', 'Personal goals'], k => cardOf(`pp-${k}-goals-list`)],
        ['rec', ['Мої регулярні', 'My recurring'], k => cardOf(`pp-${k}-fixed-list`)]
      ];
      function cardOf(id) { const el = document.getElementById(id); return el && el.closest('.rounded-2xl'); }
      function load() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }
      function save(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} }
      // порядок: збережений + нові блоки (яких ще не було) у своїх місцях за замовчуванням
      function cfg(page, defs) {
        const all = load(), c = all[page] || {}, ids = defs.map(d => d[0]);
        const order = (c.order || []).filter(id => ids.includes(id));
        ids.forEach((id, i) => { if (!order.includes(id)) order.splice(Math.min(i, order.length), 0, id); });
        const st = Object.assign({}, c.st || {});
        return { order, st };
      }
      function put(page, c) { const all = load(); all[page] = c; save(all); }
      const edit = { home: false, mine: false };

      // --- Головна ---
      function homeRun(fromRender) {
        const tab = document.getElementById('tab-dashboard'), hero = document.getElementById('g-hero'), more = document.getElementById('g-home-more');
        const body = document.getElementById('g-home-more-body');
        if (!tab || !hero || !more || !body) return;
        const c = cfg('home', HOME), def = Object.fromEntries(HOME.map(d => [d[0], d[2]]));
        const els = {};
        HOME.forEach(([id, , , find]) => {
          const el = find();
          if (FRESH[id]) {
            // свіжий вузол (щойно намальований, без мітки) замінює старий; без свіжого: після перемальовування блоку немає — прибираємо,
            // а при ручному перезапуску (стрілки, «Готово») — лишаємо той, що вже стоїть
            const fresh = el && !el.dataset.lay ? el : null, old = [...tab.querySelectorAll(`[data-lay="${id}"]`)].filter(x => x !== fresh);
            if (fresh) { if (old[0]) fresh.classList.add('g-lay-still'); old.forEach(x => x.remove()); fresh.dataset.lay = id; els[id] = fresh; }
            else if (fromRender) old.forEach(x => x.remove());
            else if (old[0]) { old.slice(1).forEach(x => x.remove()); els[id] = old[0]; }
          } else if (el) { el.dataset.lay = id; els[id] = el; }
        });
        tab.querySelectorAll('.g-lay-bar').forEach(b => b.remove());
        const motiv = document.getElementById('g-motiv');
        // Блок, що вже на своєму місці, не чіпаємо: повторна вставка збиває прокрутку, фокус і знову запускає анімацію появи (v6.79)
        let at = hero, atMore = null;
        const put1 = el => { if (at.nextElementSibling !== el) at.after(el); at = el; };
        const toMore = el => { const next = atMore ? atMore.nextElementSibling : body.firstElementChild; if (next !== el) body.insertBefore(el, next); atMore = el; };
        if (motiv && motiv.parentElement === tab) put1(motiv);
        const stateOf = id => {
          const s = c.st[id] || def[id];
          return id === 'box' && s === 'more' && window.__boxNew ? 'page' : s; // нові скриньки — на виду
        };
        c.order.forEach(id => {
          // «Підсумок місяця» і сезонна підказка — біля «Нових з картки»
          if (id === 'inbox') ['g-msum', 'g-season'].forEach(n => { const x = document.getElementById(n); if (x) put1(x); });
          const el = els[id], s = edit.home ? 'page' : stateOf(id);
          if (edit.home) {
            const bar = barHtml('home', id, HOME, c, def);
            at.after(bar); at = bar;
            if (el) { el.classList.remove('g-lay-off'); el.classList.toggle('g-lay-dim', (c.st[id] || def[id]) === 'off'); put1(el); }
            return;
          }
          if (!el) return;
          el.classList.remove('g-lay-dim');
          el.classList.toggle('g-lay-off', s === 'off');
          if (s === 'more') toMore(el);
          else put1(el);
        });
        // «Детальніше» — після блоків сторінки; порожнє — ховаємо
        if (at.nextElementSibling !== more) at.after(more);
        const hasMore = [...body.children].some(x => !x.classList.contains('g-lay-off') && x.childElementCount + (x.textContent || '').trim().length > 0);
        more.style.display = edit.home || !hasMore ? 'none' : '';
        toolBtn(tab, 'home', more);
      }

      // --- Моє ---
      function mineRun() {
        const c = cfg('mine', MINE);
        ['p1', 'p2'].forEach(k => {
          const tab = document.getElementById('tab-' + k), kpi = document.getElementById(`pp-${k}-kpi`);
          if (!tab || !kpi) return;
          const locked = typeof isLocked === 'function' && isLocked(k);
          tab.querySelectorAll('.g-lay-bar').forEach(b => b.remove());
          let at = document.getElementById(`pp-${k}-setup`) || kpi;
          if (at.parentElement !== tab) at = kpi;
          const grids = new Set();
          c.order.forEach(id => {
            const def = MINE.find(d => d[0] === id), el = def[2](k);
            if (!el) return;
            if (el.parentElement !== tab) grids.add(el.parentElement);
            if (edit.mine && !locked) {
              const bar = barHtml('mine', id, MINE, c, {});
              at.after(bar); at = bar;
              el.classList.remove('g-lay-off'); el.classList.toggle('g-lay-dim', c.st[id] === 'off');
            } else { el.classList.remove('g-lay-dim'); el.classList.toggle('g-lay-off', c.st[id] === 'off'); }
            if (at.nextElementSibling !== el) at.after(el);
            at = el;
          });
          // старі обгортки-сітки, з яких забрали картки, — порожні, ховаємо
          grids.forEach(g => { if (g && g !== tab && !g.querySelector('.rounded-2xl')) g.style.display = 'none'; });
          if (!locked) toolBtn(tab, 'mine', at); else { const b = tab.querySelector('.g-lay-tool'); if (b) b.remove(); }
        });
      }

      function barHtml(page, id, defs, c, def) {
        const i = c.order.indexOf(id), n = c.order.length, d = defs.find(x => x[0] === id), name = L(d[1][0], d[1][1]);
        const s = c.st[id] || def[id] || 'page';
        const lbl = { page: L('Видно', 'Shown'), more: L('У «Детальніше»', 'In “More”'), off: L('Сховано', 'Hidden') }[s];
        const bar = document.createElement('div');
        bar.className = 'g-lay-bar'; bar.dataset.layPage = page; bar.dataset.layId = id;
        bar.innerHTML = `<button type="button" data-lay-mv="-1" aria-label="${L('Вище', 'Move up')}: ${name}"${i === 0 ? ' disabled' : ''}>↑</button>`
          + `<button type="button" data-lay-mv="1" aria-label="${L('Нижче', 'Move down')}: ${name}"${i === n - 1 ? ' disabled' : ''}>↓</button>`
          + `<b class="g-lay-name">${esc(name)}</b>`
          + `<button type="button" class="g-lay-st g-lay-st-${s}" data-lay-st aria-label="${L('Де показувати', 'Where to show')}: ${name} — ${lbl}">${lbl}</button>`;
        return bar;
      }
      function toolBtn(tab, page, after) {
        let t = tab.querySelector(':scope > .g-lay-tool');
        if (!t) { t = document.createElement('div'); t.className = 'g-lay-tool'; t.dataset.fold = '0'; }
        const on = edit[page];
        t.innerHTML = on
          ? `<p class="text-xs text-slate-500">${page === 'home' ? L('Стрілки — змінити порядок. Кнопка праворуч: «Видно» → «У «Детальніше»» → «Сховано».', 'Arrows change the order. The button on the right: Shown → In “More” → Hidden.') : L('Стрілки — змінити порядок. Кнопка праворуч — показувати чи сховати.', 'Arrows change the order. The button on the right shows or hides the block.')} ${L('Лише на цьому телефоні.', 'This phone only.')}</p>
            <div class="flex gap-2"><button type="button" class="g-btn-sm flex-1" data-lay-done="${page}">${L('Готово', 'Done')}</button><button type="button" class="g-lay-reset" data-lay-reset="${page}">${L('Як було', 'Reset')}</button></div>`
          : `<button type="button" class="g-lay-open" data-lay-open="${page}">${page === 'home' ? L('Налаштувати головну', 'Customize home') : L('Налаштувати сторінку', 'Customize page')}</button>`;
        t.classList.toggle('is-on', on);
        if (on) { const first = tab.querySelector('.g-lay-bar'); if (first) { first.before(t); return; } }
        if (after.nextElementSibling !== t) after.after(t);
      }
      function rerun(page) { if (page === 'home') homeRun(); else mineRun(); }

      document.addEventListener('click', ev => {
        const o = ev.target.closest('[data-lay-open]');
        if (o) { const p = o.dataset.layOpen; edit[p] = true; rerun(p); const t = o.closest('section, [id^="tab-"]'); const first = t && t.querySelector('.g-lay-tool'); if (first) first.scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
        const d = ev.target.closest('[data-lay-done]');
        if (d) { const p = d.dataset.layDone; edit[p] = false; rerun(p); return; }
        const r = ev.target.closest('[data-lay-reset]');
        if (r) { const p = r.dataset.layReset, all = load(); delete all[p]; save(all); rerun(p); return; }
        const bar = ev.target.closest('.g-lay-bar'); if (!bar) return;
        const page = bar.dataset.layPage, id = bar.dataset.layId, defs = page === 'home' ? HOME : MINE, c = cfg(page, defs);
        const mv = ev.target.closest('[data-lay-mv]');
        if (mv) {
          const i = c.order.indexOf(id), j = i + Number(mv.dataset.layMv);
          if (j < 0 || j >= c.order.length) return;
          c.order.splice(i, 1); c.order.splice(j, 0, id); put(page, c); rerun(page);
          const nb = document.querySelector(`.g-lay-bar[data-lay-page="${page}"][data-lay-id="${id}"] [data-lay-mv="${mv.dataset.layMv}"]`);
          if (nb && !nb.disabled) nb.focus(); else { const other = document.querySelector(`.g-lay-bar[data-lay-page="${page}"][data-lay-id="${id}"] [data-lay-mv]`); if (other) other.focus(); }
          return;
        }
        if (ev.target.closest('[data-lay-st]')) {
          const def = page === 'home' ? Object.fromEntries(HOME.map(x => [x[0], x[2]])) : {};
          const cyc = page === 'home' ? ['page', 'more', 'off'] : ['page', 'off'];
          const cur = c.st[id] || def[id] || 'page';
          c.st[id] = cyc[(cyc.indexOf(cur) + 1) % cyc.length]; put(page, c); rerun(page);
          const nb = document.querySelector(`.g-lay-bar[data-lay-page="${page}"][data-lay-id="${id}"] [data-lay-st]`); if (nb) nb.focus();
        }
      });
      onRender(function () { try { homeRun(true); } catch (e) { console.error('layout:', e); } });
      onPersonal(function () { try { mineRun(); } catch (e) { console.error('layout:', e); } });
      try { homeRun(true); } catch (e) { console.error('layout:', e); } // одразу, щоб на старті не блимав стандартний порядок (v6.79)
      window.usbLayout = { homeRun, mineRun, edit };
    })();
