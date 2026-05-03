import React, { useState, useEffect } from "react";
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  Platform, RefreshControl, ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";

interface Order {
  id: string;
  status: string;
  total_price: number | null;
  created_at: string;
  services: { title: string; category: string } | null;
  providers: { profiles: { full_name: string } | null } | null;
}

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  pending: { label: "قيد الانتظار", color: "#f57c00" },
  accepted: { label: "مقبول", color: "#1565c0" },
  completed: { label: "مكتمل", color: "#2e7d32" },
  cancelled: { label: "ملغي", color: "#c62828" },
};

export default function CustomerOrdersScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { profile } = useAuth();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  async function fetchOrders() {
    if (!profile) return;
    const { data: customer } = await supabase.from("customers").select("id").eq("user_id", profile.id).single();
    if (!customer) { setLoading(false); return; }
    const { data } = await supabase
      .from("orders")
      .select("id, status, total_price, created_at, services(title, category), providers!orders_provider_id_fkey(profiles!providers_user_id_fkey(full_name))")
      .eq("customer_id", customer.id)
      .order("created_at", { ascending: false });
    setOrders((data ?? []) as unknown as Order[]);
    setLoading(false);
  }

  useEffect(() => { fetchOrders(); }, [profile]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={[styles.header, { paddingTop: topPadding + 16, borderBottomColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.foreground }]}>طلباتي</Text>
      </View>

      {loading ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />
      ) : (
        <FlatList
          data={orders}
          keyExtractor={item => item.id}
          contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 100 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchOrders().finally(() => setRefreshing(false)); }} tintColor={colors.primary} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="list-outline" size={40} color={colors.mutedForeground} />
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>لا توجد طلبات بعد</Text>
            </View>
          }
          renderItem={({ item }) => {
            const statusInfo = STATUS_LABELS[item.status] ?? { label: item.status, color: colors.mutedForeground };
            return (
              <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={styles.cardTop}>
                  <Text style={[styles.serviceTitle, { color: colors.foreground }]}>
                    {(item.services as unknown as { title?: string } | null)?.title ?? "خدمة"}
                  </Text>
                  <View style={[styles.statusBadge, { backgroundColor: statusInfo.color + "20" }]}>
                    <Text style={[styles.statusText, { color: statusInfo.color }]}>{statusInfo.label}</Text>
                  </View>
                </View>
                <Text style={[styles.provider, { color: colors.mutedForeground }]}>
                  {(item.providers as unknown as { profiles?: { full_name?: string } } | null)?.profiles?.full_name ?? "مزود خدمة"}
                </Text>
                <View style={styles.cardBottom}>
                  <Text style={[styles.price, { color: colors.primary }]}>
                    {item.total_price != null ? `${item.total_price} ر.س` : "—"}
                  </Text>
                  <Text style={[styles.date, { color: colors.mutedForeground }]}>
                    {new Date(item.created_at).toLocaleDateString("ar")}
                  </Text>
                </View>
              </View>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1 },
  title: { fontSize: 22, fontFamily: "Inter_700Bold", textAlign: "right" },
  card: { padding: 16, borderRadius: 14, borderWidth: 1, gap: 8 },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  serviceTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold", flex: 1, textAlign: "right" },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  statusText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  provider: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "right" },
  cardBottom: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  price: { fontSize: 15, fontFamily: "Inter_700Bold" },
  date: { fontSize: 12, fontFamily: "Inter_400Regular" },
  empty: { alignItems: "center", gap: 8, marginTop: 60 },
  emptyText: { fontSize: 15, fontFamily: "Inter_400Regular" },
});
