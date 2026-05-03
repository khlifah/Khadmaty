import React, { useState, useEffect } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, ActivityIndicator, Platform,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";

interface ServiceDetail {
  id: string;
  title: string;
  description: string | null;
  price: number;
  category: string;
  provider_id: string;
  providers: {
    id: string;
    profession: string;
    rating_avg: number | null;
    profiles: { full_name: string; phone: string | null } | null;
  } | null;
}

export default function ServiceDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { profile } = useAuth();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;

  const [service, setService] = useState<ServiceDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [ordering, setOrdering] = useState(false);

  useEffect(() => {
    supabase
      .from("services")
      .select("*, providers!services_provider_id_fkey(id, profession, rating_avg, profiles!providers_user_id_fkey(full_name, phone))")
      .eq("id", id)
      .single()
      .then(({ data }) => {
        setService(data as unknown as ServiceDetail);
        setLoading(false);
      });
  }, [id]);

  async function handleOrder() {
    if (!profile) return;
    Alert.alert("تأكيد الطلب", `هل تريد طلب خدمة "${service?.title}"؟`, [
      { text: "إلغاء", style: "cancel" },
      {
        text: "تأكيد", onPress: async () => {
          setOrdering(true);
          const { data: customer } = await supabase.from("customers").select("id").eq("user_id", profile.id).single();
          if (!customer || !service) { setOrdering(false); return; }
          const { error } = await supabase.from("orders").insert({
            customer_id: customer.id,
            provider_id: service.provider_id,
            service_id: service.id,
            status: "pending",
            total_price: service.price,
          });
          setOrdering(false);
          if (error) {
            Alert.alert("خطأ", "فشل إنشاء الطلب");
          } else {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            Alert.alert("تم", "تم إرسال طلبك بنجاح", [{ text: "حسناً", onPress: () => router.push("/(customer)/orders") }]);
          }
        }
      },
    ]);
  }

  if (loading) return <ActivityIndicator style={{ flex: 1 }} color={colors.primary} />;
  if (!service) return null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 100 }}>
        <View style={[styles.heroSection, { backgroundColor: colors.primary, paddingTop: topPadding + 16 }]}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <View style={styles.heroContent}>
            <View style={styles.heroIcon}>
              <Ionicons name="construct" size={40} color="#fff" />
            </View>
            <Text style={styles.heroTitle}>{service.title}</Text>
            <View style={[styles.categoryBadge, { backgroundColor: "rgba(255,255,255,0.2)" }]}>
              <Text style={styles.categoryText}>{service.category}</Text>
            </View>
          </View>
        </View>

        <View style={styles.content}>
          <View style={[styles.priceCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.priceLabel, { color: colors.mutedForeground }]}>السعر</Text>
            <Text style={[styles.price, { color: colors.primary }]}>{service.price} ر.س</Text>
          </View>

          {service.description && (
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.foreground }]}>الوصف</Text>
              <Text style={[styles.description, { color: colors.mutedForeground }]}>{service.description}</Text>
            </View>
          )}

          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>المزود</Text>
            <View style={[styles.providerCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={[styles.providerAvatar, { backgroundColor: colors.primary + "20" }]}>
                <Ionicons name="person" size={24} color={colors.primary} />
              </View>
              <View style={styles.providerInfo}>
                <Text style={[styles.providerName, { color: colors.foreground }]}>
                  {service.providers?.profiles?.full_name ?? "مزود خدمة"}
                </Text>
                <Text style={[styles.providerProfession, { color: colors.mutedForeground }]}>
                  {service.providers?.profession}
                </Text>
              </View>
              {service.providers?.rating_avg != null && (
                <View style={styles.rating}>
                  <Ionicons name="star" size={14} color={colors.warning} />
                  <Text style={[styles.ratingText, { color: colors.foreground }]}>
                    {service.providers.rating_avg.toFixed(1)}
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>
      </ScrollView>

      <View style={[styles.footer, { backgroundColor: colors.background, borderTopColor: colors.border, paddingBottom: insets.bottom + 16 }]}>
        <TouchableOpacity
          style={[styles.orderBtn, { backgroundColor: colors.primary, opacity: ordering ? 0.7 : 1 }]}
          onPress={handleOrder}
          disabled={ordering}
          activeOpacity={0.8}
        >
          {ordering ? <ActivityIndicator color="#fff" /> : <Text style={styles.orderBtnText}>اطلب الخدمة</Text>}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  heroSection: { paddingHorizontal: 20, paddingBottom: 32 },
  backBtn: { marginBottom: 16 },
  heroContent: { alignItems: "center", gap: 12 },
  heroIcon: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: "rgba(255,255,255,0.2)", justifyContent: "center", alignItems: "center",
  },
  heroTitle: { fontSize: 22, fontFamily: "Inter_700Bold", color: "#fff", textAlign: "center" },
  categoryBadge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12 },
  categoryText: { color: "#fff", fontSize: 13, fontFamily: "Inter_500Medium" },
  content: { padding: 20, gap: 20 },
  priceCard: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    padding: 16, borderRadius: 14, borderWidth: 1,
  },
  priceLabel: { fontSize: 14, fontFamily: "Inter_400Regular" },
  price: { fontSize: 24, fontFamily: "Inter_700Bold" },
  section: { gap: 10 },
  sectionTitle: { fontSize: 16, fontFamily: "Inter_700Bold", textAlign: "right" },
  description: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 22, textAlign: "right" },
  providerCard: {
    flexDirection: "row", alignItems: "center", padding: 16,
    borderRadius: 14, borderWidth: 1, gap: 12,
  },
  providerAvatar: { width: 48, height: 48, borderRadius: 24, justifyContent: "center", alignItems: "center" },
  providerInfo: { flex: 1 },
  providerName: { fontSize: 15, fontFamily: "Inter_600SemiBold", textAlign: "right", marginBottom: 2 },
  providerProfession: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "right" },
  rating: { flexDirection: "row", alignItems: "center", gap: 4 },
  ratingText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  footer: { padding: 16, borderTopWidth: 1 },
  orderBtn: { height: 52, borderRadius: 12, justifyContent: "center", alignItems: "center" },
  orderBtnText: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: "#fff" },
});
