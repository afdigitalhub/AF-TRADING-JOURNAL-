'use strict';
const { p, h, list, steps, note, key, warn, ex, f, table, fig, task, q } = require('./_h');

const FRAME = 'Smart money concepts (SMC) are a **framework for reading charts**. Terms like “liquidity”, “order block” and “manipulation” describe patterns that many traders find useful. They are interpretations — nobody outside a bank can see what institutions are actually doing, and none of these patterns works every time.';

module.exports = {
  id: 'm04', number: 4, title: 'Liquidity and smart money concepts',
  summary: 'Buy-side and sell-side liquidity, equal highs and lows, liquidity sweeps, order blocks, fair value gaps, premium and discount, and the AMD framework — taught as interpretations, not guarantees.',
  lessons: [
    {
      id: 'm04-l01', title: 'Liquidity: buy-side, sell-side, equal highs and lows', minutes: 12,
      objectives: ['Explain what liquidity means on a chart', 'Locate buy-side and sell-side liquidity', 'Recognise equal highs and equal lows'],
      blocks: [
        note(FRAME, 'warn'),
        p('In everyday finance, liquidity means how easily something can be bought or sold. On a chart, SMC traders use the word for **places where many orders are likely to be resting**. For a large order to be filled, there must be enough orders on the other side — and those clusters tend to sit at obvious places.'),
        list('**Buy-side liquidity (BSL)** sits **above** highs: stop-losses of traders who are short, and buy-stop orders of breakout traders. When triggered, these are buy orders.', '**Sell-side liquidity (SSL)** sits **below** lows: stop-losses of traders who are long, and sell-stop orders. When triggered, these are sell orders.'),
        h('Equal highs and equal lows'),
        p('When two or more highs form at almost the same price, many traders see “double top resistance” and put their stops just above it. That makes **equal highs** an obvious pool of buy-side liquidity. **Equal lows** do the same for sell-side liquidity. The more obvious a level looks, the more orders tend to gather around it.'),
        list('Other common liquidity areas: the previous day’s high and low, the Asian session high and low, the weekly high and low, round numbers, and trend lines that have been touched several times.'),
        key('In practice: before entering, ask “where are the obvious stops?” Avoid placing your own stop exactly at the most obvious place, and expect price to be drawn towards nearby liquidity.'),
        task('On EURUSD M15, mark yesterday’s high and low, today’s Asian session high and low, and any equal highs or lows. Label each as BSL or SSL.'),
      ],
      quiz: [
        q('Where is buy-side liquidity found?', ['Below swing lows', 'Above swing highs', 'Only at the daily open', 'Inside fair value gaps'], 1, 'Buy-side liquidity is above highs: short sellers’ stops and buy-stop entries.'),
        q('Why are equal highs considered a liquidity pool?', ['Many traders place stops just above them', 'They never break', 'They are set by the central bank', 'They have no orders'], 0, 'Obvious double tops attract stops just above, creating a cluster of orders.'),
        q('How should SMC concepts be understood?', ['As proven explanations of institutional activity', 'As a framework for interpreting charts, with no guarantee', 'As signals that always work', 'As fundamental data'], 1, 'They are interpretive tools. Results must be tested and journaled.'),
      ],
    },
    {
      id: 'm04-l02', title: 'Liquidity sweeps and stop hunts', minutes: 11,
      objectives: ['Recognise a liquidity sweep', 'Separate a sweep from a genuine breakout', 'Understand “stop hunts” as a market concept'],
      blocks: [
        p('A **liquidity sweep** happens when price trades through an obvious high or low — triggering the orders resting there — and then **reverses** back inside. On the chart it often shows as a long wick beyond the level, followed by a close back on the other side.'),
        fig('liquidity', 'Equal highs swept, then a reversal'),
        h('Sweep or breakout?'),
        table(['Liquidity sweep', 'Genuine breakout'], ['Wick beyond the level, body closes back inside', 'Body closes beyond the level and holds'], ['Quick rejection, often a strong opposite candle', 'Follow-through in the breakout direction'], ['Often followed by a lower-timeframe CHoCH back the other way', 'Lower timeframe keeps making structure in the breakout direction']),
        h('The “stop hunt” idea'),
        p('Traders call sweeps “stop hunts” because stops are filled in the process. A plain explanation: when price reaches a level full of stop orders, those orders add a burst of buying or selling. A large participant who wants to sell can do so efficiently into that burst of buying above a high. Whether anyone is deliberately “hunting” is unknowable — what you can observe is how price behaves at these levels.'),
        p('In your strategy, a sweep of nearby liquidity **before** a pullback entry is a confluence factor: the M15 pullback takes out a minor low, and then M5 shifts back in the H1 direction. That is why the journal has a **Liquidity sweep** checkbox.'),
        warn('Do not assume every break is a sweep. Wait for the rejection and lower-timeframe confirmation; otherwise you will keep fading real breakouts.'),
        task('Find three examples of a sweep of the Asian session low followed by a London rally on EURUSD or XAUUSD. For each, note how many minutes it took for M5 to break structure back upward.'),
      ],
      quiz: [
        q('Which candle behaviour best fits a liquidity sweep of a high?', ['Body closes above and holds for hours', 'Wick above the high, body closes back below', 'No movement', 'A gap at the weekend'], 1, 'A sweep takes the orders above and then closes back inside the range.'),
        q('In the H1 → M15 → M5 workflow, a sweep is used as…', ['The only reason to trade', 'A confluence factor before lower-timeframe confirmation', 'A reason to remove the stop', 'A fundamental signal'], 1, 'A sweep adds weight to a setup but you still wait for the M5 confirmation.'),
      ],
    },
    {
      id: 'm04-l03', title: 'Order blocks', minutes: 12,
      objectives: ['Identify bullish and bearish order blocks', 'Judge which order blocks are worth using', 'Plan an entry and stop around an order block'],
      blocks: [
        note(FRAME, 'warn'),
        p('An **order block** is the last opposite-colour candle (or small group of candles) before a strong, impulsive move that **breaks structure**. A **bullish order block** is the last down candle before a strong rally; a **bearish order block** is the last up candle before a strong drop. The idea: the area where that move started may attract a reaction when price returns.'),
        fig('orderblock', 'A bullish order block'),
        h('Which order blocks matter'),
        list('The move away from it **broke structure** (a BOS). Without that, it is just a candle.', 'The move away was impulsive — large candles, often leaving a fair value gap.', 'It is **unmitigated**: price has not yet returned to it. Each revisit weakens it.', 'It sits in the right place: in **discount** for buys and **premium** for sells (lesson 5), and in the higher-timeframe direction.'),
        h('Using it'),
        steps('Mark the zone from the candle’s high to low (some traders use open to low for bullish blocks — choose one rule).', 'Wait for price to return into the zone.', 'Look for lower-timeframe confirmation inside the zone (M5 BOS + confirming candle).', 'Place the stop beyond the order block (or beyond the swing that confirms the entry).', 'Target the next opposing liquidity or zone, at least 1:2.'),
        warn('A limit order placed blindly at every order block is gambling on a pattern. Treat the zone as a place to **look** for confirmation, and journal results to see if it works for you.'),
      ],
      quiz: [
        q('A bullish order block is…', ['The last up candle before a strong drop', 'The last down candle before a strong rally that breaks structure', 'Any green candle', 'A round number'], 1, 'Bullish OB = last bearish candle before the impulsive bullish move that broke structure.'),
        q('Which order block is generally weaker?', ['One that has already been revisited several times', 'One that caused a break of structure', 'One in discount for a buy', 'An unmitigated one'], 0, 'Each revisit uses up interest at the level; a fresh (unmitigated) zone is usually preferred.'),
      ],
    },
    {
      id: 'm04-l04', title: 'Fair value gaps and imbalances', minutes: 10,
      objectives: ['Identify a fair value gap', 'Explain imbalance in plain terms', 'Use FVGs as entry zones or targets'],
      blocks: [
        p('A **fair value gap (FVG)** is a three-candle pattern created by a strong move: the **high of candle 1** and the **low of candle 3** do not overlap (for a bullish FVG). The space between them was traded only in one direction — an **imbalance** — and price often returns to fill part or all of it.'),
        fig('fvg', 'A bullish fair value gap'),
        list('**Bullish FVG**: candle 1 high below candle 3 low, during a rally. Potential support on a return.', '**Bearish FVG**: candle 1 low above candle 3 high, during a drop. Potential resistance on a return.', 'Many traders use the **50% level** of the gap (“consequent encroachment”) as a reference.', 'An FVG next to an order block, inside discount, in the H1 direction, is a stronger setup than an FVG on its own.'),
        p('FVGs can also act as **targets**: an unfilled gap above price can draw price towards it.'),
        task('On XAUUSD M15, find two bullish and two bearish FVGs from the last week. Did price return to them? Did it respect the 50% level? Record your answer in a journal note — you are building your own evidence.'),
      ],
      quiz: [
        q('In a bullish FVG, which two prices do not overlap?', ['Candle 1 high and candle 3 low', 'Candle 2 open and close', 'Candle 1 low and candle 3 high', 'Bid and ask'], 0, 'A bullish FVG is the gap between candle 1’s high and candle 3’s low.'),
        q('What is an imbalance?', ['A price area traded mainly in one direction during a fast move', 'A broker error', 'A swap charge', 'Equal highs'], 0, 'A fast one-sided move leaves an area with little two-way trading — the imbalance.'),
      ],
    },
    {
      id: 'm04-l05', title: 'Premium and discount', minutes: 8,
      objectives: ['Divide a range into premium and discount', 'Use equilibrium to filter entries', 'Avoid buying at the top of a range'],
      blocks: [
        p('Take the swing range that defines the current leg — from a significant low to a significant high. The midpoint (50%) is **equilibrium**. Above it is **premium** (relatively expensive), below it is **discount** (relatively cheap).'),
        fig('premium-discount', 'Premium and discount of a dealing range'),
        list('In a bullish H1 structure, look for buys when price pulls back into **discount**.', 'In a bearish structure, look for sells in **premium**.', 'Use a Fibonacci tool from swing low to swing high to see the 50% level quickly.'),
        ex('Why it helps', 'If you buy in discount with the stop below the swing low and target the swing high, the reward is naturally larger than the risk. Buying in premium of the same range gives a small reward for a large risk.'),
        task('Draw the current H1 dealing range on EURUSD. Is price in premium or discount? Given the H1 direction, would you be looking for buys, sells, or waiting?'),
      ],
      quiz: [
        q('In a bullish structure, where does this framework prefer buys?', ['Premium', 'Discount (below 50% of the range)', 'Exactly at the high', 'Anywhere'], 1, 'Buy in discount, sell in premium.'),
        q('What is equilibrium?', ['The 50% level of the range', 'The daily open', 'Zero spread', 'The stop-out level'], 0, 'Equilibrium is the midpoint of the dealing range.'),
      ],
    },
    {
      id: 'm04-l06', title: 'Accumulation, manipulation, distribution (AMD)', minutes: 11,
      objectives: ['Describe the three AMD phases', 'Relate AMD to the trading sessions', 'Use AMD as a reading framework, not a forecast'],
      blocks: [
        note(FRAME, 'warn'),
        p('The **AMD framework** describes a common rhythm in a session or day:'),
        list('**Accumulation** — a quiet range where positions are built (often the Asian session for EURUSD and gold).', '**Manipulation** — a false move out of the range that sweeps liquidity on one side (for example, below the Asian low at the London open).', '**Distribution** — the real expansion in the opposite direction, often through the other side of the range and towards opposing liquidity.'),
        fig('amd', 'The AMD rhythm in one session'),
        p('If the H1 bias is bullish, the framework says the most attractive scenario is a manipulation **below** the accumulation range, followed by distribution upward. Your M5 confirmation after the sweep is what turns the idea into a trade.'),
        warn('Many days do not follow this script: news, trends and holidays change the rhythm. Journal how often your instruments actually show a clean AMD pattern before relying on it.'),
        task('For ten trading days, record whether EURUSD showed accumulation in Asia, a sweep at London open and an expansion afterwards. Count how many days fit. That number is your personal evidence.'),
      ],
      quiz: [
        q('In the AMD framework, what is the manipulation phase?', ['A quiet range', 'A false move that sweeps liquidity before the real move', 'The weekly close', 'A broker requote'], 1, 'Manipulation is the false break/sweep out of accumulation.'),
        q('With a bullish H1 bias, the preferred AMD scenario is…', ['Sweep above the range, then fall', 'Sweep below the range, then expansion upward', 'No sweep at all', 'Trading only at weekends'], 1, 'A sweep of the lows followed by bullish distribution aligns with the H1 bias.'),
      ],
    },
  ],
  exam: [
    q('Price wicks below yesterday’s low, closes back above it, and M5 breaks a lower high. In SMC terms, this is…', ['A sell-side liquidity sweep with a bullish shift', 'A buy-side sweep', 'A bearish order block', 'A margin call'], 0, 'The low (sell-side liquidity) was swept and the lower timeframe shifted bullish.'),
    q('Which of these makes an order block more significant?', ['It caused a break of structure with an impulsive move', 'It is a doji', 'It has been revisited ten times', 'It is on the M1 chart only'], 0, 'An order block matters because of the impulsive, structure-breaking move that followed it.'),
    q('Which statement about smart money concepts is accurate?', ['They show exactly what banks are doing', 'They are interpretations that need testing and journaling', 'They guarantee a 70% win rate', 'They replace risk management'], 1, 'They are frameworks for interpretation; evidence comes from your own tested and journaled results.'),
    q('A bearish fair value gap forms during a sharp fall. On a later return into it, it may act as…', ['Support', 'Resistance', 'A swap', 'A stop-out'], 1, 'A bearish FVG is a potential resistance area when price returns from below.'),
  ],
};
