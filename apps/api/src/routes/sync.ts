import { type SyncResponse, syncRequest } from "@worn/shared";
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { sync as runSync } from "../db/sync";
import type { AppEnv } from "../env";
import { AppError } from "../lib/errors";
import { log } from "../lib/log";
import { validate } from "../lib/validate";
import { requireAuth, requirePro } from "../middleware/auth";

/** 1,500 rows with long notes fit comfortably; anything bigger is not a real client. */
export const SYNC_BODY_LIMIT = 6 * 1024 * 1024;

export const syncRoutes = new Hono<AppEnv>().post(
  "/",
  requireAuth,
  requirePro,
  bodyLimit({
    maxSize: SYNC_BODY_LIMIT,
    onError: () => {
      throw new AppError(413, "payload_too_large", "Too many changes in one sync. Send them in smaller batches.");
    },
  }),
  validate("json", syncRequest),
  async (c) => {
    const { cursor, changes } = c.req.valid("json");
    const userId = c.var.auth.user.id;
    const { accepted, ...body } = await runSync(c.env.DB, userId, cursor, changes);
    log("info", "sync", {
      requestId: c.var.requestId,
      userId,
      cursorIn: cursor,
      cursorOut: body.cursor,
      pushed: changes.items.length + changes.outfits.length + changes.wears.length,
      accepted,
      rejected: body.rejected.length,
      pulled: body.changes.items.length + body.changes.outfits.length + body.changes.wears.length,
      more: body.more,
    });
    return c.json(body satisfies SyncResponse);
  },
);
