import { addDays, minorDigits, type Category, type Item, type Outfit, type Wear } from "@worn/shared";

/**
 * A believable closet for demos and store screenshots: a few favourites that
 * carry the rotation, a couple of pieces that never leave the hanger, one pair
 * of boots that was sold. Deterministic for a given seed.
 */

type Slot = "top" | "bottom" | "shoes" | "outer" | "extra";

interface Piece {
  key: string;
  name: string;
  brand: string | null;
  category: Category;
  color: string;
  size: string | null;
  usd: number;
  acquisition: Item["acquisition"];
  acquiredDaysAgo: number;
  seasons: Item["seasons"];
  tags: string[];
  notes?: string;
  /** Relative chance of being picked for its slot. Zero means it sits unworn. */
  weight: number;
  slot: Slot;
  sold?: { daysAgo: number; usd: number };
}

const ALL: Item["seasons"] = ["spring", "summer", "autumn", "winter"];
const COOL: Item["seasons"] = ["spring", "autumn", "winter"];

const PIECES: Piece[] = [
  { key: "bedale", name: "Bedale waxed jacket", brand: "Barbour", category: "outerwear", color: "#3B3F2A", size: "40", usd: 395, acquisition: "secondhand", acquiredDaysAgo: 900, seasons: COOL, tags: ["wax", "rain"], notes: "Rewaxed last October.", weight: 3, slot: "outer" },
  { key: "chore", name: "Chore coat", brand: "Le Laboureur", category: "outerwear", color: "#2B3A55", size: "3", usd: 220, acquisition: "new", acquiredDaysAgo: 420, seasons: ["spring", "autumn"], tags: ["workwear"], weight: 4, slot: "outer" },
  { key: "m65", name: "M-65 field jacket", brand: "Alpha Industries", category: "outerwear", color: "#4B5320", size: "M", usd: 85, acquisition: "vintage", acquiredDaysAgo: 1100, seasons: ["spring", "autumn"], tags: ["military"], weight: 2, slot: "outer" },
  { key: "overcoat", name: "Wool overcoat", brand: "Our Legacy", category: "outerwear", color: "#3A3A3C", size: "48", usd: 690, acquisition: "new", acquiredDaysAgo: 300, seasons: ["winter"], tags: ["wool"], notes: "Bought in the sale. Still waiting for a cold week.", weight: 0, slot: "outer" },
  { key: "blazer", name: "Navy hopsack blazer", brand: "Suitsupply", category: "tailoring", color: "#1F2A44", size: "48", usd: 399, acquisition: "new", acquiredDaysAgo: 600, seasons: COOL, tags: ["occasion"], weight: 1, slot: "outer" },
  { key: "ocbd-white", name: "White oxford button-down", brand: "Brooks Brothers", category: "shirts", color: "#F4F4F0", size: "M", usd: 98, acquisition: "new", acquiredDaysAgo: 700, seasons: ALL, tags: ["oxford"], weight: 5, slot: "top" },
  { key: "ocbd-blue", name: "Blue oxford button-down", brand: "Brooks Brothers", category: "shirts", color: "#A9C1DE", size: "M", usd: 98, acquisition: "new", acquiredDaysAgo: 700, seasons: ALL, tags: ["oxford"], weight: 6, slot: "top" },
  { key: "chambray", name: "Chambray work shirt", brand: "orSlow", category: "shirts", color: "#6F8FB0", size: "2", usd: 185, acquisition: "new", acquiredDaysAgo: 380, seasons: ALL, tags: ["workwear"], weight: 3, slot: "top" },
  { key: "tee-white", name: "White pocket tee", brand: "Lady White Co.", category: "tops", color: "#F7F7F5", size: "M", usd: 65, acquisition: "new", acquiredDaysAgo: 260, seasons: ALL, tags: ["basics"], weight: 8, slot: "top" },
  { key: "tee-black", name: "Black pocket tee", brand: "Lady White Co.", category: "tops", color: "#141414", size: "M", usd: 65, acquisition: "new", acquiredDaysAgo: 260, seasons: ALL, tags: ["basics"], weight: 6, slot: "top" },
  { key: "crewneck", name: "Reverse Weave crewneck", brand: "Champion", category: "tops", color: "#8D8F91", size: "L", usd: 38, acquisition: "vintage", acquiredDaysAgo: 1300, seasons: COOL, tags: ["80s"], notes: "Single-stitch, original tag.", weight: 4, slot: "top" },
  { key: "hoodie", name: "Chase hoodie", brand: "Carhartt WIP", category: "tops", color: "#2E2E2E", size: "M", usd: 110, acquisition: "new", acquiredDaysAgo: 500, seasons: COOL, tags: [], weight: 3, slot: "top" },
  { key: "shetland", name: "Shetland crewneck", brand: "Jamieson's of Shetland", category: "knitwear", color: "#5B6B4E", size: "40", usd: 160, acquisition: "new", acquiredDaysAgo: 800, seasons: ["autumn", "winter"], tags: ["wool"], weight: 3, slot: "top" },
  { key: "rollneck", name: "Merino rollneck", brand: "John Smedley", category: "knitwear", color: "#1A1A1A", size: "M", usd: 245, acquisition: "new", acquiredDaysAgo: 540, seasons: ["autumn", "winter"], tags: ["merino"], weight: 0, slot: "top" },
  { key: "501", name: "501 Original", brand: "Levi's", category: "denim", color: "#2C3E5C", size: "32/32", usd: 98, acquisition: "new", acquiredDaysAgo: 1000, seasons: ALL, tags: ["raw"], weight: 7, slot: "bottom" },
  { key: "105", name: "105 Standard selvedge", brand: "orSlow", category: "denim", color: "#1E2B44", size: "32", usd: 285, acquisition: "new", acquiredDaysAgo: 450, seasons: ALL, tags: ["selvedge"], weight: 5, slot: "bottom" },
  { key: "trucker", name: "Type III trucker jacket", brand: "Levi's", category: "denim", color: "#5E7896", size: "M", usd: 140, acquisition: "vintage", acquiredDaysAgo: 950, seasons: ["spring", "summer", "autumn"], tags: ["70s"], weight: 2, slot: "outer" },
  { key: "fatigue", name: "Fatigue pants", brand: "orSlow", category: "trousers", color: "#4F5236", size: "2", usd: 210, acquisition: "new", acquiredDaysAgo: 360, seasons: ALL, tags: ["military"], weight: 4, slot: "bottom" },
  { key: "wool-trousers", name: "Grey wool trousers", brand: "Margaret Howell", category: "trousers", color: "#7C7F83", size: "2", usd: 295, acquisition: "new", acquiredDaysAgo: 480, seasons: COOL, tags: ["wool"], weight: 0.3, slot: "bottom" },
  { key: "double-knee", name: "Double knee pants", brand: "Carhartt WIP", category: "trousers", color: "#8A6A44", size: "32", usd: 130, acquisition: "new", acquiredDaysAgo: 200, seasons: ALL, tags: ["workwear"], weight: 2, slot: "bottom" },
  { key: "baggies", name: "Baggies shorts", brand: "Patagonia", category: "shorts", color: "#2F4B3A", size: "M", usd: 65, acquisition: "new", acquiredDaysAgo: 640, seasons: ["summer"], tags: [], weight: 0, slot: "bottom" },
  { key: "samba", name: "Samba OG", brand: "adidas", category: "footwear", color: "#F2F2F2", size: "43", usd: 100, acquisition: "new", acquiredDaysAgo: 400, seasons: ALL, tags: [], weight: 7, slot: "shoes" },
  { key: "990", name: "990v6", brand: "New Balance", category: "footwear", color: "#8E9093", size: "43", usd: 200, acquisition: "new", acquiredDaysAgo: 21, seasons: ALL, tags: [], weight: 6, slot: "shoes" },
  { key: "paraboot", name: "Michael derby", brand: "Paraboot", category: "footwear", color: "#3B2A20", size: "43", usd: 520, acquisition: "new", acquiredDaysAgo: 700, seasons: COOL, tags: ["leather"], weight: 2, slot: "shoes" },
  { key: "iron-ranger", name: "Iron Ranger", brand: "Red Wing", category: "footwear", color: "#5A3A22", size: "9.5", usd: 360, acquisition: "secondhand", acquiredDaysAgo: 1200, seasons: COOL, tags: ["leather"], notes: "Never broke in. Sold on.", weight: 3, slot: "shoes", sold: { daysAgo: 30, usd: 230 } },
  { key: "tanker", name: "Tanker helmet bag", brand: "Porter Yoshida & Co.", category: "bags", color: "#111111", size: null, usd: 320, acquisition: "new", acquiredDaysAgo: 900, seasons: ALL, tags: ["nylon"], weight: 0.35, slot: "extra" },
  { key: "cap", name: "Wool ball cap", brand: "Ebbets Field Flannels", category: "headwear", color: "#1C2541", size: "7 1/4", usd: 59, acquisition: "new", acquiredDaysAgo: 300, seasons: COOL, tags: [], weight: 0.2, slot: "extra" },
  { key: "casio", name: "F-91W", brand: "Casio", category: "accessories", color: "#111111", size: null, usd: 20, acquisition: "new", acquiredDaysAgo: 1500, seasons: ALL, tags: ["watch"], weight: 0.7, slot: "extra" },
];

const OUTFITS: { name: string; keys: string[]; notes: string | null }[] = [
  { name: "Weekday uniform", keys: ["ocbd-blue", "501", "samba", "chore"], notes: "The default when there is no time to think." },
  { name: "Sunday", keys: ["tee-white", "fatigue", "990", "cap"], notes: null },
  { name: "Dinner", keys: ["blazer", "ocbd-white", "105", "paraboot"], notes: "Swap the derbies for Sambas if it is casual." },
];

/** Rough units per US dollar, only to make sample prices look local. */
const RATES: Record<string, number> = {
  USD: 1, EUR: 0.92, GBP: 0.79, CHF: 0.88, SEK: 10.5, NOK: 10.7, DKK: 6.9, PLN: 4,
  CAD: 1.37, AUD: 1.52, NZD: 1.66, SGD: 1.34, HKD: 7.8, JPY: 150, KRW: 1350, TWD: 32,
  IDR: 16_000, MYR: 4.7, THB: 36, PHP: 57, VND: 25_000, INR: 83, CNY: 7.2, MXN: 17,
  BRL: 5, ZAR: 18.5, AED: 3.67,
};

/** Two significant figures, the way shop prices tend to land: 348 -> 350, 5,568,000 -> 5,600,000. */
export function niceRound(value: number): number {
  if (value <= 0) return 0;
  if (value < 10) return Math.round(value);
  const step = 10 ** (Math.floor(Math.log10(value)) - 1);
  return Math.round(value / step) * step;
}

export function localPriceMinor(usd: number, currency: string): number {
  const rate = RATES[currency] ?? 1;
  return niceRound(usd * rate) * 10 ** minorDigits(currency);
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

export interface SampleCloset {
  items: Item[];
  wears: Wear[];
  outfits: Outfit[];
}

export function buildSampleCloset(opts: {
  today: string;
  currency: string;
  now: number;
  uuid: () => string;
  days?: number;
  seed?: number;
}): SampleCloset {
  const { today, now, uuid } = opts;
  const currency = opts.currency.toUpperCase();
  const days = opts.days ?? 70;
  const random = mulberry32(opts.seed ?? 20_261_129);
  const DAY = 86_400_000;

  const ids = new Map<string, string>();
  const items: Item[] = PIECES.map((p) => {
    const id = uuid();
    ids.set(p.key, id);
    const createdAt = now - p.acquiredDaysAgo * DAY;
    return {
      id,
      name: p.name,
      brand: p.brand,
      category: p.category,
      color: p.color,
      size: p.size,
      priceMinor: localPriceMinor(p.usd, currency),
      currency,
      acquiredOn: addDays(today, -p.acquiredDaysAgo),
      acquisition: p.acquisition,
      status: p.sold ? "sold" : "active",
      soldMinor: p.sold ? localPriceMinor(p.sold.usd, currency) : null,
      seasons: p.seasons,
      tags: p.tags,
      notes: p.notes ?? null,
      photoKey: null,
      createdAt,
      updatedAt: p.sold ? now - p.sold.daysAgo * DAY : createdAt,
      deletedAt: null,
    };
  });

  const outfits: Outfit[] = OUTFITS.map((o, i) => {
    const createdAt = now - (60 - i * 15) * DAY;
    return {
      id: uuid(),
      name: o.name,
      itemIds: o.keys.map((k) => ids.get(k)!),
      notes: o.notes,
      createdAt,
      updatedAt: createdAt,
      deletedAt: null,
    };
  });

  const wearable = (p: Piece, daysAgo: number) =>
    p.weight > 0 && p.acquiredDaysAgo >= daysAgo && (!p.sold || daysAgo > p.sold.daysAgo);

  const pick = (slot: Slot, daysAgo: number, avoid: Set<string>): Piece | null => {
    const pool = PIECES.filter((p) => p.slot === slot && wearable(p, daysAgo));
    const weights = pool.map((p) => (avoid.has(p.key) ? p.weight * 0.35 : p.weight));
    const total = weights.reduce((a, b) => a + b, 0);
    if (total <= 0) return null;
    let r = random() * total;
    for (let i = 0; i < pool.length; i++) {
      r -= weights[i];
      if (r <= 0) return pool[i];
    }
    return pool.at(-1) ?? null;
  };

  const wears: Wear[] = [];
  let yesterday = new Set<string>();
  // Oldest first so "avoid what I wore yesterday" reads naturally. Today is left for the user to log.
  for (let daysAgo = days; daysAgo >= 1; daysAgo--) {
    if (daysAgo > 9 && random() < 0.14) {
      yesterday = new Set();
      continue;
    }
    const date = addDays(today, -daysAgo);
    let keys: string[] = [];
    let outfitId: string | null = null;

    const outfitChoice = random() < 0.2 ? OUTFITS[Math.floor(random() * OUTFITS.length)] : null;
    const outfitIndex = outfitChoice ? OUTFITS.indexOf(outfitChoice) : -1;
    if (outfitChoice && outfitChoice.keys.every((k) => wearable(PIECES.find((p) => p.key === k)!, daysAgo))) {
      keys = [...outfitChoice.keys];
      outfitId = outfits[outfitIndex].id;
    } else {
      for (const slot of ["top", "bottom", "shoes"] as const) {
        const p = pick(slot, daysAgo, yesterday);
        if (p) keys.push(p.key);
      }
      if (random() < 0.45) {
        const p = pick("outer", daysAgo, yesterday);
        if (p) keys.push(p.key);
      }
      for (const p of PIECES.filter((x) => x.slot === "extra" && wearable(x, daysAgo))) {
        if (random() < p.weight) keys.push(p.key);
      }
    }

    const createdAt = now - daysAgo * DAY;
    wears.push({
      id: uuid(),
      date,
      itemIds: keys.map((k) => ids.get(k)!),
      outfitId,
      note: null,
      createdAt,
      updatedAt: createdAt,
      deletedAt: null,
    });
    yesterday = new Set(keys);
  }

  return { items, wears, outfits };
}
