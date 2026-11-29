import { addDays, type ItemStats, type Wear } from "@worn/shared";
import type { ItemFilter, LocalItem } from "./contract";

export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

export function queryTokens(query: string | undefined): string[] {
  if (!query) return [];
  return normalize(query).split(/\s+/).filter(Boolean);
}

function haystack(item: LocalItem): string {
  return normalize(
    [item.name, item.brand ?? "", item.category, item.size ?? "", item.tags.join(" "), item.notes ?? ""].join(" "),
  );
}

/** Every token must appear somewhere in the piece's name, brand, category, size, tags or notes. */
export function matchesQuery(item: LocalItem, tokens: string[]): boolean {
  if (tokens.length === 0) return true;
  const text = haystack(item);
  return tokens.every((t) => text.includes(t));
}

const byNewest = (a: LocalItem, b: LocalItem) => b.createdAt - a.createdAt || a.name.localeCompare(b.name);

/** Nulls always sort last, whatever the direction. */
function nullsLast(a: number | null | undefined, b: number | null | undefined, dir: 1 | -1): number {
  const an = a === null || a === undefined;
  const bn = b === null || b === undefined;
  if (an && bn) return 0;
  if (an) return 1;
  if (bn) return -1;
  return (a - b) * dir;
}

export type ItemSort = NonNullable<ItemFilter["sort"]>;

export function sortItems(items: LocalItem[], stats: Map<string, ItemStats>, sort: ItemSort = "recent"): LocalItem[] {
  const s = (i: LocalItem) => stats.get(i.id);
  const list = [...items];
  switch (sort) {
    case "recent":
      return list.sort(byNewest);
    case "most_worn":
      return list.sort(
        (a, b) =>
          (s(b)?.wearCount ?? 0) - (s(a)?.wearCount ?? 0) ||
          (s(b)?.lastWorn ?? "").localeCompare(s(a)?.lastWorn ?? "") ||
          byNewest(a, b),
      );
    case "least_worn":
      return list.sort((a, b) => (s(a)?.wearCount ?? 0) - (s(b)?.wearCount ?? 0) || byNewest(a, b));
    case "cost_per_wear":
      // Highest cost per wear first. A priced piece that was never worn has the
      // worst value of all, so it leads, most expensive first. Unpriced pieces trail.
      return list.sort((a, b) => {
        const rank = (i: LocalItem) => (i.priceMinor === null ? 2 : (s(i)?.wearCount ?? 0) === 0 ? 0 : 1);
        const ra = rank(a);
        const rb = rank(b);
        if (ra !== rb) return ra - rb;
        if (ra === 0) return (b.priceMinor ?? 0) - (a.priceMinor ?? 0) || byNewest(a, b);
        return nullsLast(s(a)?.costPerWearMinor, s(b)?.costPerWearMinor, -1) || byNewest(a, b);
      });
    case "idle":
      return list.sort((a, b) => nullsLast(s(a)?.idleDays, s(b)?.idleDays, -1) || byNewest(a, b));
    case "price":
      return list.sort((a, b) => nullsLast(a.priceMinor, b.priceMinor, -1) || byNewest(a, b));
  }
}

/**
 * Status defaults to "active": the closet is what you still own. Category
 * defaults to everything. Deleted pieces never appear.
 */
export function filterItems(items: LocalItem[], stats: Map<string, ItemStats>, filter: ItemFilter = {}): LocalItem[] {
  const status = filter.status ?? "active";
  const category = filter.category ?? "all";
  const tokens = queryTokens(filter.query);
  const matched = items.filter(
    (i) =>
      i.deletedAt === null &&
      (status === "all" || i.status === status) &&
      (category === "all" || i.category === category) &&
      matchesQuery(i, tokens),
  );
  return sortItems(matched, stats, filter.sort);
}

/** Fits within [from, to] inclusive. Input and output are newest first. */
export function wearsBetween(wearsDesc: Wear[], today: string, range: { from?: string; to?: string } = {}): Wear[] {
  const to = range.to ?? today;
  const from = range.from ?? addDays(to, -119);
  return wearsDesc.filter((w) => w.date >= from && w.date <= to);
}

/** Pieces still in the closet count against the Free cap; sold or donated ones have left it. */
export function countsTowardLimit(item: LocalItem): boolean {
  return item.deletedAt === null && (item.status === "active" || item.status === "archived");
}

export function itemLimitState(items: LocalItem[], isPro: boolean, limit: number) {
  const used = items.reduce((n, i) => n + (countsTowardLimit(i) ? 1 : 0), 0);
  return isPro ? { allowed: true, used, limit: null } : { allowed: used < limit, used, limit };
}

/** Merge pieces into a fit's list, keeping the order they were added and dropping repeats. */
export function mergeItemIds(existing: string[], added: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const id of [...existing, ...added]) {
    if (!seen.has(id)) {
      seen.add(id);
      out.push(id);
    }
  }
  return out;
}
