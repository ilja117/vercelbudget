/* UsBudget — доповнення #usbudget-fx (v6.45.9, крок 6 розділення: перенесено з index.html як є; реєструється через onRender/onTab/onPersonal). */
    // v6.21: заставка «злиття двох монеток», дощ монеток, «Ви квити», салют на ціль, настрій талісмана, ліміти-термометри, пружний свайп.
    // Лише під «Анімації» (g-motion); святкування — тільки після дії людини на цьому пристрої (не від синхронізації).
    (function () {
      const motion = () => typeof motionOn === 'function' ? motionOn() : document.documentElement.classList.contains('g-motion');
      const COIN = '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="25" r="20" fill="#FFD43B" stroke="#E0A800" stroke-width="3"/><circle cx="24" cy="25" r="14.5" fill="none" stroke="#E0A800" stroke-width="1.5" stroke-dasharray="2 3" opacity=".7"/><ellipse cx="18" cy="23" rx="2.2" ry="3" fill="#2A1E17"/><ellipse cx="30" cy="23" rx="2.2" ry="3" fill="#2A1E17"/><circle cx="13.5" cy="29" r="3" fill="#FF7A66" opacity=".55"/><circle cx="34.5" cy="29" r="3" fill="#FF7A66" opacity=".55"/><path d="M20 30q4 4.5 8 0" stroke="#2A1E17" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M13 14a14 14 0 0 1 9-5" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".7"/></svg>';
      const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#FF7A66" d="M12 21s-8-5.3-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.7-8 11-8 11z"/></svg>';
      const rnd = (a, b) => a + Math.random() * (b - a);

      // Заставка: не частіше ніж раз на 5 хв; у автотестах — лише з ?splash=1
      (function splash() {
        // v6.21.1: «Половинки усмішки» — у кожного пів обличчя, разом цілий усміх (≈1,8 с, лише transform/opacity)
        const SK = 'usbudget_splash_at', force = /[?&]splash=1/.test(location.search);
        let last = 0; try { last = Number(localStorage.getItem(SK)) || 0; } catch (e) {}
        const boot = document.getElementById('g-boot');
        if (!motion() || (!force && (navigator.webdriver || Date.now() - last < 5 * 60 * 1000))) { if (boot) boot.remove(); return; }
        try { localStorage.setItem(SK, String(Date.now())); } catch (e) {}
        const EYE = (cx, shut) => shut ? `<path d="M${cx - 2.6} 23.4q2.6 2 5.2 0" stroke="#2A1E17" stroke-width="2" fill="none" stroke-linecap="round"/>` : `<ellipse cx="${cx}" cy="23" rx="2.2" ry="3" fill="#2A1E17"/>`;
        const FACE = r => `${EYE(18)}${EYE(30, r)}<circle cx="13.5" cy="29" r="3" fill="#FF7A66" opacity=".55"/><circle cx="34.5" cy="29" r="3" fill="#FF7A66" opacity=".55"/><path d="M20 30q4 4.5 8 0" stroke="#2A1E17" stroke-width="2" fill="none" stroke-linecap="round"/>`;
        const BODY = f => `<circle cx="24" cy="25" r="20" fill="${f}" stroke="#E0A800" stroke-width="3"/><circle cx="24" cy="25" r="14.5" fill="none" stroke="#E0A800" stroke-width="1.5" stroke-dasharray="2 3" opacity=".7"/>`;
        const HL = '<path d="M13 14a14 14 0 0 1 9-5" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".7"/>';
        // v6.21.2: талісман поточної теми (тваринка або монетка місяця) з --g-hero-mascot; без теми — проста монетка
        const mm = (getComputedStyle(document.documentElement).getPropertyValue('--g-hero-mascot') || '').match(/^\s*url\("data:image\/svg\+xml,(.*)"\)\s*$/);
        const raw = mm ? decodeURIComponent(mm[1]) : '';
        const inner = raw ? raw.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '') : '';
        const isCoin = !inner || inner.indexOf('M20 30q4 4.5 8 0') >= 0;
        const ACC = inner && document.documentElement.getAttribute('data-season') !== 'plain' ? 'var(--g-nav, #FFC21A)' : '#FFC21A', INK = '#4A1F33';
        const wink = m => isCoin ? m.replace('<ellipse cx="30" cy="23" rx="2.2" ry="3" fill="#2A1E17"/>', EYE(30, true))
          : m.replace(/<circle cx="30\.6" cy="27" r="2\.5"[^>]*\/>/, `<path d="M28 27.4q2.6 2 5.2 0" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/>`).replace(/<circle cx="31\.5" cy="26\.\d+" r="\.9"[^>]*\/>/, '');
        const mascot = side => !inner ? BODY(side === 'r' ? '#FFB84D' : '#FFD43B') + FACE() + (side === 'r' ? '' : HL)
          : side !== 'r' ? inner : isCoin ? inner.replace(/#FFD43B/g, '#FFB84D') : inner.replace(/fill="#fff" stroke=/g, 'fill="#FFE3EC" stroke=');
        const seam = isCoin ? '<line x1="24" y1="5" x2="24" y2="45" stroke="#E0A800" stroke-width="2.6"/>' : `<line x1="24" y1="13.5" x2="24" y2="44.5" stroke="${INK}" stroke-width="2.2"/>`;
        const half = side => `<svg viewBox="0 0 48 48" width="100%" height="100%" overflow="visible"><defs><clipPath id="g-sp-${side}"><rect x="${side === 'l' ? -30 : 24}" y="-30" width="54" height="108"/></clipPath></defs><g clip-path="url(#g-sp-${side})">${mascot(side)}</g>${seam}</svg>`;
        const shineClip = isCoin ? '<circle cx="24" cy="25" r="18.5"/>' : '<ellipse cx="24" cy="29" rx="17.5" ry="14"/>';
        const full = (w, shine) => { const m = inner || (BODY('#FFD43B') + FACE() + HL);
          return `<svg viewBox="0 0 48 48" width="100%" height="100%" overflow="visible"><defs><clipPath id="g-sp-c">${shineClip}</clipPath></defs>${w ? wink(m) : m}<g clip-path="url(#g-sp-c)"><rect x="${-30 + shine * 70}" y="-10" width="8" height="70" fill="#fff" opacity=".55" transform="rotate(25 24 25)"/></g></svg>`; };
        const STAR = `<svg viewBox="0 0 24 24" width="100%" height="100%"><path style="fill:${ACC}" d="M12 0c1 7 5 11 12 12-7 1-11 5-12 12-1-7-5-11-12-12 7-1 11-5 12-12z"/></svg>`;
        const S = 112, W = 'UsBudget';
        const el = document.createElement('div'); el.id = 'g-splash'; el.setAttribute('aria-hidden', 'true');
        el.innerHTML = `<div class="g-sp-sh" style="width:104px;height:16px;border-radius:50%;background:rgba(42,30,23,.16)"></div>
          <div class="g-sp-ring" style="width:${S}px;height:${S}px;border-radius:50%;border:5px solid ${ACC}"></div>
          ${[0, 1, 2, 3, 4, 5].map(i => `<div class="g-sp-st" style="width:16px;height:16px">${STAR}</div>`).join('')}
          <div class="g-sp-l" style="width:${S}px;height:${S}px">${half('l')}</div><div class="g-sp-r" style="width:${S}px;height:${S}px">${half('r')}</div>
          <div class="g-sp-f" style="width:${S}px;height:${S}px;transform-origin:50% 100%"></div>
          <div class="g-sp-h" style="width:30px;height:30px">${HEART.replace('<svg ', '<svg width="100%" height="100%" ')}</div>
          <div class="g-sp-w">${W.split('').map(c => `<span>${c}</span>`).join('')}</div><div class="g-sp-s">спільний бюджет для двох</div>`;
        document.body.appendChild(el);
        const q = c => el.querySelector(c), stars = el.querySelectorAll('.g-sp-st'), lets = el.querySelectorAll('.g-sp-w span');
        const cl = x => Math.min(1, Math.max(0, x)), seg = (t, a, b) => cl((t - a) / (b - a));
        const eo = x => 1 - Math.pow(1 - x, 3), eio = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
        const back = x => 1 + 2.7 * Math.pow(x - 1, 3) + 1.7 * Math.pow(x - 1, 2);
        const tf = (n, x, y, sx = 1, sy = sx, r = 0) => { n.style.transform = `translate(${x}px,${y}px) rotate(${r}deg) scale(${sx},${sy})`; };
        const J = .72, END = 1.85;
        let t0 = 0, raf = 0, lastFace = '';
        function frame(now) {
          // v6.73: після містка #g-boot талісман уже стоїть цілим — починаємо з кадру, де половинки щойно з'єдналися
          if (!t0) { t0 = now - (boot ? J * 1000 : 0); if (boot) boot.remove(); } const t = (now - t0) / 1000;
          const CX = innerWidth / 2, CY = innerHeight * .42, x0 = CX - S / 2, y0 = CY - S / 2;
          const k = seg(t, .05, J), off = (1 - eio(k)) * Math.min(150, innerWidth * .36), hy = -30 * Math.abs(Math.sin(Math.PI * 2 * k)) * (1 - k * .4), tilt = (1 - k) * 18 + Math.sin(Math.PI * 4 * k) * 6 * (1 - k);
          tf(q('.g-sp-l'), x0 - off, y0 + hy, 1, 1, -tilt); tf(q('.g-sp-r'), x0 + off, y0 + hy, 1, 1, tilt);
          q('.g-sp-l').style.opacity = q('.g-sp-r').style.opacity = t < J ? 1 : 0;
          const f = q('.g-sp-f'), im = seg(t, J, J + .35), sq = Math.sin(Math.PI * im) * (1 - im) * .5, wk = t > 1.3 && t < 1.55, sh = seg(t, J + .12, J + .55);
          const key = (t >= J) + '|' + wk + '|' + sh.toFixed(2); if (key !== lastFace) { f.innerHTML = full(wk, sh); lastFace = key; }
          tf(f, x0, y0, 1 + sq, 1 - sq * .8); f.style.opacity = t >= J ? 1 : 0;
          const shd = q('.g-sp-sh'); tf(shd, CX - 52, CY + S / 2 - 4, 1 + hy / 120, 1);
          const rk = seg(t, J, J + .55), rg = q('.g-sp-ring'); tf(rg, x0, y0, .9 + rk * 1.2); rg.style.opacity = rk > 0 && rk < 1 ? .8 * (1 - rk) : 0;
          stars.forEach((s, i) => { const a = -Math.PI / 2 + (i - 2.5) * .55, kk = eo(seg(t, J + .02, J + .6)), d = 62 + 36 * kk, z = .4 + .8 * Math.sin(Math.PI * kk);
            tf(s, CX - 8 + Math.cos(a) * d * kk, CY - 8 + Math.sin(a) * d * kk, z, z, kk * 90); s.style.opacity = kk > 0 && kk < 1 ? 1 : 0; });
          const h = q('.g-sp-h'), hk = seg(t, J + .08, J + .9), hs = back(seg(t, J + .08, J + .4));
          tf(h, CX - 15, y0 - 28 - hk * 42, hs, hs, Math.sin(hk * 6) * 8); h.style.opacity = hk > 0 ? 1 - seg(t, J + .6, J + .9) : 0;
          const w = q('.g-sp-w'); w.style.transform = `translateY(${CY + S / 2 + 28}px)`;
          lets.forEach((l, i) => { const kk = back(seg(t, .9 + i * .045, 1.2 + i * .045)); l.style.opacity = kk > 0 ? Math.min(1, kk * 1.5) : 0; l.style.transform = `translateY(${(1 - kk) * 30}px) scale(${.7 + .3 * kk})`; });
          const sb = q('.g-sp-s'), sk = eo(seg(t, 1.35, 1.7)); sb.style.opacity = sk; sb.style.transform = `translateY(${CY + S / 2 + 82 + (1 - sk) * 12}px)`;
          if (t < END) raf = requestAnimationFrame(frame); else close();
        }
        function close() { cancelAnimationFrame(raf); el.classList.add('g-out'); setTimeout(() => el.remove(), 400); }
        raf = requestAnimationFrame(frame);
        el.addEventListener('click', close);
      })();

      const layer = (ms) => { const l = document.createElement('div'); l.className = 'g-fx-layer'; l.setAttribute('aria-hidden', 'true'); document.body.appendChild(l); setTimeout(() => l.remove(), ms); return l; };
      function coinRain() {
        const l = layer(2800);
        l.innerHTML = Array.from({ length: 16 }, () => `<span class="g-fx-coin" style="left:${rnd(2, 92)}%;--d:${rnd(1.2, 1.9).toFixed(2)}s;--w:${rnd(0, .6).toFixed(2)}s;--dx:${rnd(-40, 40).toFixed(0)}px;--r:${rnd(-540, 540).toFixed(0)}deg">${COIN}</span>`).join('');
      }
      function burst(x, y) {
        const l = layer(1700);
        l.innerHTML = Array.from({ length: 16 }, (_, i) => { const a = -Math.PI / 2 + rnd(-1.3, 1.3), v = rnd(110, 230);
          return `<span class="g-fx-p" style="left:${x}px;top:${y}px;--dx:${(Math.cos(a) * v).toFixed(0)}px;--dy:${(Math.sin(a) * v).toFixed(0)}px;--r:${rnd(-200, 200).toFixed(0)}deg">${i % 3 ? HEART : COIN}</span>`; }).join('');
      }
      window.usbConfetti = () => { if (motion()) confetti(); };
      function confetti() {
        // v6.58: кольори теми (жовта/рожева/місячна) + два сталих для різноманіття
        const cs = getComputedStyle(document.documentElement), tv = n => cs.getPropertyValue(n).trim();
        const l = layer(3400), cols = [tv('--g-pop') || '#FFD43B', tv('--g-pop') || '#FFD43B', '#FF7A66', '#C6F06A', '#7CC8F8', '#FF93C9'];
        l.innerHTML = Array.from({ length: 60 }, (_, i) => `<span class="g-fx-conf" style="left:${rnd(0, 100)}%;background:${cols[i % cols.length]};--d:${rnd(1.8, 2.9).toFixed(2)}s;--w:${rnd(0, .7).toFixed(2)}s;--dx:${rnd(-80, 80).toFixed(0)}px;--r:${rnd(-720, 720).toFixed(0)}deg"></span>`).join('')
          + Array.from({ length: 8 }, () => `<span class="g-fx-coin" style="left:${rnd(5, 90)}%;--d:${rnd(1.6, 2.4).toFixed(2)}s;--w:${rnd(0, .5).toFixed(2)}s;--r:${rnd(-540, 540).toFixed(0)}deg">${COIN}</span>`).join('');
      }

      // Дія людини: святкуємо лише свої зміни, а не прихід даних із бази
      let lastAct = 0;
      ['pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, () => { lastAct = Date.now(); }, { passive: true, capture: true }));
      const acted = () => Date.now() - lastAct < 8000;

      const sum = a => (a || []).reduce((t, x) => t + (Number(x.amount) || 0), 0);
      const heroVal = () => { const b = sum(filterByPeriod(state.contributions || []).filter(c => c.from === 'p1' || c.from === 'p2')), m = heroMoney(); return { b: b || m.card || m.carry, left: m.card }; };
      const reached = () => (state.goals || []).filter(g => g.target > 0 && g.current >= g.target).map(g => String(g.id));
      let prev = null, fills = {}, countRaf = 0;

      function face(hero, mood) {
        const root = getComputedStyle(document.documentElement).getPropertyValue('--g-hero-mascot') || '';
        const m = root.match(/^\s*url\("data:image\/svg\+xml,(.*)"\)\s*$/);
        let svg = m ? decodeURIComponent(m[1]) : '';
        if (svg.indexOf('M20 30q4 4.5 8 0') >= 0) {
          const shut = cx => `<path d="M${cx - 2.6} 23.4q2.6 2 5.2 0" stroke="#2A1E17" stroke-width="2" fill="none" stroke-linecap="round"/>`;
          if (mood.indexOf('sad') >= 0) svg = svg.replace('M20 30q4 4.5 8 0', 'M20 32.6q4-4 8 0');
          if (mood.indexOf('sleep') >= 0) svg = svg.replace(/<ellipse cx="(18|30)" cy="23" rx="2.2" ry="3" fill="#2A1E17"\/>/g, (s, cx) => shut(+cx));
          else if (mood.indexOf('wink') >= 0) svg = svg.replace('<ellipse cx="30" cy="23" rx="2.2" ry="3" fill="#2A1E17"/>', shut(30));
          hero.style.setProperty('--g-hero-mascot', 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")');
        }
        let f = hero.querySelector('.g-fx-face');
        if (!f) { f = document.createElement('span'); f.className = 'g-fx-face'; f.setAttribute('aria-hidden', 'true'); hero.appendChild(f); }
        f.innerHTML = mood.indexOf('sleep') >= 0 ? '<b>z</b><b>z</b><b>z</b>' : mood.indexOf('sad') >= 0 ? '<svg class="g-fx-drop" viewBox="0 0 12 16"><path d="M6 0C4 5 1 7.5 1 10.5a5 5 0 0 0 10 0C11 7.5 8 5 6 0z" fill="#7CC8F8"/></svg>' : '';
      }

      function after() {
        if (typeof state === 'undefined' || !state) return;
        const hero = document.querySelector('#g-hero .g-hero'), h = heroVal(), hr = new Date().getHours();
        const cur = { c: (state.contributions || []).length, s: (state.settlements || []).length, e: (state.expenses || []).length + (state.personalExpenses || []).length, g: reached(), left: h.left };
        const fx = motion() && prev && acted();
        // настрій талісмана
        if (hero) {
          const mood = [];
          if (h.b > 0 && h.left < 0) mood.push('sad');
          if (hr >= 23 || hr < 6) mood.push('sleep');
          if (fx && cur.e > prev.e) mood.push('wink');
          mood.forEach(x => hero.classList.add('g-mood-' + x));
          face(hero, mood);
          if (mood.indexOf('wink') >= 0) { hero.classList.add('g-fx-wink'); setTimeout(() => { hero.classList.remove('g-fx-wink'); face(hero, mood.filter(x => x !== 'wink')); }, 1200); }
          // лічильник головного числа
          const num = hero.querySelector('.g-num');
          if (fx && num && h.b > 0 && Math.round(prev.left) !== Math.round(h.left) && typeof fmtMoney === 'function') {
            const from = prev.left, to = h.left, final = num.textContent, t0 = performance.now();
            cancelAnimationFrame(countRaf);
            const step = now => { const p = Math.min(1, (now - t0) / 800), v = from + (to - from) * (1 - Math.pow(1 - p, 3));
              if (!num.isConnected) return; num.textContent = p < 1 ? (v < 0 ? '−' : '') + fmtMoney(Math.round(Math.abs(v))) : final; if (p < 1) countRaf = requestAnimationFrame(step); };
            countRaf = requestAnimationFrame(step);
          }
        }
        if (fx) {
          if (cur.c > prev.c) coinRain();
          if (cur.s > prev.s) {
            const strip = document.querySelector('#g-hero .g-debt-line') || hero, r = strip ? strip.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2, width: 0 };
            burst(r.left + r.width / 2, r.top + 10);
            if (hero) { hero.classList.add('g-fx-spin'); setTimeout(() => hero.classList.remove('g-fx-spin'), 1100); }
          }
          if (cur.g.some(id => prev.g.indexOf(id) < 0)) confetti();
        }
        // v6.32: серія «днів у межах» — святкуємо 3, 7, 14, 21, 30 днів, один раз на кожну
        const st = document.querySelector('#g-hero .g-hero-streak');
        if (st && motion()) {
          const n = parseInt(st.textContent, 10), key = 'usbudget_streak_fx', mark = getTodayString().slice(0, 7) + ':' + n;
          let seen = ''; try { seen = localStorage.getItem(key) || ''; } catch (e) {}
          if ([3, 7, 14, 21, 30].indexOf(n) >= 0 && seen !== mark) { try { localStorage.setItem(key, mark); } catch (e) {} confetti(); }
        }
        // ліміти-термометри: наповнення піднімається при відкритті й коли змінилось
        document.querySelectorAll('.g-ltag').forEach(t => {
          const f = t.querySelector('.g-ltag-fill'), k = (t.querySelector('.g-ltag-cat') || {}).textContent || '';
          if (!f) return; const v = f.style.getPropertyValue('--fill');
          if (fills[k] !== v) { f.classList.remove('g-fx-rise'); void f.offsetWidth; f.classList.add('g-fx-rise'); fills[k] = v; }
        });
        prev = cur;
      }
      onRender(function () { try { after(); } catch (e) { console.warn('fx:', e); } });

      // Пружний свайп записів: тягнеться вбік і пружно повертається
      const SEL = '#g-recent > .border-t, #expenses-mobile-list > *';
      let drag = null;
      document.addEventListener('pointerdown', e => {
        if (!motion() || e.pointerType === 'mouse') return;
        const el = e.target.closest && e.target.closest(SEL); if (!el) return;
        drag = { el, x: e.clientX, y: e.clientY, on: false };
      }, { passive: true });
      document.addEventListener('pointermove', e => {
        if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (!drag.on) { if (Math.abs(dy) > 10) { drag = null; return; } if (Math.abs(dx) < 10) return; drag.on = true; drag.el.classList.remove('g-fx-spring'); }
        const s = dx / (1 + Math.abs(dx) / 160);
        drag.el.style.transform = `translateX(${s}px) rotate(${(s / 30).toFixed(2)}deg)`;
      }, { passive: true });
      const release = () => {
        if (!drag) return; const d = drag; drag = null; if (!d.on) return;
        d.el.classList.add('g-fx-spring'); d.el.style.transform = '';
        setTimeout(() => d.el.classList.remove('g-fx-spring'), 520);
        const kill = ev => { ev.stopPropagation(); ev.preventDefault(); };
        document.addEventListener('click', kill, true); setTimeout(() => document.removeEventListener('click', kill, true), 350);
      };
      document.addEventListener('pointerup', release, { passive: true });
      document.addEventListener('pointercancel', () => { if (drag && drag.on) { drag.el.classList.add('g-fx-spring'); drag.el.style.transform = ''; } drag = null; }, { passive: true });
      window.__fx = { coinRain, burst, confetti }; // для перевірок у перегляді
    })();
