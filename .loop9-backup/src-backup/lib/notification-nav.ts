import { useEffect } from "react";
import { useRouter } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import * as Notifications from "expo-notifications";
import { markNotificationRead } from "./notifications";

let lastHandledId: string | null = null;

export function useNotificationNavigation() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const response = Notifications.useLastNotificationResponse();

  useEffect(() => {
    if (!response) return;
    if (response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;

    const requestId = response.notification.request.identifier;
    if (lastHandledId === requestId) return;
    lastHandledId = requestId;

    const data = response.notification.request.content.data as
      | { type?: string; id?: string; notificationId?: string }
      | undefined;

    if (typeof data?.notificationId === "string") {
      markNotificationRead(data.notificationId)
        .catch(() => {})
        .finally(() => queryClient.invalidateQueries({ queryKey: ["notifications"] }));
    }
    if (data?.type === "workflow" && typeof data.id === "string") router.push(`/workflow/${data.id}`);
  }, [response, router, queryClient]);
}
