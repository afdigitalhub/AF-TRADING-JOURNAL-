'use strict';
const { p, h, list, steps, note, key, warn, ex, f, table, fig, task, q } = require('./_h');

module.exports = {
  id: 'm06', number: 6, title: 'Multi-timeframe analysis',
  summary: 'From monthly to one-minute charts: what each timeframe is for, and the complete H1 → M15 → M5 workflow — higher-timeframe direction, middle-timeframe setup, lower-timeframe execution.',
  lessons: [
    {
      id: 'm06-l01', title: 'The timeframe ladder', minutes: 9,
      objectives: ['Know the standard timeframes from MN to M1', 'Choose timeframes that fit together', 'Understand that each timeframe has a job'],
      blocks: [
        table(['Timeframe', 'One candle', 'Typical use'], ['MN (monthly)', '1 month', 'Long-term context, major levels'], ['W1 (weekly)', '1 week', 'Weekly highs/lows, multi-week direction'], ['D1 (daily)', '1 day', 'Swing direction, daily high/low liquidity'], ['H4', '4 hours', 'Swing-trading setups, intermediate structure'],
          ['H1', '1 hour', 'Day-trading direction'], ['M30', '30 minutes', 'Bridge between H1 and M15'], ['M15', '15 minutes', 'Day-trading setups'], ['M5', '5 minutes', 'Precise entries'], ['M1', '1 minute', 'Very precise entries, scalping; very noisy']),
        p('Good combinations step down by a factor of about **3 to 6** each time (H1 → M15 is 4×, M15 → M5 is 3×). Jumping from D1 straight to M1 loses the thread; using H1, M30 and M15 together repeats the same information.'),
        key('Each timeframe in your routine should have **one job**. In the AF workflow: H1 = direction, M15 = setup, M5 = execution.'),
        task('Write down your three timeframes and the job of each. If you sometimes check D1 or H4, write what you look for there (for example, “D1 levels only”).'),
      ],
      quiz: [
        q('How many hours does one H4 candle represent?', ['1', '4', '15', '24'], 1, 'H4 = four hours per candle.'),
        q('Why is D1 → M1 a poor combination for execution?', ['The jump is so large that the middle structure is lost', 'M1 is illegal', 'D1 has no candles', 'It is a perfect combination'], 0, 'Steps of about 3–6× keep the structure connected between timeframes.'),
      ],
    },
    {
      id: 'm06-l02', title: 'Monthly, weekly, daily and H4: the context', minutes: 10,
      objectives: ['Use higher timeframes for levels, not entries', 'Mark the key weekly and daily liquidity', 'Avoid trading straight into a higher-timeframe wall'],
      blocks: [
        p('Even a day trader benefits from a quick look at the big picture once a week. The point is not to trade those timeframes but to know **where the big levels are** so you do not buy straight into a weekly resistance or sell into a daily support.'),
        list('**Monthly / weekly**: the major highs and lows of the last months; round numbers on gold (2,600, 2,700) and Bitcoin (90,000, 100,000).', '**Daily**: the direction of the last few weeks, the previous day’s high and low (common liquidity targets), and daily order blocks or gaps.', '**H4**: swing structure; often the bridge that explains why H1 has turned.'),
        ex('A weekly routine (15 minutes, Sunday)', 'For each of EURUSD, XAUUSD and BTCUSD: mark last week’s high and low, the two nearest daily support/resistance zones above and below price, and write one sentence on the daily direction. Save it as a Market Analysis entry dated Monday.'),
        warn('If your H1 buy setup has a daily resistance zone only a short distance above, your target is limited. If the distance to it is less than twice your stop, the trade does not meet a 1:2 plan.'),
      ],
      quiz: [
        q('What is the main use of weekly and daily charts for a day trader?', ['Exact entries', 'Knowing where major levels and liquidity are', 'Calculating swap', 'Nothing'], 1, 'Higher timeframes provide context and targets/obstacles, not entries.'),
        q('Your target for a 1:2 buy is above a strong daily resistance just 1R away. What does a disciplined trader do?', ['Take the trade anyway', 'Skip it or adjust the plan because 1:2 is not realistic', 'Remove the stop', 'Double the size'], 1, 'An obstacle at 1R makes a 1:2 target unrealistic — the setup does not meet the plan.'),
      ],
    },
    {
      id: 'm06-l03', title: 'The H1 → M15 → M5 workflow', minutes: 16,
      objectives: ['Apply the full three-step workflow', 'Know what must be true on each timeframe before moving down', 'Record the workflow in your journal for every trade'],
      blocks: [
        fig('mtf', 'One strategy, three timeframes'),
        h('Step 1 — H1: direction'),
        steps('Mark the last swings on H1. Are they HH/HL (bullish), LH/LL (bearish), or mixed (ranging)?', 'Identify the protected swing (the HL in an uptrend, the LH in a downtrend).', 'Note the nearest H1 liquidity in the trend direction — this is the likely target.', 'If H1 is ranging, stop here: no trade under this workflow.'),
        h('Step 2 — M15: setup'),
        steps('Wait for price to pull back **against** the H1 direction.', 'The pullback should reach a zone: an M15 order block, fair value gap or support/resistance, preferably in discount (for buys) or premium (for sells) of the H1 leg.', 'Bonus confluence: the pullback sweeps a minor M15 low (for buys) — sell-side liquidity taken.', 'If price goes straight through the zone and breaks the H1 protected swing, the H1 idea is invalid.'),
        h('Step 3 — M5: execution'),
        steps('Inside the M15 zone, watch M5. During the pullback M5 is trending against H1.', 'Wait for an M5 **break of structure back in the H1 direction** (a CHoCH on M5).', 'Wait for a confirming candle — engulfing or strong momentum close.', 'Enter. Stop beyond the M5 swing that formed in the zone (or beyond the M15 zone). Calculate lots from that stop distance.', 'Target the H1 liquidity from step 1. Minimum 1:2; if it is not available, skip.'),
        fig('m5-entry', 'M5 confirmation inside the M15 zone'),
        ex('Worked example — EURUSD buy', 'H1: HH 1.0920, HL 1.0860 → bullish, target the 1.0920 high and the equal highs at 1.0925. M15: price pulls back to an order block at 1.0868–1.0874, sweeping a minor low at 1.0870. M5: price breaks above the last lower high at 1.0879 with a bullish engulfing close at 1.0881. Entry 1.0881, stop 1.0864 (17 pips), target 1.0920 (39 pips) → 1:2.3. Risk 1% of USD 10,000 = USD 100 → 100 ÷ (0.0017 × 100,000) = 0.58 lots.'),
        key('In the journal: set **H1 market direction**, write the **H1 structure** and **M15 setup**, tick **Liquidity sweep / Pullback / Order block / Fair value gap / M5 confirmation**, and choose the **candlestick confirmation**. Analytics will then show which elements improve your results.'),
      ],
      quiz: [
        q('In the AF workflow, what is the job of the M15 chart?', ['Direction', 'Setup: a pullback into a zone in the H1 direction', 'Execution only', 'News'], 1, 'H1 = direction, M15 = setup, M5 = execution.'),
        q('H1 is ranging. According to the workflow, you…', ['Take the best M5 signal anyway', 'Do not take a trade with this workflow', 'Switch to M1', 'Trade both directions'], 1, 'Without a clear H1 direction, the workflow has no trade.'),
        q('During an M15 pullback in an H1 uptrend, what M5 event signals the entry?', ['An M5 break of structure upward with a confirming candle', 'Any red candle', 'A new H1 low', 'The London close'], 0, 'The M5 shift back in the H1 direction plus a confirming candle is the trigger.'),
      ],
    },
    {
      id: 'm06-l04', title: 'When timeframes disagree, M30 and M1', minutes: 9,
      objectives: ['Handle conflicts between timeframes', 'Know when M30 or M1 can help', 'Keep the workflow simple'],
      blocks: [
        p('Timeframes disagree most of the time — that is what a pullback is. The rule is simple: **the higher timeframe decides the direction; the lower timeframe only decides the timing.** A lower timeframe is never a reason to trade against the higher one in this workflow.'),
        table(['H1', 'M15', 'M5', 'Action'], ['Bullish', 'Pulling back into a zone', 'Still falling', 'Wait — no confirmation yet'], ['Bullish', 'Pulling back into a zone', 'BOS up + confirming candle', 'Entry'], ['Bullish', 'Broke below the H1 protected low', 'Anything', 'Idea invalid — reassess H1'], ['Ranging', 'Anything', 'Anything', 'No trade under this workflow']),
        list('**M30** can help when H1 and M15 seem disconnected, e.g. to see whether the pullback is a clean leg. Use it as a check, not an extra condition.', '**M1** can refine an entry inside the M5 confirmation to tighten the stop. It also produces many false signals and makes overtrading easy. If you use it, journal it and compare results honestly.'),
        warn('Adding timeframes rarely adds edge. If you notice yourself flicking through six timeframes looking for a reason to trade, close the platform — that is a psychology problem, not an analysis problem.'),
        task('Review your last ten trades in the journal. For each, was the H1 direction recorded, and did the trade follow it? Use the Journal filters and the Analytics page to compare results with and without the H1 direction.'),
      ],
      quiz: [
        q('Which timeframe decides direction when H1 and M5 disagree in this workflow?', ['M5', 'H1', 'Whichever is moving faster', 'M1'], 1, 'The higher timeframe decides direction.'),
        q('What is the main danger of using M1 for entries?', ['It has no candles', 'Many false signals and easy overtrading', 'It cannot show price', 'It is not available in MT5'], 1, 'M1 is very noisy; it can refine entries but encourages overtrading.'),
      ],
    },
  ],
  exam: [
    q('H1 bullish, M15 pulled back into a discount order block after sweeping a minor low, M5 breaks the last lower high with an engulfing close. Nearest H1 target gives 1:2.5. Under the AF workflow…', ['This meets the conditions for an entry', 'Wait for H1 to become bearish', 'Sell instead', 'Skip because the order block is in discount'], 0, 'Direction, setup, confirmation and reward-to-risk all line up.'),
    q('Price breaks decisively below the H1 protected higher low while you wait for an M5 buy confirmation. What now?', ['Buy anyway', 'The bullish H1 idea is invalid; reassess', 'Move the stop lower', 'Switch to M1'], 1, 'A break of the protected swing invalidates the bullish structure.'),
    q('Entry 2650.00, stop 2644.00 on XAUUSD (100 oz per lot). Risk USD 120. What lot size?', ['0.02', '0.20', '2.00', '0.12'], 1, 'Loss per lot = 6.00 × 100 = 600. 120 ÷ 600 = 0.20 lots.'),
  ],
};
