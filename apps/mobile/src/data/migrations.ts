/** Each entry upgrades the schema by one version. Never edit a shipped entry; append a new one. */
export const MIGRATIONS: string[] = [
  `
  CREATE TABLE IF NOT EXISTS items (
    id TEXT PRIMARY KEY NOT NULL,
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
    photo_key TEXT,
    local_photo TEXT,
    photo_dirty INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    deleted_at INTEGER
  );
  CREATE INDEX IF NOT EXISTS items_status ON items (status, deleted_at);
  CREATE INDEX IF NOT EXISTS items_category ON items (category);

  CREATE TABLE IF NOT EXISTS outfits (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    item_ids TEXT NOT NULL DEFAULT '[]',
    notes TEXT,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    deleted_at INTEGER
  );

  CREATE TABLE IF NOT EXISTS wears (
    id TEXT PRIMARY KEY NOT NULL,
    date TEXT NOT NULL,
    item_ids TEXT NOT NULL DEFAULT '[]',
    outfit_id TEXT,
    note TEXT,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    deleted_at INTEGER
  );
  CREATE INDEX IF NOT EXISTS wears_date ON wears (date, deleted_at);

  CREATE TABLE IF NOT EXISTS outbox (
    kind TEXT NOT NULL,
    id TEXT NOT NULL,
    queued_at INTEGER NOT NULL,
    PRIMARY KEY (kind, id)
  );

  CREATE TABLE IF NOT EXISTS kv (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
  );
  `,
];

export const SCHEMA_VERSION = MIGRATIONS.length;

/** Migrations still to run for a database at `current`. */
export function pendingMigrations(current: number): { version: number; sql: string }[] {
  return MIGRATIONS.slice(Math.max(0, current)).map((sql, i) => ({ version: current + i + 1, sql }));
}
