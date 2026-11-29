import Constants from "expo-constants";

type Extra = {
  apiUrl?: string;
  revenueCat?: { ios?: string; android?: string };
  eas?: { projectId?: string };
};

function extra(): Extra {
  return (Constants.expoConfig?.extra ?? {}) as Extra;
}

export const API_URL = (extra().apiUrl ?? "http://localhost:8787").replace(/\/+$/, "");

export function revenueCatKeys(): { ios: string | null; android: string | null } {
  const keys = extra().revenueCat ?? {};
  return { ios: keys.ios ?? null, android: keys.android ?? null };
}

export function easProjectId(): string | null {
  return extra().eas?.projectId ?? Constants.easConfig?.projectId ?? null;
}

/** Placeholder values in app config mean "not set up yet". */
export function isPlaceholder(value: string | null | undefined): boolean {
  return !value || value.startsWith("REPLACE");
}
