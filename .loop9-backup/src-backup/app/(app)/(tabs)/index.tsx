import { useState } from "react";
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { fetchProperties } from "@/lib/properties";
import { useDebounced } from "@/lib/hooks";
import { StatusBadge, statusLabel } from "@/components/StatusBadge";
import { colors, serif } from "@/constants/theme";
const FILTERS = ["ALL", "AVAILABLE", "OCCUPIED", "UNDER_MAINTENANCE", "DECOMMISSIONED"] as const;
export default function PropertiesScreen() {
  const router = useRouter(); const [search, setSearch] = useState(""); const [status, setStatus] = useState<(typeof FILTERS)[number]>("ALL"); const [refreshing, setRefreshing] = useState(false); const debouncedSearch = useDebounced(search);
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["properties", { search: debouncedSearch, status }], queryFn: () => fetchProperties({ search: debouncedSearch, status: status === "ALL" ? undefined : status }), placeholderData: keepPreviousData });
  async function onRefresh() { setRefreshing(true); await refetch(); setRefreshing(false); }
  return (
    <View style={styles.screen}>
      <TextInput style={styles.search} value={search} onChangeText={setSearch} placeholder="Search properties…" placeholderTextColor={colors.muted} autoCorrect={false} clearButtonMode="while-editing" />
      <View style={{ height: 44 }}><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>{FILTERS.map((f) => { const active = f === status; return (<Pressable key={f} onPress={() => setStatus(f)} style={[styles.chip, active && styles.chipActive]}><Text style={[styles.chipText, active && styles.chipTextActive]}>{f === "ALL" ? "All" : statusLabel(f)}</Text></Pressable>); })}</ScrollView></View>
      {isLoading ? (<View style={styles.center}><ActivityIndicator color={colors.gold} size="large" /></View>) : error ? (<View style={styles.center}><Text style={styles.errorText}>{(error as Error).message}</Text><Pressable style={styles.retry} onPress={() => refetch()}><Text style={styles.retryText}>Retry</Text></Pressable></View>) : (
        <FlatList data={data} keyExtractor={(p) => p.id} refreshing={refreshing} onRefresh={onRefresh} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 24 }} ListEmptyComponent={<Text style={styles.empty}>No properties match your search.</Text>}
          renderItem={({ item }) => (<Pressable style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]} onPress={() => router.push(`/property/${item.id}`)}><Text style={styles.name}>{item.name}</Text><Text style={styles.address}>{item.address}</Text><View style={styles.rowFooter}><Text style={styles.type}>{item.type}</Text><StatusBadge status={item.status} /></View></Pressable>)} />
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ivory, paddingHorizontal: 16, paddingTop: 12 }, search: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 11, fontSize: 15, color: colors.ink },
  chips: { gap: 8, paddingVertical: 8, alignItems: "center" }, chip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white }, chipActive: { backgroundColor: colors.charcoal, borderColor: colors.charcoal }, chipText: { fontSize: 13, color: colors.ink }, chipTextActive: { color: colors.white, fontWeight: "600" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" }, errorText: { color: colors.danger, textAlign: "center", marginBottom: 12 }, retry: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8, backgroundColor: colors.charcoal }, retryText: { color: colors.white, fontWeight: "600" }, empty: { textAlign: "center", color: colors.muted, marginTop: 40 },
  row: { backgroundColor: colors.white, borderRadius: 12, borderWidth: 1, borderColor: colors.border, padding: 16, marginTop: 10 }, name: { fontFamily: serif, fontSize: 17, fontWeight: "700", color: colors.ink }, address: { color: colors.muted, marginTop: 3, fontSize: 13 }, rowFooter: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 12 }, type: { color: colors.muted, fontSize: 13 },
});
