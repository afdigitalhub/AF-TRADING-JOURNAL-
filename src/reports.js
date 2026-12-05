'use strict';
// Reports: daily, weekly, monthly, instrument, strategy, psychology and risk. On screen, PDF and CSV.
// Every figure is calculated from the trader's recorded trades with the same statistics used on the dashboard.
const crypto = require('crypto');
const { renderReport } = require('./pdf');
const { toCsv } = require('./csv');

const KINDS = { daily: 'Daily trading report', weekly: 'Weekly trading report', monthly: 'Monthly trading report', instrument: 'Instrument report', strategy: 'Strategy report', psychology: 'Psychology report', risk: 'Risk report' };

module.exports = function reports({ route, db, json, download, readJson, HttpError, bad, limit, requireUser, F, UUID_RE, S }) {
  const money = (v, ccy) => (v === null || v === undefined || !isFinite(v) ? '—' : `${v < 0 ? '−' : ''}${ccy} ${Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
  const pct = (v, d = 1) => (v === null || v === undefined || !isFinite(v) ? '—' : `${(v * 100).toFixed(d)}%`);
  const n2 = (v, d = 2) => (v === null || v === undefined ? '—' : v === Infinity ? '∞' : Number(v).toFixed(d));
  const tone = (v) => (v > 0 ? 'pos' : v < 0 ? 'neg' : null);
  const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, ' ') : '—');

  async function load(u, accountId) {
    const accArgs = [u.id]; let accWhere = 'user_id = $1';
    if (accountId) { accArgs.push(accountId); accWhere += ' AND id = $2'; }
    const [acc, flows, trades, plan, strategies, notes] = await Promise.all([
      db.q(`SELECT * FROM trading_accounts WHERE ${accWhere} ORDER BY is_default DESC, created_at`, accArgs),
      db.q('SELECT * FROM cash_flows WHERE user_id = $1', [u.id]),
      db.q('SELECT t.*, s.name AS strategy_name FROM trades t LEFT JOIN strategies s ON s.id = t.strategy_id WHERE t.user_id = $1 ORDER BY t.opened_at', [u.id]),
      db.q('SELECT * FROM trading_plans WHERE user_id = $1', [u.id]),
      db.q('SELECT id, name FROM strategies WHERE user_id = $1', [u.id]),
      db.q('SELECT * FROM journal_notes WHERE user_id = $1 ORDER BY note_date', [u.id]),
    ]);
    if (accountId && !acc.rowCount) throw new HttpError(404, 'Account not found.');
    const ids = new Set(acc.rows.map((a) => a.id));
    return {
      accounts: acc.rows, flows: flows.rows.filter((f) => ids.has(f.account_id)), trades: trades.rows.filter((t) => ids.has(t.account_id)).map(S.normTrade),
      plan: plan.rows[0] || null, strategyNames: Object.fromEntries(strategies.rows.map((s) => [s.id, s.name])), strategies: strategies.rows, notes: notes.rows,
    };
  }

  function rangeFor(kind, p, tz) {
    if (kind === 'daily') {
      const d = F.date(p.date, { required: true, label: 'Day' });
      return { range: S.periodRange('custom', tz, new Date(), { from: d, to: d }), label: new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) };
    }
    if (kind === 'weekly') {
      const d = F.date(p.date, { required: true, label: 'Week' });
      const x = new Date(d + 'T12:00:00Z'); const wd = (x.getUTCDay() + 6) % 7;
      const mon = new Date(x.getTime() - wd * 86400000), sun = new Date(mon.getTime() + 6 * 86400000);
      const iso = (t) => t.toISOString().slice(0, 10);
      return { range: S.periodRange('custom', tz, new Date(), { from: iso(mon), to: iso(sun) }), label: `Week of ${mon.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })} – ${sun.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })}` };
    }
    if (kind === 'monthly') {
      if (!/^\d{4}-\d{2}$/.test(p.month || '')) throw bad('Choose a month.');
      const [y, m] = p.month.split('-').map(Number);
      const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
      return { range: S.periodRange('custom', tz, new Date(), { from: `${p.month}-01`, to: `${p.month}-${String(last).padStart(2, '0')}` }), label: new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }) };
    }
    const period = Object.keys(S.PERIODS).includes(p.period) ? p.period : 'all';
    const range = S.periodRange(period, tz, new Date(), { from: p.from, to: p.to });
    const label = period === 'custom' ? `${p.from || 'start'} to ${p.to || 'today'}` : S.PERIODS[period];
    return { range, label };
  }

  function tradeTable(list, ccy, tz) {
    const fmt = (d) => (d ? new Intl.DateTimeFormat('en-GB', { timeZone: tz, day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d) : '—');
    return {
      head: ['Closed', 'Symbol', 'Side', 'Lots', 'Entry', 'Exit', 'Net P/L', 'R', 'Result'],
      widths: [1.5, 1.1, 0.7, 0.7, 1.1, 1.1, 1.3, 0.6, 1],
      align: ['left', 'left', 'left', 'right', 'right', 'right', 'right', 'right', 'left'],
      rows: list.map((t) => [fmt(t.closed || t.opened), t.symbol, cap(t.direction), n2(t.lot_size), String(t.entry_price), t.exit_price !== null ? String(t.exit_price) : 'open',
        t.status === 'closed' ? { v: money(t.net_pnl, ccy), tone: tone(t.net_pnl) } : 'open', t.r !== null ? n2(t.r) : '—', t.status === 'closed' ? cap(t.outcome) : 'Open']),
    };
  }
  function groupTable(groups, ccy, first) {
    return {
      head: [first, 'Trades', 'Win rate', 'Net P/L', 'Profit factor', 'Avg R'],
      rows: groups.map((g) => [String(g.label || g.key), String(g.trades), pct(g.winRate), { v: money(g.netPnl, ccy), tone: tone(g.netPnl) }, n2(g.profitFactor), g.expectancyR !== null ? n2(g.expectancyR) : '—']),
    };
  }
  function summaryKv(s, ccy, dd) {
    const kv = [
      ['Trades (closed)', String(s.trades)], ['Win rate', pct(s.winRate)],
      ['Wins / losses / breakeven', `${s.wins} / ${s.losses} / ${s.breakeven}`], ['Net realised P/L', money(s.netPnl, ccy), tone(s.netPnl)],
      ['Profit factor', n2(s.profitFactor)], ['Expectancy per trade', money(s.expectancy, ccy), tone(s.expectancy)],
      ['Average win', money(s.avgWin, ccy), 'pos'], ['Average loss', money(s.avgLoss, ccy), 'neg'],
      ['Largest win', money(s.largestWin, ccy), 'pos'], ['Largest loss', money(s.largestLoss, ccy), 'neg'],
      ['Average planned R:R', s.avgPlannedRR !== null ? `1 : ${n2(s.avgPlannedRR)}` : '—'], ['Expectancy (R)', s.expectancyR !== null ? `${n2(s.expectancyR)} R` : '—'],
      ['Most wins in a row', String(s.maxConsecutiveWins)], ['Most losses in a row', String(s.maxConsecutiveLosses)],
      ['Commission', money(s.commission, ccy)], ['Swap', money(s.swap, ccy), tone(s.swap)],
    ];
    if (dd) kv.push(['Max drawdown (period)', `${money(dd.maxAbs, ccy)} (${pct(dd.maxPct)})`, dd.maxAbs > 0 ? 'neg' : null]);
    kv.push(['Followed plan', s.trades ? `${s.planFollowed} of ${s.trades}` : '—']);
    return kv;
  }

  async function build(u, b) {
    const kind = F.oneOf(b.kind, Object.keys(KINDS), { required: true, label: 'Report type' });
    const accountId = F.uuid(b.account_id, { label: 'Account' });
    const d = await load(u, accountId);
    if (!d.accounts.length) throw bad('Add a trading account first.');
    const tz = u.timezone;
    const ccy = d.accounts[0].currency;
    const { range, label } = rangeFor(kind, b, tz);
    let trades = d.trades;
    let subject = '';
    if (kind === 'instrument') {
      const sym = String(b.symbol || '').toUpperCase();
      if (!sym) throw bad('Choose an instrument.');
      trades = trades.filter((t) => t.symbol === sym); subject = sym;
    }
    if (kind === 'strategy') {
      const sid = b.strategy_id === 'none' ? 'none' : F.uuid(b.strategy_id, { required: true, label: 'Strategy' });
      trades = trades.filter((t) => (sid === 'none' ? !t.strategy_id : t.strategy_id === sid));
      subject = sid === 'none' ? 'No strategy' : d.strategyNames[sid] || 'Strategy';
      if (sid !== 'none' && !d.strategyNames[sid]) throw new HttpError(404, 'Strategy not found.');
    }
    const closed = trades.filter((t) => t.status === 'closed' && S.inRange(t.closed, range));
    const opened = trades.filter((t) => S.inRange(t.opened, range));
    const open = trades.filter((t) => t.status === 'open');
    const s = S.summarize(closed);
    // Drawdown inside the period, starting from the balance at the period start.
    const curveAll = S.balanceCurve(d.trades, d.accounts, d.flows);
    const startBal = curveAll.filter((p) => !range.from || p.t < range.from).pop();
    const periodCurve = [{ ...(startBal || curveAll[0]), kind: 'start' }, ...curveAll.filter((p) => p.kind !== 'start' && S.inRange(p.t, range) && (p.kind !== 'trade' || closed.some((c) => c.id === p.ref)))];
    const dd = S.drawdown(periodCurve);
    const accountsLabel = accountId ? d.accounts[0].name : d.accounts.length > 1 ? `All accounts (${d.accounts.length})` : d.accounts[0].name;
    const title = KINDS[kind] + (subject ? ` — ${subject}` : '');
    const rep = {
      kind, title, subtitle: `${label} · ${accountsLabel}`,
      meta: [['Period', label], ['Account', accountsLabel], ['Currency', ccy], ['Time zone', tz], ['Trades closed', String(closed.length)], ['Trades opened', String(opened.length)]],
      sections: [],
      note: 'Realised P/L comes only from closed trades, net of commission and swap. Open trades are listed separately and their floating P/L is not counted as profit. Win rate counts breakeven trades in the total. Past results do not guarantee future results.',
    };
    if (open.length) rep.meta.push(['Open trades now', String(open.length)], ['Floating P/L (open, manual)', money(S.sum(open.map((t) => t.floating_pnl || 0)), ccy)]);

    if (['daily', 'weekly', 'monthly', 'instrument', 'strategy'].includes(kind)) {
      rep.sections.push({ heading: 'Performance summary', kv: summaryKv(s, ccy, dd) });
      if (kind === 'weekly' || kind === 'monthly') {
        const days = S.byDay(closed, tz);
        rep.sections.push({ heading: 'By day', table: groupTable(days.map((g) => ({ ...g, label: new Date(g.key + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }) })), ccy, 'Day') });
      }
      if (kind !== 'instrument') rep.sections.push({ heading: 'By instrument', table: groupTable(S.bySymbol(closed), ccy, 'Instrument') });
      rep.sections.push({ heading: 'By trading session', table: groupTable(S.bySession(closed).map((g) => ({ ...g, label: S.SESSIONS[g.key] || g.key })), ccy, 'Session') });
      if (kind !== 'strategy') rep.sections.push({ heading: 'By strategy', table: groupTable(S.byStrategy(closed, d.strategyNames), ccy, 'Strategy') });
      rep.sections.push({ heading: 'Plan compliance', table: groupTable(S.byPlan(closed), ccy, 'Trades that') });
      if (kind === 'instrument' || kind === 'strategy') rep.sections.push({ heading: 'By direction', table: groupTable(S.byDirection(closed).map((g) => ({ ...g, label: cap(g.key) })), ccy, 'Direction') });
      const reviewKinds = { daily: 'daily', weekly: 'weekly', monthly: 'monthly' };
      if (reviewKinds[kind]) {
        const notes = d.notes.filter((n) => n.kind === reviewKinds[kind] && S.inRange(new Date(String(n.note_date instanceof Date ? n.note_date.toISOString() : n.note_date).slice(0, 10) + 'T12:00:00Z'), range));
        if (notes.length) rep.sections.push({ heading: 'Your review notes', text: notes.map((n) => `${n.title ? n.title + ': ' : ''}${n.body}`).join('\n\n').slice(0, 6000) });
      }
      rep.sections.push({ heading: 'Trades', table: tradeTable([...closed].sort((a, b2) => a.closed - b2.closed), ccy, tz) });
    }

    if (kind === 'psychology') {
      rep.sections.push({ heading: 'Overview', kv: [
        ['Trades (closed)', String(s.trades)], ['Net realised P/L', money(s.netPnl, ccy), tone(s.netPnl)],
        ['Followed plan', `${s.planFollowed}`], ['Broke plan', `${s.planBroken}`, s.planBroken ? 'neg' : null],
        ['Emotions recorded (before)', `${closed.filter((t) => (t.emotions_before || []).length).length} of ${s.trades}`], ['Reflections written', `${closed.filter((t) => t.reflection).length} of ${s.trades}`],
      ] });
      rep.sections.push({ heading: 'Emotion before the trade vs result', table: groupTable(S.byEmotion(closed, 'emotions_before').map((g) => ({ ...g, label: cap(g.key) })), ccy, 'Emotion before') });
      rep.sections.push({ heading: 'Emotion after the trade', table: groupTable(S.byEmotion(closed, 'emotions_after').map((g) => ({ ...g, label: cap(g.key) })), ccy, 'Emotion after') });
      rep.sections.push({ heading: 'Plan compliance', table: groupTable(S.byPlan(closed), ccy, 'Trades that') });
      const al = S.afterLossTrades(trades.filter((t) => S.inRange(t.opened, range)), 30);
      rep.sections.push({ heading: 'Trades opened within 30 minutes of a loss', text: al.trades.length ? `${al.trades.length} trade(s) were opened within 30 minutes of a losing trade closing — a common sign of revenge trading. Their combined net result: ${money(al.summary.netPnl, ccy)}, win rate ${pct(al.summary.winRate)}.` : 'None. No trade was opened within 30 minutes of a losing trade in this period.' });
      const maxDay = d.plan && d.plan.max_trades_per_day;
      const od = S.overtradingDays(opened, tz, maxDay);
      rep.sections.push({ heading: 'Overtrading check', text: !maxDay ? 'Set "maximum trades per day" in your trading plan to check for overtrading.' : od.length ? `Your plan allows ${maxDay} trade(s) per day. You went over on ${od.length} day(s): ${od.slice(0, 15).map((x) => `${x.day} (${x.n})`).join(', ')}.` : `Your plan allows ${maxDay} trade(s) per day. You stayed within it every day in this period.` });
      const refl = closed.filter((t) => t.reflection).slice(-12);
      if (refl.length) rep.sections.push({ heading: 'Recent reflections', text: refl.map((t) => `${t.symbol} ${cap(t.direction)} (${cap(t.outcome)}): ${t.reflection}`).join('\n\n').slice(0, 6000) });
      const pn = d.notes.filter((n) => n.kind === 'psychology' && S.inRange(new Date(String(n.note_date instanceof Date ? n.note_date.toISOString() : n.note_date).slice(0, 10) + 'T12:00:00Z'), range));
      if (pn.length) rep.sections.push({ heading: 'Psychology journal entries', text: pn.map((n) => `${String(n.note_date instanceof Date ? n.note_date.toISOString() : n.note_date).slice(0, 10)}${n.mood ? ' · ' + n.mood : ''}${n.title ? ' · ' + n.title : ''}\n${n.body}`).join('\n\n').slice(0, 6000) });
    }

    if (kind === 'risk') {
      const p = d.plan || {};
      const risks = closed.map((t) => t.risk_percent).filter((x) => x !== null);
      const noSl = opened.filter((t) => t.stop_loss === null);
      const over = p.risk_per_trade ? opened.filter((t) => t.risk_percent !== null && t.risk_percent > Number(p.risk_per_trade) + 1e-9) : [];
      const days = S.byDay(closed, tz);
      const dayLimitHits = p.max_daily_loss_pct ? days.filter((g) => {
        const [y, m, dd2] = g.key.split('-').map(Number);
        const st = S.startOfLocalDay(y, m, dd2, tz);
        const bal = (curveAll.filter((x) => x.t < st).pop() || curveAll[0]).balance;
        return bal > 0 && -g.netPnl / bal * 100 > Number(p.max_daily_loss_pct);
      }) : [];
      rep.sections.push({ heading: 'Risk summary', kv: [
        ['Average risk per trade', risks.length ? `${(S.mean(risks)).toFixed(2)}%` : '—'], ['Highest risk on one trade', risks.length ? `${Math.max(...risks).toFixed(2)}%` : '—'],
        ['Plan risk per trade', p.risk_per_trade ? `${Number(p.risk_per_trade)}%` : 'Not set'], ['Trades above plan risk', p.risk_per_trade ? String(over.length) : '—', over.length ? 'neg' : null],
        ['Trades without a stop-loss', String(noSl.length), noSl.length ? 'neg' : null], ['Max drawdown (period)', `${money(dd.maxAbs, ccy)} (${pct(dd.maxPct)})`, dd.maxAbs > 0 ? 'neg' : null],
        ['Current drawdown from peak', `${money(S.drawdown(curveAll).current, ccy)} (${pct(S.drawdown(curveAll).currentPct)})`], ['Plan maximum drawdown', p.max_drawdown_pct ? `${Number(p.max_drawdown_pct)}%` : 'Not set'],
        ['Most losses in a row', String(s.maxConsecutiveLosses)], ['Plan limit for losses in a row', p.max_consecutive_losses ? String(p.max_consecutive_losses) : 'Not set'],
        ['Days over the daily loss limit', p.max_daily_loss_pct ? String(dayLimitHits.length) : 'Limit not set', dayLimitHits.length ? 'neg' : null], ['Average planned R:R', s.avgPlannedRR !== null ? `1 : ${n2(s.avgPlannedRR)}` : '—'],
      ] });
      const bySym = S.bySymbol(closed).map((g) => {
        const list = closed.filter((t) => t.symbol === g.key);
        const rk = list.map((t) => t.risk_amount).filter((x) => x !== null);
        return [g.key, String(g.trades), rk.length ? money(S.sum(rk), ccy) : '—', rk.length ? money(S.mean(rk), ccy) : '—', { v: money(g.netPnl, ccy), tone: tone(g.netPnl) }];
      });
      rep.sections.push({ heading: 'Risk taken by instrument', table: { head: ['Instrument', 'Trades', 'Total risk', 'Average risk', 'Net P/L'], rows: bySym } });
      if (open.length) {
        const exp = new Map();
        for (const t of open) {
          const sign = t.direction === 'buy' ? 1 : -1;
          // Every default instrument is quoted in USD: a buy is short USD, a sell is long USD.
          exp.set(t.symbol, (exp.get(t.symbol) || 0) + sign * t.lot_size);
        }
        rep.sections.push({ heading: 'Open exposure', text: [...exp.entries()].map(([k, v]) => `${k}: ${v > 0 ? 'net long' : v < 0 ? 'net short' : 'flat'} ${Math.abs(v).toFixed(2)} lots`).join('\n') + '\nEURUSD, XAUUSD and BTCUSD are all priced in US dollars, so positions in the same direction often move together when the dollar moves. Count them as related risk.' });
      }
      const rp = Number(p.risk_per_trade) || 1;
      rep.sections.push({ heading: `How a losing streak compounds at ${rp}% risk`, table: { head: ['Losses in a row', 'Account drawdown', 'Gain needed to recover'], rows: [3, 5, 8, 10, 15].map((k) => { const left = Math.pow(1 - rp / 100, k); return [String(k), `${((1 - left) * 100).toFixed(1)}%`, `${((1 / left - 1) * 100).toFixed(1)}%`]; }) } });
      if (over.length || noSl.length) rep.sections.push({ heading: 'Trades that broke risk rules', table: tradeTable([...new Set([...over, ...noSl])], ccy, tz) });
    }
    return rep;
  }

  route('POST', /^\/api\/reports$/, async (req, res) => {
    const u = await requireUser(req);
    limit('rep:' + u.id, 120, 60 * 60 * 1000);
    const b = await readJson(req);
    const rep = await build(u, b);
    const params = { kind: b.kind, period: b.period, from: b.from, to: b.to, date: b.date, month: b.month, symbol: b.symbol, strategy_id: b.strategy_id, account_id: b.account_id };
    const r = await db.q('INSERT INTO reports (user_id, kind, title, params, summary) VALUES ($1,$2,$3,$4,$5) RETURNING id, created_at', [u.id, rep.kind, `${rep.title} · ${rep.subtitle}`, JSON.stringify(params), JSON.stringify(rep)]);
    json(res, 201, { id: r.rows[0].id, created_at: r.rows[0].created_at, report: rep });
  });
  route('GET', /^\/api\/reports$/, async (req, res) => {
    const u = await requireUser(req);
    const r = await db.q('SELECT id, kind, title, params, created_at FROM reports WHERE user_id = $1 ORDER BY created_at DESC LIMIT 100', [u.id]);
    json(res, 200, { reports: r.rows, kinds: KINDS });
  });
  async function stored(u, id) {
    const r = await db.q('SELECT * FROM reports WHERE id = $1 AND user_id = $2', [id, u.id]);
    if (!r.rowCount) throw new HttpError(404, 'Report not found.');
    return r.rows[0];
  }
  route('GET', new RegExp(`^/api/reports/${UUID_RE}$`), async (req, res, m) => {
    const u = await requireUser(req);
    const r = await stored(u, m[1]);
    json(res, 200, { id: r.id, created_at: r.created_at, report: r.summary });
  });
  const fileName = (rep, ext) => `${rep.title.replace(/[^\w]+/g, '-').replace(/-+$/, '')}-${new Date().toISOString().slice(0, 10)}.${ext}`;
  route('GET', new RegExp(`^/api/reports/${UUID_RE}\\.pdf$`), async (req, res, m) => {
    const u = await requireUser(req);
    const rep = (await stored(u, m[1])).summary;
    download(res, fileName(rep, 'pdf'), 'application/pdf', renderReport(rep));
  });
  route('GET', new RegExp(`^/api/reports/${UUID_RE}\\.csv$`), async (req, res, m) => {
    const u = await requireUser(req);
    const rep = (await stored(u, m[1])).summary;
    const rows = [];
    rows.push([rep.title], [rep.subtitle], []);
    for (const [k, v] of rep.meta || []) rows.push([k, v]);
    for (const sec of rep.sections) {
      rows.push([], [sec.heading]);
      if (sec.text) rows.push([sec.text]);
      for (const [k, v] of sec.kv || []) rows.push([k, v]);
      if (sec.table) { rows.push(sec.table.head); for (const r of sec.table.rows) rows.push(r.map((c) => (c && typeof c === 'object' ? c.v : c))); }
    }
    rows.push([], [rep.note]);
    download(res, fileName(rep, 'csv'), 'text/csv; charset=utf-8', toCsv([], rows).replace(/^﻿\r\n/, '﻿'));
  });
  route('DELETE', new RegExp(`^/api/reports/${UUID_RE}$`), async (req, res, m) => {
    const u = await requireUser(req);
    const r = await db.q('DELETE FROM reports WHERE id = $1 AND user_id = $2', [m[1], u.id]);
    if (!r.rowCount) throw new HttpError(404, 'Report not found.');
    json(res, 200, { ok: true });
  });

  return { build, KINDS, _id: () => crypto.randomUUID() };
};
