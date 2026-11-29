import { requestCode, type Session, verifyCode } from "@worn/shared";
import { and, eq, gt, sql } from "drizzle-orm";
import { Hono } from "hono";
import { getDb } from "../db/client";
import { loginCodes, sessions, users } from "../db/schema";
import type { AppEnv } from "../env";
import { hashSecret, randomCode, randomToken, safeEqual } from "../lib/crypto";
import { AppError } from "../lib/errors";
import { log } from "../lib/log";
import { sendLoginCode } from "../lib/mail";
import { isPro } from "../lib/pro";
import { enforce, LIMITS } from "../lib/rate-limit";
import { validate } from "../lib/validate";
import { requireAuth, SESSION_TTL_MS } from "../middleware/auth";

export const CODE_TTL_MS = 10 * 60 * 1000;
export const MAX_CODE_ATTEMPTS = 5;
const DEV_CODE = "000000";

const clientIp = (h: (name: string) => string | undefined) =>
  h("cf-connecting-ip") ?? h("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";

const invalidCode = () => new AppError(400, "invalid_code", "That code is not right, or it has expired.");
const tooManyAttempts = () => new AppError(400, "too_many_attempts", "Too many wrong codes. Request a new one.");

export const auth = new Hono<AppEnv>()
  /**
   * Always 204 whether or not the address has an account, so the endpoint
   * cannot be used to find out who uses Worn.
   */
  .post("/code", validate("json", requestCode), async (c) => {
    const { email } = c.req.valid("json");
    const ip = clientIp((n) => c.req.header(n));
    await enforce(c.env.RATE, `code:ip:${ip}`, LIMITS.codePerIp);
    await enforce(c.env.RATE, `code:email:${email}`, LIMITS.codePerEmail);

    const code = randomCode();
    const codeHash = await hashSecret(c.env.SESSION_PEPPER, "code", email, code);
    const expiresAt = Date.now() + CODE_TTL_MS;
    await getDb(c.env.DB)
      .insert(loginCodes)
      .values({ email, codeHash, expiresAt, attempts: 0 })
      .onConflictDoUpdate({ target: loginCodes.email, set: { codeHash, expiresAt, attempts: 0 } });

    try {
      await sendLoginCode(c.env, email, code);
    } catch (err) {
      log("error", "login code email failed", { requestId: c.var.requestId, error: String(err) });
      throw new AppError(503, "email_unavailable", "We could not send the code just now. Try again shortly.");
    }
    return c.body(null, 204);
  })

  .post("/verify", validate("json", verifyCode), async (c) => {
    const { email, code } = c.req.valid("json");
    const ip = clientIp((n) => c.req.header(n));
    await enforce(c.env.RATE, `verify:ip:${ip}`, LIMITS.verifyPerIp);

    const db = getDb(c.env.DB);
    const now = Date.now();
    const devBypass = c.env.APP_ENV === "development" && code === DEV_CODE;

    if (!devBypass) {
      // Count the attempt before checking it, in one statement, so parallel
      // guesses cannot all read the same attempt count.
      const row = await db
        .update(loginCodes)
        .set({ attempts: sql`${loginCodes.attempts} + 1` })
        .where(and(eq(loginCodes.email, email), gt(loginCodes.expiresAt, now)))
        .returning()
        .get();
      if (!row) throw invalidCode();
      if (row.attempts > MAX_CODE_ATTEMPTS) {
        await db.delete(loginCodes).where(eq(loginCodes.email, email));
        throw tooManyAttempts();
      }
      const hash = await hashSecret(c.env.SESSION_PEPPER, "code", email, code);
      if (!(await safeEqual(hash, row.codeHash))) {
        if (row.attempts >= MAX_CODE_ATTEMPTS) {
          await db.delete(loginCodes).where(eq(loginCodes.email, email));
          throw tooManyAttempts();
        }
        throw invalidCode();
      }
    }

    // Codes are single use. Delete it and find or create the account in one go.
    await db.batch([
      db.delete(loginCodes).where(eq(loginCodes.email, email)),
      db
        .insert(users)
        .values({ id: crypto.randomUUID(), email, createdAt: now })
        .onConflictDoNothing({ target: users.email }),
    ]);
    const user = await db.select().from(users).where(eq(users.email, email)).get();
    if (!user) throw new Error("user missing after upsert");

    const token = randomToken(32);
    const expiresAt = now + SESSION_TTL_MS;
    await db.insert(sessions).values({
      tokenHash: await hashSecret(c.env.SESSION_PEPPER, "session", token),
      userId: user.id,
      createdAt: now,
      expiresAt,
      lastSeenAt: now,
      userAgent: c.req.header("user-agent")?.slice(0, 200) ?? null,
    });

    const body: Session = { token, expiresAt, user: { id: user.id, email: user.email, pro: isPro(user, now) } };
    return c.json(body);
  })

  .post("/signout", requireAuth, async (c) => {
    await getDb(c.env.DB).delete(sessions).where(eq(sessions.tokenHash, c.var.auth.tokenHash));
    return c.body(null, 204);
  });
