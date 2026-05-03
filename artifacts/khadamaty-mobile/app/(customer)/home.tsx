import React, { useState, useEffect } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Platform, RefreshControl,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";

const CATEGORIES = [
  { name: "سباكة", icon: "water-outline" as const },
  { name: "كهرباء", icon: "flash-outline" as const },
  { name: "نجارة", icon: "hammer-outline" as const },
  { name: "تكييف", icon: "snow-outline" as const },
  { name: "دهان", icon: "color-palette-outline" as const },
  { name: "بناء", icon: "business-outline" as const },
];

interface Service {
  id: string;
  title: string;
  price: number;
  category: string;
  providers: { profile: { full_name: string; avatar_url: string | null } | null; rating_avg: number | null } | null;
}

export default function CustomerHomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { profile } = useAuth();

  const [services, setServices] = useState<Service[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const topPadding = Platform.OS === "web" ? 67 : insets.top;

  async function fetchServices(cat?: string | null) {
    setLoading(true);
    let query = supabase
      .from("services")
      .select("id, title, price, category, providers!services_provider_id_fkey(rating_avg, profiles!providers_user_id_fkey(full_name, avatar_url))")
      .eq("is_active", true)
      .limit(20);
    if (cat) query = query.eq("category", cat);
    const { data } = await query;
    setServices((data ?? []) as unknown as Service[]);
    setLoading(false);
  }

  useEffect(() => { fetchServices(selectedCategory); }, [selectedCategory]);

  const filtered = search
    ? services.filter(s => s.title.includes(search) || s.category.includes(search))
    : services;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ paddingBottom: 100 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchServices(selectedCategory).finally(() => setRefreshing(false)); }} tintColor={colors.primary} />}
    >
      <View style={[styles.header, { paddingTop: topPadding + 16, backgroundColor: colors.primary }]}>
        <View style={styles.headerTop}>
          <Text style={[styles.greeting, { color: "rgba(255,255,255,0.8)" }]}>مرحباً</Text>
          <Text style={[styles.userName, { color: "#fff" }]}>{profile?.full_name ?? "..."}</Text>
        </View>
        <View style={[styles.searchBar, { backgroundColor: "#fff" }]}>
          <Ionicons name="search-outline" size={18} color={colors.mutedForeground} />
          <TextInput
            style={[styles.searchInput, { color: colors.foreground }]}
            placeholder="ابحث عن خدمة..."
            placeholderTextColor={colors.mutedForeground}
            value={search}
            onChangeText={setSearch}
            textAlign="right"
          />
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>الفئات</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categories}>
          <TouchableOpacity
            style={[styles.catChip, { backgroundColor: !selectedCategory ? colors.primary : colors.card, borderColor: colors.border }]}
            onPress={() => setSelectedCategory(null)}
          >
            <Text style={[styles.catText, { color: !selectedCategory ? "#fff" : colors.foreground }]}>الكل</Text>
          </TouchableOpacity>
          {CATEGORIES.map(cat => (
            <TouchableOpacity
              key={cat.name}
              style={[styles.catChip, { backgroundColor: selectedCategory === cat.name ? colors.primary : colors.card, borderColor: colors.border }]}
              onPress={() => setSelectedCategory(cat.name === selectedCategory ? null : cat.name)}
            >
              <Ionicons name={cat.icon} size={16} color={selectedCategory === cat.name ? "#fff" : colors.mutedForeground} />
              <Text style={[styles.catText, { color: selectedCategory === cat.name ? "#fff" : colors.foreground }]}>{cat.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>الخدمات المتاحة</Text>
        {loading ? (
          <View style={styles.loadingWrap}>
            {[1, 2, 3].map(i => (
              <View key={i} style={[styles.skeleton, { backgroundColor: colors.muted }]} />
            ))}
          </View>
        ) : filtered.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="search" size={40} color={colors.mutedForeground} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>لا توجد خدمات</Text>
          </View>
        ) : (
          <View style={styles.servicesList}>
            {filtered.map(service => (
              <TouchableOpacity
                key={service.id}
                style={[styles.serviceCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                onPress={() => router.push({ pathname: "/(customer)/service-detail", params: { id: service.id } })}
                activeOpacity={0.8}
              >
                <View style={[styles.serviceIconBg, { backgroundColor: colors.primary + "15" }]}>
                  <Ionicons name="construct-outline" size={28} color={colors.primary} />
                </View>
                <View style={styles.serviceInfo}>
                  <Text style={[styles.serviceTitle, { color: colors.foreground }]}>{service.title}</Text>
                  <Text style={[styles.serviceProvider, { color: colors.mutedForeground }]}>
                    {(service.providers as unknown as { profiles?: { full_name?: string } } | null)?.profiles?.full_name ?? "مزود خدمة"}
                  </Text>
                  <View style={styles.serviceBottom}>
                    <Text style={[styles.servicePrice, { color: colors.primary }]}>{service.price} ر.س</Text>
                    <View style={styles.rating}>
                      <Ionicons name="star" size={12} color={colors.warning} />
                      <Text style={[styles.ratingText, { color: colors.mutedForeground }]}>
                        {(service.providers as unknown as { rating_avg?: number } | null)?.rating_avg?.toFixed(1) ?? "جديد"}
                      </Text>
                    </View>
                  </View>
                </View>
                <View style={[styles.categoryBadge, { backgroundColor: colors.secondary }]}>
                  <Text style={[styles.categoryText, { color: colors.mutedForeground }]}>{service.category}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 20 },
  headerTop: { marginBottom: 16 },
  greeting: { fontSize: 13, fontFamily: "Inter_400Regular" },
  userName: { fontSize: 22, fontFamily: "Inter_700Bold" },
  searchBar: {
    flexDirection: "row", alignItems: "center", gap: 10,
    paddingHorizontal: 14, height: 46, borderRadius: 12,
  },
  searchInput: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular" },
  section: { paddingHorizontal: 20, marginTop: 24 },
  sectionTitle: { fontSize: 18, fontFamily: "Inter_700Bold", marginBottom: 14, textAlign: "right" },
  categories: { gap: 10, paddingBottom: 4 },
  catChip: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1,
  },
  catText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  loadingWrap: { gap: 12 },
  skeleton: { height: 90, borderRadius: 12 },
  empty: { alignItems: "center", gap: 8, paddingVertical: 40 },
  emptyText: { fontSize: 15, fontFamily: "Inter_400Regular" },
  servicesList: { gap: 12 },
  serviceCard: {
    flexDirection: "row", alignItems: "center", padding: 16,
    borderRadius: 16, borderWidth: 1, gap: 14,
    shadowColor: "#000", shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04, shadowRadius: 4, elevation: 1,
  },
  serviceIconBg: { width: 52, height: 52, borderRadius: 14, justifyContent: "center", alignItems: "center" },
  serviceInfo: { flex: 1 },
  serviceTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold", marginBottom: 2, textAlign: "right" },
  serviceProvider: { fontSize: 12, fontFamily: "Inter_400Regular", marginBottom: 6, textAlign: "right" },
  serviceBottom: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  servicePrice: { fontSize: 15, fontFamily: "Inter_700Bold" },
  rating: { flexDirection: "row", alignItems: "center", gap: 3 },
  ratingText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  categoryBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  categoryText: { fontSize: 11, fontFamily: "Inter_500Medium" },
});
