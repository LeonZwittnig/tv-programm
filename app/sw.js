// Hält die App selbst für den Betrieb ohne Internet bereit. Die Programmdaten verwaltet js/daten.js.
const FASSUNG = '__FASSUNG__', DATEIEN = __DATEIEN__, NAME = 'tv-app-' + FASSUNG;
self.addEventListener('install', (e) => e.waitUntil(caches.open(NAME).then((c) => c.addAll(DATEIEN.map((d) => new Request(d, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((n) => Promise.all(n.filter((x) => x.startsWith('tv-app-') && x !== NAME).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/daten/')) return;
  const ziel = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.open(NAME).then((c) => c.match(ziel, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});
