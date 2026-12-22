/* UsBudget — доповнення #usbudget-tidy (v6.45.9, крок 6 розділення: перенесено з index.html як є; реєструється через onRender/onTab/onPersonal). */
    // v6.19: «Видалити» — лише у вікні «Редагувати» і з підтвердженням (раніше стирало одним дотиком у списку)
    (function () {
      const DEL = {
        income: id => deleteIncome(id),
        expense: id => deleteExpense(id),
        pincome: id => deletePersonal('personalIncomes', id),
        pexpense: id => deletePersonal('personalExpenses', id),
        contribution: id => deleteContribution(id),
        settlement: id => deleteSettlement(id),
        // v6.68: ціль видаляється у вікні «Редагувати» (раніше — маленький ✕ поруч з олівцем)
        goal: id => { const g = (state.goals || []).find(x => x.id === id); if (g && g.scope && g.scope !== 'shared') deletePersonalGoal(g.scope, id); else deleteGoal(id); }
      };
      const prevEdit = openEdit;
      openEdit = function (kind, id, owner) {
        prevEdit.apply(this, arguments);
        const m = document.getElementById('edit-modal'); if (!m || !DEL[kind]) return;
        const row = m.querySelector('#edit-cancel'); if (!row) return;
        const b = document.createElement('button');
        b.type = 'button'; b.id = 'edit-delete'; b.className = 'w-full py-3 rounded-xl text-sm font-semibold text-rose-600 min-h-[44px]'; b.textContent = 'Видалити запис';
        b.onclick = () => {
          if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Точно видалити? Натисніть ще раз'; b.classList.add('border', 'border-rose-300'); return; }
          closeEdit(); DEL[kind](id);
        };
        row.parentElement.after(b);
      };
      // Довгі списки: видно 5 останніх, решта — за кнопкою «Показати всі (N)» (стан тримається між перемальовуваннями)
      const CLIP_M = 5, clipOpen = {}; let CLIP = CLIP_M; // v6.22: на комп'ютері видно 20 рядків
      const CLIP_IDS = ['expenses-mobile-list', 'expenses-table-body'].concat(...['p1', 'p2'].map(k => ['exp-mob', 'exp-body', 'inc-mob', 'inc-body'].map(x => `pp-${k}-${x}`)));
      function clipLists() {
        CLIP = matchMedia('(min-width: 1024px)').matches ? 20 : CLIP_M;
        CLIP_IDS.forEach(id => {
          const el = document.getElementById(id); if (!el) return;
          const rows = [...el.children], open = !!clipOpen[id], extra = rows.length - CLIP;
          rows.forEach((r, i) => { r.style.display = !open && i >= CLIP ? 'none' : ''; });
          const anchor = el.tagName === 'TBODY' ? el.closest('table') : el;
          let b = document.getElementById('clip-' + id);
          if (extra <= 0) { if (b) b.remove(); return; }
          if (!b) {
            b = document.createElement('button'); b.type = 'button'; b.id = 'clip-' + id;
            // v6.78: список для телефона на ширшому екрані схований (sm:hidden) — його кнопка ховається разом із ним
            b.className = 'w-full mt-3 py-2.5 rounded-xl border text-sm font-semibold min-h-[44px]' + (el.classList.contains('sm:hidden') ? ' sm:hidden' : '');
            b.onclick = () => { clipOpen[id] = !clipOpen[id]; clipLists(); };
            anchor.after(b);
          }
          b.textContent = open ? 'Згорнути' : `Показати всі (${rows.length})`;
        });
      }
      matchMedia('(min-width: 1024px)').addEventListener('change', clipLists); // 5 чи 20 рядків — одразу після зміни ширини
      onRender(function () { try { clipLists(); } catch (e) {} });
      onPersonal(function () { try { clipLists(); } catch (e) {} });
      document.addEventListener('DOMContentLoaded', () => setTimeout(clipLists, 0));

      // Вибір місяця нічого не змінює в налаштуваннях — ховаємо його там; v6.76: і в «Боргах» та «Цілях» (борг і цілі — за весь час)
      onTab(function (t) {
        const bar = document.getElementById('period-btn-month'), box = bar && bar.closest('.rounded-2xl');
        if (box) box.style.display = t === 'settings' || t === 'settlement' || t === 'goals' ? 'none' : '';
      });
    })();
