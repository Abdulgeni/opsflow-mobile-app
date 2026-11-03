import { useEffect } from "react";
import { Platform } from "react-native";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import * as SecureStore from "expo-secure-store";
import Constants from "expo-constants";
import { api } from "./api";

const PUSH_KEY = "opsflow_push_token";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export type PushResult =
  | { ok: true; token: string }
  | { ok: false; reason: "not-device" | "denied" | "no-project-id" | "error"; message?: string };

export async function getPushToken(): Promise<PushResult> {
  if (!Device.isDevice) return { ok: false, reason: "not-device" };

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "Workflow alerts",
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#C5A059",
    });
  }

  const existing = await Notifications.getPermissionsAsync();
  let granted = existing.granted;
  if (!granted) granted = (await Notifications.requestPermissionsAsync()).granted;
  if (!granted) return { ok: false, reason: "denied" };

  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId ?? "local-dev-build";
  
  try {
    const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
    return { ok: true, token: data };
  } catch (e) {
    return { ok: false, reason: "error", message: e instanceof Error ? e.message : String(e) };
  }
}

const registerPushToken = (token: string) =>
  api("/notifications/push-token", { method: "POST", body: JSON.stringify({ token, platform: Platform.OS }) });

const unregisterPushToken = (token: string) =>
  api("/notifications/push-token/remove", { method: "POST", body: JSON.stringify({ token }) });

export async function enablePush(): Promise<PushResult> {
  const result = await getPushToken();
  if (!result.ok) return result;
  await registerPushToken(result.token);
  await SecureStore.setItemAsync(PUSH_KEY, result.token);
  if (__DEV__) console.log("Expo push token:", result.token);
  return result;
}

export function describePushFailure(r: Extract<PushResult, { ok: false }>): string {
  switch (r.reason) {
    case "not-device": return "Push notifications only work on a physical phone.";
    case "denied": return "Notifications are blocked for OpsFlow. Turn them on in your phone's settings.";
    case "no-project-id": return "This build isn't linked to an EAS project.";
    default: return r.message ?? "Couldn't get a push token.";
  }
}

export async function unregisterStoredPushToken() {
  try {
    const token = await SecureStore.getItemAsync(PUSH_KEY);
    if (!token) return;
    await Promise.race([unregisterPushToken(token), new Promise((resolve) => setTimeout(resolve, 4000))]);
  } catch {} finally {
    await SecureStore.deleteItemAsync(PUSH_KEY).catch(() => {});
  }
}

export function usePushRegistration() {
  useEffect(() => {
    enablePush().then((r) => {
      if (!r.ok) console.log("Push not enabled:", r.reason, r.message ?? "");
    }).catch((e) => console.warn("Push registration failed:", e));
  }, []);
}
