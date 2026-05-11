import { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  ActivityIndicator,
  Linking,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuthStore } from "../../src/store/auth";
import { router } from "expo-router";
import * as api from "../../src/api/client";
import { palette, radius, spacing, typography, glassStyles } from "../../src/theme";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function SettingsScreen() {
  const { user, logout } = useAuthStore();
  const [pwModal, setPwModal] = useState(false);
  const insets = useSafeAreaInsets();
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [pwLoading, setPwLoading] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);
  const [termsModal, setTermsModal] = useState(false);

  const handleChangePassword = async () => {
    setPwError(null);
    if (!currentPw || !newPw) {
      setPwError("Tum alanlari doldurun.");
      return;
    }
    if (newPw.length < 8) {
      setPwError("Yeni sifre en az 8 karakter olmali.");
      return;
    }

    setPwLoading(true);
    try {
      await api.changePassword({
        current_password: currentPw,
        new_password: newPw,
      });
      Alert.alert("Basarili", "Sifre basariyla guncellendi.");
      setPwModal(false);
      setCurrentPw("");
      setNewPw("");
    } catch (e: any) {
      setPwError(e.message || "Sifre degistirilemedi.");
    } finally {
      setPwLoading(false);
    }
  };

  const handleLogout = () => {
    Alert.alert("Cikis Yap", "Oturumu kapatmak istediginize emin misiniz?", [
      { text: "Iptal", style: "cancel" },
      {
        text: "Cikis Yap",
        style: "destructive",
        onPress: async () => {
          await logout();
          router.replace("/login");
        },
      },
    ]);
  };

  const handleContactAccountant = async () => {
    try {
      const me = await api.getMe();
      Linking.openURL(`mailto:${me.accountant.email}`);
    } catch {
      Alert.alert("Hata", "Musavir bilgisi alinamadi.");
    }
  };

  const companyInitial = (user?.company_name?.charAt(0) || "L").toUpperCase();

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 12 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarInitial}>{companyInitial}</Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.companyName} numberOfLines={1}>
              {user?.company_name || "LedgerScan Pro"}
            </Text>
            <View style={styles.premiumBadge}>
              <Ionicons
                name="star"
                size={16}
                color={palette.secondary}
                style={styles.premiumIcon}
              />
              <Text style={styles.premiumText}>Premium Uye</Text>
            </View>
          </View>
        </View>

        {/* Settings List */}
        <View style={styles.listSection}>
          <TouchableOpacity
            style={styles.menuBtn}
            onPress={() => {
              setPwError(null);
              setPwModal(true);
            }}
            activeOpacity={0.7}
          >
            <View style={styles.menuLeft}>
              <View style={styles.menuIconBox}>
                <Ionicons
                  name="lock-closed-outline"
                  size={20}
                  color={palette.primary}
                />
              </View>
              <Text style={styles.menuLabel}>Sifre Degistir</Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={20}
              color={palette.onSurfaceVariant}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuBtn}
            onPress={handleContactAccountant}
            activeOpacity={0.7}
          >
            <View style={styles.menuLeft}>
              <View style={styles.menuIconBox}>
                <Ionicons
                  name="chatbubble-ellipses-outline"
                  size={20}
                  color={palette.primary}
                />
              </View>
              <Text style={styles.menuLabel}>Musavire Ulas</Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={20}
              color={palette.onSurfaceVariant}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuBtn}
            onPress={() => setTermsModal(true)}
            activeOpacity={0.7}
          >
            <View style={styles.menuLeft}>
              <View style={styles.menuIconBox}>
                <Ionicons
                  name="document-text-outline"
                  size={20}
                  color={palette.primary}
                />
              </View>
              <Text style={styles.menuLabel}>Kullanim Kosullari</Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={20}
              color={palette.onSurfaceVariant}
            />
          </TouchableOpacity>
        </View>

        {/* Logout */}
        <TouchableOpacity
          style={styles.logoutBtn}
          onPress={handleLogout}
          activeOpacity={0.7}
        >
          <Ionicons name="log-out-outline" size={22} color={palette.error} />
          <Text style={styles.logoutText}>Cikis Yap</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Password Modal */}
      <Modal visible={pwModal} transparent animationType="fade">
        <View style={styles.overlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Sifre Degistir</Text>
              <TouchableOpacity onPress={() => setPwModal(false)}>
                <Ionicons name="close" size={24} color={palette.onSurface} />
              </TouchableOpacity>
            </View>

            {pwError && (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle" size={18} color={palette.error} />
                <Text style={styles.errorText}>{pwError}</Text>
              </View>
            )}

            <Text style={styles.inputLabel}>Mevcut Sifre</Text>
            <TextInput
              style={styles.input}
              placeholder="Mevcut sifreniz"
              placeholderTextColor={palette.muted}
              value={currentPw}
              onChangeText={setCurrentPw}
              secureTextEntry
            />

            <Text style={[styles.inputLabel, { marginTop: spacing.md }]}>
              Yeni Sifre
            </Text>
            <TextInput
              style={styles.input}
              placeholder="En az 8 karakter"
              placeholderTextColor={palette.muted}
              value={newPw}
              onChangeText={setNewPw}
              secureTextEntry
            />

            <TouchableOpacity
              style={[styles.submitBtn, pwLoading && { opacity: 0.6 }]}
              onPress={handleChangePassword}
              disabled={pwLoading}
            >
              {pwLoading ? (
                <ActivityIndicator color={palette.bg} />
              ) : (
                <Text style={styles.submitBtnText}>Guncelle</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Terms Modal */}
      <Modal visible={termsModal} transparent animationType="fade">
        <View style={styles.overlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Kullanim Kosullari</Text>
              <TouchableOpacity onPress={() => setTermsModal(false)}>
                <Ionicons name="close" size={24} color={palette.onSurface} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.termsScroll}>
              <Text style={styles.termsText}>
                Bu uygulama, mali musavir ile sirket arasindaki fis iletimini
                dijitallestirmek amaciyla gelistirilmistir. Yuklenen belgelerin
                dogrulugundan kullanici sorumludur. Uygulama uzerinden iletilen
                veriler SSL sifreleme ile korunur. Kisisel verileriniz KVKK
                kapsaminda islenir ve ucuncu sahislarla paylasilmaz.
              </Text>
              <TouchableOpacity
                style={styles.submitBtn}
                onPress={() => setTermsModal(false)}
              >
                <Text style={styles.submitBtnText}>Anladim</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: palette.bg,
  },
  content: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
    paddingBottom: spacing["2xl"],
    gap: spacing.sm,
    flexGrow: 1,
  },

  // Profile Card
  profileCard: {
    ...glassStyles.card,
    borderRadius: 24,
    padding: spacing.xl,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
    marginBottom: spacing.md,
  },
  avatarCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: "rgba(192,193,255,0.12)",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitial: {
    fontSize: 36,
    fontWeight: "700",
    color: palette.primary,
  },
  profileInfo: {
    flex: 1,
  },
  companyName: {
    ...typography.headlineMd,
    color: palette.onSurface,
    marginBottom: spacing.sm,
    flexShrink: 1,
  },
  premiumBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: spacing.xs,
    backgroundColor: "rgba(4,180,162,0.2)",
    borderWidth: 1,
    borderColor: "rgba(4,180,162,0.2)",
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  premiumIcon: {
    marginRight: 2,
  },
  premiumText: {
    ...typography.labelCaps,
    color: palette.secondary,
    letterSpacing: 0.08 * 13,
    flexShrink: 1,
  },

  // Settings List
  listSection: {
    gap: spacing.sm,
  },
  menuBtn: {
    ...glassStyles.card,
    borderRadius: 12,
    padding: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  menuLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  menuIconBox: {
    width: 40,
    height: 40,
    borderRadius: radius.input,
    backgroundColor: palette.surfaceSolid,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
  },
  menuLabel: {
    ...typography.bodyLg,
    color: palette.onSurface,
    flexShrink: 1,
  },
  textNowrap: { flexShrink: 1 },
  textWrap: { flexShrink: 1, flexWrap: "wrap" },

  // Logout
  logoutBtn: {
    ...glassStyles.card,
    borderRadius: 12,
    padding: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    borderColor: "rgba(255,180,171,0.2)",
    marginTop: spacing.xl,
  },
  logoutText: {
    ...typography.bodyLg,
    color: palette.error,
  },

  // Modals
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.7)",
    justifyContent: "center",
    paddingHorizontal: spacing.xl,
  },
  modalBox: {
    ...glassStyles.card,
    padding: spacing.xl,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.lg,
  },
  modalTitle: {
    ...typography.headlineSm,
    color: palette.onSurface,
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: "rgba(255,180,171,0.1)",
    borderRadius: radius.input,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: "rgba(255,180,171,0.15)",
  },
  errorText: {
    ...typography.bodyLg,
    color: palette.error,
    flex: 1,
  },
  inputLabel: {
    ...typography.labelCaps,
    color: palette.onSurfaceVariant,
    marginBottom: spacing.sm,
  },
  input: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: "rgba(144,143,160,0.2)",
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    color: palette.onSurface,
    fontSize: 15,
  },
  submitBtn: {
    backgroundColor: palette.primary,
    borderRadius: radius.button,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: spacing.lg,
  },
  submitBtnText: {
    ...typography.headlineSm,
    color: palette.bg,
    fontWeight: "600",
  },
  termsScroll: {
    maxHeight: 400,
  },
  termsText: {
    ...typography.bodyLg,
    color: palette.onSurfaceVariant,
    lineHeight: 26,
    marginBottom: spacing.md,
    flexShrink: 1,
  },
});
