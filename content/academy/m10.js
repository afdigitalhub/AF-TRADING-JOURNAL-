'use strict';
const { p, h, list, steps, note, key, warn, ex, table, fig, task, q } = require('./_h');

module.exports = {
  id: 'm10', number: 10, title: 'Trade execution',
  summary: 'Market and pending orders (buy/sell limits and stops), how stop-loss and take-profit are filled, slippage, spread widening, order management, trading sessions and broker execution.',
  lessons: [
    {
      id: 'm10-l01', title: 'Market orders and pending orders', minutes: 12,
      objectives: ['Choose between a market order and a pending order', 'Use buy limit, sell limit, buy stop and sell stop correctly', 'Know MT5’s stop-limit orders'],
      blocks: [
        p('A **market order** is executed immediately at the best available price: buys at the ask, sells at the bid. You get certainty of execution but not of the exact price.'),
        p('A **pending order** waits at a price you choose and becomes a market position when price reaches it.'),
        fig('orders', 'Where each pending order sits relative to the current price'),
        table(['Order', 'Placed', 'Expectation', 'Typical use'], ['Buy limit', 'Below current price', 'Price falls to the level, then rises', 'Buying a pullback into a zone'], ['Sell limit', 'Above current price', 'Price rises to the level, then falls', 'Selling a rally into resistance'], ['Buy stop', 'Above current price', 'Price keeps rising through the level', 'Buying a breakout'], ['Sell stop', 'Below current price', 'Price keeps falling through the level', 'Selling a breakdown']),
        p('MT5 adds **buy stop limit** and **sell stop limit**: when price reaches the stop price, a limit order is placed at a second price — useful for “break, then retest” entries.'),
        h('Which to use with the AF workflow'),
        list('Entry after an M5 confirming close is usually a **market order** at the next candle open.', 'If you prefer to enter on a small retrace after the confirmation, a **limit** order at the retrace level works — but the trade may be missed.', 'Every pending order should be placed **with** its stop-loss and take-profit.'),
        task('On an MT5 demo account, place one of each pending order type away from price on EURUSD, each with a stop-loss and take-profit, then delete them. Check that you understood which side of price each must go.'),
      ],
      quiz: [
        q('You want to buy when price falls back to a zone below the current price. Which order?', ['Buy stop', 'Buy limit', 'Sell limit', 'Sell stop'], 1, 'A buy limit is placed below price to buy a pullback.'),
        q('A buy stop is placed…', ['Below current price', 'Above current price', 'At the current price only', 'Anywhere'], 1, 'Buy stops sit above price to catch continuation.'),
        q('What does a market order guarantee?', ['The exact price', 'Execution, but not the exact price', 'Profit', 'No spread'], 1, 'Market orders fill at the best available price.'),
      ],
    },
    {
      id: 'm10-l02', title: 'How stop-loss and take-profit orders are executed', minutes: 11,
      objectives: ['Know which price triggers stops and targets for buys and sells', 'Understand stop-loss as a market order', 'Avoid common execution surprises'],
      blocks: [
        table(['Position', 'Closes at', 'Stop-loss triggered when', 'Take-profit triggered when'], ['Buy', 'Bid', 'Bid ≤ stop price', 'Bid ≥ target price'], ['Sell', 'Ask', 'Ask ≥ stop price', 'Ask ≤ target price']),
        p('Charts usually show the bid. A **sell** position closes at the ask, which is above the bid by the spread — so a sell stop can be hit, or a sell target missed, even if the bid line on your chart never quite reached the level. Allow for the spread when placing levels for sells.'),
        p('When triggered, a stop-loss becomes a **market order**. In normal conditions it fills at or very near your level. In fast markets or gaps it fills at the **next available price**, which can be worse — that is slippage (next lesson). A take-profit is normally a limit order, so it does not fill at a worse price than requested.'),
        warn('Brokers have a minimum distance (stop level) between current price and stop/target. Very tight stops may be rejected, especially around news.'),
        task('Find one sell trade in your history where the target was “just missed”. Compare the target with the high/low of the ask (enable the ask line in MT5 chart properties). Was the spread the reason?'),
      ],
      quiz: [
        q('Which price closes a SELL position?', ['The bid', 'The ask', 'The midpoint', 'The open'], 1, 'Sells are closed by buying back at the ask.'),
        q('When a stop-loss is triggered in a fast market, it…', ['Always fills exactly at the stop price', 'Becomes a market order and may fill at a worse price', 'Is cancelled', 'Turns into a take-profit'], 1, 'Stops are executed as market orders; slippage is possible.'),
      ],
    },
    {
      id: 'm10-l03', title: 'Slippage and spread widening', minutes: 9,
      objectives: ['Explain slippage and when it happens', 'Plan around spread widening', 'Record real fills honestly'],
      blocks: [
        p('**Slippage** is the difference between the price you expected and the price you got. It can be negative or, sometimes, positive. It is most likely during high-impact news, at market open after the weekend, and in thin liquidity.'),
        fig('slippage', 'A stop filled beyond its level after a gap'),
        list('**News**: liquidity providers withdraw, spreads widen sharply and price can jump several pips (or dollars on gold) in an instant.', '**Weekend gaps**: forex and gold close on Friday and reopen on Sunday night/Monday; price can open far from Friday’s close, filling stops at the open price.', '**Rollover**: spreads widen for a few minutes around the daily rollover.', '**Bitcoin**: trades through weekends, but with thinner liquidity and sudden moves.'),
        key('Record the **actual** exit price and profit from your platform, not your planned stop. The journal compares your realised R with −1R; frequent losses worse than −1R reveal slippage or stop-moving.'),
      ],
      quiz: [
        q('When is slippage most likely?', ['During high-impact news and after weekend gaps', 'In quiet mid-session conditions', 'Never', 'Only on demo accounts'], 0, 'Fast, thin or gapping markets cause slippage.'),
        q('Your stop was −1R but the loss recorded is −1.4R. A likely cause is…', ['Slippage or a moved stop', 'A take-profit', 'Positive swap', 'The rating field'], 0, 'Losses larger than the planned risk point to slippage or a widened stop.'),
      ],
    },
    {
      id: 'm10-l04', title: 'Order management', minutes: 11,
      objectives: ['Set rules for managing an open trade', 'Use breakeven, partial profits and trailing stops deliberately', 'Avoid interfering emotionally'],
      blocks: [
        p('Order management is everything you do between entry and exit. The rule is: **decide management rules in advance and apply them mechanically**. Unplanned interference is usually fear or greed.'),
        table(['Technique', 'What it does', 'Trade-off'], ['Move stop to breakeven', 'Removes the risk of a loss once price has moved in your favour', 'Done too early, normal pullbacks stop you out at zero and you miss the move'], ['Partial profits', 'Closes part of the position at an earlier level (e.g. 1R)', 'Locks in money but reduces the full winner'], ['Trailing stop', 'Moves the stop behind new swings as the trend develops', 'Captures big moves; gives back some profit at the end'], ['Time stop', 'Exits if the trade has not worked after a set time', 'Frees capital and attention; may cut a slow winner']),
        ex('A simple written rule', '“I do not touch the stop until price reaches +1R. At +1R I move the stop to breakeven only if M5 has formed a new higher low above my entry. I close the full position at the target or if M15 shows a CHoCH against me.”'),
        p('Record management decisions in the **Reason for exit** field. Over time, compare trades closed at target with trades closed early or moved to breakeven — the Analytics page will show which rule helps you.'),
      ],
      quiz: [
        q('What is the main risk of moving the stop to breakeven too early?', ['Normal pullbacks stop you out at zero before the move continues', 'It increases the spread', 'It doubles your risk', 'There is no risk'], 0, 'Early breakeven stops often cut winning trades.'),
        q('Good order management is…', ['Decided in advance and applied consistently', 'Decided by how you feel during the trade', 'Not needed', 'Only for scalpers'], 0, 'Rules prevent emotional interference.'),
      ],
    },
    {
      id: 'm10-l05', title: 'Trading sessions and broker execution', minutes: 11,
      objectives: ['Know the main sessions in Ghana time', 'Understand how retail brokers execute orders', 'Check trading hours for each instrument'],
      blocks: [
        fig('sessions', 'Approximate session hours in GMT (Ghana time)'),
        table(['Session', 'Approx. GMT (winter)', 'Character'], ['Asian (Tokyo)', '00:00 – 09:00', 'Quieter for EURUSD; often forms the range that London breaks'], ['London', '07:00 – 16:00', 'High liquidity, many trend moves start here'], ['New York', '12:00 – 21:00', 'US data at 12:30/13:30 GMT; strong moves'], ['London–New York overlap', '12:00 – 16:00', 'Usually the most active period for EURUSD and gold']),
        note('When Europe and the US change to summer time (March and late October/November), these hours shift by about one hour in GMT. Ghana does not change its clocks.'),
        h('How brokers execute'),
        list('**Market execution**: orders fill at the available price; slippage possible, no requotes. Most modern accounts use this.', '**Instant execution**: the broker tries to fill at your requested price and may send a requote if price has moved.', 'Brokers either pass orders to liquidity providers or take the other side internally; either way, your fills, spreads and costs are what you should measure.'),
        h('Trading hours'),
        list('Forex: from Sunday evening to Friday evening (GMT), with a short daily break around rollover at some brokers.', 'Gold: similar to forex, with a daily break of about an hour.', 'BTCUSD CFDs: often 24/7 including weekends, sometimes with short maintenance windows. Check your broker’s specification.'),
        task('Write your trading window in Ghana time into your Trading Plan, and check the exact trading hours of XAUUSD and BTCUSD in your broker’s contract specification.'),
      ],
      quiz: [
        q('Roughly when is the London–New York overlap in Ghana time (winter)?', ['00:00–04:00', '12:00–16:00', '20:00–23:00', '06:00–07:00'], 1, 'About 12:00–16:00 GMT, the most liquid period for many pairs.'),
        q('Under market execution, what can happen?', ['Requotes on every order', 'Slippage, but no requotes', 'Guaranteed fills at your exact price', 'Orders are never filled'], 1, 'Market execution fills at the available price, which may differ slightly.'),
      ],
    },
  ],
  exam: [
    q('You expect a breakdown below support at 1.0800 and want to sell only if price breaks it. Which order?', ['Sell limit at 1.0800', 'Sell stop just below 1.0800', 'Buy stop above 1.0800', 'Buy limit below 1.0800'], 1, 'A sell stop below price triggers on a breakdown.'),
    q('Sell position, target 1.0850. Bid low reaches 1.0850 exactly with a 1-pip spread. Was the target hit?', ['Yes, always', 'Probably not — sells close at the ask, which was about 1.0851', 'Only on Fridays', 'Targets are not used for sells'], 1, 'The ask was 1 pip above the bid, so it did not reach 1.0850.'),
    q('Which is the best example of planned order management?', ['Closing because a red candle looks scary', 'A written rule to move the stop to breakeven only after +1R and a new M5 higher low', 'Removing the stop when price nears it', 'Doubling the position when losing'], 1, 'A specific rule decided in advance.'),
  ],
};
