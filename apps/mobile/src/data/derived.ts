import { itemStats, wearIndex, type ItemStats, type Wear } from "@worn/shared";
import type { LocalItem } from "./contract";
import type { Tables } from "./store";

/** Everything screens read that is computed from the raw tables. Built once per data version and day. */
export interface Derived {
  /** Pieces that are not deleted, any status. */
  liveItems: LocalItem[];
  /** Fits that are not deleted, newest date first. */
  liveWears: Wear[];
  /** The fit for each date. If two devices logged the same day, the latest edit wins here. */
  wearByDate: Map<string, Wear>;
  /** Fits per piece, newest first. */
  wearsByItem: Map<string, Wear[]>;
  stats: Map<string, ItemStats>;
}

export function compareWearsDesc(a: Wear, b: Wear): number {
  if (a.date !== b.date) return a.date < b.date ? 1 : -1;
  return b.updatedAt - a.updatedAt;
}

export function buildDerived(tables: Pick<Tables, "items" | "wears">, today: string): Derived {
  const liveItems: LocalItem[] = [];
  for (const item of tables.items.values()) if (item.deletedAt === null) liveItems.push(item);

  const liveWears: Wear[] = [];
  for (const w of tables.wears.values()) if (w.deletedAt === null) liveWears.push(w);
  liveWears.sort(compareWearsDesc);

  const wearByDate = new Map<string, Wear>();
  const wearsByItem = new Map<string, Wear[]>();
  for (const w of liveWears) {
    if (!wearByDate.has(w.date)) wearByDate.set(w.date, w);
    for (const id of new Set(w.itemIds)) {
      let list = wearsByItem.get(id);
      if (!list) wearsByItem.set(id, (list = []));
      list.push(w);
    }
  }

  const index = wearIndex(liveWears);
  const stats = new Map<string, ItemStats>();
  for (const item of liveItems) stats.set(item.id, itemStats(item, index.get(item.id), today));

  return { liveItems, liveWears, wearByDate, wearsByItem, stats };
}

/** Memoizes buildDerived on (version, today) so a thousand hook calls share one pass. */
export function createDerivedCache(read: () => { version: number; tables: Pick<Tables, "items" | "wears"> }) {
  let key = "";
  let value: Derived | null = null;
  return (today: string): Derived => {
    const { version, tables } = read();
    const next = `${version}:${today}`;
    if (!value || key !== next) {
      value = buildDerived(tables, today);
      key = next;
    }
    return value;
  };
}
