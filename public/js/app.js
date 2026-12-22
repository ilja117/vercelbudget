/* UsBudget — застосунок: індикатор синхронізації (v4.3.1), іконки-аватари, анімації, стиль графіків (v4.3.2), застосунок на телефоні й сповіщення (VAPID_PUBLIC, v4.4), картка в налаштуваннях, швидка витрата, старт на DOMContentLoaded (installUndo, initAuthGate…).
   v6.46.1 (пункт 8): цілий вбудований <script> з index.html перенесено як є на те саме місце — порядок і поведінка ті самі. */
// ===== v4.3.1: правки вигляду з телефона =====
    // Індикатор синхронізації: короткий статус, а не «перемикач»
    function updateSyncBadge(isOk) {
      const el = document.getElementById('sync-status');
      if (!el) return;
      el.className = 'g-sync';
      el.title = isOk ? 'Дані синхронізовано' : 'Немає зв’язку з базою, зміни збережено на пристрої';
      el.innerHTML = `<i style="background:${isOk ? '#22C55E' : '#F43F5E'}"></i><span>${isOk ? 'Онлайн' : 'Офлайн'}</span>`;
    }

// ===== v4.3.2: іконки-аватари, анімації Material, стиль графіків =====
    const AVATAR_ICONS = {
      flower: ['Квітка', '<circle cx="12" cy="12" r="2.4"/><path d="M12 9.6a3 3 0 1 1 0-6 3 3 0 1 1 0 6zM12 14.4a3 3 0 1 0 0 6 3 3 0 1 0 0-6zM9.6 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0zM14.4 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0z"/>'],
      star: ['Зірка', '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>'],
      sun: ['Сонце', '<circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>'],
      moon: ['Місяць', '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>'],
      leaf: ['Листок', '<path d="M5 19C5 10 11 5 20 4c-1 9-6 15-15 15z"/><path d="M5 19l8.5-8.5"/>'],
      heart: ['Серце', '<path d="M12 20s-7-4.4-9-9a4.8 4.8 0 0 1 9-3 4.8 4.8 0 0 1 9 3c-2 4.6-9 9-9 9z"/>'],
      bolt: ['Блискавка', '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>'],
      wave: ['Хвиля', '<path d="M2 10c2.5-3 5-3 7.5 0s5 3 7.5 0 3.5-2 5-1M2 16c2.5-3 5-3 7.5 0s5 3 7.5 0 3.5-2 5-1"/>'],
      mountain: ['Гори', '<path d="M3 20l6.5-11 4 6.5L16 12l5 8z"/>'],
      coffee: ['Кава', '<path d="M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16M8 3.5v2.5M12 3.5v2.5"/>'],
      cat: ['Кіт', '<path d="M5 20v-9L4 4l5 3h6l5-3-1 7v9z"/><path d="M9 13v.5M15 13v.5M10.5 16.5h3"/>'],
      music: ['Музика', '<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>'],
      sprout: ['Паросток', '<path d="M12 21V11M12 11c0-4 3-6 7-6 0 4-3 6-7 6zM12 14c0-3-2.5-5-6-5 0 3.5 2.5 5 6 5zM8 21h8"/>']
    };
    const LEGACY_AVATAR = { '🌸': 'flower', '🌺': 'flower', '🌷': 'flower', '🌼': 'flower', '🌟': 'star', '⭐': 'star', '✨': 'star', '☀️': 'sun', '🌞': 'sun', '🌙': 'moon',
      '🍃': 'leaf', '🍀': 'leaf', '🌿': 'sprout', '🌱': 'sprout', '❤️': 'heart', '💖': 'heart', '💕': 'heart', '⚡': 'bolt', '🌊': 'wave', '🏔️': 'mountain', '⛰️': 'mountain',
      '☕': 'coffee', '🐱': 'cat', '🐈': 'cat', '😺': 'cat', '🎵': 'music', '🎸': 'music', '🎧': 'music' };
    function avatarSvg(key, size) { const a = AVATAR_ICONS[key]; return a ? `<svg class="g-ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${a[1]}</svg>` : ''; }
    function avatarKeyOf(k) {
      const v = k === 'p1' ? state.settings.partner1Avatar : state.settings.partner2Avatar;
      return AVATAR_ICONS[v] ? v : (LEGACY_AVATAR[v] || 'initial');
    }
    const initialOf = k => ((nameOf(k) || '?').trim().charAt(0) || '?').toUpperCase();
    function avatarBadge(key, color, letter, size) {
      size = size || 24;
      const inner = key !== 'initial' && AVATAR_ICONS[key] ? avatarSvg(key, Math.round(size * 0.6)) : esc(letter);
      return `<span class="g-mono" style="width:${size}px;height:${size}px;font-size:${Math.max(12, Math.round(size * 0.46))}px;background:${color};color:${onColor(color)}">${inner}</span>`;
    }
    function avatarInner(k, size) { const key = avatarKeyOf(k); return key !== 'initial' && AVATAR_ICONS[key] ? avatarSvg(key, size) : esc(initialOf(k)); }
    // Емодзі-аватари більше ніде не виводяться: позначка партнера — ініціал або іконка
    function getPartner1Avatar() { return ''; }
    function getPartner2Avatar() { return ''; }
    function mono(k) { return avatarBadge(avatarKeyOf(k), partnerColor(k), initialOf(k), 24); }
    function setupAvatarToggle() { const el = document.getElementById('avatar-mode'); if (el) el.closest('div').remove(); }

    function setupAvatarSelects() {
      ['p1', 'p2'].forEach(k => {
        const sel = document.getElementById(`settings-${k}-avatar`);
        if (!sel || sel.dataset.gAv) return;
        sel.innerHTML = '<option value="initial">Ініціал імені</option>' + Object.keys(AVATAR_ICONS).map(key => `<option value="${key}">${AVATAR_ICONS[key][0]}</option>`).join('');
        sel.dataset.gAv = '1';
        ['name', 'color'].forEach(f => { const el = document.getElementById(`settings-${k}-${f}`); if (el) el.addEventListener('input', updateSettingsPreviews); });
      });
    }
    // v6.40: перемикач «Олена | Тарас», аватари й кольори кружечками, збереження без кнопки
    let ppCur = 'p1';
    function setupPartnerPicker() {
      const form = document.getElementById('settings-partners-form');
      if (!form || form.dataset.pp) return;
      form.dataset.pp = '1';
      const grid = form.firstElementChild, blocks = { p1: grid.children[0], p2: grid.children[1] };
      grid.insertAdjacentHTML('beforebegin', '<div class="flex items-center gap-3"><div class="g-seg" role="tablist" id="pp-seg"><button type="button" role="tab" data-pp="p1"></button><button type="button" role="tab" data-pp="p2"></button></div><span id="pp-saved" class="text-xs font-semibold text-emerald-600" style="opacity:0;transition:opacity .3s" aria-live="polite"></span></div>');
      const colors = [...document.querySelectorAll('#g-partner-colors option')].map(o => o.value);
      ['p1', 'p2'].forEach(k => {
        const b = blocks[k]; b.classList.add('g-pp-block');
        const sel = document.getElementById(`settings-${k}-avatar`), col = document.getElementById(`settings-${k}-color`);
        sel.style.display = 'none'; sel.insertAdjacentHTML('afterend', `<div class="g-pick" id="pp-${k}-av" role="radiogroup" aria-label="Аватар"></div>`);
        col.classList.add('g-color-native'); col.insertAdjacentHTML('beforebegin', `<div class="g-pick" id="pp-${k}-col" role="radiogroup" aria-label="Колір">${colors.map(c => `<button type="button" class="g-sw" data-col="${c}" style="background:${c}" aria-label="${c}"></button>`).join('')}<button type="button" class="g-sw g-sw-other" data-col-other aria-label="Інший колір">+</button></div>`);
        col.addEventListener('change', () => savePartnerSettings(null, true));
        ['name', 'bday'].forEach(f => { const el = document.getElementById(`settings-${k}-${f}`); if (el) el.addEventListener('change', () => savePartnerSettings(null, true)); });
        b.addEventListener('click', ev => {
          const av = ev.target.closest('[data-av]'), sw = ev.target.closest('[data-col]'), other = ev.target.closest('[data-col-other]');
          if (av) { sel.value = av.dataset.av; updateSettingsPreviews(); savePartnerSettings(null, true); }
          else if (sw) { col.value = sw.dataset.col; updateSettingsPreviews(); savePartnerSettings(null, true); }
          else if (other) { try { col.showPicker ? col.showPicker() : col.click(); } catch (e) { col.click(); } }
        });
      });
      const ann = document.getElementById('settings-anniversary'); if (ann) ann.addEventListener('change', () => savePartnerSettings(null, true));
      const sub = form.querySelector('button[type=submit]'); if (sub) sub.closest('div').style.display = 'none';
      document.getElementById('pp-seg').addEventListener('click', ev => { const t = ev.target.closest('[data-pp]'); if (t) { ppCur = t.dataset.pp; updateSettingsPreviews(); } });
      updateSettingsPreviews();
    }
    function refreshPartnerPicker() {
      const seg = document.getElementById('pp-seg'); if (!seg) return;
      const v = id => (document.getElementById(id) || {}).value;
      seg.querySelectorAll('[data-pp]').forEach(b => { const k = b.dataset.pp, on = k === ppCur; b.textContent = (v(`settings-${k}-name`) || nameOf(k)).trim() || nameOf(k); b.setAttribute('aria-selected', String(on)); b.classList.toggle('is-on', on); });
      ['p1', 'p2'].forEach(k => {
        const blk = document.getElementById(`settings-${k}-name`).closest('.g-pp-block'); if (blk) blk.style.display = k === ppCur ? '' : 'none';
        const cur = v(`settings-${k}-avatar`) || avatarKeyOf(k), color = v(`settings-${k}-color`) || partnerColor(k), letter = ((v(`settings-${k}-name`) || nameOf(k) || '?').trim().charAt(0) || '?').toUpperCase();
        const av = document.getElementById(`pp-${k}-av`);
        if (av) av.innerHTML = ['initial'].concat(Object.keys(AVATAR_ICONS)).map(key => `<button type="button" class="g-av-opt${key === cur ? ' is-on' : ''}" data-av="${key}" role="radio" aria-checked="${key === cur}" aria-label="${key === 'initial' ? 'Ініціал імені' : AVATAR_ICONS[key][0]}">${avatarBadge(key, color, letter, 36)}</button>`).join('');
        const cl = document.getElementById(`pp-${k}-col`);
        if (cl) { let hit = false; cl.querySelectorAll('[data-col]').forEach(b => { const on = b.dataset.col.toLowerCase() === String(color).toLowerCase(); hit = hit || on; b.classList.toggle('is-on', on); b.setAttribute('aria-checked', String(on)); });
          const o = cl.querySelector('[data-col-other]'); o.classList.toggle('is-on', !hit); o.style.background = hit ? '' : color; o.style.color = hit ? '' : onColor(color); }
      });
    }
    function updateSettingsPreviews() {
      ['p1', 'p2'].forEach(k => {
        const v = id => (document.getElementById(id) || {}).value;
        const key = v(`settings-${k}-avatar`) || avatarKeyOf(k), color = v(`settings-${k}-color`) || partnerColor(k);
        const name = (v(`settings-${k}-name`) || nameOf(k) || '?').trim(), letter = (name.charAt(0) || '?').toUpperCase();
        const big = document.getElementById(`${k}-card-avatar`);
        if (big) big.innerHTML = avatarBadge(key, color, letter, 44);
        const pv = document.getElementById(`preview-${k}`);
        if (pv) pv.innerHTML = `<span class="inline-flex items-center gap-2">${avatarBadge(key, color, letter, 24)}${esc(name)}</span>`;
      });
      refreshPartnerPicker();
    }
    const populateSettingsFormV431 = populateSettingsForm;
    populateSettingsForm = function () {
      populateSettingsFormV431();
      ['p1', 'p2'].forEach(k => { const sel = document.getElementById(`settings-${k}-avatar`); if (sel && document.activeElement !== sel) sel.value = avatarKeyOf(k); });
      updateSettingsPreviews();
    };

    // --- анімації в дусі Material: вмикаються на цьому пристрої ---
    const MOTION_KEY = 'usbudget_motion';
    function motionOn() {
      try { const v = localStorage.getItem(MOTION_KEY); if (v) return v === 'on'; } catch (e) {}
      return !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }
    function applyMotion() { document.documentElement.classList.toggle('g-motion', motionOn()); }
    function ripple(e) {
      if (!document.documentElement.classList.contains('g-motion')) return;
      const el = e.target && e.target.closest && e.target.closest('button, .tab-btn, .mobile-tab-btn');
      if (!el || el.disabled) return;
      const r = el.getBoundingClientRect(), size = Math.max(r.width, r.height) * 2.2;
      if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
      el.style.overflow = 'hidden';
      const s = document.createElement('span');
      s.className = 'g-ripple';
      s.style.width = s.style.height = size + 'px';
      s.style.left = ((e.clientX || r.left + r.width / 2) - r.left - size / 2) + 'px';
      s.style.top = ((e.clientY || r.top + r.height / 2) - r.top - size / 2) + 'px';
      el.appendChild(s);
      setTimeout(() => s.remove(), 650);
    }
    function setupMotion() {
      applyMotion();
      const picker = document.getElementById('theme-picker');
      if (picker && !document.getElementById('motion-toggle')) {
        picker.insertAdjacentHTML('afterend', `
          <div class="flex items-center justify-between gap-4 pt-4">
            <div><div class="text-sm font-semibold">Анімації</div><div class="text-xs text-slate-500">Плавні переходи, хвиля при натисканні, анімовані графіки й числа</div></div>
            <label class="g-switch"><input type="checkbox" id="motion-toggle" aria-label="Анімації"><span></span></label>
          </div>`);
        const cb = document.getElementById('motion-toggle');
        cb.checked = motionOn();
        cb.onchange = () => { try { localStorage.setItem(MOTION_KEY, cb.checked ? 'on' : 'off'); } catch (e) {} applyMotion(); renderAll(); };
        // v6.40: темний режим тут же (раніше — лише значок у шапці); стан синхронно з шапкою
        cb.closest('.flex').insertAdjacentHTML('beforebegin', `<div class="flex items-center justify-between gap-4 pt-4"><div class="text-sm font-semibold">Темний режим</div><label class="g-switch"><input type="checkbox" id="dark-toggle" aria-label="Темний режим"><span></span></label></div>`);
        const dk = document.getElementById('dark-toggle'), html = document.documentElement, sync = () => { dk.checked = html.classList.contains('dark'); };
        sync(); dk.onchange = () => { if (dk.checked !== html.classList.contains('dark')) toggleDarkMode(); };
        new MutationObserver(sync).observe(html, { attributes: true, attributeFilter: ['class'] });
      }
      if (!window.__gRipple) { document.addEventListener('pointerdown', ripple, { passive: true }); window.__gRipple = true; }
    }

    // --- графіки у стилі застосунку: шрифти, кольори, підказки ---
    function chartTokens() {
      const cs = getComputedStyle(document.documentElement), g = (n, d) => (cs.getPropertyValue(n) || '').trim() || d;
      return { muted: g('--g-muted', '#5B5B55'), line: g('--g-line', '#E3E1D9'), card: g('--g-card', '#FFFFFF'), pop: g('--g-pop', '#D4F25C') };
    }
    function themeChartConfig(cfg) {
      const t = chartTokens(), o = cfg.options = cfg.options || {}, pl = o.plugins = o.plugins || {};
      const font = (size, weight, family) => ({ family: family || "'Nunito', system-ui, sans-serif", size, weight });
      const round = cfg.type === 'doughnut' || cfg.type === 'pie';
      pl.legend = Object.assign({}, pl.legend);
      pl.legend.labels = Object.assign({}, pl.legend.labels, { color: t.muted, font: font(12, '600'), usePointStyle: true, pointStyle: 'circle', boxWidth: 8, boxHeight: 8, padding: 14 });
      const userCb = (pl.tooltip && pl.tooltip.callbacks) || {};
      pl.tooltip = Object.assign({}, pl.tooltip, {
        backgroundColor: t.pop, titleColor: '#111111', bodyColor: '#111111', titleFont: font(12, '700', "'Rubik', sans-serif"), bodyFont: font(13, '600'),
        padding: 12, cornerRadius: 14, caretSize: 6, displayColors: true, usePointStyle: true, boxPadding: 6, borderWidth: 0,
        callbacks: Object.assign({ label: ctx => { const v = typeof ctx.parsed === 'number' ? ctx.parsed : (ctx.parsed && ctx.parsed.y); return ' ' + (round ? ctx.label : (ctx.dataset.label || ctx.label || '')) + ': ' + fmtMoney(v || 0); } }, userCb)
      });
      Object.keys(o.scales || {}).forEach(k => {
        const sc = o.scales[k];
        sc.ticks = Object.assign({}, sc.ticks, { color: t.muted, font: font(11, '500') });
        sc.grid = Object.assign({}, sc.grid, { color: t.line });
        sc.border = { display: false };
      });
      ((cfg.data && cfg.data.datasets) || []).forEach(ds => {
        const type = ds.type || cfg.type;
        if (type === 'doughnut' || type === 'pie') { ds.borderColor = t.card; ds.borderWidth = 3; ds.hoverOffset = 8; o.cutout = o.cutout || '64%'; }
        if (type === 'bar') { ds.borderRadius = ds.borderRadius || 10; ds.borderSkipped = false; ds.maxBarThickness = 64; }
        if (type === 'line') { ds.borderWidth = 3; ds.pointRadius = 3; ds.pointHoverRadius = 6; ds.pointBackgroundColor = ds.borderColor; }
      });
      o.animation = document.documentElement.classList.contains('g-motion') ? Object.assign({ duration: 650, easing: 'easeOutQuart' }, o.animation) : false;
      return cfg;
    }
    window.installChartTheme = function installChartTheme() {
      if (!window.Chart || window.Chart.__gThemed) return;
      const Orig = window.Chart;
      try { Orig.defaults.font.family = "'Nunito', system-ui, sans-serif"; } catch (e) {}
      window.Chart = new Proxy(Orig, { construct(T, args) { try { if (args[1]) themeChartConfig(args[1]); } catch (e) {} return Reflect.construct(T, args); } });
      try { Orig.__gThemed = true; } catch (e) {}
    };
    installChartTheme();

// ===== v4.4: застосунок на телефоні, сповіщення, швидка витрата =====
    const VAPID_PUBLIC = 'BKfbqv_fSHF9c564TnrmloeYtLJf7Cp4W9BKo2CP0G1Wo_SPqVlj3zWFi_lIBoDul1cBEI2VLYid2D-Ok4b540k';
    const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isStandalone = () => (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
    const isSecure = () => location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    let installPrompt = null;
    window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; renderAppCard(); });
    window.addEventListener('appinstalled', () => { installPrompt = null; renderAppCard(); });
    if ('serviceWorker' in navigator && isSecure()) {
      // v6.57: нова версія вже завантажена (sw.js бере керування одразу) — пропонуємо оновити сторінку
      const hadSw = !!navigator.serviceWorker.controller;
      navigator.serviceWorker.register('sw.js').then(reg => {
        document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
      }).catch(() => {});
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadSw) showUpdateToast(); });
    }
    function showUpdateToast() {
      if (document.getElementById('upd-toast')) return;
      const t = document.createElement('div');
      t.id = 'upd-toast'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite');
      t.className = 'fixed z-[60] flex items-center gap-3 px-4 py-3 rounded-2xl bg-slate-900 text-white text-sm shadow-xl';
      t.style.cssText = 'left:0;right:0;margin:0 auto;width:max-content;max-width:calc(100vw - 32px);top:calc(env(safe-area-inset-top, 0px) + 12px)';
      t.innerHTML = '<span>Доступна нова версія</span><button type="button" class="font-semibold underline underline-offset-2 min-h-[44px] px-1">Оновити</button><button type="button" class="min-h-[44px] min-w-[44px] text-lg leading-none" aria-label="Пізніше">×</button>';
      t.children[1].onclick = () => location.reload();
      t.children[2].onclick = () => t.remove();
      document.body.appendChild(t);
    }

    function urlB64ToUint8Array(b64) {
      const pad = '='.repeat((4 - b64.length % 4) % 4), raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
      return Uint8Array.from(raw, c => c.charCodeAt(0));
    }
    function subKey(endpoint) { let h = 5381; for (let i = 0; i < endpoint.length; i++) h = ((h << 5) + h + endpoint.charCodeAt(i)) >>> 0; return 'd' + h.toString(16) + endpoint.length.toString(16); }
    const pushOwner = () => { try { return localStorage.getItem('usbudget_push_owner') || 'p1'; } catch (e) { return 'p1'; } };

    // --- картка в налаштуваннях ---
    function setupAppCard() {
      const picker = document.getElementById('theme-picker'), themeCard = picker && picker.closest('.rounded-2xl');
      if (!themeCard || document.getElementById('app-card')) return;
      themeCard.insertAdjacentHTML('afterend', `
        <div id="app-card" class="bg-white dark:bg-slate-800/80 p-4 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-700/60 space-y-4">
          <div><h3 class="flex items-center gap-2">${ICON('home', 18)} Застосунок і сповіщення</h3>
          <p class="text-xs text-slate-500 mt-1">Встановіть UsBudget на головний екран і отримуйте нагадування про платежі.</p></div>
          <div id="app-install" class="space-y-2"></div>
          <div id="app-push" class="space-y-2 pt-3 border-t"></div>
        </div>`);
      renderAppCard();
    }

    async function renderAppCard() {
      const inst = document.getElementById('app-install'), pu = document.getElementById('app-push');
      if (!inst || !pu) return;
      const row = (icon, text, extra) => `<div class="flex items-start gap-2.5 text-sm">${ICON(icon, 18)}<div class="flex-1">${text}</div></div>${extra || ''}`;
      const btn = (fn, label, primary) => `<button type="button" onclick="${fn}" class="${primary ? 'bg-pink-500 text-white' : 'border'} px-4 py-2.5 rounded-xl text-sm font-semibold min-h-[44px]">${label}</button>`;
      if (!isSecure()) inst.innerHTML = row('alert', 'Сайт відкрито як файл. Щоб встановити застосунок і отримувати сповіщення, відкрийте його за адресою сайту на Vercel (https://…) у Safari на iPhone або Chrome на Android.');
      else if (isStandalone()) inst.innerHTML = row('check', '<b>Застосунок встановлено.</b> Відкривайте його з головного екрана.');
      else if (installPrompt) inst.innerHTML = row('export', 'UsBudget можна встановити як застосунок: з іконкою, на весь екран, з роботою без інтернету.', `<div>${btn('installApp()', 'Встановити застосунок', true)}</div>`);
      else if (isIOS()) inst.innerHTML = row('export', 'На iPhone: у Safari натисніть <b>«Поділитися»</b> (квадрат зі стрілкою) → <b>«На початковий екран»</b> → «Додати». Потім відкривайте UsBudget з іконки.');
      else inst.innerHTML = row('export', 'У меню браузера виберіть <b>«Встановити застосунок»</b> або <b>«Додати на головний екран»</b>.');

      const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
      if (!isSecure() || !supported) { pu.innerHTML = row('clock', 'Сповіщення стануть доступні у встановленому застосунку, відкритому з https-адреси.'); return; }
      if (isIOS() && !isStandalone()) { pu.innerHTML = row('clock', 'На iPhone сповіщення працюють лише у встановленому застосунку. Спершу додайте його на початковий екран.'); return; }
      if (Notification.permission === 'denied') { pu.innerHTML = row('alert', 'Сповіщення заборонено в налаштуваннях телефона або браузера для цього сайту. Дозвольте їх там і поверніться сюди.'); return; }
      let sub = null;
      try { const reg = await navigator.serviceWorker.ready; sub = await reg.pushManager.getSubscription(); } catch (e) {}
      const owner = pushOwner();
      if (sub) {
        pu.innerHTML = row('check', `<b>Нагадування увімкнено</b> на цьому пристрої для ${esc(nameOf(owner))}: спільні платежі та особисті ${esc(nameOf(owner))}, щоранку о 8–9 годині.`,
          `<div class="flex flex-wrap gap-2">${btn('sendTestPush()', 'Надіслати тестове')}${btn('disablePush()', 'Вимкнути')}</div>
          <div class="flex flex-wrap items-center gap-2"><label for="push-partner" class="text-sm">Витрати партнера (${esc(nameOf(owner === 'p1' ? 'p2' : 'p1'))}):</label>
            <select id="push-partner" class="p-2.5 rounded-xl border text-sm"><option value="">Не сповіщати</option><option value="0">Усі</option>${[500, 1000, 2000].map(v => `<option value="${v}">Від ${fmtMoney(v)}</option>`).join('')}</select></div>
          <div class="flex flex-wrap items-center gap-2"><label for="push-limits" class="text-sm">Ліміти:</label>
            <select id="push-limits" class="p-2.5 rounded-xl border text-sm"><option value="on">Попереджати при 80% і понад ліміт</option><option value="off">Не попереджати</option></select></div>
          <div class="flex flex-wrap items-center gap-2"><label for="push-moves" class="text-sm">Перекидання лімітів:</label>
            <select id="push-moves" class="p-2.5 rounded-xl border text-sm"><option value="on">Сповіщати, коли партнер перекидає</option><option value="off">Не сповіщати</option></select></div>`);
        const ps = document.getElementById('push-partner');
        if (ps) {
          try { ps.value = localStorage.getItem('usbudget_partner_min') || ''; } catch (e) {}
          ps.onchange = async () => {
            try { localStorage.setItem('usbudget_partner_min', ps.value); } catch (e) {}
            try { if (db) await db.ref('push_subs/' + subKey(sub.endpoint) + '/partnerMin').set(ps.value === '' ? null : Number(ps.value)); }
            catch (e) { showModal('Не вдалося зберегти', 'Перевірте інтернет і спробуйте ще раз.'); }
          };
        }
        // v6.63: попередження про ліміти категорій (push_subs/<key>/limits: false — вимкнено; без значення — увімкнено)
        const pl = document.getElementById('push-limits');
        if (pl) {
          try { pl.value = localStorage.getItem('usbudget_limit_alerts') === 'off' ? 'off' : 'on'; } catch (e) {}
          pl.onchange = async () => {
            try { localStorage.setItem('usbudget_limit_alerts', pl.value); } catch (e) {}
            try { if (db) await db.ref('push_subs/' + subKey(sub.endpoint) + '/limits').set(pl.value === 'off' ? false : null); }
            catch (e) { showModal('Не вдалося зберегти', 'Перевірте інтернет і спробуйте ще раз.'); }
          };
        }
        // v6.71: сповіщення, коли партнер перекидає спільний ліміт (push_subs/<key>/moves: false — вимкнено)
        const pm = document.getElementById('push-moves');
        if (pm) {
          try { pm.value = localStorage.getItem('usbudget_move_alerts') === 'off' ? 'off' : 'on'; } catch (e) {}
          pm.onchange = async () => {
            try { localStorage.setItem('usbudget_move_alerts', pm.value); } catch (e) {}
            try { if (db) await db.ref('push_subs/' + subKey(sub.endpoint) + '/moves').set(pm.value === 'off' ? false : null); }
            catch (e) { showModal('Не вдалося зберегти', 'Перевірте інтернет і спробуйте ще раз.'); }
          };
        }
      } else {
        pu.innerHTML = row('clock', 'Нагадування про платежі на сьогодні й завтра, а також про непроведені.', `
          <div class="flex flex-wrap items-center gap-2">
            <label for="push-owner" class="text-sm">Чий це телефон:</label>
            <select id="push-owner" class="p-2.5 rounded-xl border text-sm"><option value="p1">${esc(nameOf('p1'))}</option><option value="p2">${esc(nameOf('p2'))}</option></select>
            ${btn('enablePush()', 'Увімкнути сповіщення', true)}
          </div>`);
        const sel = document.getElementById('push-owner');
        if (sel) sel.onchange = () => { try { localStorage.setItem('usbudget_push_owner', sel.value); } catch (e) {} };
        if (sel) sel.value = owner;
      }
    }

    async function installApp() {
      if (!installPrompt) return;
      installPrompt.prompt();
      try { await installPrompt.userChoice; } catch (e) {}
      installPrompt = null;
      renderAppCard();
    }

    async function enablePush() {
      try {
        const owner = (document.getElementById('push-owner') || {}).value || 'p1';
        const perm = await Notification.requestPermission();
        if (perm !== 'granted') { showModal('Немає дозволу', 'Без дозволу на сповіщення нагадування не надходитимуть.'); renderAppCard(); return; }
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64ToUint8Array(VAPID_PUBLIC) });
        const key = subKey(sub.endpoint);
        if (db) await db.ref('push_subs/' + key).set({ subscription: JSON.parse(JSON.stringify(sub)), owner, created: getTodayString(), device: navigator.userAgent.slice(0, 120), partnerMin: (() => { try { const v = localStorage.getItem('usbudget_partner_min'); return v ? Number(v) : null; } catch (e) { return null; } })(), limits: (() => { try { return localStorage.getItem('usbudget_limit_alerts') === 'off' ? false : null; } catch (e) { return null; } })(), moves: (() => { try { return localStorage.getItem('usbudget_move_alerts') === 'off' ? false : null; } catch (e) { return null; } })() });
        try { localStorage.setItem('usbudget_push_owner', owner); localStorage.setItem('usbudget_push_key', key); } catch (e) {}
        await renderAppCard();
        sendTestPush(sub);
      } catch (e) {
        showModal('Не вдалося увімкнути', 'Не вдалося підписатися на сповіщення. Перевірте інтернет і спробуйте ще раз.');
      }
    }

    async function sendTestPush(sub) {
      try {
        if (!sub) { const reg = await navigator.serviceWorker.ready; sub = await reg.pushManager.getSubscription(); }
        const r = await fetch('/api/push-test', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, await authHeader()), body: JSON.stringify({ subscription: sub }) });
        if (!r.ok) throw new Error('status ' + r.status);
        showModal('Надіслано', 'Тестове сповіщення має з’явитися за кілька секунд.');
      } catch (e) {
        showModal('Підписку збережено', 'Але тестове сповіщення не надіслалося: схоже, серверну частину ще не налаштовано на Vercel (ключі в Environment Variables). Див. інструкцію в README.');
      }
    }

    async function disablePush() {
      try {
        const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription();
        if (sub) { if (db) await db.ref('push_subs/' + subKey(sub.endpoint)).remove(); await sub.unsubscribe(); }
      } catch (e) {}
      renderAppCard();
      showModal('Вимкнено', 'Нагадування на цьому пристрої вимкнено.');
    }

    // Нагадування при відкритті застосунку (працює і без серверної частини), не частіше разу на день
    async function localDailyReminder() {
      if (!('Notification' in window) || Notification.permission !== 'granted' || !('serviceWorker' in navigator)) return;
      const today = getTodayString();
      try { if (localStorage.getItem('usbudget_local_remind') === today) return; } catch (e) {}
      const owner = pushOwner(), due = [];
      (state.fixedExpenses || []).forEach(fx => {
        if (fx.scope !== 'shared' && (fx.scope !== owner || isLocked(fx.scope))) return;
        fxOccurrences(fx, today, today).forEach(o => { if (!paidKeyFor(fx, o)) due.push(fx); });
      });
      if (!due.length) return;
      try {
        const reg = await navigator.serviceWorker.ready;
        await reg.showNotification(due.length === 1 ? 'Сьогодні: ' + due[0].title : 'Сьогодні платежів: ' + due.length, {
          body: due.slice(0, 4).map(fx => `${fx.title} — ${fmtMoney(fx.amount)}`).join('\n'), icon: 'icons/coin-icon-192.png', badge: 'icons/coin-badge-96.png', tag: 'usbudget-today', data: { url: './#fixed' } });
        localStorage.setItem('usbudget_local_remind', today);
      } catch (e) {}
    }

    // --- швидка витрата ---
    function setupFab() {
      if (document.getElementById('g-fab')) return;
      document.body.insertAdjacentHTML('beforeend', `<button type="button" id="g-fab" onclick="openQuickAdd()" aria-label="Додати запис" title="Додати запис"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>`);
    }

    function openQuickAdd() {
      closeEdit();
      const inp = 'w-full p-3 sm:p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm';
      const lbl = 'block text-xs font-medium mb-1.5 text-slate-600 dark:text-slate-300';
      const cats = state.settings.categories || [];
      let lastCat = '';
      try { lastCat = localStorage.getItem('usbudget_qa_cat') || ''; } catch (e) {}
      const opt = (v, l, sel) => `<option value="${esc(v)}"${sel ? ' selected' : ''}>${esc(l)}</option>`;
      // v6.52: «Я» — якщо телефон знає власника («Чий це телефон»)
      const me = (byMe() || {}).by || '';
      // v6.68: на картці нічого немає — платником за замовчуванням людина, а не картка
      const defPayer = v4Card(state) > 0 ? 'card' : (me || 'p1');
      const orderedCats = lastCat && cats.indexOf(lastCat) >= 0 ? [lastCat].concat(cats.filter(c => c !== lastCat)) : cats.slice();
      const m = document.createElement('div');
      m.id = 'edit-modal';
      m.className = 'fixed inset-0 z-[70] flex items-end sm:items-center justify-center sm:p-4 bg-black/50';
      m.innerHTML = `
        <form novalidate class="bg-white dark:bg-slate-800 w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl p-5 space-y-3.5 max-h-[92vh] overflow-y-auto">
          <h3>Витратили гроші</h3>
          <div><label class="${lbl}" for="qa-amount">Сума, ${esc(getCurrency())}</label><div class="flex gap-2"><input id="qa-amount" type="number" inputmode="decimal" step="any" placeholder="0" class="${inp} g-num" style="font-size:24px">
            ${(window.SpeechRecognition || window.webkitSpeechRecognition) ? `<button type="button" id="qa-mic" class="g-mic" aria-label="Сказати голосом"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button>` : ''}</div>
            <p id="qa-voice" class="text-xs text-slate-500" aria-live="polite"></p></div>
          <div><label class="${lbl}" for="qa-title">Що купили</label><input id="qa-title" type="text" placeholder="Необов’язково" class="${inp}"><p id="qa-autocat" class="text-xs text-slate-500" aria-live="polite"></p></div>
          <fieldset class="g-chips"><legend class="${lbl}">Категорія</legend>
            ${orderedCats.map(c => `<label class="g-chip"><input type="radio" name="qa-cat-r" value="${esc(c)}"><span>${esc(c)}</span></label>`).join('')}
          </fieldset>
          <input type="hidden" id="qa-cat" value="">
          <fieldset class="g-chips"><legend class="${lbl}">Хто платив?</legend>
            ${[me || 'p1', me ? (me === 'p1' ? 'p2' : 'p1') : 'p2', 'card'].map(k => [k, k === 'card' ? 'Спільна картка' : k === me ? 'Я' : nameOf(k)]).map(o => `<label class="g-chip"><input type="radio" name="qa-payer" value="${o[0]}"${o[0] === defPayer ? ' checked' : ''}><span>${esc(o[1])}</span></label>`).join('')}
          </fieldset>
          <fieldset class="g-chips"><legend class="${lbl}">Для кого?</legend>
            ${['shared', me || 'p1', me ? (me === 'p1' ? 'p2' : 'p1') : 'p2'].map(k => [k, k === 'shared' ? 'Для нас' : k === me ? 'Для мене' : 'Для: ' + nameOf(k)]).map(o => `<label class="g-chip"><input type="radio" name="qa-for" value="${o[0]}"${o[0] === 'shared' ? ' checked' : ''}><span>${esc(o[1])}</span></label>`).join('')}
          </fieldset>
          <div class="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2 flex-wrap">Дата: <button type="button" id="qa-date-btn" class="underline font-semibold min-h-[36px]">сьогодні — змінити</button><input id="qa-date" type="date" value="${getTodayString()}" max="${getTodayString()}" aria-label="Дата" class="${inp}" style="display:none"></div>
          <p id="qa-hint" class="text-xs text-slate-500" aria-live="polite"></p>
          <p id="qa-debt" class="text-xs font-semibold" aria-live="polite"></p>
          <p id="qa-day" class="text-xs font-semibold" aria-live="polite"></p>
          <p id="qa-err" class="text-xs text-rose-500 min-h-4"></p>
          <div class="flex gap-2">
            <button type="button" id="qa-cancel" class="flex-1 py-3 rounded-xl border text-sm font-medium">Скасувати</button>
            <button type="submit" class="flex-1 py-3 rounded-xl bg-pink-500 text-white text-sm font-semibold">Додати</button>
          </div>
        </form>`;
      document.body.appendChild(m);
      m.addEventListener('click', e => { if (e.target === m) closeEdit(); });
      m.querySelector('#qa-cancel').onclick = closeEdit;
      // v6.36: автокатегорія — поки людина не вибрала категорію сама
      let manualCat = false;
      m.querySelectorAll('input[name="qa-cat-r"]').forEach(r => { r.onchange = () => { m.querySelector('#qa-cat').value = r.value; m.querySelector('#qa-err').textContent = ''; if (r.dataset.auto !== '1') { manualCat = true; m.querySelector('#qa-autocat').textContent = ''; } }; });
      const autoCat = () => {
        if (manualCat) return;
        const g = guessCategory(state, m.querySelector('#qa-title').value, cats), hint = m.querySelector('#qa-autocat');
        m.querySelectorAll('input[name="qa-cat-r"]').forEach(r => { if (r.dataset.auto === '1') { r.checked = false; delete r.dataset.auto; } });
        if (!g) { hint.textContent = ''; m.querySelector('#qa-cat').value = ''; return; }
        const r = [...m.querySelectorAll('input[name="qa-cat-r"]')].find(x => x.value === g.cat);
        if (r) { r.checked = true; r.dataset.auto = '1'; m.querySelector('#qa-cat').value = g.cat; hint.textContent = (g.from === 'last' ? 'Категорія як минулого разу: ' : 'Категорія з правил імпорту: ') + g.cat; }
      };
      m.querySelector('#qa-title').addEventListener('input', autoCat);
      // v6.36: голосом — «кава 85»
      const mic = m.querySelector('#qa-mic');
      if (mic) mic.onclick = () => {
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition, rec = new SR(), say = m.querySelector('#qa-voice');
        rec.lang = window.USB_LANG === 'en' ? 'en-US' : 'uk-UA'; rec.interimResults = false; rec.maxAlternatives = 1;
        say.textContent = 'Слухаю… Скажіть, наприклад: «кава 85»'; mic.classList.add('is-on');
        rec.onresult = ev => {
          const t = ev.results[0][0].transcript, p = parseSpoken(t);
          say.textContent = 'Почуто: «' + t + '»';
          if (p.amount > 0) { const a = m.querySelector('#qa-amount'); a.value = p.amount; a.dispatchEvent(new Event('input')); }
          if (p.title) { const ti = m.querySelector('#qa-title'); ti.value = p.title; ti.dispatchEvent(new Event('input')); }
        };
        rec.onerror = ev => { say.textContent = ev.error === 'not-allowed' ? 'Немає доступу до мікрофона — дозвольте його в налаштуваннях браузера.' : 'Не вдалося розпізнати. Спробуйте ще раз або введіть вручну.'; };
        rec.onend = () => mic.classList.remove('is-on');
        try { rec.start(); } catch (err) { mic.classList.remove('is-on'); }
      };
      // v6.29: підказка людською мовою, що означає вибір «для кого» + «чим платили»
      const pick = n => (m.querySelector('input[name="' + n + '"]:checked') || {}).value;
      const hint = () => {
        const f = pick('qa-for'), py = pick('qa-payer'), t = m.querySelector('#qa-hint');
        t.textContent = f === 'shared'
          ? (py === 'card' ? 'Гроші підуть зі спільної картки.' : 'Платить ' + nameOf(py) + ' — партнер поверне свою частку через борг.')
          : (py === 'card' ? 'Гроші підуть зі спільної картки, покупка особиста: ' + nameOf(f) + '.' : py === f ? 'Своя покупка за свої гроші — борг не зміниться.' : 'Платить ' + nameOf(py) + ', покупка особиста — ' + nameOf(f) + ' поверне цю суму через борг.');
        // v6.52: що буде з боргом — той самий підрахунок на копії з цим записом
        const amt = Number(m.querySelector('#qa-amount').value);
        const e2 = m.querySelector('#qa-debt'); e2.textContent = '';
        if (!(amt > 0) || amt > 1e9) return;
        try {
          const r = { id: 'qa_preview', date: m.querySelector('#qa-date').value || getTodayString(), title: 'x', amount: amt, category: '' }, st = Object.assign({}, state);
          if (f === 'shared') st.expenses = (state.expenses || []).concat([Object.assign(r, { payer: py })]);
          else st.personalExpenses = (state.personalExpenses || []).concat([persRec(r, f, py)]);
          const d0 = v4Balance(state).diff1, d1 = v4Balance(st).diff1;
          if (Math.abs(d1 - d0) < 1) { if (py !== 'card') e2.textContent = 'Борг не зміниться.'; return; }
          const s = v4Settle({ diff1: d1 });
          const e2 = m.querySelector('#qa-debt'), now = Math.abs(d0) >= 1 ? `${nameOf(v4Settle({ diff1: d0 }).debtor)} → ${nameOf(v4Settle({ diff1: d0 }).creditor)} · ${fmtMoney(Math.round(Math.abs(d0)))}` : 'немає';
          e2.textContent = s.debtor ? `Борг стане: ${nameOf(s.debtor)} → ${nameOf(s.creditor)} · ${fmtMoney(s.toPartner)} (зараз: ${now})` : `Боргу не буде (зараз: ${now})`;
        } catch (e) {}
      };
      // v6.32: скільки лишиться на день після цієї покупки зі спільної картки
      const dayHint = () => {
        const t = m.querySelector('#qa-day'), amt = Number(m.querySelector('#qa-amount').value), today = getTodayString();
        if (pick('qa-payer') !== 'card' || !(amt > 0)) { t.textContent = ''; return; }
        const r = curBudgetMonth(today), c = Math.round((v4Card(state) - amt) * 100) / 100, left = daysFromTo(today, r.to) + 1;
        t.textContent = c >= 0 ? `Після цього: ≈ ${fmtMoney(Math.floor(c / left))}/день до ${fmtDay(r.to)}` : `Після цього на картці −${fmtMoney(-c)}`;
        t.style.color = c >= 0 ? '' : '#BE123C';
      };
      m.querySelectorAll('input[name="qa-for"], input[name="qa-payer"]').forEach(r => { r.onchange = () => { hint(); dayHint(); }; });
      m.querySelector('#qa-amount').addEventListener('input', () => { dayHint(); hint(); });
      m.querySelector('#qa-date-btn').onclick = ev => { ev.target.style.display = 'none'; const d = m.querySelector('#qa-date'); d.style.display = ''; try { d.showPicker && d.showPicker(); } catch (e) {} };
      m.querySelector('#qa-date').addEventListener('change', hint);
      hint();
      m.querySelector('form').onsubmit = ev => {
        ev.preventDefault();
        const v = id => m.querySelector('#' + id).value, err = t => { m.querySelector('#qa-err').textContent = t; };
        const amount = Number(v('qa-amount')), payer = pick('qa-payer'), forWhom = pick('qa-for'), cat = v('qa-cat');
        if (!(amount > 0) || amount > 1e9) { m.querySelector('#qa-amount').focus(); return err('Вкажіть суму.'); }
        if (!cat) return err('Виберіть категорію.');
        const before = clone(flattenState(state));
        const dIn = v('qa-date'), date = /^\d{4}-\d{2}-\d{2}$/.test(dIn) ? dIn : getTodayString();
        const rec = { id: Date.now().toString(), date, title: v('qa-title').trim() || cat || 'Витрата', amount, category: cat };
        if (forWhom === 'shared') state.expenses.push(Object.assign(rec, { payer }, byMe()));
        else (state.personalExpenses = state.personalExpenses || []).push(persRec(rec, forWhom, payer));
        try { localStorage.setItem('usbudget_qa_cat', cat); } catch (e) {}
        const after = flattenState(state), touched = {};
        Object.keys(Object.assign({}, before, after)).forEach(k => { if (JSON.stringify(before[k]) !== JSON.stringify(after[k])) touched[k] = before[k]; });
        closeEdit();
        saveToCloud(); renderAll();
        showUndo(touched, `Додано: ${rec.title} — ${fmtMoney(amount)}`);
      };
      // v6.53: при перемиканні вкладок «+» клавіатуру не відкривати (g-qswitch)
      setTimeout(() => { const a = m.querySelector('#qa-amount'); if (a && !document.documentElement.classList.contains('g-qswitch')) a.focus(); }, 50);
    }

    // Посилання з іконки застосунку: #quick відкриває «Що сталося?», #fixed тощо — вкладку
    function openFromHash() {
      const h = (location.hash || '').replace('#', '');
      if (h === 'quick') { history.replaceState(null, '', '#' + activeTabId); openQuickAdd(); }
      else if (h && h !== activeTabId && hashTab()) switchTab(h);
    }
    // v6.78: розділ з адреси; '' — там не розділ (#quick, #import)
    function hashTab() {
      const h = (location.hash || '').slice(1);
      return !h ? 'dashboard' : document.getElementById('tab-' + h) ? h : '';
    }
    // «Назад» / «Вперед». Відкрите вікно «Назад» лише закриває, розділ лишається. PIN: switchTab малює замок, як і при натисканні в меню
    window.addEventListener('popstate', () => {
      const t = hashTab(), bd = document.getElementById('modal-backdrop'), fx = document.getElementById('fx-ov');
      const ask = bd && !bd.classList.contains('hidden'), conv = fx && !fx.classList.contains('hidden');
      if (t && t !== activeTabId && (ask || conv || document.getElementById('edit-modal'))) {
        if (ask) closeModal(); else if (document.getElementById('edit-modal')) closeEdit(); else { fx.classList.add('hidden'); fx.classList.remove('flex'); }
        history.pushState(null, '', '#' + activeTabId);
        return;
      }
      if (!t) openFromHash(); else if (t !== activeTabId) switchTab(t);
    });

    onRender(function () { renderAppCard(); });
    // v6.58: заготовки знімаються, щойно з'явились дані (база або демо); інакше — з першим знімком бази (sync.js) чи за 12 с
    onRender(function () { if ((state.expenses || []).length + (state.contributions || []).length + (state.incomes || []).length) document.documentElement.classList.remove('g-loading'); });

// v4.4.2: повертає внески, яких зараз немає, з вибраної автокопії. Інші дані не змінюються
    function restoreContributionsFrom(i) {
      const b = readBackups()[i];
      if (!b) return;
      let data;
      try { data = JSON.parse(b.data); } catch (e) { return; }
      const have = new Set((state.contributions || []).map(c => c.id));
      const missing = (data.contributions || []).filter(c => c && c.id && !have.has(c.id));
      if (!missing.length) { showModal('Нічого повертати', 'Усі внески з цієї копії вже є в застосунку.'); return; }
      const sum = missing.reduce((s, c) => s + (c.amount || 0), 0);
      showConfirmModal('Повернути внески?', `З копії від ${b.date} ${b.time || ''} буде додано внесків: ${missing.length}, на ${fmtMoney(sum)}. Інші дані не зміняться.`, () => {
        state.contributions = (state.contributions || []).concat(missing);
        saveToCloud(); renderAll();
        showModal('Готово', 'Внески повернуто.');
      }, 'Повернути');
    }

    window.addEventListener('DOMContentLoaded', () => {
      (document.getElementById('income-date') || {}).value = getTodayString();
      document.getElementById('exp-date').value = getTodayString();
      installUndo();
      renderBackups();
      buildFixedPayerField();
      buildPersonalShells();
      buildPrivacySettings();
      buildListToolbars();
      unifyGoalForm();
      relabelNav();
      setupAvatarToggle();
      setupAvatarSelects();
      setupPartnerPicker();
      setupMotion();
      setupAppCard();
      setupFab();
      const ver = document.getElementById('app-version'); if (ver) ver.textContent = window.USB_VERSION; // v6.78: версія — лише в <title>
      setTimeout(openFromHash, hashTab() ? 0 : 300); // розділ після оновлення — одразу, без миготіння головної
      setTimeout(localDailyReminder, 4000);
      setupGraphicDashboard();
      initPrivacy();
      initAuthGate();
    });
