import { StyleSheet, Text, View } from "react-native";

export const TONES = {
  positive: { bg: "#E4EDE3", fg: "#3F6B3A" },
  warning: { bg: "#F5E9D8", fg: "#8A5F1F" },
  danger: { bg: "#F3DEDA", fg: "#9C3D2E" },
  neutral: { bg: "#EAEAEA", fg: "#666666" },
} as const;

export type Tone = keyof typeof TONES;

export function Pill({ label, tone }: { label: string; tone: Tone }) {
  return (
    <View style={[styles.pill, { backgroundColor: TONES[tone].bg }]}>
      <Text style={[styles.text, { color: TONES[tone].fg }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  text: { fontSize: 12, fontWeight: "600" },
});
