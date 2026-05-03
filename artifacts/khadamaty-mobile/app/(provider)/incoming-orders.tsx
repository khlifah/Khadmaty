import React, { useState, useEffect } from "react";
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  Platform, ActivityIndicator, Alert, RefreshControl,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";

interface Order {
  id: string;
  status: string;
  total_price: number | null;
  created_at: string;
  address: string | null;
  notes: string | null;
  services: { title: string } | null;
  customers: { profiles: { full_name: string; phone: string | null } | null } | null;
}

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  pending: { label: "قيد الانتظار", color: "#f57c00" },
  accepted: { label: "مقبول", color: "#1565c0" },
  completed: { label: "مكتمل", color: "#2e7d32" },
  cancelled: { label: "ملغي", color: "#c62828" },
};

export default function IncomingOrdersScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { providerProfile } = useAuth();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  async function fetchOrders() {
    if (!providerProfile) return;
    const { data } = await supabase
      .from("orders")
      .select("id, status, total_price, created_at, address, notes, services(title), customers!orders_customer_id_fkey(profiles!customers_user_id_fkey(full_name, phone))")
      .eq("provider_id", providerProfile.id)
      .order("created_at", { ascending: false });
    setOrders((data ?? []) as unknown as Order[]);
    setLoading(false);
  }

  useEffect(() => { fetchOrders(); }, [providerProfile]);

  async function updateOrderStatus(orderId: string, status: string) {
    await supabase.from("orders").update({ status }).eq("id", orderId);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    fetchOrders();
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={[styles.header, { paddingTop: topPadding + 16, borderBottomColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.foreground }]}>الطلبات الواردة</Text>
      </View>

      {loading ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />
      ) : (
        <FlatList
          data={orders}
          keyExtractor={item => item.id}
          contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 100 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchOrders().finally(() => setRefreshing(false)); }} tintColor={colors.primary} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="inbox-outline" size={40} color={colors.mutedForeground} />
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>لا توجد طلبات</Text>
            </View>
          }
          renderItem={({ item }) => {
            const statusInfo = STATUS_LABELS[item.status] ?? { label: item.status, color: colors.mutedForeground };
            const customerName = (item.customers as unknown as { profiles?: { full_name?: string } } | null)?.profiles?.full_name ?? "زبون";
            return (
              <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={styles.cardTop}>
                  <Text style={[styles.serviceName, { color: colors.foreground }]}>
                    {(item.services as unknown as { title?: string } | null)?.title ?? "خدمة"}
                  </Text>
                  <View style={[styles.badge, { backgroundColor: statusInfo.color + "20" }]}>
                    <Text style={[styles.badgeText, { color: statusInfo.color }]}>{statusInfo.label}</Text>
                  </View>
                </View>
                <Text style={[styles.customer, { color: colors.mutedForeground }]}>الزبون: {customerName}</Text>
                {item.address && <Text style={[styles.address, { color: colors.mutedForeground }]}>العنوان: {item.address}</Text>}
                {item.notes && <Text style={[styles.notes, { color: colors.mutedForeground }]}>ملاحظات: {item.notes}</Text>}
                <View style={styles.cardBottom}>
                  <Text style={[styles.price, { color: colors.primary }]}>
                    {item.total_price != null ? `${item.total_price} ر.س` : "—"}
                  </Text>
                  {item.status === "pending" && (
                    <View style={styles.actions}>
                      <TouchableOpacity
                        style={[styles.actionBtn, { backgroundColor: colors.success }]}
                        onPress={() => updateOrderStatus(item.id, "accepted")}
                      >
                        <Ionicons name="checkmark" size={16} color="#fff" />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.actionBtn, { backgroundColor: colors.destructive }]}
                        onPress={() => updateOrderStatus(item.id, "cancelled")}
                      >
                        <Ionicons name="close" size={16} color="#fff" />
                      </TouchableOpacity>
                    </View>
                  )}
                  {item.status === "accepted" && (
                    <TouchableOpacity
                      style={[styles.completeBtn, { backgroundColor: colors.success }]}
                      onPress={() => updateOrderStatus(item.id, "completed")}
                    >
                      <Text style={styles.completeBtnText}>تم الإنجاز</Text>
                    </TouchableOpacity>
                  )}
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
  card: { padding: 16, borderRadius: 16, borderWidth: 1, gap: 8 },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  serviceName: { fontSize: 15, fontFamily: "Inter_600SemiBold", flex: 1, textAlign: "right" },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  badgeText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  customer: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "right" },
  address: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "right" },
  notes: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "right" },
  cardBottom: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 4 },
  price: { fontSize: 16, fontFamily: "Inter_700Bold" },
  actions: { flexDirection: "row", gap: 8 },
  actionBtn: { width: 36, height: 36, borderRadius: 10, justifyContent: "center", alignItems: "center" },
  completeBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10 },
  completeBtnText: { color: "#fff", fontSize: 13, fontFamily: "Inter_600SemiBold" },
  empty: { alignItems: "center", gap: 8, marginTop: 60 },
  emptyText: { fontSize: 15, fontFamily: "Inter_400Regular" },
});
