import React, { useState, useEffect } from "react";
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  TextInput, Platform, ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useColors } from "@/hooks/useColors";
import { supabase } from "@/lib/supabase";

interface Service {
  id: string;
  title: string;
  description: string | null;
  price: number;
  category: string;
  provider_id: string;
}

export default function ServicesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;

  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    supabase
      .from("services")
      .select("id, title, description, price, category, provider_id")
      .eq("is_active", true)
      .then(({ data }) => {
        setServices((data ?? []) as Service[]);
        setLoading(false);
      });
  }, []);

  const filtered = search
    ? services.filter(s => s.title.includes(search) || s.category.includes(search))
    : services;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={[styles.header, { paddingTop: topPadding + 16, borderBottomColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.foreground }]}>الخدمات</Text>
        <View style={[styles.searchBar, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Ionicons name="search-outline" size={16} color={colors.mutedForeground} />
          <TextInput
            style={[styles.searchInput, { color: colors.foreground }]}
            placeholder="ابحث..."
            placeholderTextColor={colors.mutedForeground}
            value={search}
            onChangeText={setSearch}
            textAlign="right"
          />
        </View>
      </View>

      {loading ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={item => item.id}
          contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 100 }}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="construct-outline" size={40} color={colors.mutedForeground} />
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>لا توجد خدمات</Text>
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
              onPress={() => router.push({ pathname: "/(customer)/service-detail", params: { id: item.id } })}
              activeOpacity={0.8}
            >
              <View style={[styles.icon, { backgroundColor: colors.primary + "15" }]}>
                <Ionicons name="construct-outline" size={24} color={colors.primary} />
              </View>
              <View style={styles.info}>
                <Text style={[styles.serviceTitle, { color: colors.foreground }]}>{item.title}</Text>
                <Text style={[styles.category, { color: colors.mutedForeground }]}>{item.category}</Text>
                <Text style={[styles.price, { color: colors.primary }]}>{item.price} ر.س</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.mutedForeground} />
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1 },
  title: { fontSize: 22, fontFamily: "Inter_700Bold", textAlign: "right", marginBottom: 12 },
  searchBar: {
    flexDirection: "row", alignItems: "center", gap: 10,
    paddingHorizontal: 14, height: 44, borderRadius: 12, borderWidth: 1,
  },
  searchInput: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular" },
  card: {
    flexDirection: "row", alignItems: "center", padding: 16,
    borderRadius: 14, borderWidth: 1, gap: 12,
  },
  icon: { width: 48, height: 48, borderRadius: 12, justifyContent: "center", alignItems: "center" },
  info: { flex: 1 },
  serviceTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold", textAlign: "right", marginBottom: 2 },
  category: { fontSize: 12, fontFamily: "Inter_400Regular", textAlign: "right", marginBottom: 4 },
  price: { fontSize: 14, fontFamily: "Inter_700Bold", textAlign: "right" },
  empty: { alignItems: "center", gap: 8, marginTop: 60 },
  emptyText: { fontSize: 15, fontFamily: "Inter_400Regular" },
});
