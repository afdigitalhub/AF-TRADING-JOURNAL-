"""Browser test: signs up a throw-away user on a LOCAL test server, records sample trades through the API,
visits every page on desktop and phone sizes, and reports console errors. Screenshots go to test/out/.
Never point this at the live site."""
import asyncio, json, os, random, sys
from datetime import datetime, timedelta, timezone
from playwright.async_api import async_playwright

BASE = os.environ.get('BASE', 'http://localhost:3100')
OUT = os.path.join(os.path.dirname(__file__), 'out'); os.makedirs(OUT, exist_ok=True)
PAGES = ['dashboard', 'journal', 'journal/new', 'analytics', 'performance', 'analysis', 'analysis/new/XAUUSD', 'plan', 'risk', 'psychology', 'calendar', 'academy',
         'academy/module/m01', 'academy/lesson/m01-l01', 'academy/exam/m01', 'reports', 'resources', 'settings/accounts', 'settings/schedule', 'settings/instruments', 'profile']
ONLY = sys.argv[1:] or None

async def api(page, method, path, body=None):
    return await page.evaluate("""async ([m,p,b]) => { const r = await fetch(p, {method:m, headers:{'Content-Type':'application/json'}, body: b ? JSON.stringify(b) : undefined}); return {s:r.status, d: await r.json().catch(()=>null)}; }""", [method, path, body])

async def seed(page):
    email = f"ui{random.randint(1, 10**9)}@test.dev"
    await api(page, 'POST', '/api/auth/register', {'name': 'Adonle Fameye', 'email': email, 'password': 'Password123', 'timezone': 'Africa/Accra'})
    acc = (await api(page, 'POST', '/api/accounts', {'name': 'Exness demo', 'broker': 'Exness', 'account_type': 'demo', 'currency': 'USD', 'starting_balance': 10000, 'started_on': '2026-09-01', 'leverage': 500}))['d']['id']
    inst = {i['symbol']: i for i in (await api(page, 'GET', '/api/instruments'))['d']['instruments']}
    strat = (await api(page, 'GET', '/api/strategies'))['d']['strategies'][0]['id']
    await api(page, 'PUT', '/api/plan', {'instruments': ['EURUSD', 'XAUUSD', 'BTCUSD'], 'sessions': ['london', 'london_ny'], 'risk_per_trade': 1, 'max_trades_per_day': 2, 'max_daily_loss_pct': 2, 'max_weekly_loss_pct': 4, 'max_drawdown_pct': 8, 'max_consecutive_losses': 3,
        'checklist': ['H1 direction is clear', 'M15 pullback into a zone', 'M5 confirmation', 'R:R at least 1:2']})
    rnd = random.Random(4)
    start = datetime(2026, 9, 3, 8, 0, tzinfo=timezone.utc)
    specs = {'EURUSD': (1.08, 0.0020, 0.5), 'XAUUSD': (2650.0, 6.0, 0.15), 'BTCUSD': (90000.0, 600.0, 0.15)}
    for k in range(48):
        sym = ['EURUSD', 'XAUUSD', 'BTCUSD'][k % 3]
        p0, dist, lots = specs[sym]
        d = 'buy' if rnd.random() < 0.6 else 'sell'
        sgn = 1 if d == 'buy' else -1
        entry = round(p0 * (1 + rnd.uniform(-0.02, 0.02)), 5 if sym == 'EURUSD' else 2)
        sl = round(entry - sgn * dist, 5 if sym == 'EURUSD' else 2); tp = round(entry + sgn * 2 * dist, 5 if sym == 'EURUSD' else 2)
        r = rnd.random(); res = 2 if r < 0.4 else (-1 if r < 0.85 else 0)
        exitp = round(entry + sgn * dist * res, 5 if sym == 'EURUSD' else 2)
        contract = float(inst[sym]['contract_size'])
        profit = round((exitp - entry) * sgn * lots * contract, 2)
        op = start + timedelta(days=int(k * 1.9), hours=rnd.randint(0, 8))
        cl = op + timedelta(minutes=rnd.randint(20, 300))
        await api(page, 'POST', '/api/trades', {'account_id': acc, 'instrument_id': inst[sym]['id'], 'strategy_id': strat, 'status': 'closed', 'direction': d, 'lot_size': lots,
            'entry_price': entry, 'stop_loss': sl, 'take_profit': tp, 'exit_price': exitp, 'profit': profit, 'commission': 3.5 if sym == 'EURUSD' else 0, 'swap': -1.2 if rnd.random() < 0.2 else 0,
            'opened_at': op.isoformat(), 'closed_at': cl.isoformat(), 'followed_plan': rnd.random() < 0.75, 'liquidity_sweep': rnd.random() < 0.6, 'order_block': rnd.random() < 0.5, 'm5_confirmation': rnd.random() < 0.7,
            'h1_direction': 'bullish' if d == 'buy' else 'bearish', 'emotions_before': [rnd.choice(['calm', 'patient', 'impatient', 'confident', 'fearful'])], 'emotions_after': [rnd.choice(['calm', 'frustrated', 'disciplined'])],
            'entry_reason': 'H1 bullish structure, M15 pullback into order block after Asian low sweep, M5 BOS.', 'reflection': 'Followed the process.', 'rating': rnd.randint(2, 5)})
    await api(page, 'POST', '/api/trades', {'account_id': acc, 'instrument_id': inst['XAUUSD']['id'], 'strategy_id': strat, 'status': 'open', 'direction': 'buy', 'lot_size': 0.1, 'entry_price': 2655, 'stop_loss': 2648, 'take_profit': 2670,
        'opened_at': (datetime.now(timezone.utc) - timedelta(hours=2)).isoformat(), 'floating_pnl': 35.5})
    await api(page, 'POST', '/api/cash-flows', {'account_id': acc, 'kind': 'deposit', 'amount': 1000, 'flow_date': '2026-10-15'})
    await api(page, 'POST', '/api/analyses', {'symbol': 'XAUUSD', 'analysis_date': '2026-12-05', 'bias': 'bullish', 'timeframe': 'H1', 'key_levels': '2640 demand zone, 2672 previous high', 'invalidation_level': 'H1 close below 2632'})
    await api(page, 'POST', '/api/calendar', {'event_at': '2026-12-05T13:30:00Z', 'currency': 'USD', 'title': 'Non-Farm Payrolls', 'impact': 'high', 'forecast': '180K', 'previous': '150K'})
    # live-calendar sample: sent the way TEMPOFX sends MT5's calendar (local test server only)
    key = (await api(page, 'POST', '/api/link/keys'))['d']['key']
    now = datetime.now(timezone.utc).replace(second=0, microsecond=0)
    items = [{'id': str(9000 + i), 'at': (now + timedelta(hours=h)).isoformat(), 'currency': c, 'title': t, 'impact': imp, 'forecast': f, 'previous': pv, 'actual': a}
             for i, (h, c, t, imp, f, pv, a) in enumerate([(-3, 'USD', 'ISM Services PMI', 'high', '52.1', '51.6', '52.4'), (2, 'USD', 'Core CPI m/m', 'high', '0.3%', '0.2%', None),
               (2, 'USD', 'CPI y/y', 'high', '2.7%', '2.6%', None), (5, 'USD', 'Unemployment Claims', 'medium', '225K', '219K', None), (26, 'EUR', 'ECB Press Conference', 'high', None, None, None),
               (30, 'USD', 'FOMC Statement', 'high', None, None, None), (50, 'USD', 'Non-Farm Employment Change', 'high', '150K', '119K', None)])]
    await page.evaluate("async ([k, b]) => { await fetch('/api/link/news', {method:'POST', headers:{'Content-Type':'application/json','X-AFJ-Link':k}, body: JSON.stringify(b)}); }", [key, {'items': items}])
    return email

async def main():
    errors = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for label, vp, mobile in [('desktop', {'width': 1440, 'height': 900}, False), ('mobile', {'width': 390, 'height': 844}, True)]:
            ctx = await b.new_context(viewport=vp, is_mobile=mobile, has_touch=mobile, device_scale_factor=1 if not mobile else 2)
            page = await ctx.new_page()
            page.on('console', lambda m, l=label: errors.append(f'[{l}] console {m.type}: {m.text}') if m.type in ('error', 'warning') else None)
            page.on('pageerror', lambda e, l=label: errors.append(f'[{l}] pageerror: {e}'))
            await page.goto(BASE + '/')
            await page.wait_for_timeout(600)
            if label == 'desktop':
                await page.screenshot(path=f'{OUT}/{label}-auth.png')
            await seed(page)
            await page.reload()
            await page.wait_for_timeout(800)
            for path in (ONLY or PAGES):
                await page.goto(f'{BASE}/#{path}')
                await page.wait_for_timeout(900)
                await page.screenshot(path=f"{OUT}/{label}-{path.replace('/', '_')}.png", full_page=True)
                overflow = await page.evaluate('document.documentElement.scrollWidth - window.innerWidth')
                if overflow > 2: errors.append(f'[{label}] horizontal overflow {overflow}px on #{path}')
                if path == 'dashboard':
                    await page.click('[data-act=alarmTest]')
                    await page.wait_for_timeout(500)
                    await page.screenshot(path=f"{OUT}/{label}-alarm.png")
                    await page.click('[data-al=dismiss]')
            await ctx.close()
        await b.close()
    print('\n'.join(errors) or 'No console errors or overflow.')

asyncio.run(main())
