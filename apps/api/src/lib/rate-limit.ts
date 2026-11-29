import { AppError } from "./errors";

export interface Limit {
  /** Requests allowed per window. */
  max: number;
  windowSeconds: number;
}

export const LIMITS = {
  codePerEmail: { max: 5, windowSeconds: 15 * 60 },
  codePerIp: { max: 20, windowSeconds: 15 * 60 },
  verifyPerIp: { max: 30, windowSeconds: 15 * 60 },
} satisfies Record<string, Limit>;

/**
 * Fixed-window counter in KV. KV is eventually consistent, so a burst spread
 * across colos can slip a few requests past the limit. That is fine here: the
 * hard guarantee against guessing is the per-code attempt cap in D1.
 */
export async function consume(kv: KVNamespace, key: string, limit: Limit, now = Date.now()) {
  const nowSec = Math.floor(now / 1000);
  const window = Math.floor(nowSec / limit.windowSeconds);
  const kvKey = `rl:${key}:${window}`;
  const used = Number(await kv.get(kvKey)) || 0;
  const retryAfter = (window + 1) * limit.windowSeconds - nowSec;
  if (used >= limit.max) return { ok: false as const, retryAfter };
  // KV refuses TTLs under 60 seconds.
  await kv.put(kvKey, String(used + 1), { expirationTtl: Math.max(60, retryAfter + 5) });
  return { ok: true as const, remaining: limit.max - used - 1 };
}

export async function enforce(kv: KVNamespace, key: string, limit: Limit): Promise<void> {
  const result = await consume(kv, key, limit);
  if (!result.ok) {
    throw new AppError(429, "rate_limited", "Too many attempts. Try again in a few minutes.", {
      "Retry-After": String(result.retryAfter),
    });
  }
}
