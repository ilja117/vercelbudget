// Іконки застосунку (v6.72): усміхнена монетка з двох половинок, як у заставці (#usbudget-fx). Запуск: node tools/icons.cjs
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
process.chdir(path.join(__dirname, '..', 'public', 'icons')); // PNG пишуться сюди; SVG-джерела не зберігаємо
// Монетка з заставки (viewBox 48): дві половинки, шов, обличчя, відблиск
const coin = (id, { face = true } = {}) => `
  <defs><clipPath id="${id}l"><rect x="-10" y="-10" width="34" height="70"/></clipPath><clipPath id="${id}r"><rect x="24" y="-10" width="34" height="70"/></clipPath>
  <radialGradient id="${id}g" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
  <g clip-path="url(#${id}l)"><circle cx="24" cy="25" r="20" fill="#FFD43B"/></g>
  <g clip-path="url(#${id}r)"><circle cx="24" cy="25" r="20" fill="#FFB84D"/></g>
  <circle cx="24" cy="25" r="20" fill="url(#${id}g)"/>
  <circle cx="24" cy="25" r="20" fill="none" stroke="#E0A800" stroke-width="2.6"/>
  <circle cx="24" cy="25" r="14.5" fill="none" stroke="#E0A800" stroke-width="1.3" stroke-dasharray="2 3" opacity=".7"/>
  <line x1="24" y1="5.5" x2="24" y2="44.5" stroke="#E0A800" stroke-width="1.6" opacity=".55"/>
  ${face ? `<ellipse cx="18" cy="23" rx="2.2" ry="3" fill="#2A1E17"/><ellipse cx="30" cy="23" rx="2.2" ry="3" fill="#2A1E17"/>
  <circle cx="13.5" cy="29" r="3" fill="#FF7A66" opacity=".55"/><circle cx="34.5" cy="29" r="3" fill="#FF7A66" opacity=".55"/>
  <path d="M20 30q4 4.5 8 0" stroke="#2A1E17" stroke-width="2" fill="none" stroke-linecap="round"/>
  <path d="M13 14a14 14 0 0 1 9-5" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".75"/>` : ''}`;
const HEART = 'M12 21s-8-5.3-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.7-8 11-8 11z';
const full = (s, cy) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs><linearGradient id="bg" x1="0" y1="0" x2=".9" y2="1"><stop offset="0" stop-color="#FFF1C2"/><stop offset="1" stop-color="#FFD36B"/></linearGradient></defs>
  <rect width="512" height="512" fill="url(#bg)"/>
  <ellipse cx="256" cy="${cy + 23 * s}" rx="${15 * s}" ry="${2.4 * s}" fill="#B9770E" opacity=".18"/>
  <g transform="translate(${256 - 24 * s} ${cy - 25 * s}) scale(${s})">${coin('c')}</g>
  <g transform="translate(${256 + 10.5 * s} ${cy - 25 * s - 0.5 * s}) scale(${s * 0.36})"><path d="${HEART}" fill="#FF7A66"/></g>
</svg>`;
const bare = s => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="${s}" height="${s}"><g transform="translate(0 -1)">${coin('f')}</g></svg>`;
// Значок сповіщень (Android): біла монетка з прорізаним обличчям
const badge = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="96" height="96"><defs><mask id="m"><rect width="48" height="48" fill="#fff"/>
  <ellipse cx="18" cy="22" rx="2.6" ry="3.4" fill="#000"/><ellipse cx="30" cy="22" rx="2.6" ry="3.4" fill="#000"/><path d="M19 29q5 5.5 10 0" stroke="#000" stroke-width="3" fill="none" stroke-linecap="round"/></mask></defs>
  <circle cx="24" cy="24" r="21" fill="#fff" mask="url(#m)"/></svg>`;
const out = {
  'icon-512.svg': full(8.4, 262), 'icon-maskable-512.svg': full(6.6, 262), 'favicon.svg': bare(32), 'badge.svg': badge
};

(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  const shot = async (svg, w, file, transparent) => {
    await p.setViewportSize({ width: w, height: w });
    await p.setContent(`<html><body style="margin:0;background:transparent">${svg.replace(/width="\d+" height="\d+"/, `width="${w}" height="${w}"`)}</body></html>`);
    await p.screenshot({ path: file, omitBackground: !!transparent, clip: { x: 0, y: 0, width: w, height: w } });
  };
  await shot(out['icon-512.svg'], 1024, 'coin-icon-1024.png'); // v6.73.2: великий — для екрана запуску, щоб не розтягувався з 512
  await shot(out['icon-512.svg'], 512, 'coin-icon-512.png');
  await shot(out['icon-512.svg'], 192, 'coin-icon-192.png');
  await shot(out['icon-512.svg'], 180, 'coin-apple-touch-icon.png');
  await shot(out['icon-maskable-512.svg'], 512, 'coin-icon-maskable-512.png');
  await shot(out['icon-maskable-512.svg'], 1024, 'coin-icon-maskable-1024.png'); // v6.73.2: заставка й кругла іконка Android
  await shot(out['favicon.svg'], 32, 'coin-favicon-32.png', true);
  await shot(badge, 96, 'coin-badge-96.png', true);
  await b.close();
})();
