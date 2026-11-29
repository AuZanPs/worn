import type { Settings } from "./contract";

const THEMES: Settings["theme"][] = ["system", "light", "dark"];

export function defaultSettings(currency: string): Settings {
  return {
    currency: /^[A-Za-z]{3}$/.test(currency) ? currency.toUpperCase() : "USD",
    reminderTime: null,
    weeklyDigest: true,
    theme: "system",
    hasOnboarded: false,
  };
}

/** Read stored settings leniently: anything missing or malformed falls back to the default. */
export function parseSettings(json: string | null | undefined, defaults: Settings): Settings {
  if (!json) return defaults;
  let raw: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(json);
    if (!parsed || typeof parsed !== "object") return defaults;
    raw = parsed as Record<string, unknown>;
  } catch {
    return defaults;
  }
  return {
    currency: typeof raw.currency === "string" && /^[A-Z]{3}$/.test(raw.currency) ? raw.currency : defaults.currency,
    reminderTime:
      raw.reminderTime === null
        ? null
        : typeof raw.reminderTime === "string" && /^\d{2}:\d{2}$/.test(raw.reminderTime)
          ? raw.reminderTime
          : defaults.reminderTime,
    weeklyDigest: typeof raw.weeklyDigest === "boolean" ? raw.weeklyDigest : defaults.weeklyDigest,
    theme: THEMES.includes(raw.theme as Settings["theme"]) ? (raw.theme as Settings["theme"]) : defaults.theme,
    hasOnboarded: typeof raw.hasOnboarded === "boolean" ? raw.hasOnboarded : defaults.hasOnboarded,
  };
}

export function mergeSettings(current: Settings, patch: Partial<Settings>): Settings {
  const next = { ...current };
  for (const key of Object.keys(patch) as (keyof Settings)[]) {
    const value = patch[key];
    if (value !== undefined) (next as Record<keyof Settings, unknown>)[key] = value;
  }
  next.currency = next.currency.toUpperCase();
  return next;
}
