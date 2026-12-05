'use strict';
// Trading accounts, deposits/withdrawals, instrument specifications and strategies.
module.exports = function setup({ route, db, json, readJson, HttpError, bad, limit, requireUser, logActivity, clientIp, F, UUID_RE }) {
  const CURRENCIES = ['USD', 'EUR', 'GBP', 'GHS', 'NGN', 'ZAR', 'KES', 'JPY', 'CHF', 'CAD', 'AUD', 'NZD', 'USC', 'USDT'];

  /* ---------- trading accounts ---------- */
  async function accountsWithBalance(userId) {
    const r = await db.q(`SELECT a.*,
        COALESCE((SELECT SUM(CASE WHEN f.kind='deposit' THEN f.amount ELSE -f.amount END) FROM cash_flows f WHERE f.account_id = a.id), 0) AS net_flows,
        COALESCE((SELECT SUM(t.net_pnl) FROM trades t WHERE t.account_id = a.id AND t.status = 'closed'), 0) AS realised,
        COALESCE((SELECT SUM(t.floating_pnl) FROM trades t WHERE t.account_id = a.id AND t.status = 'open'), 0) AS floating,
        (SELECT COUNT(*)::int FROM trades t WHERE t.account_id = a.id) AS trade_count
      FROM trading_accounts a WHERE a.user_id = $1 ORDER BY a.is_default DESC, a.created_at`, [userId]);
    return r.rows.map((a) => {
      const balance = Number(a.starting_balance) + Number(a.net_flows) + Number(a.realised);
      return { ...a, balance: Math.round(balance * 100) / 100, equity: Math.round((balance + Number(a.floating)) * 100) / 100 };
    });
  }
  function cleanAccount(b) {
    return {
      name: F.str(b.name, 60, { required: true, label: 'Account name' }),
      broker: F.str(b.broker, 60, { label: 'Broker' }),
      account_type: F.oneOf(b.account_type, ['demo', 'live', 'prop'], { required: true, label: 'Account type' }),
      currency: F.oneOf(b.currency, CURRENCIES, { required: true, label: 'Currency' }),
      starting_balance: F.num(b.starting_balance, { min: 0, max: 1e10, required: true, label: 'Starting balance' }),
      started_on: F.date(b.started_on, { required: true, label: 'Start date' }),
      leverage: F.num(b.leverage, { min: 1, max: 5000, label: 'Leverage' }),
    };
  }
  route('GET', /^\/api\/accounts$/, async (req, res) => {
    const u = await requireUser(req);
    json(res, 200, { accounts: await accountsWithBalance(u.id), currencies: CURRENCIES });
  });
  route('POST', /^\/api\/accounts$/, async (req, res) => {
    const u = await requireUser(req);
    limit('acc:' + u.id, 30, 60 * 60 * 1000);
    const a = cleanAccount(await readJson(req));
    const n = await db.q('SELECT COUNT(*)::int AS n FROM trading_accounts WHERE user_id = $1', [u.id]);
    if (n.rows[0].n >= 20) throw bad('You can keep up to 20 trading accounts.');
    const r = await db.q(`INSERT INTO trading_accounts (user_id, name, broker, account_type, currency, starting_balance, started_on, leverage, is_default)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`, [u.id, a.name, a.broker, a.account_type, a.currency, a.starting_balance, a.started_on, a.leverage, n.rows[0].n === 0]);
    logActivity(u.id, `Added trading account ${a.name}`, clientIp(req));
    json(res, 201, { id: r.rows[0].id });
  });
  route('PUT', new RegExp(`^/api/accounts/${UUID_RE}$`), async (req, res, m) => {
    const u = await requireUser(req);
    const b = await readJson(req);
    const a = cleanAccount(b);
    const r = await db.q(`UPDATE trading_accounts SET name=$3, broker=$4, account_type=$5, currency=$6, starting_balance=$7, started_on=$8, leverage=$9, archived=$10
      WHERE id=$1 AND user_id=$2`, [m[1], u.id, a.name, a.broker, a.account_type, a.currency, a.starting_balance, a.started_on, a.leverage, F.bool(b.archived) === true]);
    if (!r.rowCount) throw new HttpError(404, 'Account not found.');
    if (F.bool(b.is_default)) {
      await db.q('UPDATE trading_accounts SET is_default = (id = $1) WHERE user_id = $2', [m[1], u.id]);
    }
    json(res, 200, { ok: true });
  });
  route('DELETE', new RegExp(`^/api/accounts/${UUID_RE}$`), async (req, res, m) => {
    const u = await requireUser(req);
    const t = await db.q('SELECT COUNT(*)::int AS n FROM trades WHERE account_id = $1 AND user_id = $2', [m[1], u.id]);
    if (t.rows[0].n > 0) throw bad(`This account has ${t.rows[0].n} trade(s). Delete or move them first, or archive the account instead.`);
    const r = await db.q('DELETE FROM trading_accounts WHERE id = $1 AND user_id = $2 RETURNING is_default', [m[1], u.id]);
    if (!r.rowCount) throw new HttpError(404, 'Account not found.');
    if (r.rows[0].is_default) await db.q(`UPDATE trading_accounts SET is_default = true WHERE id = (SELECT id FROM trading_accounts WHERE user_id = $1 ORDER BY created_at LIMIT 1)`, [u.id]);
    json(res, 200, { ok: true });
  });

  /* ---------- deposits & withdrawals ---------- */
  route('GET', /^\/api\/cash-flows$/, async (req, res) => {
    const u = await requireUser(req);
    const r = await db.q(`SELECT f.*, a.name AS account_name, a.currency FROM cash_flows f JOIN trading_accounts a ON a.id = f.account_id WHERE f.user_id = $1 ORDER BY f.flow_date DESC, f.created_at DESC`, [u.id]);
    json(res, 200, { flows: r.rows });
  });
  route('POST', /^\/api\/cash-flows$/, async (req, res) => {
    const u = await requireUser(req);
    const b = await readJson(req);
    const accountId = F.uuid(b.account_id, { required: true, label: 'Account' });
    const own = await db.q('SELECT 1 FROM trading_accounts WHERE id = $1 AND user_id = $2', [accountId, u.id]);
    if (!own.rowCount) throw new HttpError(404, 'Account not found.');
    await db.q('INSERT INTO cash_flows (user_id, account_id, kind, amount, flow_date, note) VALUES ($1,$2,$3,$4,$5,$6)', [u.id, accountId,
      F.oneOf(b.kind, ['deposit', 'withdrawal'], { required: true, label: 'Type' }), F.num(b.amount, { min: 0.01, max: 1e10, required: true, label: 'Amount' }),
      F.date(b.flow_date, { required: true }), F.str(b.note, 200, { label: 'Note' })]);
    json(res, 201, { ok: true });
  });
  route('DELETE', new RegExp(`^/api/cash-flows/${UUID_RE}$`), async (req, res, m) => {
    const u = await requireUser(req);
    const r = await db.q('DELETE FROM cash_flows WHERE id = $1 AND user_id = $2', [m[1], u.id]);
    if (!r.rowCount) throw new HttpError(404, 'Not found.');
    json(res, 200, { ok: true });
  });

  /* ---------- instruments ---------- */
  function cleanInstrument(b) {
    const symbol = String(b.symbol || '').trim().toUpperCase();
    if (!/^[A-Z0-9._#-]{2,20}$/.test(symbol)) throw bad('Symbol must be 2–20 letters or numbers, e.g. GBPUSD.');
    const tick = F.num(b.tick_size, { min: 1e-10, max: 10000, required: true, label: 'Tick size' });
    const min = F.num(b.min_lot, { min: 0.0001, max: 1000, required: true, label: 'Minimum lot' });
    const step = F.num(b.lot_step, { min: 0.0001, max: 1000, required: true, label: 'Lot step' });
    const max = F.num(b.max_lot, { min: 0.0001, max: 100000, required: true, label: 'Maximum lot' });
    if (max < min) throw bad('Maximum lot must be at least the minimum lot.');
    const ccy = (v, label, req) => { const s = String(v || '').trim().toUpperCase(); if (!s && !req) return null; if (!/^[A-Z]{3,4}$/.test(s)) throw bad(`${label} must be a 3-letter code like USD.`); return s; };
    return {
      symbol, description: F.str(b.description, 80, { label: 'Description' }),
      asset_class: F.oneOf(b.asset_class, ['forex', 'metal', 'crypto', 'index', 'commodity', 'stock', 'other'], { required: true, label: 'Asset class' }),
      base_currency: ccy(b.base_currency, 'Base currency', false), quote_currency: ccy(b.quote_currency, 'Quote currency', true),
      contract_size: F.num(b.contract_size, { min: 1e-6, max: 1e9, required: true, label: 'Contract size' }),
      digits: F.num(b.digits, { min: 0, max: 10, required: true, label: 'Digits' }),
      tick_size: tick, pip_size: F.num(b.pip_size, { min: 1e-10, max: 100000, required: true, label: 'Pip size' }),
      min_lot: min, lot_step: step, max_lot: max,
      margin_leverage: F.num(b.margin_leverage, { min: 1, max: 5000, label: 'Leverage' }),
      notes: F.str(b.notes, 500, { label: 'Notes' }), is_active: F.bool(b.is_active) !== false,
    };
  }
  route('GET', /^\/api\/instruments$/, async (req, res) => {
    const u = await requireUser(req);
    const r = await db.q('SELECT * FROM instruments WHERE user_id = $1 ORDER BY sort_order, symbol', [u.id]);
    json(res, 200, { instruments: r.rows });
  });
  route('POST', /^\/api\/instruments$/, async (req, res) => {
    const u = await requireUser(req);
    const i = cleanInstrument(await readJson(req));
    try {
      const r = await db.q(`INSERT INTO instruments (user_id, symbol, description, asset_class, base_currency, quote_currency, contract_size, digits, tick_size, pip_size, min_lot, lot_step, max_lot, margin_leverage, notes, is_active)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) RETURNING id`,
      [u.id, i.symbol, i.description, i.asset_class, i.base_currency, i.quote_currency, i.contract_size, i.digits, i.tick_size, i.pip_size, i.min_lot, i.lot_step, i.max_lot, i.margin_leverage, i.notes, i.is_active]);
      json(res, 201, { id: r.rows[0].id });
    } catch (e) { if (e.code === '23505') throw bad(`You already have ${i.symbol}.`); throw e; }
  });
  route('PUT', new RegExp(`^/api/instruments/${UUID_RE}$`), async (req, res, m) => {
    const u = await requireUser(req);
    const i = cleanInstrument(await readJson(req));
    try {
      const r = await db.q(`UPDATE instruments SET symbol=$3, description=$4, asset_class=$5, base_currency=$6, quote_currency=$7, contract_size=$8, digits=$9, tick_size=$10, pip_size=$11,
        min_lot=$12, lot_step=$13, max_lot=$14, margin_leverage=$15, notes=$16, is_active=$17 WHERE id=$1 AND user_id=$2 RETURNING symbol`,
      [m[1], u.id, i.symbol, i.description, i.asset_class, i.base_currency, i.quote_currency, i.contract_size, i.digits, i.tick_size, i.pip_size, i.min_lot, i.lot_step, i.max_lot, i.margin_leverage, i.notes, i.is_active]);
      if (!r.rowCount) throw new HttpError(404, 'Instrument not found.');
      await db.q('UPDATE trades SET symbol = $3 WHERE instrument_id = $1 AND user_id = $2', [m[1], u.id, i.symbol]);
      json(res, 200, { ok: true });
    } catch (e) { if (e.code === '23505') throw bad(`You already have ${i.symbol}.`); throw e; }
  });
  route('DELETE', new RegExp(`^/api/instruments/${UUID_RE}$`), async (req, res, m) => {
    const u = await requireUser(req);
    const t = await db.q('SELECT COUNT(*)::int AS n FROM trades WHERE instrument_id = $1 AND user_id = $2', [m[1], u.id]);
    if (t.rows[0].n) throw bad(`${t.rows[0].n} trade(s) use this instrument. Turn it off instead of deleting it.`);
    const r = await db.q('DELETE FROM instruments WHERE id = $1 AND user_id = $2', [m[1], u.id]);
    if (!r.rowCount) throw new HttpError(404, 'Instrument not found.');
    json(res, 200, { ok: true });
  });

  /* ---------- strategies ---------- */
  route('GET', /^\/api\/strategies$/, async (req, res) => {
    const u = await requireUser(req);
    const r = await db.q('SELECT s.*, (SELECT COUNT(*)::int FROM trades t WHERE t.strategy_id = s.id) AS trade_count FROM strategies s WHERE s.user_id = $1 ORDER BY s.created_at', [u.id]);
    json(res, 200, { strategies: r.rows });
  });
  const cleanStrategy = (b) => ({ name: F.str(b.name, 80, { required: true, label: 'Strategy name' }), description: F.str(b.description, 500, { label: 'Description' }), rules: F.str(b.rules, 5000, { label: 'Rules' }), is_active: F.bool(b.is_active) !== false });
  route('POST', /^\/api\/strategies$/, async (req, res) => {
    const u = await requireUser(req);
    const s = cleanStrategy(await readJson(req));
    try {
      const r = await db.q('INSERT INTO strategies (user_id, name, description, rules, is_active) VALUES ($1,$2,$3,$4,$5) RETURNING id', [u.id, s.name, s.description, s.rules, s.is_active]);
      json(res, 201, { id: r.rows[0].id });
    } catch (e) { if (e.code === '23505') throw bad('You already have a strategy with that name.'); throw e; }
  });
  route('PUT', new RegExp(`^/api/strategies/${UUID_RE}$`), async (req, res, m) => {
    const u = await requireUser(req);
    const s = cleanStrategy(await readJson(req));
    try {
      const r = await db.q('UPDATE strategies SET name=$3, description=$4, rules=$5, is_active=$6 WHERE id=$1 AND user_id=$2', [m[1], u.id, s.name, s.description, s.rules, s.is_active]);
      if (!r.rowCount) throw new HttpError(404, 'Strategy not found.');
      json(res, 200, { ok: true });
    } catch (e) { if (e.code === '23505') throw bad('You already have a strategy with that name.'); throw e; }
  });
  route('DELETE', new RegExp(`^/api/strategies/${UUID_RE}$`), async (req, res, m) => {
    const u = await requireUser(req);
    const r = await db.q('DELETE FROM strategies WHERE id = $1 AND user_id = $2', [m[1], u.id]);
    if (!r.rowCount) throw new HttpError(404, 'Strategy not found.');
    json(res, 200, { ok: true });
  });

  return { accountsWithBalance };
};
