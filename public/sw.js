// AF Trading Journal service worker: makes the app installable, loads the shell fast,
// and shows trading alarms / news alerts sent as push notifications (even when the app is closed).
// Account data (/api/) is never cached.
const CACHE = 'afj-v5';
const SHELL = ['/', '/styles.css?v=5', '/stats.js?v=5', '/schedule.js?v=5', '/calc.js?v=5', '/charts.js?v=5', '/diagrams.js?v=5', '/core.js?v=5', '/pages-overview.js?v=5', '/pages-journal.js?v=5',
  '/pages-tools.js?v=5', '/pages-academy.js?v=5', '/pages-more.js?v=5', '/alarms.js?v=5', '/boot.js?v=5', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png',
  '/fonts/poppins-Regular.woff', '/fonts/poppins-Medium.woff', '/fonts/poppins-SemiBold.woff', '/fonts/poppins-Bold.woff'];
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

/* ---------- push: session reminders and news alerts ---------- */
self.addEventListener('push', (e) => {
  let m = {};
  try { m = e.data ? e.data.json() : {}; } catch (err) { m = { title: 'AF Trading Journal', body: e.data ? e.data.text() : '' }; }
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const visible = wins.filter((w) => w.visibilityState === 'visible');
    // App open on screen: it rings the alarm itself (sound, snooze, dismiss).
    if (visible.length && m.kind !== 'test') { visible.forEach((w) => w.postMessage({ type: 'alarm', msg: m })); return; }
    await self.registration.showNotification(m.title || 'AF Trading Journal', {
      body: m.body || '', tag: m.tag || 'afj', renotify: true, requireInteraction: m.kind !== 'test', icon: '/icons/icon-192.png', badge: '/icons/icon-192.png',
      vibrate: m.vibrate === false ? undefined : [400, 200, 400, 200, 400], timestamp: m.at ? Date.parse(m.at) : Date.now(),
      data: { key: m.key, title: m.title, body: m.body, snoozeMin: m.snoozeMin || 5, url: m.url || '/#dashboard' },
      actions: m.kind === 'test' ? [] : [{ action: 'snooze', title: `Snooze ${m.snoozeMin || 5} min` }, { action: 'dismiss', title: 'Dismiss' }],
    });
  })());
});
self.addEventListener('notificationclick', (e) => {
  const d = e.notification.data || {};
  e.notification.close();
  if (e.action === 'dismiss') return;
  if (e.action === 'snooze') {
    e.waitUntil(fetch('/api/alarms/snooze', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: String(d.title || 'Trading alarm').replace(/^⏰ /, ''), body: d.body || '', minutes: d.snoozeMin || 5 }) }).catch(() => {}));
    return;
  }
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const w of wins) if ('focus' in w) { await w.focus(); if ('navigate' in w) w.navigate(d.url || '/#dashboard').catch(() => {}); return; }
    await self.clients.openWindow(d.url || '/#dashboard');
  })());
});
