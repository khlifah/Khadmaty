import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/context/AuthContext";

export default function RejectedScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { signOut } = useAuth();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: topPadding }]}>
      <View style={styles.content}>
        <View style={[styles.iconBg, { backgroundColor: colors.destructive + "20" }]}>
          <Ionicons name="close-circle-outline" size={56} color={colors.destructive} />
        </View>
        <Text style={[styles.title, { color: colors.foreground }]}>تم رفض الحساب</Text>
        <Text style={[styles.desc, { color: colors.mutedForeground }]}>
          عذراً، لم يتمكن فريقنا من الموافقة على حسابك. يمكنك التواصل معنا لمزيد من المعلومات.
        </Text>
      </View>
      <TouchableOpacity
        style={[styles.logoutBtn, { backgroundColor: colors.destructive }]}
        onPress={signOut}
        activeOpacity={0.8}
      >
        <Text style={[styles.logoutText, { color: "#fff" }]}>تسجيل الخروج</Text>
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
  logoutBtn: { height: 52, borderRadius: 12, justifyContent: "center", alignItems: "center" },
  logoutText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
});
