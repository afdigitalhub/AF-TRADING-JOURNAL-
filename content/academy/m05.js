'use strict';
const { p, h, list, steps, note, key, warn, ex, f, table, fig, task, q } = require('./_h');

module.exports = {
  id: 'm05', number: 5, title: 'Candlestick analysis',
  summary: 'Reading candles: open, high, low and close; bullish and bearish candles; doji, pin bars, engulfing, inside bars, rejection and momentum candles; confirmation and multi-candle formations.',
  lessons: [
    {
      id: 'm05-l01', title: 'Candlestick anatomy: open, high, low, close', minutes: 9,
      objectives: ['Read the four prices of a candle', 'Tell bullish from bearish candles', 'Understand what bodies and wicks say about buyers and sellers'],
      blocks: [
        p('Each candlestick summarises price over one period — one minute on M1, one hour on H1. It records four prices: **open**, **high**, **low** and **close** (OHLC).'),
        fig('candle', 'Anatomy of bullish and bearish candles'),
        list('**Bullish candle** (green here): close above open. The body runs from open (bottom) to close (top).', '**Bearish candle** (red): close below open. The body runs from open (top) to close (bottom).', '**Wicks** (shadows) show the high and low reached during the period that did not hold until the close.'),
        h('What the shape tells you'),
        table(['Shape', 'Plain reading'], ['Large body, small wicks', 'One side controlled the whole period'], ['Small body, long wicks', 'Indecision: both sides pushed, neither won'], ['Long lower wick', 'Sellers pushed down but buyers pushed back — rejection of lower prices'], ['Long upper wick', 'Buyers pushed up but sellers pushed back — rejection of higher prices']),
        key('A candle only tells its full story once it has **closed**. Decisions made on a half-formed candle often change by the close.'),
        task('Open an H1 chart. For the last five candles, write O, H, L, C and whether each is bullish or bearish. Then describe in one sentence who was in control during each.'),
      ],
      quiz: [
        q('A candle opens at 1.0850 and closes at 1.0870. It is…', ['Bearish', 'Bullish', 'A doji', 'Impossible to tell'], 1, 'Close above open = bullish.'),
        q('A long lower wick usually shows…', ['Rejection of lower prices', 'Rejection of higher prices', 'No trading', 'A gap'], 0, 'Price went lower during the period but buyers pushed it back up before the close.'),
      ],
    },
    {
      id: 'm05-l02', title: 'Doji, pin bars and rejection candles', minutes: 10,
      objectives: ['Recognise a doji and what it signals', 'Identify bullish and bearish pin bars', 'Judge rejection by location, not shape alone'],
      blocks: [
        fig('patterns', 'Common candles and formations'),
        p('A **doji** has a very small body: open and close are almost equal. It shows indecision. On its own a doji means little; after a long move into a key level it can warn that momentum is fading.'),
        p('A **pin bar** has a small body near one end and a long wick (at least about two-thirds of the candle) on the other. A **bullish pin bar** has a long lower wick — price was pushed down and rejected. A **bearish pin bar** has a long upper wick.'),
        p('A **rejection candle** is the broader idea: any candle whose wick clearly pushes into a level and closes back away from it. Pin bars are the cleanest form.'),
        h('Location is everything'),
        list('A bullish pin bar **at support, in discount, in an H1 uptrend, after a liquidity sweep** is meaningful.', 'The same pin bar in the middle of a range, against the trend, is noise.', 'The wick of a rejection candle often marks a logical stop-loss level: beyond it, the rejection has failed.'),
        task('Find five pin bars on XAUUSD H1. For each, note whether it formed at a meaningful level. What happened over the next five candles? Location usually explains the difference.'),
      ],
      quiz: [
        q('What is a doji?', ['A candle with a very small body, open ≈ close', 'A candle with no wicks', 'A gap', 'Three green candles'], 0, 'A doji has open and close almost equal — indecision.'),
        q('A bullish pin bar has…', ['A long upper wick and body at the bottom', 'A long lower wick and body near the top', 'No body', 'Two bodies'], 1, 'Price was pushed down and rejected: long lower wick, small body near the top.'),
        q('What matters most when judging a pin bar?', ['Its colour', 'Its location: level, trend and context', 'Its time of day only', 'The broker'], 1, 'The same shape means very different things depending on where it forms.'),
      ],
    },
    {
      id: 'm05-l03', title: 'Engulfing, inside bars and momentum candles', minutes: 10,
      objectives: ['Identify bullish and bearish engulfing patterns', 'Use inside bars and their breaks', 'Recognise momentum candles'],
      blocks: [
        p('A **bullish engulfing** pattern is a bearish candle followed by a bullish candle whose **body completely covers** the previous body. It shows buyers overpowering sellers within one period. A **bearish engulfing** is the opposite.'),
        p('An **inside bar** is a candle whose high and low are both within the previous candle’s range (the “mother bar”). It shows contraction. Traders often trade the **break** of the mother bar in the direction of the trend.'),
        p('A **momentum candle** has a large body with small wicks, much bigger than the candles around it. It often accompanies a break of structure and can leave a fair value gap behind it.'),
        table(['Pattern', 'Bullish version', 'Typical use'], ['Engulfing', 'Green body covers prior red body', 'Confirmation at a level or after a sweep'], ['Inside bar', 'Break above the mother bar', 'Continuation entry after a pause'], ['Momentum', 'Large green body closing near the high', 'Evidence that a break is genuine']),
        warn('After a very large momentum candle, the entry is often far from a logical stop. If the stop distance gives less than your minimum reward-to-risk, skip it.'),
        task('In your last ten journal trades, how many had an engulfing or momentum candle as confirmation? Use the “Candlestick confirmation” field and the Analytics page to compare results.'),
      ],
      quiz: [
        q('In a bullish engulfing pattern, what is engulfed?', ['The previous bearish candle’s body', 'The previous day’s range', 'The spread', 'A fair value gap'], 0, 'The bullish body fully covers the prior bearish body.'),
        q('An inside bar is…', ['A candle within the previous candle’s high and low', 'A candle with a long wick', 'A gap down', 'Any doji'], 0, 'Its range sits completely inside the mother bar.'),
      ],
    },
    {
      id: 'm05-l04', title: 'Candle confirmation and multiple-candle formations', minutes: 10,
      objectives: ['Define what “confirmation” means in your plan', 'Recognise morning and evening stars and three-candle sequences', 'Avoid treating candles as signals on their own'],
      blocks: [
        p('**Confirmation** means waiting for price to show evidence that your idea is playing out before entering — usually a **closed candle** that agrees with your direction at your planned level. It trades a slightly worse price for a higher-quality entry.'),
        h('Common multi-candle formations'),
        list('**Morning star** (bullish): a strong bearish candle, a small-bodied candle, then a strong bullish candle closing well into the first candle’s body.', '**Evening star** (bearish): the mirror image.', '**Three white soldiers / three black crows**: three consecutive strong candles in one direction — strong momentum, but often stretched.', '**Tweezer bottoms/tops**: two candles with nearly equal lows (or highs) at a level, showing a double rejection.'),
        h('A confirmation rule you can write down'),
        steps('Price is inside my M15 zone, in the H1 direction.', 'On M5, a candle closes beyond the last minor swing (BOS).', 'The breaking candle, or the one after it, is an engulfing or strong momentum candle.', 'I enter on that close (or a small pullback), stop beyond the M5 swing.'),
        key('Write your exact confirmation rule into your trading plan. Then the **Candlestick confirmation** field in each trade lets you measure which confirmations actually work for you.'),
      ],
      quiz: [
        q('Why do traders wait for a candle to close before confirming?', ['The full shape and close are only known at the end of the period', 'Brokers require it', 'Spreads are zero then', 'There is no reason'], 0, 'A candle can change completely before it closes.'),
        q('A morning star is…', ['A bullish three-candle reversal formation', 'A bearish continuation', 'A single doji', 'A news event'], 0, 'Strong bearish, small indecision, strong bullish candle.'),
      ],
    },
  ],
  exam: [
    q('Open 2650.00, high 2655.00, low 2638.00, close 2653.00. Which describes this candle best?', ['Bullish with a long lower wick — rejection of lower prices', 'Bearish engulfing', 'Doji with no wicks', 'Bearish pin bar'], 0, 'Close above open (bullish), the low was 12 below the open while the upper wick is small — a rejection of lower prices.'),
    q('A perfect bullish pin bar appears in the middle of a range, against the H1 downtrend. What is the best interpretation?', ['Strong buy signal', 'Low-quality signal because the location is poor', 'Guaranteed reversal', 'A reason to double the lot size'], 1, 'Context and location decide the value of a candle pattern.'),
    q('Which is an inside bar break setup?', ['Buying when price breaks above the mother bar high in an uptrend', 'Buying any green candle', 'Selling a doji', 'Waiting for a gap'], 0, 'Inside bar traders typically trade the break of the mother bar in the trend direction.'),
  ],
};
