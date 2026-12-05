/*
 * AF Trading Journal — performance statistics.
 * Shared by the browser (charts, dashboard) and the server (reports, PDF/CSV), so both always agree.
 * Every figure is computed from the trader's recorded trades. Nothing here invents data.
 *
 * Conventions
 *  - Net P/L of a trade = profit − commission + swap (commission is a positive cost, swap is signed).
 *  - Realised P/L comes only from CLOSED trades. Floating P/L of open trades is kept separate.
 *  - Win / loss / breakeven come from the trade's saved outcome (set from net P/L and the breakeven threshold).
 *  - Win rate = wins ÷ all closed trades (breakeven trades are counted in the total).
 *  - Profit factor = gross profit ÷ gross loss (net of costs). ∞ when there are no losing trades.
 *  - Expectancy = average net P/L per closed trade (and in R when risk is recorded).
 *  - Drawdown is measured on the account balance curve (closed trades and deposits/withdrawals).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.AFStats = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const num = (v) => (v === null || v === undefined || v === '' ? null : Number(v));
  const round = (v, d = 2) => (v === null || !isFinite(v) ? v : Math.round(v * 10 ** d) / 10 ** d);
  const sum = (a) => a.reduce((s, x) => s + x, 0);
  const mean = (a) => (a.length ? sum(a) / a.length : null);

  /* ---------- time zones ---------- */
  const fmtCache = new Map();
  function parts(date, tz) {
    let f = fmtCache.get(tz);
    if (!f) {
      f = new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23', weekday: 'short' });
      fmtCache.set(tz, f);
    }
    const o = {};
    for (const p of f.formatToParts(date)) o[p.type] = p.value;
    return { y: +o.year, m: +o.month, d: +o.day, h: +o.hour, mi: +o.minute, s: +o.second, wd: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(o.weekday) };
  }
  function validTz(tz) { try { new Intl.DateTimeFormat('en', { timeZone: tz }); return true; } catch { return false; } }
  const pad = (n) => String(n).padStart(2, '0');
  function dayKey(date, tz) { const p = parts(new Date(date), tz); return `${p.y}-${pad(p.m)}-${pad(p.d)}`; }
  function monthKey(date, tz) { const p = parts(new Date(date), tz); return `${p.y}-${pad(p.m)}`; }
  function weekKey(date, tz) {
    const p = parts(new Date(date), tz);
    const d = new Date(Date.UTC(p.y, p.m - 1, p.d - p.wd));
    return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
  }
  function weekdayOf(date, tz) { return parts(new Date(date), tz).wd; }
  // Offset of tz from UTC (minutes) at a given instant.
  function tzOffset(date, tz) {
    const p = parts(date, tz);
    return (Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi, p.s) - Math.floor(date.getTime() / 1000) * 1000) / 60000;
  }
  // The instant at which local midnight y-m-d begins in tz.
  function startOfLocalDay(y, m, d, tz) {
    const guess = Date.UTC(y, m - 1, d);
    let t = guess - tzOffset(new Date(guess), tz) * 60000;
    t = guess - tzOffset(new Date(t), tz) * 60000;
    return new Date(t);
  }
  function addDays(y, m, d, n) { const x = new Date(Date.UTC(y, m - 1, d + n)); return [x.getUTCFullYear(), x.getUTCMonth() + 1, x.getUTCDate()]; }

  const PERIODS = { today: 'Today', week: 'This week', month: 'This month', '3m': '3 months', '6m': '6 months', '1y': '1 year', all: 'All time', custom: 'Custom range' };
  // Returns { from, to } as Date objects (to is exclusive) or nulls for "all".
  function periodRange(preset, tz, now = new Date(), custom = {}) {
    const p = parts(now, tz);
    const today = [p.y, p.m, p.d];
    const tomorrow = startOfLocalDay(...addDays(...today, 1), tz);
    switch (preset) {
      case 'today': return { from: startOfLocalDay(...today, tz), to: tomorrow };
      case 'week': return { from: startOfLocalDay(...addDays(...today, -p.wd), tz), to: tomorrow };
      case 'month': return { from: startOfLocalDay(p.y, p.m, 1, tz), to: tomorrow };
      case '3m': return { from: startOfLocalDay(...addDays(...today, -91), tz), to: tomorrow };
      case '6m': return { from: startOfLocalDay(...addDays(...today, -182), tz), to: tomorrow };
      case '1y': return { from: startOfLocalDay(...addDays(...today, -365), tz), to: tomorrow };
      case 'custom': {
        const f = /^\d{4}-\d{2}-\d{2}$/.test(custom.from || '') ? custom.from.split('-').map(Number) : null;
        const t = /^\d{4}-\d{2}-\d{2}$/.test(custom.to || '') ? custom.to.split('-').map(Number) : null;
        return { from: f ? startOfLocalDay(...f, tz) : null, to: t ? startOfLocalDay(...addDays(...t, 1), tz) : null };
      }
      default: return { from: null, to: null };
    }
  }
  const inRange = (t, r) => (!r.from || t >= r.from) && (!r.to || t < r.to);

  /* ---------- trading sessions (UTC windows; the trader can override per trade) ---------- */
  const SESSIONS = { asian: 'Asian', london: 'London', london_ny: 'London–New York overlap', newyork: 'New York', off: 'Late / rollover' };
  function sessionOf(date) {
    const h = new Date(date).getUTCHours();
    if (h < 7) return 'asian';
    if (h < 12) return 'london';
    if (h < 16) return 'london_ny';
    if (h < 21) return 'newyork';
    return 'off';
  }

  /* ---------- normalising rows ---------- */
  function normTrade(t) {
    const o = { ...t };
    for (const k of ['lot_size', 'entry_price', 'stop_loss', 'take_profit', 'exit_price', 'balance_before', 'balance_after', 'risk_percent', 'risk_amount', 'profit', 'commission', 'swap', 'net_pnl', 'floating_pnl']) o[k] = num(t[k]);
    if (o.status === 'open') o.net_pnl = null; // open trades have no realised result
    else if (o.net_pnl === null && o.profit !== null) o.net_pnl = o.profit - (o.commission || 0) + (o.swap || 0);
    o.opened = new Date(t.opened_at);
    o.closed = t.closed_at ? new Date(t.closed_at) : null;
    o.r = o.risk_amount > 0 && o.net_pnl !== null ? o.net_pnl / o.risk_amount : null;
    o.plannedRR = plannedRR(o);
    return o;
  }
  function plannedRR(t) {
    const e = num(t.entry_price), sl = num(t.stop_loss), tp = num(t.take_profit);
    if (!e || !sl || !tp) return null;
    const risk = Math.abs(e - sl), reward = Math.abs(tp - e);
    if (risk <= 0) return null;
    // Only meaningful when the stop and target are on the correct sides of entry.
    const ok = t.direction === 'buy' ? sl < e && tp > e : sl > e && tp < e;
    return ok ? reward / risk : null;
  }
  function outcomeOf(net, threshold = 0) {
    if (net === null || net === undefined) return null;
    if (Math.abs(net) <= Math.abs(threshold || 0)) return 'breakeven';
    return net > 0 ? 'win' : 'loss';
  }

  /* ---------- core summary ---------- */
  function streaks(closed) {
    let maxW = 0, maxL = 0, cw = 0, cl = 0;
    for (const t of closed) {
      if (t.outcome === 'win') { cw++; cl = 0; } else if (t.outcome === 'loss') { cl++; cw = 0; } else { cw = 0; cl = 0; }
      maxW = Math.max(maxW, cw); maxL = Math.max(maxL, cl);
    }
    return { maxWins: maxW, maxLosses: maxL, current: cw ? { kind: 'win', n: cw } : cl ? { kind: 'loss', n: cl } : { kind: 'none', n: 0 } };
  }

  function summarize(rows) {
    const closed = rows.map((t) => (t.opened ? t : normTrade(t))).filter((t) => t.status === 'closed' && t.closed).sort((a, b) => a.closed - b.closed);
    const nets = closed.map((t) => t.net_pnl);
    const wins = closed.filter((t) => t.outcome === 'win');
    const losses = closed.filter((t) => t.outcome === 'loss');
    const be = closed.filter((t) => t.outcome === 'breakeven');
    const grossProfit = sum(closed.filter((t) => t.net_pnl > 0).map((t) => t.net_pnl));
    const grossLoss = -sum(closed.filter((t) => t.net_pnl < 0).map((t) => t.net_pnl));
    const n = closed.length;
    const rs = closed.map((t) => t.r).filter((r) => r !== null && isFinite(r));
    const rr = closed.map((t) => t.plannedRR).filter((r) => r !== null && isFinite(r));
    const st = streaks(closed);
    const largestWin = closed.length ? Math.max(...nets) : null;
    const largestLoss = closed.length ? Math.min(...nets) : null;
    return {
      trades: n,
      wins: wins.length,
      losses: losses.length,
      breakeven: be.length,
      winRate: n ? wins.length / n : null,
      lossRate: n ? losses.length / n : null,
      netPnl: round(sum(nets)),
      grossProfit: round(grossProfit),
      grossLoss: round(grossLoss),
      grossPnl: round(sum(closed.map((t) => t.profit || 0))),
      commission: round(sum(closed.map((t) => t.commission || 0))),
      swap: round(sum(closed.map((t) => t.swap || 0))),
      fees: round(sum(closed.map((t) => (t.commission || 0) + Math.max(0, -(t.swap || 0))))),
      avgWin: wins.length ? round(mean(wins.map((t) => t.net_pnl))) : null,
      avgLoss: losses.length ? round(mean(losses.map((t) => t.net_pnl))) : null,
      largestWin: largestWin !== null && largestWin > 0 ? round(largestWin) : null,
      largestLoss: largestLoss !== null && largestLoss < 0 ? round(largestLoss) : null,
      profitFactor: n ? (grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? Infinity : null) : null,
      expectancy: n ? round(sum(nets) / n) : null,
      expectancyR: rs.length ? mean(rs) : null,
      rTrades: rs.length,
      avgPlannedRR: rr.length ? mean(rr) : null,
      rrTrades: rr.length,
      avgRiskPct: mean(closed.map((t) => t.risk_percent).filter((x) => x !== null && x > 0)),
      maxConsecutiveWins: st.maxWins,
      maxConsecutiveLosses: st.maxLosses,
      currentStreak: st.current,
      avgHoldMinutes: n ? mean(closed.map((t) => (t.closed - t.opened) / 60000)) : null,
      planFollowed: closed.filter((t) => t.followed_plan === true).length,
      planBroken: closed.filter((t) => t.followed_plan === false).length,
      planUnknown: closed.filter((t) => t.followed_plan === null || t.followed_plan === undefined).length,
    };
  }

  /* ---------- balance curve and drawdown ---------- */
  // accounts: [{ id, starting_balance, started_on }]; flows: [{ account_id, kind, amount, flow_date }]
  // Returns points in time order: { t, balance, change, kind: 'start'|'trade'|'deposit'|'withdrawal', ref }
  function balanceCurve(rows, accounts, flows) {
    const closed = rows.map((t) => (t.opened ? t : normTrade(t))).filter((t) => t.status === 'closed' && t.closed);
    const ev = [];
    let start = 0;
    let firstDate = null;
    for (const a of accounts) {
      start += num(a.starting_balance) || 0;
      const d = a.started_on ? new Date(String(a.started_on).slice(0, 10) + 'T00:00:00Z') : null;
      if (d && (!firstDate || d < firstDate)) firstDate = d;
    }
    for (const f of flows) {
      const amt = num(f.amount) * (f.kind === 'withdrawal' ? -1 : 1);
      ev.push({ t: new Date(String(f.flow_date).slice(0, 10) + 'T00:00:00Z'), change: amt, kind: f.kind, ref: f.id });
    }
    for (const t of closed) ev.push({ t: t.closed, change: t.net_pnl, kind: 'trade', ref: t.id, symbol: t.symbol, outcome: t.outcome });
    ev.sort((a, b) => a.t - b.t || (a.kind === 'trade' ? 1 : -1));
    const first = ev.length ? ev[0].t : new Date();
    const out = [{ t: firstDate && firstDate < first ? firstDate : new Date(first.getTime() - 1), balance: round(start), change: 0, kind: 'start' }];
    let bal = start;
    for (const e of ev) { bal += e.change; out.push({ ...e, balance: round(bal) }); }
    return out;
  }
  // Max drawdown on a balance curve. Deposits/withdrawals change the balance but are not gains or losses,
  // so drawdown is tracked on a "trading-only" index: the peak is reset by cash flows.
  function drawdown(curve) {
    let peak = null, maxAbs = 0, maxPct = 0, maxAt = null, peakAt = null;
    const under = [];
    for (const p of curve) {
      if (p.kind === 'deposit' || p.kind === 'withdrawal') { if (peak !== null) peak += p.change; }
      if (peak === null || p.balance > peak) { peak = p.balance; peakAt = p.t; }
      const dd = peak - p.balance;
      const pct = peak > 0 ? dd / peak : 0;
      if (dd > maxAbs) { maxAbs = dd; maxAt = p.t; }
      if (pct > maxPct) maxPct = pct;
      under.push({ t: p.t, dd: round(-dd), pct: -pct });
    }
    const last = curve.length ? curve[curve.length - 1].balance : 0;
    return { maxAbs: round(maxAbs), maxPct, maxAt, current: round(peak !== null ? peak - last : 0), currentPct: peak > 0 ? (peak - last) / peak : 0, peakAt, under };
  }

  /* ---------- grouping ---------- */
  function group(rows, keyFn) {
    const m = new Map();
    for (const t of rows) {
      const k = keyFn(t);
      if (k === null || k === undefined) continue;
      if (!m.has(k)) m.set(k, []);
      m.get(k).push(t);
    }
    return [...m.entries()].map(([key, list]) => ({ key, ...summarize(list) }));
  }
  function closedOnly(rows) { return rows.map((t) => (t.opened ? t : normTrade(t))).filter((t) => t.status === 'closed' && t.closed); }
  function byDay(rows, tz) { return group(closedOnly(rows), (t) => dayKey(t.closed, tz)).sort((a, b) => (a.key < b.key ? -1 : 1)); }
  function byWeek(rows, tz) { return group(closedOnly(rows), (t) => weekKey(t.closed, tz)).sort((a, b) => (a.key < b.key ? -1 : 1)); }
  function byMonth(rows, tz) { return group(closedOnly(rows), (t) => monthKey(t.closed, tz)).sort((a, b) => (a.key < b.key ? -1 : 1)); }
  function bySymbol(rows) { return group(closedOnly(rows), (t) => t.symbol).sort((a, b) => b.trades - a.trades); }
  function bySession(rows) { return group(closedOnly(rows), (t) => t.session || sessionOf(t.opened)); }
  function byStrategy(rows, names = {}) { return group(closedOnly(rows), (t) => (t.strategy_id ? names[t.strategy_id] || t.strategy_name || 'Strategy' : 'No strategy')); }
  function byDirection(rows) { return group(closedOnly(rows), (t) => t.direction); }
  function byWeekday(rows, tz) { return group(closedOnly(rows), (t) => weekdayOf(t.opened, tz)).sort((a, b) => a.key - b.key); }
  function byPlan(rows) { return group(closedOnly(rows), (t) => (t.followed_plan === true ? 'Followed plan' : t.followed_plan === false ? 'Broke plan' : 'Not recorded')); }
  function byEmotion(rows, field = 'emotions_before') {
    const out = new Map();
    for (const t of closedOnly(rows)) for (const e of t[field] || []) { if (!out.has(e)) out.set(e, []); out.get(e).push(t); }
    return [...out.entries()].map(([key, list]) => ({ key, ...summarize(list) })).sort((a, b) => b.trades - a.trades);
  }

  // Monthly simple return: month's net P/L ÷ balance at the start of that month.
  function monthlyReturns(rows, accounts, flows, tz) {
    const curve = balanceCurve(rows, accounts, flows);
    const months = byMonth(rows, tz);
    return months.map((m) => {
      const [y, mo] = m.key.split('-').map(Number);
      const startT = startOfLocalDay(y, mo, 1, tz);
      let open = curve[0] ? curve[0].balance : 0;
      for (const p of curve) { if (p.t < startT) open = p.balance; else break; }
      return { key: m.key, net: m.netPnl, trades: m.trades, winRate: m.winRate, openBalance: open, pct: open > 0 ? m.netPnl / open : null };
    });
  }

  // Distribution of results in R (when risk is recorded) or money otherwise.
  function distribution(rows) {
    const closed = closedOnly(rows);
    const rs = closed.map((t) => t.r).filter((r) => r !== null && isFinite(r));
    if (rs.length >= Math.max(3, closed.length * 0.6)) {
      const bins = [-3, -2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2, 3, 4];
      const labels = ['≤ −3R', '−3 to −2R', '−2 to −1.5R', '−1.5 to −1R', '−1 to −0.5R', '−0.5 to 0R', '0 to 0.5R', '0.5 to 1R', '1 to 1.5R', '1.5 to 2R', '2 to 3R', '3 to 4R', '≥ 4R'];
      const counts = new Array(labels.length).fill(0);
      for (const r of rs) { let i = bins.findIndex((b) => r < b); if (i === -1) i = bins.length; counts[i]++; }
      return { unit: 'R', labels, counts, mids: labels.map((_, i) => (i < bins.length ? bins[i] - 0.01 : 99)) };
    }
    const nets = closed.map((t) => t.net_pnl);
    if (!nets.length) return { unit: 'money', labels: [], counts: [], mids: [] };
    const lo = Math.min(...nets), hi = Math.max(...nets);
    const k = Math.min(10, Math.max(4, Math.ceil(Math.sqrt(nets.length))));
    const w = (hi - lo) / k || 1;
    const counts = new Array(k).fill(0);
    for (const v of nets) counts[Math.min(k - 1, Math.floor((v - lo) / w))]++;
    const labels = counts.map((_, i) => `${round(lo + i * w, 0)} to ${round(lo + (i + 1) * w, 0)}`);
    return { unit: 'money', labels, counts, mids: counts.map((_, i) => lo + (i + 0.5) * w) };
  }

  // Trades opened soon after a losing trade closed — a common sign of revenge trading.
  function afterLossTrades(rows, minutes = 30) {
    const all = rows.map((t) => (t.opened ? t : normTrade(t))).sort((a, b) => a.opened - b.opened);
    const losses = all.filter((t) => t.status === 'closed' && t.outcome === 'loss' && t.closed);
    const flagged = all.filter((t) => losses.some((l) => l.id !== t.id && t.opened >= l.closed && t.opened - l.closed <= minutes * 60000));
    return { minutes, trades: flagged, summary: summarize(flagged) };
  }
  // Days on which more trades were opened than the plan allows.
  function overtradingDays(rows, tz, maxPerDay) {
    if (!maxPerDay) return [];
    const m = new Map();
    for (const t of rows.map((x) => (x.opened ? x : normTrade(x)))) { const k = dayKey(t.opened, tz); m.set(k, (m.get(k) || 0) + 1); }
    return [...m.entries()].filter(([, n]) => n > maxPerDay).map(([day, n]) => ({ day, n })).sort((a, b) => (a.day < b.day ? 1 : -1));
  }

  return {
    num, round, sum, mean, parts, validTz, dayKey, weekKey, monthKey, weekdayOf, startOfLocalDay, periodRange, inRange, PERIODS,
    SESSIONS, sessionOf, normTrade, plannedRR, outcomeOf, summarize, streaks, balanceCurve, drawdown, group, closedOnly,
    byDay, byWeek, byMonth, bySymbol, bySession, byStrategy, byDirection, byWeekday, byPlan, byEmotion, monthlyReturns,
    distribution, afterLossTrades, overtradingDays,
  };
});
