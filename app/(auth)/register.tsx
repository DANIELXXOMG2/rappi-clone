/**
 * Register Screen - New user registration
 * rappi-clone - Japanese Design System
 * 
 * Features:
 * - Registration form: displayName, email, password, confirmPassword
 * - Real-time validation (email format, password ≥ 8 chars, passwords match)
 * - Terms of service checkbox
 * - Success: auto-redirect to home with toast "¡Bienvenido!"
 * - Error handling with Spanish messages
 */

import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ActivityIndicator,
} from "react-native";
import { Link, router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, KANJI } from "../../src/shared/config/theme";
import { Button, Input } from "../../src/shared/ui";
import { googleAuth } from "../../src/features/auth/model/google-auth";
import { GOOGLE_AUTH_ERROR } from "../../src/features/auth/model/google-auth.types";
import { authService } from "../../src/features/auth/model/auth.service";
import { toast } from "../../src/shared/lib/ui.store";

// ============================================================================
// TYPES
// ============================================================================

interface RegisterFormState {
  displayName: string;
  email: string;
  password: string;
  confirmPassword: string;
  acceptTerms: boolean;
}

interface FormErrors {
  displayName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  terms?: string;
  general?: string;
}

// ============================================================================
// SPANISH ERROR MESSAGES
// ============================================================================

const SPANISH_ERRORS: Record<string, string> = {
  "auth/email-already-in-use": "Este correo ya está registrado",
  "auth/invalid-email": "El correo electrónico no es válido",
  "auth/weak-password": "La contraseña debe tener al menos 8 caracteres",
  "auth/network-request-failed": "Error de conexión. Verifica tu internet",
  "auth/internal-error": "Error interno. Intenta de nuevo",
  "auth/popup-closed-by-user": "Ventana de Google cerrada antes de completar",
  "auth/operation-not-allowed": "Inicio de sesión con Google no disponible",
  "auth/cancelled-popup-request": "Se canceló el inicio de sesión con Google",
  "auth/missing-google-client-id": "Falta configurar Google Sign-In para esta app",
};

// ============================================================================
// TERMS CHECKBOX
// ============================================================================

function TermsCheckbox({
  checked,
  onChange,
  error,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  error?: string;
}) {
  return (
    <View className="flex-row items-start gap-3">
      <Pressable
        onPress={() => onChange(!checked)}
        className={`w-5 h-5 rounded-md border-2 items-center justify-center mt-0.5 ${
          checked ? "bg-vermillion border-vermillion" : "border-stone-400 bg-surface"
        }`}
      >
        {checked && <Text className="text-white text-xs font-bold">✓</Text>}
      </Pressable>
      <View className="flex-1">
        <Text className="text-sm text-charcoal leading-relaxed">
          Acepto los{" "}
          <Text className="text-vermillion font-medium">Términos de servicio</Text>
          {" "}y{" "}
          <Text className="text-vermillion font-medium">Política de privacidad</Text>
        </Text>
        {error && (
          <Text className="text-vermillion text-xs mt-1">{error}</Text>
        )}
      </View>
    </View>
  );
}

// ============================================================================
// GOOGLE BUTTON
// ============================================================================

function GoogleSignUpButton({
  onPress,
  loading,
  disabled,
}: {
  onPress: () => void;
  loading: boolean;
  disabled: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={loading || disabled}
      className={`flex-row items-center justify-center h-12 rounded-xl border border-border bg-surface shadow-sm ${disabled ? "opacity-50" : "active:bg-sand/50"}`}
    >
      {loading ? (
        <ActivityIndicator size="small" color={colors.charcoal} />
      ) : (
        <>
          <Text className="text-xl mr-3">🔵</Text>
          <Text className="text-charcoal font-medium">
            {disabled ? "Google no disponible" : "Registrarse con Google"}
          </Text>
        </>
      )}
    </Pressable>
  );
}

// ============================================================================
// PASSWORD REQUIREMENTS
// ============================================================================

function PasswordRequirements({ password }: { password: string }) {
  const requirements = [
    { met: password.length >= 8, text: "Mínimo 8 caracteres" },
    { met: /[A-Z]/.test(password), text: "Una mayúscula" },
    { met: /[0-9]/.test(password), text: "Un número" },
  ];

  return (
    <View className="gap-1 mt-2">
      {requirements.map((req, index) => (
        <View key={index} className="flex-row items-center gap-2">
          <Text className={`text-xs ${req.met ? "text-matcha" : "text-stone"}`}>
            {req.met ? "✓" : "○"}
          </Text>
          <Text className={`text-xs ${req.met ? "text-matcha" : "text-stone"}`}>
            {req.text}
          </Text>
        </View>
      ))}
    </View>
  );
}

// ============================================================================
// REGISTER SCREEN
// ============================================================================

export default function RegisterScreen() {
  const [form, setForm] = useState<RegisterFormState>({
    displayName: "",
    email: "",
    password: "",
    confirmPassword: "",
    acceptTerms: false,
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  // ---------------------------------------------------------------------
  // VALIDATION
  // ---------------------------------------------------------------------

  const validate = useCallback((): boolean => {
    const newErrors: FormErrors = {};

    if (!form.displayName || form.displayName.trim().length < 2) {
      newErrors.displayName = "El nombre debe tener al menos 2 caracteres";
    }

    if (!form.email) {
      newErrors.email = "Ingresa tu correo electrónico";
    } else if (!/\S+@\S+\.\S+/.test(form.email)) {
      newErrors.email = "El correo no es válido";
    }

    if (!form.password) {
      newErrors.password = "Ingresa una contraseña";
    } else if (form.password.length < 8) {
      newErrors.password = "La contraseña debe tener al menos 8 caracteres";
    }

    if (!form.confirmPassword) {
      newErrors.confirmPassword = "Confirma tu contraseña";
    } else if (form.password !== form.confirmPassword) {
      newErrors.confirmPassword = "Las contraseñas no coinciden";
    }

    if (!form.acceptTerms) {
      newErrors.terms = "Debes aceptar los términos para continuar";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [form]);

  // ---------------------------------------------------------------------
  // EMAIL REGISTRATION
  // ---------------------------------------------------------------------

  const handleEmailRegister = useCallback(async () => {
    if (!validate()) return;

    setLoading(true);
    setErrors({});

    try {
      await authService.registerWithEmail({
        email: form.email,
        password: form.password,
        displayName: form.displayName,
      });

      toast.success("¡Bienvenido! Tu cuenta ha sido creada");
      router.replace("/(tabs)/home");
    } catch (error: any) {
      const message = SPANISH_ERRORS[error.code] ?? "Error al crear cuenta";
      setErrors({ general: message });
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [form, validate]);

  // ---------------------------------------------------------------------
  // GOOGLE REGISTRATION
  // ---------------------------------------------------------------------

  const handleGoogleRegister = useCallback(async () => {
    if (!form.acceptTerms) {
      setErrors({ terms: "Debes aceptar los términos para continuar" });
      return;
    }

    setGoogleLoading(true);
    setErrors({});

    try {
      await authService.signInWithGoogle();

      toast.success("¡Bienvenido!");
      router.replace("/(tabs)/home");
    } catch (error: any) {
      if (
        error.code !== "auth/popup-closed-by-user" &&
        error.code !== GOOGLE_AUTH_ERROR.CANCELLED
      ) {
        const message = error.message || SPANISH_ERRORS[error.code] || "Error con Google";
        setErrors({ general: message });
        toast.error(message);
      }
    } finally {
      setGoogleLoading(false);
    }
  }, [form.acceptTerms]);

  // ---------------------------------------------------------------------
  // UPDATE FORM
  // ---------------------------------------------------------------------

  const updateForm = useCallback((
    field: keyof RegisterFormState,
    value: string | boolean
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  }, [errors]);

  // ---------------------------------------------------------------------
  // RENDER
  // ---------------------------------------------------------------------

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          className="px-6 py-8"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View className="mb-6">
            <Text className="text-sakura text-4xl font-japanese mb-2">
              {KANJI.ACCOUNT}
            </Text>
            <Text className="text-2xl font-bold text-charcoal">
              Crear cuenta
            </Text>
            <Text className="text-sm text-stone mt-1">
              Regístrate para hacer tus pedidos
            </Text>
          </View>

          {/* General error */}
          {errors.general && (
            <View className="bg-vermillion/10 rounded-xl px-4 py-3 mb-4">
              <Text className="text-vermillion text-sm">{errors.general}</Text>
            </View>
          )}

          {/* Form */}
          <View className="gap-4">
            {/* Name input */}
            <Input
              label="Nombre completo"
              value={form.displayName}
              onChangeText={(value) => updateForm("displayName", value)}
              placeholder="María García"
              autoCapitalize="words"
              kanjiIcon="👤"
              error={errors.displayName}
            />

            {/* Email input */}
            <Input
              label="Correo electrónico"
              value={form.email}
              onChangeText={(value) => updateForm("email", value)}
              placeholder="tu@email.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              kanjiIcon="📧"
              error={errors.email}
            />

            {/* Password input */}
            <View>
              <Input
                label="Contraseña"
                value={form.password}
                onChangeText={(value) => updateForm("password", value)}
                placeholder="••••••••"
                secureTextEntry
                kanjiIcon="🔒"
                error={errors.password}
              />
              {form.password.length > 0 && (
                <PasswordRequirements password={form.password} />
              )}
            </View>

            {/* Confirm password input */}
            <Input
              label="Confirmar contraseña"
              value={form.confirmPassword}
              onChangeText={(value) => updateForm("confirmPassword", value)}
              placeholder="••••••••"
              secureTextEntry
              kanjiIcon="🔐"
              error={errors.confirmPassword}
            />

            {/* Terms checkbox */}
            <View className="mt-2">
              <TermsCheckbox
                checked={form.acceptTerms}
                onChange={(checked) => updateForm("acceptTerms", checked)}
                error={errors.terms}
              />
            </View>

            {/* Register button */}
            <Button
              title="Crear cuenta"
              onPress={handleEmailRegister}
              loading={loading}
              variant="primary"
              fullWidth
              size="lg"
              className="rounded-xl mt-2"
            />

            {/* Divider */}
            <View className="flex-row items-center gap-3 my-2">
              <View className="flex-1 h-px bg-border" />
              <Text className="text-stone text-xs">o</Text>
              <View className="flex-1 h-px bg-border" />
            </View>

            {/* Google sign up */}
            <GoogleSignUpButton
              onPress={handleGoogleRegister}
              loading={googleLoading}
              disabled={!googleAuth.isAvailable}
            />
          </View>

          {/* Login link */}
          <View className="flex-row justify-center items-center gap-2 mt-6">
            <Text className="text-stone text-sm">
              ¿Ya tienes cuenta?
            </Text>
            <Link href="/login">
              <Text className="text-vermillion text-sm font-semibold">
                Inicia sesión
              </Text>
            </Link>
          </View>

          {/* Back to welcome */}
          <View className="items-center mt-6">
            <Link href="/welcome">
              <Text className="text-stone text-sm">
                ← {KANJI.BACK} Volver al inicio
              </Text>
            </Link>
          </View>

          {/* Japanese kanji footer */}
          <Text className="text-center text-stone/50 text-xs mt-4 font-japanese">
            アカウント作成
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
