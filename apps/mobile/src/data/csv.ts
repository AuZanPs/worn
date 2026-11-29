import { CATEGORIES, minorDigits, type ItemStats } from "@worn/shared";
import type { LocalItem } from "./contract";

export const CSV_HEADER = [
  "name",
  "brand",
  "category",
  "status",
  "size",
  "colour",
  "price",
  "currency",
  "acquired",
  "acquisition",
  "wears",
  "last worn",
  "cost per wear",
  "tags",
  "notes",
] as const;

/** RFC 4180: quote when a field holds a comma, quote, or line break; double inner quotes. */
export function csvEscape(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  const text = String(value);
  // A leading = + - @ makes spreadsheets evaluate the cell. Prefix with a quote mark so a note stays a note.
  const safe = /^[=+\-@\t\r]/.test(text) && !/^-?\d+(\.\d+)?$/.test(text) ? `'${text}` : text;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** Plain decimal amount for spreadsheets, no symbol or grouping: 1299.00, or 450000 for IDR. */
export function csvAmount(minor: number | null | undefined, currency: string): string {
  if (minor === null || minor === undefined) return "";
  const digits = minorDigits(currency);
  return (minor / 10 ** digits).toFixed(digits);
}

const categoryOrder = new Map<string, number>(CATEGORIES.map((c, i) => [c, i]));

export function buildClosetCsv(items: LocalItem[], stats: Map<string, ItemStats>): string {
  const rows = items
    .filter((i) => i.deletedAt === null)
    .sort(
      (a, b) =>
        (categoryOrder.get(a.category) ?? 99) - (categoryOrder.get(b.category) ?? 99) || a.name.localeCompare(b.name),
    )
    .map((i) => {
      const s = stats.get(i.id);
      return [
        i.name,
        i.brand,
        i.category,
        i.status,
        i.size,
        i.color,
        csvAmount(i.priceMinor, i.currency),
        i.currency,
        i.acquiredOn,
        i.acquisition,
        s?.wearCount ?? 0,
        s?.lastWorn,
        csvAmount(s?.costPerWearMinor, i.currency),
        i.tags.join("; "),
        i.notes,
      ]
        .map(csvEscape)
        .join(",");
    });
  return [CSV_HEADER.map(csvEscape).join(","), ...rows].join("\r\n") + "\r\n";
}

export function csvFileName(today: string): string {
  return `worn-closet-${today}.csv`;
}
