import { BlurView } from "expo-blur";
import { isLiquidGlassAvailable } from "expo-glass-effect";
import { Tabs } from "expo-router";
import { Icon, Label, NativeTabs } from "expo-router/unstable-native-tabs";
import { SymbolView } from "expo-symbols";
import { Feather } from "@expo/vector-icons";
import React from "react";
import { Platform, StyleSheet, View, useColorScheme } from "react-native";
import { useColors } from "@/hooks/useColors";
import { useSafeAreaInsets } from "react-native-safe-area-context";

function NativeProviderTabs() {
  return (
    <NativeTabs>
      <NativeTabs.Trigger name="dashboard">
        <Icon sf={{ default: "chart.bar", selected: "chart.bar.fill" }} />
        <Label>لوحتي</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="my-services">
        <Icon sf={{ default: "wrench.and.screwdriver", selected: "wrench.and.screwdriver.fill" }} />
        <Label>خدماتي</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="incoming-orders">
        <Icon sf={{ default: "tray.and.arrow.down", selected: "tray.and.arrow.down.fill" }} />
        <Label>الطلبات</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="provider-profile">
        <Icon sf={{ default: "person", selected: "person.fill" }} />
        <Label>الحساب</Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}

function ClassicProviderTabs() {
  const colors = useColors();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const isIOS = Platform.OS === "ios";
  const isWeb = Platform.OS === "web";
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.mutedForeground,
        tabBarStyle: {
          position: "absolute",
          backgroundColor: isIOS ? "transparent" : colors.background,
          borderTopWidth: isWeb ? 1 : 0,
          borderTopColor: colors.border,
          elevation: 0,
          paddingBottom: isIOS ? insets.bottom : 0,
          ...(isWeb ? { height: 84 } : {}),
        },
        tabBarBackground: () =>
          isIOS ? (
            <BlurView intensity={100} tint={isDark ? "dark" : "light"} style={StyleSheet.absoluteFill} />
          ) : isWeb ? (
            <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.background }]} />
          ) : null,
      }}
    >
      <Tabs.Screen name="dashboard" options={{
        title: "لوحتي",
        tabBarIcon: ({ color }) => isIOS
          ? <SymbolView name="chart.bar.fill" tintColor={color} size={22} />
          : <Feather name="bar-chart-2" size={22} color={color} />,
      }} />
      <Tabs.Screen name="my-services" options={{
        title: "خدماتي",
        tabBarIcon: ({ color }) => isIOS
          ? <SymbolView name="wrench.fill" tintColor={color} size={22} />
          : <Feather name="tool" size={22} color={color} />,
      }} />
      <Tabs.Screen name="incoming-orders" options={{
        title: "الطلبات",
        tabBarIcon: ({ color }) => isIOS
          ? <SymbolView name="tray.and.arrow.down.fill" tintColor={color} size={22} />
          : <Feather name="inbox" size={22} color={color} />,
      }} />
      <Tabs.Screen name="provider-profile" options={{
        title: "الحساب",
        tabBarIcon: ({ color }) => isIOS
          ? <SymbolView name="person.fill" tintColor={color} size={22} />
          : <Feather name="user" size={22} color={color} />,
      }} />
    </Tabs>
  );
}

export default function ProviderTabLayout() {
  if (isLiquidGlassAvailable()) return <NativeProviderTabs />;
  return <ClassicProviderTabs />;
}
