import { describe, expect, it } from "vitest";
import { addDays, itemStats, streak, summarize, wearCalendar, wearIndex, wearsToTarget } from "../src/analytics";
import type { Item, Wear } from "../src/schema";

const base = { createdAt: 0, updatedAt: 0, deletedAt: null };
const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

function piece(n: number, over: Partial<Item> = {}): Item {
  return {
    ...base,
    id: uid(n),
    name: `Piece ${n}`,
    brand: null,
    category: "tops",
    color: null,
    size: null,
    priceMinor: 10000,
    currency: "USD",
    acquiredOn: "2026-01-01",
    acquisition: "new",
    status: "active",
    soldMinor: null,
    seasons: [],
    tags: [],
    notes: null,
    photoKey: null,
    ...over,
  };
}

function fit(n: number, date: string, items: number[], over: Partial<Wear> = {}): Wear {
  return { ...base, id: uid(1000 + n), date, itemIds: items.map(uid), outfitId: null, note: null, ...over };
}

describe("wearIndex", () => {
  it("counts a piece once per date and ignores deleted fits", () => {
    const idx = wearIndex([
      fit(1, "2026-11-01", [1]),
      fit(2, "2026-11-01", [1]),
      fit(3, "2026-11-02", [1]),
      fit(4, "2026-11-03", [1], { deletedAt: 5 }),
    ]);
    expect(idx.get(uid(1))).toEqual(["2026-11-01", "2026-11-02"]);
  });
});

describe("itemStats", () => {
  it("divides price by wears", () => {
    const s = itemStats(piece(1, { priceMinor: 12000 }), ["2026-11-01", "2026-11-05", "2026-11-09"], "2026-11-29");
    expect(s.costPerWearMinor).toBe(4000);
    expect(s.idleDays).toBe(20);
  });

  it("measures idle time from acquisition when never worn", () => {
    const s = itemStats(piece(1, { acquiredOn: "2026-11-19" }), undefined, "2026-11-29");
    expect(s.costPerWearMinor).toBeNull();
    expect(s.idleDays).toBe(10);
  });
});

describe("wearsToTarget", () => {
  it("returns the remaining wears to reach a cost per wear", () => {
    expect(wearsToTarget(15000, 4, 1000)).toBe(11);
    expect(wearsToTarget(15000, 40, 1000)).toBe(0);
  });
});

describe("streak", () => {
  it("counts back from today, or from yesterday when today is open", () => {
    expect(streak(["2026-11-27", "2026-11-28", "2026-11-29"], "2026-11-29")).toBe(3);
    expect(streak(["2026-11-27", "2026-11-28"], "2026-11-29")).toBe(2);
    expect(streak(["2026-11-25"], "2026-11-29")).toBe(0);
  });
});

describe("summarize", () => {
  const today = "2026-11-29";
  const items = [
    piece(1, { priceMinor: 30000, category: "outerwear" }),
    piece(2, { priceMinor: 5000 }),
    piece(3, { priceMinor: 20000 }),
    piece(4, { status: "sold", priceMinor: 18000, soldMinor: 11000 }),
    piece(5, { deletedAt: 9 }),
  ];
  const wears = [fit(1, "2026-11-28", [1, 2]), fit(2, "2026-11-29", [2]), fit(3, "2026-05-01", [3])];
  const s = summarize(items, wears, today);

  it("values only active pieces", () => {
    expect(s.pieces).toBe(3);
    expect(s.valueMinor).toEqual({ USD: 55000 });
  });

  it("finds dormant pieces outside the window", () => {
    expect(s.dormant).toEqual([uid(3)]);
    expect(s.rotation).toBeCloseTo(2 / 3);
  });

  it("ranks value", () => {
    expect(s.bestValue[0].itemId).toBe(uid(2));
    expect(s.worstValue[0].itemId).toBe(uid(1));
  });

  it("nets resale", () => {
    expect(s.resale.USD).toEqual({ paidMinor: 18000, soldMinor: 11000 });
  });
});

describe("wearCalendar", () => {
  it("returns one cell per day ending today", () => {
    const cal = wearCalendar([fit(1, "2026-11-29", [1, 2])], "2026-11-29", 7);
    expect(cal).toHaveLength(7);
    expect(cal[0].date).toBe(addDays("2026-11-29", -6));
    expect(cal.at(-1)).toEqual({ date: "2026-11-29", count: 2 });
  });
});
