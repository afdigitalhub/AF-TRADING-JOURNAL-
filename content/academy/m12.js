'use strict';
const { p, h, list, steps, note, key, warn, ex, f, table, task, q } = require('./_h');

module.exports = {
  id: 'm12', number: 12, title: 'Trading routines and professional development',
  summary: 'Preparation, plans and checklists, post-trade, weekly and monthly reviews, building a trading record, evaluating a strategy with evidence, and deciding when you are ready to move from demo to live.',
  lessons: [
    {
      id: 'm12-l01', title: 'Pre-market and session preparation', minutes: 10,
      objectives: ['Prepare for a session in 15–20 minutes', 'Write a pre-session analysis', 'Decide in advance what you will and will not do'],
      blocks: [
        p('Most poor trades are decided before the session starts — by not preparing. Preparation turns the session into executing a plan rather than reacting to every candle.'),
        steps('**State check** (1 min): am I rested and calm? If not, trade smaller or not at all.', '**Calendar** (3 min): high-impact USD and EUR events today and their times in Ghana time.', '**Higher timeframes** (5 min): D1 and H1 direction for EURUSD, XAUUSD, BTCUSD; key levels and nearby liquidity.', '**Scenarios** (5 min): for each instrument, a bullish scenario, a bearish scenario and the invalidation level — saved in Market Analysis.', '**Alerts** (2 min): set price alerts at your M15 zones.', '**Plan review** (2 min): read your rules and limits; tap “I have reviewed my plan”.'),
        key('The Market Analysis workspace is built for this routine: one entry per instrument per day, with bias, levels, both scenarios and invalidation — then a review after the session.'),
        task('Do this routine before your next three sessions. Afterwards, write one sentence in each analysis’s “Review” field about what actually happened.'),
      ],
      quiz: [
        q('Why write both a bullish and a bearish scenario?', ['To prepare rather than predict', 'To trade both at once', 'Because one is always right', 'It is not useful'], 0, 'Preparing both keeps you objective and ready.'),
        q('You are exhausted before the session. What does a professional routine suggest?', ['Trade larger to finish quickly', 'Trade smaller or skip the session', 'Remove stops', 'Ignore it'], 1, 'Your state affects decisions; protecting capital comes first.'),
      ],
    },
    {
      id: 'm12-l02', title: 'Trading plans and trade checklists', minutes: 10,
      objectives: ['Know what a complete trading plan contains', 'Turn your strategy into a yes/no checklist', 'Use the checklist on every trade'],
      blocks: [
        p('A trading plan is your business rulebook. If it is not written, it changes with your mood. A complete plan answers:'),
        list('**What** — instruments and sessions.', '**How** — strategy, entry conditions, stop and target rules.', '**How much** — risk per trade, maximum trades per day, daily, weekly and maximum drawdown limits, consecutive-loss limit.', '**When not** — news rules, rules against revenge trading and overtrading, conditions when you stop.', '**Review** — when you review trades, weeks and months.'),
        h('From plan to checklist'),
        p('A checklist turns the plan into **yes/no questions** you can answer in a minute before each entry. Every item must be objective: “M5 has closed above the last lower high” is checkable; “looks strong” is not.'),
        ex('A checklist for the AF workflow', '1. H1 direction is clear from structure. 2. Price has pulled back into an M15 zone in the H1 direction. 3. Liquidity has been swept or is the clear target. 4. M5 break of structure plus confirming candle. 5. Stop beyond the invalidation swing. 6. Reward-to-risk at least 1:2. 7. Lot size calculated for my risk. 8. No high-impact news in the next 30 minutes. 9. I am calm and not trying to recover a loss.'),
        key('Your checklist lives in the Trading Plan and appears on every new trade. The ticked items are saved with the trade, so you can later see whether trades with every box ticked perform better.'),
      ],
      quiz: [
        q('Which checklist item is objective?', ['“The setup feels strong”', '“M5 closed above the last lower high”', '“I have a good feeling”', '“Price looks cheap”'], 1, 'It can be answered yes or no from the chart.'),
        q('Which belongs in a trading plan?', ['Daily loss limit', 'A guaranteed monthly return', 'A rule to remove stops', 'Nothing about risk'], 0, 'Risk limits are a core part of every plan.'),
      ],
    },
    {
      id: 'm12-l03', title: 'Post-trade reviews', minutes: 9,
      objectives: ['Review each trade on process, not outcome', 'Use screenshots and emotions in the review', 'Extract one lesson per trade'],
      blocks: [
        p('A post-trade review takes five minutes and is where learning happens. Do it right after the trade closes, while the details are fresh.'),
        steps('Complete every field: exit price, profit, commission, swap, exit reason.', 'Add the H1, M15, M5, entry and exit screenshots.', 'Answer honestly: did it follow the plan? Tick or untick the checklist items.', 'Record emotions before and after.', 'Rate execution 1–5 — independent of profit.', 'Write one lesson in the reflection: what to repeat or change.'),
        table(['', 'Followed plan', 'Broke plan'], ['Won', 'Good trade — repeat', 'Dangerous: rewarded a bad habit'], ['Lost', 'Good trade — normal cost of business', 'Bad trade — learn the lesson']),
        note('The “won but broke plan” box is the most dangerous: it teaches your brain that breaking rules pays. Mark these trades clearly and review them.'),
      ],
      quiz: [
        q('A trade broke your plan but made money. How should you classify it?', ['A good trade', 'A dangerous trade that rewarded a bad habit', 'A perfect trade', 'Irrelevant'], 1, 'Rule-breaking wins reinforce bad habits.'),
        q('The execution rating should be based on…', ['How well you followed the process', 'Profit only', 'The time of day', 'The instrument'], 0, 'Rate execution separately from the result.'),
      ],
    },
    {
      id: 'm12-l04', title: 'Weekly and monthly reviews', minutes: 10,
      objectives: ['Run a structured weekly review', 'Run a monthly review with statistics', 'Turn reviews into one or two changes'],
      blocks: [
        h('Weekly review (30 minutes)'),
        steps('Generate the **weekly report** in Reports.', 'Read: trades, win rate, net P/L, profit factor, plan compliance, best and worst trade.', 'Look at the screenshots of the best and worst trades.', 'Check the Psychology page: trades after losses, overtrading days, emotions.', 'Write a weekly review note: one thing to keep doing, one thing to improve, one rule to focus on next week.'),
        h('Monthly review (60 minutes)'),
        steps('Generate the **monthly**, **risk** and **psychology** reports.', 'Compare instruments on Analytics → Compare. Is one market dragging results down?', 'Check expectancy in R and maximum drawdown against your plan.', 'Decide whether any rule needs changing — and change only one thing at a time, so you can measure its effect.'),
        warn('Do not change your strategy after one bad week. A handful of trades is not evidence. Look for patterns over at least 30–50 trades.'),
      ],
      quiz: [
        q('How many changes should you make to your strategy after a monthly review?', ['As many as possible', 'One at a time, so the effect can be measured', 'None ever', 'Change everything'], 1, 'Changing one thing at a time keeps your results interpretable.'),
        q('After one losing week you should…', ['Abandon the strategy', 'Review it, but not judge the strategy on so few trades', 'Double risk', 'Stop journaling'], 1, 'A week is too small a sample to judge a strategy.'),
      ],
    },
    {
      id: 'm12-l05', title: 'Building a trading record and evaluating a strategy', minutes: 13,
      objectives: ['Know what makes a trading record credible', 'Evaluate a strategy with the right statistics', 'Understand sample size'],
      blocks: [
        p('A trading record is the evidence of what you actually do. To be useful it must be **complete** (every trade, not only the good ones), **accurate** (real fills and costs), and **consistent** (the same method). That is exactly what this journal is designed for.'),
        h('Statistics that matter'),
        table(['Statistic', 'What it tells you', 'Healthy sign'], ['Number of trades', 'How much evidence you have', 'At least 30–50 before any conclusion; 100+ is better'], ['Expectancy (money and R)', 'Average result per trade', 'Positive after all costs'], ['Profit factor', 'Gross profit ÷ gross loss', 'Above 1; above about 1.3 gives a margin of safety'], ['Maximum drawdown', 'Worst peak-to-trough fall', 'Within your plan’s limit'], ['Win rate with R:R', 'Whether winners pay for losers', 'Consistent with break-even win rate'], ['Plan compliance', 'Whether the results represent the strategy', 'High — otherwise you are measuring mistakes']),
        f('Expectancy = win rate × average win − loss rate × |average loss|'),
        ex('Why sample size matters', 'Ten trades with 7 wins can easily come from a strategy whose real win rate is 45%. With 100 trades, random luck matters much less. Treat early results as a hypothesis, not a conclusion.'),
        note('Past performance does not guarantee future results. A strategy that worked in a trending month can struggle in a ranging month. Monitor it continuously.'),
      ],
      quiz: [
        q('Which record is most credible?', ['Screenshots of the best wins', 'Every trade with real fills and costs, recorded consistently', 'A monthly total only', 'Trades from memory'], 1, 'Completeness and accuracy make a record credible.'),
        q('Profit factor 0.85 over 120 trades means…', ['The strategy lost money over the sample', 'It is very profitable', 'Not enough data', 'Win rate is 85%'], 0, 'Below 1 means gross losses exceeded gross profits.'),
      ],
    },
    {
      id: 'm12-l06', title: 'Demo-to-live readiness', minutes: 11,
      objectives: ['Set objective criteria for moving to a live account', 'Plan a careful transition', 'Know what changes with real money'],
      blocks: [
        p('A demo account is where you prove your process at zero financial risk. Moving to live is a business decision that should be based on **evidence**, not impatience.'),
        h('Readiness criteria (example)'),
        list('At least **50–100 demo trades** recorded completely in this journal with the same strategy.', '**Positive expectancy after costs** and a profit factor comfortably above 1.', '**Maximum drawdown** within your plan’s limit.', '**Plan compliance** high (for example 90% or more of trades followed the plan).', 'No revenge-trading or overtrading pattern in the last month (Psychology page).', 'You have completed the risk-management and psychology modules and passed their assessments.', 'You use only money you can afford to lose.'),
        h('The transition'),
        steps('Start live with the **smallest size possible** — reduce risk per trade (for example to 0.25–0.5%).', 'Create a separate **live** trading account in Settings so live and demo statistics stay apart.', 'Expect differences: real slippage, emotions are stronger, and execution matters more.', 'Increase risk only after a meaningful number of live trades shows the same behaviour as demo.'),
        warn('Trading with leverage carries a high risk of losing money. A good demo record does not guarantee live results. Never trade with money needed for rent, school fees, family or debts.'),
        task('Write your personal demo-to-live criteria into the “Other rules” section of your Trading Plan. Then check them against your Analytics and Psychology pages today.'),
      ],
      quiz: [
        q('Which is a sound reason to move to live trading?', ['Three winning trades in a row', 'A complete demo record showing positive expectancy and high plan compliance', 'Boredom with demo', 'A friend’s advice'], 1, 'Evidence over a meaningful sample is the right basis.'),
        q('When first going live, risk per trade should usually be…', ['Higher than on demo', 'Reduced, then increased only with evidence', 'Unlimited', 'Ignored'], 1, 'Start small; emotions and execution change with real money.'),
      ],
    },
  ],
  exam: [
    q('Over 80 demo trades: profit factor 1.4, positive expectancy in R, max drawdown 6% (plan 8%), plan compliance 92%. What is the most sensible next step?', ['Go live with double the risk', 'Consider a careful live start at reduced risk with a separate live account', 'Abandon the strategy', 'Keep changing rules every week'], 1, 'The evidence supports a cautious transition.'),
    q('What is the main purpose of a weekly review?', ['To find one or two concrete improvements from evidence', 'To delete losing trades', 'To increase leverage', 'To predict next week'], 0, 'Reviews turn records into improvement.'),
    q('Expectancy with win rate 50%, average win USD 150, average loss USD 100?', ['+USD 25', '+USD 50', '−USD 25', 'USD 0'], 0, '0.5 × 150 − 0.5 × 100 = 25.'),
    q('Why should live and demo trades be recorded in separate accounts in the journal?', ['So their statistics can be compared without mixing', 'It is required by brokers', 'Demo trades are not allowed', 'No reason'], 0, 'Separate accounts keep the evidence clean.'),
  ],
};
