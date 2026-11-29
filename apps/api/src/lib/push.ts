import { log } from "./log";

export const EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";
const BATCH = 100;

export interface PushMessage {
  to: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  sound?: "default" | null;
}

type Ticket =
  | { status: "ok"; id: string }
  | { status: "error"; message: string; details?: { error?: string } };

export interface PushResult {
  sent: number;
  failed: number;
  /** Tokens Expo says are gone. Their device rows should be removed. */
  unregistered: string[];
}

/**
 * Sends through Expo's push service in batches of 100, the documented cap.
 * Tickets come back in request order, which is how a failure maps to a token.
 */
export async function sendPush(
  messages: PushMessage[],
  accessToken?: string,
  fetchImpl: typeof fetch = fetch,
): Promise<PushResult> {
  const result: PushResult = { sent: 0, failed: 0, unregistered: [] };
  const headers: Record<string, string> = {
    "content-type": "application/json",
    accept: "application/json",
    "accept-encoding": "gzip, deflate",
  };
  if (accessToken) headers.authorization = `Bearer ${accessToken}`;

  for (let i = 0; i < messages.length; i += BATCH) {
    const batch = messages.slice(i, i + BATCH);
    let tickets: Ticket[];
    try {
      const res = await fetchImpl(EXPO_PUSH_URL, { method: "POST", headers, body: JSON.stringify(batch) });
      if (!res.ok) {
        log("warn", "expo push batch failed", { status: res.status, size: batch.length });
        result.failed += batch.length;
        continue;
      }
      tickets = ((await res.json()) as { data?: Ticket[] }).data ?? [];
    } catch (err) {
      log("warn", "expo push batch errored", { error: String(err), size: batch.length });
      result.failed += batch.length;
      continue;
    }
    batch.forEach((message, j) => {
      const ticket = tickets[j];
      if (ticket?.status === "ok") {
        result.sent++;
        return;
      }
      result.failed++;
      if (ticket?.status === "error" && ticket.details?.error === "DeviceNotRegistered") {
        result.unregistered.push(message.to);
      }
    });
  }
  return result;
}
