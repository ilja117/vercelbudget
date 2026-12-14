// UsBudget service worker: робота без інтернету та сповіщення
const CACHE = 'usbudget-v6.67.0';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/badge-96.png', './i18n.js', './tw.css', './css/app.css?v=57be0cf36a', './css/themes.css?v=ee2499e8e3', './css/addons.css?v=7904b11156', './js/calc.js?v=07d720e9db', './js/sync.js?v=d2da055ec2', './js/core.js?v=1e351b4153', './js/base.js?v=eb6ac661fd', './js/dash.js?v=a7552b4df1', './js/edit.js?v=2320592e71', './js/app.js?v=f8f7353baa', './js/themes.js?v=fb6138dd87', './js/home.js?v=e0678b3480', './js/records.js?v=166da0adae', './js/debts.js?v=fe2c84e484', './js/recurring.js?v=b3bfba064f', './js/goals.js?v=009e0cb924', './js/analytics.js?v=376dc616bf', './js/settings.js?v=72ee385cbc', './js/personal.js?v=a3d62e4530', './js/addons/nav.js?v=e8d226418f', './js/addons/import.js?v=f4a774d0e5', './js/addons/fold.js?v=544f07a17e', './js/addons/simple.js?v=0e8d7b4c6c', './js/addons/inbox.js?v=e7585306bd', './js/addons/msum.js?v=c20f2c8a74', './js/addons/convert.js?v=b6a46e38b3', './js/addons/tidy.js?v=1bcb2d897c', './js/addons/settings-order.js?v=663c60c98f', './js/addons/fx.js?v=d783990c58', './js/addons/desk.js?v=f07cb5db8d', './js/addons/box.js?v=4cf77621e6', './js/addons/ledger.js?v=a078a153b8', './js/addons/guard.js?v=53183a34b7', './js/addons/usage.js?v=8e61f90fea', './js/addons/payday.js?v=0da07d1583', './js/addons/split.js?v=709cfbdfaf', './js/addons/react.js?v=43b9bcd481', './js/addons/a11y.js?v=61ca1c9227'];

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
