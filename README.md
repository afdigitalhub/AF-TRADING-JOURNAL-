# AF Trading Journal

**Journal. Analyse. Learn. Improve.** — a professional trading journal and trading academy by Adonle Fameye.

One strategy. Three markets. One goal.

## What it does
- **Trading Journal** — record every trade (EURUSD, XAUUSD, BTCUSD and any instrument you add) with prices, risk, costs, the H1 → M15 → M5 strategy documentation, pre-trade checklist, emotions, reflection and five chart screenshots. Search, filter, edit, delete (with confirmation) and export to CSV.
- **Dashboard, Analytics, Performance** — every figure is calculated from recorded trades only: balance, equity, win/loss/breakeven, win rate, profit factor, expectancy (money and R), average R:R, drawdown, streaks, fees; equity curve, daily/monthly charts, trading calendar, per-instrument analytics and comparison, sessions, weekdays, strategies, setup elements, monthly returns, risk exposure.
- **Realised vs floating** — balance changes only when a trade closes; open trades carry a manually entered floating P/L shown separately as equity.
- **Market Analysis** — manual workspace saved by instrument and date (no live prices, no predictions).
- **Trading Plan** — rules, limits and a pre-trade checklist that appears on every new trade.
- **Risk Management** — live limits from the plan (daily/weekly loss, trades per day, losing streak, drawdown) and ten calculators: position size, pip value, risk %, R:R, stop-loss, take-profit, margin, drawdown, compounding, risk of ruin. Each uses the instrument's own contract specification and shows its formula.
- **Trading Psychology** — emotions vs results, revenge-trading and overtrading checks, discipline, psychology journal and daily/weekly/monthly reviews.
- **Economic Calendar** — your own event calendar with an optional feed integration point (see below).
- **Reports** — daily, weekly, monthly, instrument, strategy, psychology and risk reports on screen, as **PDF** and as **CSV**, saved for later.
- **Trading Academy** — 12 modules, 78 lessons of original material with diagrams, examples, exercises, quizzes (graded on the server), final assessments, PDF certificates with public verification, progress tracking, bookmarks and personal notes.
- **Installable app** (PWA) for phone and laptop; sidebar on desktop, icon rail on tablet, bottom navigation on mobile.

## Stack
- **Frontend:** plain HTML/CSS/JavaScript in `public/` (no build step). Charts and diagrams are drawn in SVG by the app itself.
- **Backend:** Node.js 20+ (`server.js`, `src/`), no framework; one dependency, `pg`.
- **Database:** PostgreSQL on Neon. Migrations in `db/migrations/` run automatically at start-up. Academy content in `content/academy/` is synced into the database at start-up.
- **Hosting:** Render web service (`npm install` → `npm start`), HTTPS by Render, auto-deploy from GitHub.

## Environment variables
| Name | Meaning |
|---|---|
| `DATABASE_URL` | Neon connection string (secret — set on Render only, never in GitHub) |
| `FOUNDER_EMAIL` | The email that becomes the founder account when it registers |
| `ALLOW_SIGNUPS` | `true` (default) or `false` to close new sign-ups |
| `CALENDAR_FEED_URL` | Optional JSON economic-calendar feed: an array of `{ title, country, date, impact, forecast, previous }`. Empty = manual calendar |
| `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` | Optional. Push-notification keys. If empty, the server creates a pair once and keeps it in the database |
| `PORT` | Set by Render |

## Security
- Passwords hashed with scrypt (random salt); sessions are random tokens in HttpOnly, SameSite cookies (Secure on HTTPS); only a SHA-256 of each token is stored.
- Every query is scoped to the signed-in user; other users' trades, screenshots, reports and notes return 404.
- Server-side validation of every field; cross-site requests blocked by an Origin check; rate limits on sign-in, sign-up and heavy endpoints; strict Content-Security-Policy and security headers.
- Screenshot uploads are size-limited and checked by file signature (JPEG/PNG/WebP), stored in the database and served only to their owner.
- No secrets or credentials in the repository. Neon provides point-in-time restore for backups; users can also download a full JSON backup of their own data.

## Structure
```
server.js            HTTP server, auth, sessions, routing, static files
src/db.js            PostgreSQL pool + migrations
src/setup.js         trading accounts, deposits/withdrawals, instruments, strategies
src/trades.js        trades, filters, screenshots, CSV export, dashboard data
src/workspace.js     market analysis, trading plan, notes, calendar, resources, backup
src/reports.js       report builder, PDF and CSV
src/academy.js       academy sync, lessons, quizzes, assessments, certificates
src/pdf.js, csv.js   dependency-free PDF and CSV writers
public/stats.js      statistics shared by browser and server
public/calc.js       trading calculators (instrument-aware)
public/charts.js     SVG charts · public/diagrams.js  academy diagrams
public/core.js       app shell · public/pages-*.js  pages
content/academy/     original course content (m01–m12)
test/run.js          API + calculation tests · test/screens.py  browser test
```

## Tests
`BASE=http://localhost:3000 node test/run.js` — 47 checks: authentication, validation, trade create/edit/delete, derived risk and P/L, balance vs equity, filters, user isolation, screenshots, CSV, every report as PDF/CSV, academy progress, quizzes, assessments, certificates, password change, cross-site blocking and account deletion. Run against a local or test database only.

Trading involves a high risk of loss. Nothing in this app is financial advice, and no strategy guarantees profits.

## Trading schedule, alarms and live news
- **Settings → Schedule & alarms** holds one timetable (sessions, days, reminder times and texts, news alerts, alarm sound, checklist). `public/schedule.js` validates it and works out every alarm, in the browser and on the server.
- **Today's Trading Command Center** (dashboard): session status, countdowns, next high-impact announcement, upcoming news, alarm settings and the preparation checklist.
- **In-app alarms** ring (Web Audio, 6 sounds, volume, snooze, dismiss) while the app is open. **Push notifications** (`src/webpush.js`, VAPID + aes128gcm, no outside libraries) are sent by a background loop in `src/schedule.js`, each alarm once.
- **Economic calendar**: Forex Factory's public weekly feed (refreshed hourly), or MetaTrader 5's own calendar when TEMPOFX sends it (preferred while fresh, it includes actual figures). Nothing is invented.
- **TEMPOFX link**: a private `afl_` key lets TEMPOFX read and edit the same schedule (`/api/link/schedule`) and send MT5's calendar (`/api/link/news`).
- Alarms and news alerts never place, change or close trades.
