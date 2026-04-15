/**
 * Auth Group Layout - Stack navigator for auth screens
 * rappi-clone
 */

import { Stack } from "expo-router";
import { colors } from "../../src/shared/config/theme";

// ============================================================================
// AUTH LAYOUT
// ============================================================================

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.cream },
        animation: "slide_from_right",
      }}
    >
      <Stack.Screen name="welcome" />
      <Stack.Screen name="login" />
      <Stack.Screen name="register" />
      <Stack.Screen name="forgot-password" />
      <Stack.Screen
        name="addresses/index"
        options={{
          headerShown: true,
          title: "Direcciones",
          headerStyle: { backgroundColor: colors.surface },
          headerTintColor: colors.charcoal,
          headerShadowVisible: false,
        }}
      />
      <Stack.Screen
        name="addresses/form"
        options={{
          headerShown: false,
          presentation: "modal",
          animation: "slide_from_bottom",
        }}
      />
    </Stack>
  );
}
