/* Trading Journal: list, search/filters, add/edit form, trade review with screenshots. */
'use strict';
(function () {
  const { esc, money, pct, n, icon } = AF;
  const SHOTS = [['h1', 'H1 chart'], ['m15', 'M15 chart'], ['m5', 'M5 chart'], ['entry', 'Entry'], ['exit', 'Exit']];
  const CANDLES = [['engulfing', 'Engulfing'], ['pin_bar', 'Pin bar'], ['inside_bar', 'Inside bar break'], ['rejection', 'Rejection wick'], ['momentum', 'Momentum candle'], ['doji', 'Doji'], ['morning_evening_star', 'Morning / evening star'], ['other', 'Other'], ['none', 'None']];
  const TFS = ['M1', 'M5', 'M15', 'M30', 'H1', 'H4', 'D1', 'W1', 'MN'];
  AF.journalFilters = AF.journalFilters || null;

  /* ---------- list ---------- */
  AF.pages.journal = {
    title: 'Trading Journal',
    async render(view, args) {
      if (args[0] === 'new') return form(view, null);
      if (args[0] && args[1] === 'edit') return form(view, args[0]);
      if (args[0]) return detail(view, args[0]);
      const d = AF.state.data;
      if (!d.accounts.length) { location.hash = 'dashboard'; return; }
      const f = AF.journalFilters = Object.assign({ q: '', period: 'all', from: '', to: '', symbol: '', outcome: '', strategy: '', direction: '', session: '', plan: '', review: '', source: '', account: '', sort: 'newest' }, AF.journalFilters || {});
      AF.setTop({ title: 'Trading Journal', sub: 'Every trade you have recorded', actions: `<button class="btn" data-act="exportTrades">${icon('download')}<span class="act-label">Export CSV</span></button>${AF.addTradeBtn()}` });
      const symbols = [...new Set([...d.instruments.map((i) => i.symbol), ...d.trades.map((t) => t.symbol)])];
      view.innerHTML = `<div class="card flat" style="margin-bottom:16px"><form id="jf" class="fgrid" style="grid-template-columns:repeat(auto-fill,minmax(150px,1fr))">
          <label class="f full" style="grid-column:1/-1"><div style="position:relative"><span style="position:absolute;left:12px;top:11px;color:var(--faint)">${icon('search')}</span><input name="q" value="${esc(f.q)}" placeholder="Search notes, reasons, tags, strategy…" style="padding-left:38px" aria-label="Search trades"></div></label>
          <label class="f"><span>Period</span><select name="period">${AF.opts(Object.entries(AFStats.PERIODS), f.period)}</select></label>
          <label class="f" data-custom ${f.period === 'custom' ? '' : 'hidden'}><span>From</span><input type="date" name="from" value="${esc(f.from)}"></label>
          <label class="f" data-custom ${f.period === 'custom' ? '' : 'hidden'}><span>To</span><input type="date" name="to" value="${esc(f.to)}"></label>
          <label class="f"><span>Instrument</span><select name="symbol">${AF.opts(symbols, f.symbol, { blank: 'All instruments' })}</select></label>
          <label class="f"><span>Outcome</span><select name="outcome">${AF.opts([['win', 'Wins'], ['loss', 'Losses'], ['breakeven', 'Breakeven'], ['open', 'Open trades']], f.outcome, { blank: 'All outcomes' })}</select></label>
          <label class="f"><span>Strategy</span><select name="strategy">${AF.opts([...d.strategies.map((s) => [s.id, s.name]), ['none', 'No strategy']], f.strategy, { blank: 'All strategies' })}</select></label>
          <label class="f"><span>Direction</span><select name="direction">${AF.opts([['buy', 'Buy'], ['sell', 'Sell']], f.direction, { blank: 'Buy & sell' })}</select></label>
          <label class="f"><span>Session</span><select name="session">${AF.opts(Object.entries(AFStats.SESSIONS), f.session, { blank: 'All sessions' })}</select></label>
          <label class="f"><span>Review</span><select name="review">${AF.opts([['1', 'Needs review']], f.review, { blank: 'All trades' })}</select></label>
          <label class="f"><span>Source</span><select name="source">${AF.opts([['mt5', 'From MT5']], f.source, { blank: 'All sources' })}</select></label>
          <label class="f"><span>Plan</span><select name="plan">${AF.opts([['yes', 'Followed plan'], ['no', 'Broke plan']], f.plan, { blank: 'Any' })}</select></label>
          ${d.accounts.length > 1 ? `<label class="f"><span>Account</span><select name="account">${AF.opts(d.accounts.map((a) => [a.id, a.name]), f.account, { blank: 'All accounts' })}</select></label>` : ''}
          <label class="f"><span>Sort</span><select name="sort">${AF.opts([['newest', 'Newest first'], ['oldest', 'Oldest first'], ['pnl_desc', 'Best result'], ['pnl_asc', 'Worst result']], f.sort)}</select></label>
        </form><div class="row" style="margin-top:12px"><span class="muted small" id="jCount">Loading…</span><span class="spacer"></span><button class="btn sm ghost" id="jReset">Clear filters</button></div></div>
        <div id="jList"></div>`;
      const formEl = view.querySelector('#jf');
      let offset = 0, items = [];
      const qs = () => { const p = new URLSearchParams(); for (const [k, v] of Object.entries(f)) if (v) p.set(k, v); return p; };
      const load = async (append) => {
        if (!append) { offset = 0; items = []; }
        const p = qs(); p.set('limit', 50); p.set('offset', offset);
        const r = await AF.get('/api/trades?' + p);
        items = items.concat(r.trades.map((t) => AFStats.normTrade(t))); offset = items.length;
        const net = items.filter((t) => t.status === 'closed').reduce((s, t) => s + t.net_pnl, 0);
        view.querySelector('#jCount').innerHTML = r.total ? `${r.total} trade${r.total === 1 ? '' : 's'}${items.length < r.total ? ` · showing ${items.length}` : ` · net <b class="${AF.tone(net)}">${money(net, d.accounts[0].currency, { sign: true })}</b>`}` : 'No trades match';
        const list = view.querySelector('#jList');
        if (!items.length) {
          list.innerHTML = `<div class="card">${d.trades.length ? AF.empty('filter', 'No trades match these filters', 'Change or clear the filters to see more trades.') : AF.empty('journal', 'Your journal is empty', 'Record your first trade — entry, exit, the reasons behind it and how you felt. Your statistics are built from these records.', `<a class="btn pri" href="#journal/new">${icon('plus')}Add your first trade</a>`)}</div>`;
          return;
        }
        list.innerHTML = `<div class="card hide-m">${AF.tradeTable(items)}</div>
          <div class="show-m" style="display:grid;gap:10px">${items.map((t) => `<a class="trade-card" href="#journal/${t.id}">${AF.symIcon(t.symbol).replace('sym-ic', 'sym-ic" style="width:36px;height:36px')}
            <div style="min-width:0"><b>${esc(t.symbol)}</b> <span class="pill ${t.direction}" style="height:20px;min-width:38px;font-size:11px">${t.direction === 'buy' ? 'Buy' : 'Sell'}</span> <span class="muted small">${n(t.lot_size)} lots</span><div class="tiny muted">${AF.dt(t.closed || t.opened)}${t.strategy_name ? ' · ' + esc(t.strategy_name) : ''}</div>${t.needs_review ? '<span class="chip open" style="height:18px;font-size:10.5px;margin-top:4px">Needs review</span>' : ''}</div>
            <div style="text-align:right">${t.status === 'closed' ? `<b class="${AF.tone(t.net_pnl)}">${money(t.net_pnl, t.account_currency, { sign: true })}</b>` : '<span class="chip open">Open</span>'}<div class="tiny muted">${t.r !== null ? n(t.r) + 'R' : AF.cap(t.outcome || '')}</div></div></a>`).join('')}</div>
          ${items.length < Number((view.querySelector('#jCount').textContent.match(/^(\d+)/) || [0, 0])[1]) ? `<div style="text-align:center;margin-top:14px"><button class="btn" id="jMore">Load more</button></div>` : ''}`;
        const more = list.querySelector('#jMore'); if (more) more.onclick = () => AF.busy(more, () => load(true));
      };
      let t;
      formEl.oninput = formEl.onchange = (e) => {
        Object.assign(f, AF.formValues(formEl)); for (const k of Object.keys(f)) if (f[k] === null) f[k] = '';
        formEl.querySelectorAll('[data-custom]').forEach((x) => (x.hidden = f.period !== 'custom'));
        clearTimeout(t); t = setTimeout(() => load().catch((er) => AF.toast(er.message, 'bad')), e.target.name === 'q' ? 300 : 0);
      };
      formEl.onsubmit = (e) => e.preventDefault();
      view.querySelector('#jReset').onclick = () => { AF.journalFilters = null; AF.pages.journal.render(view, []); };
      await load();
    },
  };
  AF.acts.exportTrades = () => {
    const f = AF.journalFilters || {};
    const p = new URLSearchParams(); for (const [k, v] of Object.entries(f)) if (v && k !== 'sort') p.set(k, v);
    AF.downloadUrl('/api/trades/export.csv?' + p);
    AF.toast('Exporting your trades as CSV…');
  };

  /* ---------- image compression for screenshots ---------- */
  AF.compressImage = (file, maxW = 1800, quality = 0.85) => new Promise((resolve, reject) => {
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) return reject(new Error('Please choose a PNG, JPEG or WebP image.'));
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxW / img.width);
      const c = document.createElement('canvas'); c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      let q = quality, data = c.toDataURL('image/jpeg', q);
      while (data.length > 2.6e6 && q > 0.4) { q -= 0.1; data = c.toDataURL('image/jpeg', q); }
      resolve(data);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('That image could not be read.')); };
    img.src = url;
  });

  /* ---------- add / edit ---------- */
  async function form(view, id) {
    const d = AF.state.data;
    if (!d.accounts.length) { location.hash = 'dashboard'; return; }
    let t = null, shots = [];
    if (id) { const r = await AF.get('/api/trades/' + id); t = r.trade; shots = r.screenshots; }
    const plan = d.plan || {};
    const checklist = (t && t.checklist) || (plan.checklist || []).map((item) => ({ item, ok: false }));
    const def = (d.accounts.find((a) => a.is_default && !a.archived) || d.accounts.find((a) => !a.archived) || d.accounts[0]);
    const inst = d.instruments.filter((i) => i.is_active || (t && t.instrument_id === i.id));
    const o = t ? AF.localParts(t.opened_at) : { date: AF.ymd(), time: AF.localParts(new Date().toISOString()).time };
    const c = t && t.closed_at ? AF.localParts(t.closed_at) : { date: o.date, time: '' };
    const v = (k, dflt = '') => (t && t[k] !== null && t[k] !== undefined ? esc(t[k]) : dflt);
    const num = (k) => (t && t[k] !== null && t[k] !== undefined ? esc(Number(t[k])) : '');
    const strat = t ? t.strategy_id : (d.strategies.find((s) => s.is_active) || {}).id;
    const emo = (name, sel) => `<div class="pills">${d.emotions.map((e) => `<label class="pill"><input type="checkbox" name="${name}" value="${e}" data-type="list" ${sel.includes(e) ? 'checked' : ''}><span>${AF.cap(e)}</span></label>`).join('')}</div>`;
    AF.setTop({ title: t ? `Edit ${t.symbol} trade` : 'Add trade', sub: t ? AF.dt(t.opened_at) : 'Record the trade, the reasons behind it and how you felt', actions: `<a class="btn ghost" href="${t ? '#journal/' + t.id : '#journal'}">Cancel</a>` });
    view.innerHTML = `<form id="tf" novalidate>
      <fieldset><legend>Trade information</legend>
        <div class="fgrid">
          <label class="f"><span>Trading account</span><select name="account_id" required>${AF.opts(d.accounts.filter((a) => !a.archived || (t && t.account_id === a.id)).map((a) => [a.id, `${a.name} · ${a.currency}`]), t ? t.account_id : def.id)}</select></label>
          <label class="f"><span>Instrument</span><select name="instrument_id" required>${AF.opts(inst.map((i) => [i.id, i.symbol]), t ? t.instrument_id : (inst[0] || {}).id)}</select></label>
          <div class="f"><span class="lab" style="display:block;font-size:12px;font-weight:600;color:#CBD5E1;margin-bottom:6px">Buy or sell</span><div class="choice"><label><input type="radio" name="direction" value="buy" ${!t || t.direction === 'buy' ? 'checked' : ''}><span>Buy</span></label><label><input type="radio" name="direction" value="sell" ${t && t.direction === 'sell' ? 'checked' : ''}><span>Sell</span></label></div></div>
          <div class="f"><span style="display:block;font-size:12px;font-weight:600;color:#CBD5E1;margin-bottom:6px">Status</span><div class="choice"><label><input type="radio" name="status" value="closed" ${!t || t.status === 'closed' ? 'checked' : ''}><span>Closed</span></label><label><input type="radio" name="status" value="open" ${t && t.status === 'open' ? 'checked' : ''}><span>Still open</span></label></div></div>
          <label class="f"><span>Trade date</span><input type="date" name="o_date" value="${o.date}" required></label>
          <label class="f"><span>Entry time</span><input type="time" name="o_time" value="${o.time}" required></label>
          <label class="f" data-closed><span>Exit date</span><input type="date" name="c_date" value="${c.date}"></label>
          <label class="f" data-closed><span>Exit time</span><input type="time" name="c_time" value="${c.time}"></label>
          <label class="f"><span>Lot size</span><input name="lot_size" data-type="number" inputmode="decimal" value="${num('lot_size')}" required placeholder="0.10"></label>
          <label class="f"><span>Entry price</span><input name="entry_price" data-type="number" inputmode="decimal" value="${num('entry_price')}" required></label>
          <label class="f"><span>Stop-loss price <em>(original)</em></span><input name="stop_loss" data-type="number" inputmode="decimal" value="${num('stop_loss')}"></label>
          <label class="f"><span>Take-profit price</span><input name="take_profit" data-type="number" inputmode="decimal" value="${num('take_profit')}"></label>
          <label class="f" data-closed><span>Exit price</span><input name="exit_price" data-type="number" inputmode="decimal" value="${num('exit_price')}"></label>
          <label class="f"><span>Balance before trade</span><input name="balance_before" data-type="number" inputmode="decimal" value="${num('balance_before')}" placeholder="from your records"></label>
          <label class="f"><span>Risk percentage <em>(%)</em></span><input name="risk_percent" data-type="number" inputmode="decimal" value="${num('risk_percent')}" placeholder="auto"></label>
          <label class="f"><span>Monetary risk</span><input name="risk_amount" data-type="number" inputmode="decimal" value="${num('risk_amount')}" placeholder="auto from stop-loss"></label>
          <label class="f" data-closed><span>Actual profit or loss <em>(gross)</em></span><input name="profit" data-type="number" inputmode="decimal" value="${num('profit')}" placeholder="as shown in MT5"><div class="hint"><a href="#" id="calcPnl">Calculate from prices</a></div></label>
          <label class="f" data-closed><span>Commission <em>(cost)</em></span><input name="commission" data-type="number" inputmode="decimal" value="${num('commission')}" placeholder="0.00"></label>
          <label class="f" data-closed><span>Swap <em>(− charge, + credit)</em></span><input name="swap" data-type="number" inputmode="decimal" value="${num('swap')}" placeholder="0.00"></label>
          <label class="f" data-closed><span>Balance after trade</span><input name="balance_after" data-type="number" inputmode="decimal" value="${num('balance_after')}" placeholder="auto"></label>
          <label class="f" data-open hidden><span>Floating P/L now <em>(manual)</em></span><input name="floating_pnl" data-type="number" inputmode="decimal" value="${num('floating_pnl')}"><div class="hint">Not counted as realised profit.</div></label>
          <label class="f"><span>Trading session</span><select name="session">${AF.opts(Object.entries(AFStats.SESSIONS), t ? t.session : '', { blank: 'Detect from entry time' })}</select></label>
          <label class="f"><span>Timeframe</span><select name="timeframe">${AF.opts(TFS, t ? t.timeframe : 'M5', { blank: '—' })}</select></label>
          <label class="f"><span>Strategy used</span><select name="strategy_id">${AF.opts(d.strategies.filter((s) => s.is_active || (t && t.strategy_id === s.id)).map((s) => [s.id, s.name]), strat, { blank: 'No strategy' })}</select></label>
          <label class="f" data-closed><span>Trade outcome</span><select name="outcome">${AF.opts([['win', 'Win'], ['loss', 'Loss'], ['breakeven', 'Breakeven']], t ? t.outcome : '', { blank: 'Work out from net P/L' })}</select></label>
        </div>
        <div class="calc-out" id="live" style="margin-top:14px">Enter prices to see risk, reward and the calculated result.</div>
      </fieldset>

      <fieldset><legend>Strategy documentation <small>H1 → M15 → M5</small></legend>
        <div class="fgrid c2">
          <div class="f"><span style="display:block;font-size:12px;font-weight:600;color:#CBD5E1;margin-bottom:6px">H1 market direction</span><div class="pills">${['bullish', 'bearish', 'ranging'].map((x) => `<label class="pill"><input type="radio" name="h1_direction" value="${x}" ${t && t.h1_direction === x ? 'checked' : ''}><span>${AF.cap(x)}</span></label>`).join('')}</div></div>
          <label class="f"><span>Candlestick confirmation</span><select name="candle_confirmation">${AF.opts(CANDLES, t ? t.candle_confirmation : '', { blank: '—' })}</select></label>
          <label class="f"><span>H1 market structure</span><textarea name="h1_structure" rows="2" placeholder="e.g. Higher highs and higher lows; last HL at 1.0820">${v('h1_structure')}</textarea></label>
          <label class="f"><span>M15 setup</span><textarea name="m15_setup" rows="2" placeholder="e.g. Pullback into bullish order block after sweeping Asian lows">${v('m15_setup')}</textarea></label>
          <div class="f full"><span style="display:block;font-size:12px;font-weight:600;color:#CBD5E1;margin-bottom:6px">Present in this setup</span><div class="toggles">
            ${[['liquidity_sweep', 'Liquidity sweep'], ['pullback', 'Pullback'], ['order_block', 'Order block'], ['fair_value_gap', 'Fair value gap'], ['m5_confirmation', 'M5 entry confirmation']].map(([k, l]) => `<label class="tog"><input type="checkbox" name="${k}" ${t && t[k] ? 'checked' : ''}>${l}</label>`).join('')}</div></div>
          <label class="f"><span>Reason for entry</span><textarea name="entry_reason" rows="3">${v('entry_reason')}</textarea></label>
          <label class="f" data-closed><span>Reason for exit</span><textarea name="exit_reason" rows="3" placeholder="e.g. Take-profit hit / closed early before news">${v('exit_reason')}</textarea></label>
          <div class="f full"><span style="display:block;font-size:12px;font-weight:600;color:#CBD5E1;margin-bottom:6px">Did this trade follow your trading plan?</span><div class="pills">
            <label class="pill"><input type="radio" name="followed_plan" value="true" data-type="bool" ${t && t.followed_plan === true ? 'checked' : ''}><span>Yes, fully</span></label>
            <label class="pill"><input type="radio" name="followed_plan" value="false" data-type="bool" ${t && t.followed_plan === false ? 'checked' : ''}><span>No, I broke a rule</span></label></div></div>
        </div>
      </fieldset>

      <fieldset><legend>Pre-trade checklist <small>${checklist.length ? 'from your trading plan' : ''}</small></legend>
        ${checklist.length ? `<ul class="check-list" id="ckl">${checklist.map((ci, i) => `<li><input type="checkbox" id="ck${i}" data-item="${esc(ci.item)}" ${ci.ok ? 'checked' : ''}><label for="ck${i}">${esc(ci.item)}</label></li>`).join('')}</ul>` : `<p class="muted small" style="margin:0">Add a pre-trade checklist to your <a href="#plan">trading plan</a> and it will appear here on every trade.</p>`}
      </fieldset>

      <fieldset><legend>Psychology</legend>
        <div class="stack">
          <div class="f"><span style="display:block;font-size:12px;font-weight:600;color:#CBD5E1;margin-bottom:8px">Emotions before the trade</span>${emo('emotions_before', t ? t.emotions_before || [] : [])}</div>
          <div class="f"><span style="display:block;font-size:12px;font-weight:600;color:#CBD5E1;margin-bottom:8px">Emotions after the trade</span>${emo('emotions_after', t ? t.emotions_after || [] : [])}</div>
          <label class="f"><span>Reflection</span><textarea name="reflection" rows="4" placeholder="What did you do well? What would you do differently? What did the market teach you?">${v('reflection')}</textarea></label>
          <div class="fgrid">
            <label class="f"><span>Execution rating</span><select name="rating" data-type="number">${AF.opts([[5, '5 — textbook'], [4, '4 — good'], [3, '3 — acceptable'], [2, '2 — poor'], [1, '1 — should not have taken it']], t ? t.rating : '', { blank: '—' })}</select></label>
            <label class="f"><span>Tags <em>(comma separated)</em></span><input name="tags" value="${esc(t && t.tags ? t.tags.join(', ') : '')}" placeholder="e.g. news, a+ setup"></label>
          </div>
        </div>
      </fieldset>

      <fieldset><legend>Chart screenshots <small>reduced automatically before upload</small></legend>
        <div class="shots" id="shots">${SHOTS.map(([k, l]) => { const s = shots.find((x) => x.kind === k); return `<div class="shot" data-kind="${k}">${s ? `<img src="/api/screenshots/${s.id}" alt="${l}">` : `<label class="up">${icon('image')}<span>Add ${l}</span><input type="file" accept="image/png,image/jpeg,image/webp"></label>`}<div class="lab"><span>${l}</span>${s ? `<button type="button" class="btn sm icon ghost" data-rm="${s.id}" aria-label="Remove">${icon('trash')}</button>` : ''}</div></div>`; }).join('')}</div>
      </fieldset>
      <div class="err" id="tfErr" role="alert"></div>
      <div class="formbar"><a class="btn" href="${t ? '#journal/' + t.id : '#journal'}">Cancel</a><button class="btn pri" id="tfSave">${icon('check')}${t ? 'Save changes' : 'Save trade'}</button></div>
    </form>`;

    const f = view.querySelector('#tf');
    const pending = {};
    const instById = Object.fromEntries(d.instruments.map((i) => [i.id, i]));
    const accById = Object.fromEntries(d.accounts.map((a) => [a.id, a]));
    const touched = new Set(); // fields the trader typed in — never overwritten by auto-fill
    f.addEventListener('input', (e) => { if (e.isTrusted && e.target.name) touched.add(e.target.name); });
    const statusSync = () => {
      const open = f.querySelector('[name=status]:checked').value === 'open';
      f.querySelectorAll('[data-closed]').forEach((x) => (x.hidden = open));
      f.querySelectorAll('[data-open]').forEach((x) => (x.hidden = !open));
    };
    const vals = () => AF.formValues(f);
    const setIfAuto = (name, value) => { if (touched.has(name) && f.elements[name].value !== '') return; f.elements[name].value = value === null || value === undefined || !isFinite(value) ? '' : String(value); };
    let balTimer;
    const fetchBalance = () => {
      clearTimeout(balTimer);
      balTimer = setTimeout(async () => {
        const x = vals(); const at = AF.toInstant(x.o_date, x.o_time);
        if (!at || (touched.has('balance_before') && f.elements.balance_before.value)) return;
        try { const r = await AF.get(`/api/trades/balance-at?account=${x.account_id}&at=${encodeURIComponent(at)}${t ? '&exclude=' + t.id : ''}`); if (r.balance !== null) { setIfAuto('balance_before', Math.round(r.balance * 100) / 100); live(); } } catch { /* optional */ }
      }, 250);
    };
    const live = () => {
      const x = vals(); const i = instById[x.instrument_id]; const a = accById[x.account_id];
      if (!i || !a) return;
      const conv = AFCalc.conversion(i, a.currency, x.entry_price).rate;
      const out = [];
      if (x.entry_price && x.stop_loss && x.lot_size && isFinite(conv)) {
        const r = AFCalc.riskFromPosition({ inst: i, balance: x.balance_before, lots: x.lot_size, entry: x.entry_price, stop: x.stop_loss, conv });
        if (!r.error) {
          setIfAuto('risk_amount', r.risk); if (r.pct !== null) setIfAuto('risk_percent', Math.round(r.pct * 1000) / 1000);
          out.push(`Risk <b>${money(r.risk, a.currency)}</b>${r.pct !== null ? ` (<b>${n(r.pct)}%</b>)` : ''} · stop ${n(Math.abs(x.entry_price - x.stop_loss) / Number(i.pip_size), 1)} pips`);
        }
      } else if (x.entry_price && x.stop_loss && !isFinite(conv)) out.push(`<span class="neg">Risk can't be worked out automatically: ${esc(i.quote_currency)} is not your account currency. Enter the monetary risk yourself.</span>`);
      if (x.entry_price && x.stop_loss && x.take_profit) {
        const rr = AFCalc.riskReward({ direction: x.direction, entry: x.entry_price, stop: x.stop_loss, target: x.take_profit });
        if (!rr.error) out.push(rr.sideOk ? `Planned R:R <b>1 : ${n(rr.ratio)}</b> · needs ${pct(rr.breakevenWinRate, 0)} win rate to break even` : '<span class="neg">Stop-loss or take-profit is on the wrong side of the entry for this direction.</span>');
      }
      if (x.status === 'closed') {
        if (x.entry_price && x.exit_price && x.lot_size && isFinite(conv)) out.push(`From prices: <b>${money(AFCalc.profit({ inst: i, direction: x.direction, entry: x.entry_price, exit: x.exit_price, lots: x.lot_size, conv }), a.currency, { sign: true })}</b> before costs`);
        if (x.profit !== null) {
          const net = x.profit - Math.abs(x.commission || 0) + (x.swap || 0);
          out.push(`Net P/L <b class="${AF.tone(net)}">${money(net, a.currency, { sign: true })}</b>${x.risk_amount ? ` = <b>${n(net / x.risk_amount)}R</b>` : ''}`);
          if (x.balance_before !== null) setIfAuto('balance_after', Math.round((x.balance_before + net) * 100) / 100);
        }
      }
      view.querySelector('#live').innerHTML = out.length ? out.join('<br>') : 'Enter prices to see risk, reward and the calculated result.';
    };
    f.addEventListener('input', (e) => { if (['account_id', 'o_date', 'o_time'].includes(e.target.name)) fetchBalance(); live(); });
    f.addEventListener('change', (e) => { if (e.target.name === 'status') statusSync(); if (['account_id', 'o_date', 'o_time', 'instrument_id'].includes(e.target.name)) fetchBalance(); live(); });
    view.querySelector('#calcPnl').onclick = (e) => {
      e.preventDefault();
      const x = vals(); const i = instById[x.instrument_id]; const a = accById[x.account_id];
      const conv = AFCalc.conversion(i, a.currency, x.entry_price).rate;
      const p = AFCalc.profit({ inst: i, direction: x.direction, entry: x.entry_price, exit: x.exit_price, lots: x.lot_size, conv });
      if (!isFinite(p)) return AF.toast('Enter lot size, entry and exit price first.', 'bad');
      f.elements.profit.value = (Math.round(p * 100) / 100).toString(); touched.add('profit'); live();
      AF.toast('Filled from prices. Check it against your platform — spreads and partial closes can differ.');
    };
    // screenshots
    view.querySelectorAll('.shot input[type=file]').forEach((inp) => (inp.onchange = async () => {
      const box = inp.closest('.shot'); const file = inp.files[0]; if (!file) return;
      try {
        const data = await AF.compressImage(file);
        pending[box.dataset.kind] = data;
        box.querySelector('label.up').outerHTML = `<img src="${data}" alt="">`;
        box.querySelector('.lab').insertAdjacentHTML('beforeend', '<span class="chip pur">Ready</span>');
      } catch (e) { AF.toast(e.message, 'bad'); }
    }));
    view.querySelectorAll('[data-rm]').forEach((b) => (b.onclick = async () => {
      if (!(await AF.confirm('Remove screenshot?', 'This image will be deleted from the trade.', { ok: 'Remove', danger: true }))) return;
      await AF.busy(b, async () => { await AF.del('/api/screenshots/' + b.dataset.rm); const box = b.closest('.shot'); const l = SHOTS.find((s) => s[0] === box.dataset.kind)[1]; box.outerHTML = `<div class="shot" data-kind="${box.dataset.kind}"><div class="lab"><span>${l}</span><span class="muted">removed</span></div></div>`; });
    }));
    statusSync(); live();
    if (!t) fetchBalance();
    f.onsubmit = (e) => {
      e.preventDefault();
      const errEl = view.querySelector('#tfErr'); errEl.textContent = '';
      AF.busy(view.querySelector('#tfSave'), async () => {
        const x = vals();
        const body = { ...x, opened_at: AF.toInstant(x.o_date, x.o_time), closed_at: x.status === 'closed' ? AF.toInstant(x.c_date || x.o_date, x.c_time) : null,
          tags: (x.tags || '').split(',').map((s) => s.trim()).filter(Boolean),
          checklist: [...view.querySelectorAll('#ckl input')].map((cb) => ({ item: cb.dataset.item, ok: cb.checked })) };
        if (x.status === 'closed' && !x.c_time) throw new Error('Enter the exit time.');
        for (const k of ['o_date', 'o_time', 'c_date', 'c_time']) delete body[k];
        let tid = t && t.id;
        try {
          if (t) await AF.put('/api/trades/' + t.id, body); else tid = (await AF.post('/api/trades', body)).id;
        } catch (er) { errEl.textContent = er.message; throw er; }
        for (const [kind, data] of Object.entries(pending)) {
          try { await AF.post(`/api/trades/${tid}/screenshots`, { kind, data }); } catch (er) { AF.toast(`Trade saved, but the ${kind.toUpperCase()} screenshot failed: ${er.message}`, 'bad'); }
        }
        AF.invalidate();
        AF.toast(t ? 'Trade updated' : 'Trade saved', 'good');
        location.hash = 'journal/' + tid;
      });
    };
  }

  /* ---------- trade review ---------- */
  async function detail(view, id) {
    const r = await AF.get('/api/trades/' + id);
    const t = AFStats.normTrade(r.trade);
    const d = AF.state.data;
    const inst = d.instruments.find((i) => i.id === t.instrument_id) || {};
    const ccy = t.account_currency;
    const dg = inst.digits;
    AF.setTop({ title: `${t.symbol} ${t.direction === 'buy' ? 'buy' : 'sell'}`, sub: `${AF.dt(t.opened)}${t.closed ? ' → ' + AF.dt(t.closed) : ' · still open'}`,
      actions: `<a class="btn" href="#journal/${t.id}/edit">${icon('edit')}<span class="act-label">Edit</span></a><button class="btn danger icon" data-act="deleteTrade" data-id="${t.id}" aria-label="Delete trade">${icon('trash')}</button>` });
    const kv = (label, value) => `<div><span>${label}</span><b>${value}</b></div>`;
    const yes = (b) => (b ? `<span class="pos">${icon('check')}</span>` : '<span class="faint">—</span>');
    const hold = t.closed ? (t.closed - t.opened) / 60000 : null;
    view.innerHTML = `<div class="row" style="margin-bottom:14px"><a class="btn sm ghost" href="#journal">${icon('left')}Journal</a>${t.source === 'mt5' ? `<span class="chip pur">${t.magic && Number(t.magic) ? 'Bot trade · imported from MT5' : 'Imported from MT5'}</span>` : ''}</div>
      ${t.needs_review ? `<div style="margin-bottom:16px">${AF.notice('warn', `<b>Needs your review.</b> The numbers came from MT5. Add your emotions, reasons, H1 → M15 → M5 checklist and screenshots, then save — it will be marked reviewed. <a href="#journal/${t.id}/edit">Review now →</a>`, 'edit')}</div>` : ''}
      <div class="grid g-wide">
        <div class="stack">
          <div class="card hl"><div class="row between"><div class="row"><span class="chip ${t.direction}">${t.direction === 'buy' ? 'Buy' : 'Sell'}</span>${AF.outcomeChip(t)}${t.strategy_name ? `<span class="chip pur">${esc(t.strategy_name)}</span>` : ''}${t.followed_plan === true ? '<span class="chip gold">Followed plan</span>' : t.followed_plan === false ? '<span class="chip loss">Broke plan</span>' : ''}</div><span class="muted small">${esc(t.account_name)}</span></div>
            <div class="row" style="margin-top:14px;gap:28px;align-items:flex-end">
              <div><div class="muted small">${t.status === 'closed' ? 'Net realised P/L' : 'Floating P/L (manual)'}</div><div style="font-size:34px;font-weight:800;letter-spacing:-.03em" class="${AF.tone(t.status === 'closed' ? t.net_pnl : t.floating_pnl)} num">${t.status === 'closed' ? money(t.net_pnl, ccy, { sign: true }) : money(t.floating_pnl, ccy, { sign: true })}</div></div>
              ${t.r !== null && t.status === 'closed' ? `<div><div class="muted small">Result in R</div><div style="font-size:22px;font-weight:700" class="${AF.tone(t.r)}">${n(t.r)}R</div></div>` : ''}
              ${t.plannedRR !== null ? `<div><div class="muted small">Planned R:R</div><div style="font-size:22px;font-weight:700">1 : ${n(t.plannedRR)}</div></div>` : ''}
            </div></div>
          <div class="card"><header><h3>Trade information</h3></header><div class="kv">
            ${kv('Instrument', esc(t.symbol))}${kv('Lot size', n(t.lot_size))}${kv('Entry price', AF.price(t.entry_price, dg))}${kv('Exit price', AF.price(t.exit_price, dg))}
            ${kv('Stop-loss', AF.price(t.stop_loss, dg))}${kv('Take-profit', AF.price(t.take_profit, dg))}${kv('Gross profit / loss', money(t.profit, ccy, { sign: true }))}${kv('Commission', money(t.commission, ccy))}
            ${kv('Swap', money(t.swap, ccy, { sign: true }))}${kv('Monetary risk', money(t.risk_amount, ccy))}${kv('Risk', t.risk_percent !== null ? n(t.risk_percent) + '%' : '—')}${kv('Balance before', money(t.balance_before, ccy))}
            ${kv('Balance after', money(t.balance_after, ccy))}${kv('Session', esc(AFStats.SESSIONS[t.session] || '—'))}${kv('Timeframe', esc(t.timeframe || '—'))}${kv('Time in trade', hold === null ? '—' : hold >= 1440 ? n(hold / 1440, 1) + ' days' : hold >= 60 ? n(hold / 60, 1) + ' h' : Math.round(hold) + ' min')}
          </div>${t.balance_before !== null && t.balance_after !== null && t.status === 'closed' && Math.abs(t.balance_before + t.net_pnl - t.balance_after) > 0.05 ? `<div style="margin-top:12px">${AF.notice('warn', `Balance after (${money(t.balance_after, ccy)}) differs from balance before + net P/L (${money(t.balance_before + t.net_pnl, ccy)}). Check the figures against your statement.`)}</div>` : ''}</div>
          <div class="card"><header><h3>Strategy documentation</h3></header>
            <div class="kv" style="margin-bottom:14px">${kv('H1 direction', esc(AF.cap(t.h1_direction) || '—'))}${kv('Liquidity sweep', yes(t.liquidity_sweep))}${kv('Pullback', yes(t.pullback))}${kv('Order block', yes(t.order_block))}${kv('Fair value gap', yes(t.fair_value_gap))}${kv('M5 confirmation', yes(t.m5_confirmation))}${kv('Candle confirmation', esc(AF.cap((CANDLES.find((c) => c[0] === t.candle_confirmation) || [0, ''])[1]) || '—'))}</div>
            ${[['H1 market structure', t.h1_structure], ['M15 setup', t.m15_setup], ['Reason for entry', t.entry_reason], ['Reason for exit', t.exit_reason]].filter((x) => x[1]).map(([l, x]) => `<h4 style="margin:12px 0 4px">${l}</h4><div class="prose">${esc(x)}</div>`).join('') || '<p class="muted small" style="margin:0">No written notes for this trade.</p>'}</div>
          ${t.checklist && t.checklist.length ? `<div class="card"><header><h3>Pre-trade checklist</h3><span class="chip ${t.checklist.every((c) => c.ok) ? 'gold' : ''}">${t.checklist.filter((c) => c.ok).length} / ${t.checklist.length}</span></header><ul class="check-list">${t.checklist.map((c) => `<li>${c.ok ? `<span class="pos">${icon('check')}</span>` : `<span class="neg">${icon('x')}</span>`}<span>${esc(c.item)}</span></li>`).join('')}</ul></div>` : ''}
        </div>
        <div class="stack">
          <div class="card"><header><h3>Chart screenshots</h3><a class="btn sm" href="#journal/${t.id}/edit">${icon('image')}Manage</a></header>
            ${r.screenshots.length ? `<div class="shots">${r.screenshots.map((s) => `<div class="shot"><img src="/api/screenshots/${s.id}" alt="${esc(s.kind)} screenshot" data-view="${s.id}" loading="lazy"><div class="lab"><span>${esc((SHOTS.find((x) => x[0] === s.kind) || [0, s.kind])[1])}</span></div></div>`).join('')}</div>` : '<p class="muted small" style="margin:0">No screenshots yet. Add your H1, M15, M5, entry and exit charts to review the trade visually.</p>'}</div>
          <div class="card"><header><h3>Psychology</h3>${t.rating ? `<span class="chip gold">${'★'.repeat(t.rating)}${'☆'.repeat(5 - t.rating)}</span>` : ''}</header>
            <h4 style="margin-bottom:6px">Before</h4><div class="row" style="gap:6px">${(t.emotions_before || []).map((e) => `<span class="chip pur">${AF.cap(e)}</span>`).join('') || '<span class="muted small">Not recorded</span>'}</div>
            <h4 style="margin:14px 0 6px">After</h4><div class="row" style="gap:6px">${(t.emotions_after || []).map((e) => `<span class="chip">${AF.cap(e)}</span>`).join('') || '<span class="muted small">Not recorded</span>'}</div>
            <h4 style="margin:14px 0 6px">Reflection</h4>${t.reflection ? `<div class="prose">${esc(t.reflection)}</div>` : '<p class="muted small" style="margin:0">No reflection written.</p>'}
            ${t.tags && t.tags.length ? `<div class="row" style="margin-top:14px;gap:6px">${t.tags.map((x) => `<span class="chip">#${esc(x)}</span>`).join('')}</div>` : ''}</div>
          <div class="card flat"><div class="tiny faint">Recorded ${AF.dt(r.trade.created_at)}${r.trade.updated_at !== r.trade.created_at ? ` · last edited ${AF.dt(r.trade.updated_at)}` : ''}</div></div>
        </div>
      </div>`;
    const ids = r.screenshots.map((s) => s.id);
    view.querySelectorAll('[data-view]').forEach((img) => (img.onclick = () => viewer(ids, ids.indexOf(img.dataset.view), r.screenshots)));
  }
  function viewer(ids, i, shots) {
    const s = shots[i];
    const sh = AF.sheet(`<header><h2>${esc((SHOTS.find((x) => x[0] === s.kind) || [0, s.kind])[1])}</h2><div class="row nowrap">${ids.length > 1 ? `<button class="btn icon" data-v="-1" aria-label="Previous">${icon('left')}</button><button class="btn icon" data-v="1" aria-label="Next">${icon('right')}</button>` : ''}<button class="btn icon ghost" data-close aria-label="Close">${icon('x')}</button></div></header><div class="viewer"><img src="/api/screenshots/${s.id}" alt=""></div>`, { wide: true });
    sh.querySelectorAll('[data-v]').forEach((b) => (b.onclick = () => viewer(ids, (i + Number(b.dataset.v) + ids.length) % ids.length, shots)));
  }
  AF.acts.deleteTrade = async (b) => {
    if (!(await AF.confirm('Delete this trade?', 'The trade, its notes and its screenshots will be permanently deleted. Your statistics will be recalculated. This cannot be undone.', { ok: 'Delete trade', danger: true }))) return;
    await AF.busy(b, async () => { await AF.del('/api/trades/' + b.dataset.id); AF.invalidate(); AF.toast('Trade deleted', 'good'); location.hash = 'journal'; });
  };
})();
