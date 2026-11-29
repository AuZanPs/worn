import type { UserRow } from "./db/schema";

export interface Env {
  DB: D1Database;
  PHOTOS: R2Bucket;
  RATE: KVNamespace;
  EMAIL: SendEmail;

  APP_ENV: "development" | "staging" | "production";
  /** "Worn <hello@example.com>" or a bare address. */
  MAIL_FROM: string;
  CORS_ORIGINS?: string;

  REVENUECAT_WEBHOOK_AUTH: string;
  REVENUECAT_API_KEY?: string;
  SESSION_PEPPER: string;
  EXPO_ACCESS_TOKEN?: string;
}

export interface AuthContext {
  user: UserRow;
  tokenHash: string;
}

export interface AppEnv {
  Bindings: Env;
  Variables: {
    requestId: string;
    auth: AuthContext;
  };
}
