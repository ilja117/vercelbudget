// UsBudget service worker: робота без інтернету та сповіщення
const CACHE = 'usbudget-v6.57.0';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/badge-96.png', './i18n.js', './tw.css', './css/app.css?v=e89226d881', './css/themes.css?v=ee2499e8e3', './css/addons.css?v=c3f1179a5f', './js/calc.js?v=af6f77c5fb', './js/sync.js?v=d1b660aad5', './js/core.js?v=834cbae360', './js/base.js?v=71cfe7facf', './js/dash.js?v=a7552b4df1', './js/edit.js?v=3caeef4bd9', './js/app.js?v=80027ee00e', './js/themes.js?v=fb6138dd87', './js/home.js?v=bdc9d3c69a', './js/records.js?v=5739b05515', './js/debts.js?v=65b5d287b0', './js/recurring.js?v=0b37690b22', './js/goals.js?v=5af8c64ccc', './js/analytics.js?v=5d88a369e5', './js/settings.js?v=72ee385cbc', './js/personal.js?v=37fca7e8f4', './js/addons/nav.js?v=e8d226418f', './js/addons/import.js?v=f4a774d0e5', './js/addons/fold.js?v=544f07a17e', './js/addons/simple.js?v=63784b02e6', './js/addons/inbox.js?v=e7585306bd', './js/addons/msum.js?v=c20f2c8a74', './js/addons/convert.js?v=b6a46e38b3', './js/addons/tidy.js?v=b56e69436d', './js/addons/settings-order.js?v=663c60c98f', './js/addons/fx.js?v=9b835b4ced', './js/addons/desk.js?v=f07cb5db8d', './js/addons/box.js?v=4cf77621e6', './js/addons/ledger.js?v=627fe0cb82', './js/addons/guard.js?v=35a5a37d5e', './js/addons/usage.js?v=8e61f90fea', './js/addons/payday.js?v=4205a963c0', './js/addons/a11y.js?v=570436084b'];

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
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put('./index.html', copy));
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
    body: d.body || '', icon: './icons/icon-192.png', badge: './icons/badge-96.png', tag: d.tag || 'usbudget', renotify: true, data: { url: d.url || './' }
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
