// UsBudget service worker: робота без інтернету та сповіщення
const CACHE = 'usbudget-v6.45.10';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/badge-96.png', './i18n.js', './tw.css', './css/app.css?v=6.45.10', './css/themes.css?v=6.45.10', './css/addons.css?v=6.45.10', './js/calc.js?v=6.45.10', './js/sync.js?v=6.45.10', './js/themes.js?v=6.45.10', './js/home.js?v=6.45.10', './js/records.js?v=6.45.10', './js/debts.js?v=6.45.10', './js/recurring.js?v=6.45.10', './js/goals.js?v=6.45.10', './js/analytics.js?v=6.45.10', './js/settings.js?v=6.45.10', './js/personal.js?v=6.45.10', './js/addons/nav.js?v=6.45.10', './js/addons/import.js?v=6.45.10', './js/addons/fold.js?v=6.45.10', './js/addons/simple.js?v=6.45.10', './js/addons/inbox.js?v=6.45.10', './js/addons/msum.js?v=6.45.10', './js/addons/convert.js?v=6.45.10', './js/addons/tidy.js?v=6.45.10', './js/addons/settings-order.js?v=6.45.10', './js/addons/fx.js?v=6.45.10', './js/addons/desk.js?v=6.45.10', './js/addons/a11y.js?v=6.45.10'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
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
