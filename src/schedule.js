'use strict';
/*
 * Trading schedule, alarms, phone notifications and the live economic calendar.
 *  - One saved timetable per trader (public/schedule.js validates it and works out every alarm time).
 *  - TEMPOFX reads and edits the same timetable with a private link key, so both apps share one schedule.
 *  - A background loop sends phone/desktop push notifications for session reminders and news alerts, each once.
 *  - The calendar comes from Forex Factory's public weekly feed, or from MT5's own calendar when TEMPOFX sends it.
 *    Nothing is invented: if no source has data, the calendar says so.
 *  - Alarms and news alerts are reminders only. Nothing here can place, change or close a trade.
 */
const crypto = require('crypto');
const SCH = require('../public/schedule.js');
const WP = require('./webpush');

const FEEDS = ['https://nfs.faireconomy.media/ff_calendar_thisweek.json', 'https://nfs.faireconomy.media/ff_calendar_nextweek.json'];
const FEED_EVERY = 60 * 60 * 1000;      // Forex Factory asks for light use: one refresh an hour is plenty
const MT5_FRESH = 8 * 60 * 60 * 1000;   // MT5 calendar (from TEMPOFX, sent every 2–6 h) is preferred while it is this recent
const LOOP_MS = Number(process.env.ALARM_LOOP_MS) || 20 * 1000;
const LOOKBACK = 3 * 60 * 1000;          // an alarm missed by up to 3 minutes (e.g. server just woke) is still sent

module.exports = function schedule({ route, db, json, readJson, HttpError, bad, limit, requireUser, UUID_RE }) {
  const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

  /* ---------- small server state ---------- */
  const getState = async (key) => { const r = await db.q('SELECT value, updated_at FROM app_state WHERE key = $1', [key]); return r.rows[0] || null; };
  const setState = (key, value) => db.q(`INSERT INTO app_state (key, value, updated_at) VALUES ($1, $2, now()) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`, [key, JSON.stringify(value)]);
  let vapid = null;
  async function vapidKeys() {
    if (vapid) return vapid;
    if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) return (vapid = { publicKey: process.env.VAPID_PUBLIC_KEY, privateKey: process.env.VAPID_PRIVATE_KEY });
    const s = await getState('vapid');
    if (s) return (vapid = s.value);
    const k = WP.generateVapidKeys();
    await db.q(`INSERT INTO app_state (key, value) VALUES ('vapid', $1) ON CONFLICT (key) DO NOTHING`, [JSON.stringify(k)]);
    return (vapid = (await getState('vapid')).value);
  }

  /* ---------- schedule ---------- */
  async function loadSchedule(userId) {
    const r = await db.q('SELECT settings, updated_by, updated_at FROM trading_schedules WHERE user_id = $1', [userId]);
    if (!r.rows[0]) {
      const u = (await db.q('SELECT timezone FROM users WHERE id = $1', [userId])).rows[0];
      return { settings: SCH.normalize({ timezone: u && SCH.validTz(u.timezone) ? u.timezone : 'Africa/Accra' }), updated_by: null, updated_at: null, saved: false };
    }
    return { settings: SCH.normalize(r.rows[0].settings), updated_by: r.rows[0].updated_by, updated_at: r.rows[0].updated_at, saved: true };
  }
  async function saveSchedule(userId, input, by) {
    let s;
    try { s = SCH.normalize(input); } catch (e) { throw bad(e.message); }
    const r = await db.q(`INSERT INTO trading_schedules (user_id, settings, updated_by, updated_at) VALUES ($1, $2, $3, now())
      ON CONFLICT (user_id) DO UPDATE SET settings = EXCLUDED.settings, updated_by = EXCLUDED.updated_by, updated_at = now() RETURNING updated_at`, [userId, JSON.stringify(s), by]);
    // Times may have moved: forget alarms not yet due, so the new times ring.
    await db.q('DELETE FROM alarm_log WHERE user_id = $1 AND due_at > now()', [userId]);
    return { settings: s, updated_by: by, updated_at: r.rows[0].updated_at, saved: true };
  }
  route('GET', /^\/api\/schedule$/, async (req, res) => {
    const u = await requireUser(req);
    json(res, 200, await loadSchedule(u.id));
  });
  route('PUT', /^\/api\/schedule$/, async (req, res) => {
    const u = await requireUser(req);
    limit('sched:' + u.id, 120, 60 * 60 * 1000);
    const b = await readJson(req);
    json(res, 200, await saveSchedule(u.id, b.settings, 'journal'));
  });

  /* ---------- economic calendar ---------- */
  const normImpact = (v) => { const s = String(v || '').toLowerCase(); return s.startsWith('high') ? 'high' : s.startsWith('med') ? 'medium' : s.startsWith('holi') ? 'holiday' : 'low'; };
  const txt = (v, n = 40) => (v === null || v === undefined || v === '' ? null : String(v).slice(0, n));
  let feedBusy = false;
  async function refreshFeed(force = false) {
    if (feedBusy) return;
    const st = await getState('news_ff');
    if (!force && st && Date.now() - new Date(st.value.tried_at || 0).getTime() < FEED_EVERY) return;
    feedBusy = true;
    const status = { tried_at: new Date().toISOString(), ok_at: st && st.value.ok_at, count: st && st.value.count, error: null };
    try {
      let rows = [], anyOk = false;
      const why = [];
      for (const url of FEEDS) {
        try {
          const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; AF-Trading-Journal/1.0)', Accept: 'application/json' }, signal: AbortSignal.timeout(20000) });
          if (!r.ok) { why.push(`${url.split('/').pop()}: HTTP ${r.status}`); continue; }
          const text = await r.text();
          let data; try { data = JSON.parse(text); } catch { why.push(`${url.split('/').pop()}: not JSON (${text.slice(0, 60).replace(/\s+/g, ' ')})`); continue; }
          if (Array.isArray(data)) { anyOk = true; rows = rows.concat(data); }
        } catch (e) { why.push(`${url.split('/').pop()}: ${e.message}`); } // next week's file is often not published yet
      }
      if (!anyOk) throw new Error('The calendar feed could not be reached (' + why.join('; ').slice(0, 240) + ').');
      let n = 0;
      for (const ev of rows.slice(0, 1500)) {
        const at = new Date(ev.date); const ccy = String(ev.country || '').toUpperCase();
        if (isNaN(at) || !/^[A-Z]{3}$/.test(ccy) || !ev.title) continue;
        const title = String(ev.title).slice(0, 160);
        await db.q(`INSERT INTO news_events (id, source, event_at, currency, title, impact, actual, forecast, previous, fetched_at) VALUES ($1,'forexfactory',$2,$3,$4,$5,$6,$7,$8,now())
          ON CONFLICT (id) DO UPDATE SET event_at = EXCLUDED.event_at, impact = EXCLUDED.impact, actual = COALESCE(EXCLUDED.actual, news_events.actual),
          forecast = EXCLUDED.forecast, previous = EXCLUDED.previous, fetched_at = now()`,
        ['ff:' + sha256(`${ccy}|${at.toISOString()}|${title}`).slice(0, 24), at.toISOString(), ccy, title, normImpact(ev.impact), txt(ev.actual), txt(ev.forecast), txt(ev.previous)]);
        n++;
      }
      await db.q(`DELETE FROM news_events WHERE event_at < now() - interval '30 days'`);
      Object.assign(status, { ok_at: new Date().toISOString(), count: n });
    } catch (e) {
      status.error = e.message;
    } finally {
      feedBusy = false;
      await setState('news_ff', status).catch(() => {});
    }
  }
  // Prefer MT5's calendar (it has actual figures) while TEMPOFX keeps it fresh; otherwise Forex Factory.
  async function newsSource() {
    const mt5 = await getState('news_mt5');
    if (mt5 && Date.now() - new Date(mt5.value.ok_at || 0).getTime() < MT5_FRESH) return { source: 'mt5', status: mt5.value };
    const ff = await getState('news_ff');
    return { source: 'forexfactory', status: ff ? ff.value : null };
  }
  const SOURCES = {
    forexfactory: { name: 'Forex Factory economic calendar', url: 'https://www.forexfactory.com/calendar' },
    mt5: { name: 'MetaTrader 5 economic calendar (sent by TEMPOFX)', url: 'https://www.mql5.com/en/economic-calendar' },
  };
  const evOut = (r) => ({ id: r.id, at: r.event_at, currency: r.currency, title: r.title, impact: r.impact, actual: r.actual, forecast: r.forecast, previous: r.previous });
  async function newsBetween(from, to) {
    const src = await newsSource();
    const r = await db.q('SELECT * FROM news_events WHERE source = $1 AND event_at >= $2 AND event_at < $3 ORDER BY event_at LIMIT 2000', [src.source, from, to]);
    return { events: r.rows.map(evOut), source: { key: src.source, ...SOURCES[src.source] }, lastUpdated: src.status ? src.status.ok_at || null : null,
      error: src.status && src.status.error ? src.status.error : null };
  }
  route('GET', /^\/api\/news$/, async (req, res) => {
    await requireUser(req);
    refreshFeed().catch(() => {});
    const from = Date.parse(req.query.get('from') || ''), to = Date.parse(req.query.get('to') || '');
    if (Number.isFinite(from) && Number.isFinite(to)) {
      if (to <= from || to - from > 32 * 86400000) throw bad('Choose a range of up to 31 days.');
      return json(res, 200, await newsBetween(new Date(from).toISOString(), new Date(to).toISOString()));
    }
    const days = Math.min(14, Math.max(1, parseInt(req.query.get('days') || '8', 10) || 8));
    const back = Math.min(7, Math.max(0, parseInt(req.query.get('back') || '1', 10) || 0));
    const now = Date.now();
    json(res, 200, await newsBetween(new Date(now - back * 86400000).toISOString(), new Date(now + days * 86400000).toISOString()));
  });

  /* ---------- push subscriptions ---------- */
  route('GET', /^\/api\/push\/key$/, async (req, res) => { await requireUser(req); json(res, 200, { publicKey: (await vapidKeys()).publicKey }); });
  route('POST', /^\/api\/push\/subscribe$/, async (req, res) => {
    const u = await requireUser(req);
    limit('psub:' + u.id, 30, 60 * 60 * 1000);
    const b = await readJson(req);
    const endpoint = String(b.endpoint || ''), k = b.keys || {};
    let host;
    const testing = process.env.PUSH_TEST_ENDPOINTS === '1'; // automated tests deliver to a local receiver
    try { const x = new URL(endpoint); if (x.protocol !== 'https:' && !testing) throw 0; host = x.hostname; } catch { throw bad('Invalid push subscription.'); }
    if (!testing && !/(^|\.)(googleapis\.com|push\.apple\.com|mozilla\.com|mozaws\.net|notify\.windows\.com|push\.services\.mozilla\.com)$/.test(host)) throw bad('Unknown push service.');
    if (!/^[A-Za-z0-9_-]{80,100}$/.test(String(k.p256dh || '')) || !/^[A-Za-z0-9_-]{16,30}$/.test(String(k.auth || ''))) throw bad('Invalid push subscription keys.');
    await db.q(`INSERT INTO push_subscriptions (user_id, endpoint, p256dh, auth, device) VALUES ($1,$2,$3,$4,$5)
      ON CONFLICT (endpoint) DO UPDATE SET user_id = EXCLUDED.user_id, p256dh = EXCLUDED.p256dh, auth = EXCLUDED.auth, device = EXCLUDED.device, fail_count = 0`,
    [u.id, endpoint.slice(0, 1000), k.p256dh, k.auth, String(req.headers['user-agent'] || '').slice(0, 160)]);
    const n = (await db.q('SELECT count(*)::int AS n FROM push_subscriptions WHERE user_id = $1', [u.id])).rows[0].n;
    json(res, 201, { ok: true, devices: n });
  });
  route('POST', /^\/api\/push\/unsubscribe$/, async (req, res) => {
    const u = await requireUser(req);
    const b = await readJson(req);
    await db.q('DELETE FROM push_subscriptions WHERE user_id = $1 AND endpoint = $2', [u.id, String(b.endpoint || '')]);
    json(res, 200, { ok: true });
  });
  route('GET', /^\/api\/push\/devices$/, async (req, res) => {
    const u = await requireUser(req);
    const r = await db.q('SELECT id, device, created_at, last_ok_at, fail_count FROM push_subscriptions WHERE user_id = $1 ORDER BY created_at', [u.id]);
    json(res, 200, { devices: r.rows });
  });

  async function pushToUser(userId, message) {
    const keys = await vapidKeys();
    const subs = (await db.q('SELECT * FROM push_subscriptions WHERE user_id = $1', [userId])).rows;
    let sent = 0;
    for (const s of subs) {
      const r = await WP.send(s, message, keys, { topic: message.tag });
      if (r.ok) { sent++; await db.q('UPDATE push_subscriptions SET last_ok_at = now(), fail_count = 0 WHERE id = $1', [s.id]); }
      else if (r.gone) await db.q('DELETE FROM push_subscriptions WHERE id = $1', [s.id]);
      else await db.q('UPDATE push_subscriptions SET fail_count = fail_count + 1 WHERE id = $1', [s.id]);
    }
    await db.q('DELETE FROM push_subscriptions WHERE user_id = $1 AND fail_count >= 20', [userId]);
    return { sent, devices: subs.length };
  }
  const message = (a, S) => ({ title: a.title, body: a.body, tag: a.key.replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 60), key: a.key, kind: a.kind,
    at: new Date(a.at).toISOString(), sound: S.alarm.sound, volume: S.alarm.volume, ringSeconds: S.alarm.ringSeconds, snoozeMin: S.alarm.snoozeMin, vibrate: S.alarm.vibrate, url: '/#/dashboard' });

  route('POST', /^\/api\/push\/test$/, async (req, res) => {
    const u = await requireUser(req);
    limit('ptest:' + u.id, 12, 60 * 60 * 1000);
    const S = (await loadSchedule(u.id)).settings;
    const r = await pushToUser(u.id, message({ key: 'test:' + Date.now(), kind: 'test', at: Date.now(), title: 'Test alarm from AF Trading Journal',
      body: 'Notifications are working on this device. Session reminders and news alerts will arrive like this.' }, S));
    if (!r.devices) throw bad('No device is set up for notifications yet. Tap "Turn on notifications on this device" first.');
    json(res, 200, r);
  });
  route('POST', /^\/api\/alarms\/snooze$/, async (req, res) => {
    const u = await requireUser(req);
    limit('snz:' + u.id, 60, 60 * 60 * 1000);
    const b = await readJson(req);
    const min = Math.min(30, Math.max(1, parseInt(b.minutes, 10) || 5));
    const r = await db.q('INSERT INTO alarm_snoozes (user_id, title, body, due_at) VALUES ($1,$2,$3, now() + make_interval(mins => $4)) RETURNING id, due_at',
      [u.id, String(b.title || 'Trading alarm').slice(0, 160), String(b.body || '').slice(0, 600), min]);
    json(res, 201, { id: r.rows[0].id, due_at: r.rows[0].due_at });
  });
  route('DELETE', new RegExp(`^/api/alarms/snooze/${UUID_RE}$`), async (req, res, m) => {
    const u = await requireUser(req);
    await db.q('DELETE FROM alarm_snoozes WHERE id = $1 AND user_id = $2', [m[1], u.id]);
    json(res, 200, { ok: true });
  });

  /* ---------- the alarm loop ---------- */
  let loopBusy = false;
  async function tick() {
    if (loopBusy) return;
    loopBusy = true;
    try {
      const now = Date.now();
      const users = (await db.q(`SELECT DISTINCT p.user_id, s.settings FROM push_subscriptions p LEFT JOIN trading_schedules s ON s.user_id = p.user_id`)).rows;
      let news = null;
      for (const row of users) {
        const S = SCH.normalize(row.settings || {});
        if (!['journal', 'both'].includes(S.push)) continue;
        if (S.news.on && !news) news = (await newsBetween(new Date(now - 86400000).toISOString(), new Date(now + 2 * 86400000).toISOString())).events;
        for (const a of SCH.dueAlarms(S, news || [], now, LOOKBACK)) {
          const ins = await db.q('INSERT INTO alarm_log (user_id, alarm_key, due_at) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING RETURNING alarm_key', [row.user_id, a.key, new Date(a.at).toISOString()]);
          if (!ins.rowCount) continue;
          const r = await pushToUser(row.user_id, message(a, S));
          await db.q('UPDATE alarm_log SET devices = $3 WHERE user_id = $1 AND alarm_key = $2', [row.user_id, a.key, r.sent]);
        }
      }
      const due = (await db.q(`UPDATE alarm_snoozes SET sent_at = now() WHERE sent_at IS NULL AND due_at <= now() AND due_at > now() - interval '15 minutes' RETURNING *`)).rows;
      for (const z of due) {
        const S = (await loadSchedule(z.user_id)).settings;
        await pushToUser(z.user_id, message({ key: 'z:' + z.id, kind: 'snooze', at: new Date(z.due_at).getTime(), title: '⏰ ' + z.title, body: z.body || '' }, S));
      }
      await db.q(`DELETE FROM alarm_snoozes WHERE due_at < now() - interval '1 day'`);
      await db.q(`DELETE FROM alarm_log WHERE due_at < now() - interval '3 days'`);
      refreshFeed().catch(() => {});
    } catch (e) {
      console.error('Alarm loop:', e.message);
    } finally {
      loopBusy = false;
    }
  }

  /* ---------- link keys: TEMPOFX shares this schedule ---------- */
  route('GET', /^\/api\/link\/keys$/, async (req, res) => {
    const u = await requireUser(req);
    const r = await db.q('SELECT id, key_hint, label, created_at, last_used_at FROM link_keys WHERE user_id = $1 ORDER BY created_at', [u.id]);
    json(res, 200, { keys: r.rows });
  });
  route('POST', /^\/api\/link\/keys$/, async (req, res) => {
    const u = await requireUser(req);
    limit('lkey:' + u.id, 10, 60 * 60 * 1000);
    if ((await db.q('SELECT count(*)::int AS n FROM link_keys WHERE user_id = $1', [u.id])).rows[0].n >= 5) throw bad('You already have 5 link keys. Remove one first.');
    const key = 'afl_' + crypto.randomBytes(24).toString('base64url');
    const r = await db.q('INSERT INTO link_keys (user_id, key_hash, key_hint) VALUES ($1,$2,$3) RETURNING id', [u.id, sha256(key), key.slice(-6)]);
    json(res, 201, { id: r.rows[0].id, key });
  });
  route('DELETE', new RegExp(`^/api/link/keys/${UUID_RE}$`), async (req, res, m) => {
    const u = await requireUser(req);
    const r = await db.q('DELETE FROM link_keys WHERE id = $1 AND user_id = $2', [m[1], u.id]);
    if (!r.rowCount) throw new HttpError(404, 'Not found.');
    json(res, 200, { ok: true });
  });
  async function linkUser(req) {
    const key = String(req.headers['x-afj-link'] || '');
    if (!/^afl_[A-Za-z0-9_-]{20,64}$/.test(key)) throw new HttpError(401, 'Missing or invalid link key.');
    limit('link:' + key.slice(-10), 600, 60 * 60 * 1000);
    const r = await db.q(`UPDATE link_keys SET last_used_at = now() WHERE key_hash = $1 RETURNING user_id`, [sha256(key)]);
    if (!r.rows[0]) throw new HttpError(401, 'This link key is not valid. Create a new one in AF Trading Journal: Settings → Schedule & alarms.');
    const u = (await db.q(`SELECT id, name FROM users WHERE id = $1 AND status = 'active'`, [r.rows[0].user_id])).rows[0];
    if (!u) throw new HttpError(403, 'Account not active.');
    return u;
  }
  route('GET', /^\/api\/link\/schedule$/, async (req, res) => {
    const u = await linkUser(req);
    const now = Date.now();
    const sch = await loadSchedule(u.id);
    const news = await newsBetween(new Date(now - 86400000).toISOString(), new Date(now + 8 * 86400000).toISOString());
    json(res, 200, { name: u.name, ...sch, news });
  });
  route('PUT', /^\/api\/link\/schedule$/, async (req, res) => {
    const u = await linkUser(req);
    const b = await readJson(req);
    json(res, 200, await saveSchedule(u.id, b.settings, 'tempofx'));
  });
  // TEMPOFX sends MT5's own calendar (with actual figures). Stored once for everyone; same validation as the feed.
  route('POST', /^\/api\/link\/news$/, async (req, res) => {
    await linkUser(req);
    const b = await readJson(req, 1024 * 1024);
    const items = Array.isArray(b.items) ? b.items.slice(0, 1500) : [];
    let n = 0;
    for (const ev of items) {
      const at = new Date(ev.at); const ccy = String(ev.currency || '').toUpperCase();
      if (isNaN(at) || !/^[A-Z]{3}$/.test(ccy) || !ev.title || !/^[A-Za-z0-9:_-]{1,40}$/.test(String(ev.id || ''))) continue;
      await db.q(`INSERT INTO news_events (id, source, event_at, currency, title, impact, actual, forecast, previous, fetched_at) VALUES ($1,'mt5',$2,$3,$4,$5,$6,$7,$8,now())
        ON CONFLICT (id) DO UPDATE SET event_at = EXCLUDED.event_at, title = EXCLUDED.title, impact = EXCLUDED.impact, actual = EXCLUDED.actual, forecast = EXCLUDED.forecast, previous = EXCLUDED.previous, fetched_at = now()`,
      ['mt5:' + String(ev.id), at.toISOString(), ccy, String(ev.title).slice(0, 160), normImpact(ev.impact), txt(ev.actual), txt(ev.forecast), txt(ev.previous)]);
      n++;
    }
    if (n) await setState('news_mt5', { ok_at: new Date().toISOString(), count: n, synced_at: b.syncedAt || null });
    json(res, 200, { stored: n });
  });

  return {
    start() {
      setTimeout(() => { refreshFeed(true).catch(() => {}); tick(); }, 3000).unref();
      setInterval(tick, LOOP_MS).unref();
    },
    tick, refreshFeed, loadSchedule, pushToUser,
  };
};
