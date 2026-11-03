import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import { getSocket } from "./socket";

export interface AppNotification {
  id: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  linkedEntityType: string | null;
  linkedEntityId: string | null;
}

export const fetchNotifications = () => api<AppNotification[]>("/notifications");
export const fetchUnreadCount = () => api<{ count: number }>("/notifications/unread-count");
export const markNotificationRead = (id: string) => api(`/notifications/${id}/read`, { method: "PATCH" });
export const markAllNotificationsRead = () => api("/notifications/read-all", { method: "PATCH" });

export function notificationRoute(n: Pick<AppNotification, "linkedEntityType" | "linkedEntityId">): string | null {
  return n.linkedEntityType === "workflow" && n.linkedEntityId ? `/workflow/${n.linkedEntityId}` : null;
}

export function useNotificationsLive() {
  const queryClient = useQueryClient();
  useEffect(() => {
    const socket = getSocket();
    const refresh = () => queryClient.invalidateQueries({ queryKey: ["notifications"] });
    socket.on("notification:new", refresh);
    socket.on("connect", refresh);
    return () => {
      socket.off("notification:new", refresh);
      socket.off("connect", refresh);
    };
  }, [queryClient]);
}
