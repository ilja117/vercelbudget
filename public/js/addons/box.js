      // v6.47: «Скринька» — гра дня (3 спроби) → скринька з бажанням від партнера; програв усі — скретч-картка (шанс 1 з 3).
      // Золота скринька — за тиждень у межах лімітів або досягнуту ціль (boxGoldDue у calc.js). Грошей і боргу не торкається.
      // Дані: state.wishes [{id, owner, text, gold}] — що власник може подарувати партнеру;
      // state.coupons [{id: 'bx-<кому>-<src>', to, kind: 'day'|'gold', src, at, text?, from?, star?, opened?, done?}] — без text ще не відкрита.
      // На телефоні: usbudget_box_day {d, n — зіграно спроб, sc: '' | 'w' | 'l' | 'done'} — скретч-картка дня.
      (function () {
        const L = (uk, en) => window.USB_LANG === 'en' ? en : uk;
        const DAY_KEY = 'usbudget_box_day', TRIES = 3;
        const me = () => { try { const o = localStorage.getItem('usbudget_push_owner'); return o === 'p1' || o === 'p2' ? o : ''; } catch (e) { return ''; } };
        const other = k => k === 'p1' ? 'p2' : 'p1';
        const today = () => getTodayString();
        const motion = () => document.documentElement.classList.contains('g-motion') && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
        const coupons = () => (state.coupons = state.coupons || []);
        const wishes = () => (state.wishes = state.wishes || []);
        const uid = p => p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        const fmtD = iso => { try { return fmtDay(iso); } catch (e) { return iso; } };

        function day() {
          let s = null; try { s = JSON.parse(localStorage.getItem(DAY_KEY) || 'null'); } catch (e) {}
          return s && s.d === today() && s.who === me() ? s : { d: today(), who: me(), n: 0, sc: '' };
        }
        function saveDay(s) { try { localStorage.setItem(DAY_KEY, JSON.stringify(s)); } catch (e) {} }

        // Ігри: однакова гра дня на обох телефонах
        const GAMES = [
          { id: 'memory', name: () => L('Пам’ять', 'Memory'), rule: () => L('Знайди всі 6 пар карток за 40 секунд.', 'Find all 6 pairs in 40 seconds.') },
          { id: 'catch', name: () => L('Лови монетки', 'Catch the coins'), rule: () => L('Води талісмана пальцем і злови 15 монеток за 20 секунд. Камінчик — програш.', 'Drag the mascot and catch 15 coins in 20 seconds. A rock ends the game.') },
          { id: 'tap', name: () => L('Швидкий палець', 'Quick finger'), rule: () => L('Влуч у скриньку 10 разів, поки вона не зникла. Можна пропустити двічі.', 'Tap the box 10 times before it vanishes. You can miss twice.') }
        ];
        const gameOfDay = () => GAMES[Math.floor(Date.parse(today() + 'T12:00:00Z') / 864e5) % GAMES.length];

        const unopened = k => coupons().filter(c => c.to === k && !c.text && !c.done).sort((a, b) => (b.kind === 'gold') - (a.kind === 'gold') || String(a.at).localeCompare(String(b.at)));
        const wonToday = k => coupons().some(c => c.id === 'bx-' + k + '-d' + today());

        function grant(k, kind, src) {
          const id = 'bx-' + k + '-' + src;
          if (coupons().some(c => c.id === id)) return false;
          coupons().push({ id, to: k, kind, src, at: today() });
          return true;
        }
        function grantGold() {
          const start = state.settings && state.settings.boxStart;
          if (!start || (db && !syncReady)) return; // до відповіді бази копія може бути стара (v6.79)
          let added = false;
          boxGoldDue(state, today(), start).forEach(x => { if (grant(x.to, 'gold', x.src)) added = true; });
          if (added) saveToCloud();
        }

        function boxSvg(size, gold) {
          const f = gold ? '#F5C542' : 'var(--g-pop, #FFB8D1)', ink = 'var(--g-ink, #3b2a35)';
          return `<svg class="g-box-svg" width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
            <rect x="10" y="27" width="44" height="30" rx="6" style="fill:${f};stroke:${ink}" stroke-width="3"/>
            <g class="g-box-lid"><rect x="6" y="17" width="52" height="12" rx="4" style="fill:${f};stroke:${ink}" stroke-width="3"/>
            <path d="M32 17c-5-9-15-9-12-2 2 4 12 2 12 2s10 2 12-2c3-7-7-7-12 2" fill="none" style="stroke:${ink}" stroke-width="3" stroke-linejoin="round"/></g>
            <path d="M32 29v28" style="stroke:${ink}" stroke-width="5"/></svg>`;
        }

        // ---- Картка на головній ----
        function statusText(k) {
          if (!k) return L('Гра дня, бажання і купони', 'Daily game, wishes and coupons');
          const u = unopened(k).length, s = day(), mine = coupons().filter(c => c.to === k && c.text && !c.done).length;
          const t = u ? (u > 1 ? L('Скриньок: ' + u + ' · відкрий', u + ' boxes · open them') : L('Скринька готова!', 'A box is ready!'))
            : wonToday(k) ? L('Сьогодні вже виграно · завтра нова гра', 'Won today · new game tomorrow')
            : s.n < TRIES ? L('Гра дня: ' + gameOfDay().name() + ' · спроб: ' + (TRIES - s.n), 'Game of the day: ' + gameOfDay().name() + ' · tries: ' + (TRIES - s.n))
            : s.sc !== 'done' ? L('Лишилась скретч-картка', 'A scratch card is left')
            : L('Завтра нова гра', 'New game tomorrow');
          return t + (mine ? L(' · купонів: ' + mine, ' · coupons: ' + mine) : '');
        }
        function renderCard() {
          const hero = document.getElementById('g-hero');
          if (!hero) return;
          grantGold();
          let card = document.getElementById('g-box-card');
          if (!card) {
            card = document.createElement('button'); card.type = 'button'; card.id = 'g-box-card'; card.dataset.fold = '0';
            card.className = 'g-box-card bg-white dark:bg-slate-800/80 rounded-2xl p-4 w-full flex items-center gap-3 text-left';
            card.addEventListener('click', () => openBox());
          }
          const k = me(), u = k ? unopened(k) : [];
          window.__boxNew = u.length; // v6.77: layout.js показує скриньку на сторінці, коли є нові
          // v6.50: нижче за останні записи і список покупок; v6.76: без нових скриньок — у кінці «Детальніше», щоб не заважала
          const more = document.getElementById('g-home-more-body');
          if (card.dataset.lay) { /* місце тримає layout.js (v6.79) */ }
          else if (!u.length && more) { if (more.lastElementChild !== card) more.appendChild(card); }
          else { const after = document.getElementById('g-shop') || document.getElementById('g-recent') || hero; if (card.previousElementSibling !== after) after.after(card); }
          card.innerHTML = `<span class="g-box-ic${u.length ? ' g-box-ready' : ''}">${boxSvg(44, u.length && u[0].kind === 'gold')}</span>
            <span class="flex-1 min-w-0"><span class="block text-sm font-semibold">${L('Скринька', 'Surprise box')}</span><span class="block text-xs text-slate-500 dark:text-slate-400">${esc(statusText(k))}</span></span>
            ${u.length ? `<span class="g-box-badge">${u.length}</span>` : ''}`;
        }

        // ---- Вікно ----
        let playing = false;
        function openBox() {
          if (!state.settings.boxStart) { state.settings.boxStart = today(); saveToCloud(); grantGold(); }
          closeEdit(); playing = false;
          const m = document.createElement('div');
          m.id = 'edit-modal'; m.dataset.box = '1';
          m.className = 'fixed inset-0 z-[70] flex items-end sm:items-center justify-center sm:p-4 bg-black/50';
          m.innerHTML = `<div class="bg-white dark:bg-slate-800 w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl p-5 space-y-4 max-h-[92vh] overflow-y-auto">
            <div class="flex items-center gap-3"><h3 class="flex-1">${L('Скринька', 'Surprise box')}</h3><button type="button" data-bx="close" aria-label="${L('Закрити', 'Close')}" class="min-w-[40px] min-h-[40px] rounded-lg border text-lg leading-none">×</button></div>
            <div id="bx-stage"></div><div id="bx-lists" class="space-y-4"></div></div>`;
          document.body.appendChild(m);
          m.addEventListener('click', e => { if (e.target === m) { closeEdit(); renderCard(); } });
          m.addEventListener('click', onClick);
          m.addEventListener('submit', e => { e.preventDefault(); addWish(m); });
          renderStage(); renderLists();
        }
        const modalEl = () => { const m = document.getElementById('edit-modal'); return m && m.dataset.box ? m : null; };

        function renderStage() {
          const m = modalEl(); if (!m) return;
          const st = m.querySelector('#bx-stage'), k = me(), s = day();
          const center = (svg, h, p, btn) => `<div class="g-box-stage text-center space-y-2">${svg}<p class="font-semibold">${h}</p>${p ? `<p class="text-sm text-slate-600 dark:text-slate-300">${p}</p>` : ''}${btn || ''}</div>`;
          const big = (id, t, extra) => `<button type="button" data-bx="${id}" class="w-full py-3 rounded-xl bg-pink-500 text-white text-sm font-semibold"${extra || ''}>${t}</button>`;
          if (!k) {
            st.innerHTML = center(boxSvg(72), L('Чий це телефон?', 'Whose phone is this?'), L('Щоб скриньки й купони були твої.', 'So the boxes and coupons are yours.'),
              `<div class="flex gap-2">${['p1', 'p2'].map(x => `<button type="button" data-bx="who" data-k="${x}" class="flex-1 py-3 rounded-xl border text-sm font-semibold">${esc(nameOf(x))}</button>`).join('')}</div>`);
            return;
          }
          const u = unopened(k), p = other(k);
          if (u.length) {
            const gold = u[0].kind === 'gold', has = wishes().some(w => w.owner === p);
            st.innerHTML = center(`<span class="g-box-big">${boxSvg(96, gold)}</span>`, gold ? L('Золота скринька!', 'Golden box!') : L('Скринька готова!', 'Your box is ready!'),
              has ? (u.length > 1 ? L('Ще скриньок: ' + (u.length - 1), 'More boxes: ' + (u.length - 1)) : '') : L(nameOf(p) + ' ще не додає бажань — нагадай. Скринька почекає.', nameOf(p) + ' has no wishes yet — send a reminder. The box will wait.'),
              has ? big('open', L('Відкрити', 'Open')) : '');
            return;
          }
          if (wonToday(k)) { st.innerHTML = center(boxSvg(72), L('Сьогоднішню скриньку вже виграно', 'Today’s box is already won'), L('Завтра — нова гра і 3 спроби.', 'Tomorrow: a new game and 3 tries.')); return; }
          if (s.n < TRIES) {
            const g = gameOfDay();
            st.innerHTML = center(boxSvg(72), L('Гра дня: ', 'Game of the day: ') + g.name(), g.rule(), big('play', L('Грати · спроба ' + (s.n + 1) + ' з ' + TRIES, 'Play · try ' + (s.n + 1) + ' of ' + TRIES)));
            return;
          }
          if (s.sc !== 'done') { st.innerHTML = center(boxSvg(72), L('Спроби скінчились', 'No tries left'), L('Тримай скретч-картку: стирай пальцем, шанс 1 з 3.', 'Here’s a scratch card: rub it off, 1 in 3 chance.'), big('scratch', L('Скретч-картка', 'Scratch card'))); return; }
          st.innerHTML = center(boxSvg(72), L('Сьогодні не пощастило', 'No luck today'), L('Завтра — нова гра і 3 спроби.', 'Tomorrow: a new game and 3 tries.'));
        }

        function renderLists() {
          const m = modalEl(); if (!m) return;
          const box = m.querySelector('#bx-lists'), k = me(), old = box.querySelector('#bx-wish'), typed = old ? old.value : '', focused = old && document.activeElement === old;
          if (!k) { box.innerHTML = ''; return; }
          const p = other(k), star = `<span class="g-box-star" title="${L('Золоте', 'Golden')}">★</span>`;
          const open = c => c.text && !c.done, byNew = (a, b) => String(b.opened || b.at).localeCompare(String(a.opened || a.at));
          const row = (c, sub) => `<div class="flex items-center gap-3 py-2.5 border-t"><div class="flex-1 min-w-0"><div class="font-semibold">${c.star ? star + ' ' : ''}${esc(c.text)}</div><div class="text-xs text-slate-500 dark:text-slate-400">${esc(sub)}</div></div>
            <button type="button" data-bx="done" data-id="${esc(c.id)}" class="g-btn-sm" style="padding:0 12px;font-size:13px">${L('Виконано', 'Done')}</button></div>`;
          const mine = coupons().filter(c => c.to === k && open(c)).sort(byNew), owe = coupons().filter(c => c.to === p && open(c)).sort(byNew);
          const doneN = coupons().filter(c => c.done && c.text && (c.to === k || c.to === p)).length;
          const ws = wishes().filter(w => w.owner === k);
          box.innerHTML = `<section><h4 class="text-sm font-semibold mb-1">${L('Мої купони', 'My coupons')}</h4>
              ${mine.length ? mine.map(c => row(c, L('Дарує ', 'From ') + nameOf(c.from) + ' · ' + fmtD(c.opened || c.at))).join('') : `<p class="text-sm text-slate-500 dark:text-slate-400">${L('Поки порожньо — вигравай скриньки.', 'Nothing yet — win some boxes.')}</p>`}</section>
            ${owe.length ? `<section><h4 class="text-sm font-semibold mb-1">${esc(nameOf(p)) + L(' чекає від мене', ' is waiting for these')}</h4>${owe.map(c => row(c, fmtD(c.opened || c.at))).join('')}</section>` : ''}
            <section><h4 class="text-sm font-semibold">${L('Мої бажання', 'My wishes')}</h4>
              <p class="text-xs text-slate-500 dark:text-slate-400 mb-1">${L('Що ти можеш подарувати. ' + nameOf(p) + ' отримає одне з них у скриньці. Зі зірочкою — лише в золотій.', 'What you can give. ' + nameOf(p) + ' gets one of them in a box. Starred ones only in golden boxes.')}</p>
              ${ws.map(w => `<div class="flex items-center gap-2 py-1.5 border-t"><span class="flex-1 min-w-0 text-sm">${esc(w.text)}</span>
                <button type="button" data-bx="star" data-id="${esc(w.id)}" aria-pressed="${w.gold ? 'true' : 'false'}" aria-label="${L('Золоте', 'Golden')}" class="g-box-tg min-w-[40px] min-h-[40px] rounded-lg border${w.gold ? ' g-box-on' : ''}">★</button>
                <button type="button" data-bx="del" data-id="${esc(w.id)}" aria-label="${L('Видалити', 'Delete')}" class="min-w-[40px] min-h-[40px] rounded-lg border text-lg leading-none">×</button></div>`).join('')}
              <form class="flex gap-2 pt-2" data-fold="0"><input id="bx-wish" maxlength="80" autocomplete="off" aria-label="${L('Нове бажання', 'New wish')}" placeholder="${L('Напр. масаж 15 хв', 'E.g. a 15-min massage')}" class="flex-1 min-w-0 p-2.5 rounded-xl border bg-white dark:bg-slate-900 text-base">
                <button type="submit" class="g-btn-sm" style="padding:0 14px;font-size:13px">${L('Додати', 'Add')}</button></form></section>
            <p class="text-xs text-slate-500 dark:text-slate-400">${L('Золоту скриньку дають обом за тиждень (пн–нд) без перевитрати лімітів і за досягнуту ціль.', 'You both get a golden box for a week (Mon–Sun) within limits and for a reached goal.')}${doneN ? L(' Виконано купонів: ' + doneN + '.', ' Coupons done: ' + doneN + '.') : ''}</p>`;
          const inp = box.querySelector('#bx-wish'); if (inp && typed) inp.value = typed; if (inp && focused) inp.focus();
        }

        function addWish(m) {
          const inp = m.querySelector('#bx-wish'), t = (inp && inp.value || '').trim().slice(0, 80), k = me();
          if (!t || !k) return;
          wishes().push({ id: uid('wi'), owner: k, text: t, gold: false });
          inp.value = '';
          saveToCloud(); renderLists(); renderStage();
          const n = modalEl() && modalEl().querySelector('#bx-wish'); if (n) n.focus();
        }

        function onClick(e) {
          const b = e.target.closest('[data-bx]'); if (!b) return;
          const a = b.dataset.bx, id = b.dataset.id;
          if (a === 'close') { closeEdit(); renderCard(); }
          else if (a === 'who') { try { localStorage.setItem('usbudget_push_owner', b.dataset.k); } catch (e2) {} renderStage(); renderLists(); renderCard(); }
          else if (a === 'done') { const c = coupons().find(x => x.id === id); if (c) { c.done = today(); saveToCloud(); renderLists(); renderCard(); } }
          else if (a === 'star') { const w = wishes().find(x => x.id === id); if (w) { w.gold = !w.gold; saveToCloud(); renderLists(); } }
          else if (a === 'del') { state.wishes = wishes().filter(x => x.id !== id); saveToCloud(); renderLists(); renderStage(); }
          else if (a === 'open') openOne();
          else if (a === 'play') play();
          else if (a === 'scratch') scratch();
          else if (a === 'next') { playing = false; renderStage(); renderLists(); renderCard(); }
        }

        // ---- Відкрити скриньку ----
        function openOne() {
          const k = me(), c = unopened(k)[0]; if (!c) return;
          const pool = wishes().filter(w => w.owner === other(k)), gold = c.kind === 'gold';
          const pref = pool.filter(w => !!w.gold === gold), from = pref.length ? pref : pool;
          if (!from.length) return;
          const w = from[Math.floor(Math.random() * from.length)];
          Object.assign(c, { text: w.text, from: w.owner, wid: w.id, star: !!w.gold, opened: today() });
          saveToCloud();
          const st = modalEl().querySelector('#bx-stage');
          playing = true;
          st.innerHTML = `<div class="g-box-stage text-center"><span class="g-box-big g-box-shake">${boxSvg(96, gold)}</span></div>`;
          setTimeout(() => {
            if (!modalEl()) return;
            st.innerHTML = `<div class="g-box-stage text-center space-y-2"><div class="g-box-prize${motion() ? ' g-box-pop' : ''}">
                <p class="text-xs text-slate-500 dark:text-slate-400">${L('Дарує ', 'From ') + esc(nameOf(w.owner))}</p>
                <p class="g-box-prize-t">${w.gold ? '★ ' : ''}${esc(w.text)}</p></div>
              <p class="text-sm text-slate-600 dark:text-slate-300">${L('Купон уже в «Мої купони».', 'The coupon is in “My coupons”.')}</p>
              <button type="button" data-bx="next" class="w-full py-3 rounded-xl bg-pink-500 text-white text-sm font-semibold">${L('Чудово', 'Great')}</button></div>`;
            if (window.usbConfetti) window.usbConfetti();
            renderLists(); renderCard();
          }, motion() ? 900 : 0);
        }

        // ---- Ігри ----
        function finish(win) {
          const st = modalEl() && modalEl().querySelector('#bx-stage'); if (!st) return;
          if (win) { grant(me(), 'day', 'd' + today()); saveToCloud(); }
          const s = day(), left = TRIES - s.n;
          st.innerHTML = `<div class="g-box-stage text-center space-y-2">${boxSvg(72, false)}
            <p class="font-semibold">${win ? L('Перемога! Скринька твоя.', 'You won! The box is yours.') : L('Не вийшло', 'Not this time')}</p>
            ${win ? '' : `<p class="text-sm text-slate-600 dark:text-slate-300">${left > 0 ? L('Лишилось спроб: ' + left, 'Tries left: ' + left) : L('Спроби скінчились — є скретч-картка.', 'No tries left — you get a scratch card.')}</p>`}
            <button type="button" data-bx="next" class="w-full py-3 rounded-xl bg-pink-500 text-white text-sm font-semibold">${win ? L('Відкрити', 'Open') : L('Далі', 'Next')}</button></div>`;
          if (win && window.usbConfetti) window.usbConfetti();
          renderCard();
        }
        function play() {
          const k = me(); if (!k || wonToday(k)) return;
          const s = day(); if (s.n >= TRIES) return;
          s.n++; saveDay(s); // спроба рахується одразу: закрити вікно посеред гри — теж спроба
          playing = true;
          const st = modalEl().querySelector('#bx-stage'), g = gameOfDay();
          st.innerHTML = `<div class="flex items-center gap-3 mb-2 text-sm"><b class="flex-1">${g.name()}</b><span id="bx-score" class="g-num"></span></div>
            <div class="g-box-time" aria-hidden="true"><span id="bx-time"></span></div>
            <div id="bx-game" class="g-box-game" role="application" aria-label="${esc(g.name())}"></div>`;
          const area = st.querySelector('#bx-game'), alive = () => area.isConnected;
          let over = false;
          const end = win => { if (over) return; over = true; setTimeout(() => { if (alive()) finish(win); }, win ? 250 : 400); };
          const hud = (score, frac) => { const sc = st.querySelector('#bx-score'), tm = st.querySelector('#bx-time'); if (sc) sc.textContent = score; if (tm) tm.style.width = Math.max(0, frac * 100) + '%'; };
          ({ memory, catch: catchGame, tap })[g.id](area, alive, end, hud);
        }

        function timer(sec, alive, onTick, onEnd) {
          const t0 = performance.now();
          const id = setInterval(() => {
            if (!alive()) { clearInterval(id); return; }
            const left = 1 - (performance.now() - t0) / (sec * 1000);
            onTick(left);
            if (left <= 0) { clearInterval(id); onEnd(); }
          }, 100);
          return () => clearInterval(id);
        }

        function memory(area, alive, end, hud) {
          const ic = ['gift', 'coins', 'gem', 'home', 'card', 'target'], deck = ic.concat(ic).map((n, i) => ({ n, i })).sort(() => Math.random() - 0.5);
          area.classList.add('g-box-mem');
          area.innerHTML = deck.map((c, i) => `<button type="button" class="g-box-tile" data-i="${i}" aria-label="${L('Картка', 'Card')} ${i + 1}"><span>${ICON(c.n, 26)}</span></button>`).join('');
          let open = [], found = 0, lock = false, done = false;
          hud('0/6', 1);
          const stop = timer(40, alive, left => hud(found + '/6', left), () => { if (!done) { done = true; end(false); } });
          area.addEventListener('click', e => {
            const t = e.target.closest('.g-box-tile'); if (!t || lock || done || t.classList.contains('is-open')) return;
            t.classList.add('is-open'); open.push(t);
            if (open.length < 2) return;
            const [a, b] = open; open = [];
            if (deck[a.dataset.i].n === deck[b.dataset.i].n) {
              a.classList.add('is-found'); b.classList.add('is-found'); found++;
              hud(found + '/6', null);
              if (found === 6) { done = true; stop(); end(true); }
            } else { lock = true; setTimeout(() => { a.classList.remove('is-open'); b.classList.remove('is-open'); lock = false; }, 650); }
          });
        }

        function catchGame(area, alive, end, hud) {
          const NEED = 15, P = 56, R = 30;
          area.classList.add('g-box-catch');
          area.innerHTML = '<div class="g-box-player" aria-hidden="true"></div>';
          const pl = area.firstChild, W = () => area.clientWidth, H = () => area.clientHeight;
          let x = (W() - P) / 2, score = 0, done = false, items = [], spawn = 0, t0 = performance.now(), last = t0;
          const place = () => { pl.style.transform = 'translateX(' + x + 'px)'; };
          const move = cx => { const r = area.getBoundingClientRect(); x = Math.max(0, Math.min(W() - P, cx - r.left - P / 2)); place(); };
          area.addEventListener('pointerdown', e => { move(e.clientX); try { area.setPointerCapture(e.pointerId); } catch (e2) {} });
          area.addEventListener('pointermove', e => move(e.clientX));
          area.tabIndex = 0;
          area.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') { x = Math.max(0, x - 28); place(); e.preventDefault(); } if (e.key === 'ArrowRight') { x = Math.min(W() - P, x + 28); place(); e.preventDefault(); } });
          place(); hud('0/' + NEED, 1);
          const stop = timer(20, alive, left => hud(score + '/' + NEED, left), () => { if (!done) { done = true; end(false); } });
          const frame = now => {
            if (!alive() || done) return;
            const dt = Math.min(0.05, (now - last) / 1000), el = (now - t0) / 1000; last = now;
            spawn -= dt;
            if (spawn <= 0) {
              spawn = 0.42;
              const rock = el > 1.5 && Math.random() < 0.2, d = document.createElement('div');
              d.className = rock ? 'g-box-rock' : 'g-box-coin';
              const it = { d, rock, x: Math.random() * (W() - R), y: -R, v: 150 + el * 5 + Math.random() * 40 };
              area.appendChild(d); items.push(it);
            }
            const top = H() - 8 - P + 12;
            items = items.filter(it => {
              it.y += it.v * dt;
              const cx = it.x + R / 2;
              if (it.y + R >= top && it.y < H() - 8 && cx > x - 4 && cx < x + P + 4) {
                it.d.remove();
                if (it.rock) { done = true; stop(); end(false); }
                else { score++; hud(score + '/' + NEED, null); if (score >= NEED) { done = true; stop(); end(true); } }
                return false;
              }
              if (it.y > H()) { it.d.remove(); return false; }
              it.d.style.transform = 'translate(' + it.x + 'px,' + it.y + 'px)';
              return true;
            });
            if (!done) requestAnimationFrame(frame);
          };
          requestAnimationFrame(frame);
        }

        function tap(area, alive, end, hud) {
          const NEED = 10, MISS = 3, S = 60;
          area.classList.add('g-box-tapa');
          let hits = 0, miss = 0, done = false, tm = null;
          const b = document.createElement('button');
          b.type = 'button'; b.className = 'g-box-target'; b.setAttribute('aria-label', L('Скринька', 'Box')); b.innerHTML = boxSvg(44);
          area.appendChild(b);
          const show = () => {
            if (!alive() || done) return;
            b.style.left = Math.random() * (area.clientWidth - S) + 'px'; b.style.top = Math.random() * (area.clientHeight - S) + 'px';
            b.style.visibility = 'visible';
            clearTimeout(tm);
            tm = setTimeout(() => {
              if (!alive() || done) return;
              miss++; hud(hits + '/' + NEED + ' · ' + L('пропуски', 'misses') + ' ' + miss + '/' + MISS, null);
              if (miss >= MISS) { done = true; b.style.visibility = 'hidden'; end(false); } else show();
            }, Math.max(650, 1150 - hits * 50));
          };
          b.addEventListener('pointerdown', e => {
            e.preventDefault(); if (done) return;
            hits++; hud(hits + '/' + NEED, (NEED - hits) / NEED);
            if (hits >= NEED) { done = true; clearTimeout(tm); b.style.visibility = 'hidden'; end(true); }
            else { b.style.visibility = 'hidden'; setTimeout(show, 180); }
          });
          b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); b.dispatchEvent(new Event('pointerdown')); } });
          hud('0/' + NEED, 1);
          setTimeout(show, 400);
        }

        // ---- Скретч-картка ----
        function scratch() {
          const k = me(), s = day(); if (!k || s.n < TRIES || s.sc === 'done' || wonToday(k)) return;
          if (!s.sc) { s.sc = Math.random() < 1 / 3 ? 'w' : 'l'; saveDay(s); }
          playing = true;
          const win = s.sc === 'w', st = modalEl().querySelector('#bx-stage'), Wd = 260, Ht = 150;
          st.innerHTML = `<div class="g-box-stage text-center space-y-2"><p class="text-sm font-semibold">${L('Стирай пальцем', 'Rub it off')}</p>
            <div class="g-box-scr" style="width:${Wd}px;height:${Ht}px"><div class="g-box-scr-under">${win ? boxSvg(56) + `<b>${L('Скринька!', 'A box!')}</b>` : `<b>${L('Порожньо', 'Empty')}</b><span class="text-xs">${L('Завтра пощастить', 'Better luck tomorrow')}</span>`}</div>
            <canvas width="${Wd}" height="${Ht}" aria-label="${L('Скретч-картка', 'Scratch card')}" role="img"></canvas></div>
            <button type="button" data-bx="reveal" class="text-xs font-semibold text-pink-600 min-h-[36px] px-2">${L('Відкрити одразу', 'Reveal now')}</button></div>`;
          const cv = st.querySelector('canvas'), cx = cv.getContext('2d');
          cx.fillStyle = '#C9C2D0'; cx.fillRect(0, 0, Wd, Ht);
          cx.fillStyle = '#8E8598'; cx.font = 'bold 16px Nunito, sans-serif'; cx.textAlign = 'center'; cx.fillText('★ ★ ★', Wd / 2, Ht / 2 + 6);
          cx.globalCompositeOperation = 'destination-out';
          let moves = 0, gone = false, down = false;
          const reveal = () => {
            if (gone) return; gone = true; cv.remove();
            const r = st.querySelector('[data-bx="reveal"]'); if (r) r.remove();
            const s2 = day(); s2.sc = 'done'; saveDay(s2);
            if (win) { grant(k, 'day', 'd' + today()); saveToCloud(); if (window.usbConfetti) window.usbConfetti(); }
            st.querySelector('.g-box-stage').insertAdjacentHTML('beforeend', `<button type="button" data-bx="next" class="w-full py-3 rounded-xl bg-pink-500 text-white text-sm font-semibold">${win ? L('Відкрити', 'Open') : L('Добре', 'OK')}</button>`);
            renderCard();
          };
          const cleared = () => { const d = cx.getImageData(0, 0, Wd, Ht).data; let n = 0, all = 0; for (let i = 3; i < d.length; i += 64) { all++; if (d[i] === 0) n++; } return n / all; };
          const rub = e => { const r = cv.getBoundingClientRect(); cx.beginPath(); cx.arc((e.clientX - r.left) * Wd / r.width, (e.clientY - r.top) * Ht / r.height, 20, 0, Math.PI * 2); cx.fill(); if (++moves % 6 === 0 && cleared() > 0.5) reveal(); };
          cv.addEventListener('pointerdown', e => { down = true; try { cv.setPointerCapture(e.pointerId); } catch (e2) {} rub(e); });
          cv.addEventListener('pointermove', e => { if (down) rub(e); });
          cv.addEventListener('pointerup', () => { down = false; });
          st.querySelector('[data-bx="reveal"]').addEventListener('click', e => { e.stopPropagation(); reveal(); });
        }

        // Перемальовування: картка на головній; відкрите вікно — лише списки (гру не чіпати)
        onRender(function () {
          try {
            renderCard();
            if (modalEl()) { renderLists(); if (!playing) renderStage(); }
          } catch (e) { console.warn('box:', e); }
        });
        try { renderCard(); } catch (e) { console.warn('box:', e); }
        window.openBox = openBox;
        window.__box = { grant, day, saveDay, gameOfDay, GAMES }; // для перевірок у перегляді
      })();
