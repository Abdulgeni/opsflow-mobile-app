import { Pressable, StyleSheet, Text, View } from "react-native";
import { useAuth } from "@/lib/auth";
import { colors, serif } from "@/constants/theme";
export default function AccountScreen() {
  const { user, signOut } = useAuth();
  return (
    <View style={styles.screen}>
      <View style={styles.card}><Text style={styles.name}>{user?.name}</Text><Text style={styles.meta}>{user?.email}</Text><View style={styles.roleBadge}><Text style={styles.roleText}>{user?.role}</Text></View></View>
      <Pressable style={styles.signOut} onPress={signOut}><Text style={styles.signOutText}>Sign out</Text></Pressable>
    </View>
  );
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ivory, padding: 16 }, card: { backgroundColor: colors.white, borderRadius: 12, borderWidth: 1, borderColor: colors.border, padding: 18 }, name: { fontFamily: serif, fontSize: 22, fontWeight: "700", color: colors.ink }, meta: { color: colors.muted, marginTop: 4 }, roleBadge: { alignSelf: "flex-start", marginTop: 12, backgroundColor: colors.charcoal, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4 }, roleText: { color: colors.gold, fontSize: 12, fontWeight: "600" }, signOut: { marginTop: 24, padding: 12, alignItems: "center" }, signOutText: { color: colors.danger, fontWeight: "600" },
});
