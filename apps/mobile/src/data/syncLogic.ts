import { shouldAccept, type ChangeSet, type EntityKind, type Item, type Outfit, type Wear } from "@worn/shared";
import type { LocalItem } from "./contract";
import type { PhotoMeta } from "./rows";

/** The server takes at most 500 rows per kind; stay well under so a slow link still finishes a round. */
export const PUSH_CHUNK = 200;

export interface OutboxEntry {
  kind: EntityKind;
  id: string;
  queuedAt: number;
}

export interface SentRef {
  kind: EntityKind;
  id: string;
  updatedAt: number;
}

export interface SyncRows {
  items: Map<string, LocalItem | Item>;
  outfits: Map<string, Outfit>;
  wears: Map<string, Wear>;
}

type Versioned = { id: string; updatedAt: number; deletedAt: number | null };

export function toWireItem(item: LocalItem | Item): Item {
  const { localPhotoUri: _local, ...rest } = item as LocalItem;
  return rest;
}

/**
 * Pick the oldest queued rows for one push. Entries whose row no longer
 * exists locally are returned as orphans so the caller can drop them.
 */
export function planPush(
  outbox: OutboxEntry[],
  rows: SyncRows,
  limit = PUSH_CHUNK,
): { changes: ChangeSet; sent: SentRef[]; orphans: OutboxEntry[] } {
  const changes: ChangeSet = { items: [], outfits: [], wears: [] };
  const sent: SentRef[] = [];
  const orphans: OutboxEntry[] = [];
  const ordered = [...outbox].sort((a, b) => a.queuedAt - b.queuedAt);
  for (const entry of ordered) {
    if (sent.length >= limit) break;
    const row = rows[entry.kind].get(entry.id);
    if (!row) {
      orphans.push(entry);
      continue;
    }
    if (entry.kind === "items") changes.items.push(toWireItem(row as Item));
    else if (entry.kind === "outfits") changes.outfits.push(row as Outfit);
    else changes.wears.push(row as Wear);
    sent.push({ kind: entry.kind, id: entry.id, updatedAt: row.updatedAt });
  }
  return { changes, sent, orphans };
}

/**
 * Incoming rows that should overwrite local ones. Rows identical in version
 * to what we already hold (usually our own push echoed back) are skipped so
 * a round trip does not cause a pointless write and re-render.
 */
export function acceptIncoming<T extends Versioned>(incoming: T[], local: Map<string, Versioned>): T[] {
  const latest = new Map<string, T>();
  for (const row of incoming) {
    const prev = latest.get(row.id);
    if (!prev || shouldAccept(prev, row)) latest.set(row.id, row);
  }
  const out: T[] = [];
  for (const row of latest.values()) {
    const existing = local.get(row.id);
    if (existing && existing.updatedAt === row.updatedAt && existing.deletedAt === row.deletedAt) continue;
    if (shouldAccept(existing, row)) out.push(row);
  }
  return out;
}

/**
 * Outbox entries safe to clear after a push: the row has not changed again
 * since it was sent. Rows the server rejected follow the same rule, since the
 * newer server copy arrives with the pull.
 */
export function reconcileOutbox(
  sent: SentRef[],
  currentUpdatedAt: (kind: EntityKind, id: string) => number | undefined,
): { kind: EntityKind; id: string }[] {
  return sent
    .filter((s) => {
      const now = currentUpdatedAt(s.kind, s.id);
      return now === undefined || now === s.updatedAt;
    })
    .map(({ kind, id }) => ({ kind, id }));
}

/**
 * A pulled item keeps our local photo only if it still describes the same
 * cloud object, or if ours is waiting to upload. Otherwise the local copy is
 * stale and the cloud photo takes over.
 */
export function mergePhotoMeta(
  incoming: Item,
  localItem: Item | undefined,
  meta: PhotoMeta | undefined,
): { meta: PhotoMeta; dropLocal: string | null } {
  const current = meta ?? { localPhoto: null, photoDirty: false };
  if (incoming.deletedAt !== null) return { meta: { localPhoto: null, photoDirty: false }, dropLocal: current.localPhoto };
  if (current.photoDirty) return { meta: current, dropLocal: null };
  if (current.localPhoto && incoming.photoKey !== (localItem?.photoKey ?? null)) {
    return { meta: { localPhoto: null, photoDirty: false }, dropLocal: current.localPhoto };
  }
  return { meta: current, dropLocal: null };
}

/** 5s, 10s, 20s... capped at 10 minutes, with up to 20% jitter so phones do not retry in lockstep. */
export function backoffDelay(attempt: number, random: () => number = Math.random): number {
  const base = 5_000 * 2 ** Math.min(10, Math.max(0, attempt));
  return Math.min(600_000, Math.round(base * (1 + random() * 0.2)));
}

export function isEmptyChangeSet(c: ChangeSet): boolean {
  return c.items.length === 0 && c.outfits.length === 0 && c.wears.length === 0;
}
