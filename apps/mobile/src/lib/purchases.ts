import { ENTITLEMENT, PRODUCTS } from "@worn/shared";
import { Platform } from "react-native";
import Purchases, { type CustomerInfo, type PurchasesPackage } from "react-native-purchases";
import type { PlanPackage } from "../data/contract";
import { isPlaceholder, revenueCatKeys } from "./config";
import { annualSavingsBadge, fallbackPackages, planPeriod } from "./pricing";

function platformKey(): string | null {
  const keys = revenueCatKeys();
  return Platform.OS === "ios" ? keys.ios : Platform.OS === "android" ? keys.android : null;
}

/**
 * Without real store keys the app runs in test mode: nothing touches the
 * native SDK, the paywall shows list prices, and purchases only succeed in
 * development builds.
 */
export const purchasesTestMode = isPlaceholder(platformKey());

let configured = false;

export function hasPro(info: CustomerInfo | null | undefined): boolean {
  return Boolean(info?.entitlements.active[ENTITLEMENT]);
}

/** Configure once. The listener hears every entitlement change, including renewals and refunds. */
export async function configurePurchases(onChange: (pro: boolean) => void): Promise<boolean> {
  if (purchasesTestMode) return false;
  if (!configured) {
    Purchases.configure({ apiKey: platformKey()! });
    Purchases.addCustomerInfoUpdateListener((info) => onChange(hasPro(info)));
    configured = true;
  }
  try {
    onChange(hasPro(await Purchases.getCustomerInfo()));
  } catch {
    // Offline at launch is normal; the listener catches up later.
  }
  return true;
}

export async function purchasesLogIn(userId: string): Promise<boolean | null> {
  if (!configured) return null;
  try {
    const { customerInfo } = await Purchases.logIn(userId);
    return hasPro(customerInfo);
  } catch {
    return null;
  }
}

export async function purchasesLogOut(): Promise<void> {
  if (!configured) return;
  try {
    if (!(await Purchases.isAnonymous())) await Purchases.logOut();
  } catch {
    // Logging out an anonymous user throws; nothing to undo.
  }
}

const PACKAGE_IDS: Record<PlanPackage["id"], string> = {
  monthly: PRODUCTS.monthly.id,
  annual: PRODUCTS.annual.id,
  lifetime: PRODUCTS.lifetime.id,
};

let storePackages: Map<PlanPackage["id"], PurchasesPackage> | null = null;

async function loadStorePackages(): Promise<Map<PlanPackage["id"], PurchasesPackage>> {
  const offerings = await Purchases.getOfferings();
  const current = offerings.current;
  const found = new Map<PlanPackage["id"], PurchasesPackage>();
  if (!current) return found;
  const byProduct = (productId: string) =>
    current.availablePackages.find((p) => p.product.identifier === productId || p.product.identifier.startsWith(`${productId}:`));
  const monthly = current.monthly ?? byProduct(PACKAGE_IDS.monthly);
  const annual = current.annual ?? byProduct(PACKAGE_IDS.annual);
  const lifetime = current.lifetime ?? byProduct(PACKAGE_IDS.lifetime);
  if (monthly) found.set("monthly", monthly);
  if (annual) found.set("annual", annual);
  if (lifetime) found.set("lifetime", lifetime);
  storePackages = found;
  return found;
}

export async function fetchPackages(): Promise<PlanPackage[]> {
  if (purchasesTestMode || !configured) return fallbackPackages();
  let found: Map<PlanPackage["id"], PurchasesPackage>;
  try {
    found = await loadStorePackages();
  } catch {
    return fallbackPackages();
  }
  if (found.size === 0) return fallbackPackages();
  const monthly = found.get("monthly")?.product.price;
  const annual = found.get("annual")?.product.price;
  return fallbackPackages().map((fallback) => {
    const pkg = found.get(fallback.id);
    if (!pkg) return fallback;
    return {
      id: fallback.id,
      title: fallback.title,
      priceString: pkg.product.priceString,
      period: planPeriod(fallback.id),
      badge: fallback.id === "annual" ? annualSavingsBadge(monthly, annual) : null,
    };
  });
}

/** Resolves true when the purchase unlocked Pro, false if the buyer backed out. */
export async function buyPackage(id: PlanPackage["id"]): Promise<boolean> {
  const packages = storePackages ?? (await loadStorePackages());
  const pkg = packages.get(id);
  if (!pkg) throw Object.assign(new Error("That plan is not available right now."), { code: "plan_unavailable" });
  try {
    const { customerInfo } = await Purchases.purchasePackage(pkg);
    return hasPro(customerInfo);
  } catch (e) {
    const err = e as { userCancelled?: boolean | null; code?: string };
    if (err.userCancelled || err.code === Purchases.PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR) return false;
    throw e;
  }
}

export async function restoreStorePurchases(): Promise<boolean> {
  return hasPro(await Purchases.restorePurchases());
}
