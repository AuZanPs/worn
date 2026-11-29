import type { EntityKind, Item, Outfit, Wear } from "@worn/shared";
import * as SQLite from "expo-sqlite";
import { pendingMigrations } from "./migrations";
import {
  itemToRow,
  outfitToRow,
  wearToRow,
  type ItemRow,
  type OutboxRow,
  type OutfitRow,
  type PhotoMeta,
  type WearRow,
} from "./rows";

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

/**
 * All writes go through this chain. A plain BEGIN/COMMIT on the shared
 * connection is enough once nothing else can interleave a write, and it
 * avoids opening a second connection per transaction.
 */
let chain: Promise<unknown> = Promise.resolve();
function serial<T>(task: () => Promise<T>): Promise<T> {
  const run = chain.then(task, task);
  chain = run.catch(() => undefined);
  return run;
}

async function transaction(task: (db: SQLite.SQLiteDatabase) => Promise<void>): Promise<void> {
  const db = await getDb();
  await serial(() => db.withTransactionAsync(() => task(db)));
}

async function open(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync("worn.db");
  await db.execAsync("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = OFF;");
  const row = await db.getFirstAsync<{ user_version: number }>("PRAGMA user_version");
  const current = row?.user_version ?? 0;
  for (const m of pendingMigrations(current)) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(m.sql);
      // PRAGMA does not take bound parameters; the version is our own integer.
      await db.execAsync(`PRAGMA user_version = ${m.version}`);
    });
  }
  return db;
}

export function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = open().catch((e) => {
      dbPromise = null;
      throw e;
    });
  }
  return dbPromise;
}

export async function loadAll() {
  const db = await getDb();
  const [items, outfits, wears, outbox, kv] = await Promise.all([
    db.getAllAsync<ItemRow>("SELECT * FROM items"),
    db.getAllAsync<OutfitRow>("SELECT * FROM outfits"),
    db.getAllAsync<WearRow>("SELECT * FROM wears"),
    db.getAllAsync<OutboxRow>("SELECT * FROM outbox"),
    db.getAllAsync<{ key: string; value: string }>("SELECT key, value FROM kv"),
  ]);
  return { items, outfits, wears, outbox, kv: new Map(kv.map((r) => [r.key, r.value])) };
}

const ITEM_COLUMNS = [
  "id", "name", "brand", "category", "color", "size", "price_minor", "currency", "acquired_on", "acquisition",
  "status", "sold_minor", "seasons", "tags", "notes", "photo_key", "local_photo", "photo_dirty",
  "created_at", "updated_at", "deleted_at",
] as const satisfies readonly (keyof ItemRow)[];
const OUTFIT_COLUMNS = ["id", "name", "item_ids", "notes", "created_at", "updated_at", "deleted_at"] as const satisfies readonly (keyof OutfitRow)[];
const WEAR_COLUMNS = ["id", "date", "item_ids", "outfit_id", "note", "created_at", "updated_at", "deleted_at"] as const satisfies readonly (keyof WearRow)[];

const upsertSql = (table: string, cols: readonly string[]) =>
  `INSERT OR REPLACE INTO ${table} (${cols.join(", ")}) VALUES (${cols.map(() => "?").join(", ")})`;

const ITEM_SQL = upsertSql("items", ITEM_COLUMNS);
const OUTFIT_SQL = upsertSql("outfits", OUTFIT_COLUMNS);
const WEAR_SQL = upsertSql("wears", WEAR_COLUMNS);

export interface WriteBatch {
  items?: { item: Item; meta: PhotoMeta }[];
  outfits?: Outfit[];
  wears?: Wear[];
  /** Rows to queue for the next push. Remote rows never queue. */
  enqueue?: { kind: EntityKind; id: string }[];
  dequeue?: { kind: EntityKind; id: string }[];
  kv?: [string, string | null][];
}

/** One transaction per logical write, so a crash never leaves a fit half saved. */
export async function writeBatch(batch: WriteBatch): Promise<void> {
  const now = Date.now();
  await transaction(async (tx) => {
    if (batch.items?.length) {
      const stmt = await tx.prepareAsync(ITEM_SQL);
      try {
        for (const { item, meta } of batch.items) {
          const row = itemToRow(item, meta);
          await stmt.executeAsync(ITEM_COLUMNS.map((c) => row[c]));
        }
      } finally {
        await stmt.finalizeAsync();
      }
    }
    if (batch.outfits?.length) {
      const stmt = await tx.prepareAsync(OUTFIT_SQL);
      try {
        for (const o of batch.outfits) {
          const row = outfitToRow(o);
          await stmt.executeAsync(OUTFIT_COLUMNS.map((c) => row[c]));
        }
      } finally {
        await stmt.finalizeAsync();
      }
    }
    if (batch.wears?.length) {
      const stmt = await tx.prepareAsync(WEAR_SQL);
      try {
        for (const w of batch.wears) {
          const row = wearToRow(w);
          await stmt.executeAsync(WEAR_COLUMNS.map((c) => row[c]));
        }
      } finally {
        await stmt.finalizeAsync();
      }
    }
    if (batch.enqueue?.length) {
      const stmt = await tx.prepareAsync("INSERT OR REPLACE INTO outbox (kind, id, queued_at) VALUES (?, ?, ?)");
      try {
        for (const e of batch.enqueue) await stmt.executeAsync([e.kind, e.id, now]);
      } finally {
        await stmt.finalizeAsync();
      }
    }
    if (batch.dequeue?.length) {
      const stmt = await tx.prepareAsync("DELETE FROM outbox WHERE kind = ? AND id = ?");
      try {
        for (const e of batch.dequeue) await stmt.executeAsync([e.kind, e.id]);
      } finally {
        await stmt.finalizeAsync();
      }
    }
    for (const [key, value] of batch.kv ?? []) {
      if (value === null) await tx.runAsync("DELETE FROM kv WHERE key = ?", [key]);
      else await tx.runAsync("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)", [key, value]);
    }
  });
}

export async function readOutbox(): Promise<OutboxRow[]> {
  const db = await getDb();
  return db.getAllAsync<OutboxRow>("SELECT kind, id, queued_at FROM outbox ORDER BY queued_at");
}

export async function countOutbox(): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ n: number }>("SELECT COUNT(*) AS n FROM outbox");
  return row?.n ?? 0;
}

export async function getKv(key: string): Promise<string | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>("SELECT value FROM kv WHERE key = ?", [key]);
  return row?.value ?? null;
}

export async function setKv(key: string, value: string | null): Promise<void> {
  await writeBatch({ kv: [[key, value]] });
}

/** Queue every row for push, e.g. when a different account signs in on this phone. */
export async function enqueueEverything(): Promise<void> {
  const now = Date.now();
  await transaction(async (tx) => {
    await tx.runAsync("DELETE FROM outbox");
    for (const table of ["items", "outfits", "wears"] as const) {
      await tx.runAsync(`INSERT INTO outbox (kind, id, queued_at) SELECT '${table}', id, ? FROM ${table}`, [now]);
    }
  });
}

export async function wipe(): Promise<void> {
  await transaction(async (tx) => {
    await tx.execAsync("DELETE FROM items; DELETE FROM outfits; DELETE FROM wears; DELETE FROM outbox; DELETE FROM kv;");
  });
}
