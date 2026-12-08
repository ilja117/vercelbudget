/* UsBudget — доповнення #usbudget-desk (v6.45.9, крок 6 розділення: перенесено з index.html як є; реєструється через onRender/onTab/onPersonal). */
    // v6.22: бічна панель на комп'ютері, клавіша N — новий запис, клік по рядку таблиці — редагування
    (function () {
      const ITEMS = [['dashboard', 'home', 'Головна'], ['expenses', 'receipt', 'Витрати'], ['incomes', 'card', 'На картку'], ['settlement', 'scale', 'Борги'], ['fixed', 'repeat', 'Регулярні'], ['goals', 'target', 'Цілі'], ['analytics', 'chart', 'Аналітика']];
      const btn = (t, ic, label) => `<button type="button" class="g-side-a" data-side="${t}" onclick="switchTab('${t}')">${ic}<span>${esc(label)}</span></button>`;
      const dot = (c, n) => `<span class="g-side-dot" style="background:${esc(c)}" aria-hidden="true">${esc((n || '?').charAt(0).toUpperCase())}</span>`;
      function build() {
        let el = document.getElementById('g-side');
        if (!el) { el = document.createElement('nav'); el.id = 'g-side'; el.setAttribute('aria-label', 'Розділи'); document.body.prepend(el); }
        const logo = document.getElementById('app-logo');
        el.innerHTML = `<div class="g-side-brand"><span class="g-side-logo" aria-hidden="true">${logo ? logo.innerHTML : ''}</span>UsBudget</div>
          <button type="button" class="g-side-add" onclick="openQuickAdd()" title="Клавіша N"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg><span>Додати запис</span><kbd aria-hidden="true">N</kbd></button>
          ${ITEMS.map(([t, ic, l]) => btn(t, ICON(ic, 20), l)).join('')}
          <div class="g-side-cap">Особисте</div>
          ${btn('p1', dot(getPartner1Color(), getPartner1Name()), getPartner1Name())}
          ${btn('p2', dot(getPartner2Color(), getPartner2Name()), getPartner2Name())}
          <div class="g-side-bottom">${btn('settings', ICON('settings', 20), 'Налаштування')}</div>`;
        mark();
      }
      function mark() {
        const cur = typeof activeTabId !== 'undefined' ? activeTabId : 'dashboard';
        document.querySelectorAll('#g-side [data-side]').forEach(b => { if (b.dataset.side === cur) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
      }
      // Рядки таблиць: клік будь-де по рядку відкриває редагування (кнопка «Редагувати» лишається)
      function rows() {
        document.querySelectorAll('tbody tr').forEach(tr => { if (tr.querySelector('button[onclick^="openEdit"]')) tr.classList.add('g-row-edit'); });
      }
      document.addEventListener('click', e => {
        const tr = e.target.closest && e.target.closest('tr.g-row-edit');
        if (!tr || e.target.closest('button, a, input, select, label') || !matchMedia('(min-width: 1024px)').matches) return;
        const b = tr.querySelector('button[onclick^="openEdit"]'); if (b) b.click();
      });
      // N (і «т» в українській розкладці — та сама клавіша) — новий запис
      document.addEventListener('keydown', e => {
        if (e.code !== 'KeyN' || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
        const a = document.activeElement;
        if (a && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) return;
        if ([...document.querySelectorAll('[aria-modal="true"], .fixed.inset-0')].some(d => d.offsetWidth > 0 && getComputedStyle(d).pointerEvents !== 'none')) return; // відкрите вікно
        e.preventDefault(); openQuickAdd();
        setTimeout(() => { const f = document.querySelector('#edit-modal button'); if (f) f.focus(); }, 60); // далі — Tab/Enter
      });
      onTab(function () { try { mark(); } catch (e) {} });
      onRender(function () { try { build(); rows(); } catch (e) {} });
      onPersonal(function () { try { rows(); } catch (e) {} });
      document.addEventListener('DOMContentLoaded', () => setTimeout(() => { try { build(); rows(); } catch (e) {} }, 0));
    })();
