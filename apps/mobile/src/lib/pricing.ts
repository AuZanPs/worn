import { PRODUCTS } from "@worn/shared";
import type { PlanPackage } from "../data/contract";

export const FALLBACK_ANNUAL_BADGE = "Save 48%";

const PERIODS: Record<PlanPackage["id"], string> = {
  monthly: "per month",
  annual: "per year",
  lifetime: "once",
};

/**
 * "Save 48%" for the annual plan against twelve months of monthly. Returns
 * null when the annual plan is not actually cheaper, so we never advertise
 * a saving that is not there.
 */
export function annualSavingsBadge(monthlyPrice: number | null | undefined, annualPrice: number | null | undefined): string | null {
  if (!monthlyPrice || !annualPrice || monthlyPrice <= 0 || annualPrice <= 0) return FALLBACK_ANNUAL_BADGE;
  const saving = 1 - annualPrice / (monthlyPrice * 12);
  const percent = Math.round(saving * 100);
  return percent >= 1 ? `Save ${percent}%` : null;
}

export function planPeriod(id: PlanPackage["id"]): string {
  return PERIODS[id];
}

/** Packages shown before the store answers, or in builds without store keys. */
export function fallbackPackages(): PlanPackage[] {
  const parse = (price: string) => Number(price.replace(/[^\d.]/g, ""));
  return (["monthly", "annual", "lifetime"] as const).map((id) => ({
    id,
    title: PRODUCTS[id].label,
    priceString: PRODUCTS[id].fallbackPrice,
    period: PERIODS[id],
    badge:
      id === "annual"
        ? annualSavingsBadge(parse(PRODUCTS.monthly.fallbackPrice), parse(PRODUCTS.annual.fallbackPrice))
        : null,
  }));
}
