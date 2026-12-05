/* Starts the app: checks the session, registers the service worker and the install prompt. */
'use strict';
(function () {
  let installEvt = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; });
  AF.acts.install = async () => {
    if (installEvt) { installEvt.prompt(); const r = await installEvt.userChoice; installEvt = null; if (r.outcome === 'accepted') AF.toast('Installing AF Trading Journal…', 'good'); return; }
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    const msg = standalone ? 'The app is already installed and open.' : ios ? 'On iPhone: tap the Share button, then "Add to Home Screen".' : 'In Chrome: open the ⋮ menu and choose "Install app" or "Add to Home screen".';
    const h = document.getElementById('instHint'); if (h) h.textContent = msg; AF.toast(msg);
  };
  if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
  (async () => {
    try { const r = await AF.get('/api/me'); AF.state.user = r.user; AF.start(); } catch { AF.showAuth(); }
  })();
})();
