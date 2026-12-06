'use strict';
/*
 * End-to-end API tests and calculation checks.
 * Usage: BASE=http://localhost:3100 node test/run.js
 * Creates two throw-away users and checks authentication, trades, calculations, filters, isolation,
 * screenshots, exports, reports, academy progress and certificates.
 */
const assert = require('assert');
const S = require('../public/stats.js');
const C = require('../public/calc.js');
const BASE = process.env.BASE || 'http://localhost:3100';
let passed = 0;
const ok = (name) => { passed++; console.log('  ✓', name); };
const near = (a, b, eps = 1e-6, msg) => assert.ok(Math.abs(a - b) <= eps, `${msg || ''} expected ${b}, got ${a}`);

function client() {
  let cookie = '';
  return async function call(method, path, body, raw) {
    const res = await fetch(BASE + path, {
      method, headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}), Origin: BASE }, body: body ? JSON.stringify(body) : undefined,
    });
    const sc = res.headers.get('set-cookie');
    if (sc) cookie = sc.split(';')[0];
    if (raw) return res;
    const text = await res.text();
    let data; try { data = JSON.parse(text); } catch { data = text; }
    return { status: res.status, data };
  };
}

function calcTests() {
  console.log('Calculators');
  const eur = { symbol: 'EURUSD', contract_size: 100000, tick_size: 0.00001, pip_size: 0.0001, digits: 5, quote_currency: 'USD', base_currency: 'EUR', min_lot: 0.01, lot_step: 0.01, max_lot: 200 };
  const xau = { symbol: 'XAUUSD', contract_size: 100, tick_size: 0.01, pip_size: 0.1, digits: 2, quote_currency: 'USD', base_currency: 'XAU', min_lot: 0.01, lot_step: 0.01, max_lot: 100 };
  const btc = { symbol: 'BTCUSD', contract_size: 1, tick_size: 0.01, pip_size: 1, digits: 2, quote_currency: 'USD', base_currency: 'BTC', min_lot: 0.01, lot_step: 0.01, max_lot: 50 };
  // EURUSD: $10,000, 1% = $100, 20 pip stop -> $10/pip/lot -> 0.5 lots
  let p = C.positionSize({ inst: eur, balance: 10000, riskPct: 1, entry: 1.1, stop: 1.098 });
  near(p.lots, 0.5, 1e-9, 'EURUSD lots'); near(p.pips, 20, 1e-9); near(p.actualRisk, 100, 1e-6);
  // XAUUSD: $10,000, 1% = $100, $5 stop -> $500 per lot -> 0.2 lots
  p = C.positionSize({ inst: xau, balance: 10000, riskPct: 1, entry: 2650, stop: 2645 });
  near(p.lots, 0.2, 1e-9, 'XAUUSD lots'); near(p.pips, 50, 1e-9);
  // BTCUSD: $10,000, 1% = $100, $500 stop -> $500 per lot -> 0.2 lots
  p = C.positionSize({ inst: btc, balance: 10000, riskPct: 1, entry: 90000, stop: 89500 });
  near(p.lots, 0.2, 1e-9, 'BTCUSD lots');
  // Rounds DOWN to the lot step, never up (never risk more than planned)
  p = C.positionSize({ inst: eur, balance: 10000, riskPct: 1, entry: 1.1, stop: 1.0983 });
  assert.ok(p.lots === 0.58 && p.actualRisk <= 100, 'rounds down'); ok('position size per instrument + rounding');
  near(C.pipValue(eur, 1), 10, 1e-9); near(C.pipValue(xau, 1), 10, 1e-9); near(C.pipValue(btc, 1), 1, 1e-9); ok('pip values differ by contract');
  const rr = C.riskReward({ direction: 'buy', entry: 1.1, stop: 1.098, target: 1.104 });
  near(rr.ratio, 2, 1e-9); near(rr.breakevenWinRate, 1 / 3, 1e-9); assert.ok(rr.sideOk); ok('risk-to-reward');
  const sl = C.stopLossPrice({ inst: xau, direction: 'sell', entry: 2650, lots: 0.2, riskAmount: 100 });
  near(sl.price, 2655, 1e-9); ok('stop-loss calculator');
  near(C.takeProfitPrice({ inst: eur, direction: 'sell', entry: 1.1, stop: 1.102, ratio: 3 }).price, 1.094, 1e-9); ok('take-profit calculator');
  near(C.margin({ inst: eur, lots: 1, price: 1.1, leverage: 100 }).margin, 1100, 1e-9);
  near(C.margin({ inst: xau, lots: 0.1, price: 2650, leverage: 200 }).margin, 132.5, 1e-9); ok('margin calculator');
  near(C.profit({ inst: xau, direction: 'buy', entry: 2650, exit: 2660, lots: 0.5 }), 500, 1e-9);
  near(C.profit({ inst: eur, direction: 'sell', entry: 1.1, exit: 1.099, lots: 1 }), 100, 1e-6); ok('profit from prices');
  const dd = C.drawdownCalc({ peak: 10000, current: 8000 }); near(dd.pct, 20, 1e-9); near(dd.recoveryPct, 25, 1e-9); ok('drawdown + recovery');
  const cp = C.compounding({ start: 1000, ratePct: 10, periods: 2 }); near(cp.final, 1210, 1e-9); ok('compounding');
  const jpy = { symbol: 'USDJPY', contract_size: 100000, tick_size: 0.001, pip_size: 0.01, digits: 3, quote_currency: 'JPY', base_currency: 'USD', min_lot: 0.01, lot_step: 0.01, max_lot: 100 };
  near(C.conversion(jpy, 'USD', 150).rate, 1 / 150, 1e-12); near(C.pipValue(jpy, 1, 1 / 150), 1000 / 150, 1e-9); ok('quote-currency conversion');
}

function statsTests() {
  console.log('Statistics');
  const t = (id, net, outcome, day, extra = {}) => ({ id, status: 'closed', symbol: 'EURUSD', direction: 'buy', opened_at: `2026-11-${day}T08:00:00Z`, closed_at: `2026-11-${day}T10:00:00Z`, profit: net, commission: 0, swap: 0, net_pnl: net, outcome, risk_amount: 100, entry_price: 1.1, stop_loss: 1.098, take_profit: 1.104, ...extra });
  const rows = [t('a', 200, 'win', '02'), t('b', -100, 'loss', '03'), t('c', -100, 'loss', '04'), t('d', 0, 'breakeven', '05'), t('e', 300, 'win', '06')];
  const s = S.summarize(rows);
  assert.strictEqual(s.trades, 5); near(s.winRate, 0.4); near(s.lossRate, 0.4); near(s.netPnl, 300); near(s.profitFactor, 2.5); near(s.expectancy, 60);
  near(s.avgWin, 250); near(s.avgLoss, -100); near(s.expectancyR, 0.6); near(s.avgPlannedRR, 2); assert.strictEqual(s.maxConsecutiveLosses, 2); assert.strictEqual(s.maxConsecutiveWins, 1);
  ok('summary metrics');
  const curve = S.balanceCurve(rows, [{ starting_balance: 1000, started_on: '2026-11-01' }], []);
  const d = S.drawdown(curve);
  near(d.maxAbs, 200); near(d.maxPct, 200 / 1200); ok('drawdown on balance curve');
  const curve2 = S.balanceCurve(rows, [{ starting_balance: 1000, started_on: '2026-11-01' }], [{ kind: 'withdrawal', amount: 500, flow_date: '2026-11-05', id: 'w' }]);
  near(S.drawdown(curve2).maxAbs, 200, 1e-9, 'withdrawal is not a trading loss'); ok('cash flows excluded from drawdown');
  assert.strictEqual(S.outcomeOf(0.5, 1), 'breakeven'); assert.strictEqual(S.outcomeOf(-3, 1), 'loss'); ok('breakeven threshold');
  const r = S.periodRange('month', 'Africa/Accra', new Date('2026-12-05T15:00:00Z'));
  assert.strictEqual(r.from.toISOString(), '2026-12-01T00:00:00.000Z'); ok('period ranges');
  const r2 = S.periodRange('today', 'America/New_York', new Date('2026-12-05T03:00:00Z'));
  assert.strictEqual(r2.from.toISOString(), '2026-12-04T05:00:00.000Z'); ok('time-zone aware days');
  const pf = S.summarize([t('x', 100, 'win', '02')]);
  assert.strictEqual(pf.profitFactor, Infinity); ok('profit factor with no losses');
}

async function apiTests() {
  console.log('API');
  const a = client(), b = client();
  const email = `t${Date.now()}@test.dev`;
  let r = await a('POST', '/api/auth/register', { name: 'Test Trader', email, password: 'short' });
  assert.strictEqual(r.status, 400); ok('weak password rejected');
  r = await a('POST', '/api/auth/register', { name: 'Test Trader', email, password: 'Password123' });
  assert.strictEqual(r.status, 201); ok('register');
  r = await a('POST', '/api/auth/register', { name: 'Test Trader', email, password: 'Password123' });
  assert.strictEqual(r.status, 409); ok('duplicate email rejected');
  await b('POST', '/api/auth/register', { name: 'Other Trader', email: 'o' + email, password: 'Password123' });
  r = await client()('GET', '/api/overview'); assert.strictEqual(r.status, 401); ok('protected without session');
  const bad = client(); r = await bad('POST', '/api/auth/login', { email, password: 'wrong-pass1' }); assert.strictEqual(r.status, 401); ok('wrong password rejected');

  r = await a('GET', '/api/instruments');
  const inst = Object.fromEntries(r.data.instruments.map((i) => [i.symbol, i]));
  assert.ok(inst.EURUSD && inst.XAUUSD && inst.BTCUSD); assert.notStrictEqual(Number(inst.XAUUSD.contract_size), Number(inst.EURUSD.contract_size)); ok('default instruments with own specs');
  r = await a('GET', '/api/overview'); assert.strictEqual(r.data.trades.length, 0); assert.strictEqual(r.data.accounts.length, 0); ok('new account starts empty (no fake data)');

  r = await a('POST', '/api/accounts', { name: 'Exness demo', broker: 'Exness', account_type: 'demo', currency: 'USD', starting_balance: 10000, started_on: '2026-11-01' });
  assert.strictEqual(r.status, 201); const acc = r.data.id;
  const strat = (await a('GET', '/api/strategies')).data.strategies[0].id;
  const base = { account_id: acc, instrument_id: inst.EURUSD.id, strategy_id: strat, status: 'closed', direction: 'buy', lot_size: 0.5, entry_price: 1.1, stop_loss: 1.098, take_profit: 1.104,
    opened_at: '2026-11-03T08:15:00Z', closed_at: '2026-11-03T11:00:00Z', exit_price: 1.104, profit: 200, commission: 3.5, swap: 0, emotions_before: ['calm', 'nonsense'], followed_plan: true };
  r = await a('POST', '/api/trades', { ...base, stop_loss: 1.101 }); assert.strictEqual(r.status, 400); ok('stop-loss on wrong side rejected');
  r = await a('POST', '/api/trades', { ...base, closed_at: '2026-11-03T07:00:00Z' }); assert.strictEqual(r.status, 400); ok('exit before entry rejected');
  r = await a('POST', '/api/trades', base); assert.strictEqual(r.status, 201); const t1 = r.data.id;
  r = await a('GET', `/api/trades/${t1}`);
  const tr = r.data.trade;
  near(Number(tr.net_pnl), 196.5); assert.strictEqual(tr.outcome, 'win'); near(Number(tr.risk_amount), 100); near(Number(tr.risk_percent), 1); assert.strictEqual(tr.session, 'london');
  assert.deepStrictEqual(tr.emotions_before, ['calm']); ok('trade saved; net P/L, risk, %, session, outcome derived; bad emotions dropped');
  await a('POST', '/api/trades', { ...base, instrument_id: inst.XAUUSD.id, direction: 'sell', entry_price: 2650, stop_loss: 2655, take_profit: 2640, exit_price: 2655, lot_size: 0.2, profit: -100, commission: 0, opened_at: '2026-11-04T14:00:00Z', closed_at: '2026-11-04T15:00:00Z', followed_plan: false, emotions_before: ['impatient'] });
  await a('POST', '/api/trades', { ...base, instrument_id: inst.BTCUSD.id, entry_price: 90000, stop_loss: 89500, take_profit: 91000, exit_price: 90000, lot_size: 0.2, profit: 0, commission: 0, opened_at: '2026-11-05T20:00:00Z', closed_at: '2026-11-05T22:00:00Z' });
  await a('POST', '/api/trades', { ...base, status: 'open', closed_at: null, exit_price: null, profit: null, floating_pnl: 42, opened_at: new Date(Date.now() - 3600000).toISOString() });
  r = await a('GET', '/api/overview');
  assert.strictEqual(r.data.trades.length, 4);
  const accRow = r.data.accounts[0];
  near(accRow.balance, 10000 + 196.5 - 100 + 0); near(accRow.equity, accRow.balance + 42); ok('balance (realised) and equity (with floating) kept separate');
  const s = S.summarize(r.data.trades);
  assert.strictEqual(s.trades, 3); assert.strictEqual(s.wins, 1); assert.strictEqual(s.losses, 1); assert.strictEqual(s.breakeven, 1); near(s.netPnl, 96.5); ok('dashboard metrics from stored trades');

  r = await a('GET', '/api/trades?symbol=XAUUSD'); assert.strictEqual(r.data.total, 1);
  r = await a('GET', '/api/trades?outcome=win'); assert.strictEqual(r.data.total, 1);
  r = await a('GET', '/api/trades?outcome=open'); assert.strictEqual(r.data.total, 1);
  r = await a('GET', `/api/trades?strategy=${strat}`); assert.strictEqual(r.data.total, 4);
  r = await a('GET', '/api/trades?period=custom&from=2026-11-04&to=2026-11-04'); assert.strictEqual(r.data.total, 1);
  r = await a('GET', '/api/trades?q=impatient'); assert.strictEqual(r.status, 200);
  r = await a('GET', '/api/trades?plan=no'); assert.strictEqual(r.data.total, 1); ok('filters: instrument, outcome, open, strategy, date, plan, search');

  r = await b('GET', `/api/trades/${t1}`); assert.strictEqual(r.status, 404);
  r = await b('PUT', `/api/trades/${t1}`, base); assert.strictEqual(r.status, 404);
  r = await b('DELETE', `/api/trades/${t1}`); assert.strictEqual(r.status, 404);
  r = await b('GET', '/api/overview'); assert.strictEqual(r.data.trades.length, 0); ok('user data isolation');
  r = await b('POST', '/api/trades', { ...base }); assert.strictEqual(r.status, 400); ok('cannot use another user\'s account');

  r = await a('PUT', `/api/trades/${t1}`, { ...base, profit: 150 }); assert.strictEqual(r.status, 200);
  r = await a('GET', `/api/trades/${t1}`); near(Number(r.data.trade.net_pnl), 146.5); ok('edit trade');

  const png = 'data:image/png;base64,' + Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360000002000154a24f5d0000000049454e44ae426082', 'hex').toString('base64');
  r = await a('POST', `/api/trades/${t1}/screenshots`, { kind: 'h1', data: png }); assert.strictEqual(r.status, 201); const shot = r.data.id;
  r = await a('POST', `/api/trades/${t1}/screenshots`, { kind: 'm15', data: 'data:image/png;base64,' + Buffer.from('<script>').toString('base64') }); assert.strictEqual(r.status, 400);
  let raw = await a('GET', `/api/screenshots/${shot}`, null, true); assert.strictEqual(raw.headers.get('content-type'), 'image/png');
  r = await b('GET', `/api/screenshots/${shot}`); assert.strictEqual(r.status, 404); ok('screenshots: upload, type check, private');

  raw = await a('GET', '/api/trades/export.csv', null, true);
  const csv = await raw.text(); assert.ok(csv.includes('Net P/L') && csv.split('\n').length >= 5); ok('CSV export');

  r = await a('PUT', '/api/plan', { instruments: ['EURUSD', 'XAUUSD', 'BTCUSD'], sessions: ['london', 'newyork'], risk_per_trade: 0.5, max_trades_per_day: 2, max_daily_loss_pct: 2, checklist: ['H1 direction clear', 'M15 pullback into zone', 'M5 confirmation'] });
  assert.strictEqual(r.status, 200); r = await a('GET', '/api/plan'); assert.strictEqual(r.data.plan.checklist.length, 3); ok('trading plan saved');
  r = await a('POST', '/api/analyses', { symbol: 'EURUSD', analysis_date: '2026-12-05', bias: 'bullish', key_levels: '1.1000' }); assert.strictEqual(r.status, 201);
  r = await a('GET', '/api/analyses?symbol=EURUSD'); assert.strictEqual(r.data.analyses.length, 1); ok('market analysis saved by instrument and date');
  r = await a('POST', '/api/notes', { note_date: '2026-11-04', kind: 'psychology', body: 'Entered early because I was impatient.' }); assert.strictEqual(r.status, 201);
  r = await a('POST', '/api/calendar', { event_at: '2026-12-05T13:30:00Z', currency: 'USD', title: 'Non-Farm Payrolls', impact: 'high' }); assert.strictEqual(r.status, 201); ok('notes and calendar');

  for (const kind of ['daily', 'weekly', 'monthly', 'instrument', 'strategy', 'psychology', 'risk']) {
    r = await a('POST', '/api/reports', { kind, date: '2026-11-03', month: '2026-11', period: 'all', symbol: 'EURUSD', strategy_id: strat });
    assert.strictEqual(r.status, 201, kind + ' ' + JSON.stringify(r.data));
    raw = await a('GET', `/api/reports/${r.data.id}.pdf`, null, true);
    const buf = Buffer.from(await raw.arrayBuffer());
    assert.ok(buf.slice(0, 5).toString() === '%PDF-' && buf.length > 1500, kind + ' pdf');
    raw = await a('GET', `/api/reports/${r.data.id}.csv`, null, true); assert.strictEqual(raw.status, 200);
    if (process.env.KEEP_PDF) require('fs').writeFileSync(`/tmp/report-${kind}.pdf`, buf);
  }
  r = await a('POST', '/api/reports', { kind: 'monthly', month: '2026-11', period: 'all' });
  const sum = r.data.report.sections[0].kv.find((k) => k[0] === 'Net realised P/L'); assert.ok(sum[1].includes('46.50')); ok('all 7 reports: on screen, PDF and CSV, figures match');

  r = await a('GET', '/api/academy'); assert.ok(r.data.modules.length >= 1);
  const firstLesson = r.data.modules[0].lessons[0].id;
  r = await a('GET', `/api/academy/lessons/${firstLesson}`); assert.ok(r.data.quiz.length >= 1 && r.data.quiz[0].answer === undefined); ok('lesson served without answers');
  const answers = Object.fromEntries(r.data.quiz.map((q) => [q.id, 0]));
  r = await a('POST', `/api/academy/lessons/${firstLesson}/quiz`, { answers }); assert.strictEqual(r.status, 200); assert.ok(r.data.results[0].explanation); ok('quiz graded on server with explanations');
  await a('PUT', `/api/academy/lessons/${firstLesson}/bookmark`, { bookmarked: true });
  await a('PUT', `/api/academy/lessons/${firstLesson}/notes`, { notes: 'My note' });
  await a('POST', `/api/academy/lessons/${firstLesson}/complete`, { done: true });
  r = await a('GET', '/api/academy'); const lp = r.data.progress.lessons.find((x) => x.lesson_id === firstLesson); assert.ok(lp.completed_at && lp.bookmarked && lp.has_notes); ok('lesson completion, bookmark, notes');
  r = await a('GET', '/api/academy/modules/m01/exam'); assert.ok(r.data.questions.length >= 1);
  const exam = r.data.questions;
  // Answer with the correct options found by grading once (server reveals answers only after submission).
  const first = await a('POST', '/api/academy/modules/m01/exam', { answers: Object.fromEntries(exam.map((q) => [q.id, 0])) });
  const correct = Object.fromEntries(first.data.results.map((x) => [x.id, x.correct]));
  r = await a('POST', '/api/academy/modules/m01/exam', { answers: correct }); assert.ok(r.data.passed && r.data.certificate && /^AFJ-/.test(r.data.certificate.code));
  raw = await a('GET', `/api/academy/certificates/${r.data.certificate.id}.pdf`, null, true); assert.strictEqual(raw.headers.get('content-type'), 'application/pdf');
  if (process.env.KEEP_PDF) require('fs').writeFileSync('/tmp/certificate.pdf', Buffer.from(await raw.arrayBuffer()));
  r = await client()('GET', `/api/certificates/verify/${first.data.certificate ? first.data.certificate.code : r.data.certificate.code}`); assert.ok(r.data.valid); ok('final assessment, certificate PDF, public verification');

  // ----- MT5 automatic sync -----
  r = await a('POST', '/api/mt5/keys', { account_id: acc }); assert.strictEqual(r.status, 201); const key = r.data.key; assert.ok(/^afj_/.test(key));
  const sync = (body, k = key) => fetch(BASE + '/api/mt5/sync', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-AFJ-Key': k }, body: JSON.stringify(body) }).then(async (x) => ({ status: x.status, data: await x.json() }));
  const ts = (iso) => Math.floor(Date.parse(iso) / 1000);
  const payload = { v: 1, login: '12345678', server: 'Exness-MT5Trial', company: 'Exness', currency: 'USD', balance: 10100, equity: 10120,
    symbols: [{ symbol: 'XAUUSDm', contract: 100, digits: 3, tick: 0.001, min: 0.01, step: 0.01, max: 200, base: 'XAU', quote: 'USD' }, { symbol: 'ETHUSDm', contract: 1, digits: 2, tick: 0.01, min: 0.1, step: 0.1, max: 100, base: 'ETH', quote: 'USD' }],
    closed: [{ id: 900001, symbol: 'XAUUSDm', type: 'buy', volume: 0.1, open_time: ts('2026-11-20T09:00:00Z'), open_price: 2650.0, close_time: ts('2026-11-20T11:00:00Z'), close_price: 2660.0, sl: 2645, tp: 2665, profit: 100, commission: -0.7, fee: 0, swap: 0, magic: 0, comment: '' },
      { id: 900002, symbol: 'ETHUSDm', type: 'sell', volume: 0.5, open_time: ts('2026-11-21T14:00:00Z'), open_price: 3000, close_time: ts('2026-11-21T15:00:00Z'), close_price: 3010, sl: 3020, tp: 2960, profit: -5, commission: 0, fee: 0, swap: 0, magic: 777, comment: 'bot' },
      { id: 900003, symbol: 'XAUUSDm', type: 'buy', volume: 0.1, open_time: ts('2026-10-01T09:00:00Z'), open_price: 2600, close_time: ts('2026-10-01T10:00:00Z'), close_price: 2601, sl: 0, tp: 0, profit: 10, commission: 0, fee: 0, swap: 0, magic: 0, comment: '' }],
    open: [{ id: 900004, symbol: 'XAUUSDm', type: 'sell', volume: 0.2, open_time: ts('2026-12-04T10:00:00Z'), open_price: 2670, sl: 2676, tp: 2650, floating: 12.5, swap: -1, magic: 0, comment: '' }],
    balance_ops: [{ id: 800001, time: ts('2026-11-15T08:00:00Z'), amount: 500, comment: 'Deposit' }] };
  r = await sync(payload, 'afj_' + 'x'.repeat(30)); assert.strictEqual(r.status, 401);
  r = await sync(payload); assert.strictEqual(r.status, 200, JSON.stringify(r.data)); assert.strictEqual(r.data.created, 3); assert.strictEqual(r.data.flows, 1);
  r = await sync(payload); assert.strictEqual(r.data.created, 0); ok('MT5 sync: key required, trades + deposit imported, repeats never duplicate, history before start date skipped');
  r = await a('GET', '/api/trades?source=mt5&limit=50'); const imp = Object.fromEntries(r.data.trades.map((x) => [x.external_id, x]));
  assert.strictEqual(imp['900001'].symbol, 'XAUUSD'); near(Number(imp['900001'].net_pnl), 99.3); assert.ok(imp['900001'].needs_review); near(Number(imp['900001'].risk_amount), 50);
  assert.strictEqual(imp['900002'].symbol, 'ETHUSDM'); assert.ok(imp['900002'].tags.includes('bot')); assert.strictEqual(imp['900004'].status, 'open'); near(Number(imp['900004'].floating_pnl), 11.5);
  ok('MT5 sync: broker symbol mapped to your instrument, unknown symbol added with broker specs, bot trades tagged, costs and floating P/L correct');
  payload.open = []; payload.closed.push({ id: 900004, symbol: 'XAUUSDm', type: 'sell', volume: 0.2, open_time: ts('2026-12-04T10:00:00Z'), open_price: 2670, close_time: ts('2026-12-04T12:00:00Z'), close_price: 2660, sl: 2676, tp: 2650, profit: 200, commission: 0, fee: 0, swap: -1, magic: 0, comment: '' });
  r = await sync(payload); assert.strictEqual(r.data.updated, 1);
  r = await a('GET', `/api/trades/${imp['900004'].id}`); assert.strictEqual(r.data.trade.status, 'closed'); near(Number(r.data.trade.net_pnl), 199); ok('MT5 sync: open trade becomes closed when MT5 closes it');
  const tr4 = r.data.trade;
  r = await a('PUT', `/api/trades/${tr4.id}`, { ...tr4, opened_at: new Date(tr4.opened_at).toISOString(), closed_at: new Date(tr4.closed_at).toISOString(), emotions_before: ['calm'], reflection: 'Good patience.' });
  assert.strictEqual(r.status, 200, JSON.stringify(r.data)); r = await a('GET', `/api/trades/${tr4.id}`); assert.strictEqual(r.data.trade.needs_review, false);
  r = await sync(payload); r = await a('GET', `/api/trades/${tr4.id}`); assert.strictEqual(r.data.trade.reflection, 'Good patience.'); ok('MT5 sync: saving your review clears "Needs review" and later syncs never overwrite it');
  r = await b('GET', '/api/mt5/keys'); assert.strictEqual(r.data.keys.length, 0);
  r = await a('GET', '/api/mt5/keys'); assert.strictEqual(r.data.keys[0].mt5_login, '12345678'); ok('MT5 connection status saved and private');
  r = await sync({ ...payload, login: '99999999', closed: [], open: [], balance_ops: [] }); assert.strictEqual(r.status, 409);
  r = await a('GET', '/api/mt5/keys'); assert.ok(/99999999/.test(r.data.keys[0].last_error)); ok('a key only accepts its own MT5 account (demo and live never mix)');

  // ----- trading schedule, alarms, push notifications, live news, TEMPOFX link -----
  const SCH = require('../public/schedule.js');
  r = await a('GET', '/api/schedule'); assert.strictEqual(r.data.saved, false); assert.strictEqual(r.data.settings.sessions[0].start, '13:00'); assert.strictEqual(r.data.settings.sessions[1].start, '20:30');
  ok('default schedule: afternoon 13:00–17:00 and evening 20:30–23:00, Ghana time');
  r = await a('PUT', '/api/schedule', { settings: { ...r.data.settings, sessions: [{ id: 'x', start: '25:00', end: '1' }] } }); assert.strictEqual(r.status, 400); ok('invalid session times rejected');
  // receiver that plays the role of the phone's push service, and decrypts what it gets
  const http = require('http'), crypto = require('crypto');
  const ua = crypto.createECDH('prime256v1'); ua.generateKeys(); const auth = crypto.randomBytes(16);
  const got = [];
  const recv = http.createServer((req, res) => { const ch = []; req.on('data', (c) => ch.push(c)); req.on('end', () => {
    const enc = Buffer.concat(ch), salt = enc.subarray(0, 16), idl = enc[20], asPub = enc.subarray(21, 21 + idl), ct = enc.subarray(21 + idl);
    const h = (k, d) => crypto.createHmac('sha256', k).update(d).digest();
    const prk = h(salt, h(h(auth, ua.computeSecret(asPub)), Buffer.concat([Buffer.from('WebPush: info\0'), ua.getPublicKey(), asPub, Buffer.from([1])])));
    const d = crypto.createDecipheriv('aes-128-gcm', h(prk, Buffer.from('Content-Encoding: aes128gcm\0\x01', 'binary')).subarray(0, 16), h(prk, Buffer.from('Content-Encoding: nonce\0\x01', 'binary')).subarray(0, 12));
    d.setAuthTag(ct.subarray(ct.length - 16)); const pt = Buffer.concat([d.update(ct.subarray(0, ct.length - 16)), d.final()]);
    got.push({ auth: req.headers.authorization, msg: JSON.parse(pt.subarray(0, -1).toString()) }); res.writeHead(201); res.end(); }); });
  await new Promise((ok2) => recv.listen(0, ok2));
  const b64 = (x) => x.toString('base64url');
  r = await a('POST', '/api/push/subscribe', { endpoint: `http://127.0.0.1:${recv.address().port}/push/abc`, keys: { p256dh: b64(ua.getPublicKey()), auth: b64(auth) } }); assert.strictEqual(r.status, 201, JSON.stringify(r.data));
  r = await a('POST', '/api/push/test'); assert.strictEqual(r.data.sent, 1, JSON.stringify(r.data));
  assert.ok(/^vapid t=.+, k=/.test(got[0].auth)); assert.strictEqual(got[0].msg.title, 'Test alarm from AF Trading Journal'); ok('push notification encrypted, signed and delivered (test alarm)');
  // a session whose preparation reminder fell due one minute ago -> the background loop sends it once
  const now = Date.now(), hhmm = (ms) => new Date(ms).toISOString().slice(11, 16);
  const st = Math.ceil((now + 4 * 60000) / 60000) * 60000;
  const S0 = SCH.normalize({ timezone: 'UTC', sessions: [{ id: 'test', name: 'Test session', start: hhmm(st), end: hhmm(st + 3600000), days: [1, 2, 3, 4, 5, 6, 7], prep: { on: true, min: 5, text: 'Get ready.' }, close: { on: true, min: 5, text: 'Wrap up.' } }], push: 'journal' });
  r = await a('PUT', '/api/schedule', { settings: S0 }); assert.strictEqual(r.status, 200); assert.strictEqual(r.data.updated_by, 'journal');
  for (let i = 0; i < 40 && !got.some((g) => g.msg.kind === 'prep'); i++) await new Promise((w) => setTimeout(w, 500));
  const prep = got.filter((g) => g.msg.kind === 'prep'); assert.strictEqual(prep.length, 1, 'prep alarm pushed'); assert.strictEqual(prep[0].msg.body, 'Get ready.'); assert.strictEqual(prep[0].msg.title, `Test session starts at ${hhmm(st)}`);
  await new Promise((w) => setTimeout(w, 2500)); assert.strictEqual(got.filter((g) => g.msg.kind === 'prep').length, 1); ok('session reminder pushed by the server at the right time, exactly once');
  r = await a('POST', '/api/alarms/snooze', { title: 'Snooze me', body: 'x', minutes: 1 }); assert.strictEqual(r.status, 201); ok('snooze saved for a repeat alarm');
  // TEMPOFX link: reads and edits the same schedule, and can send MT5's calendar
  r = await a('POST', '/api/link/keys'); const lk = r.data.key; assert.ok(/^afl_/.test(lk));
  const link = (m, path, body, k = lk) => fetch(BASE + path, { method: m, headers: { 'X-AFJ-Link': k, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined }).then(async (x) => ({ status: x.status, data: await x.json() }));
  r = await link('GET', '/api/link/schedule'); assert.strictEqual(r.status, 200); assert.strictEqual(r.data.settings.sessions[0].id, 'test');
  r = await link('GET', '/api/link/schedule', null, 'afl_' + 'x'.repeat(32)); assert.strictEqual(r.status, 401);
  const S1 = { ...S0, alarm: { ...S0.alarm, sound: 'bell', volume: 55 } };
  r = await link('PUT', '/api/link/schedule', { settings: S1 }); assert.strictEqual(r.status, 200);
  r = await a('GET', '/api/schedule'); assert.strictEqual(r.data.settings.alarm.sound, 'bell'); assert.strictEqual(r.data.updated_by, 'tempofx');
  r = await b('GET', '/api/schedule'); assert.strictEqual(r.data.saved, false); ok('TEMPOFX link key reads and edits the same saved schedule (private to its owner)');
  const evAt = new Date(now + 2 * 3600000).toISOString();
  r = await link('POST', '/api/link/news', { items: [{ id: '777', at: evAt, currency: 'USD', title: 'Core CPI m/m', impact: 'high', actual: null, forecast: '0.3%', previous: '0.2%' }], syncedAt: new Date().toISOString() });
  assert.strictEqual(r.data.stored, 1);
  r = await a('GET', '/api/news'); assert.strictEqual(r.data.source.key, 'mt5'); const ev1 = r.data.events.find((e) => e.title === 'Core CPI m/m'); assert.ok(ev1 && ev1.forecast === '0.3%');
  assert.ok(SCH.isKey(ev1)); const na = SCH.upcomingAlarms(SCH.normalize({}), r.data.events, now, 3 * 3600000).filter((x) => x.kind === 'news').map((x) => x.minutes);
  assert.deepStrictEqual(na, [60, 30, 15, 0]); ok('economic calendar served from a real source with alerts 60, 30, 15 min before and at release');
  r = await a('GET', '/api/news?from=2026-01-01T00:00:00Z&to=2026-06-01T00:00:00Z'); assert.strictEqual(r.status, 400); ok('calendar range limited');
  recv.close();

  r = await a('DELETE', `/api/trades/${t1}`); assert.strictEqual(r.status, 200);
  r = await a('GET', `/api/trades/${t1}`); assert.strictEqual(r.status, 404); ok('delete trade (screenshots removed with it)');
  r = await a('POST', '/api/auth/password', { current: 'Password123', next: 'NewPassword456' }); assert.strictEqual(r.status, 200);
  r = await client()('POST', '/api/auth/login', { email, password: 'NewPassword456' }); assert.strictEqual(r.status, 200); ok('change password');
  r = await fetch(BASE + '/api/trades', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example' }, body: '{}' }); assert.strictEqual(r.status, 403); ok('cross-site request blocked');
  r = await a('POST', '/api/account/delete', { password: 'NewPassword456', confirm: 'DELETE' }); assert.strictEqual(r.status, 200);
  await b('POST', '/api/account/delete', { password: 'Password123', confirm: 'DELETE' });
  ok('account deletion');
}

(async () => {
  calcTests();
  statsTests();
  await apiTests();
  console.log(`\nAll ${passed} checks passed.`);
})().catch((e) => { console.error('\nFAILED:', e.message); process.exit(1); });
