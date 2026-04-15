/**
 * Orders Screen - Order history with real-time updates
 * rappi-clone - Japanese Design System
 * 
 * Features:
 * - Tab filters: Activos / Completados / Cancelados
 * - Real-time updates via onSnapshot
 * - Pull-to-refresh
 * - Empty states with kanji decorators
 */

import React, { useState, useEffect, useCallback } from "react";
import { View, Text, FlatList, Pressable, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Link, router } from "expo-router";
import { colors, KANJI } from "../../src/shared/config/theme";
import { Card, EmptyState, Badge } from "../../src/shared/ui";
import { useAuthStore } from "../../src/features/auth/model/auth.store";
import { orderService, ORDER_STATUS_LABELS } from "../../src/features/checkout/model/order.service";
import type { Order, OrderStatus } from "../../src/entities/order/types";

// ============================================================================
// TYPES
// ============================================================================

type FilterTab = "active" | "completed" | "cancelled";

interface OrdersState {
  orders: Order[];
  loading: boolean;
  error: string | null;
}

// ============================================================================
// FORMAT HELPERS
// ============================================================================

function formatPrice(cents: number): string {
  return `¥${(cents / 100).toLocaleString()}`;
}

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("es-AR", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

// ============================================================================
// STATUS CONFIGURATION
// ============================================================================

const FILTER_CONFIG: Record<
  FilterTab,
  { label: string; kanji: string; statuses: OrderStatus[] }
> = {
  active: {
    label: "Activos",
    kanji: "🔥",
    statuses: ["pending", "confirmed", "preparing", "ready", "picked_up", "on_the_way"],
  },
  completed: {
    label: "Completados",
    kanji: "✅",
    statuses: ["delivered"],
  },
  cancelled: {
    label: "Cancelados",
    kanji: "❌",
    statuses: ["cancelled"],
  },
};

// ============================================================================
// ORDER CARD COMPONENT
// ============================================================================

interface OrderCardProps {
  order: Order;
  onPress: () => void;
}

function OrderCard({ order, onPress }: OrderCardProps) {
  const statusConfig = ORDER_STATUS_LABELS[order.status];
  const statusColor = getStatusColor(order.status);

  return (
    <Link href={`/orders/${order.id}`} asChild>
      <Pressable className="active:opacity-80">
        <Card sand className="gap-3">
          {/* Header Row */}
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <Text className="text-lg">🏪</Text>
              <Text className="font-bold text-charcoal">{order.storeName}</Text>
            </View>
            <Badge variant={statusColor as "success" | "warning" | "error" | "stone" | "info"}>
              {statusConfig.es}
            </Badge>
          </View>

          {/* Items Preview */}
          <Text className="text-sm text-stone" numberOfLines={2}>
            {order.items.map((item) => `${item.productName} ×${item.quantity}`).join(", ")}
          </Text>

          {/* Footer Row */}
          <View className="flex-row items-center justify-between pt-2 border-t border-sand">
            <Text className="text-xs text-stone">{formatDate(order.createdAt)}</Text>
            <Text className="font-bold text-vermillion">
              {formatPrice(order.total)}
            </Text>
          </View>
        </Card>
      </Pressable>
    </Link>
  );
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

function getStatusColor(status: OrderStatus): string {
  const colors: Record<OrderStatus, string> = {
    pending: "stone",
    confirmed: "info",
    preparing: "warning",
    ready: "warning",
    picked_up: "info",
    on_the_way: "info",
    delivered: "success",
    cancelled: "error",
  };
  return colors[status];
}

// ============================================================================
// ORDERS SCREEN
// ============================================================================

export default function OrdersScreen() {
  const [activeTab, setActiveTab] = useState<FilterTab>("active");
  const [state, setState] = useState<OrdersState>({
    orders: [],
    loading: true,
    error: null,
  });
  const [refreshing, setRefreshing] = useState(false);

  const userId = useAuthStore((state) => state.profile?.uid);

  // Subscribe to orders
  useEffect(() => {
    if (!userId) {
      setState((prev) => ({ ...prev, loading: false }));
      return;
    }

    setState((prev) => ({ ...prev, loading: true }));

    const onNext = (orders: Order[]) => {
      setState({ orders, loading: false, error: null });
    };

    const onError = (error: Error) => {
      setState((prev) => ({
        ...prev,
        loading: false,
        error: error.message,
      }));
    };

    const unsubscribe = orderService.subscribeToUserOrders(userId, onNext, onError);

    return () => unsubscribe();
  }, [userId]);

  // Refresh handler
  const onRefresh = useCallback(async () => {
    if (!userId) return;

    setRefreshing(true);
    try {
      const orders = await orderService.getOrderHistory(userId, 50);
      setState({ orders, loading: false, error: null });
    } catch (error) {
      setState((prev) => ({
        ...prev,
        error: error instanceof Error ? error.message : "Error al actualizar",
      }));
    } finally {
      setRefreshing(false);
    }
  }, [userId]);

  // Filter orders by active tab
  const filteredOrders = state.orders.filter((order) => {
    const tabConfig = FILTER_CONFIG[activeTab];
    return tabConfig.statuses.includes(order.status);
  });

  // Loading state
  if (state.loading && !refreshing) {
    return (
      <SafeAreaView className="flex-1 bg-cream" edges={["top"]}>
        <View className="bg-surface px-4 py-4 border-b border-border">
          <Text className="text-xl font-bold text-charcoal">
            {KANJI.DELIVERY} Historial de pedidos
          </Text>
        </View>
        <View className="flex-1 items-center justify-center">
          <Text className="text-stone">Cargando pedidos...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Error state
  if (state.error && state.orders.length === 0) {
    return (
      <SafeAreaView className="flex-1 bg-cream" edges={["top"]}>
        <View className="bg-surface px-4 py-4 border-b border-border">
          <Text className="text-xl font-bold text-charcoal">
            {KANJI.DELIVERY} Historial de pedidos
          </Text>
        </View>
        <View className="flex-1 items-center justify-center px-8">
          <Text className="text-5xl mb-4">⚠️</Text>
          <Text className="text-stone text-center mb-4">{state.error}</Text>
          <Pressable
            onPress={onRefresh}
            className="bg-vermillion rounded-xl px-6 py-3"
          >
            <Text className="text-white font-semibold">Reintentar</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-cream" edges={["top"]}>
      {/* Header */}
      <View className="bg-surface px-4 py-4 border-b border-border">
        <View className="flex-row items-center gap-2 mb-3">
          <Text className="text-xl font-bold text-charcoal">
            {KANJI.DELIVERY} Historial de pedidos
          </Text>
        </View>

        {/* Tab Filters */}
        <View className="flex-row gap-2">
          {(Object.keys(FILTER_CONFIG) as FilterTab[]).map((tab) => (
            <Pressable
              key={tab}
              onPress={() => setActiveTab(tab)}
              className={`flex-row items-center gap-1 px-3 py-2 rounded-full transition-colors ${
                activeTab === tab
                  ? "bg-vermillion"
                  : "bg-sand"
              }`}
            >
              <Text className="text-sm">{FILTER_CONFIG[tab].kanji}</Text>
              <Text
                className={`text-sm font-medium ${
                  activeTab === tab ? "text-white" : "text-charcoal"
                }`}
              >
                {FILTER_CONFIG[tab].label}
              </Text>
              {activeTab === tab && (
                <View className="bg-white/20 rounded-full px-2 py-0.5 ml-1">
                  <Text className="text-xs text-white">
                    {filteredOrders.length}
                  </Text>
                </View>
              )}
            </Pressable>
          ))}
        </View>
      </View>

      {/* Orders List */}
      {filteredOrders.length === 0 ? (
        <EmptyState
          title={
            activeTab === "active"
              ? "Todavía no tenés pedidos"
              : activeTab === "completed"
              ? "No hay pedidos completados"
              : "No hay pedidos cancelados"
          }
          description={
            activeTab === "active"
              ? "Cuando hagas un pedido, va a aparecer acá"
              : "Probá con otra pestaña"
          }
          kanji={activeTab === "active" ? "📦" : FILTER_CONFIG[activeTab].kanji}
          actionLabel="Pedir ahora"
          onAction={() => router.push("/home")}
        />
      ) : (
        <FlatList
          data={filteredOrders}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <OrderCard order={item} onPress={() => {}} />
          )}
          contentContainerStyle={{ padding: 16, gap: 12 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.vermillion}
            />
          }
          ListHeaderComponent={
            <View className="pb-2">
              <Text className="text-sm text-stone">
                {filteredOrders.length} {filteredOrders.length === 1 ? "orden" : "órdenes"}
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}
