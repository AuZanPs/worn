import type { Category, Item, Wear } from "./schema";

const DAY = 86_400_000;

/** Parse YYYY-MM-DD as a UTC midnight so day maths never drifts with time zones. */
export function dayNumber(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / DAY);
}

export function daysBetween(from: string, to: string): number {
  return dayNumber(to) - dayNumber(from);
}

export function toIsoDate(ms: number, utcOffsetMinutes = 0): string {
  return new Date(ms + utcOffsetMinutes * 60_000).toISOString().slice(0, 10);
}

export function addDays(date: string, days: number): string {
  return new Date((dayNumber(date) + days) * DAY).toISOString().slice(0, 10);
}

const live = <T extends { deletedAt: number | null }>(rows: T[]) => rows.filter((r) => r.deletedAt === null);

export interface ItemStats {
  itemId: string;
  wearCount: number;
  firstWorn: string | null;
  lastWorn: string | null;
  /** Days since last wear, or since acquisition if never worn. Null when unknown. */
  idleDays: number | null;
  /** Price divided by wears, in minor units, rounded. Null when unpriced or unworn. */
  costPerWearMinor: number | null;
}

/** Count wears per item. A piece logged twice on one date counts once. */
export function wearIndex(wears: Wear[]): Map<string, string[]> {
  const index = new Map<string, Set<string>>();
  for (const w of live(wears)) {
    for (const id of w.itemIds) {
      let dates = index.get(id);
      if (!dates) {
        dates = new Set();
        index.set(id, dates);
      }
      dates.add(w.date);
    }
  }
  const sorted = new Map<string, string[]>();
  for (const [id, dates] of index) sorted.set(id, [...dates].sort());
  return sorted;
}

export function itemStats(item: Item, dates: string[] | undefined, today: string): ItemStats {
  const worn = dates ?? [];
  const lastWorn = worn.at(-1) ?? null;
  const since = lastWorn ?? item.acquiredOn;
  return {
    itemId: item.id,
    wearCount: worn.length,
    firstWorn: worn[0] ?? null,
    lastWorn,
    idleDays: since ? Math.max(0, daysBetween(since, today)) : null,
    costPerWearMinor: item.priceMinor !== null && worn.length > 0 ? Math.round(item.priceMinor / worn.length) : null,
  };
}

/**
 * Wears needed to bring cost per wear down to a target. Useful for the
 * "wear it 6 more times to get under $10" nudge.
 */
export function wearsToTarget(priceMinor: number, wearCount: number, targetMinor: number): number {
  if (targetMinor <= 0) return Number.POSITIVE_INFINITY;
  const needed = Math.ceil(priceMinor / targetMinor);
  return Math.max(0, needed - wearCount);
}

export interface ClosetSummary {
  pieces: number;
  /** Sum of purchase prices for active pieces, per currency. */
  valueMinor: Record<string, number>;
  /** Share of active pieces worn in the window, 0..1. */
  rotation: number;
  /** Active pieces not worn in the window. */
  dormant: string[];
  wearsInWindow: number;
  /** Consecutive days with a logged fit, ending today or yesterday. */
  streak: number;
  byCategory: { category: Category; pieces: number; wears: number }[];
  /** Best value first: lowest cost per wear among priced, worn pieces. */
  bestValue: ItemStats[];
  /** Highest cost per wear, or priced but never worn. */
  worstValue: ItemStats[];
  /** Net of sold pieces: what came back against what was paid, per currency. */
  resale: Record<string, { paidMinor: number; soldMinor: number }>;
}

export function summarize(items: Item[], wears: Wear[], today: string, windowDays = 90): ClosetSummary {
  const index = wearIndex(wears);
  const all = live(items);
  const active = all.filter((i) => i.status === "active");
  const windowStart = addDays(today, -windowDays + 1);
  const liveWears = live(wears);

  const valueMinor: Record<string, number> = {};
  const resale: ClosetSummary["resale"] = {};
  for (const i of all) {
    if (i.status === "active" && i.priceMinor !== null) valueMinor[i.currency] = (valueMinor[i.currency] ?? 0) + i.priceMinor;
    if (i.status === "sold") {
      const r = (resale[i.currency] ??= { paidMinor: 0, soldMinor: 0 });
      r.paidMinor += i.priceMinor ?? 0;
      r.soldMinor += i.soldMinor ?? 0;
    }
  }

  const wornInWindow = new Set<string>();
  let wearsInWindow = 0;
  for (const w of liveWears) {
    if (w.date >= windowStart && w.date <= today) {
      wearsInWindow++;
      for (const id of w.itemIds) wornInWindow.add(id);
    }
  }
  const dormant = active.filter((i) => !wornInWindow.has(i.id)).map((i) => i.id);

  const stats = active.map((i) => itemStats(i, index.get(i.id), today));
  const priced = stats.filter((s) => s.costPerWearMinor !== null);
  const bestValue = [...priced].sort((a, b) => (a.costPerWearMinor ?? 0) - (b.costPerWearMinor ?? 0)).slice(0, 5);
  const neverWornPriced = active
    .filter((i) => i.priceMinor !== null && !index.has(i.id))
    .map((i) => itemStats(i, undefined, today));
  const worstValue = [
    ...neverWornPriced.sort((a, b) => (b.idleDays ?? 0) - (a.idleDays ?? 0)),
    ...[...priced].sort((a, b) => (b.costPerWearMinor ?? 0) - (a.costPerWearMinor ?? 0)),
  ].slice(0, 5);

  const cats = new Map<Category, { pieces: number; wears: number }>();
  for (const i of active) {
    const c = cats.get(i.category) ?? { pieces: 0, wears: 0 };
    c.pieces++;
    c.wears += index.get(i.id)?.length ?? 0;
    cats.set(i.category, c);
  }

  return {
    pieces: active.length,
    valueMinor,
    rotation: active.length === 0 ? 0 : (active.length - dormant.length) / active.length,
    dormant,
    wearsInWindow,
    streak: streak(liveWears.map((w) => w.date), today),
    byCategory: [...cats].map(([category, v]) => ({ category, ...v })).sort((a, b) => b.pieces - a.pieces),
    bestValue,
    worstValue,
    resale,
  };
}

/** Consecutive logged days ending today, or ending yesterday if today is not logged yet. */
export function streak(dates: string[], today: string): number {
  const set = new Set(dates);
  let cursor = set.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (set.has(cursor)) {
    n++;
    cursor = addDays(cursor, -1);
  }
  return n;
}

/** Wear counts per day for the last `days` days, oldest first. Feeds the activity grid. */
export function wearCalendar(wears: Wear[], today: string, days = 84): { date: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const w of live(wears)) counts.set(w.date, (counts.get(w.date) ?? 0) + w.itemIds.length);
  return Array.from({ length: days }, (_, i) => {
    const date = addDays(today, i - days + 1);
    return { date, count: counts.get(date) ?? 0 };
  });
}
