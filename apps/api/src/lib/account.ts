import { eq } from "drizzle-orm";
import { getDb } from "../db/client";
import * as t from "../db/schema";
import type { Env } from "../env";

/** Removes every object under the user's prefix, a listing page at a time. */
export async function deletePhotos(bucket: R2Bucket, userId: string): Promise<number> {
  const prefix = `u/${userId}/`;
  let deleted = 0;
  let cursor: string | undefined;
  do {
    const page = await bucket.list({ prefix, cursor, limit: 1000 });
    const keys = page.objects.map((o) => o.key);
    if (keys.length > 0) {
      await bucket.delete(keys);
      deleted += keys.length;
    }
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
  return deleted;
}

export async function deleteAccount(env: Env, user: { id: string; email: string }): Promise<{ photos: number }> {
  // Photos first: if this fails part way the account still exists and the
  // request can be retried. The reverse would leave orphaned objects.
  const photos = await deletePhotos(env.PHOTOS, user.id);
  const db = getDb(env.DB);
  await db.batch([
    db.delete(t.items).where(eq(t.items.userId, user.id)),
    db.delete(t.outfits).where(eq(t.outfits.userId, user.id)),
    db.delete(t.wears).where(eq(t.wears.userId, user.id)),
    db.delete(t.userRev).where(eq(t.userRev.userId, user.id)),
    db.delete(t.devices).where(eq(t.devices.userId, user.id)),
    db.delete(t.photos).where(eq(t.photos.userId, user.id)),
    db.delete(t.sessions).where(eq(t.sessions.userId, user.id)),
    db.delete(t.loginCodes).where(eq(t.loginCodes.email, user.email)),
    db.delete(t.users).where(eq(t.users.id, user.id)),
  ]);
  return { photos };
}
