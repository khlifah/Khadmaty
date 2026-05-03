import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, Alert, Platform, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/context/AuthContext";

export default function ProviderProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { profile, providerProfile, signOut } = useAuth();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;

  function handleSignOut() {
    Alert.alert("تسجيل الخروج", "هل تريد تسجيل الخروج؟", [
      { text: "إلغاء", style: "cancel" },
      { text: "تسجيل الخروج", style: "destructive", onPress: signOut },
    ]);
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ paddingBottom: 100 }}>
      <View style={[styles.header, { paddingTop: topPadding + 16, backgroundColor: colors.primary }]}>
        <View style={styles.avatar}>
          <Ionicons name="person" size={36} color="#fff" />
        </View>
        <Text style={styles.name}>{profile?.full_name ?? "..."}</Text>
        <Text style={styles.profession}>{providerProfile?.profession ?? ""}</Text>
        {providerProfile?.rating_avg != null && (
          <View style={styles.ratingRow}>
            <Ionicons name="star" size={14} color="#ffd700" />
            <Text style={styles.ratingText}>{providerProfile.rating_avg.toFixed(1)}</Text>
          </View>
        )}
      </View>

      <View style={styles.content}>
        {[
          { icon: "mail-outline" as const, label: "البريد الإلكتروني", value: profile?.email ?? "—" },
          { icon: "call-outline" as const, label: "الهاتف", value: profile?.phone ?? "غير محدد" },
          { icon: "hammer-outline" as const, label: "المهنة", value: providerProfile?.profession ?? "—" },
          { icon: "time-outline" as const, label: "سنوات الخبرة", value: providerProfile?.experience_years != null ? `${providerProfile.experience_years} سنوات` : "غير محدد" },
        ].map(({ icon, label, value }) => (
          <View key={label} style={[styles.infoRow, { borderBottomColor: colors.border }]}>
            <Ionicons name={icon} size={18} color={colors.mutedForeground} />
            <View style={styles.infoText}>
              <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>{label}</Text>
              <Text style={[styles.infoValue, { color: colors.foreground }]}>{value}</Text>
            </View>
          </View>
        ))}

        <TouchableOpacity
          style={[styles.signOutBtn, { borderColor: colors.destructive }]}
          onPress={handleSignOut}
          activeOpacity={0.8}
        >
          <Ionicons name="log-out-outline" size={20} color={colors.destructive} />
          <Text style={[styles.signOutText, { color: colors.destructive }]}>تسجيل الخروج</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: "center", paddingBottom: 32, paddingHorizontal: 20, gap: 6 },
  avatar: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: "rgba(255,255,255,0.25)", justifyContent: "center", alignItems: "center",
  },
  name: { fontSize: 20, fontFamily: "Inter_700Bold", color: "#fff" },
  profession: { fontSize: 14, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.8)" },
  ratingRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  ratingText: { color: "#fff", fontSize: 13, fontFamily: "Inter_600SemiBold" },
  content: { padding: 20, gap: 0 },
  infoRow: {
    flexDirection: "row", alignItems: "center", gap: 14,
    paddingVertical: 16, borderBottomWidth: 1,
  },
  infoText: { flex: 1 },
  infoLabel: { fontSize: 12, fontFamily: "Inter_400Regular", marginBottom: 2, textAlign: "right" },
  infoValue: { fontSize: 15, fontFamily: "Inter_500Medium", textAlign: "right" },
  signOutBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 8, height: 52, borderRadius: 12, borderWidth: 1.5, marginTop: 32,
  },
  signOutText: { fontSize: 16, fontFamily: "Inter_500Medium" },
});
