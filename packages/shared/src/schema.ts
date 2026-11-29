import { z } from "zod";

/** Calendar date in the wearer's local time, e.g. 2026-11-29. */
export const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD");
/** Milliseconds since epoch, set by the device that made the change. */
export const timestamp = z.number().int().nonnegative();
export const uuid = z.string().uuid();

export const CATEGORIES = [
  "outerwear",
  "tailoring",
  "shirts",
  "tops",
  "knitwear",
  "denim",
  "trousers",
  "shorts",
  "footwear",
  "bags",
  "headwear",
  "accessories",
] as const;
export const category = z.enum(CATEGORIES);
export type Category = z.infer<typeof category>;

export const ACQUISITION = ["new", "secondhand", "vintage", "gift", "made"] as const;
export const acquisition = z.enum(ACQUISITION);

export const ITEM_STATUS = ["active", "archived", "sold", "donated"] as const;
export const itemStatus = z.enum(ITEM_STATUS);
export type ItemStatus = z.infer<typeof itemStatus>;

export const SEASONS = ["spring", "summer", "autumn", "winter"] as const;
export const season = z.enum(SEASONS);

/** ISO 4217 code. Prices are stored in minor units (cents, or whole rupiah for IDR). */
export const currency = z.string().length(3).toUpperCase();

const syncFields = {
  id: uuid,
  createdAt: timestamp,
  updatedAt: timestamp,
  /** Soft delete marker so deletions sync. */
  deletedAt: timestamp.nullable(),
};

export const item = z.object({
  ...syncFields,
  name: z.string().trim().min(1).max(120),
  brand: z.string().trim().max(80).nullable(),
  category,
  /** Hex colour such as #1F1F1F, picked from the photo or by hand. */
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).nullable(),
  size: z.string().trim().max(24).nullable(),
  priceMinor: z.number().int().nonnegative().nullable(),
  currency: currency,
  acquiredOn: isoDate.nullable(),
  acquisition: acquisition,
  status: itemStatus,
  /** What it went for, when status is sold. */
  soldMinor: z.number().int().nonnegative().nullable(),
  seasons: z.array(season).max(4),
  tags: z.array(z.string().trim().min(1).max(32)).max(12),
  notes: z.string().max(2000).nullable(),
  /** Object key in cloud storage once the photo is uploaded. */
  photoKey: z.string().max(200).nullable(),
});
export type Item = z.infer<typeof item>;

export const outfit = z.object({
  ...syncFields,
  name: z.string().trim().min(1).max(80),
  itemIds: z.array(uuid).min(1).max(20),
  notes: z.string().max(1000).nullable(),
});
export type Outfit = z.infer<typeof outfit>;

/** One day's fit: the pieces worn on a date. */
export const wear = z.object({
  ...syncFields,
  date: isoDate,
  itemIds: z.array(uuid).min(1).max(20),
  outfitId: uuid.nullable(),
  note: z.string().max(500).nullable(),
});
export type Wear = z.infer<typeof wear>;

export const ENTITY_KINDS = ["items", "outfits", "wears"] as const;
export type EntityKind = (typeof ENTITY_KINDS)[number];

export const changeSet = z.object({
  items: z.array(item).max(500).default([]),
  outfits: z.array(outfit).max(500).default([]),
  wears: z.array(wear).max(500).default([]),
});
export type ChangeSet = z.infer<typeof changeSet>;

export const syncRequest = z.object({
  /** Server revision the client has already seen. 0 on first sync. */
  cursor: z.number().int().nonnegative(),
  changes: changeSet,
});
export type SyncRequest = z.infer<typeof syncRequest>;

export const syncResponse = z.object({
  cursor: z.number().int().nonnegative(),
  changes: changeSet,
  /** True when the server has more rows past this page. Call again with the new cursor. */
  more: z.boolean(),
  /** Ids the server refused because a newer version already exists there. */
  rejected: z.array(uuid),
});
export type SyncResponse = z.infer<typeof syncResponse>;

export const requestCode = z.object({ email: z.string().trim().toLowerCase().email().max(254) });
export const verifyCode = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  code: z.string().regex(/^\d{6}$/),
});

export const session = z.object({
  token: z.string(),
  expiresAt: timestamp,
  user: z.object({ id: z.string(), email: z.string(), pro: z.boolean() }),
});
export type Session = z.infer<typeof session>;

export const me = session.shape.user.extend({
  proSource: z.enum(["none", "app_store", "play_store", "promo"]),
  proExpiresAt: timestamp.nullable(),
});
export type Me = z.infer<typeof me>;

export const registerDevice = z.object({
  expoPushToken: z.string().regex(/^Expo(nent)?PushToken\[.+\]$/),
  platform: z.enum(["ios", "android"]),
  /** Minutes east of UTC, so weekly digests land on Sunday morning local time. */
  utcOffsetMinutes: z.number().int().min(-720).max(840),
  digest: z.boolean().default(true),
});
export type RegisterDevice = z.infer<typeof registerDevice>;

export const apiError = z.object({
  error: z.object({ code: z.string(), message: z.string() }),
});
export type ApiError = z.infer<typeof apiError>;
