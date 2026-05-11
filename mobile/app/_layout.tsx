import { StatusBar } from "expo-status-bar";
import { Stack, Redirect, usePathname } from "expo-router";
import { useAuthStore } from "../src/store/auth";
import { useEffect } from "react";
import { View, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";

SplashScreen.preventAutoHideAsync();

const PUBLIC_ROUTES = ["/login"];

export default function RootLayout() {
  const { token, hydrated, loadSession } = useAuthStore();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();

  const [fontsLoaded] = useFonts({
    "PlusJakartaSans-600": require("@expo-google-fonts/plus-jakarta-sans/600SemiBold/PlusJakartaSans_600SemiBold.ttf"),
    "PlusJakartaSans-700": require("@expo-google-fonts/plus-jakarta-sans/700Bold/PlusJakartaSans_700Bold.ttf"),
    "HankenGrotesk-400": require("@expo-google-fonts/hanken-grotesk/400Regular/HankenGrotesk_400Regular.ttf"),
    "Geist-400": require("@expo-google-fonts/geist/400Regular/Geist_400Regular.ttf"),
    "Geist-500": require("@expo-google-fonts/geist/500Medium/Geist_500Medium.ttf"),
    "Geist-600": require("@expo-google-fonts/geist/600SemiBold/Geist_600SemiBold.ttf"),
  });

  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  useEffect(() => {
    loadSession();
  }, []);

  if (!fontsLoaded || !hydrated) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: "#13131b",
          alignItems: "center",
          justifyContent: "center",
          paddingTop: insets.top,
        }}
      >
        <ActivityIndicator size="large" color="#C0C1FF" />
      </View>
    );
  }

  const isPublic = PUBLIC_ROUTES.includes(pathname);

  if (!token && !isPublic) {
    return <Redirect href="/login" />;
  }

  if (token && isPublic) {
    return <Redirect href="/" />;
  }

  return (
    <>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="login" />
        <Stack.Screen name="summary" options={{ presentation: "card" }} />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="camera"
          options={{ presentation: "fullScreenModal" }}
        />
      </Stack>
    </>
  );
}
