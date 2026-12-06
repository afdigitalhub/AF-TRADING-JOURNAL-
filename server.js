'use strict';
/*
 * AF Trading Journal — server.
 * Serves the installable web app and its private JSON API.
 * Node.js (no framework) + PostgreSQL (Neon). Secrets come only from environment variables.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const db = require('./src/db');
const S = require('./public/stats.js');

const PORT = Number(process.env.PORT) || 3000;
const FOUNDER_EMAIL = (process.env.FOUNDER_EMAIL || '').trim().toLowerCase();
const ALLOW_SIGNUPS = String(process.env.ALLOW_SIGNUPS || 'true').toLowerCase() !== 'false';
const PUBLIC_DIR = path.join(__dirname, 'public');
const SESSION_DAYS = 30;
const COOKIE = 'afj_session';
const MAX_BODY = 256 * 1024;

/* ---------- helpers ---------- */
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;
const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');
const clientIp = (req) => String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim().slice(0, 64);

class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }
const bad = (msg) => new HttpError(400, msg);

function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const key = crypto.scryptSync(pw, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  return `scrypt$16384$8$1$${salt.toString('base64')}$${key.toString('base64')}`;
}
function verifyPassword(pw, stored) {
  try {
    const [alg, N, r, p, salt, hash] = String(stored).split('$');
    if (alg !== 'scrypt') return false;
    const expected = Buffer.from(hash, 'base64');
    const key = crypto.scryptSync(pw, Buffer.from(salt, 'base64'), expected.length, { N: +N, r: +r, p: +p, maxmem: 64 * 1024 * 1024 });
    return crypto.timingSafeEqual(key, expected);
  } catch { return false; }
}
const DUMMY_HASH = hashPassword(crypto.randomBytes(12).toString('hex')); // keeps sign-in timing the same for unknown emails
const strongEnough = (pw) => typeof pw === 'string' && pw.length >= 8 && pw.length <= 200 && /[A-Za-z]/.test(pw) && /\d/.test(pw);

/* ---------- rate limiting (per server instance) ---------- */
const buckets = new Map();
function limit(key, max, windowMs) {
  const now = Date.now();
  let b = buckets.get(key);
  if (!b || b.reset < now) { b = { n: 0, reset: now + windowMs }; buckets.set(key, b); }
  b.n += 1;
  if (b.n > max) throw new HttpError(429, 'Too many attempts. Please wait a few minutes and try again.');
}
setInterval(() => { const now = Date.now(); for (const [k, b] of buckets) if (b.reset < now) buckets.delete(k); }, 60_000).unref();

/* ---------- request / response ---------- */
const SECURITY_HEADERS = {
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: blob:; connect-src 'self'; manifest-src 'self'; worker-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
};
const isHttps = (req) => req.headers['x-forwarded-proto'] === 'https';
function send(res, status, body, headers = {}) {
  const h = { ...SECURITY_HEADERS, ...headers };
  if (res.req && isHttps(res.req)) h['Strict-Transport-Security'] = 'max-age=31536000; includeSubDomains';
  res.writeHead(status, h);
  res.end(body);
}
function json(res, status, obj, headers = {}) {
  send(res, status, JSON.stringify(obj), { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
}
function download(res, filename, type, body) {
  send(res, 200, body, { 'Content-Type': type, 'Cache-Control': 'no-store', 'Content-Disposition': `attachment; filename="${filename.replace(/[^\w.\- ]/g, '_')}"` });
}
function readJson(req, maxBody = MAX_BODY) {
  return new Promise((resolve, reject) => {
    const ct = String(req.headers['content-type'] || '');
    if (!ct.startsWith('application/json')) return reject(new HttpError(415, 'Send JSON.'));
    let size = 0; const chunks = [];
    req.on('data', (c) => { size += c.length; if (size > maxBody) { reject(new HttpError(413, 'That is too large.')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { const v = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); resolve(v && typeof v === 'object' ? v : {}); } catch { reject(bad('Invalid request.')); } });
    req.on('error', reject);
  });
}
function parseCookies(req) {
  const out = {};
  for (const part of String(req.headers.cookie || '').split(';')) {
    const i = part.indexOf('='); if (i < 0) continue;
    try { out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim()); } catch { /* ignore bad cookie */ }
  }
  return out;
}
const sessionCookie = (req, token, maxAge) => `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${isHttps(req) ? '; Secure' : ''}`;
// Blocks cross-site requests: anything that changes data must come from this same site.
function checkOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return;
  let host;
  try { host = new URL(origin).host; } catch { throw new HttpError(403, 'Blocked.'); }
  if (host !== req.headers.host) throw new HttpError(403, 'Blocked.');
}

/* ---------- field validation ---------- */
const F = {
  str(v, max, { required = false, label = 'This field' } = {}) {
    if (v === undefined || v === null) v = '';
    if (typeof v !== 'string' && typeof v !== 'number') throw bad(`${label} is not valid.`);
    const s = String(v).replace(/\r\n/g, '\n').trim();
    if (required && !s) throw bad(`${label} is required.`);
    if (s.length > max) throw bad(`${label} is too long (maximum ${max} characters).`);
    return s || null;
  },
  num(v, { min = -1e12, max = 1e12, required = false, label = 'This number' } = {}) {
    if (v === undefined || v === null || v === '') { if (required) throw bad(`${label} is required.`); return null; }
    const n = typeof v === 'number' ? v : Number(String(v).replace(/,/g, ''));
    if (!isFinite(n)) throw bad(`${label} must be a number.`);
    if (n < min || n > max) throw bad(`${label} must be between ${min} and ${max}.`);
    return n;
  },
  bool(v) { return v === true || v === 'true' ? true : v === false || v === 'false' ? false : null; },
  oneOf(v, list, { required = false, label = 'This choice' } = {}) {
    if (v === undefined || v === null || v === '') { if (required) throw bad(`${label} is required.`); return null; }
    if (!list.includes(v)) throw bad(`${label} is not valid.`);
    return v;
  },
  list(v, allowed, max = 20) { return Array.isArray(v) ? [...new Set(v.filter((x) => allowed.includes(x)))].slice(0, max) : []; },
  date(v, { required = false, label = 'Date' } = {}) {
    if (!v) { if (required) throw bad(`${label} is required.`); return null; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || isNaN(Date.parse(v + 'T00:00:00Z'))) throw bad(`${label} is not a valid date.`);
    return v;
  },
  instant(v, { required = false, label = 'Time' } = {}) {
    if (!v) { if (required) throw bad(`${label} is required.`); return null; }
    const d = new Date(v);
    if (typeof v !== 'string' || isNaN(d) || d.getUTCFullYear() < 1990 || d.getUTCFullYear() > 2100) throw bad(`${label} is not valid.`);
    return d.toISOString();
  },
  uuid(v, { required = false, label = 'Item' } = {}) {
    if (!v) { if (required) throw bad(`${label} is required.`); return null; }
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)) throw bad(`${label} is not valid.`);
    return v.toLowerCase();
  },
  url(v) {
    const s = F.str(v, 500, { label: 'Link' });
    if (!s) return null;
    let u; try { u = new URL(s); } catch { throw bad('Please enter a full link starting with https://'); }
    if (!['https:', 'http:'].includes(u.protocol)) throw bad('Only web links (https://) are allowed.');
    return u.toString();
  },
};
const UUID_RE = '([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})';

/* ---------- sessions ---------- */
async function createSession(req, userId) {
  const token = crypto.randomBytes(32).toString('base64url');
  await db.q(`INSERT INTO sessions (id, user_id, user_agent, expires_at) VALUES ($1, $2, $3, now() + ($4 || ' days')::interval)`,
    [sha256(token), userId, String(req.headers['user-agent'] || '').slice(0, 200), String(SESSION_DAYS)]);
  return sessionCookie(req, token, SESSION_DAYS * 86400);
}
async function currentUser(req) {
  const token = parseCookies(req)[COOKIE];
  if (!token || token.length > 100) return null;
  const { rows } = await db.q(
    `SELECT u.*, s.id AS session_id FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.id = $1 AND s.expires_at > now() AND u.status = 'active'`, [sha256(token)]);
  return rows[0] || null;
}
async function requireUser(req) {
  const u = await currentUser(req);
  if (!u) throw new HttpError(401, 'Please sign in.');
  return u;
}
const publicUser = (u) => ({
  id: u.id, email: u.email, name: u.name, role: u.role, timezone: u.timezone, photo: u.photo || '', bio: u.bio || '', goals: u.goals || '',
  experience: u.experience || '', be_threshold: Number(u.be_threshold), created_at: u.created_at,
});
const logActivity = (userId, action, ip) =>
  db.q('INSERT INTO activity_log (user_id, action, ip) VALUES ($1, $2, $3)', [userId, String(action).slice(0, 160), ip || null]).catch(() => {});

/* ---------- routing ---------- */
const routes = [];
const route = (method, pattern, handler) => routes.push({ method, pattern, handler });
const ctx = { route, db, json, download, send, readJson, HttpError, bad, limit, requireUser, logActivity, clientIp, F, UUID_RE, S };

/* ---------- auth & profile ---------- */
const DEFAULT_INSTRUMENTS = [
  { symbol: 'EURUSD', description: 'Euro vs US Dollar', asset_class: 'forex', base: 'EUR', quote: 'USD', contract: 100000, digits: 5, tick: 0.00001, pip: 0.0001, min: 0.01, step: 0.01, max: 200, order: 1,
    notes: 'Standard lot = 100,000 EUR. 1 pip = 0.0001 = 10 points. About USD 10 per pip per standard lot. Check your broker’s contract specification.' },
  { symbol: 'XAUUSD', description: 'Gold vs US Dollar', asset_class: 'metal', base: 'XAU', quote: 'USD', contract: 100, digits: 2, tick: 0.01, pip: 0.1, min: 0.01, step: 0.01, max: 100, order: 2,
    notes: 'Usually 1 lot = 100 troy ounces, so a USD 1.00 move = USD 100 per lot. Pip conventions for gold vary; here 1 pip = 0.10. Some brokers quote 3 decimals — set digits and tick size to match yours.' },
  { symbol: 'BTCUSD', description: 'Bitcoin vs US Dollar (CFD)', asset_class: 'crypto', base: 'BTC', quote: 'USD', contract: 1, digits: 2, tick: 0.01, pip: 1, min: 0.01, step: 0.01, max: 50, order: 3,
    notes: 'Usually 1 lot = 1 BTC, so a USD 1 move = USD 1 per lot. "Pips" are not standard for Bitcoin; here 1 pip = USD 1.00 of price movement. Trades 24/7 with weekend risk. Check your broker.' },
];
async function seedNewUser(client, userId) {
  for (const i of DEFAULT_INSTRUMENTS) {
    await client.query(`INSERT INTO instruments (user_id, symbol, description, asset_class, base_currency, quote_currency, contract_size, digits, tick_size, pip_size, min_lot, lot_step, max_lot, notes, sort_order)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) ON CONFLICT DO NOTHING`,
    [userId, i.symbol, i.description, i.asset_class, i.base, i.quote, i.contract, i.digits, i.tick, i.pip, i.min, i.step, i.max, i.notes, i.order]);
  }
  await client.query(`INSERT INTO strategies (user_id, name, description, rules) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING`, [userId,
    'H1 → M15 → M5 structure & liquidity',
    'Higher-timeframe direction on H1, setup on M15, execution on M5.',
    '1. H1: define direction from market structure (higher highs/lows or lower highs/lows).\n2. M15: wait for a pullback into a zone (order block / fair value gap), ideally after a liquidity sweep.\n3. M5: enter only after confirmation (break of structure and a confirming candle) in the H1 direction.\n4. Stop beyond the M5/M15 swing that invalidates the idea; target the next liquidity or at least 1:2.']);
}

route('GET', /^\/api\/health$/, async (req, res) => {
  let ok = false;
  try { await db.q('SELECT 1'); ok = true; } catch { ok = false; }
  json(res, ok ? 200 : 503, { ok, time: new Date().toISOString() });
});
route('GET', /^\/api\/config$/, async (req, res) => json(res, 200, { signups: ALLOW_SIGNUPS, calendarFeed: !!process.env.CALENDAR_FEED_URL }));

route('POST', /^\/api\/auth\/register$/, async (req, res) => {
  const ip = clientIp(req);
  limit('reg:' + ip, 10, 60 * 60 * 1000);
  const b = await readJson(req);
  const email = String(b.email || '').trim().toLowerCase();
  if (!ALLOW_SIGNUPS && email !== FOUNDER_EMAIL) throw new HttpError(403, 'New sign-ups are closed.');
  const name = F.str(String(b.name || '').replace(/\s+/g, ' '), 60, { required: true, label: 'Your name' });
  if (/[<>{}`"\\]|javascript:/i.test(name)) throw bad('Please use only letters, numbers and normal punctuation in your name.');
  if (!EMAIL_RE.test(email) || email.length > 254) throw bad('Please enter a valid email address.');
  if (!strongEnough(b.password)) throw bad('Password needs at least 8 characters, with a letter and a number.');
  const tz = typeof b.timezone === 'string' && b.timezone.length < 64 && S.validTz(b.timezone) ? b.timezone : 'Africa/Accra';
  const role = FOUNDER_EMAIL && email === FOUNDER_EMAIL ? 'founder' : 'trader';
  const hash = hashPassword(b.password);
  let user;
  try {
    user = await db.tx(async (c) => {
      const r = await c.query(`INSERT INTO users (email, password_hash, name, role, timezone, last_seen_at) VALUES ($1,$2,$3,$4,$5, now()) RETURNING *`, [email, hash, name, role, tz]);
      await seedNewUser(c, r.rows[0].id);
      return r.rows[0];
    });
  } catch (e) {
    if (e.code === '23505') throw new HttpError(409, 'An account with this email already exists. Try signing in.');
    throw e;
  }
  logActivity(user.id, 'Created account', ip);
  const cookie = await createSession(req, user.id);
  json(res, 201, { user: publicUser(user) }, { 'Set-Cookie': cookie });
});

route('POST', /^\/api\/auth\/login$/, async (req, res) => {
  const ip = clientIp(req);
  const b = await readJson(req);
  const email = String(b.email || '').trim().toLowerCase();
  limit('login:' + ip, 20, 15 * 60 * 1000);
  limit('login-email:' + email, 8, 15 * 60 * 1000);
  const { rows } = await db.q('SELECT * FROM users WHERE email = $1', [email]);
  const u = rows[0];
  const ok = verifyPassword(String(b.password || ''), u ? u.password_hash : DUMMY_HASH);
  if (!u || !ok) throw new HttpError(401, 'Email or password is incorrect.');
  if (u.status !== 'active') throw new HttpError(403, 'This account is suspended.');
  await db.q('UPDATE users SET last_seen_at = now() WHERE id = $1', [u.id]);
  await db.q('DELETE FROM sessions WHERE user_id = $1 AND expires_at < now()', [u.id]);
  logActivity(u.id, 'Signed in', ip);
  const cookie = await createSession(req, u.id);
  json(res, 200, { user: publicUser(u) }, { 'Set-Cookie': cookie });
});

route('POST', /^\/api\/auth\/logout$/, async (req, res) => {
  const token = parseCookies(req)[COOKIE];
  if (token) await db.q('DELETE FROM sessions WHERE id = $1', [sha256(token)]);
  json(res, 200, { ok: true }, { 'Set-Cookie': sessionCookie(req, '', 0) });
});

route('POST', /^\/api\/auth\/logout-all$/, async (req, res) => {
  const u = await requireUser(req);
  await db.q('DELETE FROM sessions WHERE user_id = $1 AND id <> $2', [u.id, u.session_id]);
  logActivity(u.id, 'Signed out other devices', clientIp(req));
  json(res, 200, { ok: true });
});

route('POST', /^\/api\/auth\/password$/, async (req, res) => {
  const u = await requireUser(req);
  limit('pw:' + u.id, 8, 15 * 60 * 1000);
  const b = await readJson(req);
  if (!verifyPassword(String(b.current || ''), u.password_hash)) throw bad('Your current password is not correct.');
  if (!strongEnough(b.next)) throw bad('New password needs at least 8 characters, with a letter and a number.');
  await db.q('UPDATE users SET password_hash = $1 WHERE id = $2', [hashPassword(b.next), u.id]);
  await db.q('DELETE FROM sessions WHERE user_id = $1 AND id <> $2', [u.id, u.session_id]);
  logActivity(u.id, 'Changed password', clientIp(req));
  json(res, 200, { ok: true });
});

route('GET', /^\/api\/me$/, async (req, res) => {
  const u = await requireUser(req);
  db.q(`UPDATE users SET last_seen_at = now() WHERE id = $1 AND (last_seen_at IS NULL OR last_seen_at < now() - interval '5 minutes')`, [u.id]).catch(() => {});
  json(res, 200, { user: publicUser(u) });
});

const PHOTO_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
route('PUT', /^\/api\/profile$/, async (req, res) => {
  const u = await requireUser(req);
  limit('profile:' + u.id, 60, 60 * 1000);
  const b = await readJson(req, 400 * 1024);
  const name = F.str(String(b.name || '').replace(/\s+/g, ' '), 60, { required: true, label: 'Your name' });
  if (/[<>{}`"\\]|javascript:/i.test(name)) throw bad('Please use only letters, numbers and normal punctuation in your name.');
  let photo = u.photo;
  if (b.photo === '' || b.photo === null) photo = null;
  else if (typeof b.photo === 'string' && b.photo !== u.photo) {
    if (!PHOTO_RE.test(b.photo) || b.photo.length > 300 * 1024) throw bad('Please choose a JPEG, PNG or WebP photo under 200 KB.');
    photo = b.photo;
  }
  const tz = typeof b.timezone === 'string' && S.validTz(b.timezone) ? b.timezone : u.timezone;
  const be = F.num(b.be_threshold, { min: 0, max: 100000, label: 'Breakeven threshold' });
  const r = await db.q(`UPDATE users SET name=$2, photo=$3, bio=$4, goals=$5, experience=$6, timezone=$7, be_threshold=$8 WHERE id=$1 RETURNING *`,
    [u.id, name, photo, F.str(b.bio, 1000, { label: 'About you' }), F.str(b.goals, 2000, { label: 'Goals' }), F.str(b.experience, 60, { label: 'Experience' }), tz, be === null ? u.be_threshold : be]);
  json(res, 200, { user: publicUser(r.rows[0]) });
});

route('GET', /^\/api\/activity$/, async (req, res) => {
  const u = await requireUser(req);
  const r = await db.q('SELECT action, ip, created_at FROM activity_log WHERE user_id = $1 ORDER BY created_at DESC LIMIT 30', [u.id]);
  json(res, 200, { activity: r.rows });
});

// Permanently deletes the account and everything in it.
route('POST', /^\/api\/account\/delete$/, async (req, res) => {
  const u = await requireUser(req);
  limit('del:' + u.id, 5, 60 * 60 * 1000);
  const b = await readJson(req);
  if (!verifyPassword(String(b.password || ''), u.password_hash)) throw bad('Your password is not correct.');
  if (b.confirm !== 'DELETE') throw bad('Type DELETE to confirm.');
  await db.tx(async (c) => {
    await c.query('DELETE FROM trades WHERE user_id = $1', [u.id]);
    await c.query('DELETE FROM users WHERE id = $1', [u.id]);
  });
  json(res, 200, { ok: true }, { 'Set-Cookie': sessionCookie(req, '', 0) });
});

/* ---------- feature modules ---------- */
require('./src/setup')(ctx);
require('./src/trades')(ctx);
require('./src/workspace')(ctx);
const academy = require('./src/academy')(ctx);
require('./src/reports')(ctx);
require('./src/mt5')(ctx);
const schedule = require('./src/schedule')(ctx);

/* ---------- static files ---------- */
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8', '.mq5': 'application/octet-stream', '.woff': 'font/woff', '.woff2': 'font/woff2',
};
function serveStatic(req, res, pathname) {
  let rel;
  try { rel = decodeURIComponent(pathname); } catch { return send(res, 400, 'Bad request'); }
  if (rel === '/' || !path.extname(rel)) rel = '/index.html';
  const file = path.normalize(path.join(PUBLIC_DIR, rel));
  if (!file.startsWith(PUBLIC_DIR + path.sep)) return send(res, 404, 'Not found');
  fs.readFile(file, (err, buf) => {
    if (err) return send(res, 404, 'Not found', { 'Content-Type': 'text/plain' });
    const ext = path.extname(file);
    const noCache = ext === '.html' || file.endsWith('sw.js') || ext === '.webmanifest';
    send(res, 200, req.method === 'HEAD' ? undefined : buf, {
      'Content-Type': TYPES[ext] || 'application/octet-stream',
      'Cache-Control': noCache || ext === '.js' || ext === '.css' ? 'no-cache' : ext === '.woff' ? 'public, max-age=31536000, immutable' : 'public, max-age=3600',
      ...(file.endsWith('sw.js') ? { 'Service-Worker-Allowed': '/' } : {}),
      ...(ext === '.mq5' ? { 'Content-Disposition': `attachment; filename="${path.basename(file)}"`, 'Cache-Control': 'no-cache' } : {}),
    });
  });
}

/* ---------- server ---------- */
const server = http.createServer(async (req, res) => {
  res.req = req;
  const url = new URL(req.url, 'http://local');
  const p = url.pathname;
  if (req.headers['x-forwarded-proto'] === 'http') return send(res, 301, '', { Location: `https://${req.headers.host}${req.url}` });
  if (!p.startsWith('/api/')) {
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method not allowed');
    return serveStatic(req, res, p);
  }
  try {
    if (req.method !== 'GET') checkOrigin(req);
    req.query = url.searchParams;
    for (const r of routes) {
      if (r.method !== req.method) continue;
      const m = p.match(r.pattern);
      if (m) return await r.handler(req, res, m);
    }
    throw new HttpError(404, 'Not found.');
  } catch (e) {
    if (e instanceof HttpError) return json(res, e.status, { error: e.message });
    if (e && e.code === '22P02') return json(res, 400, { error: 'Invalid value.' });
    console.error('API error', p, e && e.message);
    db.q('INSERT INTO error_log (path, message) VALUES ($1, $2)', [p.slice(0, 120), String((e && e.message) || e).slice(0, 300)]).catch(() => {});
    if (!res.headersSent) return json(res, 500, { error: 'Something went wrong on our side. Please try again.' });
  }
});

db.migrate()
  .then(() => academy.sync())
  .then(() => server.listen(PORT, () => { schedule.start(); console.log(`AF Trading Journal running on port ${PORT} · sign-ups ${ALLOW_SIGNUPS ? 'open' : 'closed'}`); }))
  .catch((e) => { console.error('Startup failed:', e.message); process.exit(1); });

module.exports = { hashPassword, verifyPassword, strongEnough };
