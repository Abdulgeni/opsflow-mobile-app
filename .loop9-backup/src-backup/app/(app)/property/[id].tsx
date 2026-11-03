import { useState } from "react";
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Stack, useLocalSearchParams } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createMaintenanceRequest, fetchProperty, resolveMaintenanceRequest } from "@/lib/properties";
import { useAuth } from "@/lib/auth";
import { StatusBadge } from "@/components/StatusBadge";
import { colors, serif } from "@/constants/theme";
export default function PropertyDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>(); const { user } = useAuth(); const queryClient = useQueryClient(); const [description, setDescription] = useState(""); const [refreshing, setRefreshing] = useState(false);
  const { data: property, isLoading, error, refetch } = useQuery({ queryKey: ["property", id], queryFn: () => fetchProperty(id) });
  const canRaise = user?.role === "ADMIN" || user?.role === "MANAGER" || user?.role === "STAFF"; const canResolve = user?.role === "ADMIN" || user?.role === "MANAGER";
  function refreshAll() { queryClient.invalidateQueries({ queryKey: ["property", id] }); queryClient.invalidateQueries({ queryKey: ["properties"] }); }
  const raise = useMutation({ mutationFn: () => createMaintenanceRequest(id, description.trim()), onSuccess: () => { setDescription(""); refreshAll(); }, onError: (e: Error) => Alert.alert("Couldn't raise request", e.message) });
  const resolve = useMutation({ mutationFn: (requestId: string) => resolveMaintenanceRequest(requestId), onSuccess: refreshAll, onError: (e: Error) => Alert.alert("Couldn't resolve request", e.message) });
  function confirmResolve(requestId: string) { Alert.alert("Resolve request", "Mark this maintenance request as resolved?", [{ text: "Cancel", style: "cancel" }, { text: "Resolve", onPress: () => resolve.mutate(requestId) }]); }
  async function onRefresh() { setRefreshing(true); await refetch(); setRefreshing(false); }
  if (isLoading) return <View style={styles.center}><ActivityIndicator color={colors.gold} size="large" /></View>;
  if (error || !property) return (<View style={styles.center}><Text style={{ color: colors.danger, textAlign: "center", marginBottom: 12 }}>{(error as Error)?.message ?? "Property not found."}</Text><Pressable style={styles.primaryBtn} onPress={() => refetch()}><Text style={styles.primaryBtnText}>Retry</Text></Pressable></View>);
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Stack.Screen options={{ title: property.name }} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.gold} />}>
        <View style={styles.card}><Text style={styles.title}>{property.name}</Text><Text style={styles.muted}>{property.address}</Text><View style={styles.metaRow}><Text style={styles.muted}>{property.type}</Text><StatusBadge status={property.status} /></View></View>
        <Text style={styles.sectionTitle}>Maintenance requests</Text>
        <View style={styles.card}>
          {property.maintenanceRequests.length === 0 ? (<Text style={styles.muted}>No maintenance requests.</Text>) : (property.maintenanceRequests.map((m, i) => (
            <View key={m.id} style={[styles.requestRow, i > 0 && styles.divider]}>
              <Text style={styles.requestText}>{m.description}</Text>
              <View style={styles.metaRow}><Text style={styles.small}>{new Date(m.createdAt).toLocaleDateString()}</Text><StatusBadge status={m.status} /></View>
              {canResolve && m.status !== "RESOLVED" && (<Pressable style={styles.resolveBtn} onPress={() => confirmResolve(m.id)} disabled={resolve.isPending && resolve.variables === m.id}><Text style={styles.resolveText}>{resolve.isPending && resolve.variables === m.id ? "Resolving…" : "Mark resolved"}</Text></Pressable>)}
            </View>
          )))}
        </View>
        {canRaise && (<><Text style={styles.sectionTitle}>Raise a request</Text><View style={styles.card}><TextInput style={styles.textArea} value={description} onChangeText={setDescription} placeholder="Describe the issue…" placeholderTextColor={colors.muted} multiline /><Text style={styles.hint}>Raising a request marks this property as Under Maintenance until its last open request is resolved.</Text><Pressable style={[styles.primaryBtn, (!description.trim() || raise.isPending) && { opacity: 0.5 }]} onPress={() => raise.mutate()} disabled={!description.trim() || raise.isPending}>{raise.isPending ? (<ActivityIndicator color={colors.white} />) : (<Text style={styles.primaryBtnText}>Submit request</Text>)}</Pressable></View></>)}
        <Text style={styles.sectionTitle}>Linked clients</Text>
        <View style={styles.card}>{property.occupancyRecords?.length ? (property.occupancyRecords.map((r) => (<Text key={r.id} style={styles.requestText}>{r.client.name}</Text>))) : (<Text style={styles.muted}>No linked clients.</Text>)}</View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 }, content: { padding: 16, paddingBottom: 40 }, card: { backgroundColor: colors.white, borderRadius: 12, borderWidth: 1, borderColor: colors.border, padding: 16 }, title: { fontFamily: serif, fontSize: 22, fontWeight: "700", color: colors.ink }, muted: { color: colors.muted, fontSize: 14, marginTop: 2 }, small: { color: colors.muted, fontSize: 12 }, metaRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 12 },
  sectionTitle: { fontFamily: serif, fontSize: 17, fontWeight: "700", color: colors.ink, marginTop: 22, marginBottom: 8 }, requestRow: { paddingVertical: 4 }, divider: { borderTopWidth: 1, borderTopColor: colors.border, marginTop: 12, paddingTop: 12 }, requestText: { color: colors.ink, fontSize: 15 }, resolveBtn: { alignSelf: "flex-start", marginTop: 10, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8, borderWidth: 1, borderColor: colors.gold }, resolveText: { color: colors.gold, fontWeight: "600", fontSize: 13 },
  textArea: { minHeight: 90, borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 12, fontSize: 15, color: colors.ink, textAlignVertical: "top" }, hint: { color: colors.muted, fontSize: 12, marginTop: 8, marginBottom: 12 }, primaryBtn: { backgroundColor: colors.charcoal, borderRadius: 10, paddingVertical: 13, alignItems: "center" }, primaryBtnText: { color: colors.white, fontWeight: "600" },
});
