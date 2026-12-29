// UsBudget service worker: робота без інтернету та сповіщення
const CACHE = 'usbudget-v6.84.0';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icons/coin-icon-192.png', './icons/coin-icon-512.png', './icons/coin-badge-96.png', './i18n.js', './tw.css', './css/app.css?v=6246117d0c', './css/themes.css?v=ee2499e8e3', './css/addons.css?v=cec44676c3', './js/calc.js?v=d85e14dc95', './js/sync.js?v=b49359b431', './js/core.js?v=00f1e57204', './js/base.js?v=560ed5d1f6', './js/dash.js?v=a7552b4df1', './js/edit.js?v=f0da236475', './js/app.js?v=5ff680c326', './js/themes.js?v=8e1f1d7b35', './js/home.js?v=efa56f0adc', './js/records.js?v=174ef7549c', './js/debts.js?v=d6e8edaf94', './js/recurring.js?v=5ef4b7e31a', './js/goals.js?v=1c66a5539a', './js/analytics.js?v=8df2a28c6b', './js/settings.js?v=f5a136f58d', './js/personal.js?v=c2abfdc9b7', './js/addons/nav.js?v=ab0c80563e', './js/addons/import.js?v=87fcd68251', './js/addons/fold.js?v=544f07a17e', './js/addons/simple.js?v=8e03f4a546', './js/addons/inbox.js?v=872a320735', './js/addons/msum.js?v=23c2e48e1f', './js/addons/convert.js?v=b6a46e38b3', './js/addons/tidy.js?v=7f155ceb12', './js/addons/settings-order.js?v=663c60c98f', './js/addons/fx.js?v=928e0aeb91', './js/addons/desk.js?v=5441b827a1', './js/addons/box.js?v=d5d5bab5d6', './js/addons/ledger.js?v=b25b7daee2', './js/addons/guard.js?v=53183a34b7', './js/addons/usage.js?v=3712bfba49', './js/addons/payday.js?v=358eba4b90', './js/addons/split.js?v=ba7fd65880', './js/addons/forecast.js?v=4ae41761fd', './js/addons/react.js?v=43b9bcd481', './js/addons/goalpay.js?v=45677ab30b', './js/addons/shared.js?v=6c8c12a65d', './js/addons/limits.js?v=ec91489e6b', './js/addons/layout.js?v=130c00d800', './js/addons/a11y.js?v=0e949d6b3d'];

// v6.46.0: файли з ?v=<хеш вмісту> незмінні — якщо такий уже є в старій пам'яті, беремо звідти, а не з мережі (оновлення качає лише змінене)
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(u =>
    (u.includes('?v=') ? caches.match(u) : Promise.resolve(null)).then(hit => hit ? c.put(u, hit) : c.add(u))
  ))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== 'usbudget-share').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  // «Поділитися → UsBudget»: кладемо файл виписки в кеш і відкриваємо імпорт
  if (req.method === 'POST' && new URL(req.url).pathname.endsWith('/share-target')) {
    e.respondWith(req.formData().then(fd => {
      const f = fd.get('file');
      return f ? caches.open('usbudget-share').then(c => c.put('./shared-file', new Response(f, { headers: { 'x-name': encodeURIComponent(f.name || 'file') } }))) : null;
    }).catch(() => null).then(() => Response.redirect('./#import', 303)));
    return;
  }
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Живі дані й серверні функції завжди з мережі
  if (url.hostname.endsWith('firebaseio.com') || url.hostname.endsWith('firebasedatabase.app') || url.hostname.endsWith('googleapis.com') || url.pathname.startsWith('/api/')) return;
  // Сама сторінка: спершу мережа (щоб оновлення приходили одразу), без мережі — збережена копія
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(res => {
      // v6.80: лише справжня сторінка застосунку — інакше «404» ставала копією для роботи без інтернету
      if (res.ok && !res.redirected && /\/(index\.html)?$/.test(url.pathname)) { const copy = res.clone(); caches.open(CACHE).then(c => c.put('./index.html', copy)); }
      return res;
    }).catch(() => caches.match('./index.html')));
    return;
  }
  // Свої файли з ?v=<хеш вмісту> не змінюються: є в пам'яті — віддаємо без мережі (v6.46.0)
  if (url.origin === location.origin && url.searchParams.has('v')) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    })));
    return;
  }
  // Скрипти, шрифти, іконки: збережена копія одразу, оновлення у фоні
  e.respondWith(caches.match(req).then(hit => {
    const net = fetch(req).then(res => {
      if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => hit);
    return hit || net;
  }));
});

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'UsBudget', {
    body: d.body || '', icon: './icons/coin-icon-192.png', badge: './icons/coin-badge-96.png', tag: d.tag || 'usbudget', renotify: true, data: { url: d.url || './' }
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) { if ('focus' in c) { if ('navigate' in c) c.navigate(url).catch(() => {}); return c.focus(); } }
    return self.clients.openWindow(url);
  }));
});
