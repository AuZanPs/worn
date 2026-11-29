import { and, eq, gt } from "drizzle-orm";
import { createMiddleware } from "hono/factory";
import { getDb } from "../db/client";
import { sessions, users } from "../db/schema";
import type { AppEnv } from "../env";
import { hashSecret } from "../lib/crypto";
import { proRequired, unauthorized } from "../lib/errors";
import { isPro } from "../lib/pro";

export const SESSION_TTL_MS = 90 * 24 * 60 * 60 * 1000;
/** Only write last_seen once an hour, so a busy client is not a write per request. */
const TOUCH_EVERY_MS = 60 * 60 * 1000;

function bearer(header: string | undefined): string | null {
  if (!header) return null;
  const match = header.match(/^Bearer\s+([A-Za-z0-9_-]{20,128})$/);
  return match ? match[1] : null;
}

export const requireAuth = createMiddleware<AppEnv>(async (c, next) => {
  const token = bearer(c.req.header("authorization"));
  if (!token) throw unauthorized();

  const now = Date.now();
  const tokenHash = await hashSecret(c.env.SESSION_PEPPER, "session", token);
  const db = getDb(c.env.DB);
  const row = await db
    .select({ session: sessions, user: users })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, now)))
    .get();
  if (!row) throw unauthorized();

  if (now - row.session.lastSeenAt > TOUCH_EVERY_MS) {
    // Sliding expiry: a session that keeps being used keeps living.
    await db
      .update(sessions)
      .set({ lastSeenAt: now, expiresAt: now + SESSION_TTL_MS })
      .where(eq(sessions.tokenHash, tokenHash));
  }

  c.set("auth", { user: row.user, tokenHash });
  await next();
});

export const requirePro = createMiddleware<AppEnv>(async (c, next) => {
  if (!isPro(c.var.auth.user)) throw proRequired();
  await next();
});
