import { StyleSheet, Text, View } from "react-native";
import { colors } from "@/constants/theme";
import { roleLabel } from "@/lib/workflows";
import type { Stage } from "@/lib/types";

export function StageTracker({
  stages,
  currentIndex,
  rejected,
}: {
  stages: Stage[];
  currentIndex: number;
  rejected: boolean;
}) {
  const complete = currentIndex >= stages.length - 1;

  return (
    <View>
      {stages.map((stage, i) => {
        const done = i < currentIndex || (complete && i === currentIndex);
        const current = !complete && i === currentIndex;
        const last = i === stages.length - 1;
        const ringColor = current ? (rejected ? colors.danger : colors.gold) : undefined;

        return (
          <View key={`${stage.name}-${i}`} style={styles.row}>
            <View style={styles.rail}>
              <View
                style={[
                  styles.dot,
                  done && styles.dotDone,
                  current && { borderColor: ringColor, backgroundColor: colors.white },
                ]}
              >
                {done && <Text style={styles.check}>✓</Text>}
                {current && <View style={[styles.inner, { backgroundColor: ringColor }]} />}
              </View>
              {!last && <View style={[styles.line, done && styles.lineDone]} />}
            </View>

            <View style={styles.label}>
              <Text style={[styles.name, current && styles.nameCurrent, !done && !current && styles.nameFuture]}>
                {stage.name}
              </Text>
              <Text style={styles.role}>Authority: {roleLabel(stage.role)}</Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row" },
  rail: { width: 30, alignItems: "center" },
  dot: {
    width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: colors.border,
    backgroundColor: colors.white, alignItems: "center", justifyContent: "center",
  },
  dotDone: { backgroundColor: colors.charcoal, borderColor: colors.charcoal },
  check: { color: colors.white, fontSize: 12, fontWeight: "700" },
  inner: { width: 10, height: 10, borderRadius: 5 },
  line: { width: 2, flex: 1, minHeight: 20, backgroundColor: colors.border, marginVertical: 2 },
  lineDone: { backgroundColor: colors.gold },
  label: { flex: 1, paddingLeft: 10, paddingBottom: 18 },
  name: { fontSize: 15, color: colors.ink, fontWeight: "600" },
  nameCurrent: { color: colors.ink },
  nameFuture: { color: colors.muted, fontWeight: "400" },
  role: { fontSize: 12, color: colors.muted, marginTop: 2 },
});
