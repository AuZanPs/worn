import { toIsoDate } from "@worn/shared";

/** Minutes east of UTC for the given instant, the way the API expects it. */
export function utcOffsetMinutes(at: Date = new Date()): number {
  return -at.getTimezoneOffset();
}

/** The wearer's calendar date, YYYY-MM-DD, in the phone's time zone. */
export function localToday(nowMs: number = Date.now()): string {
  return toIsoDate(nowMs, utcOffsetMinutes(new Date(nowMs)));
}

/** Milliseconds until the next local midnight, with a small pad so the date has flipped. */
export function msUntilNextMidnight(nowMs: number = Date.now()): number {
  const now = new Date(nowMs);
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 250);
  return Math.max(1_000, next.getTime() - nowMs);
}

/** "07:30" -> { hour: 7, minute: 30 }. Null when the string is not a valid 24h time. */
export function parseClock(time: string): { hour: number; minute: number } | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return null;
  return { hour, minute };
}
