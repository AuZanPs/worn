import type { Me } from "@worn/shared";
import { eq } from "drizzle-orm";
import { Hono } from "hono";
import { getDb } from "../db/client";
import { type UserRow, users } from "../db/schema";
import type { AppEnv } from "../env";
import { deleteAccount } from "../lib/account";
import { AppError } from "../lib/errors";
import { log } from "../lib/log";
import { isPro } from "../lib/pro";
import { fetchEntitlement } from "../lib/revenuecat";
import { requireAuth } from "../middleware/auth";

export function toMe(user: UserRow, now = Date.now()): Me {
  const pro = isPro(user, now);
  return {
    id: user.id,
    email: user.email,
    pro,
    proSource: pro ? user.proSource : "none",
    proExpiresAt: user.proExpiresAt,
  };
}

export const meRoutes = new Hono<AppEnv>()
  .use(requireAuth)
  .get("/", (c) => c.json(toMe(c.var.auth.user)))

  /**
   * Asks RevenueCat directly. The app calls this after a purchase or restore
   * so Pro shows up even if the webhook is slow or was lost.
   */
  .post("/refresh", async (c) => {
    const user = c.var.auth.user;
    const key = c.env.REVENUECAT_API_KEY;
    if (!key) return c.json(toMe(user));
    let ent: Awaited<ReturnType<typeof fetchEntitlement>>;
    try {
      ent = await fetchEntitlement(key, user.revenuecatAppUserId ?? user.id);
    } catch (err) {
      log("warn", "revenuecat refresh failed", { userId: user.id, error: String(err) });
      throw new AppError(502, "billing_unavailable", "Could not reach the store just now. Try again shortly.");
    }
    if (!ent) return c.json(toMe(user));
    // Never downgrade a lifetime or promo grant from a lookup; only webhooks revoke.
    if (!ent.pro && isPro(user)) return c.json(toMe(user));
    const updated = await getDb(c.env.DB)
      .update(users)
      .set({ pro: ent.pro, proSource: ent.proSource, proExpiresAt: ent.proExpiresAt })
      .where(eq(users.id, user.id))
      .returning()
      .get();
    return c.json(toMe(updated ?? user));
  })

  .delete("/", async (c) => {
    const user = c.var.auth.user;
    const { photos } = await deleteAccount(c.env, user);
    log("info", "account deleted", { requestId: c.var.requestId, userId: user.id, photos });
    return c.body(null, 204);
  });
