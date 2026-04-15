/**
 * Order Detail Screen - Real-time order status tracking
 * rappi-clone - Japanese Design System
 * 
 * Features:
 * - Real-time status updates via onSnapshot
 * - Japanese status timeline with kanji labels
 * - Status transitions: pending → confirmed → preparing → on-the-way → delivered
 */

import React, { useState, useEffect, useCallback } from "react";
import { View, Text, ScrollView, Pressable, RefreshControl, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, router } from "expo-router";
import { colors, KANJI } from "../../src/shared/config/theme";
import { Card, Button, Badge } from "../../src/shared/ui";
import { toast } from "../../src/shared/lib/ui.store";
import { orderService, ORDER_STATUS_LABELS } from "../../src/features/checkout/model/order.service";
import type { Order, OrderStatus } from "../../src/entities/order/types";

// ============================================================================
// TYPES
// ============================================================================

interface OrderDetailState {
  order: Order | null;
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
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

// ============================================================================
// STATUS TIMELINE CONFIGURATION
// ============================================================================

const STATUS_SEQUENCE: OrderStatus[] = [
  "pending",
  "confirmed",
  "preparing",
  "on_the_way",
  "delivered",
];

const STATUS_KANJI: Record<OrderStatus, string> = {
  pending: "確認",
  confirmed: "確認完了",
  preparing: "調理中",
  ready: "準備OK",
  picked_up: "受取",
  on_the_way: "配送中",
  delivered: "配達完了",
  cancelled: "キャンセル",
};

// ============================================================================
// STATUS TIMELINE COMPONENT
// ============================================================================

interface StatusTimelineProps {
  currentStatus: OrderStatus;
  statusHistory?: Array<{ status: OrderStatus; timestamp: Date; message?: string }>;
}

function StatusTimeline({ currentStatus, statusHistory = [] }: StatusTimelineProps) {
  // Find the index of current status in the sequence
  const currentIndex = STATUS_SEQUENCE.indexOf(currentStatus);
  
  // For cancelled orders
  if (currentStatus === "cancelled") {
    return (
      <View className="flex-row items-center gap-3 p-4 bg-error/10 rounded-xl">
        <View className="w-10 h-10 bg-error/20 rounded-full items-center justify-center">
          <Text className="text-xl">❌</Text>
        </View>
        <View className="flex-1">
          <Text className="font-bold text-error">× Cancelado</Text>
          <Text className="text-sm text-stone">
            {statusHistory.find((h) => h.status === "cancelled")?.message || "Orden cancelada"}
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View className="gap-2">
      {STATUS_SEQUENCE.slice(0, -1).map((status, index) => {
        const isCompleted = index < currentIndex;
        const isCurrent = index === currentIndex;
        const statusConfig = ORDER_STATUS_LABELS[status];
        
        return (
          <View key={status} className="flex-row items-center gap-3">
            {/* Status Indicator */}
            <View
              className={`w-10 h-10 rounded-full items-center justify-center ${
                isCompleted
                  ? "bg-matcha"
                  : isCurrent
                  ? "bg-vermillion"
                  : "bg-stone/20"
              }`}
            >
              {isCompleted ? (
                <Text className="text-white text-sm">✓</Text>
              ) : (
                <Text className={isCurrent ? "text-white" : "text-stone"}>
                  {index + 1}
                </Text>
              )}
            </View>

            {/* Status Info */}
            <View className="flex-1">
              <View className="flex-row items-center gap-2">
                <Text
                  className={`font-semibold ${
                    isCompleted || isCurrent ? "text-charcoal" : "text-stone"
                  }`}
                >
                  {statusConfig.es}
                </Text>
                <Text className="text-stone text-xs">
                  {STATUS_KANJI[status]}
                </Text>
              </View>
              <Text
                className={`text-sm ${
                  isCompleted || isCurrent ? "text-charcoal" : "text-stone"
                }`}
              >
                {statusConfig.es}
              </Text>
              {isCurrent && statusHistory.length > 0 && (
                <Text className="text-xs text-stone mt-1">
                  {formatDate(statusHistory[statusHistory.length - 1]?.timestamp || new Date())}
                </Text>
              )}
            </View>

            {/* Connector Line */}
            {index < STATUS_SEQUENCE.length - 2 && (
              <View
                className={`absolute left-5 w-0.5 -bottom-3 ${
                  isCompleted ? "bg-matcha" : "bg-stone/20"
                }`}
                style={{ height: 20, top: 40 }}
              />
            )}
          </View>
        );
      })}

      {/* Delivered Status */}
      {currentStatus === "delivered" && (
        <View className="flex-row items-center gap-3 mt-2">
          <View className="w-10 h-10 rounded-full bg-matcha items-center justify-center">
            <Text className="text-white text-sm">✓</Text>
          </View>
          <View className="flex-1">
            <View className="flex-row items-center gap-2">
              <Text className="font-bold text-matcha">Entregado</Text>
              <Text className="text-matcha text-xs">Completado</Text>
            </View>
            <Text className="text-sm text-charcoal">
              {ORDER_STATUS_LABELS.delivered.es}
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}

// ============================================================================
// ORDER DETAIL SCREEN
// ============================================================================

export default function OrderDetailScreen() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const [state, setState] = useState<OrderDetailState>({
    order: null,
    loading: true,
    error: null,
  });
  const [refreshing, setRefreshing] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  // Subscribe to order real-time updates
  useEffect(() => {
    if (!orderId) {
      setState((prev) => ({ ...prev, loading: false, error: "Order ID missing" }));
      return;
    }

    setState((prev) => ({ ...prev, loading: true }));

    const onNext = (order: Order | null) => {
      if (order) {
        setState({ order, loading: false, error: null });
      } else {
        setState((prev) => ({ ...prev, loading: false, error: "Orden no encontrada" }));
      }
    };

    const onError = (error: Error) => {
      setState((prev) => ({
        ...prev,
        loading: false,
        error: error.message,
      }));
    };

    const unsubscribe = orderService.subscribeToOrder(orderId, onNext, onError);

    return () => unsubscribe();
  }, [orderId]);

  // Refresh handler
  const onRefresh = useCallback(async () => {
    if (!orderId) return;

    setRefreshing(true);
    try {
      const order = await orderService.getOrder(orderId);
      setState({ order, loading: false, error: null });
    } catch (error) {
      setState((prev) => ({
        ...prev,
        error: error instanceof Error ? error.message : "Error al actualizar",
      }));
    } finally {
      setRefreshing(false);
    }
  }, [orderId]);

  // Cancel order handler
  const handleCancelOrder = useCallback(() => {
    if (!state.order) return;

    // Can only cancel pending or confirmed orders
    if (state.order.status !== "pending" && state.order.status !== "confirmed") {
      toast.error("No se puede cancelar. El pedido ya está en preparación.");
      return;
    }

    Alert.alert(
      "Cancelar pedido",
      "¿Estás seguro de que quieres cancelar este pedido?",
      [
        { text: "No", style: "cancel" },
        {
          text: "Sí, cancelar",
          style: "destructive",
          onPress: async () => {
            setCancelling(true);
            try {
              await orderService.cancelOrder(orderId!, "Cancelado por el usuario");
              toast.success("Pedido cancelado");
            } catch (error) {
              toast.error(
                error instanceof Error ? error.message : "Error al cancelar"
              );
            } finally {
              setCancelling(false);
            }
          },
        },
      ]
    );
  }, [state.order, orderId]);

  // Loading state
  if (state.loading && !refreshing) {
    return (
      <SafeAreaView className="flex-1 bg-cream" edges={["top"]}>
        <View className="bg-surface px-4 py-4 border-b border-border">
          <View className="flex-row items-center justify-between">
            <Text className="text-lg font-bold text-charcoal">Detalle del pedido</Text>
          </View>
        </View>
        <View className="flex-1 items-center justify-center">
          <Text className="text-stone">Cargando pedido...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Error / Not found state
  if (state.error || !state.order) {
    return (
      <SafeAreaView className="flex-1 bg-cream" edges={["top"]}>
        <View className="bg-surface px-4 py-4 border-b border-border">
          <View className="flex-row items-center justify-between">
            <Text className="text-lg font-bold text-charcoal">Detalle del pedido</Text>
          </View>
        </View>
        <View className="flex-1 items-center justify-center px-8">
          <Text className="text-5xl mb-4">🔍</Text>
          <Text className="text-xl font-bold text-charcoal text-center mb-2">
            Orden no encontrada
          </Text>
          <Text className="text-stone text-center mb-6">
            {state.error || "Esta orden no existe o ha sido eliminada."}
          </Text>
          <Button
            title="Volver a pedidos"
            onPress={() => router.push("/(tabs)/orders")}
            variant="primary"
          />
        </View>
      </SafeAreaView>
    );
  }

  const { order } = state;
  const statusConfig = ORDER_STATUS_LABELS[order.status];

  return (
    <SafeAreaView className="flex-1 bg-cream" edges={["top"]}>
      {/* Header */}
      <View className="bg-surface px-4 py-4 border-b border-border">
        <View className="flex-row items-center justify-between">
          <View>
            <Text className="text-lg font-bold text-charcoal">Detalle del pedido</Text>
            <Text className="text-xs text-stone font-mono">{order.id}</Text>
          </View>
          <Badge
            variant={
              order.status === "delivered"
                ? "success"
                : order.status === "cancelled"
                ? "error"
                : order.status === "pending" || order.status === "confirmed"
                ? "stone"
                : "info"
            }
          >
            {statusConfig.es}
          </Badge>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.vermillion}
          />
        }
      >
        {/* Status Timeline */}
        <View className="p-4">
          <View className="flex-row items-center gap-2 mb-4">
            <Text className="text-2xl">📦</Text>
            <View>
              <Text className="font-semibold text-charcoal">Estado del pedido</Text>
              <Text className="text-xs text-stone">
                {STATUS_KANJI[order.status]}
              </Text>
            </View>
          </View>
          <Card>
            <StatusTimeline
              currentStatus={order.status}
              statusHistory={
                (order as { statusHistory?: Array<{ status: OrderStatus; timestamp: Date; message?: string }> })
                  .statusHistory
              }
            />
          </Card>
        </View>

        {/* Delivery Info */}
        <View className="px-4 pb-4">
          <View className="flex-row items-center gap-2 mb-3">
            <Text className="text-2xl">🏪</Text>
            <Text className="font-semibold text-charcoal">Información del local</Text>
          </View>
          <Card className="gap-2">
            <View className="flex-row items-center gap-2">
              <Text className="text-lg">🏪</Text>
              <Text className="font-semibold text-charcoal">{order.storeName}</Text>
            </View>
            <Text className="text-sm text-stone">
              Llegada estimada:{" "}
              {order.estimatedDeliveryTime
                ? formatDate(new Date(order.estimatedDeliveryTime))
                : "Calculando..."}
            </Text>
          </Card>
        </View>

        {/* Delivery Address */}
        <View className="px-4 pb-4">
          <View className="flex-row items-center gap-2 mb-3">
            <Text className="text-2xl">📍</Text>
            <Text className="font-semibold text-charcoal">Dirección de entrega</Text>
          </View>
          <Card className="gap-2">
            <View className="flex-row items-center gap-2">
              <Text className="text-lg">🏠</Text>
              <Text className="font-semibold text-charcoal">
                {order.deliveryAddress.label}
              </Text>
            </View>
            <Text className="text-sm text-stone">{order.deliveryAddress.street}</Text>
            {order.deliveryAddress.city && (
              <Text className="text-sm text-stone">
                {order.deliveryAddress.city} {order.deliveryAddress.postalCode}
              </Text>
            )}
            {order.deliveryAddress.instructions && (
              <Text className="text-xs text-stone mt-1 bg-sand p-2 rounded">
                📝 {order.deliveryAddress.instructions}
              </Text>
            )}
          </Card>
        </View>

        {/* Order Items */}
        <View className="px-4 pb-4">
          <View className="flex-row items-center gap-2 mb-3">
            <Text className="text-2xl">🍜</Text>
            <Text className="font-semibold text-charcoal">Detalle del pedido</Text>
          </View>
          <Card className="gap-3">
            {order.items.map((item, index) => (
              <View key={index} className="flex-row justify-between">
                <View className="flex-1">
                  <View className="flex-row items-center gap-2">
                    <Badge variant="stone" size="sm">
                      {item.quantity}x
                    </Badge>
                    <Text className="text-charcoal">{item.productName}</Text>
                  </View>
                  {item.specialInstructions && (
                    <Text className="text-xs text-stone mt-1">
                      📝 {item.specialInstructions}
                    </Text>
                  )}
                </View>
                <Text className="text-charcoal">
                  {formatPrice(item.totalPrice)}
                </Text>
              </View>
            ))}

            {/* Totals */}
            <View className="pt-3 border-t border-divider gap-2">
              <View className="flex-row justify-between">
                <Text className="text-stone">Subtotal</Text>
                <Text className="text-charcoal">{formatPrice(order.subtotal)}</Text>
              </View>
              <View className="flex-row justify-between">
                <Text className="text-stone">Costo de envío</Text>
                <Text className="text-charcoal">
                  {order.deliveryFee > 0 ? formatPrice(order.deliveryFee) : "Gratis"}
                </Text>
              </View>
              <View className="flex-row justify-between pt-2 border-t border-divider">
                <Text className="font-bold text-charcoal text-lg">Total</Text>
                <Text className="font-bold text-xl text-vermillion">
                  {formatPrice(order.total)}
                </Text>
              </View>
            </View>
          </Card>
        </View>

        {/* Payment Info */}
        <View className="px-4 pb-4">
          <View className="flex-row items-center gap-2 mb-3">
            <Text className="text-2xl">💳</Text>
            <Text className="font-semibold text-charcoal">Pago</Text>
          </View>
          <Card>
            <View className="flex-row items-center gap-2">
              <Text className="text-xl">
                {order.paymentMethod === "cash" ? "💵" : "💳"}
              </Text>
              <View>
                <Text className="text-charcoal">
                  {order.paymentMethod === "cash"
                    ? "Efectivo al recibir"
                    : order.paymentMethod === "credit_card" || order.paymentMethod === "debit_card"
                    ? "Tarjeta"
                    : "Otro"}
                </Text>
                <Text className="text-xs text-stone">
                  {order.paymentStatus === "paid"
                    ? "Pagado"
                    : order.paymentStatus === "pending"
                    ? "Pendiente de pago"
                    : "Error en pago"}
                </Text>
              </View>
            </View>
          </Card>
        </View>

        {/* Order Date */}
        <View className="px-4 pb-4">
          <Card>
            <View className="flex-row justify-between">
              <Text className="text-stone">Fecha del pedido</Text>
              <Text className="text-charcoal">{formatDate(order.createdAt)}</Text>
            </View>
          </Card>
        </View>

        {/* Kanji Watermark */}
        <Text className="text-6xl text-sakura/20 text-center py-8">
          {KANJI.DELIVERY}
        </Text>
      </ScrollView>

      {/* Bottom Action */}
      <View
        className="absolute bottom-0 left-0 right-0 bg-surface border-t border-border p-4"
      >
        {order.status === "pending" || order.status === "confirmed" ? (
          <Button
            title="Cancelar pedido"
            onPress={handleCancelOrder}
            loading={cancelling}
            variant="ghost"
            fullWidth
            className="text-error"
          />
        ) : (
          <Button
            title="Soporte"
            onPress={() => toast.info("Contacta soporte para ayuda")}
            variant="ghost"
            fullWidth
          />
        )}
      </View>
    </SafeAreaView>
  );
}
