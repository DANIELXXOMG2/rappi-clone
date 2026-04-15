/**
 * Welcome Screen - Auth entry point
 * rappi-clone - Japanese Design System
 * 
 * Beautiful Japanese-inspired landing with:
 * - Kanji watermarks (アカウント, etc.)
 * - Sakura-themed branding
 * - Ma (negative space) design
 * - Bento grid background elements
 */

import React, { useRef, useEffect } from "react";
import { View, Text, ScrollView, Animated, Easing } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, KANJI, shadows } from "../../src/shared/config/theme";
import { Button } from "../../src/shared/ui";

// ============================================================================
// ANIMATED DECORATIONS
// ============================================================================

function SakuraPetal({
  style,
  delay = 0,
}: {
  style: object;
  delay?: number;
}) {
  const rotate = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const rotateAnimation = Animated.loop(
      Animated.timing(rotate, {
        toValue: 360,
        duration: 8000 + delay,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );

    const translateAnimation = Animated.loop(
      Animated.timing(translateY, {
        toValue: -20,
        duration: 3000 + delay,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      })
    );

    // Start with delay
    const timeout = setTimeout(() => {
      rotateAnimation.start();
      translateAnimation.start();
    }, delay);

    return () => {
      clearTimeout(timeout);
      rotateAnimation.stop();
      translateAnimation.stop();
    };
  }, [rotate, translateY, delay]);

  const rotateInterpolate = rotate.interpolate({
    inputRange: [0, 360],
    outputRange: ["0deg", "360deg"],
  });

  return (
    <Animated.Text
      style={[
        style,
        {
          transform: [
            { rotate: rotateInterpolate },
            { translateY },
          ],
        },
      ]}
      className="absolute text-2xl opacity-20"
    >
      🌸
    </Animated.Text>
  );
}

function KanjiWatermark({ kanji, style }: { kanji: string; style: object }) {
  return (
    <Text style={[style]} className="absolute text-[120px] font-japanese opacity-[0.04] font-bold">{kanji}</Text>
  );
}

// ============================================================================
// BENTO GRID ITEM
// ============================================================================

function BentoItem({
  icon,
  label,
  sublabel,
  delay,
}: {
  icon: string;
  label: string;
  sublabel: string;
  delay: number;
}) {
  const scale = useRef(new Animated.Value(0.9)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const timeout = setTimeout(() => {
      Animated.parallel([
        Animated.spring(scale, {
          toValue: 1,
          damping: 12,
          stiffness: 100,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
      ]).start();
    }, delay);

    return () => clearTimeout(timeout);
  }, [scale, opacity, delay]);

  return (
    <Animated.View
      style={{
        transform: [{ scale }],
        opacity,
      }}
      className="bg-surface rounded-2xl px-5 py-4 items-center min-w-[100px]"
    >
      <Text className="text-3xl mb-1">{icon}</Text>
      <Text className="text-xs font-medium text-charcoal">{label}</Text>
      <Text className="text-[10px] text-stone">{sublabel}</Text>
    </Animated.View>
  );
}

// ============================================================================
// WELCOME SCREEN
// ============================================================================

export default function WelcomeScreen() {
  return (
    <SafeAreaView className="flex-1 bg-cream">
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Background decorations */}
        <SakuraPetal style={{ top: 40, left: 20 }} delay={0} />
        <SakuraPetal style={{ top: 120, right: 30 }} delay={1000} />
        <SakuraPetal style={{ top: 200, left: 60 }} delay={2000} />
        
        <KanjiWatermark kanji={KANJI.ORDER} style={{ top: 80, right: -20 }} />
        <KanjiWatermark kanji={KANJI.STORE} style={{ bottom: 200, left: -40 }} />

        {/* Hero section */}
        <View className="flex-1 items-center justify-center py-12">
          {/* App logo with sakura shadow */}
          <View
            className="w-36 h-36 rounded-3xl items-center justify-center mb-8"
            style={[{ backgroundColor: colors.vermillion }, shadows.xl]}
          >
            <Text className="text-6xl">🍜</Text>
            {/* Sakura accent */}
            <View className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-sakura/40 items-center justify-center">
              <Text className="text-lg">🌸</Text>
            </View>
          </View>

          {/* Kanji decoration */}
          <Text className="text-sakura text-5xl font-japanese mb-3">
            {KANJI.ACCOUNT}
          </Text>

          {/* App name */}
          <Text className="text-3xl font-bold text-charcoal mb-2 tracking-tight">
            Rappi Clone
          </Text>
          
          {/* Tagline */}
          <Text className="text-base text-stone text-center max-w-xs leading-relaxed">
            Tu comida favorita a domicilio{"\n"}
            <Text className="text-xs opacity-70">美味しい家门口で</Text>
          </Text>

          {/* Bento grid features */}
          <View className="flex-row flex-wrap justify-center gap-3 mb-12 mt-4">
            <BentoItem
              icon="🏪"
              label="Tiendas"
              sublabel="Amplia variedad"
              delay={100}
            />
            <BentoItem
              icon="🚚"
              label={KANJI.DELIVERY}
              sublabel="Express 30 min"
              delay={200}
            />
            <BentoItem
              icon="⚡"
              label={KANJI.NEW}
              sublabel="Novedades"
              delay={300}
            />
          </View>
        </View>

        {/* Action buttons */}
        <View className="gap-4 pb-10">
          {/* Primary CTA - Login */}
          <Button
            title="Iniciar sesión"
            variant="primary"
            fullWidth
            size="lg"
            onPress={() => router.push("/login")}
            className="rounded-2xl"
          />

          {/* Japanese kanji for login */}
          <Text className="text-center text-stone text-sm -mt-2">
            {KANJI.LOGIN}
          </Text>

          {/* Secondary CTA - Register */}
          <Button
            title="Crear cuenta"
            variant="secondary"
            fullWidth
            size="lg"
            onPress={() => router.push("/register")}
            className="rounded-2xl"
          />

          {/* Japanese kanji for register */}
          <Text className="text-center text-stone text-sm -mt-2">
            アカウント作成
          </Text>

          {/* Terms footer */}
          <View className="items-center mt-6">
            <Text className="text-center text-stone text-xs leading-relaxed max-w-xs">
              Al continuar, aceptas nuestros{"\n"}
              <Text className="text-vermillion">Términos de servicio</Text> y{" "}
              <Text className="text-vermillion">Política de privacidad</Text>
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
