/* AF Trading Journal — trading schedule, Command Center, audible alarms, phone notifications and live news.
 * The same schedule is shared with TEMPOFX (Settings → Schedule & alarms → Connect TEMPOFX).
 * Alarms and news alerts are reminders only: nothing here can place, change or close a trade. */
'use strict';
(function () {
  const { esc, icon } = AF;
  const SC = window.AFSchedule;
  const sched = (AF.sched = { S: null, meta: null, news: [], newsMeta: null, at: 0, newsAt: 0 });
  const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } } };

  /* ---------- data ---------- */
  sched.load = async (force) => {
    const now = Date.now();
    const jobs = [];
    if (force || !sched.S || now - sched.at > 120000) jobs.push(AF.get('/api/schedule').then((r) => { sched.S = r.settings; sched.meta = r; sched.at = Date.now(); }));
    if (force || now - sched.newsAt > 600000) jobs.push(AF.get('/api/news?days=8&back=1').then((r) => { sched.news = r.events; sched.newsMeta = r; sched.newsAt = Date.now(); }).catch(() => {}));
    await Promise.all(jobs);
    return sched;
  };
  sched.save = async (settings) => {
    const r = await AF.put('/api/schedule', { settings });
    sched.S = r.settings; sched.meta = r; sched.at = Date.now();
    return r;
  };

  /* ---------- flags (drawn here, no outside images) ---------- */
  AF.flag = (ccy) => {
    const c = String(ccy || '').toUpperCase();
    if (c === 'USD') {
      const stripes = Array.from({ length: 7 }, (_, i) => `<rect y="${i * 2.286}" width="24" height="1.143" fill="#B22234"/>`).join('');
      const stars = Array.from({ length: 12 }, (_, i) => `<circle cx="${1.4 + (i % 4) * 2.4}" cy="${1.5 + Math.floor(i / 4) * 2.3}" r=".55" fill="#fff"/>`).join('');
      return `<svg class="flag" viewBox="0 0 24 16" aria-label="United States"><rect width="24" height="16" rx="2" fill="#fff"/>${stripes}<rect width="10.4" height="8" fill="#3C3B6E"/>${stars}</svg>`;
    }
    if (c === 'EUR') return `<svg class="flag" viewBox="0 0 24 16" aria-label="Euro area"><rect width="24" height="16" rx="2" fill="#1D3F9E"/>${Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return `<circle cx="${(12 + 4.6 * Math.cos(a)).toFixed(2)}" cy="${(8 + 4.6 * Math.sin(a)).toFixed(2)}" r=".7" fill="#FFCC00"/>`; }).join('')}</svg>`;
    if (c === 'GBP') return '<svg class="flag" viewBox="0 0 24 16" aria-label="United Kingdom"><rect width="24" height="16" rx="2" fill="#012169"/><path d="M0 0l24 16M24 0 0 16" stroke="#fff" stroke-width="3"/><path d="M0 0l24 16M24 0 0 16" stroke="#C8102E" stroke-width="1.2"/><path d="M12 0v16M0 8h24" stroke="#fff" stroke-width="4.5"/><path d="M12 0v16M0 8h24" stroke="#C8102E" stroke-width="2.6"/></svg>';
    if (c === 'JPY') return '<svg class="flag" viewBox="0 0 24 16" aria-label="Japan"><rect width="24" height="16" rx="2" fill="#fff"/><circle cx="12" cy="8" r="4.2" fill="#BC002D"/></svg>';
    return `<span class="flag txt">${esc(c.slice(0, 3))}</span>`;
  };
  const impChip = (imp) => `<span class="chip ${imp === 'high' ? 'loss' : imp === 'medium' ? 'open' : ''} imp">${AF.cap(imp)}</span>`;
  AF.impChip = impChip;
  const fmtCd = (ms) => (ms > 0 ? SC.countdown(ms) : 'now');

  /* ---------- sound (Web Audio: works offline, no files to download) ---------- */
  const snd = (AF.sound = { ctx: null });
  const ensureCtx = () => {
    if (!snd.ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; snd.ctx = new C(); }
    if (snd.ctx.state === 'suspended') snd.ctx.resume().catch(() => {});
    return snd.ctx;
  };
  ['pointerdown', 'keydown', 'touchstart'].forEach((ev) => window.addEventListener(ev, () => ensureCtx(), { passive: true }));
  snd.ready = () => !!(snd.ctx && snd.ctx.state === 'running');
  function tone(ctx, out, f, t, dur, type = 'sine', peak = 1, f2) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05);
  }
  const PATTERNS = {
    chime: (c, o, t) => { tone(c, o, 880, t, 0.9); tone(c, o, 1318.5, t + 0.28, 1.2); return 1.9; },
    bell: (c, o, t) => { [[523.25, 1], [1046.5, 0.5], [1569.8, 0.28], [2637, 0.12]].forEach(([f, p]) => tone(c, o, f, t, 2.2, 'sine', p)); return 2.4; },
    digital: (c, o, t) => { for (let i = 0; i < 4; i++) tone(c, o, 1046.5, t + i * 0.16, 0.09, 'square', 0.35); return 1.1; },
    beep: (c, o, t) => { tone(c, o, 880, t, 0.28, 'square', 0.35); tone(c, o, 880, t + 0.42, 0.28, 'square', 0.35); return 1.2; },
    rise: (c, o, t) => { tone(c, o, 420, t, 0.8, 'triangle', 0.9, 1260); return 1.25; },
    soft: (c, o, t) => { tone(c, o, 660, t, 1.1, 'sine', 0.7); return 1.6; },
  };
  // Plays the chosen sound, repeating, until stop() or `seconds` pass.
  snd.play = (name = 'chime', volume = 80, seconds = 30) => {
    const ctx = ensureCtx(); if (!ctx) return () => {};
    const out = ctx.createGain(); out.gain.value = Math.max(0, Math.min(1, volume / 100)) * 0.9; out.connect(ctx.destination);
    const pat = PATTERNS[name] || PATTERNS.chime;
    let stopped = false, timer;
    const until = Date.now() + seconds * 1000;
    const loop = () => { if (stopped || Date.now() > until) return stop(); const len = pat(ctx, out, ctx.currentTime + 0.03); timer = setTimeout(loop, len * 1000); };
    const stop = () => { stopped = true; clearTimeout(timer); setTimeout(() => { try { out.disconnect(); } catch { /* done */ } }, 2500); };
    loop();
    return stop;
  };

  /* ---------- the alarm screen ---------- */
  const queue = [];
  let ringing = null;
  function showNext() {
    if (ringing || !queue.length) return;
    const a = queue.shift();
    const S = sched.S || SC.DEFAULTS;
    const veil = document.getElementById('alarmVeil') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'alarmVeil', className: 'alarm-veil' }));
    veil.innerHTML = `<div class="alarm-card" role="alertdialog" aria-labelledby="alT" aria-describedby="alB">
      <div class="alarm-bell ${a.kind === 'news' ? 'news' : ''}">${icon(a.kind === 'news' ? 'calendar' : 'bell')}</div>
      <div class="tiny muted" style="text-transform:uppercase;letter-spacing:.12em;font-weight:600">${a.kind === 'news' ? 'News alert' : a.kind === 'close' ? 'Session ending' : a.kind === 'prep' ? 'Session starting' : 'Alarm'} · ${AF.time(a.at || Date.now())}</div>
      <h2 id="alT">${esc(a.title)}</h2><p id="alB">${esc(a.body || '')}</p>
      ${snd.ready() ? '' : '<p class="tiny gold" style="margin:0 0 10px">Sound is blocked until you tap the page once. Tap anywhere to allow alarm sounds.</p>'}
      <div class="row" style="justify-content:center;gap:10px"><button class="btn" data-al="snooze">${icon('clock')}Snooze ${S.alarm.snoozeMin} min</button><button class="btn pri" data-al="dismiss">${icon('check')}Dismiss</button></div>
      ${a.kind === 'prep' ? '<a href="#dashboard" class="small" data-al="dismiss" style="display:inline-block;margin-top:12px">Open preparation checklist</a>' : ''}</div>`;
    veil.classList.add('show');
    const stopSound = snd.play(a.sound || S.alarm.sound, a.volume ?? S.alarm.volume, a.ringSeconds || S.alarm.ringSeconds);
    if ((a.vibrate ?? S.alarm.vibrate) && navigator.vibrate) try { navigator.vibrate([400, 200, 400, 200, 400]); } catch { /* not allowed */ }
    const auto = setTimeout(() => stopSound(), (a.ringSeconds || S.alarm.ringSeconds) * 1000);
    ringing = { a, stop: () => { clearTimeout(auto); stopSound(); if (navigator.vibrate) try { navigator.vibrate(0); } catch { /* ignore */ } } };
    veil.querySelectorAll('[data-al]').forEach((b) => (b.onclick = () => {
      const what = b.dataset.al;
      ringing.stop(); ringing = null; veil.classList.remove('show'); veil.innerHTML = '';
      if (what === 'snooze') AF.alarms.snooze(a, S.alarm.snoozeMin);
      setTimeout(showNext, 300);
    }));
  }
  const tagOf = (key) => String(key).replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 60);
  async function systemNotify(a) {
    if (!('Notification' in window) || Notification.permission !== 'granted' || !navigator.serviceWorker) return;
    try {
      const reg = await navigator.serviceWorker.ready;
      await reg.showNotification(a.title, { body: a.body || '', tag: tagOf(a.key), renotify: true, requireInteraction: true, icon: '/icons/icon-192.png', badge: '/icons/icon-192.png',
        vibrate: [400, 200, 400], data: { key: a.key, title: a.title, body: a.body, snoozeMin: (sched.S || SC.DEFAULTS).alarm.snoozeMin, url: '/#dashboard' },
        actions: [{ action: 'snooze', title: 'Snooze' }, { action: 'dismiss', title: 'Dismiss' }] });
    } catch { /* not supported */ }
  }

  /* ---------- the alarm engine (runs while the app is open) ---------- */
  const RUNG = 'afj-rung', SNZ = 'afj-snooze';
  const rung = () => ls.get(RUNG, {});
  const wasRung = (k) => !!rung()[k];
  const markRung = (k) => { const r = rung(); r[k] = Date.now(); for (const [x, t] of Object.entries(r)) if (Date.now() - t > 3 * 86400000) delete r[x]; ls.set(RUNG, r); };
  const alarms = (AF.alarms = {});
  alarms.ring = (a, { test = false } = {}) => {
    if (!test) { if (wasRung(a.key)) return; markRung(a.key); }
    queue.push(a); showNext();
    if (document.visibilityState !== 'visible') systemNotify(a);
  };
  alarms.snooze = async (a, min) => {
    const due = Date.now() + min * 60000;
    let id = 'local' + Date.now();
    try { const r = await AF.post('/api/alarms/snooze', { title: a.title, body: a.body, minutes: min }); id = r.id; } catch { /* offline: this device only */ }
    const list = ls.get(SNZ, []); list.push({ id, key: 'z:' + id, title: a.title, body: a.body, kind: a.kind, due }); ls.set(SNZ, list);
    AF.toast(`Snoozed for ${min} minutes`);
  };
  alarms.test = () => { const S = sched.S || SC.DEFAULTS; alarms.ring({ key: 'test:' + Date.now(), kind: 'test', at: Date.now(), title: 'Test alarm', body: `This is how your alarms sound (${(SC.SOUNDS.find(([k]) => k === S.alarm.sound) || [])[1] || 'Chime'}, volume ${S.alarm.volume}%).` }, { test: true }); };
  let loopT = null, refreshT = null;
  alarms.tick = () => {
    const S = sched.S; if (!S) return;
    const now = Date.now();
    for (const a of SC.dueAlarms(S, sched.news, now, 90000)) alarms.ring(a);
    const list = ls.get(SNZ, []), keep = [];
    for (const z of list) { if (z.due <= now) { if (now - z.due < 15 * 60000) alarms.ring({ key: z.key, kind: z.kind || 'snooze', at: z.due, title: '⏰ ' + z.title.replace(/^⏰ /, ''), body: z.body }); } else keep.push(z); }
    if (keep.length !== list.length) ls.set(SNZ, keep);
  };
  alarms.start = () => {
    if (loopT) return;
    sched.load().catch(() => {});
    loopT = setInterval(alarms.tick, 1000);
    refreshT = setInterval(() => sched.load().catch(() => {}), 60000);
    if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', (e) => {
      const m = e.data || {};
      if (m.type === 'alarm' && m.msg) alarms.ring({ ...m.msg, at: m.msg.at ? new Date(m.msg.at).getTime() : Date.now() });
      if (m.type === 'snoozed' && m.min) AF.toast(`Snoozed for ${m.min} minutes`);
    });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { sched.load().catch(() => {}); alarms.tick(); } });
  };

  /* ---------- phone / desktop notifications (Web Push) ---------- */
  const push = (AF.push = {});
  const b64u = (s) => { const p = '='.repeat((4 - (s.length % 4)) % 4); const b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, (c) => c.charCodeAt(0)); };
  push.state = async () => {
    const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent), standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    if (!supported) return { supported: false, ios, standalone, permission: 'unsupported', subscribed: false };
    let sub = null;
    try { sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); } catch { sub = null; }
    return { supported, ios, standalone, permission: Notification.permission, subscribed: !!sub, sub };
  };
  push.enable = async () => {
    const st = await push.state();
    if (!st.supported) throw new Error(st.ios && !st.standalone ? 'On iPhone, first add the app to your Home Screen (Share → Add to Home Screen), open it from there, then turn notifications on.' : 'This browser cannot receive notifications. Use Chrome on Android or a desktop browser.');
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') throw new Error('Notifications are blocked. Allow them for this site in your browser settings (the lock icon next to the address), then try again.');
    const reg = await navigator.serviceWorker.ready;
    const { publicKey } = await AF.get('/api/push/key');
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(publicKey) });
    return AF.post('/api/push/subscribe', sub.toJSON());
  };
  push.disable = async () => {
    const st = await push.state();
    if (st.sub) { await AF.post('/api/push/unsubscribe', { endpoint: st.sub.endpoint }).catch(() => {}); await st.sub.unsubscribe().catch(() => {}); }
  };
  AF.acts.pushOn = (b) => AF.busy(b, async () => { const r = await push.enable(); AF.toast(`Notifications are on for this device (${r.devices} device${r.devices > 1 ? 's' : ''} in total)`, 'good'); AF.route(); });
  AF.acts.pushOff = (b) => AF.busy(b, async () => { await push.disable(); AF.toast('Notifications are off for this device'); AF.route(); });
  AF.acts.pushTest = (b) => AF.busy(b, async () => { const r = await AF.post('/api/push/test'); AF.toast(r.sent ? `Test sent to ${r.sent} device${r.sent > 1 ? 's' : ''}. It should arrive in a few seconds.` : 'The test could not be delivered. Turn notifications off and on again on this device.', r.sent ? 'good' : 'bad'); });
  AF.acts.alarmTest = () => { ensureCtx(); alarms.test(); };

  /* ---------- TODAY'S TRADING COMMAND CENTER ---------- */
  const chkKey = (day, sid) => `afj-chk:${day}:${sid}`;
  function ccHTML() {
    const S = sched.S, now = Date.now(), tz = S.timezone;
    const st = SC.status(S, now);
    const live = st.live, next = st.next;
    const target = live || next;
    const news = sched.news || [];
    const upcoming = news.filter((e) => new Date(e.at).getTime() > now - 30 * 60000 && S.news.currencies.includes(e.currency) && (e.impact === 'high' || e.impact === 'medium'))
      .sort((a, b) => new Date(a.at) - new Date(b.at)).slice(0, 6);
    const nextHigh = news.filter((e) => new Date(e.at).getTime() > now && e.impact === 'high' && S.news.currencies.includes(e.currency)).sort((a, b) => new Date(a.at) - new Date(b.at))[0];
    const nm = sched.newsMeta;
    const dayName = new Intl.DateTimeFormat('en-GB', { timeZone: tz, weekday: 'long', day: 'numeric', month: 'long' }).format(now);
    const sessRow = (x) => `<div class="li"><span class="cc-dot ${x.state}"></span><div class="grow"><b>${esc(x.session.name)}</b><small>${SC.fmtTime(x.start, tz)} – ${SC.fmtTime(x.end, tz)}</small></div>
      ${x.state === 'live' ? `<span class="chip live">● Live · ends in <span data-cd="${x.end}">${fmtCd(x.end - now)}</span></span>` : x.state === 'done' ? '<span class="chip">Finished</span>' : `<span class="chip pur">Starts in <span data-cd="${x.start}">${fmtCd(x.start - now)}</span></span>`}</div>`;
    const progress = live ? Math.min(100, (now - live.start) / (live.end - live.start) * 100) : 0;
    const chkDay = target ? target.day : st.todayKey, chkSid = target ? target.session.id : 'general';
    const ticked = new Set(ls.get(chkKey(chkDay, chkSid), []));
    const A = S.alarm;
    const rem = S.sessions.filter((s) => s.enabled).map((s) => `<label class="tog sm"><input type="checkbox" data-rem="${s.id}:prep" ${s.prep.on ? 'checked' : ''}>${esc(s.name.replace(/ session$/i, ''))} start (${s.prep.min} min before)</label><label class="tog sm"><input type="checkbox" data-rem="${s.id}:close" ${s.close.on ? 'checked' : ''}>${esc(s.name.replace(/ session$/i, ''))} end (${s.close.min} min before)</label>`).join('');
    return `<section class="cc card" aria-label="Today's Trading Command Center">
      <header class="cc-head"><div><div class="tiny gold" style="letter-spacing:.14em;text-transform:uppercase;font-weight:700">Today's Trading Command Center</div><h3 style="margin-top:4px">${esc(dayName)}</h3></div>
        <div class="cc-clock"><b data-clock>${SC.fmtTime(now, tz)}</b><span class="tiny muted">${tz === 'Africa/Accra' ? 'Ghana time (GMT)' : esc(tz)}</span></div></header>
      <div class="cc-grid">
        <div class="cc-status ${live ? 'live' : ''}">
          <span class="tiny muted">${live ? 'Session status' : 'Next trading session'}</span>
          ${target ? `<b class="cc-big">${esc(target.session.name)}</b><div class="muted small">${live ? 'Live now · ' : target.day === st.todayKey ? 'Today · ' : new Intl.DateTimeFormat('en-GB', { timeZone: tz, weekday: 'long' }).format(target.start) + ' · '}${SC.fmtTime(target.start, tz)} – ${SC.fmtTime(target.end, tz)}</div>
            <div class="cc-count"><span class="tiny muted">${live ? 'Ends in' : 'Starts in'}</span><b data-cd="${live ? live.end : target.start}">${fmtCd((live ? live.end : target.start) - now)}</b></div>
            ${live ? `<div class="cc-bar"><i style="width:${progress.toFixed(1)}%"></i></div>` : ''}` : '<b class="cc-big">No sessions scheduled</b><div class="muted small">Turn on a session in Settings → Schedule & alarms.</div>'}
          ${!live && st.offToday.length && !st.today.length ? `<div class="tiny muted" style="margin-top:8px">No trading today (${['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][st.weekday]}). Weekend days can be switched on in settings.</div>` : ''}
        </div>
        <div class="cc-box"><h4>Today's sessions</h4>${st.today.length ? `<div class="list">${st.today.map(sessRow).join('')}</div>` : '<p class="muted small" style="margin:6px 0 0">No sessions today.</p>'}</div>
        <div class="cc-box"><h4>Next high-impact announcement</h4>${nextHigh ? `<div class="cc-news-big"><div class="row nowrap" style="gap:8px">${AF.flag(nextHigh.currency)}<b>${esc(nextHigh.title)}</b>${SC.isKey(nextHigh) ? '<span class="chip gold">Key</span>' : ''}</div>
            <div class="muted small">${AF.dt(nextHigh.at)} · ${impChip(nextHigh.impact)}</div>
            <div class="cc-count"><span class="tiny muted">In</span><b data-cd="${new Date(nextHigh.at).getTime()}">${fmtCd(new Date(nextHigh.at) - now)}</b></div>
            <div class="tiny muted">${[nextHigh.forecast && 'Forecast ' + esc(nextHigh.forecast), nextHigh.previous && 'Previous ' + esc(nextHigh.previous)].filter(Boolean).join(' · ') || 'No forecast published'}</div></div>`
          : `<p class="muted small" style="margin:6px 0 0">${nm && nm.events && nm.events.length ? 'No high-impact ' + esc(S.news.currencies.join('/')) + ' event in the next 8 days.' : 'Calendar not loaded yet.'}</p>`}</div>
      </div>
      <div class="cc-grid two">
        <div class="cc-box"><div class="row between"><h4>Upcoming economic news</h4><a class="small" href="#calendar">Full calendar</a></div>
          ${upcoming.length ? `<div class="list">${upcoming.map((e) => { const t = new Date(e.at).getTime(); return `<div class="li cc-news">${AF.flag(e.currency)}<div class="grow"><b>${esc(e.title)}${SC.isKey(e) ? ' <span class="chip gold">Key</span>' : ''}</b><small>${AF.dateShort(e.at)} ${AF.time(e.at)} · ${[e.actual && 'Actual ' + e.actual, e.forecast && 'Forecast ' + e.forecast, e.previous && 'Previous ' + e.previous].filter(Boolean).map(esc).join(' · ') || '—'}</small></div>${impChip(e.impact)}<span class="tiny num cc-in">${t > now ? `<span data-cd="${t}">${fmtCd(t - now)}</span>` : 'Released'}</span></div>`; }).join('')}</div>`
          : `<p class="muted small" style="margin:6px 0 0">No ${esc(S.news.currencies.join('/'))} high or medium-impact events coming up.</p>`}
          <p class="tiny faint" style="margin:8px 0 0">${nm ? `Source: <a href="${esc(nm.source.url)}" target="_blank" rel="noopener noreferrer">${esc(nm.source.name)}</a> · last update ${nm.lastUpdated ? AF.dt(nm.lastUpdated) : 'not yet'}` : 'Loading calendar…'}${nm && nm.error && !nm.events.length ? ' · ' + esc(nm.error) : ''}</p></div>
        <div class="cc-box"><div class="row between"><h4>Preparation checklist</h4><span class="chip ${ticked.size === S.checklist.length && S.checklist.length ? 'win' : 'pur'}" data-chkc>${ticked.size}/${S.checklist.length} ready</span></div>
          <p class="tiny muted" style="margin:2px 0 6px">For ${target ? esc(target.session.name.toLowerCase()) : 'today'}</p>
          <div class="cc-check">${S.checklist.map((t, i) => `<label class="cc-ci"><input type="checkbox" data-chk="${i}" ${ticked.has(i) ? 'checked' : ''}><span>${esc(t)}</span></label>`).join('')}</div></div>
      </div>
      <div class="cc-box cc-alarms"><div class="row between"><h4>Alarm settings</h4><div class="row nowrap" style="gap:8px"><button class="btn sm" data-act="alarmTest">${icon('bell')}Test alarm</button><a class="btn sm" href="#settings/schedule">${icon('settings')}<span class="act-label">All settings</span></a></div></div>
        <div class="row" style="gap:14px;margin:8px 0"><label class="f" style="min-width:150px"><span>Sound</span><select data-al-sound>${AF.opts(SC.SOUNDS, A.sound)}</select></label>
          <label class="f" style="flex:1;min-width:180px"><span>Volume <em data-volv>${A.volume}%</em></span><input type="range" min="0" max="100" step="5" value="${A.volume}" data-al-vol></label>
          <div class="f"><span>Phone notifications</span><div data-pushst class="small muted" style="padding-top:8px">Checking…</div></div></div>
        <div class="toggles">${rem}<label class="tog sm"><input type="checkbox" data-rem="news" ${S.news.on ? 'checked' : ''}>News alerts (${S.news.before.map((m) => m + 'm').join(', ')}${S.news.atRelease ? ', at release' : ''})</label></div></div>
    </section>`;
  }
  const ccSaveSoon = (() => { let t; return () => { clearTimeout(t); t = setTimeout(() => sched.save(sched.S).then(() => AF.toast('Saved. TEMPOFX uses the same schedule.', 'good')).catch((e) => AF.toast(e.message, 'bad')), 500); }; })();
  AF.cc = {
    async mount(el) {
      if (!el) return;
      try { await sched.load(); } catch (e) { el.innerHTML = AF.notice('bad', 'The Command Center could not load: ' + esc(e.message)); return; }
      if (!el.isConnected) return;
      const draw = () => { el.innerHTML = ccHTML(); wire(); };
      const wire = () => {
        el.querySelectorAll('[data-chk]').forEach((c) => (c.onchange = () => {
          const S = sched.S, st = SC.status(S), tgt = st.live || st.next, key = chkKey(tgt ? tgt.day : st.todayKey, tgt ? tgt.session.id : 'general');
          const set = new Set(ls.get(key, [])); const i = Number(c.dataset.chk); c.checked ? set.add(i) : set.delete(i); ls.set(key, [...set]);
          const chip = el.querySelector('[data-chkc]'); if (chip) { chip.textContent = `${set.size}/${S.checklist.length} ready`; chip.className = 'chip ' + (set.size === S.checklist.length ? 'win' : 'pur'); }
        }));
        const sel = el.querySelector('[data-al-sound]'); if (sel) sel.onchange = () => { sched.S.alarm.sound = sel.value; ensureCtx(); const stop = snd.play(sel.value, sched.S.alarm.volume, 3); setTimeout(stop, 3000); ccSaveSoon(); };
        const vol = el.querySelector('[data-al-vol]'); if (vol) { vol.oninput = () => { el.querySelector('[data-volv]').textContent = vol.value + '%'; }; vol.onchange = () => { sched.S.alarm.volume = Number(vol.value); const stop = snd.play(sched.S.alarm.sound, sched.S.alarm.volume, 2); setTimeout(stop, 2000); ccSaveSoon(); }; }
        el.querySelectorAll('[data-rem]').forEach((c) => (c.onchange = () => {
          const [sid, kind] = c.dataset.rem.split(':');
          if (sid === 'news') sched.S.news.on = c.checked; else { const s = sched.S.sessions.find((x) => x.id === sid); if (s) s[kind].on = c.checked; }
          ccSaveSoon();
        }));
        push.state().then((p) => { const d = el.querySelector('[data-pushst]'); if (!d) return;
          d.innerHTML = p.subscribed && p.permission === 'granted' ? `<span class="pos">● On for this device</span> · ${esc((SC.PUSH.find(([k]) => k === sched.S.push) || [])[1] || '')}`
            : p.permission === 'denied' ? '<span class="neg">Blocked in this browser</span>' : p.supported ? `<button class="btn sm pri" data-act="pushOn">${icon('bell')}Turn on</button>` : 'Not supported here'; });
      };
      draw();
      let lastState = '';
      const iv = setInterval(() => {
        if (!el.isConnected) return clearInterval(iv);
        const now = Date.now(), S = sched.S; if (!S) return;
        el.querySelectorAll('[data-cd]').forEach((s) => { s.textContent = fmtCd(Number(s.dataset.cd) - now); });
        const c = el.querySelector('[data-clock]'); if (c) c.textContent = SC.fmtTime(now, S.timezone);
        const st = SC.status(S, now), sig = (st.live ? 'L' + st.live.start : '') + (st.next ? 'N' + st.next.start : '') + sched.newsAt + sched.at + Math.floor(now / 60000);
        if (sig !== lastState) { const focused = el.contains(document.activeElement); if (lastState && !focused) draw(); lastState = sig; }
      }, 1000);
      AF.cleanup.push(() => clearInterval(iv));
    },
  };

  /* ---------- Settings → Schedule & alarms ---------- */
  const DAYS = SC.DAYS;
  const CCYS = ['USD', 'EUR', 'GBP', 'JPY', 'CHF', 'CAD', 'AUD', 'NZD', 'CNY'];
  AF.renderScheduleSettings = async (el) => {
    await sched.load(true);
    const S = SC.clone(sched.S), meta = sched.meta;
    const [keys, devs, pst] = await Promise.all([AF.get('/api/link/keys').then((r) => r.keys).catch(() => []), AF.get('/api/push/devices').then((r) => r.devices).catch(() => []), push.state()]);
    const zones = Intl.supportedValuesOf ? Intl.supportedValuesOf('timeZone') : ['Africa/Accra', 'UTC', 'Europe/London', 'America/New_York'];
    const sessHTML = (s, i) => `<fieldset class="sess" data-i="${i}"><legend><input class="sess-name" data-k="name" value="${esc(s.name)}" maxlength="40" aria-label="Session name"></legend>
      <div class="row" style="gap:12px;align-items:flex-end"><label class="tog"><input type="checkbox" data-k="enabled" ${s.enabled ? 'checked' : ''}>Session on</label>
        <label class="f"><span>Starts</span><input type="time" data-k="start" value="${s.start}" required></label><label class="f"><span>Ends</span><input type="time" data-k="end" value="${s.end}" required></label>
        <span class="spacer"></span>${S.sessions.length > 1 ? `<button type="button" class="btn sm icon ghost" data-del="${i}" aria-label="Remove session">${icon('trash')}</button>` : ''}</div>
      <div class="f" style="margin-top:12px"><span>Trading days</span><div class="toggles">${DAYS.map((d, j) => `<label class="tog sm"><input type="checkbox" data-day="${j + 1}" ${s.days.includes(j + 1) ? 'checked' : ''}>${d}</label>`).join('')}</div></div>
      <div class="fgrid c2" style="margin-top:12px">${['prep', 'close'].map((k) => `<div class="rem"><div class="row" style="gap:10px"><label class="tog"><input type="checkbox" data-r="${k}:on" ${s[k].on ? 'checked' : ''}>${k === 'prep' ? 'Preparation reminder' : 'Closing reminder'}</label>
          <label class="row nowrap small" style="gap:6px"><input type="number" min="0" max="120" data-r="${k}:min" value="${s[k].min}" style="width:70px"> min before ${k === 'prep' ? 'start' : 'end'}</label></div>
          <textarea rows="3" data-r="${k}:text" maxlength="400" style="margin-top:8px">${esc(s[k].text)}</textarea></div>`).join('')}</div></fieldset>`;
    el.innerHTML = `<div class="grid g-wide"><div class="stack" id="schForm">
      <div class="card hl"><h3 style="margin-bottom:6px">Your trading timetable</h3><p class="muted small" style="margin:0">This one schedule drives the Command Center, the alarms in this app, phone notifications${keys.length ? ' and TEMPOFX' : ''}. ${meta && meta.updated_at ? `Last saved ${AF.dt(meta.updated_at)}${meta.updated_by === 'tempofx' ? ' from TEMPOFX' : ''}.` : 'Not saved yet: these are your default times.'}</p>
        <label class="f" style="margin-top:12px;max-width:320px"><span>Time zone</span><select id="schTz">${AF.opts(zones, S.timezone)}</select><div class="hint">Ghana is Africa/Accra (GMT).</div></label></div>
      <div id="sessList">${S.sessions.map(sessHTML).join('')}</div>
      ${S.sessions.length < 6 ? `<div><button type="button" class="btn" id="sessAdd">${icon('plus')}Add a session</button></div>` : ''}
      <fieldset><legend>Economic news alerts <small>US events first</small></legend>
        <label class="tog"><input type="checkbox" id="nOn" ${S.news.on ? 'checked' : ''}>Alert me before high-impact news</label>
        <div class="f" style="margin-top:12px"><span>Currencies</span><div class="toggles">${CCYS.map((c) => `<label class="tog sm"><input type="checkbox" data-ccy="${c}" ${S.news.currencies.includes(c) ? 'checked' : ''}>${c}</label>`).join('')}</div></div>
        <div class="f" style="margin-top:12px"><span>Impact</span><div class="toggles">${SC.IMPACTS.map((x) => `<label class="tog sm"><input type="checkbox" data-imp="${x}" ${S.news.impact.includes(x) ? 'checked' : ''}>${AF.cap(x)}</label>`).join('')}</div></div>
        <div class="f" style="margin-top:12px"><span>When</span><div class="toggles">${[60, 30, 15].map((m) => `<label class="tog sm"><input type="checkbox" data-bef="${m}" ${S.news.before.includes(m) ? 'checked' : ''}>${m} minutes before</label>`).join('')}<label class="tog sm"><input type="checkbox" id="nAt" ${S.news.atRelease ? 'checked' : ''}>At the announcement</label></div></div>
        <p class="tiny faint" style="margin:10px 0 0">News alerts are reminders only. They never open, change or close a trade.</p></fieldset>
      <fieldset><legend>Preparation checklist</legend><textarea id="chkList" rows="7" maxlength="1800">${esc(S.checklist.join('\n'))}</textarea><div class="hint">One item per line. Shown in the Command Center before each session.</div></fieldset>
      <div class="row sticky-save"><button class="btn pri" id="schSave" style="height:44px">${icon('check')}Save schedule</button></div></div>
      <div class="stack">
        <div class="card"><h3 style="margin-bottom:10px">Alarm sound</h3>
          <label class="f"><span>Sound</span><select id="aSound">${AF.opts(SC.SOUNDS, S.alarm.sound)}</select></label>
          <label class="f" style="margin-top:10px"><span>Volume <em id="aVolV">${S.alarm.volume}%</em></span><input type="range" id="aVol" min="0" max="100" step="5" value="${S.alarm.volume}"></label>
          <div class="fgrid c2" style="margin-top:10px"><label class="f"><span>Ring for (seconds)</span><input type="number" id="aRing" min="5" max="120" value="${S.alarm.ringSeconds}"></label><label class="f"><span>Snooze (minutes)</span><input type="number" id="aSnz" min="1" max="30" value="${S.alarm.snoozeMin}"></label></div>
          <label class="tog" style="margin-top:10px"><input type="checkbox" id="aVib" ${S.alarm.vibrate ? 'checked' : ''}>Vibrate (phones)</label>
          <button class="btn block" style="margin-top:12px" id="aTest">${icon('bell')}Test alarm</button>
          <p class="tiny faint" style="margin:8px 0 0">In-app alarms ring while AF Trading Journal is open in a tab or as the installed app. Browsers only allow sound after you tap the page once.</p></div>
        <div class="card"><h3 style="margin-bottom:10px">Phone & desktop notifications</h3>
          <p class="small" style="margin:0 0 8px">This device: ${pst.subscribed && pst.permission === 'granted' ? '<b class="pos">● On</b>' : pst.permission === 'denied' ? '<b class="neg">Blocked</b>' : '<b>Off</b>'} · ${devs.length} device${devs.length === 1 ? '' : 's'} registered</p>
          ${pst.permission === 'denied' ? '<p class="tiny muted">Notifications are blocked for this site. Open the browser\'s site settings (the lock icon by the address), allow Notifications, then reload.</p>' : ''}
          ${pst.ios && !pst.standalone ? '<p class="tiny muted">On iPhone, notifications work only from the installed app: Share → Add to Home Screen, then open it from the Home Screen.</p>' : ''}
          <div class="row" style="gap:8px">${pst.subscribed ? `<button class="btn" data-act="pushOff">Turn off on this device</button><button class="btn pri" data-act="pushTest">${icon('bell')}Send test notification</button>` : `<button class="btn pri" data-act="pushOn" ${pst.supported ? '' : 'disabled'}>${icon('bell')}Turn on notifications on this device</button>`}</div>
          <label class="f" style="margin-top:12px"><span>Which app sends phone notifications</span><select id="pFrom">${AF.opts(SC.PUSH, S.push)}</select><div class="hint">Pick one app to avoid getting each reminder twice. Both apps still ring when open.</div></label></div>
        <div class="card"><h3 style="margin-bottom:6px">Connect TEMPOFX</h3><p class="muted small">TEMPOFX then shows this same schedule, Command Center, alarms and news. Changes made in either app are saved here, so both always match.</p>
          <ol class="small" style="padding-left:18px;margin:0 0 10px"><li>Tap <b>Create link key</b> and copy it (it is shown once).</li><li>In TEMPOFX open <b>Account → Schedule & alarms</b>, paste the key and tap <b>Connect</b>.</li></ol>
          <button class="btn pri block" data-act="linkKey">${icon('link')}Create link key</button>
          ${keys.length ? `<div class="list" style="margin-top:10px">${keys.map((k) => `<div class="li"><div class="grow"><b>${esc(k.label)} · key …${esc(k.key_hint)}</b><small>${k.last_used_at ? 'Last used ' + AF.dt(k.last_used_at) : 'Not used yet'}</small></div><button class="btn sm icon ghost" data-act="linkDel" data-id="${k.id}" aria-label="Remove">${icon('trash')}</button></div>`).join('')}</div>` : ''}</div>
      </div></div>`;
    const form = el.querySelector('#schForm');
    const collect = () => {
      const out = SC.clone(S);
      out.timezone = el.querySelector('#schTz').value;
      out.sessions = [...form.querySelectorAll('fieldset.sess')].map((f) => {
        const s = SC.clone(S.sessions[Number(f.dataset.i)] || SC.DEFAULTS.sessions[0]);
        s.name = f.querySelector('[data-k=name]').value.trim() || s.name;
        s.enabled = f.querySelector('[data-k=enabled]').checked; s.start = f.querySelector('[data-k=start]').value; s.end = f.querySelector('[data-k=end]').value;
        s.days = [...f.querySelectorAll('[data-day]')].filter((c) => c.checked).map((c) => Number(c.dataset.day));
        for (const k of ['prep', 'close']) { s[k].on = f.querySelector(`[data-r="${k}:on"]`).checked; s[k].min = Number(f.querySelector(`[data-r="${k}:min"]`).value); s[k].text = f.querySelector(`[data-r="${k}:text"]`).value; }
        return s;
      });
      out.news = { on: el.querySelector('#nOn').checked, currencies: [...el.querySelectorAll('[data-ccy]')].filter((c) => c.checked).map((c) => c.dataset.ccy),
        impact: [...el.querySelectorAll('[data-imp]')].filter((c) => c.checked).map((c) => c.dataset.imp), before: [...el.querySelectorAll('[data-bef]')].filter((c) => c.checked).map((c) => Number(c.dataset.bef)), atRelease: el.querySelector('#nAt').checked };
      out.alarm = { sound: el.querySelector('#aSound').value, volume: Number(el.querySelector('#aVol').value), ringSeconds: Number(el.querySelector('#aRing').value), snoozeMin: Number(el.querySelector('#aSnz').value), vibrate: el.querySelector('#aVib').checked };
      out.push = el.querySelector('#pFrom').value;
      out.checklist = el.querySelector('#chkList').value.split('\n').map((x) => x.trim()).filter(Boolean);
      return out;
    };
    const saveBtn = el.querySelector('#schSave');
    saveBtn.onclick = () => AF.busy(saveBtn, async () => { await sched.save(collect()); AF.toast(keys.length ? 'Schedule saved. TEMPOFX now uses the same times.' : 'Schedule saved', 'good'); AF.renderScheduleSettings(el); });
    el.querySelector('#aVol').oninput = (e) => { el.querySelector('#aVolV').textContent = e.target.value + '%'; };
    el.querySelector('#aTest').onclick = () => { ensureCtx(); const c = collect(); const keep = sched.S; sched.S = { ...keep, alarm: c.alarm }; alarms.test(); sched.S = keep; };
    el.querySelector('#aSound').onchange = (e) => { ensureCtx(); const stop = snd.play(e.target.value, Number(el.querySelector('#aVol').value), 3); setTimeout(stop, 3000); };
    const add = el.querySelector('#sessAdd');
    if (add) add.onclick = () => { const c = collect(); c.sessions.push({ ...SC.clone(SC.DEFAULTS.sessions[1]), id: 'session-' + Date.now().toString(36).slice(-5), name: 'New session', start: '09:00', end: '11:00', prep: { on: true, min: 5, text: 'Your trading session begins soon. Check the news, review your charts and wait for valid setups only. Protect your capital.' }, close: { on: true, min: 5, text: 'Your session is ending. Record your trades, results and lessons in AF Trading Journal.' } }); sched.S = c; Object.assign(S, c); el.querySelector('#sessList').innerHTML = c.sessions.map(sessHTML).join(''); wireDel(); };
    const wireDel = () => el.querySelectorAll('[data-del]').forEach((b) => (b.onclick = () => { const c = collect(); c.sessions.splice(Number(b.dataset.del), 1); Object.assign(S, c); el.querySelector('#sessList').innerHTML = c.sessions.map(sessHTML).join(''); wireDel(); }));
    wireDel();
  };
  AF.acts.linkKey = (b) => AF.busy(b, async () => {
    const r = await AF.post('/api/link/keys');
    AF.sheet(`<header><h2>Your TEMPOFX link key</h2><button class="btn icon ghost" data-close aria-label="Close">${icon('x')}</button></header>
      <p class="muted small">Copy it now: it is shown only once. Paste it in TEMPOFX under <b>Account → Schedule & alarms</b>. Keep it private.</p>
      <div class="keybox" style="word-break:break-all;font-family:ui-monospace,monospace;padding:12px;border:1px solid var(--line);border-radius:10px;background:var(--bg2)">${esc(r.key)}</div>
      <div class="actions"><button class="btn pri" id="lkCopy">${icon('copy')}Copy key</button></div>`, { onClose: () => AF.route() });
    document.getElementById('lkCopy').onclick = () => AF.copy(r.key);
  });
  AF.acts.linkDel = async (b) => { if (!(await AF.confirm('Remove this link key?', 'TEMPOFX will stop using your schedule until you connect it again.', { ok: 'Remove', danger: true }))) return; await AF.busy(b, async () => { await AF.del('/api/link/keys/' + b.dataset.id); AF.route(); }); };
})();
