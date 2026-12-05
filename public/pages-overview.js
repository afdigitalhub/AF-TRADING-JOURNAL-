/* Dashboard, Analytics and Performance. Every figure comes from the trader's recorded trades. */
'use strict';
(function () {
  const { esc, money, pct, n, icon } = AF;
  const S = () => window.AFStats;

  /* ---------- shared pieces ---------- */
  AF.kpi = (label, value, sub = '', cls = '', tip = '') => `<div class="kpi ${cls}">${tip ? `<span class="tip" title="${esc(tip)}">${icon('info')}</span>` : ''}<span>${esc(label)}</span><b>${value}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
  AF.pf = (v) => (v === null ? '—' : v === Infinity ? '∞' : n(v));
  AF.equityPoints = (curve) => curve.map((p) => ({
    y: p.balance, label: AF.dateShort(p.t),
    tip: `<b>${money(p.balance)}</b>${p.kind === 'trade' ? `${esc(p.symbol)} · <span class="${AF.tone(p.change)}">${money(p.change, undefined, { sign: true })}</span>` : p.kind === 'start' ? 'Starting balance' : esc(AF.cap(p.kind)) + ' ' + money(Math.abs(p.change))}<br><span class="muted">${AF.dt(p.t)}</span>`,
  }));
  AF.groupTable = (groups, first, labelFn = (g) => g.key) => `<div class="tbl-wrap"><table><thead><tr><th>${esc(first)}</th><th class="n">Trades</th><th class="n">Win rate</th><th class="n">Net P/L</th><th class="n hide-m">Profit factor</th><th class="n hide-m">Avg R</th></tr></thead><tbody>
    ${groups.length ? groups.map((g) => `<tr><td><b>${esc(labelFn(g))}</b></td><td class="n">${g.trades}</td><td class="n">${pct(g.winRate)}</td><td class="n ${AF.tone(g.netPnl)}">${money(g.netPnl, undefined, { sign: true })}</td><td class="n hide-m">${AF.pf(g.profitFactor)}</td><td class="n hide-m">${g.expectancyR !== null ? n(g.expectancyR) : '—'}</td></tr>`).join('') : '<tr><td colspan="6" class="muted">No closed trades in this period.</td></tr>'}</tbody></table></div>`;
  AF.tradeRow = (t) => {
    const inst = AF.state.data.instrumentBy[t.symbol];
    return `<tr class="click" data-href="#journal/${t.id}"><td><span class="sym">${esc(t.symbol)}</span><div class="tiny muted">${AF.dt(t.closed || t.opened)}</div></td>
    <td><span class="chip ${t.direction}">${t.direction === 'buy' ? 'Buy' : 'Sell'}</span></td><td class="n hide-m">${n(t.lot_size)}</td>
    <td class="n hide-m">${AF.price(t.entry_price, inst && inst.digits)}</td><td class="n hide-m">${t.exit_price !== null ? AF.price(t.exit_price, inst && inst.digits) : '—'}</td>
    <td class="n ${t.status === 'closed' ? AF.tone(t.net_pnl) : ''}">${t.status === 'closed' ? money(t.net_pnl, undefined, { sign: true }) : `<span class="muted">${t.floating_pnl !== null ? money(t.floating_pnl, undefined, { sign: true }) + ' floating' : 'open'}</span>`}</td>
    <td class="n hide-m">${t.r !== null ? n(t.r) + 'R' : '—'}</td><td>${AF.outcomeChip(t)}</td></tr>`;
  };
  AF.tradeTable = (list) => `<div class="tbl-wrap"><table><thead><tr><th>Trade</th><th>Side</th><th class="n hide-m">Lots</th><th class="n hide-m">Entry</th><th class="n hide-m">Exit</th><th class="n">Net P/L</th><th class="n hide-m">R</th><th>Result</th></tr></thead><tbody>${list.map(AF.tradeRow).join('')}</tbody></table></div>`;
  document.addEventListener('click', (e) => { const tr = e.target.closest('tr[data-href]'); if (tr && !e.target.closest('a,button')) location.hash = tr.dataset.href; });

  /* ---------- first-run: trading account ---------- */
  AF.accountForm = (a = {}) => `<div class="fgrid">
    <label class="f"><span>Account name</span><input name="name" required maxlength="60" value="${esc(a.name || '')}" placeholder="e.g. Exness demo"></label>
    <label class="f"><span>Broker</span><input name="broker" maxlength="60" value="${esc(a.broker || '')}" placeholder="e.g. Exness"></label>
    <label class="f"><span>Account type</span><select name="account_type">${AF.opts([['demo', 'Demo'], ['live', 'Live'], ['prop', 'Prop firm / challenge']], a.account_type || 'demo')}</select></label>
    <label class="f"><span>Account currency</span><select name="currency">${AF.opts(['USD', 'EUR', 'GBP', 'GHS', 'NGN', 'ZAR', 'KES', 'JPY', 'CHF', 'CAD', 'AUD', 'NZD', 'USC', 'USDT'], a.currency || 'USD')}</select></label>
    <label class="f"><span>Starting balance</span><input name="starting_balance" data-type="number" inputmode="decimal" required value="${a.starting_balance !== undefined ? esc(Number(a.starting_balance)) : ''}" placeholder="10000"></label>
    <label class="f"><span>Start date</span><input name="started_on" type="date" required value="${esc(a.started_on ? String(a.started_on).slice(0, 10) : AF.ymd())}"></label>
    <label class="f"><span>Leverage <em>(optional)</em></span><input name="leverage" data-type="number" inputmode="numeric" value="${a.leverage ? esc(a.leverage) : ''}" placeholder="e.g. 500 for 1:500"></label>
  </div>`;
  function onboarding(view) {
    AF.setTop({ title: 'Welcome to AF Trading Journal', sub: 'Journal. Analyse. Learn. Improve.' });
    view.innerHTML = `<div class="grid g-wide"><div class="card hl"><header><div><h2>Set up your trading account</h2><div class="sub">Enter the account you trade. Your balance is then calculated from this starting balance and the trades you record — nothing is filled in for you.</div></div></header>
      <form id="accForm">${AF.accountForm()}<div class="row" style="margin-top:18px"><button class="btn pri">${icon('check')}Save account</button></div></form></div>
      <div class="card"><h3 style="margin-bottom:12px">What is already set up</h3><ul class="objectives">
        <li>${icon('check')}<span>Contract specifications for <b>EURUSD</b>, <b>XAUUSD</b> and <b>BTCUSD</b> — each with its own lot size, tick and pip value. Check them against your broker in Settings.</span></li>
        <li>${icon('check')}<span>Your <b>H1 → M15 → M5</b> strategy, ready to select on each trade.</span></li>
        <li>${icon('check')}<span>The <b>Trading Academy</b> — 12 modules you can start any time.</span></li></ul>
        <div class="sep"></div><p class="muted small">You can add more accounts (demo, live, prop) later in Settings.</p></div></div>`;
    view.querySelector('#accForm').onsubmit = (e) => { e.preventDefault(); AF.busy(e.submitter, async () => { await AF.post('/api/accounts', AF.formValues(e.target)); AF.toast('Account saved', 'good'); AF.invalidate(); AF.route(); }); };
  }

  /* ---------- dashboard ---------- */
  let calMonth = null;
  AF.pages.dashboard = {
    title: 'Dashboard',
    async render(view) {
      const d = AF.state.data;
      if (!d.accounts.length) return onboarding(view);
      const x = AF.derive();
      const s = x.summary, ccy = x.ccy;
      AF.setTop({ title: 'Dashboard', sub: `${esc(AFStats.PERIODS[x.f.period])} · ${esc(x.accounts.length === 1 ? x.accounts[0].name : 'All accounts')} · ${esc(ccy)}`, actions: AF.addTradeBtn() });
      const fb = AF.filterBar(() => AF.pages.dashboard.render(view));
      const startBal = x.curve[0] ? x.curve[0].balance : 0;
      const ret = startBal > 0 ? s.netPnl / startBal : null;
      const days = AFStats.byDay(x.closed, x.tz);
      const months = AFStats.byMonth(x.closed, x.tz);
      const syms = AFStats.bySymbol(x.closed);
      const recent = [...x.all].sort((a, b) => (b.closed || b.opened) - (a.closed || a.opened)).slice(0, 8);
      const elems = [['liquidity_sweep', 'Liquidity sweep'], ['pullback', 'Pullback'], ['order_block', 'Order block'], ['fair_value_gap', 'Fair value gap'], ['m5_confirmation', 'M5 confirmation']];
      const recorded = s.planFollowed + s.planBroken;
      const followed = x.closed.filter((t) => t.followed_plan === true), broken = x.closed.filter((t) => t.followed_plan === false);
      view.innerHTML = `${fb.html}
        ${x.open.length ? AF.notice('warn', `You have <b>${x.open.length}</b> open trade${x.open.length > 1 ? 's' : ''}. Floating P/L (entered by you): <b class="${AF.tone(x.floating)}">${money(x.floating, ccy, { sign: true })}</b> — not counted as realised profit until closed.`, 'clock') + '<div style="height:14px"></div>' : ''}
        <div class="kpis">
          ${AF.kpi('Current account balance', money(x.balance, ccy), 'Realised · all time', 'accent big', 'Starting balance + deposits − withdrawals + net P/L of every closed trade.')}
          ${AF.kpi('Equity', money(x.equity, ccy), x.open.length ? `incl. ${money(x.floating, ccy, { sign: true })} floating` : 'No open trades', 'big', 'Balance plus the floating P/L you entered on open trades.')}
          ${AF.kpi('Realised P/L', `<span class="${AF.tone(s.netPnl)}">${money(s.netPnl, ccy, { sign: true })}</span>`, ret !== null ? `${pct(ret, 2, true)} of opening balance` : 'Net of costs', 'big', 'Net of commission and swap, closed trades in this period.')}
          ${AF.kpi('Win rate', pct(s.winRate), `${s.wins}W · ${s.losses}L · ${s.breakeven}BE`, 'big', 'Winning trades ÷ all closed trades (breakeven trades included in the total).')}
        </div>
        <div class="kpis" style="margin-top:12px">
          ${AF.kpi('Total trades', String(s.trades), x.open.length ? `+ ${x.open.length} open` : 'Closed in period')}
          ${AF.kpi('Winning trades', `<span class="pos">${s.wins}</span>`)}
          ${AF.kpi('Losing trades', `<span class="neg">${s.losses}</span>`)}
          ${AF.kpi('Breakeven trades', String(s.breakeven))}
          ${AF.kpi('Average win', `<span class="pos">${money(s.avgWin, ccy)}</span>`)}
          ${AF.kpi('Average loss', `<span class="neg">${money(s.avgLoss, ccy)}</span>`)}
          ${AF.kpi('Profit factor', AF.pf(s.profitFactor), 'Gross profit ÷ gross loss', '', 'Above 1 means the period made money after costs.')}
          ${AF.kpi('Average risk-to-reward', s.avgPlannedRR !== null ? `1 : ${n(s.avgPlannedRR)}` : '—', s.rrTrades ? `Planned, ${s.rrTrades} trades with SL & TP` : 'Needs stop-loss and take-profit', '', 'Distance to take-profit ÷ distance to stop-loss at entry.')}
          ${AF.kpi('Maximum drawdown', `<span class="${x.dd.maxAbs > 0 ? 'neg' : ''}">${money(-x.dd.maxAbs, ccy)}</span>`, pct(x.dd.maxPct, 2) + ' from peak', '', 'Largest fall from a balance peak within this period. Deposits and withdrawals are not counted as gains or losses.')}
          ${AF.kpi('Fees & commissions', money(s.fees, ccy), `Commission ${money(s.commission, ccy)} · swap ${money(s.swap, ccy, { sign: true })}`)}
        </div>
        <div class="grid g-wide" style="margin-top:16px">
          <div class="card"><header><div><h3>Equity curve</h3><div class="sub">Account balance after each closed trade, deposit and withdrawal</div></div></header><div id="cEq"></div></div>
          <div class="card"><header><div><h3>By instrument</h3><div class="sub">Net P/L in this period</div></div></header><div id="cSym"></div>
            <div class="sep"></div><div class="list">${syms.map((g) => `<div class="li"><div class="grow"><b>${esc(g.key)}</b><small>${g.trades} trade${g.trades === 1 ? '' : 's'} · win rate ${pct(g.winRate)} · PF ${AF.pf(g.profitFactor)}</small></div><b class="${AF.tone(g.netPnl)}">${money(g.netPnl, ccy, { sign: true })}</b></div>`).join('') || '<p class="muted small">No closed trades in this period.</p>'}</div></div>
        </div>
        <div class="grid g2" style="margin-top:16px">
          <div class="card"><header><div><h3>Daily performance</h3><div class="sub">Net P/L per trading day</div></div></header><div id="cDay"></div></div>
          <div class="card"><header><div><h3>Monthly performance</h3><div class="sub">Net P/L per month</div></div></header><div id="cMon"></div></div>
        </div>
        <div class="grid g-wide" style="margin-top:16px">
          <div class="card"><header><div><h3>Recent trades</h3></div><a class="btn sm" href="#journal">View journal ${icon('right')}</a></header>
            ${recent.length ? AF.tradeTable(recent) : AF.empty('journal', 'No trades yet', 'Record your first trade to start building your statistics.', `<a class="btn pri" href="#journal/new">${icon('plus')}Add trade</a>`)}</div>
          <div class="card"><header><div><h3>Trading calendar</h3><div class="sub" id="calTitle"></div></div><div class="row nowrap"><button class="btn sm icon" id="calPrev" aria-label="Previous month">${icon('left')}</button><button class="btn sm icon" id="calNext" aria-label="Next month">${icon('right')}</button></div></header><div id="cal"></div></div>
        </div>
        <div class="grid g2" style="margin-top:16px">
          <div class="card"><header><div><h3>Strategy compliance</h3><div class="sub">Did your trades follow your trading plan?</div></div><a class="btn sm" href="#plan">Trading plan</a></header>
            ${s.trades ? `<div class="meter"><span>Followed the plan</span><b>${recorded ? pct(s.planFollowed / recorded, 0) : '—'}</b></div><div class="progress gold"><i style="width:${recorded ? s.planFollowed / recorded * 100 : 0}%"></i></div>
            <div class="grid g2" style="margin-top:16px;gap:10px">
              ${AF.kpi('Followed plan', `${s.planFollowed} trades`, `<span class="${AF.tone(AFStats.sum(followed.map((t) => t.net_pnl)))}">${money(AFStats.sum(followed.map((t) => t.net_pnl)), ccy, { sign: true })}</span> · win rate ${pct(followed.length ? followed.filter((t) => t.outcome === 'win').length / followed.length : null)}`)}
              ${AF.kpi('Broke plan', `${s.planBroken} trades`, `<span class="${AF.tone(AFStats.sum(broken.map((t) => t.net_pnl)))}">${money(AFStats.sum(broken.map((t) => t.net_pnl)), ccy, { sign: true })}</span> · win rate ${pct(broken.length ? broken.filter((t) => t.outcome === 'win').length / broken.length : null)}`)}
            </div>${s.planUnknown ? `<p class="tiny faint" style="margin-top:10px">${s.planUnknown} trade(s) have no plan answer recorded.</p>` : ''}` : '<p class="muted small">Compliance appears once you have closed trades in this period.</p>'}</div>
          <div class="card"><header><div><h3>Setup checklist usage</h3><div class="sub">How often each H1 → M15 → M5 element was present, and the results</div></div></header>
            ${s.trades ? `<div class="tbl-wrap"><table><thead><tr><th>Element</th><th class="n">Present</th><th class="n">Win rate with</th><th class="n">Net with</th></tr></thead><tbody>${elems.map(([k, l]) => { const w = x.closed.filter((t) => t[k]); const ws = AFStats.summarize(w); return `<tr><td>${l}</td><td class="n">${pct(w.length / s.trades, 0)}</td><td class="n">${pct(ws.winRate)}</td><td class="n ${AF.tone(ws.netPnl)}">${w.length ? money(ws.netPnl, ccy, { sign: true }) : '—'}</td></tr>`; }).join('')}</tbody></table></div>` : '<p class="muted small">Record the setup details on each trade to see which elements matter for you.</p>'}</div>
        </div>`;
      fb.bind(view);
      AFCharts.line(view.querySelector('#cEq'), { height: 280, series: [{ points: AF.equityPoints(x.curve), area: true, color: AFCharts.C.purple }], yFmt: (v) => money(v, ccy, { dp: 0 }), empty: 'Your equity curve appears after your first closed trade.', minPoints: 2, label: 'Equity curve' });
      AFCharts.hbars(view.querySelector('#cSym'), { items: syms.map((g) => ({ label: g.key, value: g.netPnl })), fmt: (v) => money(v, ccy, { sign: true }) });
      AFCharts.bars(view.querySelector('#cDay'), { items: days.slice(-60).map((g) => ({ label: AF.plainDate(g.key).replace(/ \d{4}$/, ''), value: g.netPnl, tip: `<b class="${AF.tone(g.netPnl)}">${money(g.netPnl, ccy, { sign: true })}</b>${AF.plainDate(g.key)} · ${g.trades} trade(s)` })), yFmt: (v) => money(v, ccy, { dp: 0 }), height: 220 });
      AFCharts.bars(view.querySelector('#cMon'), { items: months.map((g) => ({ label: new Date(g.key + '-15T00:00:00Z').toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' }), value: g.netPnl, tip: `<b class="${AF.tone(g.netPnl)}">${money(g.netPnl, ccy, { sign: true })}</b>${g.trades} trades · win rate ${pct(g.winRate)}` })), yFmt: (v) => money(v, ccy, { dp: 0 }), height: 220 });
      // calendar
      const allDays = new Map(AFStats.byDay(x.all, x.tz).map((g) => [g.key, g]));
      const today = AF.ymd();
      if (!calMonth) calMonth = today.slice(0, 7);
      const drawCal = () => {
        const [y, m] = calMonth.split('-').map(Number);
        const first = new Date(Date.UTC(y, m - 1, 1)), daysIn = new Date(Date.UTC(y, m, 0)).getUTCDate(), lead = (first.getUTCDay() + 6) % 7;
        let html = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((w) => `<div class="dow">${w}</div>`).join('');
        for (let i = 0; i < lead; i++) html += '<div class="d out"></div>';
        let mt = 0, mn = 0;
        for (let dd = 1; dd <= daysIn; dd++) {
          const k = `${calMonth}-${String(dd).padStart(2, '0')}`, g = allDays.get(k);
          if (g) { mt += g.trades; mn += g.netPnl; }
          html += `<div class="d ${g ? (g.netPnl > 0 ? 'p has' : g.netPnl < 0 ? 'n has' : 'z has') : ''} ${k === today ? 'today' : ''}" ${g ? `data-day="${k}" title="${g.trades} trade(s) · ${money(g.netPnl, ccy, { sign: true })}"` : ''}><span>${dd}</span>${g ? `<b>${(g.netPnl > 0 ? '+' : g.netPnl < 0 ? '−' : '') + Math.round(Math.abs(g.netPnl)).toLocaleString('en-US')}</b>` : ''}</div>`;
        }
        view.querySelector('#cal').innerHTML = `<div class="cal">${html}</div>`;
        view.querySelector('#calTitle').innerHTML = `${new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })} · ${mt} trade(s) · <span class="${AF.tone(mn)}">${money(mn, ccy, { sign: true })}</span>`;
        view.querySelectorAll('[data-day]').forEach((c) => (c.onclick = () => { AF.journalFilters = { period: 'custom', from: c.dataset.day, to: c.dataset.day }; location.hash = 'journal'; }));
      };
      const shift = (k) => { const [y, m] = calMonth.split('-').map(Number); const t = new Date(Date.UTC(y, m - 1 + k, 1)); calMonth = `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, '0')}`; drawCal(); };
      view.querySelector('#calPrev').onclick = () => shift(-1); view.querySelector('#calNext').onclick = () => shift(1);
      drawCal();
    },
  };

  /* ---------- analytics ---------- */
  let anTab = 'all';
  AF.statsTable = (s, dd, ccy) => {
    const rows = [
      ['Closed trades', s.trades], ['Win rate', pct(s.winRate)], ['Loss rate', pct(s.lossRate)], ['Breakeven trades', s.breakeven],
      ['Net realised P/L', `<span class="${AF.tone(s.netPnl)}">${money(s.netPnl, ccy, { sign: true })}</span>`], ['Gross profit', money(s.grossProfit, ccy)], ['Gross loss', money(-s.grossLoss, ccy)],
      ['Profit factor', AF.pf(s.profitFactor)], ['Expectancy per trade', `<span class="${AF.tone(s.expectancy)}">${money(s.expectancy, ccy, { sign: true })}</span>`], ['Expectancy in R', s.expectancyR !== null ? `${n(s.expectancyR)} R <span class="faint tiny">(${s.rTrades} trades with risk)</span>` : '—'],
      ['Average planned R:R', s.avgPlannedRR !== null ? `1 : ${n(s.avgPlannedRR)}` : '—'], ['Average win', money(s.avgWin, ccy)], ['Average loss', money(s.avgLoss, ccy)],
      ['Largest win', money(s.largestWin, ccy)], ['Largest loss', money(s.largestLoss, ccy)], ['Most wins in a row', s.maxConsecutiveWins], ['Most losses in a row', s.maxConsecutiveLosses],
      ['Current streak', s.currentStreak.n ? `${s.currentStreak.n} ${s.currentStreak.kind === 'win' ? 'win' : 'loss'}${s.currentStreak.n > 1 ? (s.currentStreak.kind === 'win' ? 's' : 'es') : ''}` : '—'],
      ['Maximum drawdown', dd ? `${money(-dd.maxAbs, ccy)} (${pct(dd.maxPct, 2)})` : '—'], ['Average risk per trade', s.avgRiskPct !== null ? `${n(s.avgRiskPct)}%` : '—'],
      ['Average time in trade', s.avgHoldMinutes !== null ? (s.avgHoldMinutes >= 1440 ? `${n(s.avgHoldMinutes / 1440, 1)} days` : s.avgHoldMinutes >= 60 ? `${n(s.avgHoldMinutes / 60, 1)} hours` : `${Math.round(s.avgHoldMinutes)} min`) : '—'],
      ['Commission paid', money(s.commission, ccy)], ['Net swap', money(s.swap, ccy, { sign: true })],
    ];
    return `<div class="tbl-wrap"><table><tbody>${rows.map(([k, v]) => `<tr><td class="muted">${k}</td><td class="n b">${v}</td></tr>`).join('')}</tbody></table></div>`;
  };
  AF.pages.analytics = {
    title: 'Analytics',
    async render(view) {
      const d = AF.state.data;
      if (!d.accounts.length) return onboarding(view);
      const x = AF.derive();
      const ccy = x.ccy;
      const symbols = [...new Set(['EURUSD', 'XAUUSD', 'BTCUSD', ...d.instruments.filter((i) => i.is_active).map((i) => i.symbol), ...x.all.map((t) => t.symbol)])];
      if (anTab !== 'all' && anTab !== 'compare' && !symbols.includes(anTab)) anTab = 'all';
      AF.setTop({ title: 'Analytics', sub: `${esc(AFStats.PERIODS[x.f.period])} · realised P/L from closed trades`, actions: AF.addTradeBtn() });
      const fb = AF.filterBar(() => AF.pages.analytics.render(view));
      const tabs = `<div class="tabs">${[['all', 'All instruments'], ...symbols.map((s) => [s, s]), ['compare', 'Compare']].map(([k, l]) => `<button data-tab-an="${k}" class="${anTab === k ? 'on' : ''}">${esc(l)}</button>`).join('')}</div>`;
      if (anTab === 'compare') {
        const cols = symbols.map((sym) => ({ sym, s: AFStats.summarize(x.closed.filter((t) => t.symbol === sym)) })).filter((c) => c.s.trades || ['EURUSD', 'XAUUSD', 'BTCUSD'].includes(c.sym));
        const row = (label, fn) => `<tr><td>${label}</td>${cols.map((c) => `<td>${fn(c.s)}</td>`).join('')}</tr>`;
        view.innerHTML = `${fb.html}${tabs}<div class="card"><header><div><h3>Instrument comparison</h3><div class="sub">Same period, same rules — side by side</div></div></header>
          <div class="tbl-wrap"><table class="cmp"><thead><tr><th>Metric</th>${cols.map((c) => `<th>${esc(c.sym)}</th>`).join('')}</tr></thead><tbody>
          ${row('Closed trades', (s) => s.trades)}${row('Win rate', (s) => pct(s.winRate))}${row('Net P/L', (s) => `<span class="${AF.tone(s.netPnl)}">${money(s.netPnl, ccy, { sign: true })}</span>`)}
          ${row('Profit factor', (s) => AF.pf(s.profitFactor))}${row('Expectancy', (s) => money(s.expectancy, ccy))}${row('Expectancy (R)', (s) => (s.expectancyR !== null ? n(s.expectancyR) : '—'))}
          ${row('Avg planned R:R', (s) => (s.avgPlannedRR !== null ? '1 : ' + n(s.avgPlannedRR) : '—'))}${row('Average win', (s) => money(s.avgWin, ccy))}${row('Average loss', (s) => money(s.avgLoss, ccy))}
          ${row('Largest win', (s) => money(s.largestWin, ccy))}${row('Largest loss', (s) => money(s.largestLoss, ccy))}${row('Most losses in a row', (s) => s.maxConsecutiveLosses)}
          ${row('Followed plan', (s) => (s.trades ? `${s.planFollowed}/${s.trades}` : '—'))}${row('Fees', (s) => money(s.fees, ccy))}</tbody></table></div></div>
          <div class="grid g2" style="margin-top:16px"><div class="card"><header><h3>Net P/L by instrument</h3></header><div id="cmpNet"></div></div><div class="card"><header><h3>Win rate by instrument</h3></header><div id="cmpWr"></div></div></div>`;
        fb.bind(view); bindTabs(view);
        AFCharts.hbars(view.querySelector('#cmpNet'), { items: cols.map((c) => ({ label: c.sym, value: c.s.netPnl, sub: `${c.s.trades} trades` })), fmt: (v) => money(v, ccy, { sign: true }) });
        AFCharts.hbars(view.querySelector('#cmpWr'), { items: cols.map((c) => ({ label: c.sym, value: (c.s.winRate || 0) * 100 })), fmt: (v) => v.toFixed(1) + '%', mono: true });
        return;
      }
      const closed = anTab === 'all' ? x.closed : x.closed.filter((t) => t.symbol === anTab);
      const s = AFStats.summarize(closed);
      // Equity progression for the selection: cumulative net P/L, trade by trade.
      let cum = 0;
      const prog = [{ y: 0, label: 'Start', tip: '<b>Start of period</b>' }, ...closed.map((t) => { cum += t.net_pnl; return { y: Math.round(cum * 100) / 100, label: AF.dateShort(t.closed), tip: `<b>${money(cum, ccy, { sign: true })}</b>${esc(t.symbol)} ${t.direction} · <span class="${AF.tone(t.net_pnl)}">${money(t.net_pnl, ccy, { sign: true })}</span><br><span class="muted">${AF.dt(t.closed)}</span>` }; })];
      let peak = 0, cc = 0, mdd = 0; for (const t of closed) { cc += t.net_pnl; peak = Math.max(peak, cc); mdd = Math.max(mdd, peak - cc); }
      const dist = AFStats.distribution(closed);
      const mret = AFStats.monthlyReturns(anTab === 'all' ? x.all : x.all.filter((t) => t.symbol === anTab), x.accounts, x.flows, x.tz).filter((m) => (!x.range.from || m.key >= AFStats.monthKey(x.range.from, x.tz)) && (!x.range.to || m.key <= AFStats.monthKey(new Date(x.range.to.getTime() - 1), x.tz)));
      const sess = AFStats.bySession(closed);
      const plan = d.plan || {};
      const riskPts = closed.filter((t) => t.risk_percent !== null).map((t) => ({ y: t.risk_percent, label: AF.dateShort(t.opened), tip: `<b>${n(t.risk_percent)}% risked</b>${esc(t.symbol)} · ${AF.dt(t.opened)}` }));
      const elems = [['liquidity_sweep', 'Liquidity sweep'], ['pullback', 'Pullback'], ['order_block', 'Order block'], ['fair_value_gap', 'Fair value gap'], ['m5_confirmation', 'M5 confirmation']];
      view.innerHTML = `${fb.html}${tabs}
        <div class="kpis">${AF.kpi('Net realised P/L', `<span class="${AF.tone(s.netPnl)}">${money(s.netPnl, ccy, { sign: true })}</span>`, `${s.trades} closed trades`, 'accent')}${AF.kpi('Win rate', pct(s.winRate), `Loss rate ${pct(s.lossRate)}`)}
          ${AF.kpi('Profit factor', AF.pf(s.profitFactor))}${AF.kpi('Expectancy', money(s.expectancy, ccy, { sign: true }), s.expectancyR !== null ? `${n(s.expectancyR)} R per trade` : 'per trade')}
          ${AF.kpi('Avg risk-to-reward', s.avgPlannedRR !== null ? '1 : ' + n(s.avgPlannedRR) : '—')}${AF.kpi('Max drawdown', money(-mdd, ccy), 'On cumulative P/L')}</div>
        ${anTab !== 'all' && d.instrumentBy[anTab] ? `<div style="margin-top:12px">${AF.notice('info', `<b>${esc(anTab)}</b> contract: ${n(Number(d.instrumentBy[anTab].contract_size), 0)} per lot · tick ${esc(Number(d.instrumentBy[anTab].tick_size))} · pip ${esc(Number(d.instrumentBy[anTab].pip_size))}. ${esc(d.instrumentBy[anTab].notes || '')}`)}</div>` : ''}
        <div class="grid g-wide align-start" style="margin-top:16px">
          <div class="card"><header><div><h3>Equity progression</h3><div class="sub">Cumulative net P/L, trade by trade</div></div></header><div id="aEq"></div></div>
          <div class="card"><header><h3>All statistics</h3></header>${AF.statsTable(s, { maxAbs: mdd, maxPct: x.curve[0] && x.curve[0].balance > 0 ? mdd / (x.curve[0].balance + Math.max(0, peak)) : null }, ccy)}</div>
        </div>
        <div class="grid g2" style="margin-top:16px">
          <div class="card"><header><div><h3>Profit and loss per trade</h3><div class="sub">Net result of each closed trade</div></div></header><div id="aPl"></div></div>
          <div class="card"><header><div><h3>Win / loss distribution</h3><div class="sub">${dist.unit === 'R' ? 'Results in multiples of risk (R)' : 'Results in money (record risk to see R)'}</div></div></header><div id="aDist"></div></div>
          <div class="card"><header><div><h3>Monthly returns</h3><div class="sub">Net P/L ÷ balance at the start of each month</div></div></header><div id="aMon"></div></div>
          <div class="card"><header><div><h3>Risk exposure</h3><div class="sub">Risk per trade as % of balance${plan.risk_per_trade ? ` · plan limit ${n(plan.risk_per_trade)}%` : ''}</div></div></header><div id="aRisk"></div></div>
          <div class="card"><header><div><h3>Performance by trading session</h3><div class="sub">Session of entry (UTC windows, editable per trade)</div></div></header><div id="aSess"></div>${AF.groupTable(sess, 'Session', (g) => AFStats.SESSIONS[g.key] || g.key)}</div>
          <div class="card"><header><div><h3>By weekday</h3><div class="sub">Day the trade was opened</div></div></header><div id="aWd"></div>${AF.groupTable(AFStats.byWeekday(closed, x.tz), 'Day', (g) => ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][g.key])}</div>
          <div class="card"><header><h3>By strategy</h3></header>${AF.groupTable(AFStats.byStrategy(closed, d.strategyNames), 'Strategy')}</div>
          <div class="card"><header><h3>By direction</h3></header>${AF.groupTable(AFStats.byDirection(closed), 'Direction', (g) => AF.cap(g.key))}
            <div class="sep"></div><h4 style="margin-bottom:8px">Setup elements</h4><div class="tbl-wrap"><table><thead><tr><th>When present</th><th class="n">Trades</th><th class="n">Win rate</th><th class="n">Net</th></tr></thead><tbody>${elems.map(([k, l]) => { const w = AFStats.summarize(closed.filter((t) => t[k])); return `<tr><td>${l}</td><td class="n">${w.trades}</td><td class="n">${pct(w.winRate)}</td><td class="n ${AF.tone(w.netPnl)}">${w.trades ? money(w.netPnl, ccy, { sign: true }) : '—'}</td></tr>`; }).join('')}</tbody></table></div></div>
        </div>`;
      fb.bind(view); bindTabs(view);
      const fmt0 = (v) => money(v, ccy, { dp: 0 });
      AFCharts.line(view.querySelector('#aEq'), { height: 300, zero: true, series: [{ points: prog, area: true, color: AFCharts.C.violet }], yFmt: fmt0, minPoints: 2, empty: 'Appears after your first closed trade in this period.' });
      AFCharts.bars(view.querySelector('#aPl'), { items: closed.map((t, i) => ({ label: String(i + 1), value: t.net_pnl, tip: `<b class="${AF.tone(t.net_pnl)}">${money(t.net_pnl, ccy, { sign: true })}</b>#${i + 1} ${esc(t.symbol)} ${t.direction} · ${AF.dt(t.closed)}${t.r !== null ? ` · ${n(t.r)}R` : ''}` })), yFmt: fmt0 });
      AFCharts.bars(view.querySelector('#aDist'), { items: dist.labels.map((l, i) => ({ label: dist.unit === 'R' ? l.replace(' to ', '…').replace(/R$/, '') : l, value: dist.counts[i], color: dist.mids[i] < 0 ? AFCharts.C.red : AFCharts.C.green, tip: `<b>${dist.counts[i]} trade(s)</b>${esc(l)}` })), yFmt: (v) => String(Math.round(v)), int: true });
      AFCharts.bars(view.querySelector('#aMon'), { items: mret.map((m) => ({ label: new Date(m.key + '-15T00:00:00Z').toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' }), value: m.pct !== null ? m.pct * 100 : 0, tip: `<b class="${AF.tone(m.net)}">${m.pct !== null ? pct(m.pct, 2, true) : '—'}</b>${money(m.net, ccy, { sign: true })} on ${money(m.openBalance, ccy)}` })), yFmt: (v) => v.toFixed(1) + '%' });
      const riskSeries = [{ points: riskPts, color: AFCharts.C.gold }];
      if (plan.risk_per_trade && riskPts.length) riskSeries.push({ points: riskPts.map((p) => ({ ...p, y: Number(plan.risk_per_trade) })), color: AFCharts.C.red, dash: true, dots: false, width: 1.4 });
      AFCharts.line(view.querySelector('#aRisk'), { height: 220, zero: true, series: riskSeries, yFmt: (v) => n(v, 1) + '%', empty: 'Record a stop-loss (or risk amount) on your trades to see risk exposure.' });
      AFCharts.bars(view.querySelector('#aSess'), { items: sess.map((g) => ({ label: (AFStats.SESSIONS[g.key] || g.key).replace('London–New York overlap', 'LDN–NY').replace('Late / rollover', 'Late'), value: g.netPnl })), yFmt: fmt0, height: 180 });
      AFCharts.bars(view.querySelector('#aWd'), { items: AFStats.byWeekday(closed, x.tz).map((g) => ({ label: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][g.key], value: g.netPnl })), yFmt: fmt0, height: 180 });
    },
  };
  function bindTabs(view) { view.querySelectorAll('[data-tab-an]').forEach((b) => (b.onclick = () => { anTab = b.dataset.tabAn; AF.pages.analytics.render(view); })); }

  /* ---------- performance ---------- */
  let perfMode = 'monthly';
  AF.pages.performance = {
    title: 'Performance',
    async render(view) {
      const d = AF.state.data;
      if (!d.accounts.length) return onboarding(view);
      const x = AF.derive();
      const ccy = x.ccy;
      AF.setTop({ title: 'Performance', sub: 'Returns over time, drawdown and consistency', actions: AF.addTradeBtn() });
      const fb = AF.filterBar(() => AF.pages.performance.render(view));
      const days = AFStats.byDay(x.closed, x.tz), weeks = AFStats.byWeek(x.closed, x.tz), months = AFStats.byMonth(x.closed, x.tz);
      const best = (arr) => (arr.length ? arr.reduce((a, b) => (b.netPnl > a.netPnl ? b : a)) : null);
      const worst = (arr) => (arr.length ? arr.reduce((a, b) => (b.netPnl < a.netPnl ? b : a)) : null);
      const green = days.filter((g) => g.netPnl > 0).length;
      const invested = x.accounts.reduce((s, a) => s + Number(a.starting_balance), 0) + x.flows.reduce((s, f) => s + (f.kind === 'deposit' ? 1 : 0) * Number(f.amount), 0);
      const allNet = x.all.filter((t) => t.status === 'closed').reduce((s, t) => s + t.net_pnl, 0);
      const mr = AFStats.monthlyReturns(x.all, x.accounts, x.flows, x.tz);
      const years = [...new Set(mr.map((m) => m.key.slice(0, 4)))].sort().reverse();
      const label = { daily: (k) => AF.plainDate(k), weekly: (k) => 'Week of ' + AF.plainDate(k), monthly: (k) => new Date(k + '-15T00:00:00Z').toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }) };
      const list = { daily: days, weekly: weeks, monthly: months }[perfMode];
      view.innerHTML = `${fb.html}
        <div class="kpis">
          ${AF.kpi('Total trading return', `<span class="${AF.tone(allNet)}">${invested > 0 ? pct(allNet / invested, 2, true) : '—'}</span>`, `${money(allNet, ccy, { sign: true })} on ${money(invested, ccy)} funded · all time`, 'accent', 'Net realised P/L ÷ (starting balances + deposits).')}
          ${AF.kpi('Period P/L', `<span class="${AF.tone(x.summary.netPnl)}">${money(x.summary.netPnl, ccy, { sign: true })}</span>`, AFStats.PERIODS[x.f.period])}
          ${AF.kpi('Profitable days', days.length ? `${green} of ${days.length}` : '—', days.length ? pct(green / days.length, 0) + ' green days' : '')}
          ${AF.kpi('Average day', days.length ? money(AFStats.mean(days.map((g) => g.netPnl)), ccy, { sign: true }) : '—', 'Days with closed trades')}
          ${AF.kpi('Best day', best(days) ? `<span class="${AF.tone(best(days).netPnl)}">${money(best(days).netPnl, ccy, { sign: true })}</span>` : '—', best(days) ? AF.plainDate(best(days).key) : '')}
          ${AF.kpi('Worst day', worst(days) ? `<span class="${AF.tone(worst(days).netPnl)}">${money(worst(days).netPnl, ccy, { sign: true })}</span>` : '—', worst(days) ? AF.plainDate(worst(days).key) : '')}
          ${AF.kpi('Best month', best(months) ? `<span class="${AF.tone(best(months).netPnl)}">${money(best(months).netPnl, ccy, { sign: true })}</span>` : '—', best(months) ? label.monthly(best(months).key) : '')}
          ${AF.kpi('Current drawdown', money(-x.ddAll.current, ccy), pct(x.ddAll.currentPct, 2) + ' below peak · all time')}
        </div>
        <div class="grid g2" style="margin-top:16px">
          <div class="card"><header><div><h3>Balance</h3><div class="sub">Closed trades, deposits and withdrawals</div></div></header><div id="pEq"></div></div>
          <div class="card"><header><div><h3>Drawdown</h3><div class="sub">How far the balance sat below its previous peak · max ${pct(x.dd.maxPct, 2)}</div></div></header><div id="pDd"></div></div>
        </div>
        <div class="card" style="margin-top:16px"><header><div><h3>Returns by period</h3></div><div class="seg">${['daily', 'weekly', 'monthly'].map((m) => `<button data-pm="${m}" class="${perfMode === m ? 'on' : ''}">${AF.cap(m)}</button>`).join('')}</div></header>
          <div id="pBars"></div>
          <div class="tbl-wrap" style="margin-top:12px"><table><thead><tr><th>Period</th><th class="n">Trades</th><th class="n">Win rate</th><th class="n">Net P/L</th><th class="n hide-m">Profit factor</th><th class="n hide-m">Largest loss</th></tr></thead><tbody>
          ${[...list].reverse().map((g) => `<tr><td>${esc(label[perfMode](g.key))}</td><td class="n">${g.trades}</td><td class="n">${pct(g.winRate)}</td><td class="n ${AF.tone(g.netPnl)}">${money(g.netPnl, ccy, { sign: true })}</td><td class="n hide-m">${AF.pf(g.profitFactor)}</td><td class="n hide-m">${money(g.largestLoss, ccy)}</td></tr>`).join('') || '<tr><td colspan="6" class="muted">No closed trades in this period.</td></tr>'}</tbody></table></div></div>
        <div class="card" style="margin-top:16px"><header><div><h3>Monthly returns</h3><div class="sub">Simple return on each month's opening balance · all time</div></div></header>
          ${years.length ? `<div class="tbl-wrap"><table><thead><tr><th>Year</th>${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((m) => `<th class="n">${m}</th>`).join('')}<th class="n">Year P/L</th></tr></thead><tbody>
          ${years.map((y) => { const row = mr.filter((m) => m.key.startsWith(y)); return `<tr><td><b>${y}</b></td>${Array.from({ length: 12 }, (_, i) => { const m = row.find((r) => r.key === `${y}-${String(i + 1).padStart(2, '0')}`); return `<td class="n ${m ? AF.tone(m.net) : 'faint'}" title="${m ? esc(money(m.net, ccy, { sign: true }) + ' · ' + m.trades + ' trades') : ''}">${m ? (m.pct !== null ? pct(m.pct, 1, true) : money(m.net, ccy, { dp: 0 })) : '·'}</td>`; }).join('')}<td class="n b ${AF.tone(AFStats.sum(row.map((r) => r.net)))}">${money(AFStats.sum(row.map((r) => r.net)), ccy, { sign: true })}</td></tr>`; }).join('')}</tbody></table></div>` : '<p class="muted small">Monthly returns appear after your first closed trade.</p>'}</div>`;
      fb.bind(view);
      view.querySelectorAll('[data-pm]').forEach((b) => (b.onclick = () => { perfMode = b.dataset.pm; AF.pages.performance.render(view); }));
      AFCharts.line(view.querySelector('#pEq'), { height: 250, series: [{ points: AF.equityPoints(x.curve), area: true }], yFmt: (v) => money(v, ccy, { dp: 0 }), minPoints: 2, empty: 'Appears after your first closed trade.' });
      AFCharts.line(view.querySelector('#pDd'), { height: 250, zero: true, series: [{ points: x.dd.under.map((p) => ({ y: p.pct * 100, label: AF.dateShort(p.t), tip: `<b class="neg">${n(p.pct * 100)}%</b>${money(p.dd, ccy)} below peak<br><span class="muted">${AF.dt(p.t)}</span>` })), area: true, color: AFCharts.C.red }], yFmt: (v) => n(v, 1) + '%', minPoints: 2, empty: 'Appears after your first closed trade.' });
      AFCharts.bars(view.querySelector('#pBars'), { items: list.slice(-40).map((g) => ({ label: perfMode === 'monthly' ? new Date(g.key + '-15T00:00:00Z').toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' }) : AF.plainDate(g.key).replace(/ \d{4}$/, ''), value: g.netPnl, tip: `<b class="${AF.tone(g.netPnl)}">${money(g.netPnl, ccy, { sign: true })}</b>${esc(label[perfMode](g.key))} · ${g.trades} trades` })), yFmt: (v) => money(v, ccy, { dp: 0 }), height: 220 });
    },
  };
})();
