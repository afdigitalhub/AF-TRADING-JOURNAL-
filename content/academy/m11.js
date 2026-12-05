'use strict';
const { p, h, list, steps, note, key, warn, ex, f, table, fig, task, q } = require('./_h');
const E = 'EURUSD path', X = 'XAUUSD path', B = 'BTCUSD path';

module.exports = {
  id: 'm11', number: 11, title: 'Instrument-specific education',
  summary: 'Three learning paths for your three markets: EURUSD (currency fundamentals, sessions, news, strength, volatility), XAUUSD (gold behaviour, the dollar, rates, volatility, specifications) and BTCUSD (24/7 crypto structure, liquidity, weekend risk, CFD specifications).',
  lessons: [
    {
      id: 'm11-l01', path: E, title: 'EURUSD: currency fundamentals and currency strength', minutes: 11,
      objectives: ['Explain what drives the euro and the dollar', 'Read EURUSD as a contest between two economies', 'Check relative currency strength'],
      blocks: [
        p('EURUSD is the price of the euro in US dollars. It is the world’s most traded currency pair and reflects the contest between the **euro area** (20 countries sharing the euro, managed by the ECB) and the **United States** (the Fed). When news favours the US economy or the Fed is more hawkish than the ECB, EURUSD tends to fall; when the balance tips the other way, it tends to rise.'),
        table(['Factor', 'Pushes EURUSD up', 'Pushes EURUSD down'], ['Interest-rate expectations', 'ECB more hawkish / Fed more dovish', 'Fed more hawkish / ECB more dovish'], ['Inflation surprises', 'Higher euro-area inflation (ECB may tighten)', 'Higher US inflation (Fed may tighten)'], ['Growth data', 'Strong euro-area PMIs/GDP', 'Strong US jobs, retail sales, GDP'], ['Risk mood', 'Calm markets, weaker safe-haven demand for USD', 'Crisis or fear, investors buying USD']),
        h('Currency strength'),
        p('Because EURUSD is a ratio, a move can come from the euro **or** the dollar. Check a few other pairs: if EURUSD, GBPUSD and AUDUSD all fall together, the dollar is strong. If only euro pairs (EURUSD, EURGBP, EURJPY) fall, the euro is weak. Trading with the side that is genuinely strong (or weak) tends to give cleaner moves.'),
        task('Before your next session, check EURUSD, GBPUSD and USDJPY on H1. Write one line: “Today the move is mainly USD strength / USD weakness / EUR-specific / mixed.”'),
      ],
      quiz: [
        q('EURUSD falls while GBPUSD and AUDUSD also fall sharply. The main driver is probably…', ['Euro weakness only', 'Broad US-dollar strength', 'Gold', 'Nothing'], 1, 'When many USD pairs move together, the dollar is the common factor.'),
        q('The Fed becomes more hawkish than the ECB. EURUSD tends to…', ['Rise', 'Fall', 'Stay flat for certain', 'Become illiquid'], 1, 'A relatively hawkish Fed supports USD, pressuring EURUSD.'),
      ],
    },
    {
      id: 'm11-l02', path: E, title: 'EURUSD: European and US sessions, and economic news', minutes: 11,
      objectives: ['Plan EURUSD trading around the London and New York sessions', 'Know the euro-area and US releases that matter', 'Apply a news rule'],
      blocks: [
        list('**Asian session**: EURUSD is usually quiet and ranges — the accumulation phase for many strategies.', '**London open** (about 07:00–08:00 GMT): European participants arrive; the Asian range is often broken or swept.', '**London–New York overlap** (about 12:00–16:00 GMT): the most liquid period. US data at 12:30 or 13:30 GMT often sets the direction for the afternoon.', '**Late New York**: activity fades; spreads widen near rollover.'),
        table(['Euro-area / German releases', 'US releases'], ['ECB decision and press conference', 'FOMC decision, statement, press conference'], ['Euro-area HICP flash inflation', 'CPI, core CPI, PCE'], ['German and euro-area PMIs, Ifo, ZEW', 'Non-Farm Payrolls, unemployment, wages'], ['Euro-area GDP', 'ISM PMIs, retail sales, GDP']),
        ex('A news rule for EURUSD', 'No new entries from 30 minutes before to 30 minutes after any high-impact USD or EUR release. Open trades already in profit beyond 1R may stay; others are closed or reduced before the release.'),
        task('Add next week’s high-impact USD and EUR events to the Economic Calendar in this journal, with times in Ghana time.'),
      ],
      quiz: [
        q('When is EURUSD usually most liquid?', ['Asian session', 'London–New York overlap', 'Saturday', 'Just after rollover'], 1, 'Both major centres are open during the overlap.'),
        q('Which is a euro-area release that often moves EURUSD?', ['HICP flash inflation', 'US Non-Farm Payrolls', 'Japanese GDP', 'Bitcoin halving'], 0, 'HICP is the euro-area inflation measure watched by the ECB.'),
      ],
    },
    {
      id: 'm11-l03', path: E, title: 'EURUSD: volatility and practical specifications', minutes: 9,
      objectives: ['Measure EURUSD volatility', 'Set realistic stops and targets', 'Apply EURUSD contract details'],
      blocks: [
        p('EURUSD is usually less volatile than gold or Bitcoin, which is why it often has the tightest spreads and is popular with beginners. Volatility still changes a lot between quiet days and news days.'),
        list('Use the **ATR (14)** indicator on D1 and H1 to see the current average daily and hourly range. A stop smaller than a fraction of the H1 ATR is likely to be hit by normal noise.', 'Compare your target with the daily ATR: a target bigger than a full average day is unlikely in a day trade.', 'Typical specification: 1 lot = 100,000 EUR; 5 digits; 1 pip = 0.0001 ≈ USD 10 per lot on a USD account.'),
        f('Stop of 15 pips, 1% of USD 10,000 → lots = 100 ÷ (0.0015 × 100,000) = 0.66'),
        task('Note today’s D1 and H1 ATR for EURUSD. Compare with your last five EURUSD stops in the journal. Were any stops smaller than half the H1 ATR?'),
      ],
      quiz: [
        q('What does the ATR indicator measure?', ['Average true range — typical size of price movement', 'Trend direction', 'Swap', 'Account equity'], 0, 'ATR measures average range, a volatility gauge.'),
        q('On a USD account, roughly what is 1 pip worth on 1 lot of EURUSD?', ['USD 1', 'USD 10', 'USD 100', 'USD 0.10'], 1, '0.0001 × 100,000 = USD 10.'),
      ],
    },
    {
      id: 'm11-l04', path: X, title: 'XAUUSD: gold market behaviour and the dollar', minutes: 11,
      objectives: ['Explain what drives the gold price', 'Understand gold’s relationship with the US dollar and real rates', 'Recognise gold’s safe-haven role'],
      blocks: [
        p('XAUUSD is the price of one troy ounce of gold in US dollars. Gold is held by central banks, investors, funds and jewellery and industrial buyers. It pays no interest, so its attractiveness depends heavily on the alternatives.'),
        list('**US dollar**: gold is priced in dollars, so a stronger dollar tends to push XAUUSD down and a weaker dollar tends to push it up.', '**Real interest rates** (interest rates minus inflation): when real yields rise, holding a non-yielding asset costs more in lost interest, and gold often weakens; when real yields fall, gold often strengthens.', '**Safe-haven demand**: in crises, wars or financial stress, investors often buy gold.', '**Central-bank buying** and physical demand affect the longer-term trend.'),
        note('These relationships are tendencies. At times gold and the dollar rise together — for example when fear drives buying of both safe havens.'),
        task('Open XAUUSD and EURUSD H4 charts for the last month. Mark three days with big US data. Did both move in the same direction on those days?'),
      ],
      quiz: [
        q('All else equal, rising US real interest rates tend to…', ['Support gold', 'Weigh on gold', 'Have no effect', 'Stop gold trading'], 1, 'Gold pays no interest, so higher real yields make it relatively less attractive.'),
        q('Why can gold rise during a crisis?', ['It is seen as a safe haven', 'Its contract size changes', 'Spreads disappear', 'Brokers close'], 0, 'Investors often buy gold when fear is high.'),
      ],
    },
    {
      id: 'm11-l05', path: X, title: 'XAUUSD: interest rates, news sensitivity and volatility', minutes: 11,
      objectives: ['Know which news moves gold most', 'Size positions for gold’s volatility', 'Avoid typical gold mistakes'],
      blocks: [
        p('Gold reacts strongly to anything that changes expectations for US interest rates: **FOMC decisions and speeches, CPI, PCE, Non-Farm Payrolls** and big surprises in US growth data. Geopolitical headlines can also move it suddenly.'),
        list('Gold moves are large in price terms — tens of dollars on news days. A stop of a few dollars on a fast day can be pure noise.', 'Because 1 lot is usually 100 oz, a USD 10 move is USD 1,000 per lot. Lot sizes for gold are usually much smaller than for EURUSD at the same risk.', 'Spreads widen sharply around US data; stops can slip.', 'Gold often makes sharp sweeps of obvious highs and lows before moving — which is why the liquidity concepts in Module 4 are popular with gold traders.'),
        ex('Sizing gold', 'Account USD 5,000, risk 1% = USD 50. Structural stop 4.50 away. Lots = 50 ÷ (4.50 × 100) = 0.11. The same USD 50 on EURUSD with a 15-pip stop would be 0.33 lots.'),
        warn('The most common gold mistake is using EURUSD-sized lots. Always calculate — the Risk Management page uses your XAUUSD specification.'),
      ],
      quiz: [
        q('Account USD 2,000, risk 1%, XAUUSD stop 5.00 away (100 oz per lot). Lot size?', ['0.04', '0.4', '0.004', '4'], 0, '20 ÷ (5 × 100) = 0.04.'),
        q('Which release typically moves gold strongly?', ['US CPI', 'A local holiday in Australia', 'Bitcoin hash rate', 'None'], 0, 'US inflation changes rate expectations, which gold is sensitive to.'),
      ],
    },
    {
      id: 'm11-l06', path: X, title: 'XAUUSD: contract specifications', minutes: 8,
      objectives: ['Read your broker’s XAUUSD specification', 'Set digits, tick size and pip size correctly in the journal', 'Account for swap and trading hours'],
      blocks: [
        table(['Specification', 'Common value', 'Why it matters'], ['Contract size', '100 troy ounces per lot', 'Determines money per USD 1 move (USD 100 per lot)'], ['Digits', '2 (some brokers 3)', 'Smallest price step'], ['Tick size', '0.01 (or 0.001)', 'Smallest move; tick value = contract × tick'], ['“Pip”', 'Not standardised — often 0.10', 'Use money and price distance rather than pips'], ['Swap', 'Often negative for both buys and sells', 'Holding overnight costs money'], ['Trading hours', 'Nearly 24/5 with a daily break', 'No trading during the break; gaps possible']),
        steps('Open the XAUUSD specification in MT5.', 'Compare contract size, digits and tick size with Settings → Instruments → XAUUSD in this journal.', 'Edit the journal values if they differ. All risk, pip and P/L calculations will then match your broker.'),
        key('Some brokers offer smaller gold contracts (e.g. XAUUSDm or micro symbols) with a different contract size. Add those as their own instrument rather than reusing XAUUSD.'),
      ],
      quiz: [
        q('With a 100 oz contract, what is a 0.50 move worth on 0.20 lot?', ['USD 1', 'USD 10', 'USD 100', 'USD 0.10'], 1, '0.50 × 100 × 0.20 = USD 10.'),
        q('Why is it better to think in price distance and money for gold?', ['Pip definitions for gold vary between brokers', 'Gold has no price', 'Money is not relevant', 'It isn’t better'], 0, 'Pips are not standardised for gold.'),
      ],
    },
    {
      id: 'm11-l07', path: B, title: 'BTCUSD: Bitcoin market structure and 24/7 behaviour', minutes: 11,
      objectives: ['Understand how Bitcoin trading differs from forex', 'Know the main drivers of Bitcoin', 'Apply structure analysis to a 24/7 market'],
      blocks: [
        p('BTCUSD is the price of one bitcoin in US dollars. Bitcoin trades on many cryptocurrency exchanges around the world **24 hours a day, 7 days a week**. When you trade BTCUSD with a forex broker, you usually trade a **CFD** — a contract that tracks the price — not the coin itself.'),
        list('**No session close**: there is no daily close or weekend break in the underlying market, so “daily candles” depend on your broker’s server time.', '**Drivers**: crypto-specific news (regulation, exchange problems, ETF flows, network events), broad risk appetite and US-dollar liquidity.', '**Structure still works**: swing highs/lows, BOS, liquidity at round numbers and previous highs are widely watched in Bitcoin too.', '**Round numbers** like 90,000 and 100,000 often attract attention and liquidity.'),
        task('Compare the BTCUSD H1 chart on a weekday and on the following Saturday. Note the size of candles and how clean the structure looks.'),
      ],
      quiz: [
        q('When you trade BTCUSD at a forex broker you usually trade…', ['The actual coin in a wallet', 'A CFD that tracks the price', 'A bond', 'A stock'], 1, 'Forex brokers typically offer Bitcoin as a CFD.'),
        q('What is different about the Bitcoin market compared with forex?', ['It trades 24/7 including weekends', 'It closes every evening', 'It has no price movement', 'It cannot be charted'], 0, 'The underlying crypto market never closes.'),
      ],
    },
    {
      id: 'm11-l08', path: B, title: 'BTCUSD: volatility, liquidity and weekend risk', minutes: 11,
      objectives: ['Size positions for Bitcoin volatility', 'Recognise thin liquidity conditions', 'Manage weekend risk'],
      blocks: [
        p('Bitcoin is usually far more volatile than EURUSD and often more volatile than gold, in percentage terms. Moves of several percent in a day are common, and very large moves happen during news or liquidation cascades (when many leveraged positions are forced to close).'),
        list('Use ATR on H1 and D1 to set realistic stops — a stop that would be wide on EURUSD may be tiny on Bitcoin.', 'Liquidity is thinner at weekends and during Asian night hours; spreads at your broker may widen and price can move sharply on little volume.', 'Your broker may increase margin requirements or widen spreads for crypto at weekends.', 'A position held through the weekend can move a long way while you are away. Decide in your plan: reduce, close, or hold with a stop you accept being hit.'),
        ex('Sizing Bitcoin', 'Account USD 10,000, risk 1% = USD 100. Structural stop 650 away. With 1 BTC per lot: 100 ÷ (650 × 1) = 0.15 lots.'),
        warn('Crypto CFDs often carry significant swap/financing charges. Check the cost before holding positions for days.'),
      ],
      quiz: [
        q('Account USD 4,000, risk 1%, BTCUSD stop 800 away, 1 BTC per lot. Lot size?', ['0.05', '0.5', '0.005', '5'], 0, '40 ÷ 800 = 0.05.'),
        q('Why can weekends be risky for BTCUSD positions?', ['Thinner liquidity and possible sharp moves while you are away', 'Bitcoin stops trading', 'Spreads are always zero', 'There is no risk'], 0, 'The market keeps moving with less liquidity.'),
      ],
    },
    {
      id: 'm11-l09', path: B, title: 'BTCUSD: CFD contract specifications', minutes: 8,
      objectives: ['Read a crypto CFD specification', 'Set BTCUSD correctly in the journal', 'Understand financing and margin for crypto'],
      blocks: [
        table(['Specification', 'Common value', 'Check'], ['Contract size', '1 BTC per lot', 'Some brokers use smaller contracts'], ['Digits / tick size', '2 / 0.01', 'Affects the smallest price step'], ['Minimum lot / step', '0.01 / 0.01', 'Small accounts may not be able to size wide stops correctly'], ['Leverage', 'Usually much lower than for forex', 'Margin per lot is higher'], ['Swap / financing', 'Often charged daily, including weekends', 'Holding costs add up'], ['Trading hours', 'Often 24/7 with maintenance breaks', 'Know when you cannot trade']),
        p('In this journal, BTCUSD is set up with contract size 1, tick size 0.01 and “pip” = 1.00 of price — an internal convention so pip-based fields have meaning. Change these values to match your broker’s specification in **Settings → Instruments**.'),
        key('With a 0.01 minimum lot and a 1 BTC contract, a 1,000-dollar stop costs at least USD 10. On a small account at 1% risk, some Bitcoin setups are simply too big to take — skip them rather than shrinking the stop.'),
      ],
      quiz: [
        q('Minimum lot 0.01, contract 1 BTC, stop 1,500 away. What is the smallest possible risk?', ['USD 1.50', 'USD 15', 'USD 150', 'USD 0.15'], 1, '0.01 × 1 × 1,500 = USD 15.'),
        q('Leverage on crypto CFDs is usually…', ['Lower than on major forex pairs', 'Always unlimited', 'Higher than forex', 'Not applicable'], 0, 'Brokers usually set lower leverage on crypto because of volatility.'),
      ],
    },
  ],
  exam: [
    q('Same account, same 1% risk. Which typically needs the SMALLEST lot size: EURUSD with a 15-pip stop or XAUUSD with a 5.00 stop (100 oz)?', ['EURUSD', 'XAUUSD', 'They are equal', 'Impossible to say'], 1, 'EURUSD: 0.0015 × 100,000 = 150 per lot. XAUUSD: 5 × 100 = 500 per lot. Gold needs fewer lots.'),
    q('Which statement about BTCUSD at a broker is correct?', ['It is usually a CFD that can trade at weekends', 'It closes at 17:00 every day', 'It has the same contract as EURUSD', 'It has no swap'], 0, 'Crypto CFDs often trade 24/7 and carry financing costs.'),
    q('US CPI surprises higher. The most typical first reaction is…', ['EURUSD up, gold up', 'EURUSD down, gold down', 'Only Bitcoin moves', 'No reaction'], 1, 'Hotter US inflation tends to lift the dollar and real-rate expectations, pressuring EURUSD and gold.'),
    q('Your broker quotes gold with 3 digits. What should you do in the journal?', ['Nothing', 'Set digits 3 and tick size 0.001 for XAUUSD in Settings → Instruments', 'Delete gold', 'Change the contract to 1'], 1, 'Match the specification so calculations are correct.'),
  ],
};
