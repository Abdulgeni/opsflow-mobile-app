import { useState } from "react";
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { canActOnCurrentStage, currentStageOf, fetchWorkflows, isFinalStage, roleLabel } from "@/lib/workflows";
import { useAuth } from "@/lib/auth";
import { Pill } from "@/components/Pill";
import { colors, serif } from "@/constants/theme";

type Filter = "ALL" | "MINE" | "DONE";

export default function WorkflowsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [filter, setFilter] = useState<Filter>("ALL");
  const [refreshing, setRefreshing] = useState(false);

  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["workflows"], queryFn: fetchWorkflows });

  const all = data ?? [];
  const mineCount = all.filter((w) => canActOnCurrentStage(w, user?.role)).length;
  const visible = all.filter((w) => {
    if (filter === "MINE") return canActOnCurrentStage(w, user?.role);
    if (filter === "DONE") return isFinalStage(w) && !w.rejected;
    return true;
  });

  const chips: { key: Filter; label: string }[] = [
    { key: "ALL", label: "All" },
    { key: "MINE", label: `Needs my action (${mineCount})` },
    { key: "DONE", label: "Completed" },
  ];

  async function onRefresh() {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }

  return (
    <View style={styles.screen}>
      <View style={{ height: 44 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {chips.map((c) => {
            const active = c.key === filter;
            return (
              <Pressable key={c.key} onPress={() => setFilter(c.key)} style={[styles.chip, active && styles.chipActive]}>
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{c.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {isLoading ? (
        <View style={styles.center}><ActivityIndicator color={colors.gold} size="large" /></View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{(error as Error).message}</Text>
          <Pressable style={styles.retry} onPress={() => refetch()}>
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={visible}
          keyExtractor={(w) => w.id}
          refreshing={refreshing}
          onRefresh={onRefresh}
          contentContainerStyle={{ paddingBottom: 24 }}
          ListEmptyComponent={<Text style={styles.empty}>{filter === "MINE" ? "Nothing is waiting on you right now." : "No workflows to show."}</Text>}
          renderItem={({ item }) => {
            const stage = currentStageOf(item);
            const rejected = !!item.rejected;
            const complete = isFinalStage(item);
            const canAct = canActOnCurrentStage(item, user?.role);
            const pct = Math.round(((complete ? item.stages.length : item.currentStageIndex + 1) / item.stages.length) * 100);

            return (
              <Pressable style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]} onPress={() => router.push(`/workflow/${item.id}`)}>
                <Text style={styles.title}>{item.title}</Text>
                {item.linkedEntityName ? <Text style={styles.linked}>{item.linkedEntityName}</Text> : null}

                <View style={styles.track}>
                  <View style={[styles.fill, { width: `${pct}%` }, complete && { backgroundColor: "#3F6B3A" }, rejected && { backgroundColor: colors.danger }]} />
                </View>

                <View style={styles.footer}>
                  <Text style={styles.stage}>
                    {rejected ? `Rejected at ${stage?.name}` : complete ? "Completed" : `Stage ${item.currentStageIndex + 1} of ${item.stages.length} · ${stage?.name}`}
                  </Text>
                  {rejected ? (
                    <Pill label="Rejected" tone="danger" />
                  ) : complete ? (
                    <Pill label="Completed" tone="positive" />
                  ) : canAct ? (
                    <Pill label="Your action" tone="warning" />
                  ) : stage ? (
                    <Pill label={`Awaiting ${roleLabel(stage.role)}`} tone="neutral" />
                  ) : null}
                </View>
              </Pressable>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ivory, paddingHorizontal: 16, paddingTop: 12 },
  chips: { gap: 8, paddingVertical: 8, alignItems: "center" },
  chip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  chipActive: { backgroundColor: colors.charcoal, borderColor: colors.charcoal },
  chipText: { fontSize: 13, color: colors.ink },
  chipTextActive: { color: colors.white, fontWeight: "600" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  errorText: { color: colors.danger, textAlign: "center", marginBottom: 12 },
  retry: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8, backgroundColor: colors.charcoal },
  retryText: { color: colors.white, fontWeight: "600" },
  empty: { textAlign: "center", color: colors.muted, marginTop: 40 },
  row: { backgroundColor: colors.white, borderRadius: 12, borderWidth: 1, borderColor: colors.border, padding: 16, marginTop: 10 },
  title: { fontFamily: serif, fontSize: 17, fontWeight: "700", color: colors.ink },
  linked: { color: colors.muted, fontSize: 13, marginTop: 3 },
  track: { height: 5, borderRadius: 3, backgroundColor: colors.border, marginTop: 14, overflow: "hidden" },
  fill: { height: 5, borderRadius: 3, backgroundColor: colors.gold },
  footer: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 12, gap: 8 },
  stage: { flex: 1, color: colors.muted, fontSize: 13 },
});
