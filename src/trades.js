'use strict';
// Trade journal: create, edit, delete, search/filter, screenshots and CSV export.
const C = require('../public/calc.js');
const { toCsv } = require('./csv');

const EMOTIONS = ['calm', 'patient', 'confident', 'fearful', 'greedy', 'impatient', 'frustrated', 'disciplined', 'hesitant', 'overconfident'];
const TIMEFRAMES = ['M1', 'M5', 'M15', 'M30', 'H1', 'H4', 'D1', 'W1', 'MN'];
const CANDLES = ['engulfing', 'pin_bar', 'inside_bar', 'rejection', 'momentum', 'doji', 'morning_evening_star', 'other', 'none'];
const SHOT_KINDS = ['h1', 'm15', 'm5', 'entry', 'exit'];
const MAX_SHOT = 2 * 1024 * 1024;

module.exports = function trades({ route, db, json, download, send, readJson, HttpError, bad, limit, requireUser, logActivity, clientIp, F, UUID_RE, S }) {
  const LIST_FIELDS = `t.*, s.name AS strategy_name, a.name AS account_name, a.currency AS account_currency,
    COALESCE((SELECT array_agg(x.kind ORDER BY x.kind) FROM trade_screenshots x WHERE x.trade_id = t.id), '{}') AS shots`;

  // Balance of an account just before a moment: start + cash flows + closed trades before it.
  async function balanceAt(accountId, at, excludeId) {
    const r = await db.q(`SELECT a.starting_balance
        + COALESCE((SELECT SUM(CASE WHEN f.kind='deposit' THEN f.amount ELSE -f.amount END) FROM cash_flows f WHERE f.account_id = a.id AND f.flow_date <= $2::timestamptz::date), 0)
        + COALESCE((SELECT SUM(t.net_pnl) FROM trades t WHERE t.account_id = a.id AND t.status = 'closed' AND t.closed_at <= $2 AND ($3::uuid IS NULL OR t.id <> $3)), 0) AS bal
      FROM trading_accounts a WHERE a.id = $1`, [accountId, at, excludeId || null]);
    return r.rowCount ? Number(r.rows[0].bal) : null;
  }

  async function cleanTrade(u, b, existingId) {
    const accountId = F.uuid(b.account_id, { required: true, label: 'Trading account' });
    const acc = (await db.q('SELECT * FROM trading_accounts WHERE id = $1 AND user_id = $2', [accountId, u.id])).rows[0];
    if (!acc) throw bad('Choose one of your trading accounts.');
    const instId = F.uuid(b.instrument_id, { required: true, label: 'Instrument' });
    const inst = (await db.q('SELECT * FROM instruments WHERE id = $1 AND user_id = $2', [instId, u.id])).rows[0];
    if (!inst) throw bad('Choose one of your instruments.');
    const strategyId = F.uuid(b.strategy_id, { label: 'Strategy' });
    if (strategyId && !(await db.q('SELECT 1 FROM strategies WHERE id = $1 AND user_id = $2', [strategyId, u.id])).rowCount) throw bad('Choose one of your strategies.');

    const status = F.oneOf(b.status, ['open', 'closed'], { required: true, label: 'Status' });
    const direction = F.oneOf(b.direction, ['buy', 'sell'], { required: true, label: 'Buy or sell' });
    const opened_at = F.instant(b.opened_at, { required: true, label: 'Entry date and time' });
    const closed_at = status === 'closed' ? F.instant(b.closed_at, { required: true, label: 'Exit date and time' }) : null;
    if (closed_at && closed_at < opened_at) throw bad('The exit time must be after the entry time.');
    if (new Date(opened_at) > new Date(Date.now() + 5 * 60000)) throw bad('The entry time is in the future.');
    const price = (v, label, required) => F.num(v, { min: 1e-10, max: 1e9, required, label });
    const lot_size = F.num(b.lot_size, { min: Number(inst.min_lot) > 0 ? 0.0001 : 0.0001, max: 100000, required: true, label: 'Lot size' });
    const entry = price(b.entry_price, 'Entry price', true);
    const sl = price(b.stop_loss, 'Stop-loss price', false);
    const tp = price(b.take_profit, 'Take-profit price', false);
    const exit = status === 'closed' ? price(b.exit_price, 'Exit price', true) : null;
    if (sl !== null && (direction === 'buy' ? sl >= entry : sl <= entry)) throw bad(`For a ${direction}, the original stop-loss must be ${direction === 'buy' ? 'below' : 'above'} the entry price. Record the stop you placed at entry.`);
    if (tp !== null && (direction === 'buy' ? tp <= entry : tp >= entry)) throw bad(`For a ${direction}, the take-profit must be ${direction === 'buy' ? 'above' : 'below'} the entry price.`);
    const profit = status === 'closed' ? F.num(b.profit, { min: -1e10, max: 1e10, required: true, label: 'Actual profit or loss' }) : null;
    const commission = Math.abs(F.num(b.commission, { min: -1e9, max: 1e9, label: 'Commission' }) || 0);
    const swap = F.num(b.swap, { min: -1e9, max: 1e9, label: 'Swap' }) || 0;
    const floating = status === 'open' ? F.num(b.floating_pnl, { min: -1e10, max: 1e10, label: 'Floating P/L' }) : null;
    let balance_before = F.num(b.balance_before, { min: -1e10, max: 1e10, label: 'Balance before trade' });
    const balance_after = status === 'closed' ? F.num(b.balance_after, { min: -1e10, max: 1e10, label: 'Balance after trade' }) : null;
    let risk_amount = F.num(b.risk_amount, { min: 0, max: 1e10, label: 'Monetary risk' });
    let risk_percent = F.num(b.risk_percent, { min: 0, max: 100, label: 'Risk percentage' });

    // Fill in risk from the instrument's contract specification when it was left blank.
    if (risk_amount === null && sl !== null) {
      const conv = C.conversion(inst, acc.currency, entry).rate;
      if (isFinite(conv)) risk_amount = Math.round(C.riskFromPosition({ inst, lots: lot_size, entry, stop: sl, conv }).risk * 100) / 100;
    }
    if (risk_percent === null && risk_amount !== null) {
      const bal = balance_before !== null ? balance_before : await balanceAt(acc.id, opened_at, existingId);
      if (bal && bal > 0) risk_percent = Math.round(risk_amount / bal * 100 * 10000) / 10000;
    }
    const net = profit !== null ? profit - commission + swap : null;
    let outcome = status === 'closed' ? F.oneOf(b.outcome, ['win', 'loss', 'breakeven'], { label: 'Outcome' }) : null;
    if (status === 'closed' && !outcome) outcome = S.outcomeOf(net, Number(u.be_threshold));

    const emotionsBefore = F.list(b.emotions_before, EMOTIONS);
    const emotionsAfter = status === 'closed' ? F.list(b.emotions_after, EMOTIONS) : F.list(b.emotions_after, EMOTIONS);
    let checklist = null;
    if (Array.isArray(b.checklist)) checklist = b.checklist.slice(0, 40).map((c) => ({ item: F.str(c && c.item, 200, { label: 'Checklist item' }) || '', ok: !!(c && c.ok) })).filter((c) => c.item);
    const tags = Array.isArray(b.tags) ? [...new Set(b.tags.map((t) => String(t).trim().toLowerCase().slice(0, 30)).filter((t) => /^[\w\- ]+$/.test(t)))].slice(0, 12) : [];
    const rating = F.num(b.rating, { min: 1, max: 5, label: 'Rating' });

    return {
      account_id: acc.id, instrument_id: inst.id, symbol: inst.symbol, strategy_id: strategyId, status, direction, opened_at, closed_at,
      lot_size, entry_price: entry, stop_loss: sl, take_profit: tp, exit_price: exit, balance_before, balance_after, risk_percent, risk_amount,
      profit, commission, swap, floating_pnl: floating,
      session: F.oneOf(b.session, Object.keys(S.SESSIONS), { label: 'Session' }) || S.sessionOf(opened_at),
      timeframe: F.oneOf(b.timeframe, TIMEFRAMES, { label: 'Timeframe' }),
      outcome,
      h1_direction: F.oneOf(b.h1_direction, ['bullish', 'bearish', 'ranging'], { label: 'H1 direction' }),
      h1_structure: F.str(b.h1_structure, 1000, { label: 'H1 structure' }),
      m15_setup: F.str(b.m15_setup, 1000, { label: 'M15 setup' }),
      liquidity_sweep: F.bool(b.liquidity_sweep) === true, pullback: F.bool(b.pullback) === true, order_block: F.bool(b.order_block) === true,
      fair_value_gap: F.bool(b.fair_value_gap) === true, m5_confirmation: F.bool(b.m5_confirmation) === true,
      candle_confirmation: F.oneOf(b.candle_confirmation, CANDLES, { label: 'Candle confirmation' }),
      entry_reason: F.str(b.entry_reason, 2000, { label: 'Reason for entry' }),
      exit_reason: F.str(b.exit_reason, 2000, { label: 'Reason for exit' }),
      followed_plan: F.bool(b.followed_plan),
      emotions_before: emotionsBefore, emotions_after: emotionsAfter,
      reflection: F.str(b.reflection, 5000, { label: 'Reflection' }),
      rating, checklist: checklist ? JSON.stringify(checklist) : null, tags,
    };
  }
  const COLS = ['account_id', 'instrument_id', 'symbol', 'strategy_id', 'status', 'direction', 'opened_at', 'closed_at', 'lot_size', 'entry_price', 'stop_loss', 'take_profit', 'exit_price',
    'balance_before', 'balance_after', 'risk_percent', 'risk_amount', 'profit', 'commission', 'swap', 'floating_pnl', 'session', 'timeframe', 'outcome', 'h1_direction', 'h1_structure',
    'm15_setup', 'liquidity_sweep', 'pullback', 'order_block', 'fair_value_gap', 'm5_confirmation', 'candle_confirmation', 'entry_reason', 'exit_reason', 'followed_plan',
    'emotions_before', 'emotions_after', 'reflection', 'rating', 'checklist', 'tags'];

  // Filters shared by the list and the export.
  function buildFilter(u, q) {
    const where = ['t.user_id = $1']; const args = [u.id];
    const add = (sql, v) => { args.push(v); where.push(sql.replace('?', '$' + args.length)); };
    const tz = u.timezone;
    const period = q.get('period');
    if (period && period !== 'all') {
      const r = S.periodRange(period, tz, new Date(), { from: q.get('from'), to: q.get('to') });
      if (r.from) add('COALESCE(t.closed_at, t.opened_at) >= ?', r.from.toISOString());
      if (r.to) add('COALESCE(t.closed_at, t.opened_at) < ?', r.to.toISOString());
    }
    if (q.get('account') && /^[0-9a-f-]{36}$/.test(q.get('account'))) add('t.account_id = ?', q.get('account'));
    if (q.get('symbol')) add('t.symbol = ?', String(q.get('symbol')).toUpperCase().slice(0, 20));
    if (['win', 'loss', 'breakeven'].includes(q.get('outcome'))) add('t.outcome = ?', q.get('outcome'));
    if (q.get('outcome') === 'open' || q.get('status') === 'open') where.push(`t.status = 'open'`);
    if (q.get('status') === 'closed') where.push(`t.status = 'closed'`);
    if (q.get('strategy') === 'none') where.push('t.strategy_id IS NULL');
    else if (q.get('strategy') && /^[0-9a-f-]{36}$/.test(q.get('strategy'))) add('t.strategy_id = ?', q.get('strategy'));
    if (['buy', 'sell'].includes(q.get('direction'))) add('t.direction = ?', q.get('direction'));
    if (Object.keys(S.SESSIONS).includes(q.get('session'))) add('t.session = ?', q.get('session'));
    if (q.get('review') === '1') where.push('t.needs_review = true');
    if (q.get('source') === 'mt5') where.push("t.source = 'mt5'");
    if (q.get('plan') === 'yes') where.push('t.followed_plan = true');
    if (q.get('plan') === 'no') where.push('t.followed_plan = false');
    const search = String(q.get('q') || '').trim().slice(0, 80);
    if (search) {
      args.push('%' + search.replace(/[\\%_]/g, (c) => '\\' + c) + '%');
      const p = '$' + args.length;
      where.push(`(t.symbol ILIKE ${p} OR t.entry_reason ILIKE ${p} OR t.exit_reason ILIKE ${p} OR t.reflection ILIKE ${p} OR t.h1_structure ILIKE ${p} OR t.m15_setup ILIKE ${p} OR array_to_string(t.tags, ' ') ILIKE ${p} OR s.name ILIKE ${p})`);
    }
    return { where: where.join(' AND '), args };
  }
  const SORTS = { newest: 'COALESCE(t.closed_at, t.opened_at) DESC', oldest: 'COALESCE(t.closed_at, t.opened_at) ASC', pnl_desc: 't.net_pnl DESC NULLS LAST', pnl_asc: 't.net_pnl ASC NULLS LAST' };

  route('GET', /^\/api\/trades$/, async (req, res) => {
    const u = await requireUser(req);
    const { where, args } = buildFilter(u, req.query);
    const lim = Math.min(500, Math.max(1, Number(req.query.get('limit')) || 50));
    const off = Math.max(0, Number(req.query.get('offset')) || 0);
    const sort = SORTS[req.query.get('sort')] || SORTS.newest;
    const [rows, count] = await Promise.all([
      db.q(`SELECT ${LIST_FIELDS} FROM trades t LEFT JOIN strategies s ON s.id = t.strategy_id JOIN trading_accounts a ON a.id = t.account_id
            WHERE ${where} ORDER BY ${sort}, t.created_at DESC LIMIT ${lim} OFFSET ${off}`, args),
      db.q(`SELECT COUNT(*)::int AS n FROM trades t LEFT JOIN strategies s ON s.id = t.strategy_id WHERE ${where}`, args),
    ]);
    json(res, 200, { trades: rows.rows, total: count.rows[0].n });
  });

  route('GET', new RegExp(`^/api/trades/${UUID_RE}$`), async (req, res, m) => {
    const u = await requireUser(req);
    const r = await db.q(`SELECT ${LIST_FIELDS} FROM trades t LEFT JOIN strategies s ON s.id = t.strategy_id JOIN trading_accounts a ON a.id = t.account_id WHERE t.id = $1 AND t.user_id = $2`, [m[1], u.id]);
    if (!r.rowCount) throw new HttpError(404, 'Trade not found.');
    const shots = await db.q('SELECT id, kind, mime, bytes, caption, created_at FROM trade_screenshots WHERE trade_id = $1 AND user_id = $2 ORDER BY created_at', [m[1], u.id]);
    json(res, 200, { trade: r.rows[0], screenshots: shots.rows });
  });

  // Suggests the balance before a new trade from the recorded history.
  route('GET', /^\/api\/trades\/balance-at$/, async (req, res) => {
    const u = await requireUser(req);
    const acc = F.uuid(req.query.get('account'), { required: true, label: 'Account' });
    const at = F.instant(req.query.get('at'), { required: true });
    const own = await db.q('SELECT 1 FROM trading_accounts WHERE id = $1 AND user_id = $2', [acc, u.id]);
    if (!own.rowCount) throw new HttpError(404, 'Account not found.');
    json(res, 200, { balance: await balanceAt(acc, at, F.uuid(req.query.get('exclude'))) });
  });

  route('POST', /^\/api\/trades$/, async (req, res) => {
    const u = await requireUser(req);
    limit('trade:' + u.id, 300, 60 * 60 * 1000);
    const t = await cleanTrade(u, await readJson(req));
    const vals = COLS.map((c) => t[c]);
    const r = await db.q(`INSERT INTO trades (user_id, ${COLS.join(', ')}) VALUES ($1, ${COLS.map((_, i) => '$' + (i + 2)).join(', ')}) RETURNING id`, [u.id, ...vals]);
    logActivity(u.id, `Recorded ${t.direction} ${t.symbol} trade`, clientIp(req));
    json(res, 201, { id: r.rows[0].id });
  });

  route('PUT', new RegExp(`^/api/trades/${UUID_RE}$`), async (req, res, m) => {
    const u = await requireUser(req);
    const own = await db.q('SELECT 1 FROM trades WHERE id = $1 AND user_id = $2', [m[1], u.id]);
    if (!own.rowCount) throw new HttpError(404, 'Trade not found.');
    const t = await cleanTrade(u, await readJson(req), m[1]);
    await db.q(`UPDATE trades SET ${COLS.map((c, i) => `${c} = $${i + 3}`).join(', ')}, needs_review = false, updated_at = now() WHERE id = $1 AND user_id = $2`, [m[1], u.id, ...COLS.map((c) => t[c])]);
    logActivity(u.id, `Edited ${t.symbol} trade`, clientIp(req));
    json(res, 200, { ok: true });
  });

  route('DELETE', new RegExp(`^/api/trades/${UUID_RE}$`), async (req, res, m) => {
    const u = await requireUser(req);
    const r = await db.q('DELETE FROM trades WHERE id = $1 AND user_id = $2 RETURNING symbol', [m[1], u.id]);
    if (!r.rowCount) throw new HttpError(404, 'Trade not found.');
    logActivity(u.id, `Deleted ${r.rows[0].symbol} trade`, clientIp(req));
    json(res, 200, { ok: true });
  });

  /* ---------- screenshots ---------- */
  function decodeImage(dataUrl) {
    const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl || ''));
    if (!m) throw bad('Please choose a JPEG, PNG or WebP image.');
    const buf = Buffer.from(m[2], 'base64');
    if (buf.length > MAX_SHOT) throw bad('That image is larger than 2 MB. It is normally reduced automatically; please try a smaller screenshot.');
    const isJpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    const isPng = buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    const isWebp = buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP';
    const mime = isJpeg ? 'image/jpeg' : isPng ? 'image/png' : isWebp ? 'image/webp' : null;
    if (!mime) throw bad('That file is not a valid image.');
    return { mime, buf };
  }
  route('POST', new RegExp(`^/api/trades/${UUID_RE}/screenshots$`), async (req, res, m) => {
    const u = await requireUser(req);
    limit('shot:' + u.id, 120, 60 * 60 * 1000);
    const own = await db.q('SELECT 1 FROM trades WHERE id = $1 AND user_id = $2', [m[1], u.id]);
    if (!own.rowCount) throw new HttpError(404, 'Trade not found.');
    const b = await readJson(req, 3 * 1024 * 1024);
    const kind = F.oneOf(b.kind, SHOT_KINDS, { required: true, label: 'Screenshot type' });
    const { mime, buf } = decodeImage(b.data);
    const r = await db.q(`INSERT INTO trade_screenshots (user_id, trade_id, kind, mime, bytes, data, caption) VALUES ($1,$2,$3,$4,$5,$6,$7)
      ON CONFLICT (trade_id, kind) DO UPDATE SET mime = EXCLUDED.mime, bytes = EXCLUDED.bytes, data = EXCLUDED.data, caption = EXCLUDED.caption, created_at = now() RETURNING id`,
    [u.id, m[1], kind, mime, buf.length, buf, F.str(b.caption, 200, { label: 'Caption' })]);
    json(res, 201, { id: r.rows[0].id });
  });
  route('GET', new RegExp(`^/api/screenshots/${UUID_RE}$`), async (req, res, m) => {
    const u = await requireUser(req);
    const r = await db.q('SELECT mime, data FROM trade_screenshots WHERE id = $1 AND user_id = $2', [m[1], u.id]);
    if (!r.rowCount) throw new HttpError(404, 'Image not found.');
    send(res, 200, r.rows[0].data, { 'Content-Type': r.rows[0].mime, 'Cache-Control': 'private, max-age=86400', 'Content-Security-Policy': "default-src 'none'" });
  });
  route('DELETE', new RegExp(`^/api/screenshots/${UUID_RE}$`), async (req, res, m) => {
    const u = await requireUser(req);
    const r = await db.q('DELETE FROM trade_screenshots WHERE id = $1 AND user_id = $2', [m[1], u.id]);
    if (!r.rowCount) throw new HttpError(404, 'Image not found.');
    json(res, 200, { ok: true });
  });

  /* ---------- export ---------- */
  route('GET', /^\/api\/trades\/export\.csv$/, async (req, res) => {
    const u = await requireUser(req);
    limit('export:' + u.id, 60, 60 * 60 * 1000);
    const { where, args } = buildFilter(u, req.query);
    const r = await db.q(`SELECT ${LIST_FIELDS} FROM trades t LEFT JOIN strategies s ON s.id = t.strategy_id JOIN trading_accounts a ON a.id = t.account_id WHERE ${where} ORDER BY t.opened_at`, args);
    const tzTime = (d) => (d ? new Intl.DateTimeFormat('sv-SE', { timeZone: u.timezone, dateStyle: 'short', timeStyle: 'medium' }).format(new Date(d)) : '');
    const headers = ['Account', 'Symbol', 'Direction', 'Status', 'Opened', 'Closed', 'Lots', 'Entry', 'Stop loss', 'Take profit', 'Exit', 'Profit (gross)', 'Commission', 'Swap', 'Net P/L',
      'Floating P/L (open)', 'Outcome', 'Risk amount', 'Risk %', 'R multiple', 'Planned R:R', 'Balance before', 'Balance after', 'Session', 'Timeframe', 'Strategy', 'H1 direction', 'H1 structure',
      'M15 setup', 'Liquidity sweep', 'Pullback', 'Order block', 'Fair value gap', 'M5 confirmation', 'Candle confirmation', 'Reason for entry', 'Reason for exit', 'Followed plan',
      'Emotions before', 'Emotions after', 'Reflection', 'Rating', 'Tags', 'Screenshots'];
    const rows = r.rows.map((t) => {
      const n = S.normTrade(t);
      return [t.account_name, t.symbol, t.direction, t.status, tzTime(t.opened_at), tzTime(t.closed_at), t.lot_size, t.entry_price, t.stop_loss, t.take_profit, t.exit_price, t.profit, t.commission, t.swap,
        t.status === 'closed' ? t.net_pnl : '', t.floating_pnl, t.outcome, t.risk_amount, t.risk_percent, n.r !== null ? n.r.toFixed(2) : '', n.plannedRR !== null ? n.plannedRR.toFixed(2) : '',
        t.balance_before, t.balance_after, S.SESSIONS[t.session] || '', t.timeframe, t.strategy_name, t.h1_direction, t.h1_structure, t.m15_setup,
        t.liquidity_sweep ? 'yes' : 'no', t.pullback ? 'yes' : 'no', t.order_block ? 'yes' : 'no', t.fair_value_gap ? 'yes' : 'no', t.m5_confirmation ? 'yes' : 'no', t.candle_confirmation,
        t.entry_reason, t.exit_reason, t.followed_plan === null ? '' : t.followed_plan ? 'yes' : 'no', (t.emotions_before || []).join('; '), (t.emotions_after || []).join('; '),
        t.reflection, t.rating, (t.tags || []).join('; '), (t.shots || []).join('; ')];
    });
    download(res, `af-trading-journal-trades-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv; charset=utf-8', toCsv(headers, rows));
  });

  /* ---------- everything the dashboards need, in one request ---------- */
  route('GET', /^\/api\/overview$/, async (req, res) => {
    const u = await requireUser(req);
    const [acc, flows, inst, strat, tr, plan, an] = await Promise.all([
      db.q(`SELECT a.*,
          COALESCE((SELECT SUM(CASE WHEN f.kind='deposit' THEN f.amount ELSE -f.amount END) FROM cash_flows f WHERE f.account_id = a.id), 0) AS net_flows,
          COALESCE((SELECT SUM(t.net_pnl) FROM trades t WHERE t.account_id = a.id AND t.status = 'closed'), 0) AS realised,
          COALESCE((SELECT SUM(t.floating_pnl) FROM trades t WHERE t.account_id = a.id AND t.status = 'open'), 0) AS floating
        FROM trading_accounts a WHERE a.user_id = $1 ORDER BY a.is_default DESC, a.created_at`, [u.id]),
      db.q('SELECT id, account_id, kind, amount, flow_date, note FROM cash_flows WHERE user_id = $1 ORDER BY flow_date', [u.id]),
      db.q('SELECT * FROM instruments WHERE user_id = $1 ORDER BY sort_order, symbol', [u.id]),
      db.q('SELECT id, name, description, rules, is_active FROM strategies WHERE user_id = $1 ORDER BY created_at', [u.id]),
      db.q(`SELECT t.id, t.account_id, t.symbol, t.strategy_id, t.status, t.direction, t.opened_at, t.closed_at, t.lot_size, t.entry_price, t.stop_loss, t.take_profit, t.exit_price,
          t.risk_percent, t.risk_amount, t.profit, t.commission, t.swap, t.net_pnl, t.floating_pnl, t.session, t.timeframe, t.outcome, t.followed_plan, t.emotions_before, t.emotions_after,
          t.liquidity_sweep, t.pullback, t.order_block, t.fair_value_gap, t.m5_confirmation, t.rating, t.tags, t.source, t.needs_review, t.magic
        FROM trades t WHERE t.user_id = $1 ORDER BY COALESCE(t.closed_at, t.opened_at) LIMIT 20000`, [u.id]),
      db.q('SELECT * FROM trading_plans WHERE user_id = $1', [u.id]),
      db.q(`SELECT DISTINCT ON (symbol) id, symbol, analysis_date, timeframe, bias, key_levels, bullish_scenario, bearish_scenario, invalidation_level, observations
        FROM market_analyses WHERE user_id = $1 ORDER BY symbol, analysis_date DESC, updated_at DESC`, [u.id]),
    ]);
    const accounts = acc.rows.map((a) => {
      const balance = Number(a.starting_balance) + Number(a.net_flows) + Number(a.realised);
      return { ...a, balance: Math.round(balance * 100) / 100, equity: Math.round((balance + Number(a.floating)) * 100) / 100 };
    });
    json(res, 200, { accounts, flows: flows.rows, instruments: inst.rows, strategies: strat.rows, trades: tr.rows, plan: plan.rows[0] || null, analyses: an.rows, emotions: EMOTIONS, timeframes: TIMEFRAMES, candles: CANDLES });
  });

  return { EMOTIONS };
};
