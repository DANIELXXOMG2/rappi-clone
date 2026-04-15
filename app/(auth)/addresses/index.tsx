/**
 * Addresses List Screen
 * rappi-clone - Japanese Design System
 */

import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useAuthStore } from "../../../src/features/auth/model/auth.store";
import { authService } from "../../../src/features/auth/model/auth.service";
import { colors, KANJI } from "../../../src/shared/config/theme";
import { Card, Button, EmptyState, Avatar } from "../../../src/shared/ui";
import { toast } from "../../../src/shared/lib/ui.store";
import type { Address } from "../../../src/features/auth/model/auth.store";

// ============================================================================
// ADDRESS ITEM
// ============================================================================

function AddressItem({
  address,
  onEdit,
  onDelete,
  onSetDefault,
}: {
  address: Address;
  onEdit: () => void;
  onDelete: () => void;
  onSetDefault: () => void;
}) {
  return (
    <Pressable
      onPress={onEdit}
      className="flex-row items-start gap-3 py-4 border-b border-divider last:border-0"
    >
      {/* Icon */}
      <View className="w-10 h-10 rounded-full bg-sand items-center justify-center">
        <Text className="text-lg">
          {address.label.toLowerCase().includes("casa") ? "🏠" :
           address.label.toLowerCase().includes("trabajo") ? "💼" : "📍"}
        </Text>
      </View>

      {/* Details */}
      <View className="flex-1">
        <View className="flex-row items-center gap-2">
          <Text className="text-sm font-medium text-charcoal">{address.label}</Text>
          {address.isDefault && (
            <View className="bg-vermillion/10 rounded-full px-2 py-0.5">
              <Text className="text-[10px] text-vermillion font-medium">Principal</Text>
            </View>
          )}
        </View>
        <Text className="text-xs text-stone mt-0.5" numberOfLines={1}>
          {address.street}
        </Text>
        <Text className="text-xs text-stone" numberOfLines={1}>
          {address.city}, {address.state} {address.postalCode}
        </Text>
      </View>

      {/* Actions */}
      <View className="flex-row items-center gap-2">
        {!address.isDefault && (
          <Pressable onPress={onSetDefault} className="px-2 py-1">
            <Text className="text-xs text-vermillion font-medium">Fijar</Text>
          </Pressable>
        )}
        <Pressable onPress={onDelete} className="px-2 py-1">
          <Text className="text-xs text-stone">🗑️</Text>
        </Pressable>
      </View>
    </Pressable>
  );
}

// ============================================================================
// ADDRESSES LIST SCREEN
// ============================================================================

export default function AddressesScreen() {
  const user = useAuthStore((state) => state.user);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);

  // Load addresses
  const loadAddresses = useCallback(async () => {
    if (!user) return;
    try {
      const addrs = await authService.getAddresses(user.uid);
      setAddresses(addrs);
    } catch (error) {
      toast.error("Error al cargar direcciones");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadAddresses();
  }, [loadAddresses]);

  // Delete address
  const handleDelete = useCallback((addressId: string) => {
    Alert.alert(
      "Eliminar dirección",
      "¿Estás seguro de que quieres eliminar esta dirección?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: async () => {
            if (!user) return;
            try {
              await authService.deleteAddress(user.uid, addressId);
              setAddresses((prev) => prev.filter((a) => a.id !== addressId));
              toast.success("Dirección eliminada");
            } catch (error) {
              toast.error("Error al eliminar dirección");
            }
          },
        },
      ]
    );
  }, [user]);

  // Set default address
  const handleSetDefault = useCallback(async (addressId: string) => {
    if (!user) return;
    try {
      await authService.setDefaultAddress(user.uid, addressId);
      setAddresses((prev) =>
        prev.map((a) => ({ ...a, isDefault: a.id === addressId }))
      );
      toast.success("Dirección principal actualizada");
    } catch (error) {
      toast.error("Error al actualizar dirección");
    }
  }, [user]);

  return (
    <SafeAreaView className="flex-1 bg-cream" edges={["top"]}>
      {/* Header */}
      <View className="bg-surface px-4 py-4 border-b border-border flex-row items-center justify-between">
        <Text className="text-lg font-bold text-charcoal">
          {KANJI.ADDRESS} Mis direcciones
        </Text>
        <Pressable
          onPress={() => router.push("/(auth)/addresses/form")}
          className="bg-vermillion rounded-full px-3 py-1.5"
        >
          <Text className="text-white text-xs font-medium">+ Agregar</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 100 }}>
        {addresses.length > 0 ? (
          <View className="p-4">
            <Card className="px-4">
              {addresses.map((address) => (
                <AddressItem
                  key={address.id}
                  address={address}
                  onEdit={() => router.push(`/addresses/form?addressId=${address.id}`)}
                  onDelete={() => handleDelete(address.id)}
                  onSetDefault={() => handleSetDefault(address.id)}
                />
              ))}
            </Card>
          </View>
        ) : !loading ? (
          <View className="p-4">
            <EmptyState
              icon="📍"
              title="Sin direcciones"
              description="Agrega una dirección para{'\n'}facilitar tus pedidos"
              actionLabel="Agregar dirección"
              onAction={() => router.push("/(auth)/addresses/form" as any)}
            />
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
