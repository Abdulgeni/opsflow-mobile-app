import { useEffect } from "react";
import { ActivityIndicator, AppState, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { Slot, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { focusManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider, useAuth } from "@/lib/auth";
import { colors, serif } from "@/constants/theme";
import { usePushRegistration } from "@/lib/push";
import { useNotificationNavigation } from "@/lib/notification-nav";

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 15_000 } },
});

export function ErrorBoundary({ error, retry }: { error: Error; retry: () => void | Promise<void> }) {
  return (
    <View style={styles.errorScreen}>
      <Text style={styles.errorTitle}>Something went wrong</Text>
      <Text style={styles.errorBody}>{error.message}</Text>
      <Pressable style={styles.errorBtn} onPress={retry}>
        <Text style={styles.errorBtnText}>Try again</Text>
      </Pressable>
    </View>
  );
}

function AuthGate() {
  const { user, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  usePushRegistration();
  useNotificationNavigation();

  useEffect(() => {
    if (loading) return;
    const inProtected = segments[0] === "(app)";
    if (!user && inProtected) router.replace("/sign-in");
    else if (user && !inProtected) router.replace("/");
  }, [user, loading, segments, router]);

  return (
    <>
      <Slot />
      {loading && (
        <View style={styles.splash}>
          <ActivityIndicator color={colors.gold} size="large" />
        </View>
      )}
    </>
  );
}

export default function RootLayout() {
  useEffect(() => {
    const sub = AppState.addEventListener("change", (status) => {
      if (Platform.OS !== "web") focusManager.setFocused(status === "active");
    });
    return () => sub.remove();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <StatusBar style="light" />
        <AuthGate />
      </AuthProvider>
    </QueryClientProvider>
  );
}

const styles = StyleSheet.create({
  splash: { ...StyleSheet.absoluteFillObject, backgroundColor: colors.charcoal, alignItems: "center", justifyContent: "center" },
  errorScreen: { flex: 1, backgroundColor: colors.ivory, alignItems: "center", justifyContent: "center", padding: 28 },
  errorTitle: { fontFamily: serif, fontSize: 22, fontWeight: "700", color: colors.ink },
  errorBody: { color: colors.muted, textAlign: "center", marginTop: 8, marginBottom: 20 },
  errorBtn: { backgroundColor: colors.charcoal, borderRadius: 10, paddingHorizontal: 22, paddingVertical: 12 },
  errorBtnText: { color: colors.white, fontWeight: "600" },
});
