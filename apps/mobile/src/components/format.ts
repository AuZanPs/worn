import { addDays, type Category, dayNumber, daysBetween, formatMoney } from "@worn/shared";

/**
 * Display helpers. Dates in Worn are calendar days (YYYY-MM-DD) with no time
 * zone, so they are formatted by hand from the day number rather than through
 * Date, which would shift them across midnight in some zones.
 */
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function parts(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  return { y, m, d };
}

/** 0 is Sunday. 1970-01-01 was a Thursday. */
export function weekday(date: string): number {
  return (((dayNumber(date) + 4) % 7) + 7) % 7;
}

export function weekdayName(date: string, short = false): string {
  const name = WEEKDAYS[weekday(date)];
  return short ? name.slice(0, 3) : name;
}

export function monthName(month: number, short = false): string {
  const name = MONTHS[month - 1] ?? "";
  return short ? name.slice(0, 3) : name;
}

/** "Sunday, 29 November" */
export function formatDayLong(date: string): string {
  const { m, d } = parts(date);
  return `${weekdayName(date)}, ${d} ${monthName(m)}`;
}

/** "29 Nov 2026" */
export function formatDate(date: string): string {
  const { y, m, d } = parts(date);
  return `${d} ${monthName(m, true)} ${y}`;
}

/** "Sun 29 Nov" */
export function formatDayShort(date: string): string {
  const { m, d } = parts(date);
  return `${weekdayName(date, true)} ${d} ${monthName(m, true)}`;
}

/** "Mar 2026" */
export function formatMonthYear(date: string): string {
  const { y, m } = parts(date);
  return `${monthName(m, true)} ${y}`;
}

export function dayOfMonth(date: string): number {
  return parts(date).d;
}

/** "Today", "Yesterday", "3 days ago", "5 weeks ago", "4 months ago". */
export function relativeDay(date: string, today: string): string {
  const n = daysBetween(date, today);
  if (n <= 0) return n === 0 ? "Today" : "Upcoming";
  if (n === 1) return "Yesterday";
  if (n < 14) return `${n} days ago`;
  if (n < 60) return `${Math.floor(n / 7)} weeks ago`;
  if (n < 730) return `${Math.floor(n / 30)} months ago`;
  return `${Math.floor(n / 365)} years ago`;
}

/** Idle length in words: "3 days", "6 weeks". */
export function idleFor(days: number): string {
  if (days < 14) return plural(days, "day");
  if (days < 60) return plural(Math.floor(days / 7), "week");
  if (days < 730) return plural(Math.floor(days / 30), "month");
  return plural(Math.floor(days / 365), "year");
}

/** For a sync timestamp: "Just now", "12 minutes ago", "3 hours ago", "29 Nov 2026". */
export function relativeTime(ms: number, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 60) return "Just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${plural(m, "minute")} ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${plural(h, "hour")} ago`;
  const d = new Date(ms);
  return `${d.getDate()} ${monthName(d.getMonth() + 1, true)} ${d.getFullYear()}`;
}

export function plural(n: number, word: string, many = `${word}s`): string {
  return `${n.toLocaleString("en-US")} ${n === 1 ? word : many}`;
}

/** The last `n` days ending today, oldest first. */
export function lastDays(today: string, n: number): string[] {
  return Array.from({ length: n }, (_, i) => addDays(today, i - n + 1));
}

export function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const { y, m, d } = parts(value);
  if (m < 1 || m > 12 || d < 1) return false;
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return d <= days && y >= 1900;
}

export function money(minor: number, currency: string, compact = false): string {
  try {
    return formatMoney(minor, currency, "en-US", compact);
  } catch {
    return `${currency} ${minor}`;
  }
}

/** Several currencies are possible in one closet; show each, largest first. */
export function moneyTotals(totals: Record<string, number>, compact = true): string {
  const entries = Object.entries(totals).filter(([, v]) => v > 0);
  if (entries.length === 0) return money(0, "USD", compact);
  return entries
    .sort((a, b) => b[1] - a[1])
    .map(([cur, v]) => money(v, cur, compact))
    .join(" + ");
}

export function percent(share: number): string {
  return `${Math.round(share * 100)}%`;
}

export const CATEGORY_LABELS: Record<Category, string> = {
  outerwear: "Outerwear",
  tailoring: "Tailoring",
  shirts: "Shirts",
  tops: "Tops",
  knitwear: "Knitwear",
  denim: "Denim",
  trousers: "Trousers",
  shorts: "Shorts",
  footwear: "Footwear",
  bags: "Bags",
  headwear: "Headwear",
  accessories: "Accessories",
};

export const ACQUISITION_LABELS = {
  new: "New",
  secondhand: "Used",
  vintage: "Vintage",
  gift: "Gift",
  made: "Made",
} as const;

export const SEASON_LABELS = { spring: "Spring", summer: "Summer", autumn: "Autumn", winter: "Winter" } as const;

/** Relative luminance, for picking ink or paper on top of a swatch. */
export function isLight(hex: string): boolean {
  const n = Number.parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2] > 0.36;
}

/** Twelve colours that cover most wardrobes, named for screen readers. */
export const SWATCHES: { hex: string; name: string }[] = [
  { hex: "#111111", name: "Black" },
  { hex: "#F5F3EE", name: "Ecru" },
  { hex: "#8A8D91", name: "Grey" },
  { hex: "#1F2A44", name: "Navy" },
  { hex: "#3B5B87", name: "Indigo" },
  { hex: "#C9B79C", name: "Stone" },
  { hex: "#8B6B4A", name: "Tan" },
  { hex: "#4A3426", name: "Brown" },
  { hex: "#4B5A3A", name: "Olive" },
  { hex: "#2F4F46", name: "Forest" },
  { hex: "#7D1D2C", name: "Oxblood" },
  { hex: "#D8C7D9", name: "Lilac" },
];

export function swatchName(hex: string | null): string {
  if (!hex) return "None";
  return SWATCHES.find((s) => s.hex.toLowerCase() === hex.toLowerCase())?.name ?? hex.toUpperCase();
}

export const CURRENCIES: { code: string; name: string }[] = [
  { code: "USD", name: "US dollar" },
  { code: "EUR", name: "Euro" },
  { code: "GBP", name: "British pound" },
  { code: "JPY", name: "Japanese yen" },
  { code: "IDR", name: "Indonesian rupiah" },
  { code: "SGD", name: "Singapore dollar" },
  { code: "AUD", name: "Australian dollar" },
  { code: "CAD", name: "Canadian dollar" },
  { code: "CHF", name: "Swiss franc" },
  { code: "KRW", name: "South Korean won" },
  { code: "SEK", name: "Swedish krona" },
  { code: "DKK", name: "Danish krone" },
  { code: "NOK", name: "Norwegian krone" },
  { code: "HKD", name: "Hong Kong dollar" },
  { code: "MYR", name: "Malaysian ringgit" },
  { code: "THB", name: "Thai baht" },
  { code: "NZD", name: "New Zealand dollar" },
  { code: "CNY", name: "Chinese yuan" },
  { code: "INR", name: "Indian rupee" },
  { code: "BRL", name: "Brazilian real" },
  { code: "MXN", name: "Mexican peso" },
];
