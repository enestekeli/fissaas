import { TextStyle } from "react-native";

export const palette = {
  bg: "#13131b",
  surface: "rgba(31,31,39,0.4)",
  surfaceGlow: "rgba(31,31,39,0.6)",
  surfaceSolid: "#1F1F27",
  surfaceHigh: "rgba(31,31,39,0.7)",
  border: "rgba(255,255,255,0.05)",
  borderLight: "rgba(255,255,255,0.1)",
  primary: "#C0C1FF",
  primaryDim: "#E1E0FF",
  primaryContainer: "#8083FF",
  secondary: "#4FDBC8",
  secondaryContainer: "#04B4A2",
  tertiary: "#FFB783",
  error: "#FFB4AB",
  onSurface: "#E4E1ED",
  onSurfaceVariant: "#C7C4D7",
  muted: "#908FA0",
  onPrimary: "#1000A9",
} as const;

export const radius = {
  card: 24,
  input: 12,
  button: 12,
  full: 9999,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 40,
  "2xl": 64,
  gutter: 20,
} as const;

export const typography = {
  displayLg: {
    fontFamily: "PlusJakartaSans-700",
    fontSize: 48,
    fontWeight: "700",
    lineHeight: 48 * 1.1,
    letterSpacing: -0.02 * 48,
  } as TextStyle,
  headlineMd: {
    fontFamily: "PlusJakartaSans-600",
    fontSize: 32,
    fontWeight: "600",
    lineHeight: 32 * 1.2,
    letterSpacing: -0.01 * 32,
  } as TextStyle,
  headlineSm: {
    fontFamily: "PlusJakartaSans-600",
    fontSize: 24,
    fontWeight: "600",
    lineHeight: 24 * 1.3,
  } as TextStyle,
  bodyLg: {
    fontFamily: "HankenGrotesk-400",
    fontSize: 18,
    fontWeight: "400",
    lineHeight: 18 * 1.6,
  } as TextStyle,
  bodyMd: {
    fontFamily: "HankenGrotesk-400",
    fontSize: 16,
    fontWeight: "400",
    lineHeight: 16 * 1.6,
  } as TextStyle,
  monoData: {
    fontFamily: "Geist-500",
    fontSize: 14,
    fontWeight: "500",
    lineHeight: 14 * 1.4,
    fontVariant: ["tabular-nums"] as TextStyle["fontVariant"],
  } as TextStyle,
  labelCaps: {
    fontFamily: "Geist-600",
    fontSize: 12,
    fontWeight: "600",
    lineHeight: 12,
    letterSpacing: 0.08 * 12,
    textTransform: "uppercase",
  } as TextStyle,
} as const;

export const glassStyles = {
  card: {
    backgroundColor: palette.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: palette.border,
  },
  cardGlow: {
    backgroundColor: palette.surfaceGlow,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: "rgba(192,193,255,0.2)",
  },
  layer: {
    backgroundColor: palette.surfaceHigh,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: "transparent",
  },
  input: {
    backgroundColor: "rgba(31,31,39,0.5)",
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: "rgba(144,143,160,0.2)",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(192,193,255,0.3)",
  },
};

export const categoryIcons: Record<string, string> = {
  Yemek: "restaurant",
  Akaryakıt: "local-gas-station",
  Ofis: "chair-alt",
  Yazılım: "code",
  Kırtasiye: "edit",
  Diğer: "apps",
};

export const CATEGORY_COLORS: Record<string, string> = {
  Yemek: palette.primary,
  Akaryakıt: palette.secondary,
  Ofis: palette.tertiary,
  Yazılım: "#494BD6",
  Kırtasiye: "#71F8E4",
  Diğer: palette.muted,
};
