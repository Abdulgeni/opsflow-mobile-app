import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { colors } from "@/constants/theme";
import { fetchUnreadCount, useNotificationsLive } from "@/lib/notifications";

export default function TabsLayout() {
  useNotificationsLive();
  const { data } = useQuery({ queryKey: ["notifications", "unread"], queryFn: fetchUnreadCount });
  const unread = data?.count ?? 0;

  return (
    <Tabs screenOptions={{ headerStyle: { backgroundColor: colors.charcoal }, headerTintColor: colors.white, tabBarActiveTintColor: colors.gold, tabBarInactiveTintColor: colors.muted, tabBarStyle: { backgroundColor: colors.white, borderTopColor: colors.border } }}>
      <Tabs.Screen name="index" options={{ title: "Properties", tabBarIcon: ({ color, size }) => <Ionicons name="business-outline" color={(color ?? colors.muted) as string} size={size} /> }} />
      <Tabs.Screen name="workflows" options={{ title: "Workflows", tabBarIcon: ({ color, size }) => <Ionicons name="git-branch-outline" color={(color ?? colors.muted) as string} size={size} /> }} />
      <Tabs.Screen name="notifications" options={{ title: "Inbox", tabBarBadge: unread > 0 ? (unread > 99 ? "99+" : unread) : undefined, tabBarBadgeStyle: { backgroundColor: colors.gold, color: colors.charcoal }, tabBarIcon: ({ color, size }) => <Ionicons name="notifications-outline" color={(color ?? colors.muted) as string} size={size} /> }} />
      <Tabs.Screen name="account" options={{ title: "Account", tabBarIcon: ({ color, size }) => <Ionicons name="person-circle-outline" color={(color ?? colors.muted) as string} size={size} /> }} />
    </Tabs>
  );
}
