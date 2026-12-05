'use strict';
const { p, h, list, steps, note, key, warn, ex, f, table, fig, task, q } = require('./_h');

module.exports = {
  id: 'm07', number: 7, title: 'Risk management',
  summary: 'Capital preservation first: risk per trade, position sizing per instrument, stop and target placement, reward-to-risk, loss limits, drawdown, exposure, correlation and risk of ruin — with interactive calculators.',
  lessons: [
    {
      id: 'm07-l01', title: 'Capital preservation and risk per trade', minutes: 10,
      objectives: ['Explain why survival comes before profit', 'Choose a fixed percentage risk per trade', 'See how losses compound'],
      blocks: [
        p('Your trading capital is your business inventory. Without it you cannot trade at all. Every professional approach to risk starts from one goal: **survive long enough for your edge to show**. Even a good strategy has losing streaks; risk management makes sure a normal streak cannot end your account.'),
        h('Fixed-percentage risk'),
        p('Decide in advance the **percentage of your account you will lose if a trade hits its stop**. Commonly used figures are **0.5% to 2%** per trade; many professionals stay at or below 1%. As the account grows the money amount grows with it; in a drawdown it shrinks automatically.'),
        fig('streak', 'The same losing streak at 1% and 2% risk'),
        table(['Losses in a row', 'Drawdown at 1% risk', 'Drawdown at 2% risk', 'Drawdown at 5% risk'], ['5', '4.9%', '9.6%', '22.6%'], ['10', '9.6%', '18.3%', '40.1%'], ['15', '14.0%', '26.1%', '53.7%']),
        f('Drawdown after n losses = 1 − (1 − risk)ⁿ', 'Example: 10 losses at 2% → 1 − 0.98¹⁰ = 18.3%.'),
        key('Your risk per trade lives in your **Trading Plan**. Every trade you record shows its actual risk %, and the Risk Management page flags trades above your plan.'),
        task('Use the drawdown calculator (Risk Management → Drawdown) to see your loss-streak table at your chosen risk. Would you be able to keep following your plan after the 10-loss drawdown?'),
      ],
      quiz: [
        q('What is the first goal of risk management?', ['Maximise every trade', 'Survive long enough for the edge to show', 'Avoid all losses', 'Use the highest leverage'], 1, 'Capital preservation comes first; losses are normal and must be survivable.'),
        q('Approximately what drawdown do 10 consecutive losses at 2% risk cause?', ['20%', '18.3%', '10%', '2%'], 1, '1 − 0.98¹⁰ ≈ 18.3% (compounding makes it slightly less than 20%).'),
      ],
    },
    {
      id: 'm07-l02', title: 'Position sizing for EURUSD, XAUUSD and BTCUSD', minutes: 14,
      objectives: ['Calculate the correct lot size from risk and stop distance', 'Apply each instrument’s contract specification', 'Round lot sizes safely'],
      blocks: [
        p('Position sizing turns a risk percentage into a lot size. The stop-loss goes where the **chart** says your idea is wrong; the lot size is then calculated so that being wrong costs exactly your planned amount.'),
        f('Lots = money at risk ÷ (stop distance × contract size × conversion rate)', 'Conversion rate = 1 when the quote currency equals your account currency (USD account trading EURUSD, XAUUSD or BTCUSD).'),
        table(['', 'EURUSD', 'XAUUSD', 'BTCUSD'], ['Account / risk', 'USD 10,000 / 1% = 100', 'USD 10,000 / 1% = 100', 'USD 10,000 / 1% = 100'], ['Entry → stop', '1.1000 → 1.0980 (0.0020)', '2650 → 2645 (5.00)', '90,000 → 89,500 (500)'], ['Contract size', '100,000', '100', '1'], ['Loss per 1 lot at stop', '0.0020 × 100,000 = 200', '5 × 100 = 500', '500 × 1 = 500'], ['Lot size', '100 ÷ 200 = **0.50**', '100 ÷ 500 = **0.20**', '100 ÷ 500 = **0.20**']),
        { type: 'calc', kind: 'position' },
        h('Rounding'),
        list('Always round **down** to your broker’s lot step (usually 0.01). Rounding up means risking more than planned.', 'If the correct size is below the minimum lot, the trade is too big for your account with that stop. Skip it — do not shrink the stop to make it fit.', 'Commission is an extra cost on top of the stop-loss risk. If it is significant for your account, include it.'),
        warn('Never decide the lot size first and then place the stop where the money “fits”. The market does not know your account size.'),
      ],
      quiz: [
        q('USD 5,000 account, 1% risk, EURUSD stop 25 pips. Approximately what lot size?', ['0.02', '0.20', '2.00', '0.25'], 1, 'Risk 50. Loss per lot = 0.0025 × 100,000 = 250. 50 ÷ 250 = 0.20.'),
        q('The exact size works out to 0.137 lots with a 0.01 lot step. Which do you trade?', ['0.14', '0.13', '0.2', '0.1'], 1, 'Round down to 0.13 so risk stays at or below plan.'),
        q('Which should be decided FIRST?', ['Lot size', 'Stop-loss location from the chart', 'Profit target in money', 'Leverage'], 1, 'Stop placement comes from the chart; the lot size follows from it.'),
      ],
    },
    {
      id: 'm07-l03', title: 'Stop-loss and take-profit placement', minutes: 12,
      objectives: ['Place stops where the idea is invalidated', 'Allow for spread and volatility', 'Place targets at realistic levels'],
      blocks: [
        h('Stop-loss: where am I wrong?'),
        list('Beyond the swing that your setup depends on — for an M5 buy, below the M5 swing low formed in the zone (or below the M15 zone).', 'Add a small buffer for the spread and normal noise. Gold and Bitcoin need more room than EURUSD in price terms.', 'Avoid the most obvious places (exactly at equal lows or round numbers) — they are liquidity.', 'Volatility tools such as ATR (average true range) help judge whether a stop is unrealistically tight.'),
        h('Take-profit: where is price likely to go?'),
        list('The next opposing liquidity: the H1 high you are buying towards, equal highs, the previous day’s high.', 'Before a strong opposing zone: a daily resistance, a higher-timeframe bearish order block.', 'Some traders take partial profit at 1R or 2R and trail the rest — record partial closes in the reflection field.'),
        fig('rr', 'Stop at the invalidation point, target at the next liquidity'),
        warn('Moving the stop further away once a trade is going wrong turns a planned loss into an unplanned one. The journal stores the **original** stop on purpose; record any changes in your exit reason.'),
        task('Take your last five losing trades. Was each stop at a structural invalidation point, or at a money amount? Would a more logical stop have changed the lot size?'),
      ],
      quiz: [
        q('Where does a structural stop for an M5 buy belong?', ['A fixed 10 pips', 'Beyond the swing low that the setup depends on, plus a small buffer', 'At the entry price', 'At the round number exactly'], 1, 'The stop goes where the setup is proven wrong, with room for spread.'),
        q('A good take-profit is usually placed…', ['At a random distance', 'At or before the next opposing liquidity or zone', 'Twice the lot size', 'Never'], 1, 'Targets should be where price has a reason to go and before strong obstacles.'),
      ],
    },
    {
      id: 'm07-l04', title: 'Risk-to-reward and win rate', minutes: 11,
      objectives: ['Calculate reward-to-risk', 'Connect R:R to the win rate needed to break even', 'Use R multiples to compare trades'],
      blocks: [
        f('Reward-to-risk = |target − entry| ÷ |entry − stop|', 'Entry 1.1000, stop 1.0980, target 1.1040 → 40 ÷ 20 = 1:2.'),
        p('R:R and win rate work together. The higher your reward relative to risk, the fewer trades need to win to break even.'),
        f('Break-even win rate = 1 ÷ (1 + R)', '1:1 → 50%. 1:2 → 33.3%. 1:3 → 25%. (Before costs.)'),
        { type: 'calc', kind: 'rr' },
        h('Thinking in R'),
        p('An **R multiple** expresses a result in units of the risk taken: risk USD 100 and win USD 230 → +2.3R; lose the full stop → −1R. R makes trades of different sizes and instruments comparable. **Expectancy in R** — the average R per trade — tells you whether the method has an edge independent of account size. The Analytics page shows it when you record risk.'),
        ex('A worked comparison', 'Trader A wins 60% at 1:1 → expectancy 0.6 × 1 − 0.4 × 1 = +0.2R per trade. Trader B wins 40% at 1:2.5 → 0.4 × 2.5 − 0.6 × 1 = +0.4R per trade. B wins less often but earns twice as much per trade on average.'),
        warn('A high R:R target that price rarely reaches lowers your win rate. Your real expectancy can only be measured from your journal, not from the plan.'),
      ],
      quiz: [
        q('What win rate is needed to break even at 1:3 reward-to-risk (before costs)?', ['33%', '25%', '50%', '75%'], 1, '1 ÷ (1 + 3) = 25%.'),
        q('You risk USD 80 and close for +USD 200. What is the result in R?', ['+2.0R', '+2.5R', '+1.6R', '+0.4R'], 1, '200 ÷ 80 = 2.5R.'),
        q('Win rate 40%, average win 2R, average loss 1R. Expectancy per trade?', ['+0.2R', '−0.2R', '+0.8R', '0R'], 0, '0.4 × 2 − 0.6 × 1 = 0.2R.'),
      ],
    },
    {
      id: 'm07-l05', title: 'Loss limits: daily, weekly, drawdown and losing streaks', minutes: 11,
      objectives: ['Set daily and weekly loss limits', 'Define a maximum drawdown and what happens when it is reached', 'Use a consecutive-loss rule to stop tilt'],
      blocks: [
        p('Per-trade risk protects you from one bad trade. **Loss limits** protect you from a bad day, a bad week, and from yourself after losses.'),
        table(['Limit', 'Example', 'When reached'], ['Daily loss', '2% of the balance at the start of the day', 'Stop trading for the rest of the day'], ['Weekly loss', '4% of the balance at the start of the week', 'Stop until next week; review the week'], ['Consecutive losses', '3 losses in a row', 'Stop for the day; check whether you are following the plan'], ['Maximum drawdown', '8–10% from the account peak', 'Stop live trading; review the strategy on demo; reduce risk on return']),
        fig('drawdown', 'Drawdown is measured from the peak'),
        p('Prop-firm challenges use exactly these kinds of rules (daily loss and maximum loss limits) because they are the best simple predictors of whether a trader will survive.'),
        key('Set your limits in the **Trading Plan**. The Risk Management page shows today’s loss, this week’s loss, trades today, current losing streak and drawdown against those limits.'),
        task('Write your four limits into your trading plan now. For each one, also write **what you will do** when it is hit (e.g. “close the platform and write a daily review”).'),
      ],
      quiz: [
        q('Why have a daily loss limit when you already risk 1% per trade?', ['It protects against a series of losses and emotional decisions in one day', 'Brokers require it', 'It increases leverage', 'It is not useful'], 0, 'Several losses in a day often lead to revenge trading; a daily cap stops the damage.'),
        q('Drawdown is measured from…', ['The starting balance only', 'The highest balance reached (the peak)', 'Zero', 'The broker’s server'], 1, 'Drawdown is the fall from the most recent peak.'),
      ],
    },
    {
      id: 'm07-l06', title: 'Exposure management and correlated instruments', minutes: 9,
      objectives: ['Measure total open risk', 'Recognise correlation between EURUSD, XAUUSD and BTCUSD', 'Limit combined exposure'],
      blocks: [
        p('**Exposure** is the total risk you carry at once. Three open trades at 1% each are 3% at risk — more if they are likely to lose together.'),
        p('EURUSD, XAUUSD and BTCUSD are all priced in US dollars. A buy on EURUSD and a buy on XAUUSD are both, in part, bets **against** the dollar. If the dollar rallies on US data, both can hit their stops in the same hour. Correlation is not constant — gold and the euro can decouple, and Bitcoin often follows its own news — but you should assume related risk unless your journal shows otherwise.'),
        list('Set a **maximum total open risk** (for example 2%).', 'Treat same-direction USD trades as one combined position for that limit.', 'Halve risk on a second correlated trade, or skip it.', 'Before high-impact USD news, all three instruments can move at once.'),
        task('Look at your journal for days with two or more trades open at the same time. Did they win or lose together? Note what you find in a journal note.'),
      ],
      quiz: [
        q('You are long EURUSD and long XAUUSD at 1% each. What is the realistic view of your risk?', ['1% total', 'Up to about 2% that may be lost together on a USD rally', '0% because they hedge', '10%'], 1, 'Both are short USD in effect; they can lose together.'),
        q('A sensible way to manage correlated trades is to…', ['Ignore correlation', 'Count them towards one combined risk limit', 'Double the second position', 'Remove stop-losses'], 1, 'Treat them as related risk within a total exposure cap.'),
      ],
    },
    {
      id: 'm07-l07', title: 'Risk of ruin', minutes: 9,
      objectives: ['Explain risk of ruin', 'See how risk per trade changes survival', 'Understand that no risk size fixes a negative edge'],
      blocks: [
        p('**Risk of ruin** is the probability of losing a chosen share of the account (for example 50%) given your win rate, average reward and risk per trade. It is usually estimated by simulation: thousands of random sequences of trades with your numbers.'),
        list('With a **positive edge**, smaller risk per trade dramatically reduces risk of ruin.', 'With a **negative edge**, the account eventually declines whatever the risk size — smaller risk only makes it slower.', 'Your win rate and average R should come from your journal, not from hope.'),
        ex('Illustration', 'A trader with a 45% win rate and 2R average win has a positive edge (+0.35R). At 1% risk, losing half the account in 500 trades is very unlikely; at 5% risk, long losing streaks make it far more likely. Try it in the Risk of ruin calculator on the Risk Management page.'),
        warn('Simulations show what is possible, not what will happen. Markets change, and past statistics are only estimates.'),
      ],
      quiz: [
        q('What does lowering risk per trade do when a strategy has a negative edge?', ['Makes it profitable', 'Only slows the decline', 'Has no effect at all', 'Guarantees profit'], 1, 'No risk size turns a negative expectancy positive.'),
        q('Where should the win rate and average R for a risk-of-ruin estimate come from?', ['Your recorded trades', 'A guess', 'An advert', 'The broker'], 0, 'Use your own journaled statistics.'),
      ],
    },
  ],
  exam: [
    q('Account USD 8,000, risk 0.5%, XAUUSD entry 2700.00, stop 2692.00 (100 oz per lot). Lot size?', ['0.05', '0.50', '0.08', '0.005'], 0, 'Risk = 40. Loss per lot = 8 × 100 = 800. 40 ÷ 800 = 0.05.'),
    q('Which practice is WRONG?', ['Placing the stop at the invalidation point', 'Rounding lots down to the step', 'Moving the stop further away as price approaches it', 'Having a daily loss limit'], 2, 'Widening a stop during the trade breaks the risk plan.'),
    q('Win rate 35% at 1:2 (ignoring costs). Expectancy per trade?', ['+0.05R', '−0.05R', '+0.35R', '0R'], 0, '0.35 × 2 − 0.65 × 1 = 0.05R — barely positive.'),
    q('Peak balance 12,000, current 9,600. What gain is needed to recover the peak?', ['20%', '25%', '15%', '30%'], 1, '2,400 ÷ 9,600 = 25%.'),
  ],
};
