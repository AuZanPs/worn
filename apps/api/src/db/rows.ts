import type { Category, EntityKind, Item, Outfit, Wear } from "@worn/shared";

/**
 * Sync rows travel as plain snake_case records: JSON going into json_each on
 * the way in, D1 result rows on the way out. These mappers are the one place
 * that knows both shapes.
 */
type Raw = Record<string, unknown>;

const json = (v: unknown): string[] => (typeof v === "string" ? (JSON.parse(v) as string[]) : []);
const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));
const str = (v: unknown) => (v === null || v === undefined ? null : String(v));

export interface KindSpec<T> {
  table: EntityKind;
  /** Columns besides id, user_id and rev, in insert order. */
  columns: readonly string[];
  toRecord(row: T): Raw;
  fromRow(row: Raw): T;
}

export const itemSpec: KindSpec<Item> = {
  table: "items",
  columns: [
    "created_at", "updated_at", "deleted_at", "name", "brand", "category", "color", "size", "price_minor",
    "currency", "acquired_on", "acquisition", "status", "sold_minor", "seasons", "tags", "notes", "photo_key",
  ],
  toRecord: (i) => ({
    id: i.id,
    created_at: i.createdAt,
    updated_at: i.updatedAt,
    deleted_at: i.deletedAt,
    name: i.name,
    brand: i.brand,
    category: i.category,
    color: i.color,
    size: i.size,
    price_minor: i.priceMinor,
    currency: i.currency,
    acquired_on: i.acquiredOn,
    acquisition: i.acquisition,
    status: i.status,
    sold_minor: i.soldMinor,
    seasons: i.seasons,
    tags: i.tags,
    notes: i.notes,
    photo_key: i.photoKey,
  }),
  fromRow: (r) => ({
    id: String(r.id),
    createdAt: Number(r.created_at),
    updatedAt: Number(r.updated_at),
    deletedAt: num(r.deleted_at),
    name: String(r.name),
    brand: str(r.brand),
    category: r.category as Category,
    color: str(r.color),
    size: str(r.size),
    priceMinor: num(r.price_minor),
    currency: String(r.currency),
    acquiredOn: str(r.acquired_on),
    acquisition: r.acquisition as Item["acquisition"],
    status: r.status as Item["status"],
    soldMinor: num(r.sold_minor),
    seasons: json(r.seasons) as Item["seasons"],
    tags: json(r.tags),
    notes: str(r.notes),
    photoKey: str(r.photo_key),
  }),
};

export const outfitSpec: KindSpec<Outfit> = {
  table: "outfits",
  columns: ["created_at", "updated_at", "deleted_at", "name", "item_ids", "notes"],
  toRecord: (o) => ({
    id: o.id,
    created_at: o.createdAt,
    updated_at: o.updatedAt,
    deleted_at: o.deletedAt,
    name: o.name,
    item_ids: o.itemIds,
    notes: o.notes,
  }),
  fromRow: (r) => ({
    id: String(r.id),
    createdAt: Number(r.created_at),
    updatedAt: Number(r.updated_at),
    deletedAt: num(r.deleted_at),
    name: String(r.name),
    itemIds: json(r.item_ids),
    notes: str(r.notes),
  }),
};

export const wearSpec: KindSpec<Wear> = {
  table: "wears",
  columns: ["created_at", "updated_at", "deleted_at", "date", "item_ids", "outfit_id", "note"],
  toRecord: (w) => ({
    id: w.id,
    created_at: w.createdAt,
    updated_at: w.updatedAt,
    deleted_at: w.deletedAt,
    date: w.date,
    item_ids: w.itemIds,
    outfit_id: w.outfitId,
    note: w.note,
  }),
  fromRow: (r) => ({
    id: String(r.id),
    createdAt: Number(r.created_at),
    updatedAt: Number(r.updated_at),
    deletedAt: num(r.deleted_at),
    date: String(r.date),
    itemIds: json(r.item_ids),
    outfitId: str(r.outfit_id),
    note: str(r.note),
  }),
};

export const SPECS = { items: itemSpec, outfits: outfitSpec, wears: wearSpec } as const;
export type Spec = (typeof SPECS)[EntityKind];
