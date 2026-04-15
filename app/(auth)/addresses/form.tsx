/**
 * Address Form Screen - Add/Edit address
 * rappi-clone - Japanese Design System
 */

import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Pressable,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { useAuthStore } from "../../../src/features/auth/model/auth.store";
import { authService } from "../../../src/features/auth/model/auth.service";
import { colors, KANJI } from "../../../src/shared/config/theme";
import { Card, Button, Input } from "../../../src/shared/ui";
import { toast } from "../../../src/shared/lib/ui.store";
import type { Address } from "../../../src/features/auth/model/auth.store";

// ============================================================================
// TYPES
// ============================================================================

interface AddressFormState {
  label: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  instructions: string;
  isDefault: boolean;
}

interface FormErrors {
  label?: string;
  street?: string;
  city?: string;
  state?: string;
  postalCode?: string;
}

// ============================================================================
// LABEL OPTIONS
// ============================================================================

const LABEL_OPTIONS = [
  { value: "Casa", icon: "🏠" },
  { value: "Trabajo", icon: "💼" },
  { value: "Otro", icon: "📍" },
];

// ============================================================================
// ADDRESS FORM SCREEN
// ============================================================================

export default function AddressFormScreen() {
  const { addressId } = useLocalSearchParams<{ addressId?: string }>();
  const user = useAuthStore((state) => state.user);
  const isEditing = !!addressId;

  const [form, setForm] = useState<AddressFormState>({
    label: "",
    street: "",
    city: "",
    state: "",
    postalCode: "",
    country: "México",
    instructions: "",
    isDefault: false,
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [loading, setLoading] = useState(false);
  const [loadingAddress, setLoadingAddress] = useState(isEditing);

  // Load existing address if editing
  useEffect(() => {
    if (isEditing && user) {
      authService.getAddresses(user.uid).then((addresses) => {
        const existing = addresses.find((a) => a.id === addressId);
        if (existing) {
          setForm({
            label: existing.label,
            street: existing.street,
            city: existing.city,
            state: existing.state,
            postalCode: existing.postalCode,
            country: existing.country,
            instructions: existing.instructions ?? "",
            isDefault: existing.isDefault,
          });
        }
        setLoadingAddress(false);
      });
    }
  }, [isEditing, addressId, user]);

  // ---------------------------------------------------------------------
  // VALIDATION
  // ---------------------------------------------------------------------

  const validate = useCallback((): boolean => {
    const newErrors: FormErrors = {};

    if (!form.label.trim()) {
      newErrors.label = "Ingresa un nombre para esta dirección";
    }
    if (!form.street.trim()) {
      newErrors.street = "Ingresa la calle y número";
    }
    if (!form.city.trim()) {
      newErrors.city = "Ingresa la ciudad";
    }
    if (!form.state.trim()) {
      newErrors.state = "Ingresa el estado";
    }
    if (!form.postalCode.trim()) {
      newErrors.postalCode = "Ingresa el código postal";
    } else if (!/^\d{5}$/.test(form.postalCode.trim())) {
      newErrors.postalCode = "El código postal debe tener 5 dígitos";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [form]);

  // ---------------------------------------------------------------------
  // SUBMIT
  // ---------------------------------------------------------------------

  const handleSubmit = useCallback(async () => {
    if (!validate() || !user) return;

    setLoading(true);
    try {
      if (isEditing) {
        await authService.updateAddress(user.uid, {
          id: addressId!,
          ...form,
        });
        toast.success("Dirección actualizada");
      } else {
        await authService.addAddress(user.uid, form);
        toast.success("Dirección agregada");
      }
      router.back();
    } catch (error) {
      toast.error(`Error al ${isEditing ? "actualizar" : "agregar"} dirección`);
    } finally {
      setLoading(false);
    }
  }, [validate, user, isEditing, addressId, form]);

  // ---------------------------------------------------------------------
  // UPDATE FORM
  // ---------------------------------------------------------------------

  const updateForm = useCallback((field: keyof AddressFormState, value: string | boolean) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  }, [errors]);

  // ---------------------------------------------------------------------
  // RENDER
  // ---------------------------------------------------------------------

  if (loadingAddress) {
    return (
      <SafeAreaView className="flex-1 bg-cream items-center justify-center">
        <Text className="text-stone">Cargando...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-cream" edges={["top"]}>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          className="px-4 py-4"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View className="flex-row items-center justify-between mb-6">
            <Pressable onPress={() => router.back()} className="flex-row items-center gap-2">
              <Text className="text-vermillion text-lg">←</Text>
              <Text className="text-vermillion font-medium">
                {KANJI.BACK} Volver
              </Text>
            </Pressable>
            <Text className="text-lg font-bold text-charcoal">
              {isEditing ? "Editar" : "Nueva"} dirección
            </Text>
          </View>

          {/* Label selection */}
          <View className="mb-5">
            <Text className="text-sm font-medium text-charcoal mb-2">
              Tipo de dirección
            </Text>
            <View className="flex-row gap-3">
              {LABEL_OPTIONS.map((option) => (
                <Pressable
                  key={option.value}
                  onPress={() => updateForm("label", option.value)}
                  className={`flex-1 py-3 rounded-xl items-center border-2 ${
                    form.label === option.value
                      ? "border-vermillion bg-vermillion/5"
                      : "border-border bg-surface"
                  }`}
                >
                  <Text className="text-xl mb-1">{option.icon}</Text>
                  <Text
                    className={`text-sm font-medium ${
                      form.label === option.value ? "text-vermillion" : "text-charcoal"
                    }`}
                  >
                    {option.value}
                  </Text>
                </Pressable>
              ))}
            </View>
            {errors.label && (
              <Text className="text-vermillion text-xs mt-1 ml-1">{errors.label}</Text>
            )}
          </View>

          {/* Street */}
          <View className="mb-4">
            <Input
              label="Calle y número"
              value={form.street}
              onChangeText={(v) => updateForm("street", v)}
              placeholder="Av. Insurgentes Sur 123"
              kanjiIcon="🏠"
              error={errors.street}
            />
          </View>

          {/* City and State */}
          <View className="flex-row gap-3 mb-4">
            <View className="flex-1">
              <Input
                label="Ciudad"
                value={form.city}
                onChangeText={(v) => updateForm("city", v)}
                placeholder="Ciudad de México"
                kanjiIcon="🏙️"
                error={errors.city}
              />
            </View>
            <View className="flex-1">
              <Input
                label="Estado"
                value={form.state}
                onChangeText={(v) => updateForm("state", v)}
                placeholder="CDMX"
                kanjiIcon="🗺️"
                error={errors.state}
              />
            </View>
          </View>

          {/* Postal Code and Country */}
          <View className="flex-row gap-3 mb-4">
            <View className="w-28">
              <Input
                label="C.P."
                value={form.postalCode}
                onChangeText={(v) => updateForm("postalCode", v)}
                placeholder="06600"
                keyboardType="numeric"
                maxLength={5}
                kanjiIcon="📮"
                error={errors.postalCode}
              />
            </View>
            <View className="flex-1">
              <Input
                label="País"
                value={form.country}
                onChangeText={(v) => updateForm("country", v)}
                placeholder="México"
                kanjiIcon="🌎"
                disabled
              />
            </View>
          </View>

          {/* Instructions */}
          <View className="mb-4">
            <Input
              label="Instrucciones (opcional)"
              value={form.instructions}
              onChangeText={(v) => updateForm("instructions", v)}
              placeholder="Referencias, piso, timbre..."
              multiline
              numberOfLines={2}
              kanjiIcon="📝"
            />
          </View>

          {/* Default toggle */}
          <Pressable
            onPress={() => updateForm("isDefault", !form.isDefault)}
            className="flex-row items-center gap-3 py-3 px-4 bg-surface rounded-xl mb-6"
          >
            <View
              className={`w-5 h-5 rounded-full border-2 items-center justify-center ${
                form.isDefault ? "bg-vermillion border-vermillion" : "border-stone"
              }`}
            >
              {form.isDefault && <Text className="text-white text-xs font-bold">✓</Text>}
            </View>
            <Text className="text-sm text-charcoal">
              Establecer como dirección principal
            </Text>
          </Pressable>

          {/* Submit button */}
          <Button
            title={isEditing ? "Guardar cambios" : "Agregar dirección"}
            onPress={handleSubmit}
            loading={loading}
            variant="primary"
            fullWidth
            size="lg"
            className="rounded-xl"
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
