-- AF Trading Journal: core schema. Every user-owned row carries user_id; every query filters by it.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE users (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email         text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  name          text NOT NULL,
  role          text NOT NULL DEFAULT 'trader' CHECK (role IN ('founder', 'trader')),
  status        text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
  timezone      text NOT NULL DEFAULT 'Africa/Accra',
  photo         text,
  bio           text,
  goals         text,
  experience    text,
  be_threshold  numeric(12,2) NOT NULL DEFAULT 0,   -- |net P/L| at or below this counts as breakeven
  created_at    timestamptz NOT NULL DEFAULT now(),
  last_seen_at  timestamptz
);

CREATE TABLE sessions (
  id          text PRIMARY KEY,            -- SHA-256 of the cookie token; the token itself is never stored
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user_agent  text,
  created_at  timestamptz NOT NULL DEFAULT now(),
  expires_at  timestamptz NOT NULL
);
CREATE INDEX sessions_user ON sessions(user_id);

CREATE TABLE activity_log (
  id         bigserial PRIMARY KEY,
  user_id    uuid REFERENCES users(id) ON DELETE CASCADE,
  action     text NOT NULL,
  ip         text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX activity_user ON activity_log(user_id, created_at DESC);

CREATE TABLE error_log (
  id         bigserial PRIMARY KEY,
  path       text,
  message    text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Trading accounts (a broker account the trader journals). Balance is derived: starting balance + cash flows + net closed P/L.
CREATE TABLE trading_accounts (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name             text NOT NULL,
  broker           text,
  account_type     text NOT NULL DEFAULT 'demo' CHECK (account_type IN ('demo', 'live', 'prop')),
  currency         text NOT NULL DEFAULT 'USD',
  starting_balance numeric(16,2) NOT NULL DEFAULT 0,
  started_on       date NOT NULL DEFAULT CURRENT_DATE,
  leverage         integer,
  is_default       boolean NOT NULL DEFAULT false,
  archived         boolean NOT NULL DEFAULT false,
  created_at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX accounts_user ON trading_accounts(user_id);

CREATE TABLE cash_flows (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  account_id uuid NOT NULL REFERENCES trading_accounts(id) ON DELETE CASCADE,
  kind       text NOT NULL CHECK (kind IN ('deposit', 'withdrawal')),
  amount     numeric(16,2) NOT NULL CHECK (amount > 0),
  flow_date  date NOT NULL,
  note       text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX cash_flows_account ON cash_flows(account_id, flow_date);

-- Contract specifications per user, so each trader can match their own broker.
CREATE TABLE instruments (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  symbol         text NOT NULL,
  description    text,
  asset_class    text NOT NULL DEFAULT 'forex' CHECK (asset_class IN ('forex', 'metal', 'crypto', 'index', 'commodity', 'stock', 'other')),
  base_currency  text,
  quote_currency text NOT NULL DEFAULT 'USD',
  contract_size  numeric(20,6) NOT NULL,
  digits         integer NOT NULL,
  tick_size      numeric(20,10) NOT NULL,
  pip_size       numeric(20,10) NOT NULL,
  min_lot        numeric(12,4) NOT NULL DEFAULT 0.01,
  lot_step       numeric(12,4) NOT NULL DEFAULT 0.01,
  max_lot        numeric(12,4) NOT NULL DEFAULT 100,
  margin_leverage integer,            -- broker leverage for this instrument, if it differs from the account
  notes          text,
  is_active      boolean NOT NULL DEFAULT true,
  sort_order     integer NOT NULL DEFAULT 100,
  created_at     timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, symbol)
);

CREATE TABLE strategies (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name        text NOT NULL,
  description text,
  rules       text,
  is_active   boolean NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, name)
);

CREATE TABLE trades (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  account_id       uuid NOT NULL REFERENCES trading_accounts(id) ON DELETE RESTRICT,
  instrument_id    uuid REFERENCES instruments(id) ON DELETE SET NULL,
  symbol           text NOT NULL,
  strategy_id      uuid REFERENCES strategies(id) ON DELETE SET NULL,
  status           text NOT NULL DEFAULT 'closed' CHECK (status IN ('open', 'closed')),
  direction        text NOT NULL CHECK (direction IN ('buy', 'sell')),
  opened_at        timestamptz NOT NULL,
  closed_at        timestamptz,
  lot_size         numeric(12,4) NOT NULL CHECK (lot_size > 0),
  entry_price      numeric(20,8) NOT NULL CHECK (entry_price > 0),
  stop_loss        numeric(20,8),
  take_profit      numeric(20,8),
  exit_price       numeric(20,8),
  balance_before   numeric(16,2),
  balance_after    numeric(16,2),
  risk_percent     numeric(8,4),
  risk_amount      numeric(16,2),
  profit           numeric(16,2),       -- realised gross P/L from price movement (as the platform's Profit column)
  commission       numeric(16,2) NOT NULL DEFAULT 0 CHECK (commission >= 0),  -- cost, entered as a positive number
  swap             numeric(16,2) NOT NULL DEFAULT 0,  -- signed: negative is a charge, positive a credit
  net_pnl          numeric(16,2) GENERATED ALWAYS AS (COALESCE(profit, 0) - commission + swap) STORED,
  floating_pnl     numeric(16,2),       -- open trades only, entered by hand; never counted as realised
  session          text CHECK (session IN ('asian', 'london', 'newyork', 'london_ny', 'off')),
  timeframe        text,
  outcome          text CHECK (outcome IN ('win', 'loss', 'breakeven')),
  h1_direction     text CHECK (h1_direction IN ('bullish', 'bearish', 'ranging')),
  h1_structure     text,
  m15_setup        text,
  liquidity_sweep  boolean NOT NULL DEFAULT false,
  pullback         boolean NOT NULL DEFAULT false,
  order_block      boolean NOT NULL DEFAULT false,
  fair_value_gap   boolean NOT NULL DEFAULT false,
  m5_confirmation  boolean NOT NULL DEFAULT false,
  candle_confirmation text,
  entry_reason     text,
  exit_reason      text,
  followed_plan    boolean,
  emotions_before  text[] NOT NULL DEFAULT '{}',
  emotions_after   text[] NOT NULL DEFAULT '{}',
  reflection       text,
  rating           smallint CHECK (rating BETWEEN 1 AND 5),
  checklist        jsonb,
  tags             text[] NOT NULL DEFAULT '{}',
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  CHECK (status = 'open' OR (closed_at IS NOT NULL AND exit_price IS NOT NULL AND profit IS NOT NULL)),
  CHECK (closed_at IS NULL OR closed_at >= opened_at)
);
CREATE INDEX trades_user_closed ON trades(user_id, closed_at DESC);
CREATE INDEX trades_user_opened ON trades(user_id, opened_at DESC);
CREATE INDEX trades_account ON trades(account_id);

CREATE TABLE trade_screenshots (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  trade_id   uuid NOT NULL REFERENCES trades(id) ON DELETE CASCADE,
  kind       text NOT NULL CHECK (kind IN ('h1', 'm15', 'm5', 'entry', 'exit')),
  mime       text NOT NULL CHECK (mime IN ('image/jpeg', 'image/png', 'image/webp')),
  bytes      integer NOT NULL,
  data       bytea NOT NULL,
  caption    text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (trade_id, kind)
);

CREATE TABLE market_analyses (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id            uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  symbol             text NOT NULL,
  analysis_date      date NOT NULL,
  timeframe          text,
  bias               text CHECK (bias IN ('bullish', 'bearish', 'neutral')),
  htf_structure      text,
  important_levels   text,
  support_resistance text,
  liquidity_areas    text,
  key_levels         text,
  news_notes         text,
  bullish_scenario   text,
  bearish_scenario   text,
  invalidation_level text,
  observations       text,
  review             text,     -- written after the session: what actually happened
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX analyses_user ON market_analyses(user_id, analysis_date DESC);

CREATE TABLE trading_plans (
  user_id              uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  instruments          text[] NOT NULL DEFAULT '{}',
  sessions             text[] NOT NULL DEFAULT '{}',
  strategy             text,
  entry_conditions     text,
  stop_rules           text,
  target_rules         text,
  risk_per_trade       numeric(6,3),
  max_trades_per_day   integer,
  max_daily_loss_pct   numeric(6,3),
  max_weekly_loss_pct  numeric(6,3),
  max_drawdown_pct     numeric(6,3),
  max_consecutive_losses integer,
  revenge_rules        text,
  overtrading_rules    text,
  other_rules          text,
  checklist            jsonb NOT NULL DEFAULT '[]',
  reviewed_at          timestamptz,
  updated_at           timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE journal_notes (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  note_date  date NOT NULL,
  kind       text NOT NULL CHECK (kind IN ('daily', 'weekly', 'monthly', 'psychology', 'lesson', 'general')),
  title      text,
  body       text NOT NULL,
  mood       text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX notes_user ON journal_notes(user_id, note_date DESC);

CREATE TABLE calendar_events (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_at   timestamptz NOT NULL,
  currency   text NOT NULL,
  title      text NOT NULL,
  impact     text NOT NULL DEFAULT 'medium' CHECK (impact IN ('low', 'medium', 'high')),
  forecast   text,
  previous   text,
  actual     text,
  notes      text,
  source     text NOT NULL DEFAULT 'manual',
  external_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, source, external_id)
);
CREATE INDEX calendar_user ON calendar_events(user_id, event_at);

CREATE TABLE resources (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title      text NOT NULL,
  url        text,
  category   text,
  notes      text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE reports (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind        text NOT NULL,
  title       text NOT NULL,
  params      jsonb NOT NULL DEFAULT '{}',
  summary     jsonb NOT NULL DEFAULT '{}',
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX reports_user ON reports(user_id, created_at DESC);

-- Academy: content is kept in the repository and synced into these tables at start-up.
CREATE TABLE academy_courses (
  id          text PRIMARY KEY,
  title       text NOT NULL,
  description text,
  sort_order  integer NOT NULL
);
CREATE TABLE academy_modules (
  id          text PRIMARY KEY,
  course_id   text NOT NULL REFERENCES academy_courses(id) ON DELETE CASCADE,
  number      integer NOT NULL,
  title       text NOT NULL,
  summary     text,
  sort_order  integer NOT NULL
);
CREATE TABLE academy_lessons (
  id          text PRIMARY KEY,
  module_id   text NOT NULL REFERENCES academy_modules(id) ON DELETE CASCADE,
  title       text NOT NULL,
  objectives  jsonb NOT NULL DEFAULT '[]',
  content     jsonb NOT NULL,
  minutes     integer NOT NULL DEFAULT 10,
  sort_order  integer NOT NULL
);
CREATE TABLE quiz_questions (
  id          text PRIMARY KEY,
  lesson_id   text REFERENCES academy_lessons(id) ON DELETE CASCADE,
  module_id   text NOT NULL REFERENCES academy_modules(id) ON DELETE CASCADE,
  question    text NOT NULL,
  options     jsonb NOT NULL,
  answer      integer NOT NULL,
  explanation text NOT NULL,
  sort_order  integer NOT NULL
);
CREATE TABLE academy_meta (
  key   text PRIMARY KEY,
  value text NOT NULL
);

CREATE TABLE lesson_progress (
  user_id      uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id    text NOT NULL,
  completed_at timestamptz,
  bookmarked   boolean NOT NULL DEFAULT false,
  notes        text,
  updated_at   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, lesson_id)
);

CREATE TABLE quiz_attempts (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  scope       text NOT NULL CHECK (scope IN ('lesson', 'module')),
  ref_id      text NOT NULL,
  score       integer NOT NULL,
  total       integer NOT NULL,
  passed      boolean NOT NULL,
  answers     jsonb NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX quiz_attempts_user ON quiz_attempts(user_id, scope, ref_id);

CREATE TABLE certificates (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  scope      text NOT NULL CHECK (scope IN ('module', 'academy')),
  ref_id     text NOT NULL,
  title      text NOT NULL,
  code       text NOT NULL UNIQUE,
  score_pct  integer,
  issued_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, scope, ref_id)
);
