/**
 * The data layer's public surface. Screens import from "@/data" only, and
 * everything there matches these signatures. SQLite on the device is the
 * source of truth; the cloud is a Pro backup that syncs in the background.
 */
import type {
  Category,
  ClosetSummary,
  Item,
  ItemStats,
  ItemStatus,
  Outfit,
  Wear,
} from "@worn/shared";

export type ItemDraft = Omit<Item, "id" | "createdAt" | "updatedAt" | "deletedAt" | "photoKey"> & {
  id?: string;
  /** Local file uri of a freshly picked photo, copied into app storage on save. */
  photoUri?: string | null;
};

export interface ItemFilter {
  status?: ItemStatus | "all";
  category?: Category | "all";
  query?: string;
  sort?: "recent" | "most_worn" | "least_worn" | "cost_per_wear" | "idle" | "price";
}

export type LocalItem = Item & { /** file:// uri in app storage, if the photo lives on this phone */ localPhotoUri: string | null };

export interface WearDraft {
  date: string;
  itemIds: string[];
  outfitId?: string | null;
  note?: string | null;
}

export interface OutfitDraft {
  id?: string;
  name: string;
  itemIds: string[];
  notes?: string | null;
}

export interface Settings {
  currency: string;
  /** "HH:MM" local, or null when the daily reminder is off. */
  reminderTime: string | null;
  weeklyDigest: boolean;
  theme: "system" | "light" | "dark";
  hasOnboarded: boolean;
}

export type SyncStatus = "disabled" | "idle" | "syncing" | "offline" | "error";
export interface SyncState {
  status: SyncStatus;
  lastSyncedAt: number | null;
  /** Local changes not yet pushed. */
  pending: number;
  error: string | null;
}

export interface SessionState {
  status: "loading" | "signed_out" | "signed_in";
  email: string | null;
  userId: string | null;
}

export interface ProState {
  isPro: boolean;
  loading: boolean;
  /** "store" when bought in-app, "server" when the account says so, "dev" in test builds. */
  source: "none" | "store" | "server" | "dev";
}

export interface PlanPackage {
  id: "monthly" | "annual" | "lifetime";
  title: string;
  priceString: string;
  /** e.g. "per month", "per year", "once" */
  period: string;
  /** e.g. "Save 48%" against monthly, for the annual plan. */
  badge: string | null;
}

export interface DataApi {
  // Provider: wrap the root layout. Opens the database, runs migrations, starts sync.
  // export function DataProvider(props: { children: React.ReactNode }): JSX.Element

  // Live queries (re-render on any local write)
  useItems(filter?: ItemFilter): LocalItem[];
  useItem(id: string | undefined): LocalItem | null;
  useItemStats(id: string | undefined): ItemStats | null;
  /** Wear dates for one piece, newest first. */
  useItemWears(id: string | undefined): Wear[];
  /** Fits between two dates inclusive, newest first. Defaults to the last 120 days. */
  useWears(range?: { from?: string; to?: string }): Wear[];
  useWearOn(date: string): Wear | null;
  useOutfits(): Outfit[];
  useOutfit(id: string | undefined): Outfit | null;
  useSummary(windowDays?: number): ClosetSummary;
  useCalendar(days?: number): { date: string; count: number }[];
  useSettings(): Settings;
  useToday(): string;

  // Writes. All return once the local write is committed; sync happens later.
  saveItem(draft: ItemDraft): Promise<LocalItem>;
  deleteItem(id: string): Promise<void>;
  setItemStatus(id: string, status: ItemStatus, soldMinor?: number | null): Promise<void>;
  /** Adds pieces to the fit for that date, creating it if needed. */
  logWear(draft: WearDraft): Promise<Wear>;
  removeFromWear(wearId: string, itemId: string): Promise<void>;
  deleteWear(id: string): Promise<void>;
  saveOutfit(draft: OutfitDraft): Promise<Outfit>;
  deleteOutfit(id: string): Promise<void>;
  updateSettings(patch: Partial<Settings>): Promise<void>;

  // Limits
  /** False when on Free and at the item limit. */
  useCanAddItem(): { allowed: boolean; used: number; limit: number | null };

  // Photos
  pickPhoto(source: "camera" | "library"): Promise<string | null>;
  /** expo-image source for an item: local file first, then the cloud copy with auth. */
  usePhotoSource(item: LocalItem | null): { uri: string; headers?: Record<string, string> } | null;

  // Account
  useSession(): SessionState;
  requestCode(email: string): Promise<void>;
  verifyCode(email: string, code: string): Promise<void>;
  signOut(): Promise<void>;
  deleteAccount(): Promise<void>;

  // Sync
  useSyncState(): SyncState;
  syncNow(): Promise<void>;

  // Purchases (RevenueCat, test mode until keys are set)
  usePro(): ProState;
  getPackages(): Promise<PlanPackage[]>;
  purchase(id: PlanPackage["id"]): Promise<boolean>;
  restorePurchases(): Promise<boolean>;

  // Notifications
  /** Asks permission if needed. Returns false if refused. */
  setDailyReminder(time: string | null): Promise<boolean>;
  registerForPush(): Promise<string | null>;

  // Export
  /** Writes a CSV of every piece with its stats and opens the share sheet. */
  exportCsv(): Promise<void>;

  /** Fills an empty closet with a believable sample wardrobe. Dev and screenshots only. */
  seedSampleCloset(): Promise<void>;
  /** Wipes local data. Used by sign out with "remove from this phone". */
  resetLocal(): Promise<void>;
}
