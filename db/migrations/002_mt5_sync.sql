-- MT5 automatic sync: private connection keys, and links from imported records back to MT5 tickets.
CREATE TABLE sync_keys (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  account_id   uuid NOT NULL REFERENCES trading_accounts(id) ON DELETE CASCADE,
  key_hash     text NOT NULL UNIQUE,          -- SHA-256 of the key; the key itself is shown once and never stored
  key_hint     text NOT NULL,                 -- last characters, to recognise it
  mt5_login    text,
  mt5_server   text,
  mt5_company  text,
  mt5_currency text,
  mt5_balance  numeric(16,2),
  mt5_equity   numeric(16,2),
  last_sync_at timestamptz,
  last_error   text,
  imported     integer NOT NULL DEFAULT 0,
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX sync_keys_user ON sync_keys(user_id);

ALTER TABLE trades ADD COLUMN source text NOT NULL DEFAULT 'manual' CHECK (source IN ('manual', 'mt5'));
ALTER TABLE trades ADD COLUMN external_id text;
ALTER TABLE trades ADD COLUMN magic bigint;
ALTER TABLE trades ADD COLUMN needs_review boolean NOT NULL DEFAULT false;
CREATE UNIQUE INDEX trades_external ON trades(account_id, external_id) WHERE external_id IS NOT NULL;

ALTER TABLE cash_flows ADD COLUMN external_id text;
CREATE UNIQUE INDEX cash_flows_external ON cash_flows(account_id, external_id) WHERE external_id IS NOT NULL;
