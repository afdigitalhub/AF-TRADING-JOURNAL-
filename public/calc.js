/*
 * AF Trading Journal — trading calculators.
 * Uses each instrument's own contract specification (contract size, tick size, pip size, lot limits),
 * so EURUSD, XAUUSD and BTCUSD are never treated as if one lot meant the same thing.
 *
 * Money conversion: prices move in the instrument's QUOTE currency. "conv" is how many units of the
 * ACCOUNT currency one unit of the quote currency is worth (1 when they are the same, e.g. USD account
 * trading EURUSD, XAUUSD or BTCUSD).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.AFCalc = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const N = (v) => (v === '' || v === null || v === undefined ? NaN : Number(v));
  const ok = (...v) => v.every((x) => typeof x === 'number' && isFinite(x));
  const r = (v, d = 2) => Math.round(v * 10 ** d) / 10 ** d;
  const decimals = (step) => { const s = String(step); return s.includes('.') ? s.split('.')[1].length : 0; };

  function spec(inst) {
    return {
      symbol: inst.symbol, contract: N(inst.contract_size), tick: N(inst.tick_size), pip: N(inst.pip_size), digits: N(inst.digits),
      quote: inst.quote_currency || 'USD', base: inst.base_currency || '', minLot: N(inst.min_lot) || 0.01, step: N(inst.lot_step) || 0.01, maxLot: N(inst.max_lot) || 100,
    };
  }
  // Quote → account currency rate. Same currency: 1. Account currency is the base (e.g. USDJPY on a USD account): 1 / price.
  function conversion(inst, accountCurrency, price, manualRate) {
    const s = spec(inst);
    if (!accountCurrency || s.quote === accountCurrency) return { rate: 1, how: 'same currency' };
    if (s.base === accountCurrency && N(price) > 0) return { rate: 1 / N(price), how: `1 ÷ ${s.symbol} price` };
    if (N(manualRate) > 0) return { rate: N(manualRate), how: `your ${s.quote}→${accountCurrency} rate` };
    return { rate: NaN, how: `needs a ${s.quote}→${accountCurrency} rate` };
  }
  function roundLots(raw, s) {
    const d = decimals(s.step);
    const lots = Math.floor((raw + 1e-9) / s.step) * s.step;
    return Number(lots.toFixed(d));
  }
  const tickValue = (inst, conv = 1) => { const s = spec(inst); return s.contract * s.tick * conv; }; // per 1 lot
  const pipValue = (inst, lots = 1, conv = 1) => { const s = spec(inst); return s.contract * s.pip * lots * conv; };

  // P/L of a position from prices (before commission and swap).
  function profit({ inst, direction, entry, exit, lots, conv = 1 }) {
    const s = spec(inst); entry = N(entry); exit = N(exit); lots = N(lots);
    if (!ok(entry, exit, lots, s.contract, conv)) return NaN;
    return (direction === 'sell' ? entry - exit : exit - entry) * lots * s.contract * conv;
  }

  function positionSize({ inst, balance, riskPct, riskAmount, entry, stop, conv = 1 }) {
    const s = spec(inst); balance = N(balance); entry = N(entry); stop = N(stop);
    let risk = N(riskAmount);
    if (!ok(risk) && ok(balance, N(riskPct))) risk = balance * N(riskPct) / 100;
    if (!ok(risk, entry, stop, conv) || risk <= 0) return { error: 'Enter your balance and risk, the entry price and the stop-loss price.' };
    const dist = Math.abs(entry - stop);
    if (dist <= 0) return { error: 'The stop-loss must be different from the entry price.' };
    const ticks = dist / s.tick, pips = dist / s.pip;
    const lossPerLot = dist * s.contract * conv;
    const raw = risk / lossPerLot;
    const lots = Math.min(roundLots(raw, s), s.maxLot);
    const warnings = [];
    if (lots < s.minLot) warnings.push(`The exact size (${r(raw, 4)} lots) is below your broker's minimum of ${s.minLot} lots. Trading the minimum would risk ${r(s.minLot * lossPerLot)} — more than planned. Widen nothing: skip the trade or accept a smaller risk only if your plan allows it.`);
    if (raw > s.maxLot) warnings.push(`The size is capped at the maximum of ${s.maxLot} lots.`);
    const actual = lots * lossPerLot;
    return {
      riskAmount: r(risk), distance: dist, ticks: r(ticks, 1), pips: r(pips, 1), lossPerLot: r(lossPerLot), rawLots: raw, lots: lots >= s.minLot ? lots : 0,
      actualRisk: r(lots >= s.minLot ? actual : 0), actualRiskPct: ok(balance) && balance > 0 ? (lots >= s.minLot ? actual : 0) / balance * 100 : null,
      pipValue: r(pipValue(inst, lots >= s.minLot ? lots : 0, conv), 4), warnings,
      formula: `Lots = risk ÷ (stop distance × contract size × conversion) = ${r(risk)} ÷ (${dist.toFixed(Math.max(0, s.digits))} × ${s.contract} × ${r(conv, 6)}) = ${r(raw, 4)} → rounded down to the lot step ${s.step}`,
    };
  }

  function riskFromPosition({ inst, balance, lots, entry, stop, conv = 1 }) {
    const s = spec(inst); lots = N(lots); entry = N(entry); stop = N(stop); balance = N(balance);
    if (!ok(lots, entry, stop, conv)) return { error: 'Enter the lot size, entry price and stop-loss price.' };
    const risk = Math.abs(entry - stop) * lots * s.contract * conv;
    return { risk: r(risk), pct: ok(balance) && balance > 0 ? risk / balance * 100 : null, formula: `Risk = |entry − stop| × lots × contract size × conversion = ${Math.abs(entry - stop).toFixed(s.digits)} × ${lots} × ${s.contract} × ${r(conv, 6)}` };
  }

  function riskReward({ direction, entry, stop, target }) {
    entry = N(entry); stop = N(stop); target = N(target);
    if (!ok(entry, stop, target)) return { error: 'Enter entry, stop-loss and take-profit prices.' };
    const risk = Math.abs(entry - stop), reward = Math.abs(target - entry);
    if (risk <= 0) return { error: 'The stop-loss must be different from the entry price.' };
    const sideOk = direction === 'sell' ? stop > entry && target < entry : stop < entry && target > entry;
    const ratio = reward / risk;
    return { risk, reward, ratio, sideOk, breakevenWinRate: 1 / (1 + ratio), formula: `R:R = |target − entry| ÷ |entry − stop| = ${r(reward, 6)} ÷ ${r(risk, 6)} = 1 : ${r(ratio, 2)}` };
  }

  function stopLossPrice({ inst, direction, entry, lots, riskAmount, conv = 1 }) {
    const s = spec(inst); entry = N(entry); lots = N(lots); riskAmount = N(riskAmount);
    if (!ok(entry, lots, riskAmount, conv) || lots <= 0 || riskAmount <= 0) return { error: 'Enter entry price, lot size and the money you are willing to risk.' };
    const dist = riskAmount / (lots * s.contract * conv);
    const price = direction === 'sell' ? entry + dist : entry - dist;
    const rounded = Math.round(price / s.tick) * s.tick;
    return { distance: dist, pips: r(dist / s.pip, 1), price: Number(rounded.toFixed(s.digits)), formula: `Stop distance = risk ÷ (lots × contract size × conversion) = ${r(riskAmount)} ÷ (${lots} × ${s.contract} × ${r(conv, 6)}) = ${dist.toFixed(s.digits + 1)}` };
  }

  function takeProfitPrice({ inst, direction, entry, stop, ratio }) {
    const s = spec(inst); entry = N(entry); stop = N(stop); ratio = N(ratio);
    if (!ok(entry, stop, ratio) || ratio <= 0) return { error: 'Enter entry, stop-loss and the reward-to-risk you want.' };
    const dist = Math.abs(entry - stop) * ratio;
    const price = direction === 'sell' ? entry - dist : entry + dist;
    return { distance: dist, pips: r(dist / s.pip, 1), price: Number((Math.round(price / s.tick) * s.tick).toFixed(s.digits)), formula: `Target = entry ${direction === 'sell' ? '−' : '+'} (|entry − stop| × ${ratio})` };
  }

  function margin({ inst, lots, price, leverage, conv = 1 }) {
    const s = spec(inst); lots = N(lots); price = N(price); leverage = N(leverage);
    if (!ok(lots, price, leverage, conv) || leverage <= 0) return { error: 'Enter lot size, price and leverage.' };
    const notional = lots * s.contract * price * conv;
    return { notional: r(notional), margin: r(notional / leverage), formula: `Margin = lots × contract size × price × conversion ÷ leverage = ${lots} × ${s.contract} × ${price} × ${r(conv, 6)} ÷ ${leverage}` };
  }

  function drawdownCalc({ peak, current }) {
    peak = N(peak); current = N(current);
    if (!ok(peak, current) || peak <= 0) return { error: 'Enter your peak balance and current balance.' };
    const dd = Math.max(0, peak - current);
    const pct = dd / peak;
    return { dd: r(dd), pct: pct * 100, recoveryPct: current > 0 ? dd / current * 100 : null, formula: `Drawdown = (peak − current) ÷ peak. Gain needed to recover = (peak − current) ÷ current.` };
  }
  // Table of how losses compound: n losses in a row at a fixed % risk.
  function lossStreakTable(riskPct, maxN = 10) {
    const out = [];
    for (let n = 1; n <= maxN; n++) { const left = Math.pow(1 - riskPct / 100, n); out.push({ n, dd: (1 - left) * 100, recover: (1 / left - 1) * 100 }); }
    return out;
  }

  function compounding({ start, ratePct, periods, contribution = 0 }) {
    start = N(start); ratePct = N(ratePct); periods = Math.min(600, Math.floor(N(periods))); contribution = N(contribution) || 0;
    if (!ok(start, ratePct, periods) || periods <= 0) return { error: 'Enter a starting amount, a rate per period and the number of periods.' };
    const rows = []; let bal = start;
    for (let i = 1; i <= periods; i++) { const gain = bal * ratePct / 100; bal += gain + contribution; rows.push({ i, gain: r(gain), contribution, balance: r(bal) }); }
    return { rows, final: r(bal), totalContrib: r(contribution * periods), growthPct: (bal - start - contribution * periods) / start * 100, formula: 'Each period: balance = previous balance × (1 + rate) + contribution' };
  }

  // Risk of ruin, estimated by simulation from win rate and average R. Illustrative, not a forecast.
  function riskOfRuin({ winRate, rewardR, riskPct, ruinPct = 50, trades = 500, runs = 2000, seed = 7 }) {
    winRate = N(winRate) / 100; rewardR = N(rewardR); riskPct = N(riskPct) / 100; ruinPct = N(ruinPct) / 100;
    if (!ok(winRate, rewardR, riskPct, ruinPct) || winRate < 0 || winRate > 1 || riskPct <= 0) return { error: 'Enter win rate %, average reward (R) and risk per trade %.' };
    let s = seed; const rnd = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
    let ruined = 0;
    for (let k = 0; k < runs; k++) {
      let eq = 1;
      for (let i = 0; i < trades; i++) { eq *= rnd() < winRate ? 1 + riskPct * rewardR : 1 - riskPct; if (eq <= 1 - ruinPct) { ruined++; break; } }
    }
    return { probability: ruined / runs * 100, edgeR: winRate * rewardR - (1 - winRate), runs, trades };
  }

  return { spec, conversion, tickValue, pipValue, profit, positionSize, riskFromPosition, riskReward, stopLossPrice, takeProfitPrice, margin, drawdownCalc, lossStreakTable, compounding, riskOfRuin, roundLots };
});
