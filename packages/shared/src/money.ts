/** Currencies whose minor unit is the whole unit. */
const ZERO_DECIMAL = new Set(["IDR", "JPY", "KRW", "VND", "CLP", "ISK", "HUF", "TWD"]);

export function minorDigits(currency: string): number {
  return ZERO_DECIMAL.has(currency.toUpperCase()) ? 0 : 2;
}

export function toMinor(amount: number, currency: string): number {
  return Math.round(amount * 10 ** minorDigits(currency));
}

export function fromMinor(minor: number, currency: string): number {
  return minor / 10 ** minorDigits(currency);
}

/** Format minor units for display. `compact` drops cents above 100 units. */
export function formatMoney(minor: number, currency: string, locale = "en-US", compact = false): string {
  const digits = minorDigits(currency);
  const value = fromMinor(minor, currency);
  const fraction = compact && value >= 100 ? 0 : digits;
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: fraction,
    maximumFractionDigits: fraction,
  }).format(value);
}

/** Parse what someone typed into a price field. Accepts "1,299.00", "1299", "Rp 450.000" style input. */
export function parseAmount(input: string, currency: string): number | null {
  const cleaned = input.replace(/[^\d.,]/g, "");
  if (!cleaned) return null;
  const digits = minorDigits(currency);
  let normalized: string;
  if (digits === 0) {
    normalized = cleaned.replace(/[.,]/g, "");
  } else {
    const lastSep = Math.max(cleaned.lastIndexOf("."), cleaned.lastIndexOf(","));
    const decimals = lastSep === -1 ? 0 : cleaned.length - lastSep - 1;
    if (lastSep !== -1 && decimals <= 2) {
      normalized = `${cleaned.slice(0, lastSep).replace(/[.,]/g, "")}.${cleaned.slice(lastSep + 1)}`;
    } else {
      normalized = cleaned.replace(/[.,]/g, "");
    }
  }
  const n = Number(normalized);
  return Number.isFinite(n) ? toMinor(n, currency) : null;
}
