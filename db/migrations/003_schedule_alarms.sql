-- Trading schedule, alarms, phone notifications and the live economic calendar.

-- One saved timetable per trader (validated by public/schedule.js). TEMPOFX reads and edits the same row through a link key.
CREATE TABLE trading_schedules (
  user_id    uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  settings   jsonb NOT NULL,
  updated_by text NOT NULL DEFAULT 'journal' CHECK (updated_by IN ('journal', 'tempofx')),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Browser / phone push subscriptions (one per device).
CREATE TABLE push_subscriptions (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  endpoint    text NOT NULL UNIQUE,
  p256dh      text NOT NULL,
  auth        text NOT NULL,
  device      text,
  created_at  timestamptz NOT NULL DEFAULT now(),
  last_ok_at  timestamptz,
  fail_count  int NOT NULL DEFAULT 0
);
CREATE INDEX push_user ON push_subscriptions(user_id);

-- Every alarm the server has pushed, so each one is sent once only.
CREATE TABLE alarm_log (
  user_id   uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  alarm_key text NOT NULL,
  due_at    timestamptz NOT NULL,
  sent_at   timestamptz NOT NULL DEFAULT now(),
  devices   int NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, alarm_key)
);

-- Snoozed alarms waiting to ring again.
CREATE TABLE alarm_snoozes (
  id       uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id  uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title    text NOT NULL,
  body     text,
  due_at   timestamptz NOT NULL,
  sent_at  timestamptz
);
CREATE INDEX snooze_due ON alarm_snoozes(due_at) WHERE sent_at IS NULL;

-- Economic calendar shared by everyone: Forex Factory's public weekly feed, or MT5's own calendar sent by TEMPOFX.
CREATE TABLE news_events (
  id         text PRIMARY KEY,
  source     text NOT NULL CHECK (source IN ('forexfactory', 'mt5')),
  event_at   timestamptz NOT NULL,
  currency   text NOT NULL,
  title      text NOT NULL,
  impact     text NOT NULL CHECK (impact IN ('high', 'medium', 'low', 'holiday')),
  actual     text,
  forecast   text,
  previous   text,
  fetched_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX news_time ON news_events(event_at);

-- Small server settings and status (push keys, last calendar update).
CREATE TABLE app_state (
  key        text PRIMARY KEY,
  value      jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Keys that let TEMPOFX read and edit this trader's schedule (stored hashed; shown once).
CREATE TABLE link_keys (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  key_hash     text NOT NULL UNIQUE,
  key_hint     text NOT NULL,
  label        text NOT NULL DEFAULT 'TEMPOFX',
  created_at   timestamptz NOT NULL DEFAULT now(),
  last_used_at timestamptz
);
