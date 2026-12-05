'use strict';
/*
 * MT5 automatic sync.
 * The "AF Journal Sync" Expert Advisor runs inside the trader's own MT5 terminal and posts closed positions,
 * open positions and deposits/withdrawals here, signed with a private connection key. No MT5 password is ever
 * sent or stored. Imports are idempotent: the MT5 position ID is kept on each trade, so a trade is never duplicated,
 * and anything the trader wrote (emotions, reasons, screenshots) is never overwritten.
 */
const crypto = require('crypto');
const C = require('../public/calc.js');

module.exports = function mt5({ route, db, json, readJson, HttpError, bad, limit, requireUser, logActivity, clientIp, F, UUID_RE, S }) {
  const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');
  const BOT_STRATEGY = 'Bot trades (automated)';

  /* ---------- connection keys (managed from Settings) ---------- */
  route('GET', /^\/api\/mt5\/keys$/, async (req, res) => {
    const u = await requireUser(req);
    const r = await db.q(`SELECT k.id, k.account_id, a.name AS account_name, k.key_hint, k.mt5_login, k.mt5_server, k.mt5_company, k.mt5_currency, k.mt5_balance, k.mt5_equity,
        k.last_sync_at, k.last_error, k.imported, k.created_at FROM sync_keys k JOIN trading_accounts a ON a.id = k.account_id WHERE k.user_id = $1 ORDER BY k.created_at`, [u.id]);
    json(res, 200, { keys: r.rows });
  });
  route('POST', /^\/api\/mt5\/keys$/, async (req, res) => {
    const u = await requireUser(req);
    limit('mt5key:' + u.id, 20, 60 * 60 * 1000);
    const b = await readJson(req);
    const accountId = F.uuid(b.account_id, { required: true, label: 'Trading account' });
    const own = await db.q('SELECT 1 FROM trading_accounts WHERE id = $1 AND user_id = $2', [accountId, u.id]);
    if (!own.rowCount) throw new HttpError(404, 'Account not found.');
    const n = await db.q('SELECT COUNT(*)::int AS n FROM sync_keys WHERE user_id = $1', [u.id]);
    if (n.rows[0].n >= 10) throw bad('You can have up to 10 MT5 connections. Remove one first.');
    const key = 'afj_' + crypto.randomBytes(24).toString('base64url');
    const r = await db.q('INSERT INTO sync_keys (user_id, account_id, key_hash, key_hint) VALUES ($1,$2,$3,$4) RETURNING id', [u.id, accountId, sha256(key), key.slice(-6)]);
    logActivity(u.id, 'Created an MT5 connection key', clientIp(req));
    json(res, 201, { id: r.rows[0].id, key });
  });
  route('DELETE', new RegExp(`^/api/mt5/keys/${UUID_RE}$`), async (req, res, m) => {
    const u = await requireUser(req);
    const r = await db.q('DELETE FROM sync_keys WHERE id = $1 AND user_id = $2', [m[1], u.id]);
    if (!r.rowCount) throw new HttpError(404, 'Connection not found.');
    logActivity(u.id, 'Removed an MT5 connection', clientIp(req));
    json(res, 200, { ok: true });
  });

  /* ---------- helpers ---------- */
  const num = (v) => (typeof v === 'number' && isFinite(v) ? v : typeof v === 'string' && v.trim() !== '' && isFinite(Number(v)) ? Number(v) : null);
  const str = (v, max) => (v === null || v === undefined ? null : String(v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max) || null);
  const when = (sec) => { const n = num(sec); if (n === null || n < 631152000 || n > 4102444800) return null; return new Date(n * 1000).toISOString(); };
  const normSym = (s) => String(s || '').toUpperCase().replace(/[.#_].*$/, '').replace(/(M|C|PRO|ECN|RAW|Z)$/i, '');

  async function instrumentFor(c, userId, symbol, spec, cache) {
    if (cache.has(symbol)) return cache.get(symbol);
    const sym = String(symbol).toUpperCase().slice(0, 20);
    const exact = await c.query('SELECT * FROM instruments WHERE user_id = $1 AND symbol = $2', [userId, sym]);
    let inst = exact.rows[0];
    if (!inst) {
      const base = normSym(sym);
      const alt = await c.query('SELECT * FROM instruments WHERE user_id = $1 AND symbol = $2', [userId, base]);
      // Only reuse the standard instrument if the broker's contract size is the same.
      if (alt.rows[0] && (!spec || !spec.contract || Math.abs(Number(alt.rows[0].contract_size) - spec.contract) < 1e-9)) inst = alt.rows[0];
    }
    if (!inst && spec && spec.contract > 0 && spec.tick > 0) {
      const ccy = (v, d) => (/^[A-Z]{3,4}$/.test(String(v || '').toUpperCase()) ? String(v).toUpperCase() : d);
      const cls = /^XA[UG]|XPT|XPD/.test(sym) ? 'metal' : /^(BTC|ETH|LTC|XRP|SOL|BCH|ADA|DOGE)/.test(sym) ? 'crypto' : /^[A-Z]{6}/.test(normSym(sym)) ? 'forex' : 'other';
      const digits = Math.max(0, Math.min(10, Math.round(spec.digits || 2)));
      const pip = cls === 'forex' ? (digits === 3 || digits === 2 ? 0.01 : 0.0001) : cls === 'metal' ? 0.1 : cls === 'crypto' ? 1 : spec.tick * 10;
      const r = await c.query(`INSERT INTO instruments (user_id, symbol, description, asset_class, base_currency, quote_currency, contract_size, digits, tick_size, pip_size, min_lot, lot_step, max_lot, notes, sort_order)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,50) ON CONFLICT (user_id, symbol) DO UPDATE SET symbol = EXCLUDED.symbol RETURNING *`,
      [userId, sym, 'Added automatically from MT5', cls, ccy(spec.base, null), ccy(spec.quote, 'USD'), spec.contract, digits, spec.tick, pip,
        spec.min > 0 ? spec.min : 0.01, spec.step > 0 ? spec.step : 0.01, spec.max > 0 ? spec.max : 100, 'Specification copied from your broker by AF Journal Sync. Check the pip size.']);
      inst = r.rows[0];
    }
    cache.set(symbol, inst || null);
    return inst || null;
  }

  async function balanceAt(c, accountId, at) {
    const r = await c.query(`SELECT a.starting_balance
        + COALESCE((SELECT SUM(CASE WHEN f.kind='deposit' THEN f.amount ELSE -f.amount END) FROM cash_flows f WHERE f.account_id = a.id AND f.flow_date <= $2::timestamptz::date), 0)
        + COALESCE((SELECT SUM(t.net_pnl) FROM trades t WHERE t.account_id = a.id AND t.status = 'closed' AND t.closed_at <= $2), 0) AS bal
      FROM trading_accounts a WHERE a.id = $1`, [accountId, at]);
    return r.rowCount ? Number(r.rows[0].bal) : null;
  }

  // Turns one MT5 position from the EA into journal fields. Returns null if it cannot be used.
  function fields(p, closed, inst, acc, user) {
    const direction = p.type === 'sell' ? 'sell' : p.type === 'buy' ? 'buy' : null;
    const lots = num(p.volume), entry = num(p.open_price), opened = when(p.open_time);
    if (!direction || !(lots > 0) || !(entry > 0) || !opened) return null;
    let sl = num(p.sl), tp = num(p.tp);
    if (!(sl > 0) || (direction === 'buy' ? sl >= entry : sl <= entry)) sl = null; // a stop moved past entry is not the original risk
    if (!(tp > 0) || (direction === 'buy' ? tp <= entry : tp >= entry)) tp = null;
    const f = { direction, lot_size: lots, entry_price: entry, stop_loss: sl, take_profit: tp, opened_at: opened, magic: Math.trunc(num(p.magic) || 0) };
    if (closed) {
      const exit = num(p.close_price), closedAt = when(p.close_time), profit = num(p.profit);
      if (!(exit > 0) || !closedAt || profit === null || closedAt < opened) return null;
      const costs = (num(p.commission) || 0) + (num(p.fee) || 0); // MT5 reports costs as negative numbers
      Object.assign(f, { status: 'closed', exit_price: exit, closed_at: closedAt, profit: Math.round((profit + Math.max(0, costs)) * 100) / 100, commission: Math.round(Math.max(0, -costs) * 100) / 100, swap: Math.round((num(p.swap) || 0) * 100) / 100, floating_pnl: null });
      const net = f.profit - f.commission + f.swap;
      f.outcome = S.outcomeOf(net, Number(user.be_threshold));
    } else {
      Object.assign(f, { status: 'open', exit_price: null, closed_at: null, profit: null, commission: 0, swap: Math.round((num(p.swap) || 0) * 100) / 100, outcome: null,
        floating_pnl: Math.round(((num(p.floating) || 0) + (num(p.swap) || 0)) * 100) / 100 });
    }
    if (sl !== null && inst) {
      const conv = C.conversion(inst, acc.currency, entry).rate;
      if (isFinite(conv)) f.risk_amount = Math.round(C.riskFromPosition({ inst, lots, entry, stop: sl, conv }).risk * 100) / 100;
    }
    f.session = S.sessionOf(opened);
    f.comment = str(p.comment, 120);
    return f;
  }

  /* ---------- the endpoint the EA calls ---------- */
  route('POST', /^\/api\/mt5\/sync$/, async (req, res) => {
    const key = String(req.headers['x-afj-key'] || '');
    if (!/^afj_[A-Za-z0-9_-]{20,64}$/.test(key)) throw new HttpError(401, 'Missing or invalid connection key.');
    limit('mt5sync:' + key.slice(-10), 240, 60 * 60 * 1000);
    const k = (await db.q(`SELECT k.*, a.currency, a.started_on, a.user_id AS owner FROM sync_keys k JOIN trading_accounts a ON a.id = k.account_id WHERE k.key_hash = $1`, [sha256(key)])).rows[0];
    if (!k) throw new HttpError(401, 'This connection key is not valid. Create a new one in Settings → MT5 connection.');
    const user = (await db.q(`SELECT * FROM users WHERE id = $1 AND status = 'active'`, [k.user_id])).rows[0];
    if (!user) throw new HttpError(403, 'Account not active.');
    const b = await readJson(req, 2 * 1024 * 1024);
    // One key = one MT5 account. A key already linked to a login refuses any other login,
    // so a live account can never pour its trades into a demo journal (or the reverse).
    const login = str(b.login, 30);
    if (k.mt5_login && login && String(k.mt5_login) !== login) {
      const msg = `This key belongs to MT5 account ${k.mt5_login}. MT5 account ${login} needs its own journal account and key.`;
      await db.q('UPDATE sync_keys SET last_error = $2 WHERE id = $1', [k.id, msg]);
      throw new HttpError(409, msg);
    }
    const closed = Array.isArray(b.closed) ? b.closed.slice(0, 300) : [];
    const open = Array.isArray(b.open) ? b.open.slice(0, 200) : [];
    const flows = Array.isArray(b.balance_ops) ? b.balance_ops.slice(0, 300) : [];
    const specs = new Map((Array.isArray(b.symbols) ? b.symbols.slice(0, 200) : []).map((s) => [String(s.symbol || ''), {
      contract: num(s.contract), digits: num(s.digits), tick: num(s.tick), min: num(s.min), step: num(s.step), max: num(s.max), base: s.base, quote: s.quote }]));
    const acc = { id: k.account_id, currency: k.currency };
    const startIso = String(k.started_on).slice(0, 10) + 'T00:00:00Z';
    // Deposits on the start day itself are the money already counted in the starting balance.
    const afterStartDay = new Date(Date.parse(startIso) + 86400000).toISOString();
    const out = { created: 0, updated: 0, skipped: 0, flows: 0 };

    await db.tx(async (c) => {
      const cache = new Map();
      // Default strategies: the trader's own (oldest active) for manual trades, a "bot" strategy for EA trades.
      const own = (await c.query('SELECT id FROM strategies WHERE user_id = $1 AND is_active ORDER BY created_at LIMIT 1', [user.id])).rows[0];
      let botId = null;
      const botStrategy = async () => {
        if (botId) return botId;
        const r = await c.query(`INSERT INTO strategies (user_id, name, description) VALUES ($1, $2, 'Trades opened by an Expert Advisor or bot (MT5 magic number is not zero). Imported automatically.')
          ON CONFLICT (user_id, name) DO UPDATE SET name = EXCLUDED.name RETURNING id`, [user.id, BOT_STRATEGY]);
        botId = r.rows[0].id; return botId;
      };
      for (const [list, isClosed] of [[closed, true], [open, false]]) {
        for (const p of list) {
          const ext = /^\d{1,20}$/.test(String(p.id)) ? String(p.id) : null;
          if (!ext || !p.symbol) { out.skipped++; continue; }
          const inst = await instrumentFor(c, user.id, String(p.symbol), specs.get(String(p.symbol)), cache);
          if (!inst) { out.skipped++; continue; }
          const f = fields(p, isClosed, inst, acc, user);
          if (!f) { out.skipped++; continue; }
          // Only records from the journal account's start date onward, so the balance stays correct.
          if ((f.closed_at || f.opened_at) < startIso) { out.skipped++; continue; }
          const cur = (await c.query('SELECT id, status, outcome, strategy_id FROM trades WHERE account_id = $1 AND external_id = $2', [acc.id, ext])).rows[0];
          if (cur && cur.status === 'closed') { out.skipped++; continue; } // already final; keep the trader's edits
          if (f.risk_amount !== undefined) {
            const bal = await balanceAt(c, acc.id, f.opened_at);
            if (bal > 0) f.risk_percent = Math.round(f.risk_amount / bal * 100 * 10000) / 10000;
          }
          if (cur) {
            await c.query(`UPDATE trades SET status=$3, exit_price=$4, closed_at=$5, profit=$6, commission=$7, swap=$8, floating_pnl=$9, outcome=COALESCE($10, outcome),
                stop_loss=COALESCE(stop_loss, $11), take_profit=COALESCE(take_profit, $12), lot_size=$13, needs_review = (needs_review OR $3 = 'closed'), updated_at=now()
              WHERE id=$1 AND user_id=$2`, [cur.id, user.id, f.status, f.exit_price, f.closed_at, f.profit, f.commission, f.swap, f.floating_pnl, f.outcome, f.stop_loss, f.take_profit, f.lot_size]);
            out.updated++;
          } else {
            const strategy = f.magic ? await botStrategy() : own ? own.id : null;
            await c.query(`INSERT INTO trades (user_id, account_id, instrument_id, symbol, strategy_id, status, direction, opened_at, closed_at, lot_size, entry_price, stop_loss, take_profit, exit_price,
                risk_percent, risk_amount, profit, commission, swap, floating_pnl, session, outcome, tags, source, external_id, magic, needs_review, entry_reason)
              VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,'mt5',$24,$25,true,$26)`,
            [user.id, acc.id, inst.id, inst.symbol, strategy, f.status, f.direction, f.opened_at, f.closed_at, f.lot_size, f.entry_price, f.stop_loss, f.take_profit, f.exit_price,
              f.risk_percent ?? null, f.risk_amount ?? null, f.profit, f.commission, f.swap, f.floating_pnl, f.session, f.outcome, f.magic ? ['bot', 'mt5'] : ['mt5'], ext, f.magic || null,
              f.comment ? `MT5 comment: ${f.comment}` : null]);
            out.created++;
          }
        }
      }
      for (const op of flows) {
        const ext = /^\d{1,20}$/.test(String(op.id)) ? String(op.id) : null;
        const amount = num(op.amount), at = when(op.time);
        if (!ext || !amount || !at || at < afterStartDay) continue;
        const r = await c.query(`INSERT INTO cash_flows (user_id, account_id, kind, amount, flow_date, note, external_id) VALUES ($1,$2,$3,$4,$5::timestamptz::date,$6,$7)
          ON CONFLICT (account_id, external_id) WHERE external_id IS NOT NULL DO NOTHING`, [user.id, acc.id, amount > 0 ? 'deposit' : 'withdrawal', Math.abs(amount), at, str(op.comment, 120) || 'Imported from MT5', ext]);
        out.flows += r.rowCount;
      }
      await c.query(`UPDATE sync_keys SET last_sync_at = now(), last_error = NULL, imported = imported + $2, mt5_login = COALESCE($3, mt5_login), mt5_server = COALESCE($4, mt5_server),
          mt5_company = COALESCE($5, mt5_company), mt5_currency = COALESCE($6, mt5_currency), mt5_balance = $7, mt5_equity = $8 WHERE id = $1`,
      [k.id, out.created, str(b.login, 30), str(b.server, 80), str(b.company, 80), str(b.currency, 8), num(b.balance), num(b.equity)]);
    });
    if (out.created) logActivity(user.id, `MT5 sync imported ${out.created} trade(s)`, clientIp(req));
    json(res, 200, { ok: true, ...out, account_currency: k.currency });
  });
};
