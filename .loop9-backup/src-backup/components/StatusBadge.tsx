import { StyleSheet, Text, View } from "react-native";
const TONES = { positive: { bg: "#E4EDE3", fg: "#3F6B3A" }, progress: { bg: "#E2E9F1", fg: "#3A5A85" }, warning: { bg: "#F5E9D8", fg: "#8A5F1F" }, inactive: { bg: "#EAEAEA", fg: "#666666" } } as const;
const STATUS_TONE: Record<string, keyof typeof TONES> = { AVAILABLE: "positive", OCCUPIED: "progress", UNDER_MAINTENANCE: "warning", DECOMMISSIONED: "inactive", OPEN: "warning", IN_PROGRESS: "progress", RESOLVED: "positive" };
export function statusLabel(status: string) { return status.toLowerCase().split("_").map((w) => w[0].toUpperCase() + w.slice(1)).join(" "); }
export function StatusBadge({ status }: { status: string }) {
  const tone = TONES[STATUS_TONE[status] ?? "inactive"];
  return (<View style={[styles.badge, { backgroundColor: tone.bg }]}><Text style={[styles.text, { color: tone.fg }]}>{statusLabel(status)}</Text></View>);
}
const styles = StyleSheet.create({ badge: { alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 }, text: { fontSize: 12, fontWeight: "600" } });
