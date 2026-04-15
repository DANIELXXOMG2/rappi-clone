/**
 * Root Layout - Auth gate with Firebase auth listener
 * rappi-clone
 * 
 * Features:
 * - Firebase auth state listener
 * - Notification foreground handler setup
 * - Global error boundary
 * - Network status detection
 */

// Import global CSS for NativeWind/Tailwind
import "../src/global.css";

import React, { useEffect, useRef, useState } from "react";
import { View, Text, ActivityIndicator } from "react-native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { onAuthStateChanged, User } from "firebase/auth";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { auth } from "../src/shared/config/firebase";
import { useAuthStore } from "../src/features/auth/model/auth.store";
import { authService } from "../src/features/auth/model/auth.service";
import { useUIStore } from "../src/shared/lib/ui.store";
import { notificationService } from "../src/features/notifications/model/notification.service";
import { notificationActions } from "../src/features/notifications/model/notifications.store";
import { OfflineBanner, ToastContainer } from "../src/shared/ui";
import { colors } from "../src/shared/config/theme";
import { useNetworkStatus } from "../src/shared/lib/useNetworkStatus";

// ============================================================================
// TYPES
// ============================================================================

interface RootLayoutProps {
  children: React.ReactNode;
}

// ============================================================================
// NETWORK STATUS WRAPPER
// ============================================================================

function NetworkStatusProvider({ children }: { children: React.ReactNode }) {
  // This hook sets up network status monitoring and updates UI store
  useNetworkStatus();
  return <>{children}</>;
}

// ============================================================================
// AUTH GATE COMPONENT
// ============================================================================

function AuthGate({ children }: { children: React.ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const cleanupNotificationsRef = useRef<(() => void) | null>(null);
  
  const setUser = useAuthStore((state) => state.setUser);
  const setProfile = useAuthStore((state) => state.setProfile);
  const initialize = useAuthStore((state) => state.initialize);

  useEffect(() => {
    // Firebase auth state listener
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      cleanupNotificationsRef.current?.();
      cleanupNotificationsRef.current = null;
      setUser(user);

      if (user) {
        // Load user profile from Firestore
        try {
          const profile = await authService.getProfile(user.uid);
          setProfile(profile);
          
          // Subscribe to notifications after auth
          cleanupNotificationsRef.current = setupNotificationSubscription(user.uid);
        } catch (error) {
          console.warn("[AuthGate] Failed to load profile:", error);
        }
      } else {
        setProfile(null);
        // Clear notifications on sign out
        notificationActions.clearAll();
      }

      initialize();
      setIsLoading(false);
    });

    return () => {
      cleanupNotificationsRef.current?.();
      unsubscribe();
    };
  }, [initialize, setProfile, setUser]);

  // Loading state with skeleton splash
  if (isLoading) {
    return (
      <View className="flex-1 bg-cream items-center justify-center">
        <ActivityIndicator size="large" color={colors.vermillion} />
        <Text className="text-charcoal mt-4 font-medium">Cargando...</Text>
      </View>
    );
  }

  return <>{children}</>;
}

// ============================================================================
// NOTIFICATION SUBSCRIPTION SETUP
// ============================================================================

function setupNotificationSubscription(userId: string) {
  // Subscribe to notifications
  const unsubNotifs = notificationService.subscribeToNotifications(
    userId,
    (notifications) => {
      notificationActions.setNotifications(notifications);
    },
    (error) => {
      console.warn("[Notifications] Subscription error:", error);
    }
  );

  // Subscribe to unread count
  const unsubCount = notificationService.subscribeToUnreadCount(
    userId,
    (count) => {
      notificationActions.setUnreadCount(count);
    },
    (error) => {
      console.warn("[Notifications] Unread count error:", error);
    }
  );

  // Setup foreground message handler (mock in Expo Go)
  const unsubForeground = notificationService.onForegroundMessage(
    (notification) => {
      // Add notification to store when received in foreground
      notificationActions.addNotification(notification);
    }
  );

  // Request notification permission
  notificationService.requestPermission().then((granted) => {
    if (granted) {
      console.log("[Notifications] Permission granted");
    }
  });

  // Return cleanup function
  return () => {
    unsubNotifs();
    unsubCount();
    unsubForeground();
  };
}

// ============================================================================
// ERROR BOUNDARY
// ============================================================================

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <View className="flex-1 bg-cream items-center justify-center p-8">
          <Text className="text-3xl mb-4">⚠️</Text>
          <Text className="text-xl font-bold text-charcoal mb-2">
            Ocurrió un error
          </Text>
          <Text className="text-sm text-stone text-center mb-6">
            {this.state.error?.message ?? "Error desconocido"}
          </Text>
          <Text
            className="text-vermillion font-semibold"
            onPress={() => this.setState({ hasError: false, error: null })}
          >
            Intentar de nuevo
          </Text>
        </View>
      );
    }

    return this.props.children;
  }
}

// ============================================================================
// ROOT LAYOUT
// ============================================================================

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <NetworkStatusProvider>
          <View className="flex-1 bg-cream">
            <StatusBar style="dark" />
            <OfflineBanner isOffline={useUIStore.getState().isOffline} />
            <AuthGate>
              <Stack
                screenOptions={{
                  headerShown: false,
                  contentStyle: { backgroundColor: colors.cream },
                  animation: "slide_from_right",
                }}
              >
                <Stack.Screen name="index" options={{ headerShown: false }} />
                <Stack.Screen name="(auth)" options={{ headerShown: false }} />
                <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                <Stack.Screen
                  name="store/[storeId]"
                  options={{
                    headerShown: false,
                    presentation: "card",
                    animation: "slide_from_right",
                  }}
                />
                <Stack.Screen
                  name="product/[productId]"
                  options={{
                    headerShown: false,
                    presentation: "card",
                    animation: "slide_from_right",
                  }}
                />
                <Stack.Screen
                  name="checkout/index"
                  options={{
                    headerShown: false,
                    presentation: "fullScreenModal",
                    animation: "slide_from_bottom",
                  }}
                />
                <Stack.Screen
                  name="orders/[orderId]"
                  options={{
                    headerShown: false,
                    presentation: "card",
                    animation: "slide_from_right",
                  }}
                />
                <Stack.Screen
                  name="profile/notifications"
                  options={{
                    headerShown: false,
                    presentation: "card",
                    animation: "slide_from_right",
                  }}
                />
              </Stack>
            </AuthGate>
            <ToastContainer
              toasts={useUIStore.getState().toasts}
              onRemove={useUIStore.getState().removeToast}
            />
          </View>
        </NetworkStatusProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
