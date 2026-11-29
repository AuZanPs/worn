import type { UserRow } from "../db/schema";

/** Pro is the flag plus an expiry that has not passed. Lifetime has no expiry. */
export function isPro(user: Pick<UserRow, "pro" | "proExpiresAt">, now = Date.now()): boolean {
  return user.pro && (user.proExpiresAt === null || user.proExpiresAt > now);
}
