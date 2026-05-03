import React, { useState } from "react";
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ScrollView, Alert, Platform, ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";

const CATEGORIES = ["سباكة", "كهرباء", "نجارة", "تكييف", "دهان", "بناء", "تنظيف", "أخرى"];

export default function AddServiceScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { providerProfile } = useAuth();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [showCategories, setShowCategories] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    if (!title || !price || !providerProfile) {
      Alert.alert("خطأ", "يرجى ملء الحقول المطلوبة");
      return;
    }
    setLoading(true);
    const { error } = await supabase.from("services").insert({
      provider_id: providerProfile.id,
      title,
      description: description || null,
      price: parseFloat(price),
      category,
      is_active: true,
    });
    setLoading(false);
    if (error) {
      Alert.alert("خطأ", "فشل إضافة الخدمة");
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.back();
    }
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={[styles.container, { paddingTop: topPadding + 16, paddingBottom: 40 }]}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.foreground }]}>إضافة خدمة</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.form}>
        {[
          { label: "عنوان الخدمة *", value: title, setter: setTitle, placeholder: "مثال: تركيب مكيف", icon: "text-outline" as const },
          { label: "السعر (ر.س) *", value: price, setter: setPrice, placeholder: "150", icon: "cash-outline" as const, keyboard: "numeric" as const },
        ].map(({ label, value, setter, placeholder, icon, keyboard }) => (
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
                keyboardType={keyboard ?? "default"}
                textAlign="right"
              />
            </View>
          </View>
        ))}

        <View style={styles.field}>
          <Text style={[styles.label, { color: colors.foreground }]}>الوصف</Text>
          <View style={[styles.textAreaWrap, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <TextInput
              style={[styles.textArea, { color: colors.foreground }]}
              value={description}
              onChangeText={setDescription}
              placeholder="وصف تفصيلي للخدمة..."
              placeholderTextColor={colors.mutedForeground}
              multiline
              numberOfLines={4}
              textAlign="right"
              textAlignVertical="top"
            />
          </View>
        </View>

        <View style={styles.field}>
          <Text style={[styles.label, { color: colors.foreground }]}>الفئة</Text>
          <TouchableOpacity
            style={[styles.inputWrap, { backgroundColor: colors.card, borderColor: colors.border }]}
            onPress={() => setShowCategories(!showCategories)}
          >
            <Ionicons name="list-outline" size={18} color={colors.mutedForeground} style={styles.inputIcon} />
            <Text style={[styles.input, { color: colors.foreground, lineHeight: 52 }]}>{category}</Text>
            <Ionicons name="chevron-down" size={18} color={colors.mutedForeground} />
          </TouchableOpacity>
          {showCategories && (
            <View style={[styles.dropdown, { backgroundColor: colors.card, borderColor: colors.border }]}>
              {CATEGORIES.map(c => (
                <TouchableOpacity key={c} style={[styles.dropdownItem, { borderBottomColor: colors.border }]} onPress={() => { setCategory(c); setShowCategories(false); }}>
                  <Text style={[styles.dropdownText, { color: c === category ? colors.primary : colors.foreground }]}>{c}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        <TouchableOpacity
          style={[styles.submitBtn, { backgroundColor: colors.primary, opacity: loading ? 0.7 : 1 }]}
          onPress={handleSubmit}
          disabled={loading}
          activeOpacity={0.8}
        >
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitBtnText}>إضافة الخدمة</Text>}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 24 },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 28 },
  title: { fontSize: 18, fontFamily: "Inter_700Bold" },
  form: { gap: 18 },
  field: { gap: 8 },
  label: { fontSize: 14, fontFamily: "Inter_500Medium", textAlign: "right" },
  inputWrap: {
    flexDirection: "row", alignItems: "center",
    borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, height: 52,
  },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  textAreaWrap: { borderWidth: 1, borderRadius: 12, padding: 14 },
  textArea: { fontSize: 15, fontFamily: "Inter_400Regular", minHeight: 90 },
  dropdown: { borderWidth: 1, borderRadius: 12, overflow: "hidden", marginTop: -6 },
  dropdownItem: { padding: 14, borderBottomWidth: 1 },
  dropdownText: { fontSize: 15, fontFamily: "Inter_400Regular", textAlign: "right" },
  submitBtn: { height: 52, borderRadius: 12, justifyContent: "center", alignItems: "center", marginTop: 8 },
  submitBtnText: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: "#fff" },
});
