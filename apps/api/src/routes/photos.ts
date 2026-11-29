import { PHOTO_MAX_BYTES, PHOTO_TYPES, uuid } from "@worn/shared";
import { and, eq } from "drizzle-orm";
import { Hono } from "hono";
import { getDb } from "../db/client";
import { photos } from "../db/schema";
import type { AppEnv } from "../env";
import { randomToken } from "../lib/crypto";
import { AppError, notFound } from "../lib/errors";
import { log } from "../lib/log";
import { requireAuth, requirePro } from "../middleware/auth";

type PhotoType = (typeof PHOTO_TYPES)[number];

const EXT: Record<PhotoType, string> = { "image/jpeg": "jpg", "image/webp": "webp", "image/png": "png" };
const KEY_PATTERN = /^u\/[0-9a-f-]{36}\/[0-9a-f-]{36}\/[A-Za-z0-9_-]{8,64}\.(jpg|webp|png)$/;

const tooLarge = () =>
  new AppError(413, "payload_too_large", `Photos can be up to ${Math.round(PHOTO_MAX_BYTES / 1024 / 1024)} MB.`);

/** Reads the body, refusing to buffer past the cap even when Content-Length lies or is missing. */
async function readCapped(body: ReadableStream<Uint8Array> | null, max: number): Promise<Uint8Array> {
  if (!body) throw new AppError(400, "invalid_request", "The photo was empty.");
  const reader = body.getReader();
  const parts: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > max) {
      await reader.cancel();
      throw tooLarge();
    }
    parts.push(value);
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (const p of parts) {
    out.set(p, offset);
    offset += p.byteLength;
  }
  return out;
}

/** Checks the file is what it claims to be, so the bucket only ever holds real images. */
export function sniff(bytes: Uint8Array): PhotoType | null {
  const at = (i: number, ...sig: number[]) => sig.every((b, j) => bytes[i + j] === b);
  if (at(0, 0xff, 0xd8, 0xff)) return "image/jpeg";
  if (at(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "image/png";
  if (at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50)) return "image/webp";
  return null;
}

/** If-None-Match may list several tags, quoted or weak. */
function matchesEtag(header: string | undefined, etag: string): boolean {
  if (!header) return false;
  if (header.trim() === "*") return true;
  return header.split(",").some((t) => t.trim().replace(/^W\//, "").replace(/^"|"$/g, "") === etag);
}

export const photoRoutes = new Hono<AppEnv>()
  .use(requireAuth)

  .put("/:itemId", requirePro, async (c) => {
    const itemId = c.req.param("itemId");
    if (!uuid.safeParse(itemId).success) throw new AppError(400, "invalid_request", "itemId must be a UUID.");

    const contentType = (c.req.header("content-type") ?? "").split(";")[0].trim().toLowerCase() as PhotoType;
    if (!PHOTO_TYPES.includes(contentType)) {
      throw new AppError(415, "unsupported_media_type", "Photos must be JPEG, WebP or PNG.");
    }
    const declared = Number(c.req.header("content-length"));
    if (Number.isFinite(declared) && declared > PHOTO_MAX_BYTES) throw tooLarge();

    const bytes = await readCapped(c.req.raw.body, PHOTO_MAX_BYTES);
    if (bytes.byteLength === 0) throw new AppError(400, "invalid_request", "The photo was empty.");
    if (sniff(bytes) !== contentType) {
      throw new AppError(415, "unsupported_media_type", "The file does not look like the image type it says it is.");
    }

    const userId = c.var.auth.user.id;
    const key = `u/${userId}/${itemId}/${randomToken(12)}.${EXT[contentType]}`;
    await c.env.PHOTOS.put(key, bytes, {
      httpMetadata: { contentType, cacheControl: "private, max-age=31536000, immutable" },
      customMetadata: { userId, itemId },
    });

    const db = getDb(c.env.DB);
    const previous = await db
      .select({ key: photos.key })
      .from(photos)
      .where(and(eq(photos.userId, userId), eq(photos.itemId, itemId)))
      .all();
    await db.batch([
      db.delete(photos).where(and(eq(photos.userId, userId), eq(photos.itemId, itemId))),
      db.insert(photos).values({
        key,
        userId,
        itemId,
        bytes: bytes.byteLength,
        contentType,
        createdAt: Date.now(),
      }),
    ]);
    if (previous.length > 0) {
      try {
        await c.env.PHOTOS.delete(previous.map((p) => p.key));
      } catch (err) {
        // The new photo is in place; an orphan is a storage cost, not a user problem.
        log("warn", "old photo delete failed", { userId, itemId, error: String(err) });
      }
    }
    return c.json({ key }, 201);
  })

  .get("/*", async (c) => {
    const key = decodeURIComponent(c.req.path.replace(/^\/v1\/photos\//, ""));
    // Someone else's photo gets the same answer as a missing one.
    if (!KEY_PATTERN.test(key) || !key.startsWith(`u/${c.var.auth.user.id}/`)) throw notFound("No such photo.");

    const inm = c.req.header("if-none-match");
    const object = await c.env.PHOTOS.get(key);
    if (!object) throw notFound("No such photo.");

    const headers = new Headers();
    object.writeHttpMetadata(headers);
    headers.set("etag", object.httpEtag);
    headers.set("cache-control", "private, max-age=31536000, immutable");
    if (matchesEtag(inm, object.etag)) {
      await object.body.cancel();
      return new Response(null, { status: 304, headers });
    }
    headers.set("content-length", String(object.size));
    return new Response(object.body, { headers });
  });
