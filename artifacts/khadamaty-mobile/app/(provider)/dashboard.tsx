import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, ScrollView, Platform, RefreshControl } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";

interface Stats { totalOrders: number; completedOrders: number; pendingOrders: number; totalServices: number; rating: number | null }

export default function ProviderDashboardScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { profile, providerProfile } = useAuth();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;

  const [stats, setStats] = useState<Stats>({ totalOrders: 0, completedOrders: 0, pendingOrders: 0, totalServices: 0, rating: null });
  const [refreshing, setRefreshing] = useState(false);

  async function fetchStats() {
    if (!providerProfile) return;
    const [
      { count: total },
      { count: completed },
      { count: pending },
      { count: services },
    ] = await Promise.all([
      supabase.from("orders").select("*", { count: "exact", head: true }).eq("provider_id", providerProfile.id),
      supabase.from("orders").select("*", { count: "exact", head: true }).eq("provider_id", providerProfile.id).eq("status", "completed"),
      supabase.from("orders").select("*", { count: "exact", head: true }).eq("provider_id", providerProfile.id).eq("status", "pending"),
      supabase.from("services").select("*", { count: "exact", head: true }).eq("provider_id", providerProfile.id).eq("is_active", true),
    ]);
    setStats({
      totalOrders: total ?? 0,
      completedOrders: completed ?? 0,
      pendingOrders: pending ?? 0,
      totalServices: services ?? 0,
      rating: providerProfile.rating_avg,
    });
  }

  useEffect(() => { fetchStats(); }, [providerProfile]);

  const statCards = [
    { label: "إجمالي الطلبات", value: stats.totalOrders, icon: "list-outline" as const, color: colors.primary },
    { label: "طلبات منتظرة", value: stats.pendingOrders, icon: "time-outline" as const, color: colors.warning },
    { label: "طلبات مكتملة", value: stats.completedOrders, icon: "checkmark-circle-outline" as const, color: colors.success },
    { label: "خدماتي النشطة", value: stats.totalServices, icon: "construct-outline" as const, color: colors.info },
  ];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ paddingBottom: 100 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchStats().finally(() => setRefreshing(false)); }} tintColor={colors.primary} />}
    >
      <View style={[styles.header, { paddingTop: topPadding + 16, backgroundColor: colors.primary }]}>
        <Text style={styles.greeting}>مرحباً بك</Text>
        <Text style={styles.name}>{profile?.full_name ?? "..."}</Text>
        <Text style={styles.profession}>{providerProfile?.profession ?? ""}</Text>
        {stats.rating != null && (
          <View style={styles.ratingRow}>
            <Ionicons name="star" size={16} color="#ffd700" />
            <Text style={styles.ratingText}>{stats.rating.toFixed(1)}</Text>
          </View>
        )}
      </View>

      <View style={styles.statsGrid}>
        {statCards.map(card => (
          <View key={card.label} style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.statIcon, { backgroundColor: card.color + "20" }]}>
              <Ionicons name={card.icon} size={24} color={card.color} />
            </View>
            <Text style={[styles.statValue, { color: colors.foreground }]}>{card.value}</Text>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>{card.label}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 24, paddingBottom: 32, gap: 4 },
  greeting: { fontSize: 13, color: "rgba(255,255,255,0.75)", fontFamily: "Inter_400Regular" },
  name: { fontSize: 24, color: "#fff", fontFamily: "Inter_700Bold" },
  profession: { fontSize: 14, color: "rgba(255,255,255,0.8)", fontFamily: "Inter_400Regular" },
  ratingRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 4 },
  ratingText: { color: "#fff", fontSize: 14, fontFamily: "Inter_600SemiBold" },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", padding: 16, gap: 12 },
  statCard: {
    width: "46%", flex: 1, padding: 16, borderRadius: 16, borderWidth: 1,
    alignItems: "center", gap: 8,
  },
  statIcon: { width: 48, height: 48, borderRadius: 24, justifyContent: "center", alignItems: "center" },
  statValue: { fontSize: 28, fontFamily: "Inter_700Bold" },
  statLabel: { fontSize: 12, fontFamily: "Inter_400Regular", textAlign: "center" },
});
