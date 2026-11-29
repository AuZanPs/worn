import { ENTITLEMENT, PRODUCTS } from "@worn/shared";
import type { UserRow } from "../db/schema";

export type ProSource = UserRow["proSource"];

export function storeToSource(store: string | null | undefined): ProSource {
  switch ((store ?? "").toUpperCase()) {
    case "APP_STORE":
    case "MAC_APP_STORE":
      return "app_store";
    case "PLAY_STORE":
      return "play_store";
    default:
      // Promotional grants, the RevenueCat test store and anything web-based.
      return "promo";
  }
}

const LIFETIME_ID = PRODUCTS.lifetime.id;
const PRODUCT_IDS = new Set<string>(Object.values(PRODUCTS).map((p) => p.id));

export function isLifetime(productId: string | null | undefined): boolean {
  return productId === LIFETIME_ID;
}

/** An event concerns Worn Pro if it names the entitlement, or, failing that, one of our products. */
export function concernsPro(event: { entitlement_ids?: string[] | null; entitlement_id?: string | null; product_id?: string | null }) {
  if (Array.isArray(event.entitlement_ids)) return event.entitlement_ids.includes(ENTITLEMENT);
  if (event.entitlement_id) return event.entitlement_id === ENTITLEMENT;
  return event.product_id ? PRODUCT_IDS.has(event.product_id) : false;
}

interface SubscriberResponse {
  subscriber?: {
    entitlements?: Record<string, { expires_date: string | null; product_identifier: string }>;
    subscriptions?: Record<string, { store?: string }>;
    non_subscriptions?: Record<string, { store?: string }[]>;
  };
}

export interface Entitlement {
  pro: boolean;
  proSource: ProSource;
  proExpiresAt: number | null;
}

/** Reads the subscriber straight from RevenueCat, for when a webhook was missed. */
export async function fetchEntitlement(
  apiKey: string,
  appUserId: string,
  now = Date.now(),
  fetchImpl: typeof fetch = fetch,
): Promise<Entitlement | null> {
  const res = await fetchImpl(`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(appUserId)}`, {
    headers: { authorization: `Bearer ${apiKey}`, accept: "application/json" },
  });
  if (!res.ok) throw new Error(`RevenueCat responded ${res.status}`);
  const sub = ((await res.json()) as SubscriberResponse).subscriber;
  const ent = sub?.entitlements?.[ENTITLEMENT];
  if (!ent) return { pro: false, proSource: "none", proExpiresAt: null };
  const expires = ent.expires_date ? Date.parse(ent.expires_date) : null;
  const store =
    sub?.subscriptions?.[ent.product_identifier]?.store ?? sub?.non_subscriptions?.[ent.product_identifier]?.[0]?.store;
  const active = expires === null || expires > now;
  return { pro: active, proSource: active ? storeToSource(store) : "none", proExpiresAt: expires };
}
