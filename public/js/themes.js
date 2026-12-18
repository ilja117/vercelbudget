// Двигун тем UsBudget (v6.44.3; до того — <script id="usbudget-theme-engine-js"> в index.html).
// Рожеві теми з талісманами (SKINS, mascotSvg), місячні палітри (THEMES), свята (HOLI), «Глина» (SYM, coinSvg, applyPuffs),
// вибір теми (setThemePref; сховище usbudget_theme). Стилі — css/themes.css. Підключено в <head> синхронно, як і раніше.
(function () {
  'use strict';
  var KEY = 'usbudget_theme';
  // v6.0: рожеві теми з талісманами. Ідентифікатор у сховищі: sk-<id>
  var SKINS = [
    { id: 'bunny', name: 'Зайчик', line: 'М\u2019яко, як зефір', mascot: 'bunny', a: '#B2335F', b: '#FFB8D1' },
    { id: 'cat', name: 'Кошеня', line: 'Тепло й мурчно', mascot: 'cat', a: '#B83A52', b: '#FFB5A3' },
    { id: 'candy', name: 'Цукерка', line: 'Солодкий бюджет', mascot: 'bunny', a: '#A6258B', b: '#FF93C9' },
    { id: 'hamster', name: 'Хом\u2019ячок', line: 'Щічки повні заощаджень', mascot: 'hamster', a: '#B5405A', b: '#FFD9A0' },
    { id: 'mochi', name: 'Мочі', line: 'Круглий і солодкий', mascot: 'hamster', a: '#B0306E', b: '#BDEBD3' }
  ];
  function mascotSvg(kind, size) {
    var ink = '#4A1F33', pk = '#FF8FB4', st = ' stroke="' + ink + '" stroke-width="2.2"';
    var eyes = function (y, dx) { return '<circle cx="' + (24 - dx) + '" cy="' + y + '" r="2.5" fill="' + ink + '"/><circle cx="' + (24 + dx) + '" cy="' + y + '" r="2.5" fill="' + ink + '"/><circle cx="' + (24 - dx + .9) + '" cy="' + (y - .9) + '" r=".9" fill="#fff"/><circle cx="' + (24 + dx + .9) + '" cy="' + (y - .9) + '" r=".9" fill="#fff"/>'; };
    var cheeks = '<ellipse cx="9.8" cy="33.6" rx="4.6" ry="3.2" fill="' + pk + '" opacity=".75"/><ellipse cx="38.2" cy="33.6" rx="4.6" ry="3.2" fill="' + pk + '" opacity=".75"/>';
    var mouth = '<path d="M24 32.6v1M24 33.6q-1.8 1.7-3.4.6M24 33.6q1.8 1.7 3.4.6" fill="none" stroke="' + ink + '" stroke-width="1.5" stroke-linecap="round"/>';
    var inner;
    if (kind === 'hamster') {
      inner = '<circle cx="10.5" cy="16" r="5.2" fill="#fff"' + st + '/><circle cx="37.5" cy="16" r="5.2" fill="#fff"' + st + '/><circle cx="10.5" cy="16.4" r="2.2" fill="' + pk + '"/><circle cx="37.5" cy="16.4" r="2.2" fill="' + pk + '"/>'
        + '<ellipse cx="24" cy="29" rx="19" ry="15.5" fill="#fff"' + st + '/><path d="M16 17.5q8-4.4 16 0q-8 4-16 0z" fill="#FFD9A8"/>'
        + eyes(27, 6.6) + '<ellipse cx="9.8" cy="33.6" rx="4.6" ry="3.2" fill="' + pk + '" opacity=".75"/><ellipse cx="38.2" cy="33.6" rx="4.6" ry="3.2" fill="' + pk + '" opacity=".75"/>'
        + '<ellipse cx="24" cy="31.2" rx="1.7" ry="1.2" fill="' + ink + '"/>' + mouth.replace('M24 32.6v1', 'M24 32.4v1.2')
        + '<path d="M34 43.5q3-3.6 6.2-2.4q-1 3.8-6.2 2.4z" fill="#E8B96B" stroke="' + ink + '" stroke-width="1.6" stroke-linejoin="round"/>';
    } else if (kind === 'cat') {
      inner = '<path d="M10.5 22 9 7.5 21 15.5z" fill="#fff"' + st + ' stroke-linejoin="round"/><path d="M37.5 22 39 7.5 27 15.5z" fill="#fff"' + st + ' stroke-linejoin="round"/><path d="M12.5 18.5 12 11.5 17 15z" fill="' + pk + '"/><path d="M35.5 18.5 36 11.5 31 15z" fill="' + pk + '"/>'
        + '<ellipse cx="24" cy="29" rx="19" ry="15.5" fill="#fff"' + st + '/><path d="M6 30 1.5 28.5M6 34 2 35.5M42 30l4.5-1.5M42 34l4 1.5" stroke="' + ink + '" stroke-width="1.5" stroke-linecap="round"/>'
        + eyes(27, 6.6) + cheeks + '<ellipse cx="24" cy="31.2" rx="1.7" ry="1.2" fill="' + ink + '"/>' + mouth.replace('M24 32.6v1', 'M24 32.4v1.2');
    } else {
      inner = '<ellipse cx="16.5" cy="12" rx="4.6" ry="10.5" transform="rotate(-9 16.5 12)" fill="#fff"' + st + '/><ellipse cx="31.5" cy="12" rx="4.6" ry="10.5" transform="rotate(9 31.5 12)" fill="#fff"' + st + '/><ellipse cx="16.7" cy="12.5" rx="1.9" ry="6.6" transform="rotate(-9 16.7 12.5)" fill="' + pk + '"/><ellipse cx="31.3" cy="12.5" rx="1.9" ry="6.6" transform="rotate(9 31.3 12.5)" fill="' + pk + '"/>'
        + '<ellipse cx="24" cy="29" rx="19" ry="15.5" fill="#fff"' + st + '/>' + eyes(27, 6.6) + cheeks + '<ellipse cx="24" cy="31.2" rx="1.7" ry="1.2" fill="' + ink + '"/>' + mouth.replace('M24 32.6v1', 'M24 32.4v1.2');
    }
    return '<svg class="g-mascot" width="' + size + '" height="' + size + '" viewBox="0 0 48 48" aria-hidden="true">' + inner + '</svg>';
  }
  var SYM = {
    leaf: '<path fill="currentColor" d="M12 2C7 5.5 4 9.5 4 13.5c0 4 3.4 7 8 8.5 4.6-1.5 8-4.5 8-8.5C20 9.5 17 5.5 12 2z"/><path d="M12 21V8M12 14l-3-3M12 17l3-3" stroke="rgba(255,255,255,.6)" stroke-width="1.3" fill="none" stroke-linecap="round"/>',
    heart: '<path fill="currentColor" d="M12 21.5S3.5 16 3.5 9.8A4.8 4.8 0 0 1 12 7a4.8 4.8 0 0 1 8.5 2.8C20.5 16 12 21.5 12 21.5z"/>',
    snow: '<g stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"><path d="M12 2.5v19M3.8 7.2l16.4 9.6M3.8 16.8L20.2 7.2"/><path d="M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5"/></g>',
    sprout: '<g fill="currentColor"><path d="M11 22v-9h2v9z"/><path d="M12 13C12 8.5 15 5.5 21 5.5c0 5-3 7.5-9 7.5z"/><path d="M12 16c0-3.5-2.4-6-7-6 0 4 2.4 6 7 6z"/></g>',
    flower: '<g fill="currentColor"><circle cx="12" cy="5.6" r="3.7"/><circle cx="12" cy="5.6" r="3.7" transform="rotate(72 12 12)"/><circle cx="12" cy="5.6" r="3.7" transform="rotate(144 12 12)"/><circle cx="12" cy="5.6" r="3.7" transform="rotate(216 12 12)"/><circle cx="12" cy="5.6" r="3.7" transform="rotate(288 12 12)"/></g><circle cx="12" cy="12" r="2.6" fill="#fff" fill-opacity=".85"/>',
    sun: '<g stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"><circle cx="12" cy="12" r="4.6" fill="currentColor" stroke="none"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/></g>',
    wave: '<g stroke="currentColor" stroke-width="2.4" stroke-linecap="round" fill="none"><path d="M2.5 9c2.4-3 4.8-3 7.2 0s4.8 3 7.2 0 3-2 4.6-1.2M2.5 16c2.4-3 4.8-3 7.2 0s4.8 3 7.2 0 3-2 4.6-1.2"/></g>',
    fir: '<path fill="currentColor" d="M12 2l5.2 7.5h-3L19.5 17h-5.3v5H9.8v-5H4.5l5.3-7.5h-3z"/>',
    egg: '<path fill="currentColor" d="M12 2.5c-3.6 0-7 6.2-7 11a7 7 0 0 0 14 0c0-4.8-3.4-11-7-11z"/><path d="M5.6 12.5l2.6-1.6 1.9 1.6 1.9-1.6 1.9 1.6 1.9-1.6 2.6 1.6" stroke="rgba(255,255,255,.8)" stroke-width="1.5" fill="none" stroke-linejoin="round"/>',
    pumpkin: '<g fill="currentColor"><ellipse cx="12" cy="14" rx="9" ry="7.5"/><path d="M11 6.5c0-2 1-3.5 3-4l.6 1.2c-1.3.5-1.8 1.5-1.8 2.8z"/></g><path d="M12 7.5v13M7.6 8.8c-1.4 3.4-1.4 7.2 0 10.6M16.4 8.8c1.4 3.4 1.4 7.2 0 10.6" stroke="rgba(255,255,255,.5)" stroke-width="1.2" fill="none"/>',
    cake: '<g fill="currentColor"><rect x="4" y="11" width="16" height="10" rx="2.5"/><rect x="11" y="5.5" width="2" height="4.5" rx="1"/><path d="M12 1.5c1.3 1.4 1.3 2.6 0 3.3-1.3-.7-1.3-1.9 0-3.3z"/></g><path d="M4.2 15.2c1.9 1.4 3.8 1.4 5.2 0s3.6 1.4 5.2 0 3.6 0 5.2 0" stroke="rgba(255,255,255,.75)" stroke-width="1.5" fill="none"/>',
    rings: '<g stroke="currentColor" stroke-width="2.4" fill="none"><circle cx="9" cy="14.5" r="5.5"/><circle cx="15" cy="14.5" r="5.5"/></g><path fill="currentColor" d="M9.2 4.6L11 2.5h2l1.8 2.1L12 7.6z"/>',
    tulip: '<g fill="currentColor"><path d="M7 3.5l2.5 3L12 2.5l2.5 4L17 3.5V9a5 5 0 0 1-10 0z"/><path d="M11.2 13.5h1.6V22h-1.6z"/><path d="M12 19.5c-2-3-5-3.5-7-3 .8 3 3.5 4.5 7 4.5zM12 19.5c2-3 5-3.5 7-3-.8 3-3.5 4.5-7 4.5z"/></g>',
    rhombus: '<g fill="currentColor"><path d="M12 1.5l4 4-4 4-4-4z"/><path d="M12 14.5l4 4-4 4-4-4z"/><path d="M5.5 8l4 4-4 4-4-4z"/><path d="M18.5 8l4 4-4 4-4-4z"/></g>',
    scroll: '<path fill="currentColor" d="M6 3h11a3 3 0 0 1 3 3v1h-4v12a2 2 0 0 1-2 2H6a3 3 0 0 1-3-3v-1h3z"/><path d="M9 8h4M9 11.5h4M9 15h3" stroke="rgba(255,255,255,.8)" stroke-width="1.5" stroke-linecap="round"/>',
    shield: '<path fill="currentColor" d="M12 2l8 3v6c0 5-3.4 9.3-8 11-4.6-1.7-8-6-8-11V5z"/><path d="M8.5 12l2.5 2.5 4.5-5" stroke="rgba(255,255,255,.85)" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    gift: '<g fill="currentColor"><rect x="3.5" y="9" width="17" height="4" rx="1"/><rect x="5" y="13" width="14" height="8.5" rx="1.5"/><path d="M12 9c-1-3.5-5-5-6-3s2.5 3 6 3zM12 9c1-3.5 5-5 6-3s-2.5 3-6 3z"/></g><path d="M12 9v12.5" stroke="rgba(255,255,255,.8)" stroke-width="1.6"/>',
    wheat: '<g fill="currentColor"><path d="M11.2 22V8h1.6v14z"/><ellipse cx="12" cy="4.6" rx="1.8" ry="3"/><ellipse cx="9" cy="9" rx="1.6" ry="3" transform="rotate(-35 9 9)"/><ellipse cx="15" cy="9" rx="1.6" ry="3" transform="rotate(35 15 9)"/><ellipse cx="9" cy="13.6" rx="1.6" ry="3" transform="rotate(-35 9 13.6)"/><ellipse cx="15" cy="13.6" rx="1.6" ry="3" transform="rotate(35 15 13.6)"/></g>'
  };
  var SYM_OF = { january: 'snow', february: 'heart', march: 'sprout', april: 'flower', may: 'flower', june: 'sun', july: 'wave', august: 'sun', september: 'leaf', october: 'leaf', november: 'leaf', december: 'fir' };
  function symSvg(name, cls, style) { return '<svg class="' + cls + '" style="' + style + '" viewBox="0 0 24 24" aria-hidden="true">' + SYM[name] + '</svg>'; }
  // Монетка-талісман місяців: личко й символ місяця на «капелюшку»
  function coinSvg(sym, size, col) {
    return '<svg class="g-mascot" width="' + size + '" height="' + size + '" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="25" r="20" fill="#FFD43B" stroke="#E0A800" stroke-width="3"/><circle cx="24" cy="25" r="14.5" fill="none" stroke="#E0A800" stroke-width="1.5" stroke-dasharray="2 3" opacity=".7"/><ellipse cx="18" cy="23" rx="2.2" ry="3" fill="#2A1E17"/><ellipse cx="30" cy="23" rx="2.2" ry="3" fill="#2A1E17"/><circle cx="13.5" cy="29" r="3" fill="#FF7A66" opacity=".55"/><circle cx="34.5" cy="29" r="3" fill="#FF7A66" opacity=".55"/><path d="M20 30q4 4.5 8 0" stroke="#2A1E17" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M13 14a14 14 0 0 1 9-5" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".7"/>'
      + (sym ? '<svg x="29" y="-2" width="20" height="20" viewBox="0 0 24 24" class="g-sym-halo" aria-hidden="true"><g stroke="currentColor" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">' + (SYM[sym] || '') + '</g></svg>' : '')
      + '<svg x="29" y="-2" width="20" height="20" viewBox="0 0 24 24" style="color:' + (col || 'var(--g-nav)') + '">' + (SYM[sym] || '') + '</svg></svg>';
  }
  var PUFFS = [[1, 18, 52, 0], [88, 8, 42, -1.4], [90, 40, 56, -2.6], [2, 52, 40, -.8], [86, 74, 48, -2], [5, 86, 44, -3.2]];
  var FALLS = [[6, 16, 19, 2], [18, 22, 24, 14], [31, 14, 21, 7], [47, 20, 26, 19], [60, 15, 20, 4], [72, 24, 28, 11], [84, 17, 22, 16], [94, 13, 18, 9]];
  function applyPuffs(name) {
    var host = document.getElementById('g-puffs');
    if (!host) { host = document.createElement('div'); host.id = 'g-puffs'; host.setAttribute('aria-hidden', 'true'); document.body.appendChild(host); }
    if (host.getAttribute('data-sym') === name) return;
    host.setAttribute('data-sym', name);
    host.innerHTML = PUFFS.map(function (p) { return symSvg(name, '', 'left:' + p[0] + '%;top:' + p[1] + '%;width:' + p[2] + 'px;height:' + p[2] + 'px;animation-delay:' + p[3] + 's'); }).join('')
      + FALLS.map(function (f) { return symSvg(name, 'g-fall', 'left:' + f[0] + '%;width:' + f[1] + 'px;height:' + f[1] + 'px;animation-duration:' + f[2] + 's;animation-delay:-' + f[3] + 's'); }).join('');
  }
  function skinOf(p) { if (p.indexOf('sk-') !== 0) return null; for (var i = 0; i < SKINS.length; i++) { if ('sk-' + SKINS[i].id === p) return SKINS[i]; } return null; }
  var THEMES = [
    { id: 'january', name: 'Січень', emoji: '❄️', line: 'Новий рік — нові плани', a: '#1D4E89', b: '#BFE3FF' },
    { id: 'february', name: 'Лютий', emoji: '💝', line: 'Місяць закоханих', a: '#A33A5F', b: '#FFC2D4' },
    { id: 'march', name: 'Березень', emoji: '🌱', line: 'Весна починається', a: '#4B6B2E', b: '#F6E27A' },
    { id: 'april', name: 'Квітень', emoji: '🌷', line: 'Час цвітіння', a: '#2F7D4F', b: '#FFC8DD' },
    { id: 'may', name: 'Травень', emoji: '🌸', line: 'Бузок і цвіт', a: '#8E3B8F', b: '#E9F5A9' },
    { id: 'june', name: 'Червень', emoji: '☀️', line: 'Сонячний червень', a: '#B35C00', b: '#FFE066' },
    { id: 'july', name: 'Липень', emoji: '🌊', line: 'Теплий липень', a: '#0B7477', b: '#FFD23F' },
    { id: 'august', name: 'Серпень', emoji: '🌾', line: 'Золоте літо', a: '#1F5FA8', b: '#F5C842' },
    { id: 'september', name: 'Вересень', emoji: '🍎', line: 'Новий сезон', a: '#2E5E4E', b: '#F4C95D' },
    { id: 'october', name: 'Жовтень', emoji: '🍁', line: 'Золота осінь', a: '#A8431E', b: '#F2B544' },
    { id: 'november', name: 'Листопад', emoji: '🍂', line: 'Затишний листопад', a: '#5A4636', b: '#E8C9A0' },
    { id: 'december', name: 'Грудень', emoji: '🎄', line: 'Святковий грудень', a: '#16503A', b: '#FFB3AB' }
  ];
  // v6.41: свята — у «Авто» мають перевагу над темою місяця у свої дні
  var HOLI = [
    { id: 'h-newyear', name: 'Новий рік', line: 'Святкові дні разом', a: '#14213D', b: '#E9C46A', sym: 'fir' },
    { id: 'h-valentine', name: 'День закоханих', line: 'Любов без перевитрат', a: '#B8325A', b: '#FFC2D4', sym: 'heart' },
    { id: 'h-easter', name: 'Великдень', line: 'Світлого свята', a: '#7A5A12', b: '#E8F0B8', sym: 'egg' },
    { id: 'h-independence', name: 'Незалежність', line: 'Слава Україні!', a: '#0057B7', b: '#FFD500', sym: 'wheat' },
    { id: 'h-halloween', name: 'Хелловін', line: 'Солодощі без перевитрат', a: '#3D2A5C', b: '#FF8C2B', sym: 'pumpkin' },
    { id: 'h-womens', name: '8 Березня', line: 'Весняного настрою', a: '#6E3F94', b: '#F6E27A', sym: 'flower' },
    { id: 'h-mother', name: 'День матері', line: 'Дякуємо за турботу', a: '#8C3F7A', b: '#FFD9C7', sym: 'tulip' },
    { id: 'h-vyshyvanka', name: 'Вишиванка', line: 'Носимо свою історію', a: '#A3222A', b: '#F3E6D3', sym: 'rhombus' },
    { id: 'h-constitution', name: 'Конституція', line: 'З Днем Конституції!', a: '#0057B7', b: '#9BD1FF', sym: 'scroll' },
    { id: 'h-defenders', name: 'Захисники', line: 'Дякуємо захисникам і захисницям', a: '#3F5A2E', b: '#FFD500', sym: 'shield' },
    { id: 'h-nicholas', name: 'Миколай', line: 'Час подарунків', a: '#1D4E89', b: '#FFC9B8', sym: 'gift' },
    { id: 'h-bday', name: 'День народження', line: 'Святкуємо!', a: '#B83A0C', b: '#FFE066', sym: 'cake' },
    { id: 'h-anniversary', name: 'Річниця', line: 'Разом — найкраще', a: '#A8456F', b: '#FFD6E3', sym: 'rings' }
  ];
  HOLI.forEach(function (h) { SYM_OF[h.id] = h.sym; });
  function easterOf(y) { var a = y % 4, b = y % 7, c = y % 19, d = (19 * c + 15) % 30, e = (2 * a + 4 * b - d + 34) % 7; return new Date(y, Math.floor((d + e + 114) / 31) - 1, ((d + e + 114) % 31) + 1 + 13); }
  function holidayOn(now) {
    var y = now.getFullYear(), m = now.getMonth() + 1, d = now.getDate(), md = (m < 10 ? '0' : '') + m + '-' + (d < 10 ? '0' : '') + d;
    var st = null; try { st = (typeof state !== 'undefined' && state && state.settings) || null; } catch (e) {}
    var same = function (v) { return !!v && String(v).slice(5, 10) === md; };
    var H = function (id) { for (var i = 0; i < HOLI.length; i++) if (HOLI[i].id === id) return HOLI[i]; return null; };
    if (st && same(st.anniversaryDate)) return H('h-anniversary');
    if (st && (same(st.partner1Bday) || same(st.partner2Bday))) return H('h-bday');
    var day = new Date(y, now.getMonth(), d), ea = easterOf(y), diff = Math.round((day - ea) / 864e5);
    if ((m === 12 && d >= 20) || (m === 1 && d <= 7)) return H('h-newyear');
    if (m === 2 && d >= 10 && d <= 14) return H('h-valentine');
    var nth = function (mo, wd, n) { var sh = (wd - new Date(y, mo, 1).getDay() + 7) % 7; return 1 + sh + (n - 1) * 7; };
    if (m === 3 && d >= 6 && d <= 8) return H('h-womens');
    if (m === 5 && (d === nth(4, 0, 2) || d === nth(4, 0, 2) - 1)) return H('h-mother'); // друга неділя травня й субота перед нею
    if (m === 5 && d === nth(4, 4, 3)) return H('h-vyshyvanka'); // третій четвер травня
    if (m === 6 && (d === 27 || d === 28)) return H('h-constitution');
    if ((m === 9 && d === 30) || (m === 10 && d === 1)) return H('h-defenders');
    if (m === 12 && (d === 5 || d === 6)) return H('h-nicholas');
    if (diff >= -3 && diff <= 3) return H('h-easter');
    if (m === 8 && d >= 20 && d <= 24) return H('h-independence');
    if (m === 10 && d >= 25) return H('h-halloween');
    return null;
  }
  window.usbHolidayCoin = function (size) { var h = holidayOn(new Date()); return h ? coinSvg(h.sym, size || 40, h.a) : ''; };
  var BY_MONTH = { 0: 'january', 1: 'february', 2: 'march', 3: 'april', 4: 'may', 5: 'june', 6: 'july', 7: 'august', 8: 'september', 9: 'october', 10: 'november', 11: 'december' };
  var BASE = ['#111111', '#FFD43B', '#8CCB2E', '#FF7A66', '#5B8DEF', '#A98BE8', '#8A8F98', '#2BB3A8', '#F29D38'];
  function lighten(hex, f) {
    var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    function c(v) { return Math.round(v + (255 - v) * f); }
    return '#' + ((1 << 24) + (c(r) << 16) + (c(g) << 8) + c(b)).toString(16).slice(1);
  }
  window.usbChartColors = function () {
    var sk = skinOf(pref());
    if (sk) return [sk.a, sk.b, '#8CCB2E', '#FF7A66', '#B79CF0', '#F29D38', '#2BB3A8', '#8A8F98', '#5B8DEF'];
    var t = current();
    if (!t) return document.documentElement.classList.contains('dark') ? ['#F2F2EE'].concat(BASE.slice(1)) : BASE;
    var dark = document.documentElement.classList.contains('dark');
    return [dark ? lighten(t.a, 0.3) : t.a, dark ? lighten(t.b, 0.1) : t.b].concat(BASE.slice(2));
  };

  function pref() { try { return localStorage.getItem(KEY) || 'off'; } catch (e) { return 'off'; } }
  function find(id) { var all = THEMES.concat(HOLI); for (var i = 0; i < all.length; i++) { if (all[i].id === id) return all[i]; } return null; }
  function byCalendar() { return holidayOn(new Date()) || find(BY_MONTH[new Date().getMonth()]); }
  // «Без сезонності» (v6.14) — та сама «Глина» з постійною палітрою plain і монеткою без символу
  var PLAIN = { id: 'plain', name: 'Без сезонності', emoji: '⚪', line: 'Бюджет для двох', a: '#2E2A24', b: '#FFDB6E' };
  function current() { var p = pref(); if (skinOf(p)) return null; if (p === 'off') return PLAIN; return p === 'auto' ? byCalendar() : find(p); }
  function apply() {
    var t = current();
    document.documentElement.classList.add('g-seasons');
    var sk = skinOf(pref());
    if (sk) document.documentElement.setAttribute('data-skin', sk.id); else document.documentElement.removeAttribute('data-skin');
    if (t) document.documentElement.setAttribute('data-season', t.id);
    else document.documentElement.removeAttribute('data-season');
    var emoji = t ? t.emoji : '💕';
    var logo = document.getElementById('app-logo'); if (logo) logo.innerHTML = sk ? mascotSvg(sk.mascot, 40) : t ? coinSvg(SYM_OF[t.id], 40) : '<svg width="32" height="32" viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="12" r="7" style="fill:var(--g-pop)"></circle><circle cx="15" cy="12" r="7" style="fill:var(--g-hero)" opacity="0.92"></circle></svg>';
    // v6.73.2: 384, а не 64 — Safari растеризує SVG-тло за його розміром, і на старті та в картці талісман був розмитий
    var heroM = sk ? mascotSvg(sk.mascot, 384) : t ? coinSvg(SYM_OF[t.id], 384, t.a) : '';
    document.documentElement.style.setProperty('--g-hero-mascot', heroM ? 'url("data:image/svg+xml,' + encodeURIComponent(heroM.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')) + '")' : 'none');
    if (document.body) applyPuffs(sk ? 'heart' : (t && SYM_OF[t.id]) || 'heart');
    var sub = document.getElementById('app-subtitle'); if (sub) sub.textContent = sk ? sk.line : t ? t.line : 'Бюджет для двох';
    var link = document.querySelector('link[rel~="icon"]');
    if (!link) { link = document.createElement('link'); link.rel = 'icon'; document.head.appendChild(link); }
    link.href = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24" rx="6" fill="#111"/><circle cx="9.5" cy="12" r="5.5" fill="#D4F25C"/><circle cx="14.5" cy="12" r="5.5" fill="#2A3FD1" opacity=".92"/></svg>');
  }
  // v6.40: три групи — автоматично, тваринки, місяці (монетки); кольори теми на плитці, вибрана — з галочкою
  function buildPicker() {
    var host = document.getElementById('theme-picker');
    if (!host) return;
    host.className = 'g-tp';
    var p = pref(), cal = byCalendar();
    var tick = '<span class="g-tp-tick" aria-hidden="true"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>';
    var strip = function (a, b) { return '<span class="g-tp-strip" aria-hidden="true"><i style="background:' + a + '"></i><i style="background:' + b + '"></i></span>'; };
    var card = function (id, icon, label, sub, sw) {
      var on = id === p;
      return '<button type="button" onclick="setThemePref(\'' + id + '\')" class="g-tp-card' + (on ? ' is-on' : '') + '" aria-pressed="' + on + '">' + (on ? tick : '')
        + '<span class="g-tp-ic">' + icon + '</span><span class="g-tp-txt"><b>' + label + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</span>' + (sw ? strip(sw[0], sw[1]) : '') + '</button>';
    };
    var calIc = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>';
    var offIc = '<svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="12" r="7" fill="' + PLAIN.a + '"/><circle cx="15" cy="12" r="7" fill="' + PLAIN.b + '" opacity=".92"/></svg>';
    host.innerHTML = '<h4 class="g-tp-h">Автоматично</h4><div class="g-tp-row">'
      + card('auto', calIc, 'Авто за календарем', cal ? 'зараз: ' + cal.name : 'цього місяця стандартна тема', cal ? [cal.a, cal.b] : null)
      + card('off', offIc, 'Без сезонності', 'одні кольори щомісяця', [PLAIN.a, PLAIN.b]) + '</div>'
      + '<h4 class="g-tp-h">Тваринки</h4><div class="g-tp-skins">'
      + SKINS.map(function (k) { var on = 'sk-' + k.id === p; return '<button type="button" onclick="setThemePref(\'sk-' + k.id + '\')" class="g-tp-mon' + (on ? ' is-on' : '') + '" aria-pressed="' + on + '" title="' + k.line + '">' + (on ? tick : '') + mascotSvg(k.mascot, 34) + '<span>' + k.name + '</span>' + strip(k.a, k.b) + '</button>'; }).join('') + '</div>'
      + '<h4 class="g-tp-h">Свята</h4><div class="g-tp-skins">'
      + HOLI.map(function (t) { var on = t.id === p; return '<button type="button" onclick="setThemePref(\'' + t.id + '\')" class="g-tp-mon' + (on ? ' is-on' : '') + '" aria-pressed="' + on + '" title="' + t.line + '">' + (on ? tick : '') + coinSvg(t.sym, 30, t.a) + '<span>' + t.name + '</span>' + strip(t.a, t.b) + '</button>'; }).join('') + '</div>'
      + '<h4 class="g-tp-h">Місяці</h4><div class="g-tp-months">'
      + THEMES.map(function (t) { var on = t.id === p; return '<button type="button" onclick="setThemePref(\'' + t.id + '\')" class="g-tp-mon' + (on ? ' is-on' : '') + '" aria-pressed="' + on + '">' + (on ? tick : '') + coinSvg(SYM_OF[t.id], 30, t.a) + '<span>' + t.name + '</span>' + strip(t.a, t.b) + '</button>'; }).join('') + '</div>';
  }
  window.setThemePref = function (v) { try { localStorage.setItem(KEY, v); } catch (e) {} apply(); buildPicker(); if (typeof renderAll === 'function') renderAll(); };
  apply();
  window.setInterval(apply, 6 * 60 * 60 * 1000);
  window.usbThemeApply = function () { var t = current(), want = t ? t.id : null; if (want !== document.documentElement.getAttribute('data-season')) { apply(); buildPicker(); } };
  document.addEventListener('DOMContentLoaded', function () { apply(); buildPicker(); });
}());
