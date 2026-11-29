import { Hono } from "hono";
import type { AppEnv } from "../env";

export const healthRoutes = new Hono<AppEnv>().get("/", async (c) => {
  let db = "ok";
  try {
    await c.env.DB.prepare("SELECT 1").first();
  } catch {
    db = "error";
  }
  return c.json({ status: db === "ok" ? "ok" : "degraded", db, env: c.env.APP_ENV, time: Date.now() }, db === "ok" ? 200 : 503);
});
