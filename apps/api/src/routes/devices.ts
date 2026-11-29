import { registerDevice } from "@worn/shared";
import { and, eq } from "drizzle-orm";
import { Hono } from "hono";
import { getDb } from "../db/client";
import { devices } from "../db/schema";
import type { AppEnv } from "../env";
import { validate } from "../lib/validate";
import { requireAuth } from "../middleware/auth";

export const deviceRoutes = new Hono<AppEnv>()
  .use(requireAuth)

  /**
   * A token belongs to whoever registered it last. Signing in to a second
   * account on the same phone moves the device instead of notifying both.
   */
  .post("/", validate("json", registerDevice), async (c) => {
    const body = c.req.valid("json");
    const now = Date.now();
    const values = {
      userId: c.var.auth.user.id,
      platform: body.platform,
      utcOffsetMinutes: body.utcOffsetMinutes,
      digest: body.digest,
      lastSeen: now,
    };
    await getDb(c.env.DB)
      .insert(devices)
      .values({ token: body.expoPushToken, createdAt: now, ...values })
      .onConflictDoUpdate({ target: devices.token, set: values });
    return c.body(null, 204);
  })

  .delete("/:token", async (c) => {
    const token = c.req.param("token");
    await getDb(c.env.DB)
      .delete(devices)
      .where(and(eq(devices.token, token), eq(devices.userId, c.var.auth.user.id)));
    return c.body(null, 204);
  });
