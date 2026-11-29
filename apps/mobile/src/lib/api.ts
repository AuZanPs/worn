import { apiError } from "@worn/shared";
import * as SecureStore from "expo-secure-store";
import type { z } from "zod";
import { API_URL } from "./config";

export { API_URL };

/** An error from the Worn API, or from failing to reach it. */
export class ApiError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
  }

  /** True when retrying later might work: no connection, a timeout, or the server having a bad moment. */
  get transient(): boolean {
    return this.status === 0 || this.status === 429 || this.status >= 500;
  }
}

const TOKEN_KEY = "worn.session";

export interface StoredSession {
  token: string;
  expiresAt: number;
  user: { id: string; email: string; pro: boolean };
}

let cached: StoredSession | null | undefined;

export async function loadSession(): Promise<StoredSession | null> {
  if (cached !== undefined) return cached;
  try {
    const raw = await SecureStore.getItemAsync(TOKEN_KEY);
    const parsed = raw ? (JSON.parse(raw) as StoredSession) : null;
    cached = parsed && parsed.token && parsed.expiresAt > Date.now() ? parsed : null;
  } catch {
    cached = null;
  }
  return cached;
}

export async function saveSession(session: StoredSession | null): Promise<void> {
  cached = session;
  if (session) await SecureStore.setItemAsync(TOKEN_KEY, JSON.stringify(session));
  else await SecureStore.deleteItemAsync(TOKEN_KEY);
}

export function currentToken(): string | null {
  return cached?.token ?? null;
}

export function authHeaders(): Record<string, string> {
  const token = currentToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

let onUnauthorized: (() => void) | null = null;

/** Called when a signed-in request comes back 401, so the session can be dropped. */
export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorized = handler;
}

export interface RequestOptions<T> {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
  /** Validate the response. Without it the parsed JSON is returned unchecked. */
  schema?: z.ZodType<T>;
  timeoutMs?: number;
  /** Defaults to true: attach the session token when there is one. */
  auth?: boolean;
}

export async function apiRequest<T = unknown>(path: string, opts: RequestOptions<T> = {}): Promise<T> {
  const { method = opts.body === undefined ? "GET" : "POST", body, schema, timeoutMs = 15_000, auth = true } = opts;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (auth) Object.assign(headers, authHeaders());

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (e) {
    const aborted = controller.signal.aborted;
    throw new ApiError(
      aborted ? "timeout" : "network",
      aborted ? "The server took too long to answer." : "Could not reach the server.",
      0,
    );
  } finally {
    clearTimeout(timer);
  }

  const text = await res.text();
  let json: unknown = null;
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      json = null;
    }
  }

  if (!res.ok) {
    if (res.status === 401 && auth && currentToken()) onUnauthorized?.();
    throw toApiError(res.status, json);
  }
  if (!schema) return json as T;
  const parsed = schema.safeParse(json);
  if (!parsed.success) throw new ApiError("bad_response", "The server sent something unexpected.", res.status);
  return parsed.data;
}

export function toApiError(status: number, json: unknown): ApiError {
  const parsed = apiError.safeParse(json);
  if (parsed.success) return new ApiError(parsed.data.error.code, parsed.data.error.message, status);
  return new ApiError(status >= 500 ? "server_error" : "http_error", `Request failed (${status}).`, status);
}
