/**
 * Firebase Configuration - Singleton pattern with Expo public env support
 * rappi-clone
 *
 * Uses Firebase JS SDK v11 which works with Expo Go.
 * Auth persistence uses SecureStore on native and localStorage on web.
 */

import { initializeApp, getApps, FirebaseApp } from "firebase/app";
import {
  getAuth,
  Auth,
  initializeAuth,
  // @ts-expect-error — getReactNativePersistence exists at runtime but not in .d.ts
  getReactNativePersistence,
} from "firebase/auth";
import { getFirestore, Firestore } from "firebase/firestore";
import { getStorage, FirebaseStorage } from "firebase/storage";
import { getFunctions, Functions } from "firebase/functions";
import Constants from "expo-constants";
import { secureStoragePersistence } from "../lib/secureStorage";

export interface FirebaseGoogleConfig {
  webClientId: string | null;
  iosClientId: string | null;
  androidClientId: string | null;
}

const EXPO_PUBLIC_CONFIG_KEY = {
  FIREBASE_API_KEY: "EXPO_PUBLIC_FIREBASE_API_KEY",
  FIREBASE_AUTH_DOMAIN: "EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN",
  FIREBASE_PROJECT_ID: "EXPO_PUBLIC_FIREBASE_PROJECT_ID",
  FIREBASE_STORAGE_BUCKET: "EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET",
  FIREBASE_MESSAGING_SENDER_ID: "EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID",
  FIREBASE_APP_ID: "EXPO_PUBLIC_FIREBASE_APP_ID",
  FIREBASE_DATABASE_URL: "EXPO_PUBLIC_FIREBASE_DATABASE_URL",
  GOOGLE_WEB_CLIENT_ID: "EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID",
  GOOGLE_IOS_CLIENT_ID: "EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID",
  GOOGLE_ANDROID_CLIENT_ID: "EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID",
} as const;

type ExpoPublicConfigKey = (typeof EXPO_PUBLIC_CONFIG_KEY)[keyof typeof EXPO_PUBLIC_CONFIG_KEY];

type ProcessEnvRecord = Record<string, string | undefined>;

function getProcessEnv(): ProcessEnvRecord | undefined {
  const processLike = globalThis as typeof globalThis & {
    process?: {
      env?: ProcessEnvRecord;
    };
  };

  return processLike.process?.env;
}

function readExpoPublicString(key: ExpoPublicConfigKey): string | null {
  const processEnvValue = getProcessEnv()?.[key];
  const value = processEnvValue ?? Constants.expoConfig?.extra?.[key];

  if (typeof value !== "string") {
    return null;
  }

  const trimmedValue = value.trim();
  return trimmedValue.length > 0 ? trimmedValue : null;
}

function readRequiredExpoPublicString(key: ExpoPublicConfigKey): string {
  const value = readExpoPublicString(key);

  if (value) {
    return value;
  }

  throw new Error(`[Firebase] Missing required public config: ${key}`);
}

const firebaseConfig = {
  apiKey: readRequiredExpoPublicString(EXPO_PUBLIC_CONFIG_KEY.FIREBASE_API_KEY),
  authDomain: readRequiredExpoPublicString(EXPO_PUBLIC_CONFIG_KEY.FIREBASE_AUTH_DOMAIN),
  projectId: readRequiredExpoPublicString(EXPO_PUBLIC_CONFIG_KEY.FIREBASE_PROJECT_ID),
  storageBucket: readRequiredExpoPublicString(EXPO_PUBLIC_CONFIG_KEY.FIREBASE_STORAGE_BUCKET),
  messagingSenderId: readRequiredExpoPublicString(EXPO_PUBLIC_CONFIG_KEY.FIREBASE_MESSAGING_SENDER_ID),
  appId: readRequiredExpoPublicString(EXPO_PUBLIC_CONFIG_KEY.FIREBASE_APP_ID),
  databaseURL: readExpoPublicString(EXPO_PUBLIC_CONFIG_KEY.FIREBASE_DATABASE_URL) ?? undefined,
};

// Declare module augmentation for expo-constants
declare module "expo-constants" {
  interface ExpoConfigExtra {
    EXPO_PUBLIC_FIREBASE_API_KEY?: string;
    EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN?: string;
    EXPO_PUBLIC_FIREBASE_PROJECT_ID?: string;
    EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET?: string;
    EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID?: string;
    EXPO_PUBLIC_FIREBASE_APP_ID?: string;
    EXPO_PUBLIC_FIREBASE_DATABASE_URL?: string;
    EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?: string;
    EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?: string;
    EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID?: string;
    EXPO_PUBLIC_USE_FIREBASE_EMULATOR?: string;
    EXPO_PUBLIC_FIREBASE_EMULATOR_HOST?: string;
    EXPO_PUBLIC_FIREBASE_EMULATOR_AUTH_PORT?: string;
    EXPO_PUBLIC_FIREBASE_EMULATOR_FIRESTORE_PORT?: string;
  }
}

// ============================================================================
// FIREBASE APP SINGLETON
// ============================================================================

const app: FirebaseApp = getApps().length > 0 ? getApps()[0]! : initializeApp(firebaseConfig);

// ============================================================================
// AUTH - with secure persistence across native and web
// ============================================================================

let auth: Auth;
try {
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(secureStoragePersistence),
  });
} catch (e) {
  // If initializeAuth fails (e.g. already initialized), fall back to getAuth
  // This can happen in hot-reload scenarios during development
  auth = getAuth(app);
}

// ============================================================================
// FIRESTORE - with offline persistence (mobile-friendly)
// ============================================================================

// On React Native/Expo Go, Firestore uses automatic persistent cache.
// No special configuration needed - it just works.
// The old enableIndexedDbPersistence() was web-only and crashed on mobile.
export const db: Firestore = getFirestore(app);

// ============================================================================
// STORAGE
// ============================================================================

export const storage: FirebaseStorage = getStorage(app);

// ============================================================================
// FUNCTIONS
// ============================================================================

export const functions: Functions = getFunctions(app);

export const firebaseGoogleConfig: FirebaseGoogleConfig = {
  webClientId: readExpoPublicString(EXPO_PUBLIC_CONFIG_KEY.GOOGLE_WEB_CLIENT_ID),
  iosClientId: readExpoPublicString(EXPO_PUBLIC_CONFIG_KEY.GOOGLE_IOS_CLIENT_ID),
  androidClientId: readExpoPublicString(EXPO_PUBLIC_CONFIG_KEY.GOOGLE_ANDROID_CLIENT_ID),
};

// ============================================================================
// EXPORTS
// ============================================================================

export { app, auth };
