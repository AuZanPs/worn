import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

/** Kept in step with migrations/. Timestamps are epoch milliseconds. */

export const users = sqliteTable(
  "users",
  {
    id: text("id").primaryKey(),
    email: text("email").notNull(),
    createdAt: integer("created_at").notNull(),
    pro: integer("pro", { mode: "boolean" }).notNull().default(false),
    proSource: text("pro_source", { enum: ["none", "app_store", "play_store", "promo"] })
      .notNull()
      .default("none"),
    proExpiresAt: integer("pro_expires_at"),
    proEventAt: integer("pro_event_at"),
    revenuecatAppUserId: text("revenuecat_app_user_id"),
  },
  (t) => [uniqueIndex("users_email_unique").on(t.email)],
);

export const loginCodes = sqliteTable(
  "login_codes",
  {
    email: text("email").primaryKey(),
    codeHash: text("code_hash").notNull(),
    expiresAt: integer("expires_at").notNull(),
    attempts: integer("attempts").notNull().default(0),
  },
  (t) => [index("login_codes_expires").on(t.expiresAt)],
);

export const sessions = sqliteTable(
  "sessions",
  {
    tokenHash: text("token_hash").primaryKey(),
    userId: text("user_id").notNull(),
    createdAt: integer("created_at").notNull(),
    expiresAt: integer("expires_at").notNull(),
    lastSeenAt: integer("last_seen_at").notNull(),
    userAgent: text("user_agent"),
  },
  (t) => [index("sessions_user").on(t.userId), index("sessions_expires").on(t.expiresAt)],
);

export const userRev = sqliteTable("user_rev", {
  userId: text("user_id").primaryKey(),
  rev: integer("rev").notNull().default(0),
});

const syncColumns = {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  rev: integer("rev").notNull(),
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
  deletedAt: integer("deleted_at"),
};

export const items = sqliteTable(
  "items",
  {
    ...syncColumns,
    name: text("name").notNull(),
    brand: text("brand"),
    category: text("category").notNull(),
    color: text("color"),
    size: text("size"),
    priceMinor: integer("price_minor"),
    currency: text("currency").notNull(),
    acquiredOn: text("acquired_on"),
    acquisition: text("acquisition").notNull(),
    status: text("status").notNull(),
    soldMinor: integer("sold_minor"),
    seasons: text("seasons", { mode: "json" }).$type<string[]>().notNull().default([]),
    tags: text("tags", { mode: "json" }).$type<string[]>().notNull().default([]),
    notes: text("notes"),
    photoKey: text("photo_key"),
  },
  (t) => [index("items_user_rev").on(t.userId, t.rev)],
);

export const outfits = sqliteTable(
  "outfits",
  {
    ...syncColumns,
    name: text("name").notNull(),
    itemIds: text("item_ids", { mode: "json" }).$type<string[]>().notNull().default([]),
    notes: text("notes"),
  },
  (t) => [index("outfits_user_rev").on(t.userId, t.rev)],
);

export const wears = sqliteTable(
  "wears",
  {
    ...syncColumns,
    date: text("date").notNull(),
    itemIds: text("item_ids", { mode: "json" }).$type<string[]>().notNull().default([]),
    outfitId: text("outfit_id"),
    note: text("note"),
  },
  (t) => [index("wears_user_rev").on(t.userId, t.rev), index("wears_user_date").on(t.userId, t.date)],
);

export const devices = sqliteTable(
  "devices",
  {
    token: text("token").primaryKey(),
    userId: text("user_id").notNull(),
    platform: text("platform", { enum: ["ios", "android"] }).notNull(),
    utcOffsetMinutes: integer("utc_offset_minutes").notNull().default(0),
    digest: integer("digest", { mode: "boolean" }).notNull().default(true),
    createdAt: integer("created_at").notNull(),
    lastSeen: integer("last_seen").notNull(),
  },
  (t) => [index("devices_user").on(t.userId)],
);

export const photos = sqliteTable(
  "photos",
  {
    key: text("key").primaryKey(),
    userId: text("user_id").notNull(),
    itemId: text("item_id").notNull(),
    bytes: integer("bytes").notNull(),
    contentType: text("content_type").notNull(),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [index("photos_user_item").on(t.userId, t.itemId)],
);

export const webhookEvents = sqliteTable(
  "webhook_events",
  {
    id: text("id").primaryKey(),
    type: text("type").notNull(),
    receivedAt: integer("received_at").notNull(),
  },
  (t) => [index("webhook_events_received").on(t.receivedAt)],
);

export type UserRow = typeof users.$inferSelect;
export type DeviceRow = typeof devices.$inferSelect;
