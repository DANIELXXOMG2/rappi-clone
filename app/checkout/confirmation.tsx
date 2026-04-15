/**
 * Order Confirmation Screen - Success screen after placing order
 * rappi-clone - Japanese Design System
 * 
 * Features:
 * - Animated success checkmark
 * - Order ID display
 * - Estimated delivery time
 * - Navigation to order detail or home
 */

import React, { useEffect, useState } from "react";
import { View, Text, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { colors, KANJI } from "../../src/shared/config/theme";
import { Button, Card } from "../../src/shared/ui";
import { orderService } from "../../src/features/checkout/model/order.service";
import type { Order } from "../../src/entities/order/types";

// ============================================================================
// TYPES
// ============================================================================

interface ConfirmationState {
  order: Order | null;
  loading: boolean;
  error: string | null;
}

// ============================================================================
// ORDER CONFIRMATION SCREEN
// ============================================================================

export default function OrderConfirmationScreen() {
  const { orderId } = useLocalSearchParams<{ orderId?: string }>();
  const [state, setState] = useState<ConfirmationState>({
    order: null,
    loading: true,
    error: null,
  });

  // Fetch order details
  useEffect(() => {
    async function fetchOrder() {
      if (!orderId) {
        setState((prev) => ({ ...prev, loading: false }));
        return;
      }

      try {
        const order = await orderService.getOrder(orderId);
        setState({ order, loading: false, error: null });
      } catch (error) {
        setState({
          order: null,
          loading: false,
          error: error instanceof Error ? error.message : "Error al cargar la orden",
        });
      }
    }

    fetchOrder();
  }, [orderId]);

  // Handle view order
  const handleViewOrder = () => {
    if (orderId) {
      router.replace(`/orders/${orderId}`);
    }
  };

  // Handle go home
  const handleGoHome = () => {
    router.replace("/(tabs)/home");
  };

  // Calculate estimated delivery time
  const getEstimatedTime = (): string => {
    if (state.order?.estimatedDeliveryTime) {
      const delivery = new Date(state.order.estimatedDeliveryTime);
      const now = new Date();
      const diffMinutes = Math.round((delivery.getTime() - now.getTime()) / 60000);
      return `${diffMinutes} minutos`;
    }
    return "25-35 minutos";
  };

  // Loading state
  if (state.loading) {
    return (
      <SafeAreaView className="flex-1 bg-cream">
        <View className="flex-1 items-center justify-center">
          <View className="w-24 h-24 bg-sakura/20 rounded-full items-center justify-center">
            <Text className="text-4xl animate-pulse">⏳</Text>
          </View>
          <Text className="text-stone mt-4">Cargando confirmación...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Error state
  if (state.error) {
    return (
      <SafeAreaView className="flex-1 bg-cream">
        <View className="flex-1 items-center justify-center px-8">
          <View className="w-24 h-24 bg-error/10 rounded-full items-center justify-center mb-6">
            <Text className="text-5xl">❌</Text>
          </View>
          <Text className="text-xl font-bold text-charcoal text-center mb-2">
            Error
          </Text>
          <Text className="text-stone text-center mb-6">{state.error}</Text>
          <Button
            title="Volver al inicio"
            onPress={handleGoHome}
            variant="primary"
            fullWidth
          />
        </View>
      </SafeAreaView>
    );
  }

  // Success content
  const displayOrderId = orderId || "ORD-" + Date.now().toString().slice(-8);

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <View className="flex-1 items-center justify-center px-8">
        {/* Success Animation */}
        <View className="w-32 h-32 bg-matcha/20 rounded-full items-center justify-center mb-6 animate-bounce">
          <Text className="text-6xl">✓</Text>
        </View>

        {/* Success Message */}
        <Text className="text-2xl font-bold text-charcoal mb-2 text-center">
          ¡Gracias por tu pedido!
        </Text>
        <Text className="text-base text-stone text-center mb-2">
          Tu pedido fue confirmado
        </Text>
        <Text className="text-base text-stone text-center mb-8">
          En breve te lo estaremos entregando
        </Text>

        {/* Order Info Card */}
        <Card className="w-full mb-6">
          <View className="gap-4">
            {/* Order ID */}
            <View className="flex-row justify-between items-center">
              <Text className="text-stone">Número de pedido</Text>
              <Text className="font-mono font-medium text-charcoal">
                {displayOrderId}
              </Text>
            </View>

            {/* Status */}
            <View className="flex-row justify-between items-center">
              <Text className="text-stone">Estado</Text>
              <View className="bg-matcha/20 rounded-full px-3 py-1">
                <Text className="text-matcha font-medium text-sm">En preparación</Text>
              </View>
            </View>

            {/* Store Name */}
            {state.order?.storeName && (
              <View className="flex-row justify-between items-center">
                <Text className="text-stone">Local</Text>
                <Text className="text-charcoal">{state.order.storeName}</Text>
              </View>
            )}

            {/* Estimated Delivery */}
            <View className="flex-row justify-between items-center">
              <Text className="text-stone">Entrega estimada</Text>
              <Text className="text-charcoal">{getEstimatedTime()}</Text>
            </View>

            {/* Total */}
            {state.order?.total && (
              <View className="flex-row justify-between items-center pt-3 border-t border-divider">
                <Text className="font-bold text-charcoal">Total</Text>
                <Text className="font-bold text-xl text-vermillion">
                  ¥{(state.order.total / 100).toLocaleString()}
                </Text>
              </View>
            )}
          </View>
        </Card>

        {/* Kanji Watermark */}
        <Text className="text-6xl text-sakura/30 absolute bottom-20 right-4">
          {KANJI.DELIVERY}
        </Text>

        {/* Actions */}
        <View className="w-full gap-3">
          <Button
            title="Ver detalle del pedido"
            onPress={handleViewOrder}
            variant="primary"
            fullWidth
            size="lg"
          />
          <Button
            title="Volver al inicio"
            onPress={handleGoHome}
            variant="ghost"
            fullWidth
            size="lg"
          />
        </View>
      </View>
    </SafeAreaView>
  );
}
