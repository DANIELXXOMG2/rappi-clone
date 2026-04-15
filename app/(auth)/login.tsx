/**
 * Login Screen - User authentication with email/password and Google
 * rappi-clone - Japanese Design System
 * 
 * Features:
 * - Email/password form with validation
 * - Google Sign-In button
 * - "Forgot password?" link
 * - Japanese styling: sand backgrounds, kanji accents, vermillion CTA
 * - Loading states with Skeleton
 * - Error handling with inline messages (Spanish)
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
import { colors, KANJI, shadows } from "../../src/shared/config/theme";
import { Button, Input } from "../../src/shared/ui";
import { googleAuth } from "../../src/features/auth/model/google-auth";
import { GOOGLE_AUTH_ERROR } from "../../src/features/auth/model/google-auth.types";
import { authService } from "../../src/features/auth/model/auth.service";
import { toast } from "../../src/shared/lib/ui.store";

// ============================================================================
// TYPES
// ============================================================================

interface LoginFormState {
  email: string;
  password: string;
}

interface FormErrors {
  email?: string;
  password?: string;
  general?: string;
}

// ============================================================================
// SPANISH ERROR MESSAGES
// ============================================================================

const SPANISH_ERRORS: Record<string, string> = {
  "auth/invalid-credential": "El correo electrónico o la contraseña son incorrectos",
  "auth/user-not-found": "No existe una cuenta con este correo electrónico",
  "auth/wrong-password": "La contraseña es incorrecta",
  "auth/too-many-requests": "Demasiados intentos. Espera un momento",
  "auth/invalid-email": "El correo electrónico no es válido",
  "auth/network-request-failed": "Error de conexión. Verifica tu internet",
  "auth/popup-closed-by-user": "Ventana de Google cerrada antes de completar",
  "auth/operation-not-allowed": "Inicio de sesión con Google no disponible",
  "auth/cancelled-popup-request": "Se canceló el inicio de sesión con Google",
  "auth/missing-google-client-id": "Falta configurar Google Sign-In para esta app",
  "auth/internal-error": "Error interno. Intenta de nuevo",
};

// ============================================================================
// GOOGLE BUTTON
// ============================================================================

function GoogleSignInButton({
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
      className={`flex-row items-center justify-center h-12 rounded-xl border border-border bg-surface ${disabled ? "opacity-50" : "active:bg-sand/50"}`}
      style={shadows.sm}
    >
      {loading ? (
        <ActivityIndicator size="small" color={colors.charcoal} />
      ) : (
        <>
          <Text className="text-xl mr-3">🔵</Text>
          <Text className="text-charcoal font-medium">
            {disabled ? "Google no disponible" : "Continuar con Google"}
          </Text>
        </>
      )}
    </Pressable>
  );
}

// ============================================================================
// LOGIN SCREEN
// ============================================================================

export default function LoginScreen() {
  const [form, setForm] = useState<LoginFormState>({
    email: "",
    password: "",
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  // ---------------------------------------------------------------------
  // VALIDATION
  // ---------------------------------------------------------------------

  const validate = useCallback((): boolean => {
    const newErrors: FormErrors = {};

    if (!form.email) {
      newErrors.email = "Ingresa tu correo electrónico";
    } else if (!/\S+@\S+\.\S+/.test(form.email)) {
      newErrors.email = "El correo no es válido";
    }

    if (!form.password) {
      newErrors.password = "Ingresa tu contraseña";
    } else if (form.password.length < 6) {
      newErrors.password = "La contraseña debe tener al menos 6 caracteres";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [form]);

  // ---------------------------------------------------------------------
  // EMAIL LOGIN
  // ---------------------------------------------------------------------

  const handleEmailLogin = useCallback(async () => {
    if (!validate()) return;

    setLoading(true);
    setErrors({});

    try {
      await authService.signInWithEmail({
        email: form.email,
        password: form.password,
      });
      toast.success("¡Bienvenido de vuelta!");
      router.replace("/(tabs)/home");
    } catch (error: any) {
      const message = SPANISH_ERRORS[error.code] ?? "Error al iniciar sesión";
      setErrors({ general: message });
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [form, validate]);

  // ---------------------------------------------------------------------
  // GOOGLE LOGIN
  // ---------------------------------------------------------------------

  const handleGoogleLogin = useCallback(async () => {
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
  }, []);

  // ---------------------------------------------------------------------
  // UPDATE FORM
  // ---------------------------------------------------------------------

  const updateForm = useCallback((field: keyof LoginFormState, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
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
          <View className="mb-8">
            {/* Kanji */}
            <Text className="text-sakura text-4xl font-japanese mb-2">
              {KANJI.LOGIN}
            </Text>
            <Text className="text-2xl font-bold text-charcoal">
              ¡Hola de nuevo!
            </Text>
            <Text className="text-sm text-stone mt-1">
              Ingresa a tu cuenta para continuar
            </Text>
          </View>

          {/* General error */}
          {errors.general && (
            <View className="bg-vermillion/10 rounded-xl px-4 py-3 mb-4">
              <Text className="text-vermillion text-sm">{errors.general}</Text>
            </View>
          )}

          {/* Form */}
          <View className="gap-5">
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
            <Input
              label="Contraseña"
              value={form.password}
              onChangeText={(value) => updateForm("password", value)}
              placeholder="••••••••"
              secureTextEntry
              kanjiIcon="🔒"
              error={errors.password}
            />

            {/* Forgot password link */}
            <View className="items-end -mt-1">
              <Link href="/forgot-password">
                <Text className="text-vermillion text-sm font-medium">
                  ¿Olvidaste tu contraseña?
                </Text>
              </Link>
            </View>

            {/* Login button */}
            <Button
              title="Iniciar sesión"
              onPress={handleEmailLogin}
              loading={loading}
              variant="primary"
              fullWidth
              size="lg"
              className="rounded-xl mt-2"
            />

            {/* Divider */}
            <View className="flex-row items-center gap-3 my-3">
              <View className="flex-1 h-px bg-border" />
              <Text className="text-stone text-xs">o</Text>
              <View className="flex-1 h-px bg-border" />
            </View>

            {/* Google sign in */}
            <GoogleSignInButton
              onPress={handleGoogleLogin}
              loading={googleLoading}
              disabled={!googleAuth.isAvailable}
            />
          </View>

          {/* Register link */}
          <View className="flex-row justify-center items-center gap-1 mt-6">
            <Text className="text-stone text-sm">
              ¿No tienes cuenta?{" "}
            </Text>
            <Link href="/register">
              <Text className="text-vermillion text-sm font-semibold">
                Regístrate
              </Text>
            </Link>
          </View>

          {/* Back to welcome */}
          <View className="items-center mt-8">
            <Link href="/welcome">
              <Text className="text-stone text-sm">
                ← {KANJI.BACK} Volver al inicio
              </Text>
            </Link>
          </View>

          {/* Japanese kanji footer */}
          <Text className="text-center text-stone/50 text-xs mt-6 font-japanese">
            ログイン
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
