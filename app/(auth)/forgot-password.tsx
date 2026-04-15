/**
 * Forgot Password Screen - Password reset via email
 * rappi-clone - Japanese Design System
 * 
 * Features:
 * - Email input to send password reset
 * - Success message: "Correo de recuperación enviado"
 * - Link back to login
 */

import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Link, router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { sendPasswordResetEmail } from "firebase/auth";
import { auth } from "../../src/shared/config/firebase";
import { colors, KANJI } from "../../src/shared/config/theme";
import { Button, Input, Card } from "../../src/shared/ui";
import { toast } from "../../src/shared/lib/ui.store";

// ============================================================================
// SPANISH ERROR MESSAGES
// ============================================================================

const SPANISH_ERRORS: Record<string, string> = {
  "auth/user-not-found": "No existe una cuenta con este correo electrónico",
  "auth/invalid-email": "El correo electrónico no es válido",
  "auth/network-request-failed": "Error de conexión. Verifica tu internet",
  "auth/internal-error": "Error interno. Intenta de nuevo",
};

// ============================================================================
// SUCCESS STATE
// ============================================================================

function SuccessState({ email, onBackToLogin }: { email: string; onBackToLogin: () => void }) {
  return (
    <View className="flex-1 items-center justify-center px-6">
      {/* Success icon */}
      <View className="w-24 h-24 rounded-full bg-matcha/20 items-center justify-center mb-6">
        <Text className="text-5xl">✓</Text>
      </View>

      {/* Title */}
      <Text className="text-xl font-bold text-charcoal mb-2">
        Correo enviado
      </Text>

      {/* Description */}
      <Text className="text-sm text-stone text-center mb-8 max-w-xs leading-relaxed">
        Hemos enviado un enlace de recuperación{'\n'}
        a <Text className="font-semibold text-charcoal">{email}</Text>
      </Text>

      {/* Instructions */}
      <Card className="w-full mb-6" sand>
        <Text className="text-sm text-charcoal leading-relaxed">
          📧 Revisa tu bandeja de entrada{'\n'}
          ⏰ El enlace expira en 24 horas{'\n'}
          💡 Revisa también spam/promociones
        </Text>
      </Card>

      {/* Back to login button */}
      <Button
        title="Volver al inicio de sesión"
        onPress={onBackToLogin}
        variant="primary"
        fullWidth
        size="lg"
        className="rounded-xl"
      />
    </View>
  );
}

// ============================================================================
// FORGOT PASSWORD SCREEN
// ============================================================================

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | undefined>();

  // ---------------------------------------------------------------------
  // SEND RESET EMAIL
  // ---------------------------------------------------------------------

  const handleReset = useCallback(async () => {
    // Validate email
    if (!email) {
      setError("Ingresa tu correo electrónico");
      return;
    }
    if (!/\S+@\S+\.\S+/.test(email)) {
      setError("El correo electrónico no es válido");
      return;
    }

    setLoading(true);
    setError(undefined);

    try {
      await sendPasswordResetEmail(auth, email);
      setSent(true);
      toast.success("Correo de recuperación enviado");
    } catch (err: any) {
      const message = SPANISH_ERRORS[err.code] ?? "Error al enviar el correo";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [email]);

  // ---------------------------------------------------------------------
  // UPDATE EMAIL
  // ---------------------------------------------------------------------

  const handleEmailChange = useCallback((text: string) => {
    setEmail(text);
    if (error) setError(undefined);
  }, [error]);

  // ---------------------------------------------------------------------
  // RENDER SUCCESS STATE
  // ---------------------------------------------------------------------

  if (sent) {
    return (
      <SafeAreaView className="flex-1 bg-cream">
        <SuccessState
          email={email}
          onBackToLogin={() => router.replace("/login")}
        />
      </SafeAreaView>
    );
  }

  // ---------------------------------------------------------------------
  // RENDER FORM STATE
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
            {/* Kanji/Icon */}
            <Text className="text-sakura text-4xl font-japanese mb-2">
              🔑
            </Text>
            <Text className="text-2xl font-bold text-charcoal">
              ¿Olvidaste tu contraseña?
            </Text>
            <Text className="text-sm text-stone mt-1 leading-relaxed">
              Ingresa tu correo y te enviaremos{'\n'}
              un enlace para restablecerla
            </Text>
          </View>

          {/* Form */}
          <View className="gap-5">
            {/* Email input */}
            <Input
              label="Correo electrónico"
              value={email}
              onChangeText={handleEmailChange}
              placeholder="tu@email.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              kanjiIcon="📧"
              error={error}
            />

            {/* Submit button */}
            <Button
              title="Enviar enlace de recuperación"
              onPress={handleReset}
              loading={loading}
              variant="primary"
              fullWidth
              size="lg"
              className="rounded-xl mt-2"
            />
          </View>

          {/* Help text */}
          <View className="mt-6 p-4 bg-sand/50 rounded-xl">
            <Text className="text-sm text-stone leading-relaxed">
              💡 Si no recibes el correo en unos minutos:{'\n'}
              {'  '}• Verifica que el correo sea el correcto{'\n'}
              {'  '}• Revisa tu carpeta de spam{'\n'}
              {'  '}• Intenta de nuevo en unos minutos
            </Text>
          </View>

          {/* Back to login */}
          <View className="flex-row justify-center mt-8">
            <Link href="/login">
              <Text className="text-stone text-sm">
                ← {KANJI.BACK} Volver al inicio de sesión
              </Text>
            </Link>
          </View>

          {/* Japanese kanji footer */}
          <Text className="text-center text-stone/50 text-xs mt-6 font-japanese">
            パスワードを忘れた場合
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
