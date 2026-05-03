import React from "react";
import {
  View, Text, TouchableOpacity, StyleSheet, Image, Platform,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";

export default function RoleSelectScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const topPadding = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: topPadding + 20 }]}>
      <View style={styles.logoArea}>
        <View style={[styles.logoCircle, { backgroundColor: colors.primary }]}>
          <Ionicons name="construct" size={40} color={colors.primaryForeground} />
        </View>
        <Text style={[styles.appName, { color: colors.foreground }]}>خدماتي</Text>
        <Text style={[styles.tagline, { color: colors.mutedForeground }]}>منصة الخدمات المنزلية</Text>
      </View>

      <View style={styles.cardsArea}>
        <TouchableOpacity
          style={[styles.roleCard, { backgroundColor: colors.card, borderColor: colors.border }]}
          onPress={() => router.push({ pathname: "/auth/login", params: { role: "customer" } })}
          activeOpacity={0.8}
        >
          <View style={[styles.cardIcon, { backgroundColor: colors.primary + "20" }]}>
            <Ionicons name="person" size={32} color={colors.primary} />
          </View>
          <View style={styles.cardText}>
            <Text style={[styles.cardTitle, { color: colors.foreground }]}>زبون</Text>
            <Text style={[styles.cardSub, { color: colors.mutedForeground }]}>ابحث عن خدمات واطلب مزودين</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.mutedForeground} />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.roleCard, { backgroundColor: colors.card, borderColor: colors.border }]}
          onPress={() => router.push({ pathname: "/auth/login", params: { role: "provider" } })}
          activeOpacity={0.8}
        >
          <View style={[styles.cardIcon, { backgroundColor: colors.accent + "20" }]}>
            <Ionicons name="hammer" size={32} color={colors.accent} />
          </View>
          <View style={styles.cardText}>
            <Text style={[styles.cardTitle, { color: colors.foreground }]}>مزود خدمة</Text>
            <Text style={[styles.cardSub, { color: colors.mutedForeground }]}>قدم خدماتك واكسب دخلاً</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.mutedForeground} />
        </TouchableOpacity>
      </View>

      <Text style={[styles.footer, { color: colors.mutedForeground }]}>
        منصة آمنة وموثوقة للخدمات المنزلية
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  logoArea: {
    alignItems: "center",
    marginBottom: 48,
    marginTop: 20,
  },
  logoCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
  },
  appName: {
    fontSize: 36,
    fontFamily: "Inter_700Bold",
    marginBottom: 4,
  },
  tagline: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  cardsArea: {
    gap: 16,
    flex: 1,
  },
  roleCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    gap: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  cardIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
  },
  cardText: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
    marginBottom: 4,
    textAlign: "right",
  },
  cardSub: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    textAlign: "right",
  },
  footer: {
    textAlign: "center",
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    marginTop: 24,
  },
});
