import React, { useState, useEffect } from "react";
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  Platform, ActivityIndicator, Alert, RefreshControl,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";

interface Service { id: string; title: string; price: number; category: string; is_active: boolean; description: string | null }

export default function MyServicesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { providerProfile } = useAuth();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;

  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  async function fetchServices() {
    if (!providerProfile) return;
    const { data } = await supabase.from("services").select("*").eq("provider_id", providerProfile.id).order("created_at", { ascending: false });
    setServices((data ?? []) as Service[]);
    setLoading(false);
  }

  useEffect(() => { fetchServices(); }, [providerProfile]);

  async function handleAddService() {
    router.push("/(provider)/add-service");
  }

  async function toggleService(service: Service) {
    await supabase.from("services").update({ is_active: !service.is_active }).eq("id", service.id);
    fetchServices();
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={[styles.header, { paddingTop: topPadding + 16, borderBottomColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.foreground }]}>خدماتي</Text>
        <TouchableOpacity
          style={[styles.addBtn, { backgroundColor: colors.primary }]}
          onPress={handleAddService}
        >
          <Ionicons name="add" size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />
      ) : (
        <FlatList
          data={services}
          keyExtractor={item => item.id}
          contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 100 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchServices().finally(() => setRefreshing(false)); }} tintColor={colors.primary} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="construct-outline" size={40} color={colors.mutedForeground} />
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>لا توجد خدمات بعد</Text>
              <TouchableOpacity style={[styles.emptyAddBtn, { backgroundColor: colors.primary }]} onPress={handleAddService}>
                <Text style={{ color: "#fff", fontFamily: "Inter_600SemiBold", fontSize: 15 }}>أضف خدمة</Text>
              </TouchableOpacity>
            </View>
          }
          renderItem={({ item }) => (
            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={[styles.icon, { backgroundColor: colors.primary + "15" }]}>
                <Ionicons name="construct-outline" size={22} color={colors.primary} />
              </View>
              <View style={styles.info}>
                <Text style={[styles.serviceName, { color: colors.foreground }]}>{item.title}</Text>
                <Text style={[styles.category, { color: colors.mutedForeground }]}>{item.category}</Text>
                <Text style={[styles.price, { color: colors.primary }]}>{item.price} ر.س</Text>
              </View>
              <TouchableOpacity
                style={[styles.toggleBtn, { backgroundColor: item.is_active ? colors.success + "20" : colors.muted }]}
                onPress={() => toggleService(item)}
              >
                <Ionicons name={item.is_active ? "eye-outline" : "eye-off-outline"} size={18} color={item.is_active ? colors.success : colors.mutedForeground} />
              </TouchableOpacity>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1,
  },
  title: { fontSize: 22, fontFamily: "Inter_700Bold" },
  addBtn: { width: 40, height: 40, borderRadius: 20, justifyContent: "center", alignItems: "center" },
  card: {
    flexDirection: "row", alignItems: "center", padding: 16,
    borderRadius: 14, borderWidth: 1, gap: 12,
  },
  icon: { width: 44, height: 44, borderRadius: 12, justifyContent: "center", alignItems: "center" },
  info: { flex: 1 },
  serviceName: { fontSize: 15, fontFamily: "Inter_600SemiBold", textAlign: "right", marginBottom: 2 },
  category: { fontSize: 12, fontFamily: "Inter_400Regular", textAlign: "right", marginBottom: 4 },
  price: { fontSize: 14, fontFamily: "Inter_700Bold", textAlign: "right" },
  toggleBtn: { width: 38, height: 38, borderRadius: 12, justifyContent: "center", alignItems: "center" },
  empty: { alignItems: "center", gap: 12, marginTop: 60 },
  emptyText: { fontSize: 15, fontFamily: "Inter_400Regular" },
  emptyAddBtn: { paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 },
});
