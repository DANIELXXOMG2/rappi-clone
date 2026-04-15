/**
 * Auth Store - Zustand state management for authentication
 * rappi-clone
 */

import { User } from "firebase/auth";
import { create } from "../../../shared/lib/zustand-compat";

// ============================================================================
// TYPES
// ============================================================================

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phoneNumber?: string;
  photoURL?: string;
  addresses: Address[];
  notificationPreferences: NotificationPreferences;
  createdAt: string;
  updatedAt: string;
}

export interface Address {
  id: string;
  label: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
  instructions?: string;
}

export interface NotificationPreferences {
  pushEnabled: boolean;
  orderUpdates: boolean;
  promotions: boolean;
  newStores: boolean;
}

export interface AuthState {
  user: User | null;
  profile: UserProfile | null;
  isLoading: boolean;
  isInitialized: boolean;
  error: string | null;
}

export interface AuthActions {
  initialize: () => void;
  setUser: (user: User | null) => void;
  setProfile: (profile: UserProfile | null) => void;
  setError: (error: string | null) => void;
  clearError: () => void;
  signOut: () => Promise<void>;
  updateProfile: (updates: Partial<UserProfile>) => void;
}

type AuthStore = AuthState & AuthActions;

// ============================================================================
// INITIAL STATE
// ============================================================================

const initialState: AuthState = {
  user: null,
  profile: null,
  isLoading: false,
  isInitialized: false,
  error: null,
};

// ============================================================================
// AUTH STORE
// ============================================================================

export const useAuthStore = create<AuthStore>()((set, get) => ({
  // Initial state
  ...initialState,

  // Initialize action
  initialize: () => {
    set({ isInitialized: true });
  },

  // Set user action
  setUser: (user) => {
    set({ user, error: null });
  },

  // Set profile action
  setProfile: (profile) => {
    set({ profile });
  },

  // Set error action
  setError: (error) => {
    set({ error, isLoading: false });
  },

  // Clear error action
  clearError: () => {
    set({ error: null });
  },

  // Sign out action
  signOut: async () => {
    set({ isLoading: true, error: null });
    try {
      const { signOut: firebaseSignOut } = await import("firebase/auth");
      const { auth } = await import("../../../shared/config/firebase");
      await firebaseSignOut(auth);
      set({ user: null, profile: null, isLoading: false });
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : "Error al cerrar sesión",
        isLoading: false,
      });
    }
  },

  // Update profile action
  updateProfile: (updates) => {
    const currentProfile = get().profile;
    if (currentProfile) {
      set({
        profile: {
          ...currentProfile,
          ...updates,
          updatedAt: new Date().toISOString(),
        },
      });
    }
  },
}));

// ============================================================================
// CONVENIENCE SELECTORS
// ============================================================================

export const useUser = () => useAuthStore((state) => state.user);
export const useProfile = () => useAuthStore((state) => state.profile);
export const useIsAuthenticated = () => useAuthStore((state) => !!state.user);
export const useAuthLoading = () => useAuthStore((state) => state.isLoading);
export const useAuthError = () => useAuthStore((state) => state.error);
export const useIsAuthInitialized = () => useAuthStore((state) => state.isInitialized);

export default useAuthStore;
