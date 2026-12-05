'use strict';
const { p, h, list, steps, note, key, warn, ex, table, task, q } = require('./_h');

module.exports = {
  id: 'm09', number: 9, title: 'Trading psychology',
  summary: 'Patience, discipline, fear and greed, revenge trading, overtrading, FOMO, accepting losses, emotional regulation, healthy confidence, consistency and routines — and how your journal reveals them.',
  lessons: [
    {
      id: 'm09-l01', title: 'Patience and discipline', minutes: 10,
      objectives: ['Define discipline as following a plan, not winning', 'Build patience into your routine', 'Measure discipline with your journal'],
      blocks: [
        p('**Discipline** in trading means doing what your plan says — taking valid setups, skipping invalid ones, risking the planned amount and respecting your limits — **whether or not the trade wins**. A disciplined loss is a good trade; an undisciplined win is a bad one, because it rewards a habit that will eventually cost you.'),
        p('**Patience** is the ability to wait for your setup. Most of trading is waiting: for the H1 direction to be clear, for M15 to pull back, for M5 to confirm. Many sessions will end with no trade at all.'),
        h('Practical tools'),
        list('Write your rules down (Trading Plan) and run the **pre-trade checklist** before every entry.', 'Set alerts at your zones instead of watching every candle.', 'Decide your trading window and stop when it ends.', 'Grade each trade on execution (the rating field), separately from its result.'),
        key('The **Followed plan** field on every trade, and the Strategy compliance panel on the Dashboard, measure your discipline directly. Aim to improve that percentage before you try to improve profits.'),
        task('Look at the Psychology page “Discipline” table. Compare the win rate and net P/L of trades where you followed your plan with trades where you broke it. Write one sentence about what you see.'),
      ],
      quiz: [
        q('A trade followed every rule but hit its stop-loss. In terms of discipline it was…', ['A bad trade', 'A good trade', 'Irrelevant', 'A reason to change the plan immediately'], 1, 'Discipline is about process. Losses are part of any strategy.'),
        q('Which tool most directly supports patience?', ['Price alerts at planned zones', 'Higher leverage', 'Watching M1 all day', 'Trading every session'], 0, 'Alerts let you wait without staring at the screen and forcing trades.'),
      ],
    },
    {
      id: 'm09-l02', title: 'Fear and greed', minutes: 10,
      objectives: ['Recognise how fear and greed show up in your trades', 'Separate the emotion from the decision', 'Use rules to neutralise both'],
      blocks: [
        table(['Emotion', 'How it shows in trades', 'Rule that helps'], ['Fear', 'Skipping valid setups, closing winners too early, moving the stop to breakeven too soon, hesitating on entry', 'Smaller risk per trade until execution is calm; fixed management rules (e.g. no stop changes before 1R)'],
          ['Greed', 'Oversizing, removing take-profit to “let it run” without a plan, adding to losers, taking setups that are “almost” valid', 'Fixed % risk; target set before entry; checklist must be 100%']),
        p('Both are normal human reactions to uncertainty and money. The goal is not to stop feeling them but to stop them from **making the decision**. Rules decided calmly in advance do that job.'),
        ex('A common fear pattern', 'A trader closes a buy at +0.6R because a red candle appears, then watches price reach the 2R target. Over 50 trades, cutting winners early can turn a positive expectancy negative. The journal shows it: average win far below planned reward.'),
        note('If you feel strong fear on every trade, the position is probably too big for you. Reducing risk is a legitimate psychological tool, not a weakness.'),
        task('Filter your journal by the emotion “Fearful” and then “Greedy” on the Psychology page. How do those trades compare with your overall results?'),
      ],
      quiz: [
        q('Which behaviour is typically driven by greed?', ['Oversizing a position after a few wins', 'Skipping a valid setup', 'Closing a winner too early', 'Following the checklist'], 0, 'Increasing size beyond the plan is a classic greed response.'),
        q('Strong fear on every trade most likely means…', ['The position size is too large for you', 'You should remove stops', 'Trading is impossible', 'You need more leverage'], 0, 'Reducing risk often calms execution.'),
      ],
    },
    {
      id: 'm09-l03', title: 'Revenge trading and overtrading', minutes: 11,
      objectives: ['Recognise revenge trading', 'Recognise overtrading', 'Use hard rules to stop both'],
      blocks: [
        p('**Revenge trading** is trading to win back a loss: usually immediately, often bigger, and without a valid setup. It feels like action and control, but it turns one planned loss into several unplanned ones.'),
        p('**Overtrading** is taking more trades than your strategy actually offers — from boredom, the need to be busy, or the hope that more trades means more money.'),
        h('Warning signs'),
        list('You open a trade within minutes of a loss.', 'Your lot size after a loss is bigger than before.', 'You are looking at timeframes or instruments that are not in your plan.', 'You cannot name which checklist item made the setup valid.'),
        h('Hard rules that work'),
        steps('After a loss, wait at least 30 minutes before looking for another trade.', 'After two losses in a day (or your consecutive-loss limit), stop for the day.', 'Maximum trades per day in your plan.', 'Never increase size to recover a loss.'),
        key('The journal checks these for you: the Psychology page counts trades opened within 30 minutes of a loss and shows their results; it also lists days above your maximum trades per day.'),
      ],
      quiz: [
        q('Which is a sign of revenge trading?', ['Opening a larger trade minutes after a loss', 'Waiting for the next setup', 'Writing a daily review', 'Following the checklist'], 0, 'Quick, bigger trades after a loss are typical revenge trading.'),
        q('What rule directly limits overtrading?', ['Maximum trades per day', 'Higher leverage', 'Removing the stop', 'Trading more instruments'], 0, 'A daily cap limits the number of trades.'),
      ],
    },
    {
      id: 'm09-l04', title: 'FOMO and accepting losses', minutes: 10,
      objectives: ['Recognise fear of missing out', 'Accept losses as a business cost', 'Respond to a missed move correctly'],
      blocks: [
        p('**FOMO** (fear of missing out) appears when price moves without you: you jump in late, far from your zone, with a poor stop and poor reward-to-risk. The trade you take out of FOMO is almost never the trade your plan describes.'),
        list('A missed move costs **nothing**. Chasing it can cost a lot.', 'There will be another setup — markets offer opportunities every week.', 'Write the missed setup down as a lesson (“why wasn’t my alert set?”) instead of chasing it.'),
        h('Losses are a cost of doing business'),
        p('A shop pays rent; a trader pays losses. If your strategy wins 45% of the time, you will lose more than half your trades — sometimes five or more in a row — and still be profitable if your winners are larger. **Accepting a loss** means: the stop was placed for a reason, the loss was the planned amount, and you can move on without needing to “get it back”.'),
        ex('Healthy self-talk', '“That was a valid setup, I risked 1% as planned, it didn’t work. My job was to take it correctly, and I did.”'),
        task('Write a short psychology journal entry about your last losing trade: was it a valid setup, was the risk as planned, and what did you do in the hour after it?'),
      ],
      quiz: [
        q('You missed a strong move by 30 minutes. What is the correct response?', ['Chase it with a bigger size', 'Note it as a lesson and wait for the next valid setup', 'Enter the opposite direction', 'Increase leverage'], 1, 'Chasing creates poor entries; missed moves cost nothing.'),
        q('A strategy wins 40% at 1:2.5. What should you expect?', ['Frequent losing streaks even if profitable overall', 'No losses', 'Only wins', 'A loss every time'], 0, 'With a 40% win rate, losing more often than winning is normal.'),
      ],
    },
    {
      id: 'm09-l05', title: 'Emotional regulation and trading confidence', minutes: 10,
      objectives: ['Use simple techniques to regulate emotions while trading', 'Build confidence from evidence', 'Tell confidence apart from overconfidence'],
      blocks: [
        h('Regulating emotions'),
        list('**Notice and name it**: “I feel impatient.” Recording emotions on each trade builds this habit.', '**Pause**: step away from the screen for five minutes before any unplanned decision.', '**Breathe slowly** — a few slow breaths reduce physical tension.', '**Look after the basics**: sleep, food and not trading when exhausted or upset. Many bad trades happen when the trader is tired.'),
        h('Confidence comes from evidence'),
        p('Real confidence is knowing your method has a positive expectancy over a meaningful number of recorded trades, and knowing you can follow it. It grows from your journal: tested setups, honest statistics, and a record of disciplined execution.'),
        p('**Overconfidence** usually follows a winning streak: risk creeps up, rules feel optional, and the next losing streak hurts far more. The emotion “Overconfident” exists in the journal for this reason — check its results.'),
        note('If trading is affecting your sleep, relationships or wellbeing, take a break and talk to someone you trust. Your health matters more than any trade.'),
      ],
      quiz: [
        q('Where should trading confidence come from?', ['A few big wins', 'Evidence from many recorded, disciplined trades', 'Social media', 'Leverage'], 1, 'Confidence built on evidence is stable.'),
        q('A common sign of overconfidence after a winning streak is…', ['Risk per trade creeping up', 'Following the checklist', 'Writing reviews', 'Taking breaks'], 0, 'Increasing risk and relaxing rules after wins is typical.'),
      ],
    },
    {
      id: 'm09-l06', title: 'Consistency and trading routines', minutes: 10,
      objectives: ['Explain why consistency matters for measurement', 'Build a daily trading routine', 'Review regularly'],
      blocks: [
        p('Consistency means trading the **same method, the same way, at the same risk**, for long enough to know whether it works. If you change the strategy every week, your statistics describe nothing, and you can never improve.'),
        h('A daily routine'),
        steps('**Before** (15–20 min): check the economic calendar, mark H1 direction and key levels for EURUSD, XAUUSD and BTCUSD, write a short Market Analysis, review your trading plan.', '**During**: trade only your window; run the checklist before every entry; record each trade as soon as it closes.', '**After** (10 min): complete the trade records (exit reason, emotions, reflection, screenshots), write a short daily review note.', '**Weekly**: generate the weekly report, read it, and write one thing to keep doing and one thing to improve.'),
        key('Everything in this routine has a home in the app: Economic Calendar, Market Analysis, Trading Plan, Trading Journal, Psychology reviews and Reports.'),
        task('Write your personal daily routine (with times in Ghana time) into the “Other rules” section of your Trading Plan.'),
      ],
      quiz: [
        q('Why is consistency essential?', ['Without it your statistics describe nothing you can improve', 'Brokers reward it', 'It guarantees profit', 'It is not essential'], 0, 'A consistent method produces meaningful data.'),
        q('When is the best time to complete a trade record?', ['Right after the trade closes', 'At the end of the year', 'Never', 'Only for winners'], 0, 'Details and emotions are freshest immediately afterwards.'),
      ],
    },
  ],
  exam: [
    q('You lose two trades in the morning and your plan says stop after two losses. A “perfect” setup appears. What does discipline require?', ['Take it with double size', 'Stop for the day as planned', 'Take it with no stop', 'Change the plan first'], 1, 'Rules exist for exactly these moments.'),
    q('Your journal shows trades tagged “Impatient” have a 25% win rate versus 48% overall. A sensible response is…', ['Add a rule to pause and re-run the checklist when impatient', 'Ignore it', 'Trade more when impatient', 'Delete those trades'], 0, 'Use the evidence to change behaviour.'),
    q('Which is NOT part of a healthy post-session routine?', ['Writing a review', 'Completing trade records', 'Opening new trades to recover a loss', 'Saving screenshots'], 2, 'Recovering losses after the session is revenge trading.'),
  ],
};
