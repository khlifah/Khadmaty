import React, { useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, Platform, ScrollView,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/context/AuthContext";

const PROFESSIONS = ["سباك", "كهربائي", "نجار", "فني تكييف", "دهان", "ميكانيكي", "بناء", "أخرى"];

export default function RegisterScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { role } = useLocalSearchParams<{ role: string }>();
  const { signUp } = useAuth();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [profession, setProfession] = useState(PROFESSIONS[0]);
  const [loading, setLoading] = useState(false);
  const [showProfessions, setShowProfessions] = useState(false);

  const topPadding = Platform.OS === "web" ? 67 : insets.top;

  async function handleRegister() {
    if (!fullName || !email || !password || !phone) {
      Alert.alert("خطأ", "يرجى ملء جميع الحقول");
      return;
    }
    setLoading(true);
    const { error } = await signUp(
      email, password, fullName, phone,
      (role as "customer" | "provider") ?? "customer",
      role === "provider" ? profession : undefined
    );
    setLoading(false);
    if (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert("خطأ في التسجيل", error);
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (role === "provider") {
        router.replace("/pending-approval");
      }
    }
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={[styles.container, { paddingTop: topPadding + 20, paddingBottom: 40 }]}
      keyboardShouldPersistTaps="handled"
    >
      <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
        <Ionicons name="arrow-back" size={24} color={colors.foreground} />
      </TouchableOpacity>

      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.foreground }]}>إنشاء حساب</Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
          {role === "provider" ? "مزود خدمة" : "زبون"}
        </Text>
      </View>

      <View style={styles.form}>
        {[
          { label: "الاسم الكامل", value: fullName, setter: setFullName, placeholder: "محمد أحمد", icon: "person-outline" as const, type: "default" as const },
          { label: "البريد الإلكتروني", value: email, setter: setEmail, placeholder: "example@email.com", icon: "mail-outline" as const, type: "email-address" as const },
          { label: "رقم الهاتف", value: phone, setter: setPhone, placeholder: "+966xxxxxxxxx", icon: "call-outline" as const, type: "phone-pad" as const },
          { label: "كلمة المرور", value: password, setter: setPassword, placeholder: "••••••••", icon: "lock-closed-outline" as const, type: "default" as const, secure: true },
        ].map(({ label, value, setter, placeholder, icon, type, secure }) => (
          <View key={label} style={styles.field}>
            <Text style={[styles.label, { color: colors.foreground }]}>{label}</Text>
            <View style={[styles.inputWrap, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Ionicons name={icon} size={18} color={colors.mutedForeground} style={styles.inputIcon} />
              <TextInput
                style={[styles.input, { color: colors.foreground }]}
                value={value}
                onChangeText={setter}
                placeholder={placeholder}
                placeholderTextColor={colors.mutedForeground}
                keyboardType={type}
                secureTextEntry={secure}
                autoCapitalize="none"
                textAlign="right"
              />
            </View>
          </View>
        ))}

        {role === "provider" && (
          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.foreground }]}>المهنة</Text>
            <TouchableOpacity
              style={[styles.inputWrap, { backgroundColor: colors.card, borderColor: colors.border }]}
              onPress={() => setShowProfessions(!showProfessions)}
            >
              <Ionicons name="hammer-outline" size={18} color={colors.mutedForeground} style={styles.inputIcon} />
              <Text style={[styles.input, { color: colors.foreground, lineHeight: 52 }]}>{profession}</Text>
              <Ionicons name="chevron-down" size={18} color={colors.mutedForeground} />
            </TouchableOpacity>
            {showProfessions && (
              <View style={[styles.dropdown, { backgroundColor: colors.card, borderColor: colors.border }]}>
                {PROFESSIONS.map((p) => (
                  <TouchableOpacity
                    key={p}
                    style={[styles.dropdownItem, { borderBottomColor: colors.border }]}
                    onPress={() => { setProfession(p); setShowProfessions(false); }}
                  >
                    <Text style={[styles.dropdownText, { color: p === profession ? colors.primary : colors.foreground }]}>{p}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        )}

        <TouchableOpacity
          style={[styles.btn, { backgroundColor: colors.primary, opacity: loading ? 0.7 : 1 }]}
          onPress={handleRegister}
          disabled={loading}
          activeOpacity={0.8}
        >
          <Text style={[styles.btnText, { color: colors.primaryForeground }]}>
            {loading ? "جاري التسجيل..." : "إنشاء حساب"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.back()} style={styles.loginLink}>
          <Text style={[styles.loginLinkText, { color: colors.primary }]}>لديك حساب؟ تسجيل الدخول</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 24 },
  backBtn: { marginBottom: 20 },
  header: { alignItems: "center", marginBottom: 32 },
  title: { fontSize: 26, fontFamily: "Inter_700Bold", marginBottom: 4 },
  subtitle: { fontSize: 14, fontFamily: "Inter_400Regular" },
  form: { gap: 16 },
  field: { gap: 8 },
  label: { fontSize: 14, fontFamily: "Inter_500Medium", textAlign: "right" },
  inputWrap: {
    flexDirection: "row", alignItems: "center",
    borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, height: 52,
  },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  dropdown: {
    borderWidth: 1, borderRadius: 12, overflow: "hidden", marginTop: -8,
  },
  dropdownItem: { padding: 14, borderBottomWidth: 1 },
  dropdownText: { fontSize: 15, fontFamily: "Inter_400Regular", textAlign: "right" },
  btn: { height: 52, borderRadius: 12, justifyContent: "center", alignItems: "center", marginTop: 8 },
  btnText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  loginLink: { alignItems: "center", marginTop: 8 },
  loginLinkText: { fontSize: 14, fontFamily: "Inter_500Medium" },
});
