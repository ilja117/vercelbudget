/* UsBudget — доповнення #usbudget-a11y (v6.45.9, крок 6 розділення: перенесено з index.html як є; реєструється через onRender/onTab/onPersonal). */
    // v6.29: вікна для клавіатури й програм читання екрана — роль, фокус усередину, Tab по колу, повернення фокусу, Esc
    (function () {
      const FOC = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
      const shown = el => el && !el.classList.contains('hidden') && getComputedStyle(el).display !== 'none';
      // Верхнє відкрите вікно: повідомлення (z-80) → форма (z-70) → панель fx (z-60)
      function top() {
        const bd = document.getElementById('modal-backdrop');
        if (shown(bd)) return document.getElementById('modal-box');
        const em = document.getElementById('edit-modal');
        if (em) return em.firstElementChild || em;
        const fo = document.getElementById('fx-ov');
        if (shown(fo)) return document.getElementById('fx-sheet');
        return null;
      }
      const items = box => Array.from(box.querySelectorAll(FOC)).filter(el => el.offsetParent !== null || el === document.activeElement);
      const back = [];
      let outside = null;
      document.addEventListener('focusin', e => { if (!e.target.closest('#edit-modal, #modal-box, #fx-sheet')) outside = e.target; });
      const touch = () => { try { return matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } };
      const typing = el => el.matches && el.matches('textarea, input:not([type="radio"]):not([type="checkbox"]):not([type="button"]):not([type="submit"]):not([type="hidden"])');
      function opened(box) {
        if (!box) return;
        const act = document.activeElement, prev = act && box.contains(act) ? outside : act; // v6.80: вікно могло вже забрати фокус собі
        if (prev && prev !== document.body && !box.contains(prev)) back.push(prev);
        setTimeout(() => {
          if (box.contains(document.activeElement)) return;
          // v6.53: на телефоні курсор у поле не ставимо — інакше на кожне вікно (і вкладку «+») вискакує клавіатура
          const first = touch() ? null : box.querySelector('input:not([type="hidden"]):not([type="radio"]), select, textarea') || box.querySelector('#modal-confirm-btn') || items(box)[0];
          if (first) first.focus({ preventScroll: true }); else { box.tabIndex = -1; box.focus({ preventScroll: true }); }
        }, 90);
      }
      function closed() {
        setTimeout(() => {
          if (top()) return;
          while (back.length) { const el = back.pop(); if (el.isConnected && el.getClientRects().length) { if (!(touch() && typing(el))) el.focus({ preventScroll: true }); break; } }
        }, 30);
      }
      function label(em) {
        const box = em.firstElementChild || em, h = box.querySelector('h3, h2');
        box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
        if (h) { if (!h.id) h.id = 'edit-modal-h'; box.setAttribute('aria-labelledby', h.id); }
      }
      // Видимий підпис без for= над полем — прив'язати до поля (одна пара підпис + поле в блоці)
      function linkLabels(root) {
        root.querySelectorAll('label:not([for])').forEach(l => {
          const box = l.parentElement;
          if (!box || l.querySelector('input, select, textarea') || box.querySelectorAll('label').length !== 1) return;
          const c = box.querySelector('input:not([type="hidden"]):not([type="radio"]):not([type="checkbox"]), select, textarea');
          if (c && c.id && !c.closest('label')) l.htmlFor = c.id;
        });
      }
      // Поле без жодної назви, але з підказкою всередині — назвати підказкою
      function nameByPlaceholder(root) {
        root.querySelectorAll('input[placeholder]:not([aria-label]):not([aria-labelledby]):not([title]), textarea[placeholder]:not([aria-label])').forEach(el => {
          if (!(el.labels && el.labels.length)) el.setAttribute('aria-label', el.getAttribute('placeholder'));
        });
      }
      const linkAll = () => { linkLabels(document); nameByPlaceholder(document); };
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', linkAll); else linkAll();
      let linkT = null;
      new MutationObserver(() => { clearTimeout(linkT); linkT = setTimeout(linkAll, 400); }).observe(document.body, { childList: true, subtree: true });
      new MutationObserver(ms => ms.forEach(m => {
        m.addedNodes.forEach(n => { if (n.id === 'edit-modal') { label(n); linkLabels(n); opened(n.firstElementChild || n); } });
        m.removedNodes.forEach(n => { if (n.id === 'edit-modal') closed(); });
      })).observe(document.body, { childList: true });
      const watch = (id, box) => {
        const el = document.getElementById(id);
        if (!el) return false;
        let was = shown(el);
        new MutationObserver(() => { const now = shown(el); if (now && !was) opened(document.getElementById(box)); else if (!now && was) closed(); was = now; }).observe(el, { attributes: true, attributeFilter: ['class'] });
        return true;
      };
      watch('modal-backdrop', 'modal-box');
      const fxWait = setInterval(() => { if (watch('fx-ov', 'fx-sheet')) clearInterval(fxWait); }, 1000);
      setTimeout(() => clearInterval(fxWait), 30000);
      // v6.57: вікно-аркуш знизу (телефон) закривається свайпом униз — коли воно прокручене до верху
      (function () {
        let box = null, y0 = 0, dy = 0, t0 = 0;
        const sheet = () => { const em = document.getElementById('edit-modal'); return !em || !touch() || innerWidth >= 640 || shown(document.getElementById('modal-backdrop')) ? null : em.firstElementChild; };
        // v6.79.1: палець на списку, що гортається всередині вікна («Імпорт з банку»), гортає його, а не тягне вікно
        const inner = (el, b) => { for (; el && el !== b; el = el.parentElement) if (el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY)) return true; return false; };
        document.addEventListener('touchstart', e => {
          const b = sheet(); box = null;
          if (!b || !b.contains(e.target) || b.scrollTop > 0 || e.touches.length > 1 || (e.target.closest && e.target.closest('input, textarea, select, .g-qtabs, [data-noswipe]')) || inner(e.target, b)) return;
          box = b; y0 = e.touches[0].clientY; dy = 0; t0 = Date.now();
        }, { passive: true });
        document.addEventListener('touchmove', e => {
          if (!box) return;
          dy = e.touches[0].clientY - y0;
          if (dy <= 0 || box.scrollTop > 0) { dy = 0; box.style.transform = ''; return; }
          box.style.animation = 'none'; box.style.transition = 'none'; box.style.transform = 'translateY(' + dy + 'px)'; // анімація появи з fill «both» перебила б transform
        }, { passive: true });
        document.addEventListener('touchend', () => {
          if (!box) return;
          const b = box, fast = dy > 40 && dy / Math.max(1, Date.now() - t0) > 0.5; box = null;
          b.style.transition = 'transform .22s cubic-bezier(.2,0,0,1)';
          if (dy > 110 || fast) { b.style.transform = 'translateY(100%)'; setTimeout(() => { if (typeof closeEdit === 'function') closeEdit(); }, 200); }
          else b.style.transform = '';
        }, { passive: true });
      })();
      // v6.57: клавіатура не перекриває вікно — аркуш піднімається над нею (iPhone; на Android це робить interactive-widget у viewport)
      (function () {
        const vv = window.visualViewport;
        if (!vv) return;
        const fit = () => {
          const kb = Math.max(0, Math.round(innerHeight - vv.height - vv.offsetTop));
          document.documentElement.style.setProperty('--g-kb', (kb > 80 ? kb : 0) + 'px');
          const el = document.activeElement, em = document.getElementById('edit-modal');
          if (kb > 80 && em && el && em.contains(el) && typing(el)) setTimeout(() => el.scrollIntoView({ block: 'nearest' }), 60);
        };
        vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit);
      })();
      document.addEventListener('keydown', e => {
        const box = top();
        if (!box) return;
        if (e.key === 'Escape' && box.id === 'modal-box') { e.stopImmediatePropagation(); closeModal(); return; }
        if (e.key !== 'Tab') return;
        const f = items(box);
        if (!f.length) { e.preventDefault(); return; }
        const i = f.indexOf(document.activeElement);
        if (e.shiftKey && (i <= 0)) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && (i === -1 || i === f.length - 1)) { e.preventDefault(); f[0].focus(); }
      }, true);
    })();
