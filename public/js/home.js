/* UsBudget — іконки, ініціали партнерів, головний екран (v6.45.1, крок 5a розділення; раніше в головному скрипті index.html).
   Звичайний скрипт між двома частинами головного скрипта: порядок виконання той самий, що й до перенесення.
   Відступи лишились як в index.html — шаблони HTML дають ту саму сторінку символ у символ. */
// ===== v4.3: графічний стиль — іконки, ініціали, головний екран =====
    const ICON_PATHS = {
      home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
      card: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3 10h18"/>',
      receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
      repeat: '<path d="M4 12a8 8 0 0 1 13.7-5.7L20 8M20 4v4h-4"/><path d="M20 12a8 8 0 0 1-13.7 5.7L4 16M4 20v-4h4"/>',
      scale: '<path d="M12 4v16M6 20h12M5 8h14"/><path d="M5 8l-3 6a3 3 0 0 0 6 0zM19 8l-3 6a3 3 0 0 0 6 0z"/>',
      chart: '<path d="M5 20V11M11 20V4M17 20v-7M3 20h18"/>',
      target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
      settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
      more: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
      pie: '<path d="M21 12A9 9 0 1 1 12 3v9z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15z"/>',
      users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',
      user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
      gem: '<path d="M7 4h10M8 4v3a6 6 0 0 0-2 4.5V19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-7.5A6 6 0 0 0 16 7V4"/><path d="M9.5 13.5h5"/>',
      lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
      unlock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 7.5-2"/>',
      palette: '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 2-2s-1-1.5-1-2.5S14 15 15.5 15H18a3 3 0 0 0 3-3 9 9 0 0 0-9-9z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10.5" cy="7" r="1"/><circle cx="15" cy="8" r="1"/>',
      shield: '<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/>',
      tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8" r="1.3"/>',
      trendUp: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
      trendDown: '<path d="M3 7l6 6 4-4 8 8"/><path d="M15 17h6v-6"/>',
      calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
      export: '<path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 15v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4"/>',
      printer: '<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
      coins: '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
      bank: '<path d="M3 10h18L12 4z"/><path d="M5 10v8M10 10v8M14 10v8M19 10v8M3 21h18"/>',
      check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
      alert: '<path d="M12 3l9.5 17H2.5z"/><path d="M12 10v4M12 17.5v.5"/>',
      clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
      pencil: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
      sparkle: '<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>',
      gift: '<rect x="3" y="8" width="18" height="5" rx="1"/><path d="M5 13v8h14v-8M12 8v13M12 8c-2-4-6-4-6-1.5S10 8 12 8zm0 0c2-4 6-4 6-1.5S14 8 12 8z"/>'
    };
    function ICON(name, size) {
      const p = ICON_PATHS[name], s = size || 18;
      return p ? `<svg class="g-ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>` : '';
    }
    const EMOJI_ICON = { '🎯': 'target', '🍰': 'pie', '👥': 'users', '💳': 'card', '⚖': 'scale', '🧾': 'receipt', '🔄': 'repeat', '💎': 'gem', '🔒': 'lock', '🔓': 'unlock',
      '🎨': 'palette', '🛟': 'shield', '🏷': 'tag', '📊': 'chart', '📈': 'trendUp', '📉': 'trendDown', '🗓': 'calendar', '📅': 'calendar', '👤': 'user', '📤': 'export', '🖨': 'printer',
      '💰': 'coins', '💸': 'coins', '🏦': 'bank', '⚙': 'settings', '🎉': 'sparkle', '✅': 'check', '⚠': 'alert', '⏰': 'clock', '⌛': 'clock', '✏': 'pencil', '🏠': 'home', '🎁': 'gift', '🔐': 'lock' };
    const EMOJI_RE = /\p{Extended_Pictographic}\uFE0F?/gu, EMOJI_TEST = /\p{Extended_Pictographic}/u;
    function emojiIcon(e, size) { return ICON(EMOJI_ICON[String(e || '').replace('\uFE0F', '')], size || 16); }

    // Ініціали партнерів (або емодзі, якщо так обрано в налаштуваннях)

    const partnerColor = k => k === 'p1' ? getPartner1Color() : getPartner2Color();
    function onColor(hex) {
      const n = parseInt(String(hex || '#888888').replace('#', '').padEnd(6, '0').slice(0, 6), 16);
      const lin = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
      const L = 0.2126 * lin(n >> 16 & 255) + 0.7152 * lin(n >> 8 & 255) + 0.0722 * lin(n & 255);
      // Білий лише коли він справді читається (≥4.5:1), інакше чорний
      return 1.05 / (L + 0.05) >= 4.5 ? '#FFFFFF' : '#111111';
    }

    function formatPartnerBadge(v) {
      const p = slotFrom(v, getPartner1Name(), getPartner2Name()), wrap = (ic, label) => `<span class="inline-flex items-center gap-1.5 text-xs font-semibold">${ic}${esc(label)}</span>`;
      if (p === 'p1' || p === 'p2') return wrap(mono(p), nameOf(p));
      if (p === 'card') return wrap(`<span class="g-mono" style="background:var(--g-hero);color:#fff">${ICON('card', 13)}</span>`, 'Картка');
      if (p === 'adj') return wrap(`<span class="g-mono" style="background:var(--g-soft)">${ICON('settings', 13)}</span>`, 'Коригування');
      return `<span class="font-medium">${esc(v || '')}</span>`;
    }

    // Навігація: власні іконки замість емодзі
    const TAB_ICON = { dashboard: 'home', incomes: 'card', expenses: 'receipt', fixed: 'repeat', settlement: 'scale', analytics: 'chart', goals: 'target', settings: 'settings' };
    function restyleNav() {
      document.querySelectorAll('[onclick*="switchTab("]').forEach(b => {
        const code = b.getAttribute('onclick') || '', m = code.match(/switchTab\('(\w+)'\)/);
        if (!m || m[1] === 'p1' || m[1] === 'p2' || b.dataset.gNav) return;
        if (!(b.classList.contains('tab-btn') || b.classList.contains('mobile-tab-btn'))) return;
        const label = b.textContent.replace(EMOJI_RE, '').trim();
        b.innerHTML = ICON(TAB_ICON[m[1]] || 'more', 18) + `<span>${esc(label)}</span>`;
        b.dataset.gNav = '1';
      });
      const more = document.getElementById('mob-btn-more');
      if (more && !more.dataset.gNav) { more.innerHTML = ICON('more', 18) + '<span>Меню</span>'; more.dataset.gNav = '1'; }
    }

    // Емодзі в заголовках, кнопках і підписах → іконки (емодзі-аватарки лишаються, якщо їх обрано)
    function iconify() {
      const keep = state.settings.avatarMode === 'emoji' ? [state.settings.partner1Avatar, state.settings.partner2Avatar] : [];
      document.querySelectorAll('h1, h2, h3, button, label, th, option, span, p, .text-xs').forEach(el => {
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = [];
        while (walker.nextNode()) nodes.push(walker.currentNode);
        nodes.forEach(n => {
          const t = n.nodeValue;
          if (!EMOJI_TEST.test(t)) return;
          if (el.tagName === 'OPTION') { n.nodeValue = t.replace(EMOJI_RE, e => keep.indexOf(e) >= 0 ? e : '').replace(/^\s+/, ''); return; }
          const frag = document.createDocumentFragment();
          let last = 0;
          t.replace(EMOJI_RE, (e, off) => {
            frag.appendChild(document.createTextNode(t.slice(last, off)));
            last = off + e.length;
            if (keep.indexOf(e) >= 0) frag.appendChild(document.createTextNode(e));
            else { const html = emojiIcon(e); if (html) { const box = document.createElement('span'); box.innerHTML = html; frag.appendChild(box.firstChild); } }
            return e;
          });
          frag.appendChild(document.createTextNode(t.slice(last)));
          n.parentNode.replaceChild(frag, n);
        });
      });
    }

    // --- головний екран ---
    const LOC = ['січні', 'лютому', 'березні', 'квітні', 'травні', 'червні', 'липні', 'серпні', 'вересні', 'жовтні', 'листопаді', 'грудні'];
    const HERO_LABEL = { newyear: 'З Новим роком!', christmas: 'З Різдвом!', valentine: 'З Днем закоханих!', womens: 'З 8 Березня!', easter: 'Христос воскрес!', mother: 'З Днем матері!',
      vyshyvanka: 'З Днем вишиванки!', constitution: 'З Днем Конституції!', independence: 'З Днем Незалежності!', defenders: 'З Днем захисників і захисниць!', halloween: 'Щасливого Геловіну!',
      nicholas: 'З Днем святого Миколая!', anniversary: 'З річницею!', bday1: 'З днем народження!', bday2: 'З днем народження!' };
    const SEASON_OF = { december: 'winter', january: 'winter', february: 'winter', march: 'spring', april: 'spring', may: 'spring', june: 'summer', july: 'summer', august: 'summer', september: 'autumn', october: 'autumn', november: 'autumn' };
    const MOTIF_OF_MOMENT = { newyear: 'stars', christmas: 'stars', valentine: 'heart', mother: 'heart', womens: 'mimosa', easter: 'egg', vyshyvanka: 'stitch', flag: 'band', halloween: 'pumpkin', party: 'confetti' };
    const POP = 'style="fill:var(--g-pop)"', WHITE = 'style="fill:#fff"';
    const MOTIFS = {
      base: `<circle cx="95" cy="55" r="40" ${POP}></circle><circle cx="58" cy="92" r="40" fill="none" stroke="#fff" stroke-width="6" opacity=".35"></circle>`,
      winter: `<g stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none" opacity=".28"><path d="M75 10v130M18 42l114 66M18 108l114-66"></path><path d="M58 24l17 15 17-15M58 126l17-15 17 15"></path></g><circle cx="75" cy="75" r="10" ${POP}></circle>`,
      spring: `<g opacity=".85"><circle cx="75" cy="45" r="26" ${POP}></circle><circle cx="105" cy="75" r="26" ${POP}></circle><circle cx="75" cy="105" r="26" ${POP}></circle><circle cx="45" cy="75" r="26" ${POP}></circle></g><circle cx="75" cy="75" r="15" ${WHITE} opacity=".7"></circle>`,
      summer: `<circle cx="75" cy="75" r="30" ${POP}></circle><g stroke-width="8" stroke-linecap="round" opacity=".7" style="stroke:var(--g-pop)"><path d="M75 15v18M75 117v18M15 75h18M117 75h18M33 33l13 13M104 104l13 13M33 117l13-13M104 46l13-13"></path></g>`,
      autumn: `<path d="M30 122C30 62 70 27 132 20c-5 62-40 102-102 102z" ${POP} opacity=".9"></path><path d="M32 120 106 46" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".5"></path>`,
      stars: `<path d="M100 18l7 19 19 7-19 7-7 19-7-19-19-7 19-7z" ${POP}></path><path d="M48 66l4 11 11 4-11 4-4 11-4-11-11-4 11-4z" ${POP} opacity=".8"></path><circle cx="112" cy="108" r="11" fill="none" stroke-width="4" style="stroke:var(--g-pop)"></circle>`,
      heart: `<path d="M75 128C20 90 15 45 45 35c15-5 25 3 30 15 5-12 15-20 30-15 30 10 25 55-30 93z" ${POP}></path>`,
      mimosa: `<g ${POP}><circle cx="70" cy="40" r="14"></circle><circle cx="98" cy="58" r="14"></circle><circle cx="74" cy="72" r="14"></circle><circle cx="104" cy="92" r="14"></circle><circle cx="78" cy="104" r="14"></circle></g>`,
      egg: `<ellipse cx="80" cy="80" rx="40" ry="52" ${POP}></ellipse><path d="M42 72h76M44 94h72" stroke="#fff" stroke-width="5" opacity=".6"></path>`,
      stitch: `<g ${POP}><path d="M75 15l25 25-25 25-25-25z"></path><path d="M75 80l25 25-25 25-25-25z" opacity=".75"></path><path d="M120 50l18 18-18 18-18-18z" opacity=".55"></path></g>`,
      band: `<path d="M55 160 165 50v46L101 160z" ${POP}></path>`,
      pumpkin: `<ellipse cx="80" cy="85" rx="44" ry="36" ${POP}></ellipse><path d="M80 50c0-12 6-18 14-20" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none" opacity=".7"></path>`,
      confetti: `<g ${POP}><rect x="40" y="30" width="14" height="22" rx="3" transform="rotate(-20 47 41)"></rect><rect x="100" y="40" width="14" height="22" rx="3" transform="rotate(25 107 51)"></rect><circle cx="70" cy="95" r="9"></circle><circle cx="120" cy="100" r="7"></circle></g><circle cx="88" cy="62" r="6" ${WHITE} opacity=".7"></circle>`
    };

    const fmtDay = iso => Number(iso.slice(8, 10)) + ' ' + MONTHS_SHORT[Number(iso.slice(5, 7)) - 1];

    function setupGraphicDashboard() {
      const k = document.getElementById('kpi-income'), grid = k && k.closest('.grid');
      if (!grid || document.getElementById('g-hero')) return;
      grid.insertAdjacentHTML('beforebegin', '<div id="g-hero" class="space-y-3"></div>');
      grid.classList.add('hidden');
    }

    function renderGraphicHero() {
      const host = document.getElementById('g-hero');
      if (!host) return;
      const mom = getMoment(new Date()), label = (mom && HERO_LABEL[mom.id]) || 'Спільна картка';
      const s = v4Settle(v4Balance(state));
      const strip = s.debtor
        ? `<div class="g-pop"><span style="font-weight:700">Борг: ${esc(nameOf(s.debtor))} → ${esc(nameOf(s.creditor))} · ${fmtMoney(s.toPartner)}</span><button type="button" onclick="switchTab('settlement')">Вирівняти</button></div>`
        : `<div class="g-pop"><span style="font-weight:700;display:flex;align-items:center;gap:8px">${ICON('check', 18)} Боргу немає</span></div>`;
      const today = getTodayString(), up = [], KI = { expense: 'receipt', savings: 'gem', debt: 'card', income: 'coins', contribution: 'bank' };
      (state.fixedExpenses || []).filter(visibleRec).forEach(fx => fxOccurrences(fx, addDays(today, -30), addDays(today, 14)).forEach(o => { if (!paidKeyFor(fx, o)) up.push({ fx, o }); }));
      up.sort((a, b) => a.o.localeCompare(b.o));
      // Чий платіж: особистий — власника; спільний зі своїх — того, хто платить; спільний з картки — спільний
      const upOwner = fx => fx.scope === 'p1' || fx.scope === 'p2' ? nameOf(fx.scope) : (fx.payer === 'p1' || fx.payer === 'p2') ? 'спільний, платить ' + nameOf(fx.payer) : 'спільний';
      const upHtml = up.length ? `
        <div class="bg-white dark:bg-slate-800/80 rounded-2xl p-4">
          <div class="flex items-center justify-between mb-1"><h3 class="text-sm">Найближчі платежі</h3><button type="button" onclick="switchTab('fixed')" class="text-xs font-semibold text-pink-600 min-h-[36px] px-2">Усі</button></div>
          ${up.slice(0, 4).map(r => {
            const late = r.o < today, soon = !late && r.o <= addDays(today, 3), K = REC_KIND[recKindOf(r.fx)] || REC_KIND.expense;
            return `<div class="flex items-center gap-3 py-2.5 border-t">
              <span class="g-chip-ic">${ICON(KI[recKindOf(r.fx)] || 'receipt', 18)}</span>
              <div class="flex-1 min-w-0"><div class="font-semibold truncate">${esc(r.fx.title)}</div><div class="text-xs ${late ? 'text-rose-600 font-semibold' : soon ? 'text-amber-700 font-semibold' : 'text-slate-500'}">${fmtDay(r.o)}${late ? ' · прострочено' : soon ? ' · скоро' : ''} · ${esc(upOwner(r.fx))}</div></div>
              <span class="g-num" style="font-size:14px">${K.sign}${r.fx.amount.toLocaleString(APP_LOCALE)}</span>
              <button type="button" class="g-btn-sm" style="padding:0 14px;font-size:13px" onclick="payOccurrence('${r.fx.id}', '${r.o}')">${K.pay}</button>
            </div>`;
          }).join('')}
        </div>` : '';
      // v5.6: бюджет місяця = внески на картку за місяць; витрати — усі спільні (з картки й зі своїх) плюс особисті з картки
      const sum = (a, f) => a.reduce((t, x) => t + (Number(x.amount) || 0), 0);
      const budget = sum(filterByPeriod(state.contributions || []).filter(c => c.from === 'p1' || c.from === 'p2'));
      // v6.24 (варіант А): велике число — гроші на картці; смужка — залишок з минулих + цей місяць; рядок — чи вистачає на ліміти
      const hm = heroMoney(), card = hm.card, has = budget || card || hm.carry;
      const heroLabel = !has ? 'Бюджет місяця' : card >= 0 ? 'Можна ще витратити' : 'Картка в мінусі';
      // v6.39: одна смужка — скільки з наявного (внески + залишок з минулих) уже витрачено
      const pool = budget + Math.max(0, hm.carry), outCard = Math.max(0, pool - card), spentPct = pool > 0 ? Math.min(100, Math.round(outCard / pool * 100)) : 0;
      const seg = budget ? `<div class="g-hero-split" role="img" aria-label="Витрачено ${spentPct}%"><span style="flex:${spentPct} 1 0;background:var(--g-ink)"></span><span style="flex:${100 - spentPct} 1 0;background:color-mix(in srgb, var(--g-ink) 18%, transparent)"></span></div>` : '';
      const legend = budget ? `<p class="g-hero-sub g-hero-legend"><span>з картки витрачено</span> <b>${fmtMoney(outCard)}</b> <span>з</span> <b>${fmtMoney(pool)}</b>${hm.carry > 0 ? ` <span class="g-hero-carry">(+${fmtMoney(hm.carry)} з минулих)</span>` : ''}</p>` : '';
      const limits = state.settings.categoryLimits || {}, spentCat = limitSpentMap(filterByPeriod(state.expenses));
      const buf = bufferInfo(), limLeft = Object.keys(limits).filter(c => Number(limits[c]) > 0).reduce((t, c) => t + Math.max(0, Number(limits[c]) - (spentCat[c] || 0)), 0) + (buf ? Math.max(0, buf.left) : 0);
      const limLine = !limLeft ? '' : card >= limLeft
        ? `<span class="g-hero-lim g-hero-lim-ok">Ліміти: вистачає</span>`
        : `<span class="g-hero-lim g-hero-lim-bad">Ліміти: бракує ${fmtMoney(limLeft - Math.max(0, card))}</span>`;
      // v6.32: гроші на день, прогноз, серія — лише коли на екрані поточний місяць і є гроші
      const today2 = getTodayString(), dp = has && card > 0 && today2 >= hm.from && today2 <= hm.to ? dailyPlan(state, today2) : null;
      const dayHtml = !dp ? '' : `<p class="g-hero-day"><b>≈ ${fmtMoney(dp.perDay)} на день</b> · ще ${dp.left} ${dayWord(dp.left)}</p>`
        + (dp.fc ? (dp.fc.ok ? `<p class="g-hero-sub">Якщо так і далі — на ${fmtDay(dp.to)} лишиться ~${fmtMoney(dp.fc.end)}</p>`
          : `<p class="g-hero-fc-bad">Якщо витрачати як зараз (${fmtMoney(dp.avg).replace(/\s/g, '\u00a0')}/\u2060день), гроші закінчаться ~${fmtDay(dp.fc.runout).replace(' ', '\u00a0')}</p>`) : '')
        + (dp.streak >= 2 ? `<p class="g-hero-streak">${ICON('sparkle', 15)}<span>${dp.streak} ${dayWord(dp.streak)} поспіль у межах</span></p>` : '');
      const cardLine = budget ? '' : `<p class="g-hero-sub">Коли хтось скине гроші на спільну картку, запишіть це — і тут буде видно, скільки ще можна витратити.</p>`;
      host.innerHTML = `
        <div class="g-hero">
          ${has && card < 0 ? `<div class="g-hero-label g-over">${ICON('alert', 16)}<span>${esc(heroLabel)}</span></div>` : `<div class="g-hero-label">${esc(heroLabel)}</div>`}
          ${has ? `<div class="g-num" style="font-size:52px;line-height:1.05;margin-top:4px">${card < 0 ? '−' : ''}${fmtMoney(Math.abs(card))}</div>${seg}${legend}${dayHtml}${limLine}${staleNote()}` : ''}
          ${budget ? '' : `<div style="font-size:24px;font-weight:800;line-height:1.2;margin-top:6px">Внесків на картку ще немає</div><button type="button" class="g-btn-sm" style="margin-top:10px" onclick="window.openSimple ? openSimple('put') : openQuickAdd()">Записати внесок</button>`}
          ${cardLine}
        </div>
        ${limitTagsHtml()}
        ${compareHtml()}
        ${strip}${upHtml}`;
    }

    // v6.35: скільки днів поточного місяця минуло (для чесного порівняння); 0 — місяць не поточний
    function sameDaysOf(key) {
      const today = getTodayString(), from = monthFrom(key);
      return today >= from && today <= monthEnd(key) ? daysFromTo(from, today) + 1 : 0;
    }
    function compareHtml() {
      const key = monthRange().key, prev = monthKeys(key, 2)[0], days = sameDaysOf(key);
      if (days && days < 3) return '';
      const g = categoryGrowth(state, key, prev, days), cur = g.reduce((t, r) => t + r.cur, 0), was = g.reduce((t, r) => t + r.prev, 0);
      if (!cur || !was) return '';
      const sign = v => (v > 0 ? '+' : v < 0 ? '−' : '') + fmtMoney(Math.abs(v)), pct = Math.round((cur - was) / was * 100);
      const pick = g.filter(r => r.delta > 0).slice(0, 2).concat(g.filter(r => r.delta < 0).slice(-1));
      const row = (l, v, b) => `<div class="flex items-baseline justify-between gap-3 py-1.5 border-t text-sm"><span class="min-w-0 truncate${b ? ' font-semibold' : ''}">${esc(l)}</span><b class="g-num whitespace-nowrap ${v > 0 ? 'text-rose-600' : v < 0 ? 'text-emerald-600' : ''}">${sign(v)}</b></div>`;
      return `<div class="bg-white dark:bg-slate-800/80 rounded-2xl p-4" data-fold="0">
        <div class="flex items-center justify-between mb-1"><h3 class="text-sm">${days ? `Проти минулого місяця, за перші ${days} ${dayWord(days)}` : 'Проти минулого місяця'}</h3><button type="button" onclick="switchTab('analytics')" class="text-xs font-semibold text-pink-600 min-h-[36px] px-2">Усе</button></div>
        ${pick.map(r => row(r.cat, Math.round(r.delta))).join('')}${row('Разом' + (pct ? ` (${pct > 0 ? '+' : '−'}${Math.abs(pct)}%)` : ''), Math.round(cur - was), true)}</div>`;
    }

    // v5: ліміти категорій як кольорові цінники — зелений є запас, жовтий мало, червоний вичерпано
    function limitTagsHtml() {
      const limits = state.settings.categoryLimits || {}, spent = limitSpentMap(filterByPeriod(state.expenses));
      const rows = Object.keys(limits).filter(c => Number(limits[c]) > 0).map(c => {
        const lim = Number(limits[c]), left = Math.round((lim - (spent[c] || 0)) * 100) / 100;
        return { c, lim, left, ratio: left / lim };
      }).sort((a, b) => a.ratio - b.ratio).slice(0, 6);
      const buf = bufferInfo();
      if (!rows.length && !buf) return '';
      // v6.30: цінник «Поза лімітами»; червоний, якщо на ліміти вже бракує грошей на картці
      const out = outsideLimits(), limLeft = rows.reduce((t, r) => t + Math.max(0, r.left), 0) + (buf ? Math.max(0, buf.left) : 0), short = limLeft > Math.max(0, heroMoney().card);
      const outTag = out.total > 0 ? `<div class="g-ltag g-ltag-${short ? 'bad' : 'warn'}"><span class="g-ltag-fill" style="--fill:0%" aria-hidden="true"><i></i><i></i><i></i></span><span class="g-ltag-cat">Без ліміту</span><span class="g-num g-ltag-sum">${fmtMoney(out.total)}</span><span class="g-ltag-note">${esc(out.rows.slice(0, 2).map(r => r.over ? r.c + ': понад ліміт' : r.c).join(' · ') + (out.rows.length > 2 ? ' · …' : ''))}</span></div>` : '';
      const tag = r => {
        const st = r.left <= 0 ? 'bad' : r.ratio <= 0.2 ? 'warn' : 'ok';
        // v6.29: стан словами, не лише кольором
        const note = r.left < 0 ? 'понад ліміт на ' + fmtMoney(-r.left) : r.left === 0 ? 'вичерпано' : (st === 'warn' ? 'мало: лишилось з ' : 'лишилось з ') + fmtMoney(r.lim);
        const used = Math.round(Math.min(1, Math.max(0, 1 - r.left / r.lim)) * 100);
        return `<div class="g-ltag g-ltag-${st}"><span class="g-ltag-fill" style="--fill:${used}%" aria-hidden="true"><i></i><i></i><i></i></span><span class="g-ltag-cat">${esc(r.c)}</span><span class="g-num g-ltag-sum">${fmtMoney(Math.max(0, r.left))}</span><span class="g-ltag-note">${note}</span></div>`;
      };
      // v6.33: є буфер — замість «Без ліміту» цінник «Непередбачене»; вичерпаний — першим
      const bufTag = buf ? tag({ c: 'Непередбачене', lim: buf.lim, left: buf.left, ratio: buf.left / buf.lim }) : '', bufFirst = buf && buf.left <= 0;
      return `<section aria-labelledby="g-limits-h">
        <div class="g-sec-head"><h2 id="g-limits-h">Ліміти</h2><button type="button" class="g-link" onclick="switchTab('expenses'); setTimeout(() => { const c = document.getElementById('g-limits-edit'); if (c) c.scrollIntoView({ block: 'start' }); }, 120)">Змінити</button></div>
        <div class="g-ltags">${bufFirst ? bufTag : ''}${short && !buf ? outTag : ''}${rows.map(tag).join('')}${buf && !bufFirst ? bufTag : ''}${short || buf ? '' : outTag}</div></section>`;
    }

    // Налаштування: ініціали чи емодзі

    onPersonal(function () {
      ['p1', 'p2'].forEach(k => {
        const html = mono(k) + `<span>${esc(nameOf(k))}</span>`;
        ['btn-' + k].forEach(id => { const b = document.getElementById(id); if (b) b.innerHTML = html; });
      });
    });

    onRender(function () {
      setupGraphicDashboard();
      renderGraphicHero();
      const am = document.getElementById('avatar-mode');
      if (am) am.value = state.settings.avatarMode === 'emoji' ? 'emoji' : 'mono';
      restyleNav();
      // iconify() тут не потрібен: він іде наприкінці renderAll (#usbudget-nav-v5), уже після всіх екранів (v6.45.1)
    });
