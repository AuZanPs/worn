import { type ChangeSet, ENTITY_KINDS, type EntityKind, shouldAccept, type SyncResponse } from "@worn/shared";
import { type KindSpec, SPECS } from "./rows";

export const PAGE_SIZE = 500;
/** Keep each json_each payload well under D1's per-value limit. */
const CHUNK_BYTES = 256 * 1024;

interface SyncRow {
  id: string;
  updatedAt: number;
  deletedAt: number | null;
}

interface Existing {
  id: string;
  user_id: string;
  updated_at: number;
  deleted_at: number | null;
}

interface Accepted {
  kind: EntityKind;
  record: Record<string, unknown>;
}

const q = (name: string) => `"${name}"`;

/** Several copies of one id in a push: the newest edit is the one that counts. */
function dedupe<T extends SyncRow>(rows: T[]): T[] {
  const byId = new Map<string, T>();
  for (const row of rows) {
    const seen = byId.get(row.id);
    if (!seen || row.updatedAt >= seen.updatedAt) byId.set(row.id, row);
  }
  return [...byId.values()];
}

function chunkJson(records: Record<string, unknown>[]): string[] {
  const chunks: string[] = [];
  let current: string[] = [];
  let size = 2;
  for (const r of records) {
    const s = JSON.stringify(r);
    if (current.length > 0 && size + s.length + 1 > CHUNK_BYTES) {
      chunks.push(`[${current.join(",")}]`);
      current = [];
      size = 2;
    }
    current.push(s);
    size += s.length + 1;
  }
  if (current.length > 0) chunks.push(`[${current.join(",")}]`);
  return chunks;
}

/**
 * Insert-or-update every row in one statement via json_each. The WHERE on the
 * conflict branch repeats shouldAccept in SQL and pins the row to its owner,
 * so even a write racing this one cannot be overwritten by a stale copy or by
 * another account that guessed the id.
 */
function upsertSql(spec: KindSpec<unknown>): string {
  const t = spec.table;
  const cols = spec.columns;
  const extract = (c: string) => `json_extract(value, '$.${c}')`;
  return [
    `INSERT INTO ${t} (id, user_id, rev, ${cols.map(q).join(", ")})`,
    `SELECT ${extract("id")}, ?1, (SELECT rev FROM user_rev WHERE user_id = ?1) - ${extract("offset")}, ${cols.map(extract).join(", ")}`,
    "FROM json_each(?2) WHERE true",
    `ON CONFLICT(id) DO UPDATE SET rev = excluded.rev, ${cols.map((c) => `${q(c)} = excluded.${q(c)}`).join(", ")}`,
    `WHERE ${t}.user_id = excluded.user_id`,
    `AND (${t}.deleted_at IS NULL OR excluded.deleted_at IS NOT NULL)`,
    `AND excluded.updated_at >= ${t}.updated_at`,
  ].join("\n");
}

const UPSERTS = Object.fromEntries(
  ENTITY_KINDS.map((k) => [k, upsertSql(SPECS[k] as KindSpec<unknown>)]),
) as Record<EntityKind, string>;

const COUNTER = "(SELECT rev FROM user_rev WHERE user_id = ?1)";

export interface SyncResult extends SyncResponse {
  accepted: number;
}

export async function sync(db: D1Database, userId: string, cursor: number, changes: ChangeSet): Promise<SyncResult> {
  const photoPrefix = `u/${userId}/`;
  const incoming: Record<EntityKind, SyncRow[]> = {
    items: dedupe(changes.items).map((i) =>
      // A photo key can only point inside this user's own folder.
      i.photoKey && !i.photoKey.startsWith(photoPrefix) ? { ...i, photoKey: null } : i,
    ),
    outfits: dedupe(changes.outfits),
    wears: dedupe(changes.wears),
  };

  // 1. What the server already holds for these ids, whoever owns them.
  const kindsWithRows = ENTITY_KINDS.filter((k) => incoming[k].length > 0);
  const existing = new Map<string, Existing>();
  if (kindsWithRows.length > 0) {
    const lookups = await db.batch<Existing>(
      kindsWithRows.map((k) =>
        db
          .prepare(`SELECT id, user_id, updated_at, deleted_at FROM ${k} WHERE id IN (SELECT value FROM json_each(?1))`)
          .bind(JSON.stringify(incoming[k].map((r) => r.id))),
      ),
    );
    lookups.forEach((res, i) => {
      for (const row of res.results) existing.set(`${kindsWithRows[i]}:${row.id}`, row);
    });
  }

  // 2. Decide each row.
  const accepted: Accepted[] = [];
  const rejected: string[] = [];
  const rejectedOwn: Record<EntityKind, string[]> = { items: [], outfits: [], wears: [] };
  for (const kind of ENTITY_KINDS) {
    const spec = SPECS[kind] as KindSpec<SyncRow>;
    for (const row of incoming[kind]) {
      const current = existing.get(`${kind}:${row.id}`);
      if (current && current.user_id !== userId) {
        rejected.push(row.id);
        continue;
      }
      const prior = current ? { updatedAt: current.updated_at, deletedAt: current.deleted_at } : undefined;
      if (!shouldAccept(prior, row)) {
        rejected.push(row.id);
        rejectedOwn[kind].push(row.id);
        continue;
      }
      accepted.push({ kind, record: spec.toRecord(row) });
    }
  }

  // 3. Write. The counter bump and every row go in one batch, which D1 runs
  //    as a single transaction, so revisions are allocated and committed
  //    together and a reader can never see rev N+1 before rev N exists.
  const pushedRev = new Map<string, number>();
  if (accepted.length > 0) {
    const n = accepted.length;
    accepted.forEach((a, i) => {
      a.record.offset = n - 1 - i;
    });
    const statements: D1PreparedStatement[] = [
      db
        .prepare(
          "INSERT INTO user_rev (user_id, rev) VALUES (?1, ?2) ON CONFLICT(user_id) DO UPDATE SET rev = user_rev.rev + excluded.rev",
        )
        .bind(userId, n),
    ];
    for (const kind of ENTITY_KINDS) {
      const records = accepted.filter((a) => a.kind === kind).map((a) => a.record);
      for (const chunk of chunkJson(records)) statements.push(db.prepare(UPSERTS[kind]).bind(userId, chunk));
    }
    statements.push(db.prepare(`SELECT rev FROM user_rev WHERE user_id = ?1`).bind(userId));
    const results = await db.batch<{ rev: number }>(statements);
    const top = Number(results.at(-1)?.results[0]?.rev ?? 0);
    for (const a of accepted) pushedRev.set(`${a.kind}:${a.record.id}`, top - Number(a.record.offset));
  }

  // 4. Read everything past the client's cursor, capped at the counter as it
  //    stands inside the same transaction.
  const pull = await db.batch<Record<string, unknown>>([
    db.prepare(`SELECT coalesce(${COUNTER}, 0) AS rev`).bind(userId),
    ...ENTITY_KINDS.map((k) =>
      db
        .prepare(
          `SELECT * FROM ${k} WHERE user_id = ?1 AND rev > ?2 AND rev <= coalesce(${COUNTER}, 0) ORDER BY rev LIMIT ?3`,
        )
        .bind(userId, cursor, PAGE_SIZE + 1),
    ),
  ]);
  const counter = Number(pull[0].results[0]?.rev ?? 0);
  const pages = ENTITY_KINDS.map((kind, i) => ({ kind, rows: pull[i + 1].results }));

  // A kind with more than a page left decides how far this response can move
  // the cursor. Rows of other kinds past that point wait for the next call.
  const full = pages.filter((p) => p.rows.length > PAGE_SIZE);
  const more = full.length > 0;
  const nextCursor = more ? Math.min(...full.map((p) => Number(p.rows[PAGE_SIZE - 1].rev))) : counter;

  const out: ChangeSet = { items: [], outfits: [], wears: [] };
  const sent = new Set<string>();
  for (const { kind, rows } of pages) {
    const spec = SPECS[kind] as KindSpec<unknown>;
    for (const row of rows) {
      const rev = Number(row.rev);
      if (rev > nextCursor) break;
      // The client already has what it just pushed, at exactly this revision.
      if (pushedRev.get(`${kind}:${row.id}`) === rev) continue;
      (out[kind] as unknown[]).push(spec.fromRow(row));
      sent.add(`${kind}:${row.id}`);
    }
  }

  // 5. For rows refused as stale, send the winning copy back so the client
  //    converges even if it had already seen that revision.
  const staleKinds = ENTITY_KINDS.filter((k) => rejectedOwn[k].length > 0);
  if (staleKinds.length > 0) {
    const winners = await db.batch<Record<string, unknown>>(
      staleKinds.map((k) =>
        db
          .prepare(`SELECT * FROM ${k} WHERE user_id = ?1 AND id IN (SELECT value FROM json_each(?2))`)
          .bind(userId, JSON.stringify(rejectedOwn[k])),
      ),
    );
    winners.forEach((res, i) => {
      const kind = staleKinds[i];
      const spec = SPECS[kind] as KindSpec<unknown>;
      for (const row of res.results) {
        if (!sent.has(`${kind}:${row.id}`)) (out[kind] as unknown[]).push(spec.fromRow(row));
      }
    });
  }

  return { cursor: nextCursor, changes: out, more, rejected, accepted: accepted.length };
}
