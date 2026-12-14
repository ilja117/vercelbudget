      // v6.49: підказки після запису — схоже на дубль, дата далеко наперед чи давно, запис раніший за «Облік з», сума в 10+ разів більша
      // за звичну в категорії. Запис уже збережено: плашка лише підказує («Змінити» / «Видалити» з «Відмінити» / «Залишити»).
      // Стежить за новими id у записах, зроблених на цьому телефоні (обгортка saveToCloud лише читає state; що прийшло від
      // партнера — новий об'єкт state від fromRemote, знімок лише оновлюється). Імпорт і «Нові з картки» (bank), регулярні (paidOn), звірку (rc_) не перевіряє.
      // Перевірки — guardCheck у calc.js (тест tests/guard.test.mjs).
      (function () {
        const L = (uk, en) => window.USB_LANG === 'en' ? en : uk;
        const COLLS = { expenses: 'expense', personalExpenses: 'pexpense', personalIncomes: 'pincome', contributions: 'contribution' };
        let seen = null, timer = 0, ref = null;   // ref: дані з бази приходять новим об'єктом state (fromRemote) — тоді лише оновити знімок
        const quiet = new Set();   // уже показані — «Відмінити» після «Видалити» не підказує вдруге
        const snap = () => { const s = new Set(); Object.keys(COLLS).forEach(c => (state[c] || []).forEach(x => s.add(c + ':' + x.id))); return s; };
        const fmtD = iso => { try { return window.USB_LANG === 'en' ? parseLocalDate(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : fmtDay(iso) + (iso.slice(0, 4) !== getTodayString().slice(0, 4) ? ' ' + iso.slice(0, 4) : ''); } catch (e) { return iso; } };
        const money = n => Math.round(n).toLocaleString(APP_LOCALE) + '\u00a0' + getCurrency();

        function text(w) {
          const t = w.rec.title || w.rec.source || w.rec.category || '';
          switch (w.k) {
            case 'dup': return L('Схоже на дубль: ', 'Looks like a duplicate: ') + money(w.rec.amount) + (t ? ' «' + esc(t) + '»' : '') + L(' вже є ', ' already exists on ') + fmtD(w.other.date) + '.';
            case 'future': return L('Дата ', 'Date ') + fmtD(w.rec.date) + L(' — далеко наперед. До цього дня запис буде «ще не списано».', ' is far ahead. Until then it counts as “not charged yet”.');
            case 'old': return L('Дата ', 'Date ') + fmtD(w.rec.date) + L(' — давно. Точно не сьогодні?', ' is long ago. Not today?');
            case 'beforeStart': return L('Запис раніший за «Рахувати з дати» (', 'This record is before “Count from” (') + fmtD(w.start) + L(') — у картку, борг і залишки не піде.', ') — it won’t count in the card, debt or balances.');
            case 'big': return L('Сума в ', 'The amount is ') + w.x + L(' разів більша, ніж зазвичай у «', '× the usual for “') + esc(w.rec.category) + L('» (~', '” (~') + money(w.median) + L('). Зайвий нуль?', '). An extra zero?');
          }
          return '';
        }
        function bar() {
          let b = document.getElementById('g-guard');
          if (!b) {
            b = document.createElement('div');
            b.id = 'g-guard'; b.setAttribute('role', 'status'); b.setAttribute('aria-live', 'polite');
            b.className = 'fixed z-[61] rounded-2xl shadow-xl';
            b.addEventListener('mouseenter', () => clearTimeout(timer)); b.addEventListener('focusin', () => clearTimeout(timer));
            document.body.appendChild(b);
          }
          return b;
        }
        const hide = () => { const b = document.getElementById('g-guard'); if (b) b.style.display = 'none'; clearTimeout(timer); };
        function show(ws) {
          const w = ws[0], kind = COLLS[w.coll], b = bar();
          quiet.add(w.rec.id);
          b.innerHTML = `<p class="g-guard-t">${ws.map(text).join('<br>')}</p>
            <div class="g-guard-a"><button type="button" data-g="edit">${L('Змінити', 'Edit')}</button><button type="button" data-g="del">${L('Видалити', 'Delete')}</button><button type="button" data-g="ok">${L('Залишити', 'Keep')}</button></div>`;
          b.onclick = e => {
            const a = (e.target.closest('[data-g]') || {}).dataset; if (!a || !a.g) return;
            hide();
            if (a.g === 'edit') openEdit(kind, w.rec.id, w.rec.owner);
            if (a.g === 'del') {
              const before = clone(flattenState(state)), order = listOrder();
              state[w.coll] = (state[w.coll] || []).filter(x => x.id !== w.rec.id);
              const after = flattenState(state), touched = {};
              Object.keys(Object.assign({}, before, after)).forEach(k => { if (JSON.stringify(before[k]) !== JSON.stringify(after[k])) touched[k] = before[k]; });
              saveToCloud(); renderAll();
              showUndo(touched, L('Запис видалено', 'Record deleted'), order);
            }
          };
          b.style.display = 'block';
          clearTimeout(timer); timer = setTimeout(hide, 20000);
        }

        function check() {
          if (!seen || ref !== state) { ref = state; seen = snap(); return; }
          const fresh = [];
          Object.keys(COLLS).forEach(c => (state[c] || []).forEach(x => { if (!seen.has(c + ':' + x.id)) fresh.push({ coll: c, rec: x }); }));
          seen = snap();
          if (!fresh.length || fresh.length > 3) return;
          const newIds = new Set(fresh.map(f => f.rec.id));
          for (const f of fresh) {
            if (quiet.has(f.rec.id) || f.rec.bank || f.rec.paidOn || String(f.rec.id).indexOf('rc_') === 0 || String(f.rec.id).indexOf('pd_') === 0) continue;
            const ws = guardCheck(state, f.coll, f.rec, getTodayString(), newIds);
            if (ws.length) { setTimeout(() => show(ws.map(w => Object.assign({ coll: f.coll, rec: f.rec }, w))), 350); return; }
          }
        }
        const base = window.saveToCloud;
        if (typeof base === 'function') {
          window.saveToCloud = function () { const r = base.apply(this, arguments); try { check(); } catch (e) { console.warn('guard', e); } return r; };
        }
        onRender(function () { ref = state; seen = snap(); });
        window.__guard = { check, show, hide };
      })();
