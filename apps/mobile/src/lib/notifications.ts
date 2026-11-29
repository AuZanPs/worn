import { registerDevice } from "@worn/shared";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { apiRequest, currentToken } from "./api";
import { easProjectId } from "./config";
import { parseClock, utcOffsetMinutes } from "./dates";

const REMINDER_ID = "daily-reminder";
const CHANNEL_ID = "reminders";
export const LOG_URL = "worn://log";

let handlerSet = false;

/** Show reminders as a banner even with the app open; never badge the icon. */
export function installNotificationHandler(): void {
  if (handlerSet) return;
  handlerSet = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

async function ensureChannel(): Promise<void> {
  if (Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: "Reminders",
    description: "The daily nudge to log what you wore.",
    importance: Notifications.AndroidImportance.DEFAULT,
    showBadge: false,
  });
}

async function ensurePermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const asked = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowSound: true, allowBadge: false },
  });
  return asked.granted;
}

/** Schedules (or with null, cancels) the daily "log today's fit" reminder. False if permission was refused. */
export async function scheduleDailyReminder(time: string | null): Promise<boolean> {
  await Notifications.cancelScheduledNotificationAsync(REMINDER_ID).catch(() => undefined);
  if (time === null) return true;
  const clock = parseClock(time);
  if (!clock) throw new Error(`Reminder time must be HH:MM, got "${time}".`);
  if (!(await ensurePermission())) return false;
  await ensureChannel();
  await Notifications.scheduleNotificationAsync({
    identifier: REMINDER_ID,
    content: {
      title: "Log today's fit",
      body: "Tap to add what you're wearing.",
      data: { url: LOG_URL },
      sound: false,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: clock.hour,
      minute: clock.minute,
      channelId: CHANNEL_ID,
    },
  });
  return true;
}

/** worn://log -> /log, so the router can take it. */
export function pathFromUrl(url: unknown): string | null {
  if (typeof url !== "string") return null;
  const match = /^worn:\/\/\/?(.*)$/.exec(url);
  if (!match) return null;
  return `/${match[1]}`;
}

/**
 * Calls back with the in-app path whenever a notification is tapped,
 * including the tap that cold-started the app.
 */
export function onNotificationOpen(open: (path: string) => void): () => void {
  const handle = (response: Notifications.NotificationResponse | null) => {
    const path = pathFromUrl(response?.notification.request.content.data?.url);
    if (path) open(path);
  };
  handle(Notifications.getLastNotificationResponse());
  const sub = Notifications.addNotificationResponseReceivedListener(handle);
  return () => sub.remove();
}

/**
 * Gets the Expo push token and tells the API about this phone, so the
 * weekly digest can reach it. Null on simulators, without a project id, or
 * when permission is refused.
 */
export async function registerPushToken(digest: boolean): Promise<string | null> {
  if (!Device.isDevice) return null;
  if (Platform.OS !== "ios" && Platform.OS !== "android") return null;
  const projectId = easProjectId();
  if (!projectId || projectId.startsWith("REPLACE")) return null;
  try {
    if (!(await ensurePermission())) return null;
    await ensureChannel();
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    if (currentToken()) {
      const body = registerDevice.parse({
        expoPushToken: token,
        platform: Platform.OS,
        utcOffsetMinutes: utcOffsetMinutes(),
        digest,
      });
      await apiRequest("/v1/devices", { method: "POST", body });
    }
    return token;
  } catch {
    return null;
  }
}
