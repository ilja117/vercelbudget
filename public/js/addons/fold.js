/* UsBudget — доповнення #usbudget-fold (v6.45.9, крок 6 розділення: перенесено з index.html як є; реєструється через onRender/onTab/onPersonal). */
    // v5.7: великі блоки з полями згортаються до заголовка; відкритий стан памʼятається на пристрої
    const FOLD_SKIP = /історія|за місяць|цього місяця|хто кому винен|мої доходи|мої витрати|баланс між|імпорт з банку|структура|^спільна картка|мова інтерфейсу|налаштування пари|history|this month|who owes whom|balance between|bank import|^shared card|language|couple and budget/i;
    function applyFolds() {
      const cards = [];
      document.querySelectorAll('section.tab-content > div').forEach(d => { if (d.classList.contains('grid')) cards.push(...d.children); else cards.push(d); });
      cards.filter(c => !c.dataset.fold).forEach(card => {
        const head = card.firstElementChild, title = head ? (head.textContent || '').replace(/\s+/g, ' ').trim() : '';
        if (!title || card.children.length < 2) return;
        const fields = card.querySelectorAll('input:not([type=hidden]),select,textarea').length;
        if (!(card.closest('#tab-settings') || card.querySelector('form') || fields >= 3) || FOLD_SKIP.test(title)) return;
        card.dataset.fold = '1'; card.classList.add('g-fold'); head.classList.add('g-fold-head');
        head.setAttribute('role', 'button'); head.tabIndex = 0;
        const k = 'usbudget_fold_' + (card.closest('section').id) + '_' + title.slice(0, 30);
        const set = o => { card.classList.toggle('g-fold-open', o); head.setAttribute('aria-expanded', String(o)); };
        let open = false; try { open = localStorage.getItem(k) === '1'; } catch (e) {}
        set(open);
        const toggle = e => {
          if (e.target !== head && e.target.closest('button,a,input,select,textarea,label')) return;
          const o = !card.classList.contains('g-fold-open'); foldTo(card, o, set);
          try { localStorage.setItem(k, o ? '1' : '0'); } catch (e2) {}
        };
        head.addEventListener('click', toggle);
        head.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(e); } });
      });
    }
    // Висота картки плавно тягнеться до нової, а вміст проявляється згори вниз з невеликою затримкою
    function foldTo(card, open, set) {
      const token = card._fold = (card._fold || 0) + 1;
      const done = () => { if (card._fold !== token) return; card.style.height = card.style.overflow = card.style.transition = ''; card.classList.remove('g-fold-anim-in', 'g-fold-anim-out'); };
      if (!motionOnV5()) { set(open); done(); return; }
      const from = card.getBoundingClientRect().height;
      set(!open ? false : true);
      const to = card.getBoundingClientRect().height;
      if (!open) set(true);
      [...card.children].forEach((el, i) => el.style.setProperty('--fi', Math.min(i, 6)));
      card.querySelectorAll(':scope > form > *').forEach((el, i) => el.style.setProperty('--fj', Math.min(i, 8)));
      card.style.overflow = 'hidden'; card.style.height = from + 'px';
      card.classList.toggle('g-fold-anim-in', open); card.classList.toggle('g-fold-anim-out', !open);
      void card.offsetHeight;
      card.style.transition = 'height ' + (open ? 380 : 260) + 'ms cubic-bezier(0.23,1,0.32,1)';
      card.style.height = to + 'px';
      setTimeout(() => { if (card._fold !== token) return; if (!open) set(false); done(); }, open ? 400 : 280);
    }
    let foldQueued = false;
    const queueFolds = () => { if (foldQueued) return; foldQueued = true; requestAnimationFrame(() => { foldQueued = false; applyFolds(); }); };
    window.addEventListener('DOMContentLoaded', () => {
      queueFolds();
      const root = document.getElementById('tab-dashboard') && document.getElementById('tab-dashboard').parentNode;
      if (root) new MutationObserver(queueFolds).observe(root, { childList: true, subtree: true });
    });
