import { useEffect } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Slot, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider, useAuth } from "@/lib/auth";
import { colors } from "@/constants/theme";
const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 15_000 } } });
function AuthGate() {
  const { user, loading } = useAuth(); const segments = useSegments(); const router = useRouter();
  useEffect(() => { if (loading) return; const inProtected = segments[0] === "(app)"; if (!user && inProtected) router.replace("/sign-in"); else if (user && !inProtected) router.replace("/"); }, [user, loading, segments, router]);
  return (<><Slot />{loading && (<View style={styles.splash}><ActivityIndicator color={colors.gold} size="large" /></View>)}</>);
}
export default function RootLayout() { return (<QueryClientProvider client={queryClient}><AuthProvider><StatusBar style="light" /><AuthGate /></AuthProvider></QueryClientProvider>); }
const styles = StyleSheet.create({ splash: { ...StyleSheet.absoluteFillObject, backgroundColor: colors.charcoal, alignItems: "center", justifyContent: "center" } });
