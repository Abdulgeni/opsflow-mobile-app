import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, AppState, Linking, Pressable, StyleSheet, Text, View } from "react-native";
import * as Notifications from "expo-notifications";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { describePushFailure, enablePush } from "@/lib/push";
import { colors, serif } from "@/constants/theme";

export default function AccountScreen() {
  const { user, signOut } = useAuth();
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [canAskAgain, setCanAskAgain] = useState(true);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const p = await Notifications.getPermissionsAsync();
    setEnabled(p.granted);
    setCanAskAgain(p.canAskAgain);
  }, []);

  useEffect(() => {
    refresh();
    const sub = AppState.addEventListener("change", (s) => { if (s === "active") refresh(); });
    return () => sub.remove();
  }, [refresh]);

  async function turnOn() {
    if (!enabled && !canAskAgain) { Linking.openSettings(); return; }
    setBusy(true);
    try {
      const result = await enablePush();
      if (!result.ok) Alert.alert("Push isn't enabled", describePushFailure(result));
    } catch (e) {
      Alert.alert("Push isn't enabled", e instanceof Error ? e.message : "Unknown error");
    } finally {
      setBusy(false);
      refresh();
    }
  }

  async function sendTest() {
    setBusy(true);
    try {
      const result = await enablePush();
      if (!result.ok) { Alert.alert("Push isn't enabled", describePushFailure(result)); return; }
      await api("/notifications/push-test", { method: "POST" });
      Alert.alert("Sent", "Put the app in the background or lock the screen to see it arrive.");
    } catch (e) {
      Alert.alert("Couldn't send test", e instanceof Error ? e.message : "Unknown error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.screen}>
      <View style={styles.card}>
        <Text style={styles.name}>{user?.name}</Text>
        <Text style={styles.meta}>{user?.email}</Text>
        <View style={styles.roleBadge}><Text style={styles.roleText}>{user?.role}</Text></View>
      </View>
      <View style={[styles.card, { marginTop: 14 }]}>
        <Text style={styles.cardTitle}>Push notifications</Text>
        <Text style={styles.meta}>
          {enabled === null ? "Checking…" : enabled ? "On. You'll be alerted when a workflow needs your approval." : "Off. You won't be alerted about approvals."}
        </Text>
        {enabled === false && (
          <Pressable style={styles.secondaryBtn} onPress={turnOn} disabled={busy}>
            <Text style={styles.secondaryText}>{canAskAgain ? "Turn on" : "Open settings"}</Text>
          </Pressable>
        )}
        {enabled === true && (
          <Pressable style={[styles.secondaryBtn, busy && { opacity: 0.5 }]} onPress={sendTest} disabled={busy}>
            {busy ? <ActivityIndicator color={colors.gold} /> : <Text style={styles.secondaryText}>Send test notification</Text>}
          </Pressable>
        )}
      </View>
      <Pressable style={styles.signOut} onPress={signOut}>
        <Text style={styles.signOutText}>Sign out</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ivory, padding: 16 },
  card: { backgroundColor: colors.white, borderRadius: 12, borderWidth: 1, borderColor: colors.border, padding: 18 },
  name: { fontFamily: serif, fontSize: 22, fontWeight: "700", color: colors.ink },
  cardTitle: { fontFamily: serif, fontSize: 17, fontWeight: "700", color: colors.ink, marginBottom: 4 },
  meta: { color: colors.muted, marginTop: 4, lineHeight: 20 },
  roleBadge: { alignSelf: "flex-start", marginTop: 12, backgroundColor: colors.charcoal, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4 },
  roleText: { color: colors.gold, fontSize: 12, fontWeight: "600" },
  secondaryBtn: { alignSelf: "flex-start", marginTop: 14, minWidth: 150, alignItems: "center", paddingHorizontal: 14, paddingVertical: 9, borderRadius: 8, borderWidth: 1, borderColor: colors.gold },
  secondaryText: { color: colors.gold, fontWeight: "600" },
  signOut: { marginTop: 24, padding: 12, alignItems: "center" },
  signOutText: { color: colors.danger, fontWeight: "600" },
});
