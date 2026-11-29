import type { EntityKind, Outfit, Wear } from "@worn/shared";
import type { LocalItem, ProState, SessionState, Settings, SyncState } from "./contract";
import type { PhotoMeta } from "./rows";
import { defaultSettings } from "./settings";

type Listener = () => void;

export interface Signal<T> {
  get(): T;
  set(next: T | ((prev: T) => T)): void;
  subscribe(listener: Listener): () => void;
}

/** A value with subscribers, shaped for useSyncExternalStore. */
export function createSignal<T>(initial: T, equals: (a: T, b: T) => boolean = Object.is): Signal<T> {
  let value = initial;
  const listeners = new Set<Listener>();
  return {
    get: () => value,
    set(next) {
      const resolved = typeof next === "function" ? (next as (prev: T) => T)(value) : next;
      if (equals(value, resolved)) return;
      value = resolved;
      for (const l of [...listeners]) l();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export function shallowEqual<T extends object>(a: T, b: T): boolean {
  if (a === b) return true;
  const ka = Object.keys(a) as (keyof T)[];
  if (ka.length !== Object.keys(b).length) return false;
  return ka.every((k) => Object.is(a[k], b[k]));
}

/**
 * The in-memory copy of the database. Every committed write lands here so
 * screens read from memory, never from SQLite on render.
 */
export interface Tables {
  items: Map<string, LocalItem>;
  photoMeta: Map<string, PhotoMeta>;
  outfits: Map<string, Outfit>;
  wears: Map<string, Wear>;
}

export interface Patch {
  items?: LocalItem[];
  photoMeta?: [string, PhotoMeta][];
  outfits?: Outfit[];
  wears?: Wear[];
}

export interface DataStore {
  tables: Tables;
  /** Bumped on every commit; hooks memoize on it. */
  version: Signal<number>;
  ready: Signal<boolean>;
  apply(patch: Patch, origin: "local" | "remote" | "load"): void;
  replaceAll(next: Tables): void;
  onLocalWrite(listener: Listener): () => void;
  updatedAt(kind: EntityKind, id: string): number | undefined;
}

export function emptyTables(): Tables {
  return { items: new Map(), photoMeta: new Map(), outfits: new Map(), wears: new Map() };
}

export function createDataStore(): DataStore {
  const tables = emptyTables();
  const version = createSignal(0);
  const ready = createSignal(false);
  const localListeners = new Set<Listener>();

  const store: DataStore = {
    tables,
    version,
    ready,
    apply(patch, origin) {
      for (const i of patch.items ?? []) tables.items.set(i.id, i);
      for (const [id, meta] of patch.photoMeta ?? []) tables.photoMeta.set(id, meta);
      for (const o of patch.outfits ?? []) tables.outfits.set(o.id, o);
      for (const w of patch.wears ?? []) tables.wears.set(w.id, w);
      version.set((v) => v + 1);
      if (origin === "local") for (const l of [...localListeners]) l();
    },
    replaceAll(next) {
      tables.items = next.items;
      tables.photoMeta = next.photoMeta;
      tables.outfits = next.outfits;
      tables.wears = next.wears;
      version.set((v) => v + 1);
    },
    onLocalWrite(listener) {
      localListeners.add(listener);
      return () => localListeners.delete(listener);
    },
    updatedAt(kind, id) {
      return tables[kind].get(id)?.updatedAt;
    },
  };
  return store;
}

export const store = createDataStore();

export const settingsSignal = createSignal<Settings>(defaultSettings("USD"), shallowEqual);
export const sessionSignal = createSignal<SessionState>({ status: "loading", email: null, userId: null }, shallowEqual);
export const syncSignal = createSignal<SyncState>(
  { status: "disabled", lastSyncedAt: null, pending: 0, error: null },
  shallowEqual,
);

/** Where Pro can come from. usePro folds these into one ProState. */
export interface ProSources {
  loading: boolean;
  store: boolean;
  server: boolean;
  dev: boolean;
}
export const proSignal = createSignal<ProSources>({ loading: true, store: false, server: false, dev: false }, shallowEqual);

export function resolvePro(p: ProSources): ProState {
  const source: ProState["source"] = p.store ? "store" : p.server ? "server" : p.dev ? "dev" : "none";
  return { isPro: source !== "none", loading: p.loading, source };
}
