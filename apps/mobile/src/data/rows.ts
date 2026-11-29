import type { EntityKind, Item, Outfit, Wear } from "@worn/shared";

/** SQLite rows. Arrays are stored as JSON text, booleans as 0/1. */
export interface ItemRow {
  id: string;
  name: string;
  brand: string | null;
  category: string;
  color: string | null;
  size: string | null;
  price_minor: number | null;
  currency: string;
  acquired_on: string | null;
  acquisition: string;
  status: string;
  sold_minor: number | null;
  seasons: string;
  tags: string;
  notes: string | null;
  photo_key: string | null;
  /** File name inside documents/photos, never an absolute path: the sandbox path moves between installs. */
  local_photo: string | null;
  /** 1 when the local photo has not been uploaded since it last changed. */
  photo_dirty: number;
  created_at: number;
  updated_at: number;
  deleted_at: number | null;
}

export interface OutfitRow {
  id: string;
  name: string;
  item_ids: string;
  notes: string | null;
  created_at: number;
  updated_at: number;
  deleted_at: number | null;
}

export interface WearRow {
  id: string;
  date: string;
  item_ids: string;
  outfit_id: string | null;
  note: string | null;
  created_at: number;
  updated_at: number;
  deleted_at: number | null;
}

export interface OutboxRow {
  kind: EntityKind;
  id: string;
  queued_at: number;
}

export interface PhotoMeta {
  localPhoto: string | null;
  photoDirty: boolean;
}

function parseArray(text: string | null | undefined): string[] {
  if (!text) return [];
  try {
    const value: unknown = JSON.parse(text);
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

export function rowToItem(row: ItemRow): Item {
  return {
    id: row.id,
    name: row.name,
    brand: row.brand,
    category: row.category as Item["category"],
    color: row.color,
    size: row.size,
    priceMinor: row.price_minor,
    currency: row.currency,
    acquiredOn: row.acquired_on,
    acquisition: row.acquisition as Item["acquisition"],
    status: row.status as Item["status"],
    soldMinor: row.sold_minor,
    seasons: parseArray(row.seasons) as Item["seasons"],
    tags: parseArray(row.tags),
    notes: row.notes,
    photoKey: row.photo_key,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  };
}

export function itemToRow(item: Item, meta: PhotoMeta): ItemRow {
  return {
    id: item.id,
    name: item.name,
    brand: item.brand,
    category: item.category,
    color: item.color,
    size: item.size,
    price_minor: item.priceMinor,
    currency: item.currency,
    acquired_on: item.acquiredOn,
    acquisition: item.acquisition,
    status: item.status,
    sold_minor: item.soldMinor,
    seasons: JSON.stringify(item.seasons),
    tags: JSON.stringify(item.tags),
    notes: item.notes,
    photo_key: item.photoKey,
    local_photo: meta.localPhoto,
    photo_dirty: meta.photoDirty ? 1 : 0,
    created_at: item.createdAt,
    updated_at: item.updatedAt,
    deleted_at: item.deletedAt,
  };
}

export function rowToOutfit(row: OutfitRow): Outfit {
  return {
    id: row.id,
    name: row.name,
    itemIds: parseArray(row.item_ids),
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  };
}

export function outfitToRow(outfit: Outfit): OutfitRow {
  return {
    id: outfit.id,
    name: outfit.name,
    item_ids: JSON.stringify(outfit.itemIds),
    notes: outfit.notes,
    created_at: outfit.createdAt,
    updated_at: outfit.updatedAt,
    deleted_at: outfit.deletedAt,
  };
}

export function rowToWear(row: WearRow): Wear {
  return {
    id: row.id,
    date: row.date,
    itemIds: parseArray(row.item_ids),
    outfitId: row.outfit_id,
    note: row.note,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  };
}

export function wearToRow(wear: Wear): WearRow {
  return {
    id: wear.id,
    date: wear.date,
    item_ids: JSON.stringify(wear.itemIds),
    outfit_id: wear.outfitId,
    note: wear.note,
    created_at: wear.createdAt,
    updated_at: wear.updatedAt,
    deleted_at: wear.deletedAt,
  };
}
