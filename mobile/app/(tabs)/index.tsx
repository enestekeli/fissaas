import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  RefreshControl,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSummary } from "../../src/hooks/useSummary";
import { useAuthStore } from "../../src/store/auth";
import {
  palette,
  spacing,
  typography,
  glassStyles,
  CATEGORY_COLORS,
} from "../../src/theme";

function formatTLPlain(amount: number): string {
  return amount.toLocaleString("tr-TR");
}

function trendIcon(current: number, previous: number) {
  if (current > previous)
    return {
      name: "trending-up" as keyof typeof Ionicons.glyphMap,
      color: palette.secondary,
    };
  if (current < previous)
    return {
      name: "trending-down" as keyof typeof Ionicons.glyphMap,
      color: palette.error,
    };
  return {
    name: "remove" as keyof typeof Ionicons.glyphMap,
    color: palette.muted,
  };
}

export default function DashboardScreen() {
  const { data, loading, error, refetch } = useSummary();
  const user = useAuthStore((s) => s.user);
  const insets = useSafeAreaInsets();

  const trend = data
    ? trendIcon(data.receipt_count, data.previous_month_count)
    : null;

  const companyName = user?.company_name || "LedgerScan Pro";
  const avatarLetter = (companyName?.charAt(0) || "L").toUpperCase();

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <View style={styles.headerLeft}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{avatarLetter}</Text>
          </View>
          <View>
            <Text style={styles.greeting}>Hoş Geldiniz</Text>
            <Text style={styles.headerName} numberOfLines={1}>
              Merhaba, {companyName}
            </Text>
          </View>
        </View>
        <TouchableOpacity style={styles.bell}>
          <Ionicons
            name="notifications-outline"
            size={22}
            color={palette.primary}
          />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={refetch}
            tintColor={palette.primary}
            colors={[palette.primary]}
          />
        }
      >
        {error ? (
          <View style={[glassStyles.card, styles.errorCard]}>
            <Ionicons
              name="cloud-offline-outline"
              size={24}
              color={palette.error}
            />
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity onPress={refetch} style={styles.retryBtn}>
              <Text style={styles.retryText}>Tekrar Dene</Text>
            </TouchableOpacity>
          </View>
        ) : loading && !data ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={palette.primary} />
          </View>
        ) : data ? (
          <>
            {/* CARDS — stacked vertically (grid-cols-1) */}
            <View style={styles.cardsColumn}>
              {/* Card 1: Fiş Count */}
              <View style={[glassStyles.card, styles.cardFixed]}>
                <View style={styles.cardTopRow}>
                  <Text style={styles.cardLabel} numberOfLines={1}>
                    Bu Ay Yüklenen Fiş
                  </Text>
                  <Ionicons
                    name="receipt-outline"
                    size={20}
                    color={palette.secondary}
                    style={{ opacity: 0.8 }}
                  />
                </View>
                <View>
                  <Text style={styles.cardValueLg}>
                    {data.receipt_count}
                    <Text style={styles.cardValueSuffix}> Adet</Text>
                  </Text>
                  {trend && (
                    <View style={styles.trendRow}>
                      <Ionicons
                        name={trend.name}
                        size={16}
                        color={trend.color}
                      />
                      <Text style={[styles.trendText, { color: trend.color }]}>
                        Geçen aya göre{" "}
                        {data.receipt_count > data.previous_month_count
                          ? "+"
                          : ""}
                        {data.receipt_count - data.previous_month_count}
                      </Text>
                    </View>
                  )}
                </View>
              </View>

              {/* Card 2: KDV */}
              <View style={[glassStyles.card, styles.cardFixed]}>
                <View style={styles.cardTopRow}>
                  <Text style={styles.cardLabel} numberOfLines={1}>
                    Toplam KDV
                  </Text>
                  <Ionicons
                    name="wallet-outline"
                    size={20}
                    color={palette.primary}
                    style={{ opacity: 0.8 }}
                  />
                </View>
                <View>
                  <Text style={styles.cardValueMd} numberOfLines={1}>
                    {formatTLPlain(data.total_tax)}{" "}
                    <Text style={styles.cardTL}>TL</Text>
                  </Text>
                  <Text style={styles.kdvHint}>
                    İade edilebilir tahmini tutar
                  </Text>
                </View>
              </View>

              {/* Card 3: Gider */}
              <View
                style={[
                  glassStyles.card,
                  styles.cardFixed,
                  styles.cardErrorOverflow,
                ]}
              >
                <View style={styles.errorGlow} />
                <View style={[styles.cardTopRow, styles.z10]}>
                  <Text style={styles.cardLabel} numberOfLines={1}>
                    Toplam Gider
                  </Text>
                  <Ionicons
                    name="warning-outline"
                    size={20}
                    color={palette.error}
                    style={{ opacity: 0.8 }}
                  />
                </View>
                <View style={styles.z10}>
                  <Text style={styles.cardValueMd} numberOfLines={1}>
                    {formatTLPlain(data.total_expense)}{" "}
                    <Text style={styles.cardTL}>TL</Text>
                  </Text>
                  <View style={styles.budgetPill}>
                    <View style={styles.budgetDot} />
                    <Text style={styles.budgetPillText}>
                      Budget Limit %{data.budget.percent}
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Summary Link — moved here from bottom */}
            <TouchableOpacity
              style={[glassStyles.card, styles.summaryLinkCard]}
              onPress={() => router.push("/summary")}
            >
              <Ionicons
                name="document-text-outline"
                size={24}
                color={palette.primary}
              />
              <Text style={styles.summaryLinkText}>
                Detaylı özet ve raporları görüntüle
              </Text>
              <Ionicons
                name="chevron-forward"
                size={20}
                color={palette.muted}
              />
            </TouchableOpacity>

            {/* AI Analysis Card */}
            <Text style={[styles.sectionTitle, { marginTop: spacing.lg }]}>
              Yapay Zeka Analizi
            </Text>
            <View style={[glassStyles.cardGlow, styles.aiCard]}>
              <View style={styles.aiGlowCircle} />
              <View style={styles.z10}>
                <View style={styles.aiIconBox}>
                  <Ionicons
                    name="sparkles-outline"
                    size={22}
                    color={palette.primary}
                    style={styles.textGlow}
                  />
                </View>
                <Text style={styles.aiTitle}>Aylık Rapor Hazır</Text>
                <Text style={styles.aiDesc} numberOfLines={3}>
                  Ekim ayı vergi avantajlarınız ve gider anormallikleri
                  analiz edildi.
                </Text>
              </View>
              <TouchableOpacity
                style={styles.z10}
                activeOpacity={0.85}
                onPress={() =>
                  Alert.alert("Rapor", "Rapor indirme işlemi başlatıldı.")
                }
              >
                <LinearGradient
                  colors={[palette.primaryContainer, palette.primary]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 0, y: 1 }}
                  style={styles.aiDownloadBtn}
                >
                  <Ionicons
                    name="download-outline"
                    size={20}
                    color={palette.onPrimary}
                  />
                  <Text style={styles.aiDownloadText}>İndir</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>

            {/* Category Breakdown */}
            {data.category_breakdown.length > 0 && (
              <>
                <Text
                  style={[styles.sectionTitle, { marginTop: spacing.lg }]}
                >
                  Kategori Dağılımı
                </Text>
                {data.category_breakdown.slice(0, 5).map((c) => {
                  const catColor =
                    CATEGORY_COLORS[c.category] || palette.primary;
                  return (
                    <View
                      key={c.category}
                      style={[glassStyles.card, styles.catRow]}
                    >
                      <View style={styles.catLeft}>
                        <View
                          style={[styles.catDot, { backgroundColor: catColor }]}
                        />
                        <Text style={styles.catName} numberOfLines={1}>
                          {c.category}
                        </Text>
                      </View>
                      <View style={styles.catRight}>
                      <Text style={styles.catAmount} numberOfLines={1}>
                        {formatTLPlain(c.total)} TL
                      </Text>
                        <View style={styles.catBarBg}>
                          <View
                            style={[
                              styles.catBarFill,
                              {
                                width: `${c.percent}%`,
                                backgroundColor: catColor,
                              },
                            ]}
                          />
                        </View>
                        <Text style={styles.catPct}>%{c.percent}</Text>
                      </View>
                    </View>
                  );
                })}
              </>
            )}
          </>
        ) : null}

        <View style={{ height: spacing["2xl"] }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: palette.bg,
  },
  /* Header — matches HTML exactly */
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: "rgba(19,19,27,0.6)",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.1)",
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(192,193,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    overflow: "hidden",
  },
  avatarText: {
    fontFamily: "PlusJakartaSans-700",
    fontSize: 16,
    fontWeight: "700",
    color: palette.primary,
  },
  greeting: {
    ...typography.labelCaps,
    color: palette.onSurfaceVariant,
    opacity: 0.7,
  },
  headerName: {
    ...typography.headlineSm,
    color: palette.onSurface,
    fontWeight: "700",
    letterSpacing: -0.6,
    flexShrink: 1,
  },
  bell: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: palette.surfaceSolid,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
  },
  /* Content */
  content: {
    paddingHorizontal: spacing.md,
    flexGrow: 1,
  },
  /* Summary Cards — stacked vertically (grid-cols-1) */
  cardsColumn: {
    flexDirection: "column",
    gap: spacing.gutter,
    marginBottom: spacing.lg,
  },
  cardFixed: {
    height: 180,
    padding: spacing.lg,
    justifyContent: "space-between",
  },
  cardTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  cardLabel: {
    ...typography.labelCaps,
    color: palette.onSurfaceVariant,
    flexShrink: 1,
  },
  cardValueLg: {
    ...typography.displayLg,
    color: palette.onSurface,
    flexShrink: 1,
    marginBottom: spacing.xs,
  },
  cardValueSuffix: {
    ...typography.headlineSm,
    color: palette.onSurfaceVariant,
  },
  cardValueMd: {
    ...typography.headlineMd,
    color: palette.onSurface,
    flexShrink: 1,
    marginBottom: spacing.xs,
  },
  cardTL: {
    color: palette.onSurfaceVariant,
  },
  trendRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  trendText: {
    ...typography.monoData,
    color: palette.secondary,
    flexShrink: 1,
  },
  kdvHint: {
    ...typography.monoData,
    color: palette.onSurfaceVariant,
    flexShrink: 1,
  },
  /* Card 3 special */
  cardErrorOverflow: {
    overflow: "hidden",
  },
  errorGlow: {
    position: "absolute",
    top: 0,
    right: 0,
    width: 96,
    height: 96,
    backgroundColor: "rgba(255,180,171,0.1)",
    borderRadius: 48,
  },
  z10: {
    zIndex: 10,
  },
  budgetPill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: "rgba(255,180,171,0.2)",
    backgroundColor: "rgba(255,180,171,0.1)",
  },
  budgetDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: palette.error,
  },
  budgetPillText: {
    ...typography.monoData,
    color: palette.error,
    flexShrink: 1,
  },
  /* Sections */
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.headlineSm,
    color: palette.onSurface,
    marginBottom: spacing.md,
  },
  /* AI Analysis */
  aiCard: {
    height: 300,
    padding: spacing.lg,
    justifyContent: "space-between",
    overflow: "hidden",
  },
  aiGlowCircle: {
    position: "absolute",
    top: -50,
    right: -50,
    width: 128,
    height: 128,
    backgroundColor: "rgba(192,193,255,0.2)",
    borderRadius: 64,
  },
  aiIconBox: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: "rgba(192,193,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(192,193,255,0.2)",
    marginBottom: spacing.md,
  },
  textGlow: {
    textShadowColor: "rgba(192,193,255,0.5)",
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  aiTitle: {
    ...typography.headlineSm,
    color: palette.onSurface,
    marginBottom: spacing.xs,
  },
  aiDesc: {
    ...typography.bodyMd,
    color: palette.onSurfaceVariant,
    marginBottom: spacing.lg,
    flexShrink: 1,
  },
  aiDownloadBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: 12,
  },
  aiDownloadText: {
    ...typography.bodyLg,
    color: palette.onPrimary,
    fontWeight: "700",
  },
  /* Category Breakdown */
  catRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.sm,
    padding: spacing.md,
  },
  catLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  catDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  catName: {
    ...typography.bodyMd,
    color: palette.onSurface,
    flexShrink: 1,
  },
  catRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    flex: 1,
    justifyContent: "flex-end",
  },
  catAmount: {
    ...typography.monoData,
    color: palette.onSurface,
    flexShrink: 1,
  },
  catBarBg: {
    width: 60,
    height: 4,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 2,
    overflow: "hidden",
  },
  catBarFill: {
    height: "100%",
    borderRadius: 2,
  },
  catPct: {
    ...typography.labelCaps,
    color: palette.muted,
    width: 36,
    textAlign: "right",
    flexShrink: 1,
  },
  /* Summary Link */
  summaryLinkCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.lg,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  summaryLinkText: {
    ...typography.bodyMd,
    color: palette.onSurface,
    flex: 1,
    flexShrink: 1,
  },
  /* Error */
  errorCard: {
    alignItems: "center",
    gap: spacing.sm,
    marginTop: spacing.xl,
    padding: spacing.lg,
  },
  errorText: {
    ...typography.bodyMd,
    color: palette.error,
    textAlign: "center",
    flexShrink: 1,
  },
  retryBtn: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    backgroundColor: "rgba(192,193,255,0.1)",
    borderRadius: 12,
  },
  retryText: {
    ...typography.labelCaps,
    color: palette.primary,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingTop: 120,
  },
});
