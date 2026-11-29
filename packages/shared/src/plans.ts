/** Limits and product ids shared by the app and the server. */
export const FREE_ITEM_LIMIT = 60;

export const ENTITLEMENT = "pro";

export const PRODUCTS = {
  monthly: { id: "worn_pro_monthly", label: "Monthly", fallbackPrice: "$3.99" },
  annual: { id: "worn_pro_annual", label: "Yearly", fallbackPrice: "$24.99" },
  lifetime: { id: "worn_pro_lifetime", label: "Lifetime", fallbackPrice: "$49.99" },
} as const;

export const PRO_FEATURES = [
  { title: "Unlimited pieces", body: `Free keeps up to ${FREE_ITEM_LIMIT}. Pro has no cap.` },
  { title: "Sync and backup", body: "Your closet on every phone, restored if you lose one." },
  { title: "Full insights", body: "Cost per wear over time, dead stock, rotation by season." },
  { title: "Export", body: "Your whole ledger as CSV, any time." },
] as const;

export const PHOTO_MAX_BYTES = 4 * 1024 * 1024;
export const PHOTO_TYPES = ["image/jpeg", "image/webp", "image/png"] as const;
