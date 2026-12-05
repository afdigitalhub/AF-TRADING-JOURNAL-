// AF Trading Journal service worker: makes the app installable and loads the shell fast.
// Account data (/api/) is never cached.
const CACHE = 'afj-v1';
const SHELL = ['/', '/styles.css?v=1', '/stats.js?v=1', '/calc.js?v=1', '/charts.js?v=1', '/diagrams.js?v=1', '/core.js?v=1', '/pages-overview.js?v=1', '/pages-journal.js?v=1',
  '/pages-tools.js?v=1', '/pages-academy.js?v=1', '/pages-more.js?v=1', '/boot.js?v=1', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png',
  '/fonts/fira-sans-Regular.woff', '/fonts/fira-sans-SemiBold.woff', '/fonts/fira-sans-ExtraBold.woff'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  // Network first, so updates show at once; the cached shell is used when offline.
  e.respondWith(
    fetch(e.request).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request).then((r) => r || (e.request.mode === 'navigate' ? caches.match('/') : undefined)))
  );
});
