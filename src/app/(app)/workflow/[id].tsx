import { useState } from "react";
import {
  ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, RefreshControl,
  ScrollView, StyleSheet, Text, TextInput, View,
} from "react-native";
import { Stack, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  advanceWorkflow, canActOnCurrentStage, canReopen, currentStageOf, fetchWorkflow,
  isFinalStage, normalizeStages, postWorkflowComment, rejectionOf, reopenWorkflow,
  rejectWorkflow, roleLabel,
} from "@/lib/workflows";
import { mergeComment, useWorkflowLive } from "@/lib/live";
import { useAuth } from "@/lib/auth";
import { TONES, type Tone } from "@/components/Pill";
import { StageTracker } from "@/components/StageTracker";
import { DecisionModal, type Decision } from "@/components/DecisionModal";
import { colors, serif } from "@/constants/theme";

export default function WorkflowDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [decision, setDecision] = useState<Decision | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [draft, setDraft] = useState("");

  const live = useWorkflowLive(id);

  const { data: wf, isLoading, error, refetch } = useQuery({
    queryKey: ["workflow", id],
    queryFn: () => fetchWorkflow(id),
  });

  const decide = useMutation({
    mutationFn: ({ kind, note }: { kind: Decision; note: string }) => {
      if (kind === "approve") return advanceWorkflow(id, note || undefined);
      if (kind === "reject") return rejectWorkflow(id, note);
      return reopenWorkflow(id, note);
    },
    onError: (e: Error) => Alert.alert("Action failed", e.message),
    onSettled: () => {
      setDecision(null);
      queryClient.invalidateQueries({ queryKey: ["workflow", id] });
      queryClient.invalidateQueries({ queryKey: ["workflows"] });
    },
  });

  const post = useMutation({
    mutationFn: () => postWorkflowComment(id, draft.trim()),
    onSuccess: (comment) => {
      setDraft("");
      mergeComment(queryClient, id, comment);
    },
    onError: (e: Error) => Alert.alert("Couldn't post comment", e.message),
  });

  async function onRefresh() {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }

  if (isLoading) {
    return <View style={styles.center}><ActivityIndicator color={colors.gold} size="large" /></View>;
  }
  if (error || !wf) {
    return (
      <View style={styles.center}>
        <Text style={{ color: colors.danger, textAlign: "center", marginBottom: 12 }}>
          {(error as Error)?.message ?? "Workflow not found."}
        </Text>
        <Pressable style={styles.retry} onPress={() => refetch()}>
          <Text style={styles.retryText}>Retry</Text>
        </Pressable>
      </View>
    );
  }

  const stages = normalizeStages(wf.stages);
  const current = currentStageOf(wf);
  const complete = isFinalStage(wf);
  const rejection = rejectionOf(wf);
  const canAct = canActOnCurrentStage(wf, user?.role);
  const reopenable = canReopen(wf, user?.role);

  let tone: Tone = "neutral";
  let bannerText = "";
  if (rejection) {
    tone = "danger";
    bannerText = `Rejected by ${rejection.actor.name}${rejection.comment ? ` — "${rejection.comment}"` : ""}`;
  } else if (complete) {
    tone = "positive";
    bannerText = "This workflow is complete.";
  } else if (canAct) {
    tone = "warning";
    bannerText = `It's your turn: "${current?.name}"`;
  } else if (current) {
    bannerText = `Waiting on ${roleLabel(current.role)} approval at "${current.name}"`;
  }

  const canSend = draft.trim().length > 0 && !post.isPending;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "android" ? "height" : undefined}>
      <Stack.Screen options={{ title: "Workflow" }} />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.gold} />}
      >
        <View style={styles.card}>
          <Text style={styles.title}>{wf.title}</Text>
          {wf.linkedEntityName ? <Text style={styles.muted}>{wf.linkedEntityName}</Text> : null}
          <Text style={[styles.small, { marginTop: 6 }]}>Created {new Date(wf.createdAt).toLocaleDateString()}</Text>
        </View>

        <View style={[styles.banner, { backgroundColor: TONES[tone].bg }]}>
          <Text style={[styles.bannerText, { color: TONES[tone].fg }]}>{bannerText}</Text>
        </View>

        <Text style={styles.sectionTitle}>Progress</Text>
        <View style={styles.card}>
          <StageTracker stages={stages} currentIndex={wf.currentStageIndex} rejected={!!rejection} />
        </View>

        <Text style={styles.sectionTitle}>Audit trail</Text>
        <View style={styles.card}>
          {wf.transitions.length === 0 ? (
            <Text style={styles.muted}>No transitions yet.</Text>
          ) : (
            [...wf.transitions].reverse().map((t, i) => (
              <View key={t.id} style={[styles.logRow, i > 0 && styles.divider]}>
                <Text style={styles.logTitle}>{t.fromStage} → {t.toStage}</Text>
                <Text style={styles.small}>{t.actor.name} · {new Date(t.createdAt).toLocaleString()}</Text>
                {t.comment ? <Text style={styles.quote}>"{t.comment}"</Text> : null}
              </View>
            ))
          )}
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitleInline}>Comments</Text>
          <View style={styles.livePill}>
            <View style={[styles.liveDot, { backgroundColor: live ? "#3F6B3A" : colors.muted }]} />
            <Text style={styles.liveText}>{live ? "Live" : "Connecting…"}</Text>
          </View>
        </View>
        <View style={styles.card}>
          {wf.comments.length === 0 ? (
            <Text style={styles.muted}>No comments yet. Start the conversation.</Text>
          ) : (
            wf.comments.map((c, i) => (
              <View key={c.id} style={[styles.logRow, i > 0 && styles.divider]}>
                <Text style={styles.logTitle}>{c.author.name}</Text>
                <Text style={styles.small}>{new Date(c.createdAt).toLocaleString()}</Text>
                <Text style={styles.commentBody}>{c.body}</Text>
              </View>
            ))
          )}

          <View style={styles.composer}>
            <TextInput
              style={styles.composerInput}
              value={draft}
              onChangeText={setDraft}
              placeholder="Add a comment…"
              placeholderTextColor={colors.muted}
              multiline
            />
            <Pressable
              style={[styles.sendBtn, !canSend && { opacity: 0.5 }]}
              onPress={() => post.mutate()}
              disabled={!canSend}
            >
              {post.isPending ? (
                <ActivityIndicator color={colors.white} size="small" />
              ) : (
                <Text style={styles.sendText}>Send</Text>
              )}
            </Pressable>
          </View>
        </View>
      </ScrollView>

      {canAct && (
        <View style={[styles.footerBar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <Pressable style={[styles.footerBtn, styles.rejectBtn]} onPress={() => setDecision("reject")}>
            <Text style={styles.rejectText}>Reject</Text>
          </Pressable>
          <Pressable style={[styles.footerBtn, styles.approveBtn]} onPress={() => setDecision("approve")}>
            <Text style={styles.approveText}>Approve</Text>
          </Pressable>
        </View>
      )}

      {reopenable && (
        <View style={[styles.footerBar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <Pressable style={[styles.footerBtn, styles.approveBtn]} onPress={() => setDecision("reopen")}>
            <Text style={styles.approveText}>Reopen workflow</Text>
          </Pressable>
        </View>
      )}

      <DecisionModal
        decision={decision}
        stageName={current?.name ?? ""}
        loading={decide.isPending}
        onCancel={() => setDecision(null)}
        onSubmit={(note) => decision && decide.mutate({ kind: decision, note: note.trim() })}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  retry: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8, backgroundColor: colors.charcoal },
  retryText: { color: colors.white, fontWeight: "600" },
  content: { padding: 16, paddingBottom: 32 },
  card: { backgroundColor: colors.white, borderRadius: 12, borderWidth: 1, borderColor: colors.border, padding: 16 },
  title: { fontFamily: serif, fontSize: 21, fontWeight: "700", color: colors.ink },
  muted: { color: colors.muted, fontSize: 14, marginTop: 3 },
  small: { color: colors.muted, fontSize: 12 },
  banner: { borderRadius: 10, padding: 14, marginTop: 12 },
  bannerText: { fontSize: 14, fontWeight: "600", lineHeight: 20 },
  sectionTitle: { fontFamily: serif, fontSize: 17, fontWeight: "700", color: colors.ink, marginTop: 22, marginBottom: 8 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 22, marginBottom: 8 },
  sectionTitleInline: { fontFamily: serif, fontSize: 17, fontWeight: "700", color: colors.ink },
  livePill: { flexDirection: "row", alignItems: "center", gap: 6 },
  liveDot: { width: 8, height: 8, borderRadius: 4 },
  liveText: { fontSize: 12, color: colors.muted, fontWeight: "600" },
  logRow: { paddingVertical: 2 },
  divider: { borderTopWidth: 1, borderTopColor: colors.border, marginTop: 12, paddingTop: 12 },
  logTitle: { color: colors.ink, fontSize: 15, fontWeight: "600" },
  quote: { color: colors.muted, fontStyle: "italic", marginTop: 4, fontSize: 14 },
  commentBody: { color: colors.ink, marginTop: 4, fontSize: 14, lineHeight: 20 },
  composer: {
    flexDirection: "row", alignItems: "flex-end", gap: 8, marginTop: 14,
    paddingTop: 14, borderTopWidth: 1, borderTopColor: colors.border,
  },
  composerInput: {
    flex: 1, minHeight: 44, maxHeight: 120, borderWidth: 1, borderColor: colors.border,
    borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, color: colors.ink,
  },
  sendBtn: { height: 44, minWidth: 64, paddingHorizontal: 16, borderRadius: 10, backgroundColor: colors.charcoal, alignItems: "center", justifyContent: "center" },
  sendText: { color: colors.white, fontWeight: "600" },
  footerBar: {
    flexDirection: "row", gap: 12, paddingHorizontal: 16, paddingTop: 12,
    backgroundColor: colors.white, borderTopWidth: 1, borderTopColor: colors.border,
  },
  footerBtn: { flex: 1, paddingVertical: 14, borderRadius: 10, alignItems: "center" },
  rejectBtn: { borderWidth: 1, borderColor: colors.danger },
  rejectText: { color: colors.danger, fontWeight: "600", fontSize: 15 },
  approveBtn: { backgroundColor: colors.charcoal },
  approveText: { color: colors.white, fontWeight: "600", fontSize: 15 },
});
