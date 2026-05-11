import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuthStore } from "../src/store/auth";
import { palette, radius, spacing, typography, glassStyles } from "../src/theme";

export default function LoginScreen() {
  const [clientCode, setClientCode] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const insets = useSafeAreaInsets();
  const login = useAuthStore((s) => s.login);

  const handleLogin = async () => {
    setError(null);

    if (!clientCode.trim()) {
      setError("Müşteri kodu gerekli.");
      return;
    }
    if (!password) {
      setError("Şifre gerekli.");
      return;
    }

    setLoading(true);
    try {
      await login(clientCode.trim().toUpperCase(), password);
      router.replace("/");
    } catch (e: any) {
      setError(e.message || "Giriş yapılamadı.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: insets.top + spacing["2xl"] }]}
        keyboardShouldPersistTaps="handled"
      >
        {/* Logo */}
        <View style={styles.logoContainer}>
          <View style={styles.logoBox}>
            <Ionicons name="wallet" size={36} color={palette.primary} />
          </View>
          <Text style={styles.title} numberOfLines={1}>Hoş Geldiniz</Text>
          <Text style={styles.subtitle} numberOfLines={2}>
            Lütfen finansal panelinize erişmek için giriş yapın.
          </Text>
        </View>

        {/* Form Card */}
        <View style={styles.card}>
          {error && (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle" size={18} color={palette.error} />
              <Text style={[styles.errorText, styles.textNowrap]}>{error}</Text>
            </View>
          )}

          {/* Client Code */}
          <Text style={styles.label}>MÜŞTERİ KODU</Text>
          <View style={styles.inputRow}>
            <Ionicons
              name="pricetag-outline"
              size={20}
              color={palette.onSurfaceVariant}
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.input}
              placeholder="12 haneli kodunuzu girin"
              placeholderTextColor="rgba(199,196,215,0.5)"
              value={clientCode}
              onChangeText={(t) => setClientCode(t.toUpperCase())}
              autoCapitalize="characters"
              maxLength={12}
              autoCorrect={false}
            />
          </View>

          {/* Password */}
          <Text style={[styles.label, { marginTop: spacing.lg }]}>ŞİFRE</Text>
          <View style={styles.inputRow}>
            <Ionicons
              name="key-outline"
              size={20}
              color={palette.onSurfaceVariant}
              style={styles.inputIcon}
            />
            <TextInput
              style={[styles.input, { paddingRight: 44 }]}
              placeholder="••••••••"
              placeholderTextColor="rgba(199,196,215,0.5)"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
            />
            <TouchableOpacity
              style={styles.eyeBtn}
              onPress={() => setShowPassword(!showPassword)}
            >
              <Ionicons
                name={showPassword ? "eye-off-outline" : "eye-outline"}
                size={20}
                color={palette.onSurfaceVariant}
              />
            </TouchableOpacity>
          </View>

          {/* Remember + Forgot */}
          <View style={styles.row}>
            <TouchableOpacity
              style={styles.checkRow}
              onPress={() => setRememberMe(!rememberMe)}
            >
              <View style={[styles.checkbox, rememberMe && styles.checkboxChecked]}>
                {rememberMe && (
                  <Ionicons name="checkmark" size={14} color={palette.primary} />
                )}
              </View>
              <Text style={styles.checkLabel}>Beni hatırla</Text>
            </TouchableOpacity>
            <TouchableOpacity>
              <Text style={styles.forgot}>Şifremi Unuttum</Text>
            </TouchableOpacity>
          </View>

          {/* Gradient Login Button */}
          <TouchableOpacity
            style={styles.btnWrapper}
            onPress={handleLogin}
            disabled={loading}
            activeOpacity={0.9}
          >
            <LinearGradient
              colors={["#8083FF", "#C0C1FF"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.btnGradient}
            />
            <View style={styles.btnTopLine} />
            <View style={styles.btnContent}>
              {loading ? (
                <ActivityIndicator color="#1000A9" />
              ) : (
                <>
                  <Text style={styles.btnText}>Giriş Yap</Text>
                  <Ionicons name="arrow-forward" size={20} color="#1000A9" />
                </>
              )}
            </View>
            <View style={styles.btnGlowRing} />
          </TouchableOpacity>
        </View>

        {/* SSL */}
        <View style={styles.sslRow}>
          <Ionicons name="lock-closed" size={16} color="rgba(199,196,215,0.6)" />
          <Text style={styles.sslText}>256-bit SSL Secured</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.bg },
  scroll: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: spacing.md,
    paddingBottom: spacing["2xl"],
  },
  logoContainer: { alignItems: "center", marginBottom: spacing.xl },
  logoBox: {
    width: 80,
    height: 80,
    borderRadius: 24,
    backgroundColor: "rgba(19,19,27,0.6)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.lg,
  },
  title: { ...typography.displayLg, color: palette.onSurface, marginBottom: spacing.sm },
  subtitle: { ...typography.bodyLg, color: palette.onSurfaceVariant, flexShrink: 1 },
  textNowrap: { flexShrink: 1 },
  textWrap: { flexShrink: 1, flexWrap: "wrap" },
  card: {
    backgroundColor: "rgba(19,19,27,0.6)",
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
    padding: spacing.xl,
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: "rgba(255,180,171,0.1)",
    borderRadius: radius.input,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  errorText: { ...typography.bodyMd, color: palette.error, flex: 1 },
  label: { ...typography.labelCaps, color: palette.onSurfaceVariant, marginBottom: spacing.sm },
  inputRow: { position: "relative", justifyContent: "center" },
  inputIcon: { position: "absolute", left: spacing.md, zIndex: 1 },
  input: {
    ...glassStyles.input,
    paddingVertical: 14,
    paddingLeft: 44,
    paddingRight: spacing.md,
    color: palette.onSurface,
    ...typography.monoData,
  },
  eyeBtn: { position: "absolute", right: 12, padding: 6 },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: spacing.lg,
    marginBottom: spacing.xl,
    paddingTop: spacing.sm,
  },
  checkRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "#464554",
    backgroundColor: "#1b1b23",
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxChecked: {
    borderColor: palette.primary,
    backgroundColor: "rgba(192,193,255,0.15)",
  },
  checkLabel: { ...typography.bodyMd, color: palette.onSurfaceVariant, fontSize: 14 },
  forgot: { ...typography.bodyMd, color: palette.primary, fontSize: 14 },
  btnWrapper: {
    borderRadius: radius.input,
    overflow: "hidden",
    position: "relative",
  },
  btnGradient: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: radius.input,
  },
  btnTopLine: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: "rgba(255,255,255,0.4)",
    zIndex: 2,
  },
  btnContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    paddingVertical: 16,
    zIndex: 3,
  },
  btnText: { ...typography.headlineSm, color: palette.onPrimary, fontWeight: "600" },
  btnGlowRing: {
    position: "absolute",
    inset: 0,
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    zIndex: 1,
  },
  sslRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    marginTop: spacing.xl,
  },
  sslText: { ...typography.monoData, color: "rgba(199,196,215,0.6)", fontSize: 12 },
});
