/* Reports, Resources, Settings and Profile. */
'use strict';
(function () {
  const { esc, money, pct, n, icon } = AF;

  /* =================== REPORTS =================== */
  const KINDS = [['daily', 'Daily trading report', 'One day: every trade, results by instrument and session, your daily review.'], ['weekly', 'Weekly trading report', 'Monday to Sunday: results by day, instrument, session and strategy.'],
    ['monthly', 'Monthly trading report', 'A full month: performance summary, daily results, compliance and all trades.'], ['instrument', 'Instrument report', 'One market — EURUSD, XAUUSD, BTCUSD or another — over a period.'],
    ['strategy', 'Strategy report', 'How one strategy performed, by instrument, session and direction.'], ['psychology', 'Psychology report', 'Emotions vs results, plan compliance, revenge-trading and overtrading checks.'],
    ['risk', 'Risk report', 'Risk per trade, rule breaks, drawdown, limits and open exposure.']];
  let repKind = 'weekly', current = null;
  AF.renderReport = (rep) => `<div class="card goldline"><div class="row between"><div><div class="tiny gold" style="letter-spacing:.14em;text-transform:uppercase;font-weight:600">AF Trading Journal</div><h2 style="margin-top:4px">${esc(rep.title)}</h2><div class="muted small">${esc(rep.subtitle)}</div></div>
      ${current && current.id ? `<div class="row nowrap"><a class="btn" href="/api/reports/${current.id}.pdf">${icon('download')}PDF</a><a class="btn" href="/api/reports/${current.id}.csv">${icon('download')}CSV</a></div>` : ''}</div>
      <div class="kv" style="margin-top:14px">${(rep.meta || []).map(([k, v]) => `<div><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('')}</div></div>
    ${rep.sections.map((s) => `<div class="card" style="margin-top:14px"><h3 style="margin-bottom:12px">${esc(s.heading)}</h3>
      ${s.text ? `<div class="prose">${esc(s.text)}</div>` : ''}
      ${s.kv ? `<div class="kv">${s.kv.map(([k, v, tone]) => `<div><span>${esc(k)}</span><b class="${tone || ''}">${esc(v)}</b></div>`).join('')}</div>` : ''}
      ${s.table ? `<div class="tbl-wrap"><table><thead><tr>${s.table.head.map((h, i) => `<th class="${i && (s.table.align || [])[i] !== 'left' ? 'n' : ''}">${esc(h)}</th>`).join('')}</tr></thead><tbody>${s.table.rows.length ? s.table.rows.map((r) => `<tr>${r.map((c, i) => `<td class="${i && (s.table.align || [])[i] !== 'left' ? 'n' : ''} ${c && typeof c === 'object' ? c.tone || '' : ''}">${esc(c && typeof c === 'object' ? c.v : c)}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${s.table.head.length}" class="muted">No data for this period.</td></tr>`}</tbody></table></div>` : ''}</div>`).join('')}
    <p class="tiny faint" style="margin-top:12px">${esc(rep.note || '')}</p>`;
  AF.pages.reports = {
    title: 'Reports',
    async render(view, args) {
      const d = AF.state.data;
      AF.setTop({ title: 'Reports', sub: 'Generate, review and download your trading reports' });
      if (!d.accounts.length) { view.innerHTML = `<div class="card">${AF.empty('reports', 'Add a trading account first', 'Reports are built from the trades you record.', '<a class="btn pri" href="#dashboard">Set up account</a>')}</div>`; return; }
      if (args[0]) { const r = await AF.get('/api/reports/' + args[0]); current = r; view.innerHTML = `<div class="row" style="margin-bottom:14px"><a class="btn sm ghost" href="#reports">${icon('left')}Reports</a></div>${AF.renderReport(r.report)}`; return; }
      const hist = await AF.get('/api/reports');
      const syms = [...new Set([...d.instruments.map((i) => i.symbol), ...d.trades.map((t) => t.symbol)])];
      const now = AF.ymd();
      const params = () => {
        const per = `<label class="f"><span>Period</span><select name="period">${AF.opts(Object.entries(AFStats.PERIODS).filter(([k]) => k !== 'custom').concat([['custom', 'Custom range']]), 'month')}</select></label><label class="f" data-c hidden><span>From</span><input type="date" name="from"></label><label class="f" data-c hidden><span>To</span><input type="date" name="to" value="${now}"></label>`;
        return {
          daily: `<label class="f"><span>Day</span><input type="date" name="date" value="${now}"></label>`,
          weekly: `<label class="f"><span>Any day in the week</span><input type="date" name="date" value="${now}"></label>`,
          monthly: `<label class="f"><span>Month</span><input type="month" name="month" value="${now.slice(0, 7)}"></label>`,
          instrument: `<label class="f"><span>Instrument</span><select name="symbol">${AF.opts(syms)}</select></label>${per}`,
          strategy: `<label class="f"><span>Strategy</span><select name="strategy_id">${AF.opts([...d.strategies.map((s) => [s.id, s.name]), ['none', 'No strategy']])}</select></label>${per}`,
          psychology: per, risk: per,
        }[repKind];
      };
      view.innerHTML = `<div class="grid g-wide"><div class="card"><header><div><h3>Generate a report</h3><div class="sub">Calculated from your recorded trades at the moment you generate it</div></div></header>
          <div class="grid g2" style="gap:8px;margin-bottom:16px">${KINDS.map(([k, l, s]) => `<button class="btn" data-k="${k}" style="height:auto;padding:11px 13px;justify-content:flex-start;text-align:left;white-space:normal;${repKind === k ? 'border-color:var(--purple);background:var(--purple-soft)' : ''}"><span><b style="display:block">${l}</b><span class="tiny muted" style="font-weight:400">${s}</span></span></button>`).join('')}</div>
          <form id="rf" class="fgrid">${params()}${d.accounts.length > 1 ? `<label class="f"><span>Account</span><select name="account_id">${AF.opts(d.accounts.map((a) => [a.id, a.name]), '', { blank: 'All accounts' })}</select></label>` : ''}</form>
          <div class="row" style="margin-top:16px"><button class="btn pri" id="rGo">${icon('reports')}Generate report</button></div></div>
        <div class="card"><header><h3>Saved reports</h3></header>${hist.reports.length ? `<div class="list">${hist.reports.map((r) => `<div class="li"><div class="grow"><a href="#reports/${r.id}" class="t" style="color:var(--text)">${esc(r.title)}</a><small>${AF.dt(r.created_at)}</small></div><a class="btn sm icon" href="/api/reports/${r.id}.pdf" title="PDF" aria-label="Download PDF">${icon('download')}</a><button class="btn sm icon ghost" data-act="delReport" data-id="${r.id}" aria-label="Delete">${icon('trash')}</button></div>`).join('')}</div>` : '<p class="muted small" style="margin:0">Reports you generate are kept here so you can compare them over time.</p>'}</div></div>
        <div id="rOut" style="margin-top:18px"></div>`;
      view.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => { repKind = b.dataset.k; AF.pages.reports.render(view, []); }));
      const rf = view.querySelector('#rf');
      rf.onchange = () => rf.querySelectorAll('[data-c]').forEach((x) => (x.hidden = rf.elements.period && rf.elements.period.value !== 'custom'));
      view.querySelector('#rGo').onclick = (e) => AF.busy(e.currentTarget, async () => {
        const r = await AF.post('/api/reports', { kind: repKind, ...AF.formValues(rf) });
        current = r;
        const out = view.querySelector('#rOut'); out.innerHTML = AF.renderReport(r.report); out.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    },
  };
  AF.acts.delReport = async (b) => { if (!(await AF.confirm('Delete this report?', 'Only the saved copy is deleted — your trades are not affected.', { ok: 'Delete', danger: true }))) return; await AF.busy(b, async () => { await AF.del('/api/reports/' + b.dataset.id); AF.route(); }); };

  /* =================== RESOURCES =================== */
  const GLOSSARY = [
    ['Ask', 'The price at which you can buy. It is always above the bid; the gap between them is the spread.'], ['Balance', 'Account money after all closed trades, deposits and withdrawals. Open trades do not change it until closed.'],
    ['Base currency', 'The first currency in a pair (EUR in EURUSD). The price shows how much of the quote currency one unit of the base buys.'], ['Bid', 'The price at which you can sell.'],
    ['Break of structure (BOS)', 'Price breaking a previous swing high in an uptrend (or swing low in a downtrend), confirming the trend continues.'], ['Breakeven', 'A trade that closes with (almost) no profit or loss. Your threshold for "breakeven" is set in Profile.'],
    ['Buy-side liquidity', 'Resting orders above highs — mostly stop-losses of sellers and buy-stop entries.'], ['Change of character (CHoCH)', 'The first break of structure against the current trend — an early sign the trend may be changing.'],
    ['Commission', 'A fee charged per trade by some account types, usually per lot.'], ['Contract size', 'How many units one lot represents: 100,000 EUR for EURUSD, usually 100 oz for XAUUSD and 1 BTC for BTCUSD.'],
    ['Drawdown', 'The fall from a balance peak to a later low, in money or percent.'], ['Equity', 'Balance plus the floating profit or loss of open trades.'], ['Expectancy', 'The average result per trade. Positive expectancy means the method made money on average over the sample.'],
    ['Fair value gap (FVG)', 'A three-candle imbalance where the wicks of candles one and three do not overlap, leaving a gap price often revisits.'], ['Floating P/L', 'Unrealised profit or loss of an open trade. It becomes realised only when the trade closes.'],
    ['FOMO', 'Fear of missing out — entering late or without a setup because price is moving.'], ['Free margin', 'Equity minus used margin: what is available to open new positions.'], ['Higher high / higher low', 'Swing points that rise one after another — the definition of an uptrend.'],
    ['Leverage', 'Borrowed exposure from the broker. 1:100 lets 1 unit of margin control 100 units of position. It magnifies losses as much as gains.'], ['Limit order', 'A pending order to buy below or sell above the current price.'],
    ['Liquidity sweep', 'Price briefly trading through an obvious high or low (taking the orders resting there) and then reversing.'], ['Lot', 'The unit of trade size. 1.00 standard lot, 0.10 mini, 0.01 micro.'],
    ['Margin', 'The deposit your broker holds while a position is open.'], ['Margin call', 'A warning when margin level falls below the broker\'s threshold.'], ['Margin level', 'Equity ÷ used margin × 100%.'],
    ['Market order', 'An order executed immediately at the best available price.'], ['Order block', 'The last opposite-colour candle before a strong move that broke structure — a zone many traders watch for a reaction.'],
    ['Pip', 'A standard price step: 0.0001 for EURUSD. For gold and Bitcoin, conventions vary by broker — this journal uses your instrument settings.'], ['Point', 'The smallest price step (tick) a broker quotes, e.g. 0.00001 on 5-digit EURUSD.'],
    ['Position sizing', 'Choosing the lot size so that hitting the stop-loss loses only your planned risk.'], ['Premium / discount', 'The upper / lower half of a price range. Buying in discount and selling in premium is a common framework.'],
    ['Profit factor', 'Gross profit ÷ gross loss. Above 1 means profitable over the sample.'], ['Pullback', 'A move against the trend before it continues.'], ['Quote currency', 'The second currency in a pair; profit is calculated in it first.'],
    ['R multiple', 'A result expressed in units of the risk taken. Risk $100 and make $250 = +2.5R.'], ['Realised P/L', 'Profit or loss from closed trades, including commission and swap.'],
    ['Revenge trading', 'Trading to win back a loss — usually bigger, faster and without a valid setup.'], ['Reward-to-risk', 'Distance to target ÷ distance to stop. 1:2 means the target is twice as far as the stop.'],
    ['Risk of ruin', 'The probability of losing a set share of the account, given win rate, reward and risk per trade.'], ['Sell-side liquidity', 'Resting orders below lows — mostly stop-losses of buyers and sell-stop entries.'],
    ['Session', 'A part of the trading day dominated by one region: Asian, London, New York. The London–New York overlap is usually the most active.'], ['Slippage', 'The difference between the price you asked for and the price you got.'],
    ['Spread', 'Ask minus bid — a cost you pay on every trade.'], ['Stop order', 'A pending order to buy above or sell below the current price, triggered when price reaches it.'], ['Stop-loss', 'An order that closes a losing trade at a set price to limit the loss.'],
    ['Swap', 'Overnight financing charged or paid for holding a position past the daily rollover.'], ['Swing high / low', 'A local peak (or trough) with lower highs (or higher lows) on both sides.'], ['Take-profit', 'An order that closes a winning trade at a set price.'],
    ['Tick value', 'The money value of one tick (point) move for one lot.'], ['Win rate', 'Winning trades ÷ all closed trades.'],
  ];
  AF.pages.resources = {
    title: 'Resources',
    async render(view) {
      const r = await AF.get('/api/resources');
      AF.setTop({ title: 'Resources', sub: 'Glossary, official references, templates and your own saved links', actions: `<button class="btn pri" data-act="resNew">${icon('plus')}<span class="act-label">Save a link</span></button>` });
      const links = [['Central banks and data', [['Federal Reserve — monetary policy', 'https://www.federalreserve.gov/monetarypolicy.htm'], ['European Central Bank — monetary policy', 'https://www.ecb.europa.eu/mopo/html/index.en.html'], ['US Bureau of Labor Statistics', 'https://www.bls.gov/'], ['Eurostat — euro-area statistics', 'https://ec.europa.eu/eurostat'], ['Bank of Ghana', 'https://www.bog.gov.gh/']]],
        ['Markets and positioning', [['CFTC — Commitments of Traders reports', 'https://www.cftc.gov/MarketReports/CommitmentsofTraders/index.htm'], ['BIS — Triennial survey of FX markets', 'https://www.bis.org/statistics/rpfx22.htm'], ['World Gold Council — gold market research', 'https://www.gold.org/goldhub']]],
        ['Platform help', [['MetaTrader 5 — user guide', 'https://www.metatrader5.com/en/terminal/help'], ['MetaTrader 5 — order types', 'https://www.metatrader5.com/en/terminal/help/trading/general_concept']]]];
      view.innerHTML = `<div class="grid g-wide"><div class="stack">
          <div class="card"><header><div><h3>Trading glossary</h3><div class="sub">${GLOSSARY.length} terms in plain language</div></div><input id="gq" placeholder="Search terms…" style="max-width:220px"></header><div id="gl" class="list"></div></div>
          <div class="card"><header><div><h3>My saved resources</h3><div class="sub">Links, books, videos and notes you want to keep</div></div></header>
            ${r.resources.length ? `<div class="list">${r.resources.map((x) => `<div class="li">${icon(x.url ? 'link' : 'note')}<div class="grow">${x.url ? `<a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer nofollow" class="t">${esc(x.title)}</a>` : `<span class="t">${esc(x.title)}</span>`}<small>${[x.category, x.notes].filter(Boolean).map(esc).join(' · ')}</small></div><button class="btn sm icon ghost" data-act="resDel" data-id="${x.id}" aria-label="Delete">${icon('trash')}</button></div>`).join('')}</div>` : '<p class="muted small" style="margin:0">Nothing saved yet.</p>'}</div></div>
        <div class="stack">
          <div class="card"><h3 style="margin-bottom:10px">Templates and downloads</h3><div class="list">
            <a class="li click" href="#plan" style="color:inherit">${icon('plan')}<div class="grow"><b>Pre-trade checklist</b><small>Run it from your trading plan before every trade</small></div></a>
            <a class="li click" href="#" data-act="csvTemplate" style="color:inherit">${icon('download')}<div class="grow"><b>Trade log template (CSV)</b><small>Column layout matching this journal</small></div></a>
            <a class="li click" href="/api/trades/export.csv" style="color:inherit">${icon('download')}<div class="grow"><b>All my trades (CSV)</b><small>Every recorded trade with every field</small></div></a>
            <a class="li click" href="/api/backup" style="color:inherit">${icon('download')}<div class="grow"><b>Full backup (JSON)</b><small>Everything in your account, in one file</small></div></a>
            <a class="li click" href="#risk" style="color:inherit">${icon('calc')}<div class="grow"><b>Trading calculators</b><small>Position size, pip value, margin, drawdown…</small></div></a></div></div>
          ${links.map(([g, ls]) => `<div class="card"><h3 style="margin-bottom:8px">${g}</h3><div class="list">${ls.map(([l, u]) => `<a class="li click" href="${u}" target="_blank" rel="noopener noreferrer" style="color:inherit">${icon('external')}<div class="grow"><b style="font-weight:500">${l}</b><small>${new URL(u).hostname}</small></div></a>`).join('')}</div></div>`).join('')}
          ${AF.notice('warn', 'Trading forex, gold and crypto CFDs with leverage carries a high risk of losing money. Only trade with money you can afford to lose. Nothing in this app is financial advice.')}
        </div></div>`;
      const gl = view.querySelector('#gl');
      const draw = (q = '') => { const ql = q.toLowerCase(); const list = GLOSSARY.filter(([t, dd]) => !ql || t.toLowerCase().includes(ql) || dd.toLowerCase().includes(ql)); gl.innerHTML = list.map(([t, dd]) => `<div class="li" style="align-items:flex-start"><div class="grow"><b>${esc(t)}</b><div class="muted small" style="white-space:normal">${esc(dd)}</div></div></div>`).join('') || '<p class="muted small">No matching terms.</p>'; };
      view.querySelector('#gq').oninput = (e) => draw(e.target.value); draw();
    },
  };
  AF.acts.resNew = () => {
    const sh = AF.sheet(`<header><h2>Save a resource</h2><button class="btn icon ghost" data-close aria-label="Close">${icon('x')}</button></header><form id="rsf"><div class="fgrid c2">
      <label class="f full"><span>Title</span><input name="title" required maxlength="120"></label><label class="f full"><span>Link <em>(optional)</em></span><input name="url" type="url" placeholder="https://"></label>
      <label class="f"><span>Category</span><input name="category" maxlength="40" placeholder="e.g. Book, Video, Article"></label><label class="f full"><span>Notes</span><textarea name="notes" rows="3"></textarea></label></div>
      <div class="actions"><button type="button" class="btn" data-close>Cancel</button><button class="btn pri">Save</button></div></form>`);
    sh.querySelector('#rsf').onsubmit = (e) => { e.preventDefault(); AF.busy(e.submitter, async () => { await AF.post('/api/resources', AF.formValues(e.target)); AF.closeSheet(); AF.route(); }); };
  };
  AF.acts.resDel = (b) => AF.busy(b, async () => { await AF.del('/api/resources/' + b.dataset.id); AF.route(); });
  AF.acts.csvTemplate = () => {
    const head = 'Account,Symbol,Direction,Status,Opened,Closed,Lots,Entry,Stop loss,Take profit,Exit,Profit (gross),Commission,Swap,Session,Timeframe,Strategy,H1 direction,Reason for entry,Reason for exit,Followed plan,Emotions before,Emotions after,Reflection\r\n';
    const url = URL.createObjectURL(new Blob(['﻿' + head], { type: 'text/csv' }));
    const a = document.createElement('a'); a.href = url; a.download = 'af-trade-log-template.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  /* =================== SETTINGS =================== */
  let setTab = 'accounts';
  AF.pages.settings = {
    title: 'Settings',
    async render(view, args) {
      if (args[0]) setTab = args[0];
      const d = AF.state.data;
      AF.setTop({ title: 'Settings', sub: 'Accounts, MT5, schedule & alarms, instruments, preferences and security' });
      const tabs = [['accounts', 'Trading accounts'], ['mt5', 'MT5 connection'], ['schedule', 'Schedule & alarms'], ['instruments', 'Instruments'], ['strategies', 'Strategies'], ['preferences', 'Preferences'], ['security', 'Security'], ['data', 'Data & app']];
      view.innerHTML = `<div class="tabs">${tabs.map(([k, l]) => `<a href="#settings/${k}" class="${setTab === k ? 'on' : ''}">${l}</a>`).join('')}</div><div id="st"></div>`;
      const el = view.querySelector('#st');
      if (setTab === 'accounts') {
        const flows = (await AF.get('/api/cash-flows')).flows;
        el.innerHTML = `<div class="row between" style="margin-bottom:12px"><p class="muted small" style="margin:0">Balance = starting balance + deposits − withdrawals + net P/L of closed trades.</p><button class="btn pri" data-act="accNew">${icon('plus')}Add account</button></div>
          <div class="grid g2">${d.accounts.map((a) => `<div class="card ${a.is_default ? 'hl' : ''}"><div class="row between"><div><h3>${esc(a.name)}</h3><div class="muted small">${esc(a.broker || '—')} · ${AF.cap(a.account_type)} · ${esc(a.currency)}${a.leverage ? ' · 1:' + a.leverage : ''}</div></div><div class="row nowrap">${a.is_default ? '<span class="chip gold">Default</span>' : ''}${a.archived ? '<span class="chip">Archived</span>' : ''}<button class="btn sm icon" data-act="accEdit" data-id="${a.id}" aria-label="Edit">${icon('edit')}</button></div></div>
            <div class="kv" style="margin-top:14px"><div><span>Balance</span><b>${money(a.balance, a.currency)}</b></div><div><span>Equity</span><b>${money(a.equity, a.currency)}</b></div><div><span>Starting balance</span><b>${money(Number(a.starting_balance), a.currency)}</b></div><div><span>Since</span><b>${AF.plainDate(a.started_on)}</b></div></div></div>`).join('') || '<div class="card">No accounts yet.</div>'}</div>
          <div class="card" style="margin-top:16px"><header><div><h3>Deposits and withdrawals</h3><div class="sub">Recorded separately so they are never mistaken for trading profit or loss</div></div><button class="btn sm" data-act="flowNew" ${d.accounts.length ? '' : 'disabled'}>${icon('plus')}Add</button></header>
            ${flows.length ? `<div class="tbl-wrap"><table><thead><tr><th>Date</th><th>Account</th><th>Type</th><th class="n">Amount</th><th>Note</th><th></th></tr></thead><tbody>${flows.map((f) => `<tr><td>${AF.plainDate(f.flow_date)}</td><td>${esc(f.account_name)}</td><td><span class="chip ${f.kind === 'deposit' ? 'pos' : 'neg'}">${AF.cap(f.kind)}</span></td><td class="n">${money(Number(f.amount), f.currency)}</td><td class="muted">${esc(f.note || '')}</td><td class="n"><button class="btn sm icon ghost" data-act="flowDel" data-id="${f.id}" aria-label="Delete">${icon('trash')}</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="muted small" style="margin:0">None recorded.</p>'}</div>`;
      }
      if (setTab === 'schedule') await AF.renderScheduleSettings(el);
      if (setTab === 'mt5') {
        const keys = (await AF.get('/api/mt5/keys')).keys;
        const base = location.origin;
        const ago = (t) => { if (!t) return 'never'; const m = Math.round((Date.now() - new Date(t)) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : AF.dt(t); };
        const step = (nb, title, body) => `<div class="li" style="align-items:flex-start;gap:14px"><span class="acad-ico" style="width:34px;height:34px;border-radius:10px;font-weight:700;font-size:14px">${nb}</span><div class="grow"><b style="white-space:normal">${title}</b><div class="muted small" style="white-space:normal;margin-top:3px">${body}</div></div></div>`;
        el.innerHTML = `<div class="grid g-wide"><div class="stack">
          <div class="card hl"><h3 style="margin-bottom:6px">Record your MT5 trades automatically</h3><p class="muted small" style="margin:0">Every trade on your MT5 account — from your laptop, your phone app or a bot — is added to your journal with its prices, lots, stop-loss, take-profit, profit, commission and swap. Your MT5 password is never needed. Emotions and reasons can't come from MT5, so each imported trade is marked <b>Needs review</b> for you to complete.</p></div>
          <div class="card"><h3 style="margin-bottom:6px">Set up on your laptop (once)</h3><div class="list">
            ${step(1, 'Create your connection key', 'Under <b>Create connection key</b> on this page, choose your journal account and tap the button. Copy the key it shows.')}
            ${step(2, 'Download the sync tool', `<a class="btn sm gold" style="margin-top:6px" href="/downloads/AF_Journal_Sync.mq5" download>${icon('download')}AF_Journal_Sync.mq5</a>`)}
            ${step(3, 'Put it in MT5', 'In MT5 click <b>File → Open Data Folder</b>. Open <b>MQL5</b>, then <b>Experts</b>. Move the downloaded file into this folder.')}
            ${step(4, 'Get it ready', 'Back in MT5, in the <b>Navigator</b> panel right-click <b>Expert Advisors → Refresh</b>. Right-click <b>AF_Journal_Sync → Modify</b>. MetaEditor opens: press <b>F7</b> (Compile), then close MetaEditor.')}
            ${step(5, 'Allow the journal address', `In MT5 click <b>Tools → Options → Expert Advisors</b>. Tick <b>Allow WebRequest for listed URL</b>, add <b>${esc(base)}</b> and click OK. <button class="btn sm" style="margin-top:6px" data-copy="${esc(base)}">${icon('copy')}Copy address</button>`)}
            ${step(6, 'Start it', 'Drag <b>AF_Journal_Sync</b> from the Navigator onto any chart. Open the <b>Inputs</b> tab, paste your key into <b>JournalKey</b>, click OK. The top-left of the chart shows the sync status.')}
            ${step(7, 'Check here', 'Within a minute this page shows <b>Connected</b>, and your trades appear in the Trading Journal. Keep MT5 open — if it was closed, it catches up next time.')}</div></div></div>
          <div class="stack"><div class="card"><h3 style="margin-bottom:10px">Create connection key</h3>
            ${d.accounts.length ? `<label class="f"><span>Journal account to fill</span><select id="mkAcc">${AF.opts(d.accounts.filter((a) => !a.archived).map((a) => [a.id, `${a.name} · ${a.currency}`]))}</select></label>
            <p class="tiny faint" style="margin:8px 0 0">Use one key per MT5 account. Trades closed before the journal account's start date are not imported, so your balance stays correct.</p>
            <button class="btn pri block" style="margin-top:12px" data-act="mt5Key">${icon('lock')}Create connection key</button>` : '<p class="muted small">Add a trading account first.</p>'}</div>
          <div class="card"><h3 style="margin-bottom:10px">Your connections</h3>${keys.length ? `<div class="list">${keys.map((k) => { const live = k.last_sync_at && Date.now() - new Date(k.last_sync_at) < 5 * 60000;
            return `<div class="li" style="align-items:flex-start"><div class="grow"><div class="row" style="gap:8px"><b>${esc(k.account_name)}</b><span class="chip ${live ? 'live' : k.last_sync_at ? '' : 'open'}">${live ? '● Connected' : k.last_sync_at ? 'Not syncing now' : 'Waiting for MT5'}</span></div>
              <small style="white-space:normal">${k.mt5_login ? `MT5 ${esc(k.mt5_login)} · ${esc(k.mt5_server || '')}` : 'Not connected yet'} · key …${esc(k.key_hint)}<br>Last sync: ${ago(k.last_sync_at)} · ${k.imported} trade(s) imported${k.mt5_balance !== null ? ` · MT5 balance ${money(Number(k.mt5_balance), k.mt5_currency || undefined)}` : ''}</small>${k.last_error ? `<div class="bad" style="margin-top:6px;font-size:13px;color:var(--red,#ef4444)">${esc(k.last_error)}</div>` : ''}</div>
              <button class="btn sm icon ghost" data-act="mt5Del" data-id="${k.id}" aria-label="Remove connection">${icon('trash')}</button></div>`; }).join('')}</div>` : '<p class="muted small" style="margin:0">No connections yet.</p>'}</div>
          ${AF.notice('info', 'The sync tool only reads your account history and sends it to your journal. It never places, changes or closes trades.')}</div></div>`;
        el.querySelectorAll('[data-copy]').forEach((b) => (b.onclick = () => AF.copy(b.dataset.copy)));
      }
      if (setTab === 'instruments') {
        el.innerHTML = `<div class="row between" style="margin-bottom:12px"><p class="muted small" style="margin:0;max-width:640px">Each instrument keeps its own contract specification. Match these to your broker's contract specifications (in MT5: right-click the symbol in Market Watch → Specification). Position sizing, risk and P/L calculations use them.</p><button class="btn pri" data-act="instNew">${icon('plus')}Add instrument</button></div>
          <div class="card"><div class="tbl-wrap"><table><thead><tr><th>Symbol</th><th class="hide-m">Class</th><th class="n">Contract</th><th class="n">Digits</th><th class="n">Tick</th><th class="n">Pip</th><th class="n hide-m">Lots (min / step / max)</th><th></th></tr></thead><tbody>
          ${d.instruments.map((i) => `<tr><td><b>${esc(i.symbol)}</b>${i.is_active ? '' : ' <span class="chip">Off</span>'}<div class="tiny muted">${esc(i.description || '')}</div></td><td class="hide-m">${AF.cap(i.asset_class)}</td><td class="n">${n(Number(i.contract_size), 0)}</td><td class="n">${i.digits}</td><td class="n">${Number(i.tick_size)}</td><td class="n">${Number(i.pip_size)}</td><td class="n hide-m">${Number(i.min_lot)} / ${Number(i.lot_step)} / ${Number(i.max_lot)}</td><td class="n"><button class="btn sm icon" data-act="instEdit" data-id="${i.id}" aria-label="Edit">${icon('edit')}</button></td></tr>`).join('')}</tbody></table></div></div>`;
      }
      if (setTab === 'strategies') {
        const ss = (await AF.get('/api/strategies')).strategies;
        el.innerHTML = `<div class="row between" style="margin-bottom:12px"><p class="muted small" style="margin:0">Strategies appear on every trade, so you can compare their results.</p><button class="btn pri" data-act="stratNew">${icon('plus')}Add strategy</button></div>
          <div class="stack">${ss.map((s) => `<div class="card"><div class="row between"><div class="row"><h3>${esc(s.name)}</h3>${s.is_active ? '' : '<span class="chip">Inactive</span>'}<span class="chip pur">${s.trade_count} trade${s.trade_count === 1 ? '' : 's'}</span></div><button class="btn sm icon" data-act="stratEdit" data-id="${s.id}" aria-label="Edit">${icon('edit')}</button></div>${s.description ? `<p class="muted" style="margin:8px 0 0">${esc(s.description)}</p>` : ''}${s.rules ? `<div class="prose small" style="margin-top:10px">${esc(s.rules)}</div>` : ''}</div>`).join('')}</div>`;
        AF._strategies = ss;
      }
      if (setTab === 'preferences') {
        const u = AF.state.user;
        const zones = (Intl.supportedValuesOf ? Intl.supportedValuesOf('timeZone') : ['Africa/Accra', 'UTC', 'Europe/London', 'America/New_York']);
        el.innerHTML = `<div class="card" style="max-width:640px"><form id="pref" class="stack">
          <label class="f"><span>Time zone</span><select name="timezone">${AF.opts(zones, u.timezone)}</select><div class="hint">Days, weeks and months in your statistics follow this time zone. Ghana is Africa/Accra (GMT).</div></label>
          <label class="f"><span>Breakeven threshold <em>(${esc(AF.ccy())})</em></span><input name="be_threshold" data-type="number" inputmode="decimal" value="${esc(u.be_threshold)}"><div class="hint">A closed trade whose net P/L is within this amount of zero counts as breakeven. Use 0 for strict.</div></label>
          <div><button class="btn pri">${icon('check')}Save preferences</button></div></form></div>`;
        el.querySelector('#pref').onsubmit = (e) => { e.preventDefault(); AF.busy(e.submitter, async () => { const v = AF.formValues(e.target); const r = await AF.put('/api/profile', { ...AF.state.user, ...v }); AF.state.user = r.user; AF.invalidate(); AF.toast('Preferences saved', 'good'); }); };
      }
      if (setTab === 'security') {
        const act = (await AF.get('/api/activity')).activity;
        el.innerHTML = `<div class="grid g2"><div class="card"><h3 style="margin-bottom:12px">Change password</h3><form id="pw" class="stack">
            <label class="f"><span>Current password</span><input type="password" name="current" autocomplete="current-password" required></label>
            <label class="f"><span>New password</span><input type="password" name="next" autocomplete="new-password" required minlength="8"><div class="hint">At least 8 characters, with a letter and a number. Other devices will be signed out.</div></label>
            <div><button class="btn pri">Update password</button></div></form>
            <div class="sep"></div><h3 style="margin-bottom:8px">Other devices</h3><p class="muted small">Signed in somewhere you don't recognise? Sign out everywhere except this device.</p><button class="btn" data-act="logoutAll">${icon('logout')}Sign out other devices</button></div>
          <div class="card"><h3 style="margin-bottom:10px">Recent activity</h3><div class="list">${act.map((a) => `<div class="li"><div class="grow"><span class="t" style="font-weight:500">${esc(a.action)}</span><small>${AF.dt(a.created_at)}${a.ip ? ' · ' + esc(a.ip) : ''}</small></div></div>`).join('') || '<p class="muted small">No activity yet.</p>'}</div></div></div>`;
        el.querySelector('#pw').onsubmit = (e) => { e.preventDefault(); AF.busy(e.submitter, async () => { await AF.post('/api/auth/password', AF.formValues(e.target)); e.target.reset(); AF.toast('Password updated', 'good'); }); };
      }
      if (setTab === 'data') {
        el.innerHTML = `<div class="grid g2"><div class="card"><h3 style="margin-bottom:10px">Export your data</h3><p class="muted small">Your records belong to you. Download them any time.</p><div class="row"><a class="btn" href="/api/trades/export.csv">${icon('download')}Trades (CSV)</a><a class="btn" href="/api/backup">${icon('download')}Full backup (JSON)</a></div>
            <div class="sep"></div><h3 style="margin-bottom:10px">Install the app</h3><p class="muted small">Add AF Trading Journal to your phone's home screen or your laptop like a normal app.</p><button class="btn gold" data-act="install">${icon('install')}Install app</button><p class="tiny faint" id="instHint" style="margin-top:8px"></p></div>
          <div class="card" style="border-color:rgba(240,82,82,.35)"><h3 style="margin-bottom:10px">Delete account</h3><p class="muted small">Permanently deletes your account, every trade, screenshot, note, analysis and certificate. Download a backup first. This cannot be undone.</p><button class="btn danger" data-act="deleteAccount">${icon('trash')}Delete my account</button></div></div>`;
      }
    },
  };
  const formSheet = (title, inner, onSubmit, extra = '') => {
    const sh = AF.sheet(`<header><h2>${title}</h2><button class="btn icon ghost" data-close aria-label="Close">${icon('x')}</button></header><form id="sf">${inner}<div class="err" id="sfErr"></div><div class="actions">${extra}<button type="button" class="btn" data-close>Cancel</button><button class="btn pri">${icon('check')}Save</button></div></form>`, { wide: true });
    sh.querySelector('#sf').onsubmit = (e) => { e.preventDefault(); sh.querySelector('#sfErr').textContent = ''; AF.busy(e.submitter, async () => { try { await onSubmit(AF.formValues(e.target)); } catch (er) { sh.querySelector('#sfErr').textContent = er.message; throw er; } AF.closeSheet(); AF.invalidate(); AF.toast('Saved', 'good'); AF.route(); }); };
    return sh;
  };
  AF.acts.accNew = () => formSheet('Add trading account', AF.accountForm(), (v) => AF.post('/api/accounts', v));
  AF.acts.accEdit = (b) => {
    const a = AF.state.data.accounts.find((x) => x.id === b.dataset.id);
    const sh = formSheet('Edit trading account', AF.accountForm(a) + `<div class="toggles" style="margin-top:14px"><label class="tog"><input type="checkbox" name="is_default" ${a.is_default ? 'checked' : ''}>Default account</label><label class="tog"><input type="checkbox" name="archived" ${a.archived ? 'checked' : ''}>Archived (hidden from new trades)</label></div>`,
      (v) => AF.put('/api/accounts/' + a.id, v), `<button type="button" class="btn danger" id="accDel">${icon('trash')}Delete</button><span class="spacer"></span>`);
    sh.querySelector('#accDel').onclick = async (e) => { const btn = e.currentTarget; if (!(await AF.confirm('Delete this account?', 'Only possible when it has no trades. Archive it instead to keep its history.', { ok: 'Delete', danger: true }))) return; AF.busy(btn, async () => { await AF.del('/api/accounts/' + a.id); AF.invalidate(); AF.toast('Account deleted'); AF.route(); }); };
  };
  AF.acts.flowNew = () => formSheet('Deposit or withdrawal', `<div class="fgrid"><label class="f"><span>Account</span><select name="account_id">${AF.opts(AF.state.data.accounts.map((a) => [a.id, a.name]))}</select></label>
    <label class="f"><span>Type</span><select name="kind">${AF.opts([['deposit', 'Deposit'], ['withdrawal', 'Withdrawal']])}</select></label><label class="f"><span>Amount</span><input name="amount" data-type="number" inputmode="decimal" required></label>
    <label class="f"><span>Date</span><input type="date" name="flow_date" value="${AF.ymd()}" required></label><label class="f full"><span>Note</span><input name="note" maxlength="200"></label></div>`, (v) => AF.post('/api/cash-flows', v));
  AF.acts.flowDel = async (b) => { if (!(await AF.confirm('Delete this entry?', 'Your balance will be recalculated.', { ok: 'Delete', danger: true }))) return; AF.busy(b, async () => { await AF.del('/api/cash-flows/' + b.dataset.id); AF.invalidate(); AF.route(); }); };
  const instForm = (i = {}) => `<div class="fgrid">
    <label class="f"><span>Symbol</span><input name="symbol" required value="${esc(i.symbol || '')}" placeholder="GBPUSD" style="text-transform:uppercase"></label>
    <label class="f"><span>Description</span><input name="description" value="${esc(i.description || '')}"></label>
    <label class="f"><span>Asset class</span><select name="asset_class">${AF.opts([['forex', 'Forex'], ['metal', 'Metal'], ['crypto', 'Crypto'], ['index', 'Index'], ['commodity', 'Commodity'], ['stock', 'Stock'], ['other', 'Other']], i.asset_class || 'forex')}</select></label>
    <label class="f"><span>Base currency</span><input name="base_currency" value="${esc(i.base_currency || '')}" placeholder="GBP"></label>
    <label class="f"><span>Quote currency</span><input name="quote_currency" value="${esc(i.quote_currency || 'USD')}" required></label>
    <label class="f"><span>Contract size <em>(per lot)</em></span><input name="contract_size" data-type="number" value="${i.contract_size !== undefined ? esc(Number(i.contract_size)) : '100000'}" required></label>
    <label class="f"><span>Digits</span><input name="digits" data-type="number" value="${i.digits !== undefined ? esc(i.digits) : '5'}" required></label>
    <label class="f"><span>Tick size <em>(point)</em></span><input name="tick_size" data-type="number" value="${i.tick_size !== undefined ? esc(Number(i.tick_size)) : '0.00001'}" required></label>
    <label class="f"><span>Pip size</span><input name="pip_size" data-type="number" value="${i.pip_size !== undefined ? esc(Number(i.pip_size)) : '0.0001'}" required></label>
    <label class="f"><span>Minimum lot</span><input name="min_lot" data-type="number" value="${i.min_lot !== undefined ? esc(Number(i.min_lot)) : '0.01'}" required></label>
    <label class="f"><span>Lot step</span><input name="lot_step" data-type="number" value="${i.lot_step !== undefined ? esc(Number(i.lot_step)) : '0.01'}" required></label>
    <label class="f"><span>Maximum lot</span><input name="max_lot" data-type="number" value="${i.max_lot !== undefined ? esc(Number(i.max_lot)) : '100'}" required></label>
    <label class="f"><span>Leverage for this instrument <em>(optional)</em></span><input name="margin_leverage" data-type="number" value="${i.margin_leverage ? esc(i.margin_leverage) : ''}"></label>
    <label class="f full"><span>Notes</span><textarea name="notes" rows="2">${esc(i.notes || '')}</textarea></label></div>
    <div class="toggles" style="margin-top:12px"><label class="tog"><input type="checkbox" name="is_active" ${i.is_active !== false ? 'checked' : ''}>Show on new trades</label></div>`;
  AF.acts.instNew = () => formSheet('Add instrument', instForm(), (v) => AF.post('/api/instruments', v));
  AF.acts.instEdit = (b) => { const i = AF.state.data.instruments.find((x) => x.id === b.dataset.id); const sh = formSheet(`Edit ${esc(i.symbol)}`, instForm(i), (v) => AF.put('/api/instruments/' + i.id, v), `<button type="button" class="btn danger" id="instDel">${icon('trash')}Delete</button><span class="spacer"></span>`); sh.querySelector('#instDel').onclick = (e) => AF.busy(e.currentTarget, async () => { await AF.del('/api/instruments/' + i.id); AF.closeSheet(); AF.invalidate(); AF.toast('Instrument deleted'); AF.route(); }); };
  const stratForm = (s = {}) => `<div class="stack"><label class="f"><span>Name</span><input name="name" required maxlength="80" value="${esc(s.name || '')}"></label><label class="f"><span>Short description</span><input name="description" maxlength="500" value="${esc(s.description || '')}"></label>
    <label class="f"><span>Rules</span><textarea name="rules" rows="8">${esc(s.rules || '')}</textarea></label><div class="toggles"><label class="tog"><input type="checkbox" name="is_active" ${s.is_active !== false ? 'checked' : ''}>Active</label></div></div>`;
  AF.acts.stratNew = () => formSheet('Add strategy', stratForm(), (v) => AF.post('/api/strategies', v));
  AF.acts.stratEdit = (b) => { const s = (AF._strategies || []).find((x) => x.id === b.dataset.id); const sh = formSheet('Edit strategy', stratForm(s), (v) => AF.put('/api/strategies/' + s.id, v), `<button type="button" class="btn danger" id="stDel">${icon('trash')}Delete</button><span class="spacer"></span>`); sh.querySelector('#stDel').onclick = async (e) => { const btn = e.currentTarget; if (!(await AF.confirm('Delete this strategy?', s.trade_count ? `${s.trade_count} trade(s) use it; they will be kept but show "No strategy".` : 'This cannot be undone.', { ok: 'Delete', danger: true }))) return; AF.busy(btn, async () => { await AF.del('/api/strategies/' + s.id); AF.invalidate(); AF.route(); }); }; };
  AF.copy = async (text) => { try { await navigator.clipboard.writeText(text); AF.toast('Copied', 'good'); } catch { AF.toast('Copy failed — select the text and copy it yourself.', 'bad'); } };
  AF.acts.mt5Key = (b) => AF.busy(b, async () => {
    const r = await AF.post('/api/mt5/keys', { account_id: document.getElementById('mkAcc').value });
    const sh = AF.sheet(`<header><h2>Your connection key</h2><button class="btn icon ghost" data-close aria-label="Close">${icon('x')}</button></header>
      <p class="muted small">Copy it now and paste it into <b>JournalKey</b> in MT5. For your safety it is shown only once. Anyone with this key can add trades to this journal account, so keep it private.</p>
      <div class="formula-box" style="word-break:break-all;font-size:14px;margin:12px 0">${esc(r.key)}</div>
      <div class="actions"><button class="btn pri" id="cpk">${icon('copy')}Copy key</button><button class="btn" data-close>Done</button></div>`, { onClose: () => AF.route() });
    sh.querySelector('#cpk').onclick = () => AF.copy(r.key);
  });
  AF.acts.mt5Del = async (b) => { if (!(await AF.confirm('Remove this connection?', 'MT5 will stop sending trades with this key. Trades already imported stay in your journal.', { ok: 'Remove', danger: true }))) return; AF.busy(b, async () => { await AF.del('/api/mt5/keys/' + b.dataset.id); AF.route(); }); };
  AF.acts.logoutAll = (b) => AF.busy(b, async () => { await AF.post('/api/auth/logout-all'); AF.toast('Other devices signed out', 'good'); });
  AF.acts.deleteAccount = () => {
    const sh = AF.sheet(`<header><h2>Delete your account</h2><button class="btn icon ghost" data-close aria-label="Close">${icon('x')}</button></header>${AF.notice('bad', 'Everything will be permanently deleted. This cannot be undone.')}<form id="dla" class="stack" style="margin-top:14px">
      <label class="f"><span>Password</span><input type="password" name="password" required autocomplete="current-password"></label><label class="f"><span>Type DELETE to confirm</span><input name="confirm" required autocomplete="off"></label>
      <div class="actions"><button type="button" class="btn" data-close>Cancel</button><button class="btn danger">Delete everything</button></div></form>`);
    sh.querySelector('#dla').onsubmit = (e) => { e.preventDefault(); AF.busy(e.submitter, async () => { await AF.post('/api/account/delete', AF.formValues(e.target)); AF.closeSheet(); AF.state.user = null; location.hash = ''; AF.showAuth(); }); };
  };

  /* =================== PROFILE =================== */
  AF.pages.profile = {
    title: 'Profile',
    async render(view) {
      const u = AF.state.user, d = AF.state.data;
      const [acad, certs] = await Promise.all([AF.get('/api/academy'), AF.get('/api/academy/certificates')]);
      const totalLessons = acad.modules.reduce((s, m) => s + m.lessons.length, 0);
      const done = acad.progress.lessons.filter((x) => x.completed_at).length;
      const all = AFStats.summarize(d.trades);
      const ccy = d.accounts[0] ? d.accounts[0].currency : 'USD';
      AF.setTop({ title: 'Profile', sub: `Member since ${AF.date(u.created_at)}`, actions: `<button class="btn" data-act="logout">${icon('logout')}<span class="act-label">Sign out</span></button>` });
      view.innerHTML = `<div class="grid g-wide"><div class="card"><form id="prf">
          <div class="row nowrap" style="gap:18px;margin-bottom:18px"><div id="pav">${AF.avatar(u, 'lg')}</div><div><h2>${esc(u.name)}</h2><div class="muted small">${esc(u.email)} · ${u.role === 'founder' ? '<span class="gold">Founder</span>' : 'Trader'}</div>
            <div class="row" style="margin-top:10px"><label class="btn sm">${icon('image')}Change photo<input type="file" accept="image/png,image/jpeg,image/webp" id="pfile" hidden></label>${u.photo ? `<button type="button" class="btn sm ghost" id="prm">Remove</button>` : ''}</div></div></div>
          <div class="fgrid c2"><label class="f"><span>Name</span><input name="name" required maxlength="60" value="${esc(u.name)}"></label>
            <label class="f"><span>Trading experience</span><select name="experience">${AF.opts(['Beginner (under 1 year)', '1–2 years', '3–5 years', 'More than 5 years'], u.experience, { blank: '—' })}</select></label>
            <label class="f full"><span>About you as a trader</span><textarea name="bio" rows="3" maxlength="1000">${esc(u.bio)}</textarea></label>
            <label class="f full"><span>Your trading goals</span><textarea name="goals" rows="4" maxlength="2000" placeholder="What are you working towards? e.g. three months of following my plan on every trade.">${esc(u.goals)}</textarea></label></div>
          <div style="margin-top:14px"><button class="btn pri">${icon('check')}Save profile</button></div></form></div>
        <div class="stack"><div class="card"><h3 style="margin-bottom:12px">Your record · all time</h3><div class="kv">
            <div><span>Closed trades</span><b>${all.trades}</b></div><div><span>Win rate</span><b>${pct(all.winRate)}</b></div><div><span>Net P/L</span><b class="${AF.tone(all.netPnl)}">${money(all.netPnl, ccy, { sign: true })}</b></div><div><span>Profit factor</span><b>${AF.pf(all.profitFactor)}</b></div><div><span>Followed plan</span><b>${all.trades ? `${all.planFollowed}/${all.trades}` : '—'}</b></div><div><span>Accounts</span><b>${d.accounts.length}</b></div></div></div>
          <div class="card"><h3 style="margin-bottom:10px">Academy progress</h3><div class="meter"><span>${done} of ${totalLessons} lessons</span><b>${totalLessons ? Math.round(done / totalLessons * 100) : 0}%</b></div><div class="progress"><i style="width:${totalLessons ? done / totalLessons * 100 : 0}%"></i></div>
            <div class="sep"></div><h4 style="margin-bottom:8px">Certificates</h4>${certs.certificates.length ? `<div class="list">${certs.certificates.map((c) => `<div class="li">${icon('award', 'gold')}<div class="grow"><b>${esc(c.title)}</b><small>${AF.date(c.issued_at)} · ${esc(c.code)}</small></div><a class="btn sm icon" href="/api/academy/certificates/${c.id}.pdf" aria-label="Download certificate">${icon('download')}</a></div>`).join('')}</div>` : '<p class="muted small" style="margin:0">Pass a module\'s final assessment to earn its certificate.</p>'}</div></div></div>`;
      let photo = u.photo || '';
      view.querySelector('#pfile').onchange = async (e) => {
        try { photo = await AF.compressImage(e.target.files[0], 320, 0.82); view.querySelector('#pav').innerHTML = AF.avatar({ ...u, photo }, 'lg'); AF.toast('Photo ready — save your profile to keep it.'); } catch (er) { AF.toast(er.message, 'bad'); }
      };
      const rm = view.querySelector('#prm'); if (rm) rm.onclick = () => { photo = ''; view.querySelector('#pav').innerHTML = AF.avatar({ ...u, photo: '' }, 'lg'); };
      view.querySelector('#prf').onsubmit = (e) => { e.preventDefault(); AF.busy(e.submitter, async () => { const r = await AF.put('/api/profile', { ...u, ...AF.formValues(e.target), photo }); AF.state.user = r.user; AF.refreshShell(); AF.toast('Profile saved', 'good'); AF.route(); }); };
    },
  };
})();
