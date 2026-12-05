'use strict';
const { p, h, list, note, key, warn, q, strategy } = require('./_h');

const S = (id, title, objectives, s, quiz, minutes = 12) => ({ id, title, minutes, objectives, blocks: [strategy(s)], quiz });

module.exports = {
  id: 'm08', number: 8, title: 'Trading strategies',
  summary: 'Thirteen strategy templates — each with conditions, entry rules, stop and target logic, invalidations, an example chart, common mistakes and a practice exercise. None guarantees profit.',
  lessons: [
    S('m08-l01', 'Trend continuation', ['Define a tradable trend', 'Enter in the trend direction after a pause'], {
      explanation: 'Trend continuation means joining an established trend after it pauses, on the basis that trends tend to persist more often than they reverse at any given moment. You do not try to catch the top or bottom; you take the middle of the move.',
      diagram: 'pullback',
      conditions: ['Clear HH/HL (or LH/LL) structure on the direction timeframe (H1)', 'At least one recent break of structure in the trend direction', 'Room to the next opposing higher-timeframe level of at least 2R'],
      entry: ['Wait for a pause or pullback on the setup timeframe', 'Enter when the lower timeframe breaks structure back in the trend direction', 'Or: enter on the break of a small consolidation in the trend direction'],
      stop: ['Beyond the most recent pullback swing (the HL in an uptrend)', 'Add a buffer for spread'],
      target: ['The next swing high/low or liquidity pool in the trend direction', 'Optional: trail the stop below each new HL'],
      invalidation: ['A close beyond the protected swing (CHoCH on the direction timeframe)', 'Price stalls into a higher-timeframe level before reaching 1R'],
      mistakes: ['Entering after a long extended run with no pullback', 'Calling a range a trend', 'Placing the stop inside the noise of the pullback'],
      exercise: 'On H1 charts of all three instruments, find the most recent clear trend. Mark three continuation entries that met the rules above and calculate the R each would have achieved at the next swing. Record them in a journal note.',
    }, [q('Trend continuation tries to capture…', ['The exact top or bottom', 'The middle of an established move after a pause', 'Only news spikes', 'Range edges'], 1, 'It joins an existing trend after a pause.'), q('Which invalidates an uptrend continuation idea?', ['A close below the protected higher low', 'A small red candle', 'A new high', 'A doji'], 0, 'Breaking the protected HL changes the structure.')]),

    S('m08-l02', 'Pullback trading', ['Measure a healthy pullback', 'Combine pullback depth with zones'], {
      explanation: 'Pullback trading is the most common form of trend continuation: you wait for price to move back against the trend into “value” — a zone, discount, or a moving average — and enter when it turns back. It is the core of the H1 → M15 → M5 approach.',
      diagram: 'pullback',
      conditions: ['H1 trend defined', 'Pullback on M15 reaches a zone: order block, FVG, prior structure or the 50–79% retracement of the H1 leg', 'Pullback is corrective (overlapping candles), not a strong impulsive reversal'],
      entry: ['M5 break of structure back in the H1 direction', 'Confirming candle close (engulfing or momentum)'],
      stop: ['Beyond the pullback extreme (M5 swing low/high in the zone)', 'Or beyond the M15 zone'],
      target: ['The H1 swing high/low that started the pullback, then the next liquidity beyond it', 'Minimum 1:2'],
      invalidation: ['Pullback breaks the H1 protected swing', 'Pullback is impulsive with large candles and FVGs against the trend'],
      mistakes: ['Buying the first red candle as a “pullback”', 'Entering without lower-timeframe confirmation', 'Ignoring that a deep, fast pullback is often a reversal'],
      exercise: 'Collect five EURUSD pullback setups from the last month. For each, record the retracement % of the H1 leg, whether the zone held, and the R result. Do deeper pullbacks work better for you?',
    }, [q('Which pullback is more trustworthy for continuation?', ['Slow, overlapping, corrective candles', 'Huge impulsive candles against the trend', 'A gap through the protected low', 'Any red candle'], 0, 'Corrective pullbacks suggest a pause; impulsive ones suggest a possible reversal.'), q('What triggers the entry in the AF pullback approach?', ['An M5 break of structure back in the H1 direction with a confirming candle', 'Time of day only', 'The first touch of any line', 'A news headline'], 0, 'Confirmation is the lower-timeframe shift.')]),

    S('m08-l03', 'Breakout trading', ['Trade a confirmed break of a range or level', 'Use the retest to reduce false breaks'], {
      explanation: 'A breakout strategy trades price leaving a range or breaking a key level, expecting expansion in the break direction. Because many breakouts fail, the safer version waits for a close beyond the level and a retest.',
      diagram: 'breakout',
      conditions: ['A well-defined range or level with several reactions', 'Volatility contraction before the break (smaller candles)', 'Break in the direction of the higher-timeframe trend is preferred'],
      entry: ['Candle **body closes** beyond the level', 'Enter on the retest of the broken level with lower-timeframe confirmation', 'Aggressive alternative: enter on the close of the breakout candle (more false breaks)'],
      stop: ['Back inside the range, beyond the retest swing', 'Not merely just behind the level, where false-break wicks reach'],
      target: ['Measured move: the height of the range projected from the breakout point', 'The next higher-timeframe level'],
      invalidation: ['Price closes back inside the range', 'The retest fails with a strong rejection the other way'],
      mistakes: ['Chasing a large breakout candle with a far-away stop', 'Buying breaks right before high-impact news', 'Trading breakouts in the quiet part of the day'],
      exercise: 'Mark the Asian range on XAUUSD for ten days. Count how many London breakouts closed outside and held versus failed. What does that tell you about entering on the break versus the retest?',
    }, [q('What is the purpose of waiting for a retest?', ['To reduce the number of false breakouts traded', 'To increase spread', 'To avoid using a stop', 'It has no purpose'], 0, 'A successful retest gives evidence the break is genuine.'), q('A common measured-move target for a range breakout is…', ['The range height projected from the breakout', 'Always 10 pips', 'The previous low', 'Zero'], 0, 'Projecting the range height is a widely used target method.')]),

    S('m08-l04', 'Range trading', ['Trade between support and resistance', 'Know when a range is likely to end'], {
      explanation: 'When there is no trend, price often oscillates between support and resistance. Range trading sells near the top and buys near the bottom, with tight invalidation just outside the range.',
      diagram: 'range',
      conditions: ['At least two clear touches of both range high and range low', 'Higher timeframe not trending strongly', 'No high-impact news due'],
      entry: ['Rejection at the range edge (pin bar, engulfing) on the setup timeframe', 'Ideally after a small sweep beyond the edge that closes back inside'],
      stop: ['Just beyond the range edge and the sweep wick'],
      target: ['The range midpoint first, then the opposite edge'],
      invalidation: ['A body close outside the range', 'Momentum candles pressing into the edge without rejection'],
      mistakes: ['Range trading in a trending market', 'Holding for the far edge when price stalls at the midpoint', 'Ignoring that ranges eventually break'],
      exercise: 'Find a recent H1 range on EURUSD. Plan two range trades (one at each edge) with entry, stop and target. Calculate R for each. Would the midpoint target still give 1:1.5 or better?',
    }, [q('Where is the stop in range trading?', ['In the middle of the range', 'Just beyond the range edge and any sweep wick', 'At the opposite edge', 'No stop needed'], 1, 'If price closes beyond the edge, the range idea is invalid.'), q('Range trading is least suitable when…', ['The higher timeframe is trending strongly', 'Price is sideways', 'Both edges are clear', 'Spreads are normal'], 0, 'Trends break ranges.')]),

    S('m08-l05', 'Support and resistance trading', ['Trade reactions at higher-timeframe levels', 'Use role reversal'], {
      explanation: 'This strategy waits for price to reach a strong higher-timeframe support or resistance zone and trades the reaction — or, after a break, the retest from the other side (role reversal).',
      diagram: 'sr',
      conditions: ['A daily or H4 zone with a strong previous reaction', 'Price arrives at the zone for the first or second time', 'Direction of the trade agrees with the higher-timeframe context'],
      entry: ['Rejection candle at the zone on H1/M15', 'Lower-timeframe break of structure away from the zone'],
      stop: ['Beyond the far side of the zone'],
      target: ['The next opposing zone', 'Recent swing high/low'],
      invalidation: ['Clean body close through the zone with momentum', 'Multiple retests that weaken the zone'],
      mistakes: ['Drawing too many levels', 'Using thin lines instead of zones', 'Buying support in a strong downtrend without confirmation'],
      exercise: 'Choose three daily zones on XAUUSD. Set a price alert for each. When price arrives, note the reaction on H1 without trading — just observe. Afterwards compare with your notes.',
    }, [q('Where does the stop go for a buy at support?', ['Beyond the far (lower) side of the support zone', 'At the top of the zone', 'At entry', 'Nowhere'], 0, 'If price closes below the zone, support has failed.'), q('Role reversal means…', ['Broken resistance can act as support', 'The broker changes sides', 'Long becomes short automatically', 'Spreads reverse'], 0, 'Levels often switch roles after a decisive break.')]),

    S('m08-l06', 'Liquidity sweep setups', ['Trade the reversal after a sweep', 'Combine the sweep with structure confirmation'], {
      explanation: 'A liquidity sweep setup waits for price to take an obvious high or low — previous day, session or equal highs/lows — then reverse. It is usually traded in the direction of the higher-timeframe trend: in an uptrend, a sweep of sell-side liquidity below a low before the move higher.',
      diagram: 'liquidity',
      conditions: ['An obvious liquidity pool (equal lows, Asian low, previous day low)', 'Higher-timeframe bias in the reversal direction', 'Sweep happens during an active session (London or New York)'],
      entry: ['Price trades beyond the pool and closes back inside', 'Lower-timeframe CHoCH in the reversal direction', 'Entry on the confirming close or a retrace into the move’s FVG/OB'],
      stop: ['Beyond the sweep wick extreme'],
      target: ['The opposite liquidity pool (e.g. Asian high, previous day high)', 'Minimum 1:2'],
      invalidation: ['Price accepts beyond the level (body closes and holds)', 'No lower-timeframe structure shift within a reasonable time'],
      mistakes: ['Assuming every break is a sweep', 'Entering before the close back inside', 'Placing the stop inside the sweep wick'],
      exercise: 'Review the last 20 London opens on EURUSD. Record which side of the Asian range was swept first, and whether price then reached the other side. Calculate the percentage.',
    }, [q('Where is the stop for a sweep reversal?', ['Beyond the sweep wick', 'At the swept level exactly', 'Halfway to target', 'None'], 0, 'If price goes beyond the sweep extreme, the reversal failed.'), q('What turns a suspected sweep into an entry?', ['Close back inside plus a lower-timeframe CHoCH', 'Any wick', 'A news release', 'The weekend'], 0, 'Confirmation prevents fading real breakouts.')]),

    S('m08-l07', 'Order-block setups', ['Trade the return to an order block', 'Filter order blocks by quality'], {
      explanation: 'Order-block setups wait for price to return to the last opposing candle before a structure-breaking impulse, expecting a reaction there. It is a framework — test it and journal results.',
      diagram: 'orderblock',
      conditions: ['The impulse from the order block broke structure', 'The block is unmitigated (first return)', 'Located in discount for buys / premium for sells, in the H1 direction'],
      entry: ['Price enters the block', 'M5 confirmation inside the block (BOS + confirming candle)', 'Or a limit order at the block with a reduced position size (aggressive)'],
      stop: ['Beyond the order block extreme'],
      target: ['The swing that the impulse created and the liquidity beyond it'],
      invalidation: ['Body close through the full block', 'Block already revisited several times'],
      mistakes: ['Marking every candle as an order block', 'Ignoring higher-timeframe direction', 'Using blocks with no break of structure'],
      exercise: 'Mark 10 order blocks on M15 charts last week using strict rules (impulse + BOS + first return). Record how many produced at least a 2R move. That is your evidence.',
    }, [q('Which order block qualifies best?', ['One whose impulse broke structure and has not been revisited', 'Any doji', 'One revisited five times', 'One against the H1 trend in premium'], 0, 'Impulse + BOS + first return + correct location.'), q('Where does the stop sit?', ['Beyond the order block extreme', 'Inside the block', 'At target', 'At entry'], 0, 'A close through the block invalidates it.')]),

    S('m08-l08', 'Fair value gap setups', ['Use FVGs as entry zones in the trend', 'Combine FVGs with structure'], {
      explanation: 'An FVG setup waits for price to return into a fair value gap left by an impulsive move in the trend direction, and looks for a reaction from inside the gap — often around its 50% level.',
      diagram: 'fvg',
      conditions: ['The FVG was created by a structure-breaking impulse', 'It aligns with the H1 direction', 'Ideally overlaps an order block or sits in discount/premium'],
      entry: ['Price trades into the FVG', 'Rejection and M5 confirmation inside or at the 50% level'],
      stop: ['Beyond the FVG (below candle 1 high for a bullish FVG, plus buffer) or beyond the swing it protects'],
      target: ['The high/low of the impulse leg and the liquidity beyond'],
      invalidation: ['Body closes through the whole gap', 'The impulse that made the gap is fully retraced'],
      mistakes: ['Trading tiny FVGs on M1 as if they were significant', 'Ignoring direction', 'Expecting every gap to be filled exactly'],
      exercise: 'Find five bullish and five bearish M15 FVGs in trend direction. Record whether price reacted from the 50% level, the far edge, or went through. Which reaction is most common on your instrument?',
    }, [q('What makes an FVG more meaningful?', ['Created by a structure-breaking impulse in the trend direction', 'Any size on M1', 'Against the H1 trend', 'At the weekend'], 0, 'Context and impulse quality matter.'), q('A bullish FVG is fully closed through by bodies. This…', ['Invalidates the setup', 'Confirms it', 'Means nothing', 'Increases R'], 0, 'If the gap fails completely, the idea is invalid.')]),

    S('m08-l09', 'Market structure strategies', ['Trade BOS and CHoCH sequences', 'Use structure as both entry and exit logic'], {
      explanation: 'Pure structure trading uses only swing points: enter after a break of structure confirms direction, exit when a change of character appears against you. It is objective and ties directly to Module 3.',
      diagram: 'bos-choch',
      conditions: ['A clear swing sequence on the direction timeframe', 'A fresh BOS in the trade direction'],
      entry: ['After BOS, wait for a pullback to the broken level or the last swing', 'Enter on lower-timeframe CHoCH back in the trade direction'],
      stop: ['Beyond the swing that led to the BOS'],
      target: ['Trail behind each new swing; exit on a CHoCH against the position', 'Or the next liquidity pool'],
      invalidation: ['CHoCH against the position on the direction timeframe'],
      mistakes: ['Mixing wick and body rules', 'Reading structure on too low a timeframe', 'Exiting on every small counter-swing'],
      exercise: 'Write your exact swing and break rules (candles each side, body or wick). Then backtest 20 H1 swings on EURUSD by scrolling the chart forward one candle at a time. Record every trade in a spreadsheet or journal note.',
    }, [q('In a structure strategy, a typical exit for a long is…', ['A CHoCH against the position', 'A green candle', 'A fixed time', 'Never exit'], 0, 'A change of character warns the trend may be ending.'), q('Why define body vs wick rules?', ['So breaks are read consistently', 'Brokers require it', 'It changes the spread', 'It does not matter'], 0, 'Consistency makes results measurable.')]),

    S('m08-l10', 'Scalping', ['Understand the demands of very short-term trading', 'Account for costs'], {
      explanation: 'Scalping takes very short trades — seconds to a few minutes — aiming for small moves, usually on M1–M5. It needs tight spreads, fast execution, high concentration and strict discipline. Costs are a large share of each trade.',
      diagram: 'm5-entry',
      conditions: ['Very liquid market and session (EURUSD in London/New York overlap)', 'Low spread and commission relative to the target', 'No news in the next minutes'],
      entry: ['M1/M5 structure break in the direction of the M15/H1 bias', 'Clear trigger candle at a micro level'],
      stop: ['Tight, beyond the micro swing — but not inside the normal spread/noise'],
      target: ['Small fixed R (1–1.5R) or the nearest micro liquidity'],
      invalidation: ['Spread widens', 'No follow-through within a few candles'],
      mistakes: ['Ignoring that costs eat a big part of small targets', 'Overtrading', 'Scalping around news', 'Scalping when tired'],
      exercise: 'Calculate how much of a 5-pip EURUSD target is consumed by a 0.8-pip spread plus a USD 7 per-lot commission (≈0.7 pip). Then decide whether scalping suits your account.',
    }, [q('What is the biggest structural challenge in scalping?', ['Costs are large relative to small targets', 'It uses daily charts', 'It has no stops', 'It only works on Bitcoin'], 0, 'Spread and commission consume a big share of small profits.'), q('When should a scalper avoid trading?', ['Just before high-impact news', 'In the London session', 'When spreads are tight', 'On EURUSD'], 0, 'News widens spreads and causes slippage.')], 10),

    S('m08-l11', 'Day trading', ['Structure a trading day', 'Close positions before the session ends'], {
      explanation: 'Day trading opens and closes positions within the same day, avoiding overnight swap and gap risk. The H1 → M15 → M5 workflow is a day-trading approach.',
      diagram: 'sessions',
      conditions: ['Defined trading window (e.g. London open and London–New York overlap)', 'Bias prepared before the session', 'Daily loss limit and maximum trades per day set'],
      entry: ['Only setups from your plan during your window'],
      stop: ['Structural stop from the setup timeframe'],
      target: ['Session liquidity: the day’s high/low, the previous day’s high/low'],
      invalidation: ['Daily loss limit reached', 'Session ends without setup — no trade is a valid outcome'],
      mistakes: ['Trading outside your window because you missed a move', 'Holding a losing day trade overnight hoping it recovers', 'Too many trades'],
      exercise: 'Plan your trading day in your Trading Plan: your window in Ghana time, maximum trades, daily loss limit, and the time you will stop regardless of results.',
    }, [q('A key advantage of day trading is…', ['No overnight swap or weekend gap risk', 'Guaranteed profits', 'No stops needed', 'Unlimited trades'], 0, 'Closing within the day avoids financing and gap risk.'), q('If no valid setup appears during your window…', ['No trade is the correct outcome', 'Force a trade', 'Double tomorrow', 'Trade at night'], 0, 'Waiting is part of the plan.')], 10),

    S('m08-l12', 'Swing trading', ['Hold trades for days', 'Manage swap and weekend risk'], {
      explanation: 'Swing trading holds positions for several days to weeks to capture larger moves on H4/D1 structure. It needs wider stops (so smaller lot sizes), patience, and awareness of swap and weekend gaps — especially on Bitcoin and gold.',
      diagram: 'trend-up',
      conditions: ['Clear D1/H4 structure', 'Entry at a higher-timeframe zone', 'Swap cost understood for the expected holding time'],
      entry: ['H4/H1 confirmation at a daily zone in the trend direction'],
      stop: ['Beyond the H4/D1 swing — wider in price, so size smaller'],
      target: ['Daily/weekly liquidity; partial profits along the way'],
      invalidation: ['Daily close beyond the protected swing'],
      mistakes: ['Using day-trading lot sizes with swing-trading stops', 'Checking the chart every five minutes and closing early', 'Ignoring weekend risk on BTCUSD'],
      exercise: 'Plan one swing trade on XAUUSD on paper: entry zone, D1 stop, target, lot size at 1% risk, and an estimate of swap for five nights using your broker’s specification.',
    }, [q('Why are swing-trading lot sizes usually smaller?', ['Stops are wider in price', 'Brokers forbid large lots', 'Swap is zero', 'They are not smaller'], 0, 'Same % risk with a wider stop means fewer lots.'), q('Which extra risk matters most for holding BTCUSD over the weekend?', ['Crypto trades 24/7 with thinner weekend liquidity and possible sharp moves', 'There is no risk', 'Margin is free', 'Spreads disappear'], 0, 'Weekend moves can be sharp while you are not watching.')], 10),

    S('m08-l13', 'AMD strategy', ['Trade the accumulation–manipulation–distribution rhythm', 'Tie it to the H1 bias and sessions'], {
      explanation: 'The AMD strategy reads a session as accumulation (a range, often Asia), manipulation (a sweep of one side, often at the London open) and distribution (the move in the direction of the higher-timeframe bias). It combines Module 4 concepts with session timing.',
      diagram: 'amd',
      conditions: ['Clear H1/H4 bias', 'A defined accumulation range before the active session', 'A sweep of the side **opposite** to the bias (below the range for a bullish bias)'],
      entry: ['After the sweep, M5 CHoCH in the bias direction', 'Entry on the confirming close or a retrace into the M5 FVG/order block'],
      stop: ['Beyond the manipulation extreme'],
      target: ['The opposite side of the accumulation range, then the H1 liquidity'],
      invalidation: ['Price keeps going in the sweep direction and closes beyond it on M15', 'Sweep occurs in the bias direction instead (no manipulation against the bias)'],
      mistakes: ['Forcing AMD on news days', 'Entering during accumulation', 'Ignoring the H1 bias'],
      exercise: 'For 15 trading days, record on XAUUSD: Asian range high/low, which side London swept, whether the move then reached the opposite side. Compute how often the full AMD pattern appeared.',
    }, [q('With a bullish bias, the manipulation phase is expected to…', ['Sweep below the accumulation range', 'Sweep above the range', 'Not happen', 'Happen on Sunday'], 0, 'A sweep against the bias precedes distribution in the bias direction.'), q('Where is the stop placed?', ['Beyond the manipulation extreme', 'Inside the range', 'At the open', 'No stop'], 0, 'If price extends beyond the sweep, the scenario has failed.')]),
  ],
  exam: [
    q('Which element appears in every strategy template in this module?', ['An invalidation condition', 'A guaranteed win rate', 'No stop-loss', 'Fixed 10-pip targets'], 0, 'Every strategy defines when it is wrong.'),
    q('A breakout trader enters on the retest. Where does the stop go?', ['Back inside the range beyond the retest swing', 'Exactly on the level', 'At the target', 'Nowhere'], 0, 'Beyond the retest swing inside the range — if price returns there, the break failed.'),
    q('Which strategy is MOST affected by trading costs?', ['Scalping', 'Swing trading', 'Position trading', 'All equally'], 0, 'Small targets make costs a large share of each trade.'),
    q('Before trading any new strategy with real money you should…', ['Test it on demo and record every trade in your journal', 'Increase risk to learn faster', 'Trust it because it is popular', 'Skip the stop-loss'], 0, 'Evidence comes from tested, recorded results.'),
  ],
};
