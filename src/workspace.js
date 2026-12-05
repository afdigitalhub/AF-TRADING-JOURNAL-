'use strict';
// Market analysis workspace, trading plan, journal notes, economic calendar and personal resources.
module.exports = function workspace({ route, db, json, send, readJson, HttpError, bad, limit, requireUser, logActivity, clientIp, F, UUID_RE }) {
  const own = async (table, id, userId) => {
    const r = await db.q(`SELECT * FROM ${table} WHERE id = $1 AND user_id = $2`, [id, userId]);
    if (!r.rowCount) throw new HttpError(404, 'Not found.');
    return r.rows[0];
  };
  const symbolOf = (v) => {
    const s = String(v || '').trim().toUpperCase();
    if (!/^[A-Z0-9._#-]{2,20}$/.test(s)) throw bad('Choose an instrument.');
    return s;
  };

  /* ---------- market analysis (manual; no live prices) ---------- */
  const A_FIELDS = ['symbol', 'analysis_date', 'timeframe', 'bias', 'htf_structure', 'important_levels', 'support_resistance', 'liquidity_areas', 'key_levels', 'news_notes',
    'bullish_scenario', 'bearish_scenario', 'invalidation_level', 'observations', 'review'];
  function cleanAnalysis(b) {
    const t = (k, label) => F.str(b[k], 3000, { label });
    return {
      symbol: symbolOf(b.symbol), analysis_date: F.date(b.analysis_date, { required: true, label: 'Analysis date' }),
      timeframe: F.oneOf(b.timeframe, ['MN', 'W1', 'D1', 'H4', 'H1', 'M30', 'M15', 'M5', 'M1'], { label: 'Timeframe' }),
      bias: F.oneOf(b.bias, ['bullish', 'bearish', 'neutral'], { label: 'Market bias' }),
      htf_structure: t('htf_structure', 'Higher-timeframe structure'), important_levels: t('important_levels', 'Important highs and lows'),
      support_resistance: t('support_resistance', 'Support and resistance'), liquidity_areas: t('liquidity_areas', 'Liquidity areas'), key_levels: t('key_levels', 'Key levels'),
      news_notes: t('news_notes', 'News notes'), bullish_scenario: t('bullish_scenario', 'Bullish scenario'), bearish_scenario: t('bearish_scenario', 'Bearish scenario'),
      invalidation_level: F.str(b.invalidation_level, 300, { label: 'Invalidation level' }), observations: t('observations', 'Observations'), review: t('review', 'Review'),
    };
  }
  route('GET', /^\/api\/analyses$/, async (req, res) => {
    const u = await requireUser(req);
    const args = [u.id]; let where = 'user_id = $1';
    if (req.query.get('symbol')) { args.push(String(req.query.get('symbol')).toUpperCase()); where += ` AND symbol = $${args.length}`; }
    if (req.query.get('from')) { args.push(F.date(req.query.get('from'))); where += ` AND analysis_date >= $${args.length}`; }
    if (req.query.get('to')) { args.push(F.date(req.query.get('to'))); where += ` AND analysis_date <= $${args.length}`; }
    const r = await db.q(`SELECT * FROM market_analyses WHERE ${where} ORDER BY analysis_date DESC, updated_at DESC LIMIT 300`, args);
    json(res, 200, { analyses: r.rows });
  });
  route('POST', /^\/api\/analyses$/, async (req, res) => {
    const u = await requireUser(req);
    limit('an:' + u.id, 200, 60 * 60 * 1000);
    const a = cleanAnalysis(await readJson(req));
    const r = await db.q(`INSERT INTO market_analyses (user_id, ${A_FIELDS.join(',')}) VALUES ($1, ${A_FIELDS.map((_, i) => '$' + (i + 2)).join(',')}) RETURNING id`, [u.id, ...A_FIELDS.map((k) => a[k])]);
    json(res, 201, { id: r.rows[0].id });
  });
  route('PUT', new RegExp(`^/api/analyses/${UUID_RE}$`), async (req, res, m) => {
    const u = await requireUser(req);
    await own('market_analyses', m[1], u.id);
    const a = cleanAnalysis(await readJson(req));
    await db.q(`UPDATE market_analyses SET ${A_FIELDS.map((k, i) => `${k} = $${i + 3}`).join(', ')}, updated_at = now() WHERE id = $1 AND user_id = $2`, [m[1], u.id, ...A_FIELDS.map((k) => a[k])]);
    json(res, 200, { ok: true });
  });
  route('DELETE', new RegExp(`^/api/analyses/${UUID_RE}$`), async (req, res, m) => {
    const u = await requireUser(req);
    const r = await db.q('DELETE FROM market_analyses WHERE id = $1 AND user_id = $2', [m[1], u.id]);
    if (!r.rowCount) throw new HttpError(404, 'Not found.');
    json(res, 200, { ok: true });
  });

  /* ---------- trading plan ---------- */
  const SESS = ['asian', 'london', 'london_ny', 'newyork', 'off'];
  route('GET', /^\/api\/plan$/, async (req, res) => {
    const u = await requireUser(req);
    const r = await db.q('SELECT * FROM trading_plans WHERE user_id = $1', [u.id]);
    json(res, 200, { plan: r.rows[0] || null });
  });
  route('PUT', /^\/api\/plan$/, async (req, res) => {
    const u = await requireUser(req);
    limit('plan:' + u.id, 120, 60 * 60 * 1000);
    const b = await readJson(req);
    const syms = Array.isArray(b.instruments) ? [...new Set(b.instruments.map((s) => String(s).toUpperCase()).filter((s) => /^[A-Z0-9._#-]{2,20}$/.test(s)))].slice(0, 30) : [];
    const checklist = Array.isArray(b.checklist) ? b.checklist.map((c) => F.str(typeof c === 'string' ? c : c && c.item, 200, { label: 'Checklist item' })).filter(Boolean).slice(0, 40) : [];
    const t = (k, label) => F.str(b[k], 5000, { label });
    const pct = (k, label) => F.num(b[k], { min: 0, max: 100, label });
    const int = (k, label, max) => { const v = F.num(b[k], { min: 0, max, label }); return v === null ? null : Math.round(v); };
    const p = {
      instruments: syms, sessions: Array.isArray(b.sessions) ? b.sessions.filter((s) => SESS.includes(s)) : [],
      strategy: t('strategy', 'Strategy'), entry_conditions: t('entry_conditions', 'Entry conditions'), stop_rules: t('stop_rules', 'Stop-loss rules'), target_rules: t('target_rules', 'Take-profit rules'),
      risk_per_trade: pct('risk_per_trade', 'Risk per trade'), max_trades_per_day: int('max_trades_per_day', 'Maximum trades per day', 100),
      max_daily_loss_pct: pct('max_daily_loss_pct', 'Maximum daily loss'), max_weekly_loss_pct: pct('max_weekly_loss_pct', 'Maximum weekly loss'), max_drawdown_pct: pct('max_drawdown_pct', 'Maximum drawdown'),
      max_consecutive_losses: int('max_consecutive_losses', 'Maximum consecutive losses', 100),
      revenge_rules: t('revenge_rules', 'Rules against revenge trading'), overtrading_rules: t('overtrading_rules', 'Rules against overtrading'), other_rules: t('other_rules', 'Other rules'),
    };
    const keys = Object.keys(p);
    await db.q(`INSERT INTO trading_plans (user_id, ${keys.join(',')}, checklist, updated_at) VALUES ($1, ${keys.map((_, i) => '$' + (i + 2)).join(',')}, $${keys.length + 2}, now())
      ON CONFLICT (user_id) DO UPDATE SET ${keys.map((k) => `${k} = EXCLUDED.${k}`).join(', ')}, checklist = EXCLUDED.checklist, updated_at = now()`,
    [u.id, ...keys.map((k) => p[k]), JSON.stringify(checklist)]);
    logActivity(u.id, 'Updated trading plan', clientIp(req));
    json(res, 200, { ok: true });
  });
  route('POST', /^\/api\/plan\/reviewed$/, async (req, res) => {
    const u = await requireUser(req);
    const r = await db.q('UPDATE trading_plans SET reviewed_at = now() WHERE user_id = $1 RETURNING reviewed_at', [u.id]);
    if (!r.rowCount) throw bad('Write your trading plan first.');
    json(res, 200, { reviewed_at: r.rows[0].reviewed_at });
  });

  /* ---------- journal notes (daily/weekly reviews, psychology) ---------- */
  const KINDS = ['daily', 'weekly', 'monthly', 'psychology', 'lesson', 'general'];
  const cleanNote = (b) => ({
    note_date: F.date(b.note_date, { required: true, label: 'Date' }), kind: F.oneOf(b.kind, KINDS, { required: true, label: 'Type' }),
    title: F.str(b.title, 120, { label: 'Title' }), body: F.str(b.body, 20000, { required: true, label: 'Note' }), mood: F.str(b.mood, 30, { label: 'Mood' }),
  });
  route('GET', /^\/api\/notes$/, async (req, res) => {
    const u = await requireUser(req);
    const args = [u.id]; let where = 'user_id = $1';
    if (KINDS.includes(req.query.get('kind'))) { args.push(req.query.get('kind')); where += ` AND kind = $${args.length}`; }
    const r = await db.q(`SELECT * FROM journal_notes WHERE ${where} ORDER BY note_date DESC, created_at DESC LIMIT 300`, args);
    json(res, 200, { notes: r.rows });
  });
  route('POST', /^\/api\/notes$/, async (req, res) => {
    const u = await requireUser(req);
    limit('note:' + u.id, 200, 60 * 60 * 1000);
    const n = cleanNote(await readJson(req));
    const r = await db.q('INSERT INTO journal_notes (user_id, note_date, kind, title, body, mood) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id', [u.id, n.note_date, n.kind, n.title, n.body, n.mood]);
    json(res, 201, { id: r.rows[0].id });
  });
  route('PUT', new RegExp(`^/api/notes/${UUID_RE}$`), async (req, res, m) => {
    const u = await requireUser(req);
    const n = cleanNote(await readJson(req));
    const r = await db.q('UPDATE journal_notes SET note_date=$3, kind=$4, title=$5, body=$6, mood=$7, updated_at=now() WHERE id=$1 AND user_id=$2', [m[1], u.id, n.note_date, n.kind, n.title, n.body, n.mood]);
    if (!r.rowCount) throw new HttpError(404, 'Not found.');
    json(res, 200, { ok: true });
  });
  route('DELETE', new RegExp(`^/api/notes/${UUID_RE}$`), async (req, res, m) => {
    const u = await requireUser(req);
    const r = await db.q('DELETE FROM journal_notes WHERE id = $1 AND user_id = $2', [m[1], u.id]);
    if (!r.rowCount) throw new HttpError(404, 'Not found.');
    json(res, 200, { ok: true });
  });

  /* ---------- economic calendar ---------- */
  const cleanEvent = (b) => {
    const ccy = String(b.currency || '').trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(ccy)) throw bad('Currency must be a 3-letter code such as USD.');
    return {
      event_at: F.instant(b.event_at, { required: true, label: 'Event date and time' }), currency: ccy, title: F.str(b.title, 160, { required: true, label: 'Event' }),
      impact: F.oneOf(b.impact, ['low', 'medium', 'high'], { required: true, label: 'Impact' }), forecast: F.str(b.forecast, 40, { label: 'Forecast' }),
      previous: F.str(b.previous, 40, { label: 'Previous' }), actual: F.str(b.actual, 40, { label: 'Actual' }), notes: F.str(b.notes, 2000, { label: 'Notes' }),
    };
  };
  route('GET', /^\/api\/calendar$/, async (req, res) => {
    const u = await requireUser(req);
    const from = F.instant(req.query.get('from')) || new Date(Date.now() - 7 * 86400000).toISOString();
    const to = F.instant(req.query.get('to')) || new Date(Date.now() + 14 * 86400000).toISOString();
    const r = await db.q('SELECT * FROM calendar_events WHERE user_id = $1 AND event_at >= $2 AND event_at < $3 ORDER BY event_at LIMIT 1000', [u.id, from, to]);
    json(res, 200, { events: r.rows, feed: !!process.env.CALENDAR_FEED_URL });
  });
  route('POST', /^\/api\/calendar$/, async (req, res) => {
    const u = await requireUser(req);
    limit('cal:' + u.id, 300, 60 * 60 * 1000);
    const e = cleanEvent(await readJson(req));
    const r = await db.q('INSERT INTO calendar_events (user_id, event_at, currency, title, impact, forecast, previous, actual, notes) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id',
      [u.id, e.event_at, e.currency, e.title, e.impact, e.forecast, e.previous, e.actual, e.notes]);
    json(res, 201, { id: r.rows[0].id });
  });
  route('PUT', new RegExp(`^/api/calendar/${UUID_RE}$`), async (req, res, m) => {
    const u = await requireUser(req);
    const e = cleanEvent(await readJson(req));
    const r = await db.q('UPDATE calendar_events SET event_at=$3, currency=$4, title=$5, impact=$6, forecast=$7, previous=$8, actual=$9, notes=$10 WHERE id=$1 AND user_id=$2',
      [m[1], u.id, e.event_at, e.currency, e.title, e.impact, e.forecast, e.previous, e.actual, e.notes]);
    if (!r.rowCount) throw new HttpError(404, 'Not found.');
    json(res, 200, { ok: true });
  });
  route('DELETE', new RegExp(`^/api/calendar/${UUID_RE}$`), async (req, res, m) => {
    const u = await requireUser(req);
    const r = await db.q('DELETE FROM calendar_events WHERE id = $1 AND user_id = $2', [m[1], u.id]);
    if (!r.rowCount) throw new HttpError(404, 'Not found.');
    json(res, 200, { ok: true });
  });
  // Integration point for a live calendar feed. Set CALENDAR_FEED_URL on the server to a JSON feed that returns
  // an array of { title, country (currency), date (ISO), impact: "High"|"Medium"|"Low", forecast, previous }.
  // Nothing is shown as "live" unless that feed is configured and actually returns data.
  route('POST', /^\/api\/calendar\/import$/, async (req, res) => {
    const u = await requireUser(req);
    limit('calimp:' + u.id, 10, 60 * 60 * 1000);
    const feed = process.env.CALENDAR_FEED_URL;
    if (!feed) throw bad('No calendar feed is connected. Events are added by hand until a feed is configured on the server (CALENDAR_FEED_URL).');
    let data;
    try {
      const r = await fetch(feed, { headers: { 'User-Agent': 'AF-Trading-Journal/1.0' }, signal: AbortSignal.timeout(15000) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      data = await r.json();
    } catch (e) { throw new HttpError(502, 'The calendar feed could not be reached right now. Please try again later.'); }
    if (!Array.isArray(data)) throw new HttpError(502, 'The calendar feed returned an unexpected format.');
    let n = 0;
    for (const ev of data.slice(0, 500)) {
      const at = new Date(ev.date); const ccy = String(ev.country || ev.currency || '').toUpperCase();
      if (isNaN(at) || !/^[A-Z]{3}$/.test(ccy) || !ev.title) continue;
      const impact = String(ev.impact || '').toLowerCase();
      const ext = `${ccy}|${at.toISOString()}|${String(ev.title).slice(0, 100)}`;
      await db.q(`INSERT INTO calendar_events (user_id, event_at, currency, title, impact, forecast, previous, actual, source, external_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'feed',$9)
        ON CONFLICT (user_id, source, external_id) DO UPDATE SET forecast = EXCLUDED.forecast, previous = EXCLUDED.previous, actual = COALESCE(EXCLUDED.actual, calendar_events.actual)`,
      [u.id, at.toISOString(), ccy, String(ev.title).slice(0, 160), ['low', 'medium', 'high'].includes(impact) ? impact : 'low',
        ev.forecast ? String(ev.forecast).slice(0, 40) : null, ev.previous ? String(ev.previous).slice(0, 40) : null, ev.actual ? String(ev.actual).slice(0, 40) : null, ext]);
      n++;
    }
    json(res, 200, { imported: n });
  });

  /* ---------- personal resources ---------- */
  route('GET', /^\/api\/resources$/, async (req, res) => {
    const u = await requireUser(req);
    const r = await db.q('SELECT * FROM resources WHERE user_id = $1 ORDER BY category NULLS LAST, created_at DESC', [u.id]);
    json(res, 200, { resources: r.rows });
  });
  route('POST', /^\/api\/resources$/, async (req, res) => {
    const u = await requireUser(req);
    limit('res:' + u.id, 100, 60 * 60 * 1000);
    const b = await readJson(req);
    const r = await db.q('INSERT INTO resources (user_id, title, url, category, notes) VALUES ($1,$2,$3,$4,$5) RETURNING id',
      [u.id, F.str(b.title, 120, { required: true, label: 'Title' }), F.url(b.url), F.str(b.category, 40, { label: 'Category' }), F.str(b.notes, 2000, { label: 'Notes' })]);
    json(res, 201, { id: r.rows[0].id });
  });
  route('DELETE', new RegExp(`^/api/resources/${UUID_RE}$`), async (req, res, m) => {
    const u = await requireUser(req);
    const r = await db.q('DELETE FROM resources WHERE id = $1 AND user_id = $2', [m[1], u.id]);
    if (!r.rowCount) throw new HttpError(404, 'Not found.');
    json(res, 200, { ok: true });
  });

  /* ---------- full backup of the trader's own data (JSON) ---------- */
  route('GET', /^\/api\/backup$/, async (req, res) => {
    const u = await requireUser(req);
    limit('backup:' + u.id, 10, 60 * 60 * 1000);
    const t = async (sql) => (await db.q(sql, [u.id])).rows;
    const data = {
      exported_at: new Date().toISOString(), app: 'AF Trading Journal', user: { name: u.name, email: u.email, timezone: u.timezone },
      accounts: await t('SELECT * FROM trading_accounts WHERE user_id = $1'), cash_flows: await t('SELECT * FROM cash_flows WHERE user_id = $1'),
      instruments: await t('SELECT * FROM instruments WHERE user_id = $1'), strategies: await t('SELECT * FROM strategies WHERE user_id = $1'),
      trades: await t('SELECT * FROM trades WHERE user_id = $1 ORDER BY opened_at'), analyses: await t('SELECT * FROM market_analyses WHERE user_id = $1'),
      plan: await t('SELECT * FROM trading_plans WHERE user_id = $1'), notes: await t('SELECT * FROM journal_notes WHERE user_id = $1'),
      calendar: await t('SELECT * FROM calendar_events WHERE user_id = $1'), resources: await t('SELECT * FROM resources WHERE user_id = $1'),
      academy_progress: await t('SELECT * FROM lesson_progress WHERE user_id = $1'), certificates: await t('SELECT * FROM certificates WHERE user_id = $1'),
    };
    send(res, 200, JSON.stringify(data, null, 2), { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Disposition': `attachment; filename="af-trading-journal-backup-${new Date().toISOString().slice(0, 10)}.json"` });
  });
};
