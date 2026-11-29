-- Worn: initial schema.

CREATE TABLE users (
  id TEXT PRIMARY KEY NOT NULL,
  email TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  pro INTEGER NOT NULL DEFAULT 0,
  pro_source TEXT NOT NULL DEFAULT 'none',
  pro_expires_at INTEGER,
  -- event_timestamp_ms of the last RevenueCat event applied, so late deliveries cannot undo newer ones.
  pro_event_at INTEGER,
  revenuecat_app_user_id TEXT
);
CREATE UNIQUE INDEX users_email_unique ON users (email);

-- One live code per address. Asking again replaces it.
CREATE TABLE login_codes (
  email TEXT PRIMARY KEY NOT NULL,
  code_hash TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX login_codes_expires ON login_codes (expires_at);

CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL,
  user_agent TEXT
);
CREATE INDEX sessions_user ON sessions (user_id);
CREATE INDEX sessions_expires ON sessions (expires_at);

-- Per-user revision counter. Every accepted write takes the next number.
CREATE TABLE user_rev (
  user_id TEXT PRIMARY KEY NOT NULL,
  rev INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE items (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  rev INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER,
  name TEXT NOT NULL,
  brand TEXT,
  category TEXT NOT NULL,
  color TEXT,
  size TEXT,
  price_minor INTEGER,
  currency TEXT NOT NULL,
  acquired_on TEXT,
  acquisition TEXT NOT NULL,
  status TEXT NOT NULL,
  sold_minor INTEGER,
  seasons TEXT NOT NULL DEFAULT '[]',
  tags TEXT NOT NULL DEFAULT '[]',
  notes TEXT,
  photo_key TEXT
);
CREATE INDEX items_user_rev ON items (user_id, rev);

CREATE TABLE outfits (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  rev INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER,
  name TEXT NOT NULL,
  item_ids TEXT NOT NULL DEFAULT '[]',
  notes TEXT
);
CREATE INDEX outfits_user_rev ON outfits (user_id, rev);

CREATE TABLE wears (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  rev INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER,
  date TEXT NOT NULL,
  item_ids TEXT NOT NULL DEFAULT '[]',
  outfit_id TEXT,
  note TEXT
);
CREATE INDEX wears_user_rev ON wears (user_id, rev);
CREATE INDEX wears_user_date ON wears (user_id, date);

CREATE TABLE devices (
  token TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  platform TEXT NOT NULL,
  utc_offset_minutes INTEGER NOT NULL DEFAULT 0,
  digest INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  last_seen INTEGER NOT NULL
);
CREATE INDEX devices_user ON devices (user_id);

CREATE TABLE photos (
  key TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  item_id TEXT NOT NULL,
  bytes INTEGER NOT NULL,
  content_type TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX photos_user_item ON photos (user_id, item_id);

CREATE TABLE webhook_events (
  id TEXT PRIMARY KEY NOT NULL,
  type TEXT NOT NULL,
  received_at INTEGER NOT NULL
);
CREATE INDEX webhook_events_received ON webhook_events (received_at);
