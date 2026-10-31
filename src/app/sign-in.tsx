import { useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useAuth } from "@/lib/auth";
import { colors, serif } from "@/constants/theme";

export default function SignInScreen() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [slow, setSlow] = useState(false);

  async function handleSubmit() {
    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }
    setError(null);
    setLoading(true);
    const slowTimer = setTimeout(() => setSlow(true), 6000);
    try {
      await signIn(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed");
    } finally {
      clearTimeout(slowTimer);
      setSlow(false);
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View style={styles.card}>
        <Text style={styles.brand}>OpsFlow</Text>
        <Text style={styles.subtitle}>Management Suite</Text>

        {error && (<View style={styles.errorBox}><Text style={styles.errorText}>{error}</Text></View>)}

        <Text style={styles.label}>Email</Text>
        <TextInput style={styles.input} value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" textContentType="username" placeholder="name@company.com" placeholderTextColor={colors.muted} />
        <Text style={styles.label}>Password</Text>
        <TextInput style={styles.input} value={password} onChangeText={setPassword} secureTextEntry textContentType="password" placeholder="Your password" placeholderTextColor={colors.muted} onSubmitEditing={handleSubmit} />

        <Pressable style={({ pressed }) => [styles.button, (pressed || loading) && { opacity: 0.8 }]} onPress={handleSubmit} disabled={loading}>
          {loading ? <ActivityIndicator color={colors.white} /> : <Text style={styles.buttonText}>Sign in</Text>}
        </Pressable>

        {loading && slow && (
          <Text style={styles.hint}>
            Waking up the server… the first sign-in after a quiet period can take up to a minute.
          </Text>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.charcoal, justifyContent: "center", padding: 24 }, card: { backgroundColor: colors.ivory, borderRadius: 16, padding: 24 },
  brand: { fontFamily: serif, fontSize: 34, fontWeight: "700", color: colors.ink, textAlign: "center" }, subtitle: { color: colors.gold, textAlign: "center", marginBottom: 24, marginTop: 4 },
  label: { fontSize: 13, fontWeight: "600", color: colors.ink, marginBottom: 6, marginTop: 12 }, input: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: colors.ink },
  button: { backgroundColor: colors.charcoal, borderRadius: 10, paddingVertical: 14, alignItems: "center", marginTop: 24 }, buttonText: { color: colors.white, fontWeight: "600", fontSize: 15 },
  errorBox: { backgroundColor: colors.dangerBg, borderRadius: 8, padding: 12, marginBottom: 8 }, errorText: { color: colors.danger, fontSize: 13 },
  hint: { color: colors.muted, fontSize: 12, textAlign: "center", marginTop: 12 },
});
