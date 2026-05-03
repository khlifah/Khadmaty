import React, { useEffect } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "expo-router";

export default function PendingApprovalScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { signOut, refreshProfile, providerProfile } = useAuth();
  const router = useRouter();

  const topPadding = Platform.OS === "web" ? 67 : insets.top;

  useEffect(() => {
    const interval = setInterval(async () => {
      await refreshProfile();
      if (providerProfile?.verification_status === "approved") {
        router.replace("/(provider)/dashboard");
      } else if (providerProfile?.verification_status === "rejected") {
        router.replace("/rejected");
      }
    }, 10000);
    return () => clearInterval(interval);
  }, [providerProfile]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: topPadding }]}>
      <View style={styles.content}>
        <View style={[styles.iconBg, { backgroundColor: colors.warning + "20" }]}>
          <Ionicons name="time-outline" size={56} color={colors.warning} />
        </View>
        <Text style={[styles.title, { color: colors.foreground }]}>في انتظار الموافقة</Text>
        <Text style={[styles.desc, { color: colors.mutedForeground }]}>
          تم تسجيل حسابك بنجاح. يقوم فريقنا بمراجعة بياناتك وسيتم إخطارك عند الموافقة.
        </Text>
        <View style={[styles.infoCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Ionicons name="information-circle-outline" size={20} color={colors.primary} />
          <Text style={[styles.infoText, { color: colors.mutedForeground }]}>
            عادة ما تستغرق المراجعة من 24 إلى 48 ساعة
          </Text>
        </View>
      </View>
      <TouchableOpacity
        style={[styles.logoutBtn, { borderColor: colors.border }]}
        onPress={signOut}
        activeOpacity={0.8}
      >
        <Ionicons name="log-out-outline" size={20} color={colors.destructive} />
        <Text style={[styles.logoutText, { color: colors.destructive }]}>تسجيل الخروج</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 24, paddingBottom: 40 },
  content: { flex: 1, justifyContent: "center", alignItems: "center", gap: 20 },
  iconBg: { width: 100, height: 100, borderRadius: 50, justifyContent: "center", alignItems: "center" },
  title: { fontSize: 24, fontFamily: "Inter_700Bold", textAlign: "center" },
  desc: { fontSize: 15, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 24 },
  infoCard: {
    flexDirection: "row", alignItems: "center", gap: 10,
    padding: 16, borderRadius: 12, borderWidth: 1, width: "100%",
  },
  infoText: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "right", lineHeight: 20 },
  logoutBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 8, height: 52, borderRadius: 12, borderWidth: 1,
  },
  logoutText: { fontSize: 16, fontFamily: "Inter_500Medium" },
});
