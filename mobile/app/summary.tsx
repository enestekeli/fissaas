import { useState } from "react";
import { router } from "expo-router";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSummary } from "../src/hooks/useSummary";
import {
  palette,
  spacing,
  typography,
  glassStyles,
  CATEGORY_COLORS,
  categoryIcons,
} from "../src/theme";

function formatTL(amount: number): string {
  return new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency: "TRY",
    minimumFractionDigits: 0,
  }).format(amount);
}

function splitAmount(amount: number): { whole: string; decimal: string } {
  const str = amount.toFixed(2);
  const [intPart, decPart] = str.split(".");
  const whole = new Intl.NumberFormat("en-US").format(parseInt(intPart, 10));
  return { whole: `\u20BA${whole}`, decimal: `.${decPart}` };
}

const ALL_CATEGORIES = [
  "T\u00FCm\u00FC",
  "Yemek",
  "Akaryak\u0131t",
  "Ofis",
  "Yaz\u0131l\u0131m",
  "K\u0131rtasiye",
  "Di\u011Fer",
];

const CAT_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  Yemek: "restaurant",
  "Akaryak\u0131t": "flame",
  Ofis: "briefcase",
  "Yaz\u0131l\u0131m": "code-slash",
  "K\u0131rtasiye": "create",
  "Di\u011Fer": "apps",
};

export default function SummaryScreen() {
  const { data, loading, error, refetch } = useSummary();
  const [selectedCategory, setSelectedCategory] = useState("T\u00FCm\u00FC");
  const insets = useSafeAreaInsets();

  const filteredCategories =
    selectedCategory === "T\u00FCm\u00FC"
      ? data?.category_breakdown || []
      : data?.category_breakdown.filter(
          (c) => c.category === selectedCategory,
        ) || [];

  const monthLabel = new Date().toLocaleDateString("tr-TR", {
    month: "long",
    year: "numeric",
  });

  return (
    <View style={styles.root}>
      {/* Top App Bar */}
      <View style={[styles.topBar, { paddingTop: insets.top + 12 }]}>
        <TouchableOpacity style={styles.navBtn} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color={palette.onSurface} />
        </TouchableOpacity>
        <Text style={styles.topTitle}>Finansal {"\u00D6"}zet</Text>
        <View style={styles.navBtn} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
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
        {/* Month Selector */}
        <View style={styles.monthBar}>
          <TouchableOpacity style={styles.monthArrow}>
            <Ionicons
              name="chevron-back"
              size={20}
              color={palette.onSurfaceVariant}
            />
          </TouchableOpacity>
          <Text style={styles.monthTitle}>{monthLabel}</Text>
          <TouchableOpacity style={styles.monthArrow}>
            <Ionicons
              name="chevron-forward"
              size={20}
              color={palette.onSurfaceVariant}
            />
          </TouchableOpacity>
        </View>

        {/* Filter Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.chipsScroll}
          contentContainerStyle={styles.chipsContent}
        >
          {ALL_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <TouchableOpacity
                key={cat}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => setSelectedCategory(cat)}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {cat}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {loading && !data ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={palette.primary} />
          </View>
        ) : error ? (
          <View style={styles.errorCard}>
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
        ) : data ? (
          <>
            {/* Main Insight Card */}
            <View style={styles.insightCard}>
              <LinearGradient
                colors={[
                  "transparent",
                  "rgba(192,193,255,0.5)",
                  "transparent",
                ]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.lightSweep}
              />
              <View style={styles.insightTop}>
                <View style={styles.insightLeft}>
                  <Text style={styles.insightLabel}>TOPLAM HARCAMA</Text>
                  <View style={styles.amountRow}>
                    <Text style={styles.insightAmount}>
                      {splitAmount(data.total_expense).whole}
                    </Text>
                    <Text style={styles.insightDecimal}>
                      {splitAmount(data.total_expense).decimal}
                    </Text>
                  </View>
                </View>
                <View style={styles.walletCircle}>
                  <Ionicons
                    name="wallet"
                    size={24}
                    color={palette.primary}
                  />
                </View>
              </View>
              <View style={styles.budgetSection}>
                <View style={styles.budgetRow}>
                  <Text style={styles.budgetLabel}>
                    B{"\u00FC"}t{"\u00E7"}e: {formatTL(data.budget.allocated)}
                  </Text>
                  <Text style={styles.budgetPercent}>
                    {data.budget.percent}%
                  </Text>
                </View>
                <View style={styles.progressBg}>
                  <LinearGradient
                    colors={[palette.primary, palette.secondary]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={[
                      styles.progressFill,
                      {
                        width: `${Math.min(data.budget.percent, 100)}%`,
                      },
                    ]}
                  />
                </View>
              </View>
            </View>

            {/* Category Section */}
            <Text style={styles.sectionTitle}>Kategoriler</Text>

            {filteredCategories.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>
                  Bu kategoride veri bulunamad\u0131.
                </Text>
              </View>
            ) : (
              <View style={styles.categoryGrid}>
                {filteredCategories.map((c) => {
                  const catColor = CATEGORY_COLORS[c.category] || palette.muted;
                  const iconName =
                    CAT_ICONS[c.category] ||
                    (categoryIcons[c.category] as any) ||
                    "apps";
                  return (
                    <View key={c.category} style={styles.catCard}>
                      <View style={styles.catRow}>
                        <View style={styles.catLeft}>
                          <View
                            style={[
                              styles.catIconCircle,
                              { backgroundColor: catColor + "20" },
                            ]}
                          >
                            <Ionicons
                              name={iconName}
                              size={16}
                              color={catColor}
                            />
                          </View>
                          <Text style={styles.catName} numberOfLines={1}>{c.category}</Text>
                        </View>
                        <Text style={styles.catAmount}>
                          {formatTL(c.total)}
                        </Text>
                      </View>
                      <View style={styles.catBarBg}>
                        <View
                          style={[
                            styles.catBarFill,
                            {
                              width: `${c.percent}%`,
                              backgroundColor: catColor + "CC",
                            },
                          ]}
                        />
                      </View>
                    </View>
                  );
                })}
              </View>
            )}

            {/* Bottom Back Button */}
            <TouchableOpacity
              style={styles.bottomBackBtn}
              onPress={() => router.back()}
            >
              <Ionicons
                name="arrow-back"
                size={18}
                color={palette.onSurfaceVariant}
              />
              <Text style={styles.bottomBackText}>
                G{"\u00F6"}sterge Paneline D{"\u00F6"}n
              </Text>
            </TouchableOpacity>
          </>
        ) : null}

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: palette.bg,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.md,
    paddingTop: spacing["2xl"],
    paddingBottom: spacing.md,
    backgroundColor: "rgba(19,19,27,0.8)",
    zIndex: 10,
  },
  navBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  topTitle: {
    ...typography.headlineSm,
    color: palette.onSurface,
    fontWeight: "700",
    flexShrink: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    flexGrow: 1,
  },
  monthBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "rgba(31,31,39,0.6)",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    marginBottom: spacing.md,
  },
  monthArrow: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  monthTitle: {
    ...typography.headlineSm,
    color: palette.onSurface,
    flexShrink: 1,
  },
  chipsScroll: {
    marginBottom: spacing.lg,
  },
  chipsContent: {
    gap: spacing.sm,
    paddingRight: spacing.md,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: "rgba(31,31,39,0.6)",
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
  },
  chipActive: {
    backgroundColor: "rgba(192,193,255,0.2)",
    borderColor: "rgba(192,193,255,0.3)",
    shadowColor: "rgba(192,193,255,0.15)",
    shadowOffset: { width: 0, height: 0 },
    shadowRadius: 15,
    shadowOpacity: 1,
    elevation: 4,
  },
  chipText: {
    ...typography.monoData,
    color: palette.onSurfaceVariant,
    flexShrink: 1,
  },
  chipTextActive: {
    color: palette.primary,
    flexShrink: 1,
  },
  loadingContainer: {
    paddingTop: 120,
    alignItems: "center",
  },
  errorCard: {
    ...glassStyles.card,
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.lg,
    marginTop: spacing.lg,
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
    textTransform: "none",
  },
  insightCard: {
    backgroundColor: "rgba(31,31,39,0.6)",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    padding: spacing.lg,
    marginBottom: spacing.lg,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowRadius: 32,
    shadowOpacity: 0.2,
    elevation: 8,
  },
  lightSweep: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 4,
    opacity: 0.5,
  },
  insightTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: spacing.lg,
  },
  insightLeft: {
    flex: 1,
  },
  insightLabel: {
    ...typography.labelCaps,
    color: palette.onSurfaceVariant,
    marginBottom: spacing.xs,
  },
  amountRow: {
    flexDirection: "row",
    alignItems: "baseline",
  },
  insightAmount: {
    ...typography.displayLg,
    color: palette.onSurface,
    textShadowColor: "rgba(192,193,255,0.4)",
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
    flexShrink: 1,
  },
  insightDecimal: {
    ...typography.headlineMd,
    color: palette.onSurfaceVariant,
    flexShrink: 1,
  },
  walletCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(192,193,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(192,193,255,0.2)",
  },
  budgetSection: {
    gap: spacing.sm,
  },
  budgetRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  budgetLabel: {
    ...typography.monoData,
    color: palette.onSurfaceVariant,
    flexShrink: 1,
  },
  budgetPercent: {
    ...typography.monoData,
    color: palette.secondary,
    flexShrink: 1,
  },
  progressBg: {
    height: 8,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderRadius: 4,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 4,
  },
  sectionTitle: {
    ...typography.headlineSm,
    color: palette.onSurface,
    marginBottom: spacing.md,
  },
  categoryGrid: {
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  catCard: {
    backgroundColor: "rgba(31,31,39,0.6)",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
    padding: spacing.md,
    gap: spacing.sm,
  },
  catRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  catLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  catIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  catName: {
    ...typography.monoData,
    color: palette.onSurface,
    flexShrink: 1,
  },
  catAmount: {
    ...typography.monoData,
    color: palette.onSurface,
    flexShrink: 1,
  },
  catBarBg: {
    height: 6,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 3,
    overflow: "hidden",
  },
  catBarFill: {
    height: "100%",
    borderRadius: 3,
  },
  emptyCard: {
    backgroundColor: "rgba(31,31,39,0.6)",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
    alignItems: "center",
    paddingVertical: spacing["2xl"],
    marginBottom: spacing.xl,
  },
  emptyText: {
    ...typography.bodyMd,
    color: palette.muted,
    flexShrink: 1,
  },
  bottomBackBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    backgroundColor: "rgba(31,31,39,0.6)",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
    paddingVertical: spacing.md,
    marginTop: spacing.sm,
  },
  bottomBackText: {
    ...typography.monoData,
    color: palette.onSurfaceVariant,
    flexShrink: 1,
  },
  textNowrap: { flexShrink: 1 },
  textWrap: { flexShrink: 1, flexWrap: "wrap" },
  bottomSpacer: {
    height: spacing["2xl"],
  },
});
