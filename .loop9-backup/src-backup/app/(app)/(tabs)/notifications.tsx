import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AppNotification, fetchNotifications, markAllNotificationsRead,
  markNotificationRead, notificationRoute,
} from "@/lib/notifications";
import { colors } from "@/constants/theme";

function timeAgo(iso: string) {
  const seconds = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return days < 7 ? `${days}d ago` : new Date(iso).toLocaleDateString();
}

export default function NotificationsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data, isLoading, error, refetch, isRefetching } = useQuery({
    queryKey: ["notifications"],
    queryFn: fetchNotifications,
  });

  const settle = () => queryClient.invalidateQueries({ queryKey: ["notifications"] });

  const markRead = useMutation({
    mutationFn: markNotificationRead,
    onMutate: (id: string) => {
      queryClient.setQueryData<AppNotification[]>(["notifications"], (old) =>
        old?.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
      );
    },
    onSettled: settle,
  });

  const markAll = useMutation({
    mutationFn: markAllNotificationsRead,
    onMutate: () => {
      queryClient.setQueryData<AppNotification[]>(["notifications"], (old) =>
        old?.map((n) => ({ ...n, isRead: true })),
      );
    },
    onSettled: settle,
  });

  const unread = data?.filter((n) => !n.isRead).length ?? 0;

  if (isLoading) {
    return <View style={styles.center}><ActivityIndicator color={colors.gold} size="large" /></View>;
  }
  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{(error as Error).message}</Text>
        <Pressable style={styles.retry} onPress={() => refetch()}>
          <Text style={styles.retryText}>Retry</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.headerText}>{unread > 0 ? `${unread} unread` : "All caught up"}</Text>
        {unread > 0 && (
          <Pressable onPress={() => markAll.mutate()} hitSlop={8}>
            <Text style={styles.markAll}>Mark all read</Text>
          </Pressable>
        )}
      </View>

      <FlatList
        data={data}
        keyExtractor={(n) => n.id}
        refreshing={isRefetching}
        onRefresh={() => refetch()}
        contentContainerStyle={{ paddingBottom: 24 }}
        ListEmptyComponent={<Text style={styles.empty}>No notifications yet.</Text>}
        renderItem={({ item }) => {
          const route = notificationRoute(item);
          return (
            <Pressable
              style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}
              onPress={() => {
                if (!item.isRead) markRead.mutate(item.id);
                if (route) router.push(route);
              }}
            >
              <View style={[styles.dot, item.isRead && { backgroundColor: "transparent" }]} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.message, !item.isRead && styles.messageUnread]}>{item.message}</Text>
                <Text style={styles.time}>{timeAgo(item.createdAt)}</Text>
              </View>
              {route && <Text style={styles.chevron}>›</Text>}
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ivory, paddingHorizontal: 16 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.ivory },
  errorText: { color: colors.danger, textAlign: "center", marginBottom: 12, paddingHorizontal: 24 },
  retry: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8, backgroundColor: colors.charcoal },
  retryText: { color: colors.white, fontWeight: "600" },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 14 },
  headerText: { color: colors.muted, fontSize: 13 },
  markAll: { color: colors.gold, fontWeight: "600", fontSize: 13 },
  empty: { textAlign: "center", color: colors.muted, marginTop: 40 },
  row: {
    flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: colors.white,
    borderRadius: 12, borderWidth: 1, borderColor: colors.border, padding: 14, marginBottom: 10,
  },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.gold },
  message: { color: colors.ink, fontSize: 14, lineHeight: 20 },
  messageUnread: { fontWeight: "700" },
  time: { color: colors.muted, fontSize: 12, marginTop: 3 },
  chevron: { color: colors.muted, fontSize: 24 },
});
