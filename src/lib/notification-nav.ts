import { useEffect } from "react";
import { useRouter } from "expo-router";
import * as Notifications from "expo-notifications";

let lastHandledId: string | null = null;

function routeFor(data: unknown): string | null {
  const d = data as { type?: string; id?: string } | undefined;
  if (d?.type === "workflow" && typeof d.id === "string") return `/workflow/${d.id}`;
  return null;
}

export function useNotificationNavigation() {
  const router = useRouter();
  const response = Notifications.useLastNotificationResponse();

  useEffect(() => {
    if (!response) return;
    if (response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    const id = response.notification.request.identifier;
    if (lastHandledId === id) return;
    lastHandledId = id;
    const route = routeFor(response.notification.request.content.data);
    if (route) router.push(route);
  }, [response, router]);
}
