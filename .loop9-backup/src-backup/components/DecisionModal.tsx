import { useEffect, useState } from "react";
import {
  ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable,
  StyleSheet, Text, TextInput, View,
} from "react-native";
import { colors, serif } from "@/constants/theme";

export type Decision = "approve" | "reject";

export function DecisionModal({
  decision,
  stageName,
  loading,
  onCancel,
  onSubmit,
}: {
  decision: Decision | null;
  stageName: string;
  loading: boolean;
  onCancel: () => void;
  onSubmit: (note: string) => void;
}) {
  const [note, setNote] = useState("");
  const visible = decision !== null;
  const isReject = decision === "reject";

  useEffect(() => {
    if (visible) setNote("");
  }, [visible]);

  const canSubmit = !loading && (!isReject || note.trim().length > 0);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.sheet}>
          <Text style={styles.title}>
            {isReject ? "Reject" : "Approve"} “{stageName}”
          </Text>
          <Text style={styles.desc}>
            {isReject
              ? "Your rejection and reason are recorded permanently in the audit trail."
              : "The workflow moves to the next stage. You can add an optional note."}
          </Text>

          <TextInput
            style={styles.input}
            value={note}
            onChangeText={setNote}
            placeholder={isReject ? "Reason (required)" : "Note (optional)"}
            placeholderTextColor={colors.muted}
            multiline
            autoFocus={isReject}
          />

          <View style={styles.actions}>
            <Pressable style={styles.cancel} onPress={onCancel} disabled={loading}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
            <Pressable
              style={[styles.confirm, isReject ? styles.confirmReject : styles.confirmApprove, !canSubmit && { opacity: 0.5 }]}
              onPress={() => onSubmit(note)}
              disabled={!canSubmit}
            >
              {loading ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <Text style={styles.confirmText}>{isReject ? "Reject" : "Approve"}</Text>
              )}
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "center", padding: 24 },
  sheet: { backgroundColor: colors.white, borderRadius: 16, padding: 20 },
  title: { fontFamily: serif, fontSize: 19, fontWeight: "700", color: colors.ink },
  desc: { color: colors.muted, fontSize: 13, marginTop: 6, marginBottom: 14, lineHeight: 18 },
  input: {
    minHeight: 80, borderWidth: 1, borderColor: colors.border, borderRadius: 10,
    padding: 12, fontSize: 15, color: colors.ink, textAlignVertical: "top",
  },
  actions: { flexDirection: "row", justifyContent: "flex-end", gap: 10, marginTop: 16 },
  cancel: { paddingHorizontal: 16, paddingVertical: 11, borderRadius: 10, borderWidth: 1, borderColor: colors.border },
  cancelText: { color: colors.ink, fontWeight: "600" },
  confirm: { paddingHorizontal: 20, paddingVertical: 11, borderRadius: 10, minWidth: 96, alignItems: "center" },
  confirmApprove: { backgroundColor: colors.charcoal },
  confirmReject: { backgroundColor: colors.danger },
  confirmText: { color: colors.white, fontWeight: "600" },
});
