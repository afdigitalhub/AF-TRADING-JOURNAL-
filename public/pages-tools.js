/* Market Analysis, Trading Plan, Risk Management (with calculators), Trading Psychology, Economic Calendar. */
'use strict';
(function () {
  const { esc, money, pct, n, icon } = AF;

  /* =================== MARKET ANALYSIS =================== */
  let anSym = 'all';
  const A_TEXT = [['htf_structure', 'Higher-timeframe structure', 'e.g. Daily and H4 making higher highs; H1 pulled back to the last higher low'], ['important_levels', 'Important highs and lows', 'Previous day high/low, weekly high/low, Asian range…'],
    ['support_resistance', 'Support and resistance', ''], ['liquidity_areas', 'Liquidity areas', 'Equal highs/lows, obvious stop clusters, session highs/lows'], ['key_levels', 'Key levels', 'Order blocks, fair value gaps, round numbers'],
    ['news_notes', 'News notes', 'Events today that can move this market'], ['bullish_scenario', 'Bullish scenario', 'What must happen for a buy?'], ['bearish_scenario', 'Bearish scenario', 'What must happen for a sell?'],
    ['observations', 'Personal observations', ''], ['review', 'Review after the session', 'What actually happened? Was the analysis right?']];
  AF.pages.analysis = {
    title: 'Market Analysis',
    async render(view, args) {
      const d = AF.state.data;
      if (args[0]) return analysisForm(view, args[0], args[1]);
      const syms = [...new Set(['EURUSD', 'XAUUSD', 'BTCUSD', ...d.instruments.filter((i) => i.is_active).map((i) => i.symbol)])];
      AF.setTop({ title: 'Market Analysis', sub: 'Your manual analysis workspace, saved by instrument and date', actions: `<a class="btn pri" href="#analysis/new/${anSym === 'all' ? 'EURUSD' : anSym}">${icon('plus')}<span class="act-label">New analysis</span></a>` });
      const r = await AF.get('/api/analyses' + (anSym !== 'all' ? '?symbol=' + anSym : ''));
      view.innerHTML = `${AF.notice('info', '<b>Manual analysis.</b> No live market data is connected to this workspace — it shows only the levels, scenarios and notes you write. There are no predictions or signals here.')}
        <div class="tabs" style="margin-top:16px">${[['all', 'All'], ...syms.map((s) => [s, s])].map(([k, l]) => `<button data-s="${k}" class="${anSym === k ? 'on' : ''}">${l}</button>`).join('')}</div>
        ${r.analyses.length ? `<div class="grid g3">${r.analyses.map((a) => `<a class="card" href="#analysis/${a.id}" style="color:inherit;display:block">
            <div class="row between"><div class="row"><b style="font-size:15px">${esc(a.symbol)}</b>${a.bias ? `<span class="chip ${a.bias === 'bullish' ? 'win' : a.bias === 'bearish' ? 'loss' : ''}">${AF.cap(a.bias)}</span>` : ''}${a.timeframe ? `<span class="chip">${esc(a.timeframe)}</span>` : ''}</div><span class="muted small">${AF.plainDate(a.analysis_date)}</span></div>
            ${a.key_levels ? `<p class="small" style="margin:10px 0 0;color:#CBD5E1"><span class="faint">Key levels:</span> ${esc(a.key_levels.slice(0, 140))}</p>` : ''}
            ${a.invalidation_level ? `<p class="small" style="margin:6px 0 0"><span class="faint">Invalidation:</span> ${esc(a.invalidation_level)}</p>` : ''}
            ${a.review ? '<span class="chip gold" style="margin-top:10px">Reviewed</span>' : ''}</a>`).join('')}</div>`
        : `<div class="card">${AF.empty('analysis', 'No saved analysis yet', 'Before each session, write down your bias, key levels, both scenarios and what would prove you wrong. Then review it afterwards.', `<a class="btn pri" href="#analysis/new/${anSym === 'all' ? 'EURUSD' : anSym}">${icon('plus')}Start an analysis</a>`)}</div>`}`;
      view.querySelectorAll('[data-s]').forEach((b) => (b.onclick = () => { anSym = b.dataset.s; AF.pages.analysis.render(view, []); }));
    },
  };
  async function analysisForm(view, id, sym) {
    const d = AF.state.data;
    let a = null;
    if (id !== 'new') { a = (await AF.get('/api/analyses')).analyses.find((x) => x.id === id); if (!a) throw new Error('Analysis not found.'); }
    const symbol = a ? a.symbol : sym || 'EURUSD';
    const date = a ? a.analysis_date : AF.ymd();
    AF.setTop({ title: a ? `${a.symbol} analysis` : 'New analysis', sub: 'Manual analysis · no live data', actions: `<a class="btn ghost" href="#analysis">Back</a>${a ? `<button class="btn danger icon" data-act="delAnalysis" data-id="${a.id}" aria-label="Delete">${icon('trash')}</button>` : ''}` });
    const sameDay = d.trades.filter((t) => t.symbol === symbol && AFStats.dayKey(t.opened, AF.tz()) === String(date).slice(0, 10));
    view.innerHTML = `<form id="af"><div class="grid g-wide"><div>
      <fieldset><legend>Context</legend><div class="fgrid">
        <label class="f"><span>Instrument</span><select name="symbol">${AF.opts([...new Set([...d.instruments.map((i) => i.symbol), symbol])], symbol)}</select></label>
        <label class="f"><span>Date</span><input type="date" name="analysis_date" value="${esc(String(date).slice(0, 10))}" required></label>
        <label class="f"><span>Main timeframe</span><select name="timeframe">${AF.opts(['MN', 'W1', 'D1', 'H4', 'H1', 'M30', 'M15', 'M5', 'M1'], a ? a.timeframe : 'H1', { blank: '—' })}</select></label>
        <div class="f"><span style="display:block;font-size:12px;font-weight:600;color:#CBD5E1;margin-bottom:6px">Market bias</span><div class="pills">${['bullish', 'bearish', 'neutral'].map((b) => `<label class="pill"><input type="radio" name="bias" value="${b}" ${a && a.bias === b ? 'checked' : ''}><span>${AF.cap(b)}</span></label>`).join('')}</div></div>
        <label class="f"><span>Invalidation level</span><input name="invalidation_level" value="${esc(a ? a.invalidation_level || '' : '')}" placeholder="Price that proves the bias wrong"></label>
      </div></fieldset>
      <fieldset><legend>Levels and scenarios</legend><div class="fgrid c2">${A_TEXT.map(([k, l, ph]) => `<label class="f"><span>${l}</span><textarea name="${k}" rows="3" placeholder="${esc(ph)}">${esc(a ? a[k] || '' : '')}</textarea></label>`).join('')}</div></fieldset>
      <div class="formbar"><a class="btn" href="#analysis">Cancel</a><button class="btn pri" id="afSave">${icon('check')}Save analysis</button></div></div>
      <div class="stack"><div class="card"><h3 style="margin-bottom:10px">Checklist for good analysis</h3><ul class="objectives">${['Start from the higher timeframe and work down.', 'Mark where liquidity is likely resting (equal highs/lows, session extremes).', 'Write BOTH scenarios — you are preparing, not predicting.', 'Define the price that invalidates your bias before the session starts.', 'Check today\'s high-impact news for the currencies involved.', 'Review it afterwards: what did the market actually do?'].map((x) => `<li>${icon('check')}<span>${x}</span></li>`).join('')}</ul></div>
        <div class="card"><h3 style="margin-bottom:6px">Trades on this day</h3><p class="muted small">${esc(symbol)} trades opened on ${AF.plainDate(date)}</p>${sameDay.length ? `<div class="list">${sameDay.map((t) => `<a class="li click" href="#journal/${t.id}" style="color:inherit"><span class="chip ${t.direction}">${AF.cap(t.direction)}</span><div class="grow"><b>${AF.time(t.opened)}</b><small>${n(t.lot_size)} lots</small></div>${t.status === 'closed' ? `<b class="${AF.tone(t.net_pnl)}">${money(t.net_pnl, undefined, { sign: true })}</b>` : '<span class="chip open">Open</span>'}</a>`).join('')}</div>` : '<p class="faint small" style="margin:0">None recorded.</p>'}</div></div></div></form>`;
    view.querySelector('#af').onsubmit = (e) => {
      e.preventDefault();
      AF.busy(view.querySelector('#afSave'), async () => {
        const v = AF.formValues(e.target);
        if (a) await AF.put('/api/analyses/' + a.id, v); else await AF.post('/api/analyses', v);
        AF.toast('Analysis saved', 'good'); anSym = v.symbol; location.hash = 'analysis';
      });
    };
  }
  AF.acts.delAnalysis = async (b) => {
    if (!(await AF.confirm('Delete this analysis?', 'This cannot be undone.', { ok: 'Delete', danger: true }))) return;
    await AF.busy(b, async () => { await AF.del('/api/analyses/' + b.dataset.id); AF.toast('Analysis deleted'); location.hash = 'analysis'; });
  };

  /* =================== TRADING PLAN =================== */
  const TEMPLATE = {
    instruments: ['EURUSD', 'XAUUSD', 'BTCUSD'], sessions: ['london', 'london_ny', 'newyork'],
    strategy: 'One strategy, three markets: H1 direction → M15 setup → M5 execution.',
    entry_conditions: '1. H1 shows a clear direction from market structure (higher highs and higher lows for buys, lower highs and lower lows for sells).\n2. On M15, price pulls back into a zone in the H1 direction (order block or fair value gap), ideally after sweeping nearby liquidity.\n3. On M5, a break of structure in the H1 direction plus a confirming candle (engulfing or rejection).\n4. No high-impact news for the currency in the next 30 minutes.',
    stop_rules: 'Stop-loss goes beyond the M5/M15 swing that would prove the idea wrong — never placed by money alone. Once placed, the stop is never widened.',
    target_rules: 'Target the next liquidity pool or opposing zone, with at least 1:2 reward-to-risk. If the nearest target gives less than 1:2, skip the trade.',
    risk_per_trade: 0.5, max_trades_per_day: 2, max_daily_loss_pct: 1.5, max_weekly_loss_pct: 3, max_drawdown_pct: 8, max_consecutive_losses: 3,
    revenge_rules: 'After a loss I wait at least 30 minutes before looking for another trade. After two losses in a day I stop for the day. I never increase lot size to win back a loss.',
    overtrading_rules: 'Maximum two trades per day. No trade unless every checklist item is ticked. If I catch myself searching for a setup, I close the platform.',
    other_rules: 'No trading on Friday afternoon or within 30 minutes of high-impact news. Bitcoin positions are reduced or closed before the weekend.',
    checklist: ['H1 direction is clear from structure', 'Price has pulled back into an M15 zone in the H1 direction', 'Liquidity has been swept (or is clearly the target)', 'M5 confirmation: break of structure + confirming candle', 'Stop-loss is beyond the invalidation swing', 'Reward-to-risk is at least 1:2', 'Position size calculated for my risk %', 'No high-impact news in the next 30 minutes', 'I am calm and not trying to win back a loss'],
  };
  let planEdit = false;
  AF.pages.plan = {
    title: 'Trading Plan',
    async render(view) {
      const { plan } = await AF.get('/api/plan');
      const p = plan || {};
      if (!plan && !planEdit) planEdit = true;
      AF.setTop({ title: 'Trading Plan', sub: plan ? `Last updated ${AF.date(plan.updated_at)}${plan.reviewed_at ? ` · reviewed ${AF.dt(plan.reviewed_at)}` : ''}` : 'Write the rules you trade by', actions: planEdit ? '' : `<button class="btn" data-act="planEdit">${icon('edit')}<span class="act-label">Edit plan</span></button>` });
      if (planEdit) return planForm(view, p, !plan);
      const sec = (title, body) => (body ? `<div class="card"><h3 style="margin-bottom:8px">${title}</h3><div class="prose">${esc(body)}</div></div>` : '');
      const lim = (l, v, unit) => `<div class="kpi"><span>${l}</span><b>${v !== null && v !== undefined ? esc(Number(v)) + unit : '—'}</b></div>`;
      view.innerHTML = `<div class="grid g-wide"><div class="stack">
          <div class="card hl"><div class="row between"><div><h2>Review before you trade</h2><p class="muted" style="margin:6px 0 0">Read your rules, then run the checklist on the right before every trade.</p></div><button class="btn gold" data-act="planReviewed">${icon('check')}I have reviewed my plan</button></div></div>
          <div class="card"><h3 style="margin-bottom:10px">Markets and sessions</h3><div class="row">${(p.instruments || []).map((s) => `<span class="chip pur">${esc(s)}</span>`).join('') || '<span class="muted">No instruments chosen</span>'}</div><div class="row" style="margin-top:8px">${(p.sessions || []).map((s) => `<span class="chip">${esc(AFStats.SESSIONS[s])}</span>`).join('')}</div></div>
          ${sec('Trading strategy', p.strategy)}${sec('Entry conditions', p.entry_conditions)}${sec('Stop-loss rules', p.stop_rules)}${sec('Take-profit rules', p.target_rules)}
          <div class="card"><h3 style="margin-bottom:12px">Risk limits</h3><div class="kpis">${lim('Risk per trade', p.risk_per_trade, '%')}${lim('Max trades per day', p.max_trades_per_day, '')}${lim('Max daily loss', p.max_daily_loss_pct, '%')}${lim('Max weekly loss', p.max_weekly_loss_pct, '%')}${lim('Max drawdown', p.max_drawdown_pct, '%')}${lim('Max losses in a row', p.max_consecutive_losses, '')}</div></div>
          ${sec('Rules against revenge trading', p.revenge_rules)}${sec('Rules against overtrading', p.overtrading_rules)}${sec('Other rules', p.other_rules)}
        </div>
        <div><div class="card sticky-side" id="runner"></div></div></div>`;
      checklistRunner(view.querySelector('#runner'), p.checklist || []);
    },
  };
  function checklistRunner(el, items) {
    if (!items.length) { el.innerHTML = `<h3>Pre-trade checklist</h3><p class="muted small" style="margin:8px 0 0">Add checklist items to your plan to use this before each trade.</p>`; return; }
    el.innerHTML = `<header style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><h3>Pre-trade checklist</h3><span class="chip" id="ckCount">0 / ${items.length}</span></header>
      <ul class="check-list">${items.map((it, i) => `<li><input type="checkbox" id="pc${i}"><label for="pc${i}">${esc(it)}</label></li>`).join('')}</ul>
      <div id="ckRes" style="margin-top:12px"></div>`;
    const upd = () => {
      const boxes = [...el.querySelectorAll('input')], k = boxes.filter((b) => b.checked).length;
      el.querySelector('#ckCount').textContent = `${k} / ${items.length}`;
      el.querySelector('#ckCount').className = 'chip ' + (k === items.length ? 'gold' : '');
      el.querySelector('#ckRes').innerHTML = k === items.length ? `${AF.notice('good', '<b>Every condition is met.</b> Size the position for your risk and take the trade as planned.')}<a class="btn pri block" style="margin-top:10px" href="#journal/new">${icon('plus')}Record this trade</a>`
        : AF.notice('warn', `<b>${items.length - k} condition${items.length - k > 1 ? 's are' : ' is'} not met.</b> Your plan says no trade until every box is ticked.`);
    };
    el.addEventListener('change', upd); upd();
  }
  function planForm(view, p, isNew) {
    const d = AF.state.data;
    const syms = [...new Set([...d.instruments.map((i) => i.symbol), ...(p.instruments || [])])];
    const ta = (k, l, rows = 4) => `<label class="f full"><span>${l}</span><textarea name="${k}" rows="${rows}">${esc(p[k] || '')}</textarea></label>`;
    const nm = (k, l, unit, step = '0.1') => `<label class="f"><span>${l} <em>${unit}</em></span><input name="${k}" data-type="number" inputmode="decimal" step="${step}" value="${p[k] !== null && p[k] !== undefined ? esc(Number(p[k])) : ''}"></label>`;
    AF.setTop({ title: isNew ? 'Write your trading plan' : 'Edit trading plan', sub: 'Your rules, in your words', actions: isNew ? `<button class="btn gold" id="tpl">${icon('copy')}<span class="act-label">Use H1 → M15 → M5 template</span></button>` : '' });
    view.innerHTML = `<form id="pf">
      <fieldset><legend>Markets and sessions</legend>
        <div class="f"><span style="display:block;font-size:12px;font-weight:600;color:#CBD5E1;margin-bottom:8px">Preferred instruments</span><div class="pills">${syms.map((s) => `<label class="pill"><input type="checkbox" name="instruments" value="${esc(s)}" data-type="list" ${(p.instruments || []).includes(s) ? 'checked' : ''}><span>${esc(s)}</span></label>`).join('')}</div></div>
        <div class="f" style="margin-top:14px"><span style="display:block;font-size:12px;font-weight:600;color:#CBD5E1;margin-bottom:8px">Preferred trading sessions</span><div class="pills">${Object.entries(AFStats.SESSIONS).map(([k, l]) => `<label class="pill"><input type="checkbox" name="sessions" value="${k}" data-type="list" ${(p.sessions || []).includes(k) ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div></div>
      </fieldset>
      <fieldset><legend>Strategy and execution</legend><div class="fgrid c2">${ta('strategy', 'Trading strategy', 2)}${ta('entry_conditions', 'Entry conditions', 6)}${ta('stop_rules', 'Stop-loss rules')}${ta('target_rules', 'Take-profit rules')}</div></fieldset>
      <fieldset><legend>Risk limits</legend><div class="fgrid">${nm('risk_per_trade', 'Risk per trade', '% of balance', '0.05')}${nm('max_trades_per_day', 'Maximum trades per day', '', '1')}${nm('max_daily_loss_pct', 'Maximum daily loss', '%')}${nm('max_weekly_loss_pct', 'Maximum weekly loss', '%')}${nm('max_drawdown_pct', 'Maximum drawdown', '%')}${nm('max_consecutive_losses', 'Stop after this many losses in a row', '', '1')}</div></fieldset>
      <fieldset><legend>Discipline rules</legend><div class="fgrid c2">${ta('revenge_rules', 'Rules against revenge trading')}${ta('overtrading_rules', 'Rules against overtrading')}${ta('other_rules', 'Other rules')}</div></fieldset>
      <fieldset><legend>Pre-trade checklist <small>shown on every new trade</small></legend><div id="ckEd"></div><button type="button" class="btn sm" id="ckAdd" style="margin-top:10px">${icon('plus')}Add item</button></fieldset>
      <div class="formbar">${isNew ? '' : '<button type="button" class="btn" id="pfCancel">Cancel</button>'}<button class="btn pri" id="pfSave">${icon('check')}Save trading plan</button></div></form>`;
    let items = [...(p.checklist || [])];
    const drawCk = () => {
      view.querySelector('#ckEd').innerHTML = items.length ? items.map((it, i) => `<div class="row nowrap" style="margin-bottom:8px"><span class="faint" style="width:22px;text-align:right">${i + 1}.</span><input data-ck="${i}" value="${esc(it)}" maxlength="200"><button type="button" class="btn sm icon ghost" data-ckrm="${i}" aria-label="Remove">${icon('x')}</button></div>`).join('') : '<p class="muted small" style="margin:0">No items yet.</p>';
      view.querySelectorAll('[data-ck]').forEach((inp) => (inp.oninput = () => { items[+inp.dataset.ck] = inp.value; }));
      view.querySelectorAll('[data-ckrm]').forEach((b) => (b.onclick = () => { items.splice(+b.dataset.ckrm, 1); drawCk(); }));
    };
    drawCk();
    view.querySelector('#ckAdd').onclick = () => { items.push(''); drawCk(); const ins = view.querySelectorAll('[data-ck]'); ins[ins.length - 1].focus(); };
    const tpl = document.getElementById('tpl');
    if (tpl) tpl.onclick = () => { planForm(view, { ...TEMPLATE }, true); AF.toast('Template filled in — edit it so every rule is truly yours, then save.'); };
    const cancel = view.querySelector('#pfCancel'); if (cancel) cancel.onclick = () => { planEdit = false; AF.pages.plan.render(view); };
    view.querySelector('#pf').onsubmit = (e) => {
      e.preventDefault();
      AF.busy(view.querySelector('#pfSave'), async () => {
        const v = AF.formValues(e.target);
        v.checklist = items.map((s) => s.trim()).filter(Boolean);
        await AF.put('/api/plan', v);
        AF.invalidate(); planEdit = false; AF.toast('Trading plan saved', 'good'); AF.pages.plan.render(view);
      });
    };
  }
  AF.acts.planEdit = () => { planEdit = true; AF.route(); };
  AF.acts.planReviewed = (b) => AF.busy(b, async () => { await AF.post('/api/plan/reviewed'); AF.toast('Plan review recorded', 'good'); AF.route(); });

  /* =================== RISK MANAGEMENT =================== */
  let calcTab = 'position';
  const CALCS = [['position', 'Position size'], ['pip', 'Pip value'], ['riskpct', 'Risk percentage'], ['rr', 'Risk-to-reward'], ['sl', 'Stop-loss'], ['tp', 'Take-profit'], ['margin', 'Margin'], ['dd', 'Drawdown'], ['comp', 'Compounding'], ['ruin', 'Risk of ruin']];
  AF.pages.risk = {
    title: 'Risk Management',
    async render(view, args) {
      const d = AF.state.data;
      if (args[0] && CALCS.some((c) => c[0] === args[0])) calcTab = args[0];
      AF.setTop({ title: 'Risk Management', sub: 'Your limits, your exposure and the calculators that keep risk under control' });
      const hasAcc = d.accounts.length > 0;
      let status = '';
      if (hasAcc) {
        const x = AF.derive();
        const p = d.plan || {};
        const tz = x.tz;
        const today = AFStats.periodRange('today', tz), week = AFStats.periodRange('week', tz);
        const closedIn = (r) => x.all.filter((t) => t.status === 'closed' && AFStats.inRange(t.closed, r));
        const balAt = (from) => { const pt = x.curveAll.filter((q) => q.t < from).pop() || x.curveAll[0]; return pt ? pt.balance : 0; };
        const dayNet = AFStats.sum(closedIn(today).map((t) => t.net_pnl)), weekNet = AFStats.sum(closedIn(week).map((t) => t.net_pnl));
        const dayBal = balAt(today.from), weekBal = balAt(week.from);
        const tradesToday = x.all.filter((t) => AFStats.inRange(t.opened, today)).length;
        const streak = AFStats.summarize(x.all).currentStreak;
        const meter = (label, used, limit, fmtUsed, fmtLimit) => {
          if (!limit) return `<div><div class="meter"><span>${label}</span><b>${fmtUsed}</b></div><div class="progress"><i style="width:0"></i></div><div class="tiny faint" style="margin-top:4px">No limit set in your trading plan</div></div>`;
          const r = Math.max(0, used) / limit; const cls = r >= 1 ? 'red' : r >= 0.75 ? 'gold' : 'green';
          return `<div><div class="meter"><span>${label}</span><b>${fmtUsed} <span class="faint">/ ${fmtLimit}</span></b></div><div class="progress ${cls}"><i style="width:${Math.min(100, r * 100)}%"></i></div><div class="tiny ${r >= 1 ? 'neg' : 'faint'}" style="margin-top:4px">${r >= 1 ? 'Limit reached — your plan says stop.' : r >= 0.75 ? 'Close to your limit.' : 'Within your limit.'}</div></div>`;
        };
        const dayLossPct = dayBal > 0 && dayNet < 0 ? -dayNet / dayBal * 100 : 0, weekLossPct = weekBal > 0 && weekNet < 0 ? -weekNet / weekBal * 100 : 0;
        const openRisk = x.open.reduce((s, t) => s + (t.risk_amount || 0), 0);
        const risks = x.all.filter((t) => t.risk_percent !== null).map((t) => t.risk_percent);
        const over = p.risk_per_trade ? x.all.filter((t) => t.risk_percent !== null && t.risk_percent > Number(p.risk_per_trade) + 1e-9).length : null;
        const noSl = x.all.filter((t) => t.stop_loss === null).length;
        status = `<div class="grid g-wide"><div class="card"><header><div><h3>Today against your limits</h3><div class="sub">${esc(x.accounts.length === 1 ? x.accounts[0].name : 'All accounts')} · limits from your <a href="#plan">trading plan</a></div></div></header>
            <div class="grid g2" style="gap:18px">
              ${meter('Daily loss', dayLossPct, Number(p.max_daily_loss_pct) || 0, `${n(dayLossPct)}%`, `${n(p.max_daily_loss_pct)}%`)}
              ${meter('Weekly loss', weekLossPct, Number(p.max_weekly_loss_pct) || 0, `${n(weekLossPct)}%`, `${n(p.max_weekly_loss_pct)}%`)}
              ${meter('Trades today', tradesToday, Number(p.max_trades_per_day) || 0, String(tradesToday), String(p.max_trades_per_day))}
              ${meter('Losses in a row', streak.kind === 'loss' ? streak.n : 0, Number(p.max_consecutive_losses) || 0, String(streak.kind === 'loss' ? streak.n : 0), String(p.max_consecutive_losses))}
              ${meter('Drawdown from peak', x.ddAll.currentPct * 100, Number(p.max_drawdown_pct) || 0, `${n(x.ddAll.currentPct * 100)}%`, `${n(p.max_drawdown_pct)}%`)}
              <div><div class="meter"><span>Today's realised P/L</span><b class="${AF.tone(dayNet)}">${money(dayNet, x.ccy, { sign: true })}</b></div><div class="meter"><span>This week</span><b class="${AF.tone(weekNet)}">${money(weekNet, x.ccy, { sign: true })}</b></div></div>
            </div></div>
          <div class="card"><header><h3>Risk discipline · all time</h3></header><div class="list">
            <div class="li"><div class="grow"><b>Average risk per trade</b><small>Plan: ${p.risk_per_trade ? n(p.risk_per_trade) + '%' : 'not set'}</small></div><b>${risks.length ? n(AFStats.mean(risks)) + '%' : '—'}</b></div>
            <div class="li"><div class="grow"><b>Highest risk on one trade</b></div><b>${risks.length ? n(Math.max(...risks)) + '%' : '—'}</b></div>
            <div class="li"><div class="grow"><b>Trades above plan risk</b></div><b class="${over ? 'neg' : ''}">${over === null ? '—' : over}</b></div>
            <div class="li"><div class="grow"><b>Trades without a stop-loss</b></div><b class="${noSl ? 'neg' : ''}">${noSl}</b></div>
            <div class="li"><div class="grow"><b>Open trades</b><small>${x.open.length ? x.open.map((t) => `${t.symbol} ${t.direction}`).join(', ') : 'None'}</small></div><b>${x.open.length ? money(openRisk, x.ccy) + ' at risk' : '—'}</b></div></div>
            ${x.open.length > 1 ? `<div style="margin-top:10px">${AF.notice('warn', 'EURUSD, XAUUSD and BTCUSD are all priced in US dollars. Open positions in the same direction can move together when the dollar moves — treat them as related risk.')}</div>` : ''}</div></div>`;
      }
      view.innerHTML = `${status}
        <div class="section-title"><h2>Trading calculators</h2><span class="muted small">Using your instruments' contract specifications</span></div>
        <div class="tabs">${CALCS.map(([k, l]) => `<button data-c="${k}" class="${calcTab === k ? 'on' : ''}">${l}</button>`).join('')}</div>
        <div id="calc"></div>`;
      view.querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => { calcTab = b.dataset.c; view.querySelectorAll('[data-c]').forEach((x) => x.classList.toggle('on', x === b)); drawCalc(view.querySelector('#calc')); }));
      drawCalc(view.querySelector('#calc'));
    },
  };
  function drawCalc(el) {
    const d = AF.state.data;
    const acc = d.accounts.find((a) => a.is_default) || d.accounts[0];
    const ccy = acc ? acc.currency : 'USD', bal = acc ? acc.balance : '';
    const insts = d.instruments.filter((i) => i.is_active);
    const plan = d.plan || {};
    const instSel = `<label class="f"><span>Instrument</span><select name="inst">${AF.opts(insts.map((i) => [i.id, i.symbol]))}</select></label>`;
    const dirSel = `<div class="f"><span style="display:block;font-size:12px;font-weight:600;color:#CBD5E1;margin-bottom:6px">Direction</span><div class="choice"><label><input type="radio" name="direction" value="buy" checked><span>Buy</span></label><label><input type="radio" name="direction" value="sell"><span>Sell</span></label></div></div>`;
    const inp = (name, label, val = '', unit = '') => `<label class="f"><span>${label}${unit ? ` <em>${unit}</em>` : ''}</span><input name="${name}" data-type="number" inputmode="decimal" value="${esc(val)}"></label>`;
    const rate = `<label class="f" data-rate hidden><span>Quote → ${esc(ccy)} rate</span><input name="rate" data-type="number" inputmode="decimal"><div class="hint">Needed when the quote currency is not ${esc(ccy)}.</div></label>`;
    const F = {
      position: { title: 'Position size', explain: 'How many lots to trade so that, if the stop-loss is hit, you lose exactly the amount you planned — never more. The result is rounded DOWN to your broker\'s lot step.',
        fields: instSel + inp('balance', 'Account balance', bal, ccy) + inp('riskPct', 'Risk per trade', plan.risk_per_trade || 1, '%') + inp('entry', 'Entry price') + inp('stop', 'Stop-loss price') + rate },
      pip: { title: 'Pip value', explain: 'What one pip (and one tick) is worth for a given lot size. Notice how different it is for EURUSD, XAUUSD and BTCUSD.', fields: instSel + inp('lots', 'Lot size', 1) + inp('price', 'Current price', '', '(only for conversion)') + rate },
      riskpct: { title: 'Risk percentage', explain: 'Given a position you are about to take, how much of your account is at risk?', fields: instSel + inp('balance', 'Account balance', bal, ccy) + inp('lots', 'Lot size') + inp('entry', 'Entry price') + inp('stop', 'Stop-loss price') + rate },
      rr: { title: 'Risk-to-reward', explain: 'Compares the distance to your target with the distance to your stop. The break-even win rate tells you how often such trades must win just to break even (before costs).', fields: dirSel + inp('entry', 'Entry price') + inp('stop', 'Stop-loss price') + inp('target', 'Take-profit price') },
      sl: { title: 'Stop-loss price', explain: 'If your lot size is fixed, where must the stop be so you only lose the amount you chose? Use this to check a stop — never to move a stop just to fit a bigger position.', fields: instSel + dirSel + inp('entry', 'Entry price') + inp('lots', 'Lot size') + inp('risk', 'Money to risk', '', ccy) + rate },
      tp: { title: 'Take-profit price', explain: 'Where the target must be to achieve a chosen reward-to-risk.', fields: instSel + dirSel + inp('entry', 'Entry price') + inp('stop', 'Stop-loss price') + inp('ratio', 'Reward-to-risk', 2, '(e.g. 2 for 1:2)') },
      margin: { title: 'Margin required', explain: 'Margin is the deposit your broker holds while a position is open. It is not your risk — your risk is set by your stop-loss. Brokers may use different leverage for gold and crypto.', fields: instSel + inp('lots', 'Lot size', 1) + inp('price', 'Price') + inp('leverage', 'Leverage', (acc && acc.leverage) || 100, '1 : x') + rate },
      dd: { title: 'Drawdown and recovery', explain: 'Losses and the gains needed to recover them are not symmetrical: the deeper the drawdown, the harder the climb back.', fields: inp('peak', 'Peak balance', '', ccy) + inp('current', 'Current balance', bal, ccy) },
      comp: { title: 'Compounding', explain: 'Shows how a constant return per period compounds. It is arithmetic, not a forecast: real trading returns are uneven and include losing periods.', fields: inp('start', 'Starting balance', bal, ccy) + inp('ratePct', 'Return per period', 2, '%') + inp('periods', 'Number of periods', 12) + inp('contribution', 'Added each period', 0, ccy) },
      ruin: { title: 'Risk of ruin (simulation)', explain: 'Runs 2,000 random sequences of 500 trades with your win rate, average reward and risk per trade, and counts how often the account loses the chosen share. It shows how risk size changes survival — it does not predict your results.', fields: inp('winRate', 'Win rate', 45, '%') + inp('rewardR', 'Average win', 2, 'in R') + inp('riskPct', 'Risk per trade', plan.risk_per_trade || 1, '%') + inp('ruinPct', 'Ruin means losing', 50, '% of the account') },
    }[calcTab];
    el.innerHTML = `<div class="grid g-wide"><div class="card"><header><div><h3>${F.title}</h3><div class="sub">${F.explain}</div></div></header><form id="cf" class="fgrid">${F.fields}</form><div id="cres" style="margin-top:16px"></div></div>
      <div class="card" id="cinfo"></div></div>`;
    const form = el.querySelector('#cf');
    const instOf = (v) => d.instruments.find((i) => i.id === v.inst);
    const info = (i) => {
      el.querySelector('#cinfo').innerHTML = i ? `<h3 style="margin-bottom:10px">${esc(i.symbol)} specification</h3><div class="kv">
        <div><span>Contract size</span><b>${n(Number(i.contract_size), 0)}</b></div><div><span>Quote currency</span><b>${esc(i.quote_currency)}</b></div><div><span>Digits</span><b>${i.digits}</b></div>
        <div><span>Tick size</span><b>${Number(i.tick_size)}</b></div><div><span>Pip size</span><b>${Number(i.pip_size)}</b></div><div><span>Lot step</span><b>${Number(i.lot_step)}</b></div>
        <div><span>Min lot</span><b>${Number(i.min_lot)}</b></div><div><span>Max lot</span><b>${Number(i.max_lot)}</b></div><div><span>Value per pip, 1 lot</span><b>${esc(i.quote_currency)} ${n(Number(i.contract_size) * Number(i.pip_size))}</b></div></div>
        <p class="muted small" style="margin:12px 0 0">${esc(i.notes || '')}</p><a class="btn sm" style="margin-top:12px" href="#settings/instruments">${icon('edit')}Match my broker</a>`
        : `<h3 style="margin-bottom:10px">How to use it</h3><p class="muted small">${F.explain}</p>`;
    };
    const res = (rows, formula, warn = []) => `<div class="kpis">${rows.map(([l, v, cls]) => AF.kpi(l, v, '', cls || '')).join('')}</div>${formula ? `<div class="formula-box" style="margin-top:12px">${esc(formula)}</div>` : ''}${warn.map((w) => `<div style="margin-top:10px">${AF.notice('warn', esc(w))}</div>`).join('')}`;
    const compute = () => {
      const v = AF.formValues(form); const i = instOf(v); const out = el.querySelector('#cres');
      let conv = 1;
      if (i) { const c = AFCalc.conversion(i, ccy, v.entry || v.price, v.rate); conv = c.rate; const rr = form.querySelector('[data-rate]'); if (rr) rr.hidden = !(i.quote_currency !== ccy && i.base_currency !== ccy); }
      info(['rr', 'dd', 'comp', 'ruin'].includes(calcTab) ? null : i);
      const errOut = (m) => { out.innerHTML = `<p class="muted small">${esc(m)}</p>`; };
      if (i && !isFinite(conv) && !['rr', 'tp'].includes(calcTab)) return errOut(`Enter the ${i.quote_currency} → ${ccy} rate to convert into your account currency.`);
      let r;
      switch (calcTab) {
        case 'position': r = AFCalc.positionSize({ inst: i, balance: v.balance, riskPct: v.riskPct, entry: v.entry, stop: v.stop, conv }); if (r.error) return errOut(r.error);
          out.innerHTML = res([['Position size', `${r.lots} lots`, 'accent'], ['Money at risk', money(r.actualRisk, ccy)], ['Actual risk', r.actualRiskPct !== null ? n(r.actualRiskPct) + '%' : '—'], ['Stop distance', `${n(r.pips, 1)} pips · ${n(r.ticks, 0)} ticks`], ['Loss per 1 lot at stop', money(r.lossPerLot, ccy)], ['Pip value at this size', money(r.pipValue, ccy, { dp: 4 })]], r.formula, r.warnings); break;
        case 'pip': if (!i || !v.lots) return errOut('Choose an instrument and lot size.');
          out.innerHTML = res([['Pip value', money(AFCalc.pipValue(i, v.lots, conv), ccy, { dp: 4 }), 'accent'], ['Tick value', money(AFCalc.tickValue(i, conv) * v.lots, ccy, { dp: 4 })], ['Pip size', String(Number(i.pip_size))], ['Per 1 lot', money(AFCalc.pipValue(i, 1, conv), ccy)]], `Pip value = contract size × pip size × lots × conversion = ${Number(i.contract_size)} × ${Number(i.pip_size)} × ${v.lots} × ${n(conv, 6)}`); break;
        case 'riskpct': r = AFCalc.riskFromPosition({ inst: i, balance: v.balance, lots: v.lots, entry: v.entry, stop: v.stop, conv }); if (r.error) return errOut(r.error);
          out.innerHTML = res([['Money at risk', money(r.risk, ccy), 'accent'], ['Risk of balance', r.pct !== null ? n(r.pct) + '%' : '—', r.pct > (Number(plan.risk_per_trade) || 2) ? 'neg' : ''], ['Plan limit', plan.risk_per_trade ? n(plan.risk_per_trade) + '%' : 'not set']], r.formula, plan.risk_per_trade && r.pct > Number(plan.risk_per_trade) ? ['This is more than your plan allows. Reduce the lot size.'] : []); break;
        case 'rr': r = AFCalc.riskReward(v); if (r.error) return errOut(r.error);
          out.innerHTML = res([['Reward-to-risk', `1 : ${n(r.ratio)}`, 'accent'], ['Break-even win rate', pct(r.breakevenWinRate, 1)], ['Risk distance', n(r.risk, 5)], ['Reward distance', n(r.reward, 5)]], r.formula, r.sideOk ? [] : ['The stop-loss or take-profit is on the wrong side of the entry for this direction.']); break;
        case 'sl': r = AFCalc.stopLossPrice({ inst: i, direction: v.direction, entry: v.entry, lots: v.lots, riskAmount: v.risk, conv }); if (r.error) return errOut(r.error);
          out.innerHTML = res([['Stop-loss price', String(r.price), 'accent'], ['Distance', `${n(r.pips, 1)} pips`]], r.formula, ['Check that this price is beyond the level that invalidates your idea. If it is not, reduce the lot size instead.']); break;
        case 'tp': r = AFCalc.takeProfitPrice({ inst: i, direction: v.direction, entry: v.entry, stop: v.stop, ratio: v.ratio }); if (r.error) return errOut(r.error);
          out.innerHTML = res([['Take-profit price', String(r.price), 'accent'], ['Distance', `${n(r.pips, 1)} pips`]], r.formula, ['Make sure the target is realistic — before the next major level or liquidity pool.']); break;
        case 'margin': r = AFCalc.margin({ inst: i, lots: v.lots, price: v.price, leverage: v.leverage, conv }); if (r.error) return errOut(r.error);
          out.innerHTML = res([['Margin required', money(r.margin, ccy), 'accent'], ['Position value', money(r.notional, ccy)], ['Leverage', `1 : ${n(v.leverage, 0)}`]], r.formula); break;
        case 'dd': r = AFCalc.drawdownCalc(v); if (r.error) return errOut(r.error);
          out.innerHTML = res([['Drawdown', `${n(r.pct)}%`, 'accent'], ['Amount', money(r.dd, ccy)], ['Gain needed to recover', r.recoveryPct !== null ? n(r.recoveryPct) + '%' : '—']], r.formula) +
            `<div class="tbl-wrap" style="margin-top:14px"><table><thead><tr><th>Losses in a row at ${n(plan.risk_per_trade || 1)}%</th><th class="n">Drawdown</th><th class="n">Gain to recover</th></tr></thead><tbody>${AFCalc.lossStreakTable(Number(plan.risk_per_trade) || 1, 10).filter((x) => [1, 2, 3, 5, 8, 10].includes(x.n)).map((x) => `<tr><td>${x.n}</td><td class="n">${n(x.dd)}%</td><td class="n">${n(x.recover)}%</td></tr>`).join('')}</tbody></table></div>`; break;
        case 'comp': r = AFCalc.compounding(v); if (r.error) return errOut(r.error);
          out.innerHTML = res([['Final balance', money(r.final, ccy), 'accent'], ['Growth from returns', n(r.growthPct) + '%'], ['Added by you', money(r.totalContrib, ccy)]], r.formula) + '<div id="compChart" style="margin-top:14px"></div>' +
            `<div class="tbl-wrap" style="margin-top:12px;max-height:260px;overflow-y:auto"><table><thead><tr><th>Period</th><th class="n">Return</th><th class="n">Balance</th></tr></thead><tbody>${r.rows.map((x) => `<tr><td>${x.i}</td><td class="n pos">${money(x.gain, ccy, { sign: true })}</td><td class="n">${money(x.balance, ccy)}</td></tr>`).join('')}</tbody></table></div>`;
          AFCharts.line(out.querySelector('#compChart'), { height: 180, series: [{ points: [{ y: Number(v.start), label: '0' }, ...r.rows.map((x) => ({ y: x.balance, label: String(x.i) }))], area: true, color: AFCharts.C.gold }], yFmt: (y) => money(y, ccy, { dp: 0 }) }); break;
        case 'ruin': r = AFCalc.riskOfRuin(v); if (r.error) return errOut(r.error);
          out.innerHTML = res([['Chance of losing ' + n(v.ruinPct, 0) + '%', `${n(r.probability, 1)}%`, r.probability > 5 ? 'neg' : 'accent'], ['Edge per trade', `${n(r.edgeR)} R`, r.edgeR > 0 ? '' : 'neg'], ['Simulated', `${r.runs} × ${r.trades} trades`]], 'Edge = win rate × average win (R) − loss rate × 1R', r.edgeR <= 0 ? ['With these numbers the strategy loses money on average. No risk size makes a negative edge safe.'] : []); break;
      }
    };
    form.addEventListener('input', compute); form.addEventListener('change', compute); form.onsubmit = (e) => e.preventDefault();
    compute();
  }

  /* =================== TRADING PSYCHOLOGY =================== */
  let psyTab = 'insights';
  AF.pages.psychology = {
    title: 'Trading Psychology',
    async render(view) {
      const d = AF.state.data;
      AF.setTop({ title: 'Trading Psychology', sub: 'How your state of mind shows up in your results', actions: `<button class="btn pri" data-act="newNote" data-kind="psychology">${icon('plus')}<span class="act-label">Journal entry</span></button>` });
      const tabs = `<div class="tabs">${[['insights', 'Insights from your trades'], ['journal', 'Psychology journal'], ['reviews', 'Daily & weekly reviews']].map(([k, l]) => `<button data-pt="${k}" class="${psyTab === k ? 'on' : ''}">${l}</button>`).join('')}</div>`;
      if (psyTab !== 'insights') {
        const kind = psyTab === 'journal' ? 'psychology' : '';
        const r = await AF.get('/api/notes' + (kind ? '?kind=psychology' : ''));
        const notes = psyTab === 'reviews' ? r.notes.filter((x) => ['daily', 'weekly', 'monthly'].includes(x.kind)) : r.notes;
        view.innerHTML = `${tabs}<div class="row" style="margin-bottom:14px">${psyTab === 'reviews' ? ['daily', 'weekly', 'monthly'].map((k) => `<button class="btn sm" data-act="newNote" data-kind="${k}">${icon('plus')}${AF.cap(k)} review</button>`).join('') : ''}</div>
          ${notes.length ? `<div class="stack">${notes.map((x) => `<div class="card"><div class="row between"><div class="row"><span class="chip pur">${AF.cap(x.kind)}</span>${x.mood ? `<span class="chip">${esc(x.mood)}</span>` : ''}<b>${esc(x.title || '')}</b></div><div class="row nowrap"><span class="muted small">${AF.plainDate(x.note_date)}</span><button class="btn sm icon ghost" data-act="editNote" data-id="${x.id}" aria-label="Edit">${icon('edit')}</button><button class="btn sm icon ghost" data-act="delNote" data-id="${x.id}" aria-label="Delete">${icon('trash')}</button></div></div><div class="prose" style="margin-top:10px">${esc(x.body)}</div></div>`).join('')}</div>`
          : `<div class="card">${AF.empty('note', psyTab === 'journal' ? 'No journal entries yet' : 'No reviews yet', psyTab === 'journal' ? 'Write about your mindset — before a session, after a hard day, whenever you notice a pattern.' : 'A short review at the end of each day and week is where most improvement comes from.')}</div>`}`;
        AF._notes = r.notes;
        view.querySelectorAll('[data-pt]').forEach((b) => (b.onclick = () => { psyTab = b.dataset.pt; AF.pages.psychology.render(view); }));
        return;
      }
      if (!d.accounts.length) { view.innerHTML = tabs + `<div class="card">${AF.empty('psychology', 'No trades yet', 'Record trades with your emotions before and after, and patterns will appear here.')}</div>`; bindPsy(view); return; }
      const x = AF.derive();
      const fb = AF.filterBar(() => AF.pages.psychology.render(view));
      const before = AFStats.byEmotion(x.closed, 'emotions_before'), after = AFStats.byEmotion(x.closed, 'emotions_after');
      const al = AFStats.afterLossTrades(x.all.filter((t) => AFStats.inRange(t.opened, x.range)), 30);
      const od = AFStats.overtradingDays(x.opened, x.tz, d.plan && d.plan.max_trades_per_day);
      const ratings = [5, 4, 3, 2, 1].map((r) => ({ key: r, ...AFStats.summarize(x.closed.filter((t) => t.rating === r)) })).filter((g) => g.trades);
      const recorded = x.closed.filter((t) => (t.emotions_before || []).length).length;
      const shifts = new Map();
      for (const t of x.closed) for (const a of t.emotions_before || []) for (const b of t.emotions_after || []) if (a !== b) shifts.set(`${a} → ${b}`, (shifts.get(`${a} → ${b}`) || 0) + 1);
      const topShifts = [...shifts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
      view.innerHTML = `${tabs}${fb.html}
        <div class="kpis">${AF.kpi('Emotions recorded', `${recorded} / ${x.summary.trades}`, 'closed trades with a "before" emotion')}${AF.kpi('Followed plan', x.summary.trades ? pct(x.summary.planFollowed / Math.max(1, x.summary.planFollowed + x.summary.planBroken), 0) : '—', `${x.summary.planBroken} rule break(s)`)}
          ${AF.kpi('Trades soon after a loss', String(al.trades.length), al.trades.length ? `net ${money(al.summary.netPnl, x.ccy, { sign: true })}` : 'within 30 minutes', al.trades.length ? 'accent' : '')}${AF.kpi('Days over trade limit', d.plan && d.plan.max_trades_per_day ? String(od.length) : '—', d.plan && d.plan.max_trades_per_day ? `limit ${d.plan.max_trades_per_day} per day` : 'set a limit in your plan')}</div>
        <div class="grid g2" style="margin-top:16px">
          <div class="card"><header><div><h3>Emotion before the trade → result</h3><div class="sub">Win rate and net P/L when each emotion was present</div></div></header><div id="psyChart"></div>${AF.groupTable(before, 'Emotion before', (g) => AF.cap(g.key))}</div>
          <div class="card"><header><div><h3>After the trade</h3><div class="sub">How trades left you feeling</div></div></header>${AF.groupTable(after, 'Emotion after', (g) => AF.cap(g.key))}
            ${topShifts.length ? `<div class="sep"></div><h4 style="margin-bottom:8px">Most common shifts</h4><div class="row" style="gap:6px">${topShifts.map(([k, v]) => `<span class="chip">${esc(k.split(' → ').map(AF.cap).join(' → '))} · ${v}</span>`).join('')}</div>` : ''}</div>
          <div class="card"><header><div><h3>Revenge-trading check</h3><div class="sub">Trades opened within 30 minutes of a losing trade closing</div></div></header>
            ${al.trades.length ? `${AF.notice(al.summary.netPnl < 0 ? 'bad' : 'warn', `${al.trades.length} trade(s), win rate ${pct(al.summary.winRate)}, net <b>${money(al.summary.netPnl, x.ccy, { sign: true })}</b>. Compare that with your overall win rate of ${pct(x.summary.winRate)}.`)}<div style="margin-top:12px">${AF.tradeTable(al.trades.slice(-8).reverse())}</div>` : AF.notice('good', 'No trades were opened within 30 minutes of a loss in this period.')}</div>
          <div class="card"><header><div><h3>Discipline</h3><div class="sub">Plan compliance and execution quality</div></div></header>${AF.groupTable(AFStats.byPlan(x.closed), 'Trades that')}
            ${ratings.length ? `<div class="sep"></div><h4 style="margin-bottom:8px">By execution rating</h4>${AF.groupTable(ratings, 'Rating', (g) => '★'.repeat(g.key))}` : ''}
            ${od.length ? `<div class="sep"></div>${AF.notice('warn', `Over your daily trade limit on: ${od.slice(0, 8).map((o) => `${AF.plainDate(o.day)} (${o.n})`).join(', ')}`)}` : ''}</div>
        </div>
        <div class="card" style="margin-top:16px"><header><div><h3>Learn more</h3><div class="sub">Trading Academy · Module 9: Trading psychology</div></div><a class="btn sm" href="#academy">Open academy</a></header>
          <p class="muted small" style="margin:0">Patience, discipline, fear and greed, revenge trading, overtrading, FOMO, accepting losses, emotional regulation, confidence, consistency and routines.</p></div>`;
      fb.bind(view); bindPsy(view);
      AFCharts.bars(view.querySelector('#psyChart'), { items: before.map((g) => ({ label: AF.cap(g.key), value: (g.winRate || 0) * 100, color: ['calm', 'patient', 'confident', 'disciplined'].includes(g.key) ? AFCharts.C.purple : AFCharts.C.gold, tip: `<b>${pct(g.winRate)} win rate</b>${AF.cap(g.key)} · ${g.trades} trades · ${money(g.netPnl, x.ccy, { sign: true })}` })), yFmt: (v) => Math.round(v) + '%', height: 200, empty: 'Select emotions on your trades to see this chart.' });
    },
  };
  function bindPsy(view) { view.querySelectorAll('[data-pt]').forEach((b) => (b.onclick = () => { psyTab = b.dataset.pt; AF.pages.psychology.render(view); })); }
  const noteForm = (x = {}) => `<form id="nf"><div class="fgrid">
    <label class="f"><span>Type</span><select name="kind">${AF.opts([['psychology', 'Psychology'], ['daily', 'Daily review'], ['weekly', 'Weekly review'], ['monthly', 'Monthly review'], ['lesson', 'Lesson learned'], ['general', 'General']], x.kind || 'psychology')}</select></label>
    <label class="f"><span>Date</span><input type="date" name="note_date" value="${esc(x.note_date || AF.ymd())}" required></label>
    <label class="f"><span>Mood <em>(optional)</em></span><input name="mood" value="${esc(x.mood || '')}" maxlength="30" placeholder="e.g. focused, tired"></label>
    <label class="f full"><span>Title <em>(optional)</em></span><input name="title" value="${esc(x.title || '')}" maxlength="120"></label>
    <label class="f full"><span>Entry</span><textarea name="body" rows="8" required placeholder="${x.kind === 'weekly' ? 'What went well this week? What rules did I break? What will I focus on next week?' : x.kind === 'daily' ? 'Did I follow my plan today? Best and worst decision? One thing to improve tomorrow.' : 'What am I feeling and why? How is it affecting my trading?'}">${esc(x.body || '')}</textarea></label></div>
    <div class="actions"><button type="button" class="btn" data-close>Cancel</button><button class="btn pri">${icon('check')}Save</button></div></form>`;
  const openNote = (x) => {
    const sh = AF.sheet(`<header><h2>${x.id ? 'Edit entry' : 'New entry'}</h2><button class="btn icon ghost" data-close aria-label="Close">${icon('x')}</button></header>${noteForm(x)}`);
    sh.querySelector('#nf').onsubmit = (e) => { e.preventDefault(); AF.busy(e.submitter, async () => { const v = AF.formValues(e.target); if (x.id) await AF.put('/api/notes/' + x.id, v); else await AF.post('/api/notes', v); AF.closeSheet(); AF.toast('Saved', 'good'); if (location.hash.startsWith('#psychology')) AF.route(); }); };
  };
  AF.acts.newNote = (b) => openNote({ kind: b.dataset.kind });
  AF.acts.editNote = (b) => openNote((AF._notes || []).find((x) => x.id === b.dataset.id) || {});
  AF.acts.delNote = async (b) => { if (!(await AF.confirm('Delete this entry?', 'This cannot be undone.', { ok: 'Delete', danger: true }))) return; await AF.busy(b, async () => { await AF.del('/api/notes/' + b.dataset.id); AF.route(); }); };

  /* =================== ECONOMIC CALENDAR =================== */
  let calStart = null, calCcy = '', calImpact = '';
  AF.pages.calendar = {
    title: 'Economic Calendar',
    async render(view) {
      const tz = AF.tz();
      if (!calStart) { const p = AFStats.parts(new Date(), tz); calStart = AFStats.startOfLocalDay(p.y, p.m, p.d - p.wd, tz); }
      const end = new Date(calStart.getTime() + 7 * 86400000 + 3600000);
      const [r, nw] = await Promise.all([AF.get(`/api/calendar?from=${calStart.toISOString()}&to=${end.toISOString()}`), AF.get(`/api/news?from=${calStart.toISOString()}&to=${end.toISOString()}`).catch(() => null)]);
      const live = !!(nw && nw.events.length);
      const feedEv = live ? nw.events.map((e) => ({ ...e, id: 'feed:' + e.id, event_at: e.at, feed: true })) : [];
      AF.setTop({ title: 'Economic Calendar', sub: live ? `Live calendar · ${nw.source.name} · updated ${nw.lastUpdated ? AF.dt(nw.lastUpdated) : '—'} (${esc(AF.tz() === 'Africa/Accra' ? 'Ghana time' : AF.tz())})` : 'Your own event calendar', actions: `<button class="btn pri" data-act="calNew">${icon('plus')}<span class="act-label">Add event</span></button>` });
      const ev = [...feedEv, ...r.events].sort((a, b) => new Date(a.event_at) - new Date(b.event_at)).filter((e) => (!calCcy || e.currency === calCcy) && (!calImpact || e.impact === calImpact));
      const nowMs = Date.now();
      const byDay = new Map();
      for (const e of ev) { const k = AFStats.dayKey(e.event_at, tz); if (!byDay.has(k)) byDay.set(k, []); byDay.get(k).push(e); }
      const days = Array.from({ length: 7 }, (_, i) => AFStats.dayKey(new Date(calStart.getTime() + i * 86400000 + 3 * 3600000), tz));
      const today = AF.ymd();
      const rel = { USD: 'EURUSD · XAUUSD · BTCUSD', EUR: 'EURUSD' };
      AF._events = r.events;
      view.innerHTML = `${live ? AF.notice('info', `Live events come from the <a href="${esc(nw.source.url)}" target="_blank" rel="noopener noreferrer">${esc(nw.source.name)}</a> and refresh automatically. Times are shown in ${esc(AF.tz())}. ${nw.source.key === 'forexfactory' ? 'This feed publishes forecast and previous figures; the actual figure appears on the source after release.' : ''} Your own events are marked <span class="chip pur">Mine</span>.`, 'calendar') : AF.notice('warn', `<b>The live calendar is not available right now${nw && nw.error ? ' (' + esc(nw.error) + ')' : ''}.</b> Nothing is shown as live until it returns. You can still add events yourself from an official source (links below).`)}
        <div class="row" style="margin:16px 0"><div class="row nowrap"><button class="btn icon" id="cwPrev" aria-label="Previous week">${icon('left')}</button><button class="btn" id="cwNow">This week</button><button class="btn icon" id="cwNext" aria-label="Next week">${icon('right')}</button></div>
          <b style="margin-left:6px">${AF.plainDate(days[0])} – ${AF.plainDate(days[6])}</b><span class="spacer"></span>
          <select id="cCcy" style="width:auto">${AF.opts(['USD', 'EUR', 'GBP', 'JPY', 'CHF', 'CAD', 'AUD', 'NZD', 'CNY'], calCcy, { blank: 'All currencies' })}</select>
          <select id="cImp" style="width:auto">${AF.opts([['high', 'High impact'], ['medium', 'Medium impact'], ['low', 'Low impact']], calImpact, { blank: 'All impact' })}</select></div>
        <div class="grid g-wide"><div class="stack">${days.map((k) => { const list = byDay.get(k) || []; return `<div class="card ${k === today ? 'hl' : ''}" style="padding:14px 16px"><div class="row between"><h3>${new Date(k + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC' })}${k === today ? ' <span class="chip gold">Today</span>' : ''}</h3><span class="muted small">${list.length ? list.length + ' event' + (list.length > 1 ? 's' : '') : ''}</span></div>
            ${list.length ? `<div class="list" style="margin-top:6px">${list.map((e) => { const t = new Date(e.event_at).getTime(); return `<div class="li cal-ev"><b class="num" style="width:46px">${AF.time(e.event_at)}</b>${AF.flag(e.currency)}<span class="chip ${e.impact === 'high' ? 'loss' : e.impact === 'medium' ? 'open' : ''}" style="width:62px;justify-content:center">${AF.cap(e.impact)}</span>
              <div class="grow"><span class="t">${esc(e.title)}${window.AFSchedule && AFSchedule.isKey(e) && e.currency === 'USD' ? ' <span class="chip gold">Key</span>' : ''}${e.feed ? '' : ' <span class="chip pur">Mine</span>'}</span><small>${[['Actual', e.actual], ['Forecast', e.forecast], ['Previous', e.previous]].map(([l, v]) => `${l} ${v ? esc(v) : '—'}`).join(' · ')}${e.notes ? ' · ' + esc(e.notes) : ''}${!e.forecast && !e.previous && !e.actual && rel[e.currency] ? ' · Affects ' + rel[e.currency] : ''}</small></div>
              <span class="tiny num muted cc-in">${t > nowMs ? 'in <span data-cd="' + t + '">' + AFSchedule.countdown(t - nowMs) + '</span>' : 'Released'}</span>
              ${e.feed ? '' : `<button class="btn sm icon ghost" data-act="calEdit" data-id="${e.id}" aria-label="Edit">${icon('edit')}</button>`}</div>`; }).join('')}</div>` : '<p class="faint small" style="margin:6px 0 0">No events</p>'}</div>`; }).join('')}</div>
          <div class="stack"><div class="card"><h3 style="margin-bottom:10px">What matters for your markets</h3><ul class="objectives">
            <li>${icon('check')}<span><b>USD</b> events move all three: EURUSD, XAUUSD (gold is priced in dollars) and often BTCUSD. Watch CPI, Non-Farm Payrolls, FOMC decisions and Fed speeches.</span></li>
            <li>${icon('check')}<span><b>EUR</b> events move EURUSD: ECB decisions, euro-area CPI (HICP), German data.</span></li>
            <li>${icon('check')}<span>Spreads widen and slippage rises around high-impact releases. Your plan's news rule applies.</span></li></ul></div>
            <div class="card"><h3 style="margin-bottom:10px">Official sources</h3><div class="list">${[['Federal Reserve — FOMC calendar', 'https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm'], ['US BLS — release schedule (CPI, jobs)', 'https://www.bls.gov/schedule/news_release/'], ['European Central Bank — meeting calendar', 'https://www.ecb.europa.eu/press/calendars/mgcgc/html/index.en.html'], ['Eurostat — release calendar', 'https://ec.europa.eu/eurostat/news/release-calendar'], ['US BEA — release schedule (GDP, PCE)', 'https://www.bea.gov/news/schedule']].map(([l, u]) => `<a class="li click" href="${u}" target="_blank" rel="noopener noreferrer" style="color:inherit">${icon('external')}<div class="grow"><b style="font-weight:500">${l}</b></div></a>`).join('')}</div></div></div></div>`;
      const shift = (k) => { calStart = new Date(calStart.getTime() + k * 7 * 86400000); AF.pages.calendar.render(view); };
      view.querySelector('#cwPrev').onclick = () => shift(-1); view.querySelector('#cwNext').onclick = () => shift(1);
      view.querySelector('#cwNow').onclick = () => { calStart = null; AF.pages.calendar.render(view); };
      view.querySelector('#cCcy').onchange = (e) => { calCcy = e.target.value; AF.pages.calendar.render(view); };
      view.querySelector('#cImp').onchange = (e) => { calImpact = e.target.value; AF.pages.calendar.render(view); };
      const iv = setInterval(() => { if (!view.isConnected) return clearInterval(iv); const n = Date.now(); view.querySelectorAll('[data-cd]').forEach((s) => { const d = Number(s.dataset.cd) - n; s.textContent = d > 0 ? AFSchedule.countdown(d) : 'now'; }); }, 1000);
      AF.cleanup.push(() => clearInterval(iv));
    },
  };
  const eventForm = (e = {}) => {
    const lp = e.event_at ? AF.localParts(e.event_at) : { date: AF.ymd(), time: '13:30' };
    const sh = AF.sheet(`<header><h2>${e.id ? 'Edit event' : 'Add event'}</h2><button class="btn icon ghost" data-close aria-label="Close">${icon('x')}</button></header><form id="ef"><div class="fgrid">
      <label class="f full"><span>Event</span><input name="title" required maxlength="160" value="${esc(e.title || '')}" placeholder="e.g. US Consumer Price Index (CPI)"></label>
      <label class="f"><span>Date</span><input type="date" name="d" value="${lp.date}" required></label><label class="f"><span>Time <em>(${esc(AF.tz())})</em></span><input type="time" name="t" value="${lp.time}" required></label>
      <label class="f"><span>Currency</span><input name="currency" maxlength="3" value="${esc(e.currency || 'USD')}" style="text-transform:uppercase"></label>
      <label class="f"><span>Impact</span><select name="impact">${AF.opts([['high', 'High'], ['medium', 'Medium'], ['low', 'Low']], e.impact || 'high')}</select></label>
      <label class="f"><span>Forecast</span><input name="forecast" maxlength="40" value="${esc(e.forecast || '')}"></label><label class="f"><span>Previous</span><input name="previous" maxlength="40" value="${esc(e.previous || '')}"></label>
      <label class="f"><span>Actual</span><input name="actual" maxlength="40" value="${esc(e.actual || '')}"></label>
      <label class="f full"><span>Notes</span><textarea name="notes" rows="3" placeholder="How did the market react? Did it affect your trades?">${esc(e.notes || '')}</textarea></label></div>
      <div class="actions">${e.id ? `<button type="button" class="btn danger" id="efDel">${icon('trash')}Delete</button><span class="spacer"></span>` : ''}<button type="button" class="btn" data-close>Cancel</button><button class="btn pri">${icon('check')}Save</button></div></form>`);
    sh.querySelector('#ef').onsubmit = (ev) => { ev.preventDefault(); AF.busy(ev.submitter, async () => { const v = AF.formValues(ev.target); const body = { ...v, event_at: AF.toInstant(v.d, v.t) }; delete body.d; delete body.t; if (e.id) await AF.put('/api/calendar/' + e.id, body); else await AF.post('/api/calendar', body); AF.closeSheet(); AF.toast('Event saved', 'good'); AF.route(); }); };
    const del = sh.querySelector('#efDel'); if (del) del.onclick = () => AF.busy(del, async () => { await AF.del('/api/calendar/' + e.id); AF.closeSheet(); AF.toast('Event deleted'); AF.route(); });
  };
  AF.acts.calNew = () => eventForm();
  AF.acts.calEdit = (b) => eventForm((AF._events || []).find((x) => x.id === b.dataset.id));
  AF.acts.calImport = (b) => AF.busy(b, async () => { const r = await AF.post('/api/calendar/import'); AF.toast(`Imported ${r.imported} events`, 'good'); AF.route(); });
})();
