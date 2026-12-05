'use strict';
const { p, h, list, steps, note, key, warn, ex, f, table, fig, task, q } = require('./_h');

module.exports = {
  id: 'm02', number: 2, title: 'Market analysis',
  summary: 'Fundamental, technical and sentiment analysis; how interest rates, inflation, jobs data and central banks move currencies; reading the economic calendar; top-down analysis.',
  lessons: [
    {
      id: 'm02-l01', title: 'Three ways to analyse a market', minutes: 10,
      objectives: ['Describe fundamental, technical and sentiment analysis', 'Understand what each one is good and bad at', 'Combine them sensibly'],
      blocks: [
        p('Analysis is the work you do before a trade to decide **what** to trade, in **which direction**, and **when**. There are three broad approaches. Most professional traders use one as their main tool and the others as filters.'),
        table(['Approach', 'Studies', 'Answers best', 'Weakness'],
          ['Fundamental', 'Interest rates, inflation, growth, jobs, central-bank policy, politics', 'Why a currency may strengthen or weaken over weeks and months', 'Rarely gives a precise entry; markets often move before or against the news'],
          ['Technical', 'Price itself: structure, levels, candles, indicators, volume where available', 'Where and when to enter and exit, and where you are wrong', 'Patterns fail; easy to see what you want to see'],
          ['Sentiment', 'How other participants are positioned and feeling: COT reports, risk-on / risk-off mood, positioning surveys', 'When a move is crowded or when fear is driving markets', 'Hard to time; data is often delayed']),
        p('Price reflects what participants collectively believe. Fundamentals change those beliefs, sentiment shows how strongly they are held, and technicals show how they play out on the chart. Your H1 → M15 → M5 strategy is **technical**; fundamentals and the calendar act as a **filter** — for example, avoiding entries just before US inflation data.'),
        key('There is no single “correct” method. What matters is that you use a defined method consistently, record every trade, and measure the results honestly in your journal.'),
        task('Write one sentence for each approach describing how you will use it. Example: “Technical: I take entries only from my H1 → M15 → M5 checklist. Fundamental: I check the calendar for USD and EUR high-impact events before the session. Sentiment: I note whether markets are risk-on or risk-off in my analysis.”'),
      ],
      quiz: [
        q('Which approach is BEST at telling you exactly where your trade idea is wrong?', ['Fundamental analysis', 'Technical analysis', 'Sentiment analysis', 'None'], 1, 'Technical analysis works directly with price levels, so it defines entries, stops and invalidation points.'),
        q('The CFTC Commitments of Traders report is a tool for…', ['Sentiment / positioning analysis', 'Calculating pip value', 'Drawing support lines', 'Margin calculation'], 0, 'COT reports show how large groups of futures traders are positioned — a sentiment tool.'),
      ],
    },
    {
      id: 'm02-l02', title: 'Interest rates and central banks', minutes: 12,
      objectives: ['Explain why interest rates move currencies', 'Know the central banks behind EURUSD and the US dollar', 'Read a rate decision: the decision, the statement and expectations'],
      blocks: [
        p('A currency is, in effect, a claim on an economy, and its central bank sets the price of money in it. When a central bank **raises interest rates**, holding that currency pays more, which tends to attract capital and strengthen it. When it **cuts** rates, the opposite tends to happen. What matters most is the **difference** between countries’ rates and how it is expected to change.'),
        table(['Central bank', 'Currency', 'Main decision body', 'Typical meetings'], ['Federal Reserve (Fed)', 'USD', 'Federal Open Market Committee (FOMC)', '8 per year'], ['European Central Bank (ECB)', 'EUR', 'Governing Council', 'about 8 monetary-policy meetings per year'], ['Bank of England', 'GBP', 'Monetary Policy Committee', '8 per year'], ['Bank of Japan', 'JPY', 'Policy Board', '8 per year']),
        h('Expectations move markets'),
        p('Markets trade on expectations. If everyone expects a 0.25% hike and the Fed hikes 0.25%, the dollar may barely move — the decision was already “priced in”. The big moves come from **surprises**: an unexpected size of change, or a statement and press conference that change expectations about the **next** meetings (“hawkish” = leaning towards higher rates, “dovish” = towards lower).'),
        list('**Hawkish surprise from the Fed** → USD tends to strengthen → EURUSD and XAUUSD often fall.', '**Dovish surprise from the Fed** → USD tends to weaken → EURUSD and gold often rise.', '**Hawkish ECB** → EUR tends to strengthen → EURUSD tends to rise.'),
        p('Gold pays no interest, so when US interest rates (especially real rates — after inflation) rise, holding gold becomes relatively less attractive. That is one reason gold often reacts strongly to Fed expectations.'),
        warn('“Tends to” matters. Reactions are not guaranteed: markets sometimes move the opposite way because the news was expected, because of positioning, or because another factor dominated that day.'),
        task('Look up the date of the next FOMC and ECB decisions on the official calendars (links on the Economic Calendar page) and add them to your calendar in this journal with impact “High”.'),
      ],
      quiz: [
        q('All else equal, a surprise rate hike by the Fed tends to…', ['Weaken the US dollar', 'Strengthen the US dollar', 'Have no effect on currencies', 'Only affect stocks'], 1, 'Higher-than-expected US rates make holding dollars more attractive, so the USD tends to strengthen.'),
        q('Why might the dollar barely move after a rate hike?', ['Rate hikes never matter', 'The hike was fully expected and already priced in', 'The market was closed', 'Because gold was rising'], 1, 'Markets price in expected decisions; surprises and changes in future expectations move them.'),
        q('What does “dovish” mean?', ['Leaning towards higher rates', 'Leaning towards lower rates or looser policy', 'Neutral', 'Related to gold only'], 1, 'Dovish = favouring lower rates / looser policy. Hawkish = favouring higher rates / tighter policy.'),
      ],
    },
    {
      id: 'm02-l03', title: 'Inflation and employment reports', minutes: 12,
      objectives: ['Explain why inflation data moves currencies', 'Know the key US and euro-area releases', 'Read actual vs forecast vs previous'],
      blocks: [
        p('Central banks aim to keep inflation stable — the Fed and ECB both target about 2% over the medium term. Inflation and jobs reports therefore matter because they change what traders expect the central bank to do next.'),
        table(['Release', 'Measures', 'Why it matters'], ['US CPI (Consumer Price Index) — monthly, BLS', 'Change in prices paid by consumers; core CPI excludes food and energy', 'Higher-than-expected inflation → expectations of higher Fed rates → stronger USD'],
          ['US PCE price index — monthly, BEA', 'The Fed’s preferred inflation measure', 'Same logic as CPI'], ['US Employment Situation (Non-Farm Payrolls) — usually the first Friday, BLS', 'Jobs added, unemployment rate, average hourly earnings', 'Strong jobs and wages → economy can handle higher rates → stronger USD'],
          ['Euro-area HICP flash — Eurostat', 'Euro-area inflation', 'Higher inflation → expectations of tighter ECB policy → stronger EUR'], ['GDP', 'Economic growth', 'Faster growth usually supports a currency']),
        h('Actual, forecast, previous'),
        p('Calendars show the **previous** value, the **forecast** (the consensus of economists) and, when released, the **actual**. The surprise — actual minus forecast — is what moves the market in the first seconds. Revisions to previous data can matter too.'),
        ex('Reading NFP', 'Forecast +180K jobs, actual +250K, unemployment rate lower than expected, wages higher. That is a strong report: traders may expect the Fed to keep rates higher for longer, so the USD would tend to strengthen — EURUSD and gold tend to fall. If wages surprised weak at the same time, the reaction could be mixed.'),
        warn('In the first minutes after a big release spreads widen, prices jump and stop-losses can fill far from where they were placed. Many traders simply stay flat from a few minutes before to some time after high-impact data. Write your rule into your trading plan.'),
      ],
      quiz: [
        q('US CPI comes out at 3.5% when 3.2% was expected. What is the most likely first reaction?', ['USD weakens', 'USD strengthens', 'No change', 'Gold rises sharply for certain'], 1, 'Hotter inflation raises expectations of tighter Fed policy, which tends to strengthen the dollar.'),
        q('Which figure moves the market most in the first seconds of a release?', ['The previous value', 'The difference between actual and forecast', 'The time of the release', 'The number of pips in the spread'], 1, 'The surprise versus consensus is what traders react to.'),
        q('Which is the Fed’s preferred inflation measure?', ['CPI', 'PCE price index', 'GDP', 'NFP'], 1, 'The Federal Reserve’s 2% target is defined in terms of the PCE price index.'),
      ],
    },
    {
      id: 'm02-l04', title: 'US dollar strength', minutes: 9,
      objectives: ['Explain why the US dollar matters for all three of your markets', 'Recognise risk-on and risk-off behaviour', 'Use dollar strength as context, not as a signal'],
      blocks: [
        p('EURUSD, XAUUSD and BTCUSD are all **priced in US dollars**. When the dollar strengthens broadly, all three tend to come under pressure; when it weakens, all three tend to find support. This is why you should treat simultaneous positions in the same direction as related risk.'),
        fig('correlation', 'One common currency behind three markets'),
        h('What drives the dollar'),
        list('**Interest-rate expectations** — the biggest driver (Fed vs other central banks).', '**Safe-haven demand** — in a crisis, investors often buy dollars (risk-off). Gold can be bought as a safe haven too, so in some crises gold and the dollar rise together.', '**Growth differences** — a faster-growing US economy tends to attract capital.'),
        p('The **US Dollar Index (DXY)** measures the dollar against a basket of six currencies; the euro is by far the largest weight, so DXY and EURUSD usually move in opposite directions. Many traders check the DXY chart or the direction of several USD pairs to judge broad dollar strength.'),
        note('Correlations change. Bitcoin, for example, has at times traded with stock markets and at other times on its own crypto-specific news. Check the relationship instead of assuming it.'),
        task('On the same day, open H1 charts of EURUSD, XAUUSD and BTCUSD. Mark the strongest move of the day on each. Did they move together? Write one line about it in your Market Analysis notes.'),
      ],
      quiz: [
        q('If the US dollar strengthens broadly, EURUSD tends to…', ['Rise', 'Fall', 'Stay unchanged', 'Close for trading'], 1, 'EURUSD shows dollars per euro; a stronger dollar means fewer dollars per euro, so the price falls.'),
        q('You are long EURUSD and long XAUUSD. What is the main shared risk?', ['A broad US-dollar rally', 'A rally in the Japanese yen', 'Bitcoin halving', 'Low spreads'], 0, 'Both are priced in USD, so a broad dollar rally can hurt both positions at the same time.'),
      ],
    },
    {
      id: 'm02-l05', title: 'Economic news and the economic calendar', minutes: 10,
      objectives: ['Use an economic calendar to plan your sessions', 'Rank events by likely impact on your markets', 'Write a news rule for your trading plan'],
      blocks: [
        p('An economic calendar lists scheduled releases and events with their time, currency, expected impact and the previous, forecast and actual values. Its job in your routine is simple: **know in advance when the market is likely to become volatile**.'),
        steps('Before each session, open the calendar for the day.', 'Filter by the currencies that drive your instruments: **USD** (EURUSD, XAUUSD, BTCUSD) and **EUR** (EURUSD).', 'Note every **high-impact** event and its time in Ghana time (GMT).', 'Decide: no new entries from X minutes before to Y minutes after; tighten or close existing positions if your plan says so.', 'Afterwards, write down how the market reacted. Over months, this becomes valuable knowledge.'),
        table(['Usually high impact for your markets', 'Currency'], ['FOMC rate decision, statement and press conference', 'USD'], ['CPI, core CPI, PCE', 'USD'], ['Non-Farm Payrolls / unemployment / wages', 'USD'], ['ECB rate decision and press conference', 'EUR'], ['Euro-area HICP flash, German CPI', 'EUR'], ['GDP (advance), ISM surveys, retail sales', 'USD']),
        p('This journal’s Economic Calendar is a **manual calendar**: you add the events that matter to you from an official source. Nothing is presented as live data unless a calendar feed is connected on the server.'),
        warn('Unscheduled news — a central banker’s comment, a geopolitical event, an exchange hack in crypto — can move markets without warning. That is why every trade needs a stop-loss.'),
      ],
      quiz: [
        q('Which currency’s events matter for all three of EURUSD, XAUUSD and BTCUSD?', ['JPY', 'USD', 'GBP', 'CHF'], 1, 'All three are priced in US dollars.'),
        q('What is the main purpose of checking the calendar before a session?', ['To predict the exact price', 'To know when volatility is likely and apply your news rule', 'To find a broker', 'To calculate swap'], 1, 'The calendar tells you when big moves and wider spreads are likely, so you can plan around them.'),
      ],
    },
    {
      id: 'm02-l06', title: 'Introduction to multi-timeframe analysis', minutes: 8,
      objectives: ['Explain top-down analysis', 'Avoid the conflict between timeframes', 'Connect analysis to your H1 → M15 → M5 routine'],
      blocks: [
        p('The same market looks completely different on different timeframes. A strong uptrend on H1 can contain several downtrends on M5. **Multi-timeframe (top-down) analysis** means starting on a higher timeframe to understand the bigger picture, then moving down to find a precise entry in the same direction.'),
        fig('mtf', 'Each timeframe has one job'),
        list('**Higher timeframe** — direction and the main levels. Answers: which side do I want to be on?', '**Middle timeframe** — the setup. Answers: is price at a good place to join that direction?', '**Lower timeframe** — execution. Answers: exactly where do I enter and where is my stop?'),
        p('The most common mistake is letting a lower timeframe overrule the higher one: buying because M5 looks bullish while H1 is clearly falling. Module 6 teaches the full H1 → M15 → M5 workflow step by step.'),
        task('Pick one instrument. Write three sentences: the H1 direction, whether M15 is pulling back into a zone, and what you would need to see on M5 before entering. Save it in Market Analysis.'),
      ],
      quiz: [
        q('In top-down analysis, which timeframe sets the trading direction?', ['The lowest', 'The highest one you use', 'Whichever looks best', 'The M1 chart'], 1, 'The higher timeframe defines direction; lower timeframes are used to time entries in that direction.'),
        q('H1 is in a clear downtrend and M5 shows a small rally. In a top-down approach you would…', ['Buy the M5 rally', 'Look for selling opportunities once the rally fails', 'Ignore H1', 'Buy and sell at the same time'], 1, 'Trade in the higher-timeframe direction and use the lower timeframe to time the entry.'),
      ],
    },
  ],
  exam: [
    q('The ECB unexpectedly signals more rate hikes while the Fed signals cuts. Which move in EURUSD is most consistent with this?', ['EURUSD rises', 'EURUSD falls', 'No change', 'EURUSD becomes untradable'], 0, 'A hawkish ECB supports EUR and a dovish Fed weakens USD — both push EURUSD higher.'),
    q('Why is gold often sensitive to Fed expectations?', ['Gold pays no interest, so higher real rates make it less attractive', 'Gold is priced in euros', 'The Fed sets the gold price', 'It is not sensitive'], 0, 'As a non-yielding asset, gold competes with interest-bearing assets; higher real US rates tend to weigh on it.'),
    q('NFP actual is much stronger than forecast. Which is the most likely first reaction?', ['USD weakens', 'USD strengthens', 'Only BTC moves', 'Spreads narrow'], 1, 'A strong labour market supports expectations of tighter Fed policy, which tends to strengthen the USD.'),
    q('What is the main weakness of fundamental analysis for short-term trading?', ['It ignores the economy', 'It rarely gives a precise entry and exit level', 'It only works on gold', 'It cannot be learned'], 1, 'Fundamentals explain why a market may move over time but not exactly where to enter or place a stop.'),
  ],
};
