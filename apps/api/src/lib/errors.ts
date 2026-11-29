import type { ContentfulStatusCode } from "hono/utils/http-status";

/**
 * Anything thrown as an AppError reaches the client as
 * `{ error: { code, message } }`, the shape @worn/shared calls apiError.
 * Everything else becomes a generic 500.
 */
export class AppError extends Error {
  constructor(
    readonly status: ContentfulStatusCode,
    readonly code: string,
    message: string,
    readonly headers: Record<string, string> = {},
  ) {
    super(message);
    this.name = "AppError";
  }
}

export function errorBody(code: string, message: string) {
  return { error: { code, message } };
}

export const unauthorized = () => new AppError(401, "unauthorized", "Sign in to continue.");
export const proRequired = () => new AppError(402, "pro_required", "This needs Worn Pro.");
export const notFound = (what = "Not found.") => new AppError(404, "not_found", what);
