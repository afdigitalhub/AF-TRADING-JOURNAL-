'use strict';
const { p, h, list, steps, note, key, warn, ex, f, table, fig, task, q } = require('./_h');

module.exports = {
  id: 'm03', number: 3, title: 'Market structure',
  summary: 'Reading the skeleton of price: swing points, bullish and bearish structure, consolidation, break of structure, change of character and support and resistance.',
  lessons: [
    {
      id: 'm03-l01', title: 'Swing highs and swing lows', minutes: 9,
      objectives: ['Identify a swing high and a swing low objectively', 'Ignore minor noise inside a move', 'Mark swings consistently on any timeframe'],
      blocks: [
        p('Price never moves in a straight line. It moves in waves: a push, a pause or pullback, another push. The turning points of these waves are **swing highs** (local peaks) and **swing lows** (local troughs). Market structure is simply the pattern those points make.'),
        h('A simple, repeatable definition'),
        list('A **swing high** is a candle whose high is higher than the highs of at least the two candles before it and the two after it.', 'A **swing low** is a candle whose low is lower than the lows of at least the two candles before it and the two after it.', 'A swing is only confirmed once the candles after it have closed — until then it may still extend.'),
        p('You can use more candles on each side (three or five) to filter out small swings. What matters is that you use **the same rule every time**, so your structure reads the same way next week as it does today.'),
        note('Not every wiggle is important. On H1, mark the swings that clearly started a new leg. Inside a strong move you will often see tiny swings on M5 that do not appear on H1 at all — that is normal.'),
        task('On an H1 chart of EURUSD covering the last two weeks, mark every swing high and swing low using the “two candles each side” rule. How many did you find? Now repeat with three candles each side and compare.'),
      ],
      quiz: [
        q('Using the two-candle rule, when is a swing high confirmed?', ['As soon as price touches it', 'After the two candles following it have closed with lower highs', 'At the end of the week', 'Never'], 1, 'A swing high needs lower highs on both sides; the right-hand side is only known once those candles close.'),
        q('Why use a fixed rule for marking swings?', ['So the structure is read consistently and is not based on mood', 'Because brokers require it', 'To increase leverage', 'It makes no difference'], 0, 'A fixed rule removes guesswork and lets you compare and review your analysis honestly.'),
      ],
    },
    {
      id: 'm03-l02', title: 'Bullish, bearish structure and trend identification', minutes: 12,
      objectives: ['Define an uptrend and a downtrend by swing points', 'Identify the current trend on any timeframe', 'Know which swing protects a trend'],
      blocks: [
        p('A **bullish structure (uptrend)** is a sequence of **higher highs (HH)** and **higher lows (HL)**: each push goes further than the last, and each pullback stops above the previous low. A **bearish structure (downtrend)** is a sequence of **lower highs (LH)** and **lower lows (LL)**.'),
        fig('trend-up', 'Bullish structure'),
        fig('trend-down', 'Bearish structure'),
        h('Identifying the trend in three steps'),
        steps('Mark the last three or four swing highs and lows on the timeframe you are reading.', 'Compare them: are highs and lows both rising (bullish), both falling (bearish), or mixed (no clear trend / range)?', 'Find the **protected swing**: in an uptrend, the most recent higher low that led to a new high. As long as price stays above it, the bullish structure is intact. In a downtrend, it is the most recent lower high.'),
        p('Trends exist on every timeframe at the same time. A daily uptrend can contain an H1 downtrend (a pullback). This is why you must always say **which timeframe** you are describing: “H1 bullish, M15 pulling back.”'),
        key('In your journal, the field **H1 market direction** (bullish / bearish / ranging) records exactly this. Reviewing it against results shows whether you trade better with or against H1 structure.'),
        task('Look at XAUUSD on H1. Label the last four swings HH/HL or LH/LL. Write down the direction and the price of the protected swing. Check it again tomorrow: did structure hold or break?'),
      ],
      quiz: [
        q('Which sequence describes a bullish structure?', ['Lower highs and lower lows', 'Higher highs and higher lows', 'Equal highs and equal lows', 'Higher highs and lower lows'], 1, 'Uptrend = higher highs and higher lows.'),
        q('In an uptrend, which swing must hold for the structure to remain bullish?', ['The most recent higher low that led to a new high', 'The very first candle of the chart', 'Any swing high', 'The daily open'], 0, 'The protected higher low; a decisive close below it changes the picture.'),
        q('H1 shows lower highs and lower lows. What is the H1 direction?', ['Bullish', 'Bearish', 'Ranging', 'Unknown'], 1, 'Lower highs and lower lows define a bearish structure.'),
      ],
    },
    {
      id: 'm03-l03', title: 'Consolidation and ranges', minutes: 8,
      objectives: ['Recognise consolidation', 'Understand why ranges trap trend traders', 'Decide when not to trade'],
      blocks: [
        p('When buyers and sellers are balanced, price moves sideways between a ceiling and a floor. This is **consolidation** or a **range**. Highs stop making progress and lows stop falling.'),
        fig('range', 'A range between support and resistance'),
        list('Ranges often appear before important news, during the quiet Asian session, and after a strong trend as the market “digests” the move.', 'Inside a range, breakouts frequently fail: price pokes above the high, then falls back in. Each false break traps traders who bought the break.', 'Range highs and lows collect stop-loss orders — liquidity — which is often taken before the real move begins (Module 4).'),
        warn('A trend strategy used inside a range produces a string of small losses. If your H1 direction is honestly “ranging”, the professional decision is usually **no trade** — or a strategy designed for ranges (Module 8).'),
        task('Find the Asian session range (roughly 00:00–07:00 GMT) on EURUSD for the last five days. Mark the high and low. In how many days did London break one side and then reverse?'),
      ],
      quiz: [
        q('What characterises consolidation?', ['Strong higher highs', 'Price moving sideways between a ceiling and a floor', 'Only gaps', 'Rising spreads'], 1, 'In consolidation highs and lows stop progressing and price stays within a range.'),
        q('What often happens to breakouts inside a range?', ['They always succeed', 'Many fail and price returns inside the range', 'They close the market', 'They only happen at weekends'], 1, 'False breaks are common in ranges, trapping traders who buy or sell the break.'),
      ],
    },
    {
      id: 'm03-l04', title: 'Break of structure, change of character and market structure shifts', minutes: 13,
      objectives: ['Define a break of structure (BOS)', 'Define a change of character (CHoCH)', 'Use a structure shift on a lower timeframe as confirmation'],
      blocks: [
        p('A **break of structure (BOS)** happens when price breaks beyond a swing point **in the direction of the trend**: in an uptrend, a candle closes above the previous swing high. It confirms that the trend is continuing.'),
        p('A **change of character (CHoCH)** is the **first** break **against** the trend: in an uptrend, price closes below the most recent higher low. It is an early warning that the trend may be ending — not proof that a new trend has started.'),
        fig('bos-choch', 'BOS confirms the trend; CHoCH is the first break against it'),
        h('Body close or wick?'),
        p('Decide your rule and keep it. Many traders require a **candle body close** beyond the level; a wick through it that closes back inside is treated as a liquidity sweep rather than a break. The journal does not decide this for you — write your choice into your trading plan.'),
        h('Market structure shift on a lower timeframe'),
        p('When an H1 uptrend pulls back, the M5 chart shows its own small downtrend. When that M5 downtrend produces a CHoCH upward — price breaks above the last M5 lower high — the lower timeframe has **shifted** back in line with H1. That is exactly the kind of confirmation the H1 → M15 → M5 workflow looks for.'),
        fig('m5-entry', 'A lower-timeframe shift inside the higher-timeframe setup'),
        warn('A CHoCH on M1 or M5 against a strong H1 trend is usually just a pullback. Read breaks in the context of the timeframe above.'),
        task('On EURUSD M15, find one example of a BOS in an uptrend and one CHoCH. Take screenshots and save them in a journal note titled “Structure examples”. Write the exact price and whether the break was a body close.'),
      ],
      quiz: [
        q('In an uptrend, price closes above the previous swing high. This is…', ['A change of character', 'A break of structure', 'A range', 'A gap'], 1, 'A break in the direction of the trend is a break of structure (BOS).'),
        q('In an uptrend, the first close below the most recent higher low is…', ['A BOS', 'A CHoCH (change of character)', 'Proof of a new downtrend', 'A spread'], 1, 'The first break against the trend is a change of character — an early warning, not a guarantee.'),
        q('A wick pierces a swing high but the candle closes back below. With a body-close rule, this is treated as…', ['A confirmed break of structure', 'Not a break — possibly a liquidity sweep', 'A margin call', 'A trend change'], 1, 'With a body-close rule, a wick-only break does not count as BOS and may be a sweep of the liquidity above the high.'),
      ],
    },
    {
      id: 'm03-l05', title: 'Support and resistance', minutes: 11,
      objectives: ['Draw support and resistance as zones', 'Judge the strength of a level', 'Understand role reversal'],
      blocks: [
        p('**Support** is an area below price where buying has previously been strong enough to stop a fall. **Resistance** is an area above price where selling has stopped a rise. They form because traders remember prices, place orders around them, and react to them again.'),
        fig('sr', 'Support and resistance are zones'),
        h('Drawing good levels'),
        list('Draw **zones**, not thin lines — price rarely turns at exactly the same tick. Use the area between the candle bodies and wicks of the reactions.', 'Start on the higher timeframe. A daily or H4 level outweighs an M5 level.', 'Prefer levels where price reacted **strongly** (a sharp move away), not levels it drifted through.', 'Psychological round numbers (1.1000, 2,700, 100,000) often act as levels.'),
        h('Role reversal'),
        p('When a resistance zone is broken decisively, it often acts as **support** on the retest — and broken support often becomes resistance. Many breakout strategies are built on this retest.'),
        note('More touches do not always mean a stronger level. Each touch uses up orders resting there; a level tested many times is often closer to breaking.'),
        task('Mark the three most important support and resistance zones on the XAUUSD daily chart. Then switch to H1 and see how price behaved the last time it reached each zone. Record them in a Market Analysis entry under “Support and resistance”.'),
      ],
      quiz: [
        q('Why should support and resistance be drawn as zones?', ['Because price rarely reacts at exactly the same price', 'Because brokers require it', 'Zones look nicer', 'Lines are not allowed in MT5'], 0, 'Reactions happen around an area; zones represent that more honestly than single lines.'),
        q('A resistance zone is broken decisively and price returns to it from above. What often happens?', ['It acts as support', 'It disappears completely', 'The market closes', 'It becomes a fair value gap'], 0, 'Role reversal: broken resistance often becomes support on the retest.'),
      ],
    },
  ],
  exam: [
    q('Highs: 1.0850, 1.0880, 1.0910. Lows: 1.0800, 1.0830, 1.0860. What is the structure?', ['Bearish', 'Bullish', 'Ranging', 'Cannot be known'], 1, 'Both highs and lows are rising: higher highs and higher lows.'),
    q('Which timeframe level usually carries more weight?', ['An M5 support', 'A daily support', 'Both are identical', 'Neither'], 1, 'Higher-timeframe levels are seen and used by more participants and usually matter more.'),
    q('H1 is bullish. On M5, price has been falling in a pullback and then breaks above the last M5 lower high. This is best described as…', ['A lower-timeframe shift back in line with H1', 'A confirmed H1 downtrend', 'A reason to sell', 'Consolidation'], 0, 'The M5 change of character upward realigns the lower timeframe with the H1 trend — a typical confirmation.'),
    q('Your H1 direction is “ranging”. For a trend-following plan, the most professional action is usually to…', ['Trade double size', 'Wait or use a range-specific approach', 'Ignore your plan', 'Remove your stop-loss'], 1, 'Trend strategies perform poorly in ranges; waiting is a valid decision.'),
  ],
};
