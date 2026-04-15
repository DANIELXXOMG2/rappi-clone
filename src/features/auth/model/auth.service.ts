/**
 * Auth Service - Firebase Authentication & Firestore operations
 * rappi-clone
 */

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile as firebaseUpdateProfile,
  sendPasswordResetEmail as firebaseSendPasswordResetEmail,
  type User,
} from "firebase/auth";
import {
  doc,
  setDoc,
  getDoc,
  updateDoc,
  serverTimestamp,
  type Timestamp,
} from "firebase/firestore";
import { secureStorage } from "../../../shared/lib/secureStorage";
import { auth, db } from "../../../shared/config/firebase";
import { googleAuth } from "./google-auth";
import type { Address, NotificationPreferences, UserProfile } from "./auth.store";

export interface RegisterWithEmailData {
  email: string;
  password: string;
  displayName: string;
  phoneNumber?: string;
}

export interface SignInWithEmailData {
  email: string;
  password: string;
}

export interface UpdateProfileData {
  displayName?: string;
  phoneNumber?: string;
  photoURL?: string;
}

export interface AddAddressData {
  label: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  instructions?: string;
  isDefault?: boolean;
}

export interface UpdateAddressData extends AddAddressData {
  id: string;
}

interface UserFacingError extends Error {
  code: string;
}

const ERROR_MESSAGES: Record<string, string> = {
  "auth/email-already-in-use": "Este correo electrónico ya está registrado",
  "auth/invalid-email": "El correo electrónico no es válido",
  "auth/weak-password": "La contraseña debe tener al menos 8 caracteres",
  "auth/user-not-found": "No existe una cuenta con este correo electrónico",
  "auth/wrong-password": "La contraseña es incorrecta",
  "auth/invalid-credential": "El correo electrónico o la contraseña son incorrectos",
  "auth/too-many-requests": "Demasiados intentos. Por favor espera un momento",
  "auth/popup-closed-by-user": "Ventana de Google cerrada antes de completar",
  "auth/network-request-failed": "Error de conexión. Verifica tu internet",
  "auth/internal-error": "Error interno. Intenta de nuevo",
  "auth/cancelled-popup-request": "Se canceló el inicio de sesión con Google",
  "auth/operation-not-allowed": "Inicio de sesión con Google no disponible",
  "auth/requires-recent-login": "Por favor vuelve a iniciar sesión",
  "auth/user-disabled": "Esta cuenta ha sido deshabilitada",
  "auth/missing-google-client-id": "Falta configurar Google Sign-In para esta app.",
  "auth/invalid-google-id-token": "Google no devolvió una credencial válida.",
  "firestore/unavailable": "Servicio temporalmente no disponible",
  "firestore/permission-denied": "No tienes permiso para esta acción",
  unknown: "Ocurrió un error inesperado",
};

const TOKEN_KEY = "auth_token";
const USER_ID_KEY = "auth_user_id";

function getErrorMessage(code?: string): string {
  if (!code) {
    return ERROR_MESSAGES.unknown;
  }

  return ERROR_MESSAGES[code] ?? ERROR_MESSAGES.unknown;
}

function createUserFacingError(code: string, message?: string): UserFacingError {
  const error = new Error(message ?? getErrorMessage(code)) as UserFacingError;
  error.code = code;
  return error;
}

function toUserFacingError(error: unknown): UserFacingError {
  if (
    error &&
    typeof error === "object" &&
    "code" in error &&
    typeof (error as { code?: unknown }).code === "string"
  ) {
    const code = (error as { code: string }).code;
    const message =
      "message" in error && typeof (error as { message?: unknown }).message === "string"
        ? (error as { message: string }).message
        : getErrorMessage(code);

    return createUserFacingError(code, message);
  }

  if (error instanceof Error && "code" in error && typeof (error as { code?: unknown }).code === "string") {
    const code = (error as { code: string }).code;
    return createUserFacingError(code, error.message || getErrorMessage(code));
  }

  if (error instanceof Error) {
    return createUserFacingError("unknown", error.message);
  }

  return createUserFacingError("unknown");
}

function normalizeTimestamp(value: unknown): string {
  if (typeof value === "string") {
    return value;
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (value && typeof value === "object" && "toDate" in value && typeof (value as Timestamp).toDate === "function") {
    return (value as Timestamp).toDate().toISOString();
  }

  return new Date().toISOString();
}

function createDefaultNotificationPreferences(): NotificationPreferences {
  return {
    pushEnabled: true,
    orderUpdates: true,
    promotions: true,
    newStores: true,
  };
}

function createDefaultProfile(user: User, displayName?: string): UserProfile {
  const timestamp = new Date().toISOString();

  return {
    uid: user.uid,
    displayName: displayName ?? user.displayName ?? "Usuario",
    email: user.email ?? "",
    phoneNumber: user.phoneNumber ?? undefined,
    photoURL: user.photoURL ?? undefined,
    addresses: [],
    notificationPreferences: createDefaultNotificationPreferences(),
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

function normalizeUserProfile(uid: string, data: Record<string, unknown>, fallbackDisplayName?: string): UserProfile {
  return {
    uid,
    displayName:
      typeof data.displayName === "string" && data.displayName.trim().length > 0
        ? data.displayName
        : fallbackDisplayName ?? "Usuario",
    email: typeof data.email === "string" ? data.email : "",
    phoneNumber: typeof data.phoneNumber === "string" ? data.phoneNumber : undefined,
    photoURL: typeof data.photoURL === "string" ? data.photoURL : undefined,
    addresses: Array.isArray(data.addresses) ? (data.addresses as Address[]) : [],
    notificationPreferences:
      typeof data.notificationPreferences === "object" && data.notificationPreferences !== null
        ? {
            ...createDefaultNotificationPreferences(),
            ...(data.notificationPreferences as NotificationPreferences),
          }
        : createDefaultNotificationPreferences(),
    createdAt: normalizeTimestamp(data.createdAt),
    updatedAt: normalizeTimestamp(data.updatedAt),
  };
}

async function saveToken(token: string, userId: string): Promise<void> {
  try {
    await secureStorage.setItem(TOKEN_KEY, token);
    await secureStorage.setItem(USER_ID_KEY, userId);
  } catch (error) {
    console.warn("[AuthService] Failed to save token:", error);
  }
}

async function clearToken(): Promise<void> {
  try {
    await secureStorage.deleteItem(TOKEN_KEY);
    await secureStorage.deleteItem(USER_ID_KEY);
  } catch (error) {
    console.warn("[AuthService] Failed to clear token:", error);
  }
}

async function getStoredUserId(): Promise<string | null> {
  try {
    return await secureStorage.getItem(USER_ID_KEY);
  } catch {
    return null;
  }
}

export const authService = {
  async initialize(): Promise<void> {
    try {
      await getStoredUserId();
    } catch (error) {
      console.warn("[AuthService] Initialize error:", error);
    }
  },

  async ensureUserProfile(user: User, displayName?: string): Promise<UserProfile> {
    try {
      const userRef = doc(db, "users", user.uid);
      const profileSnapshot = await getDoc(userRef);

      if (!profileSnapshot.exists()) {
        const profile = createDefaultProfile(user, displayName);

        await setDoc(userRef, {
          ...profile,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        return profile;
      }

      const currentProfile = normalizeUserProfile(user.uid, profileSnapshot.data(), displayName ?? user.displayName ?? undefined);

      await setDoc(
        userRef,
        {
          displayName: displayName ?? user.displayName ?? currentProfile.displayName,
          email: user.email ?? currentProfile.email,
          phoneNumber: user.phoneNumber ?? currentProfile.phoneNumber ?? null,
          photoURL: user.photoURL ?? currentProfile.photoURL ?? null,
          notificationPreferences: {
            ...createDefaultNotificationPreferences(),
            ...currentProfile.notificationPreferences,
          },
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      return {
        ...currentProfile,
        displayName: displayName ?? user.displayName ?? currentProfile.displayName,
        email: user.email ?? currentProfile.email,
        phoneNumber: user.phoneNumber ?? currentProfile.phoneNumber,
        photoURL: user.photoURL ?? currentProfile.photoURL,
        notificationPreferences: {
          ...createDefaultNotificationPreferences(),
          ...currentProfile.notificationPreferences,
        },
        updatedAt: new Date().toISOString(),
      };
    } catch (error) {
      throw toUserFacingError(error);
    }
  },

  async registerWithEmail(data: RegisterWithEmailData): Promise<User> {
    try {
      const { user } = await createUserWithEmailAndPassword(auth, data.email, data.password);

      await firebaseUpdateProfile(user, {
        displayName: data.displayName,
      });

      await this.ensureUserProfile(user, data.displayName);

      const token = await user.getIdToken();
      await saveToken(token, user.uid);

      return user;
    } catch (error) {
      throw toUserFacingError(error);
    }
  },

  async signInWithEmail(data: SignInWithEmailData): Promise<User> {
    try {
      const { user } = await signInWithEmailAndPassword(auth, data.email, data.password);

      await this.ensureUserProfile(user);

      const token = await user.getIdToken();
      await saveToken(token, user.uid);

      return user;
    } catch (error) {
      throw toUserFacingError(error);
    }
  },

  async signInWithGoogle(): Promise<User> {
    try {
      const { user } = await googleAuth.signIn();
      await this.ensureUserProfile(user);

      const token = await user.getIdToken();
      await saveToken(token, user.uid);

      return user;
    } catch (error) {
      throw toUserFacingError(error);
    }
  },

  async signOut(): Promise<void> {
    try {
      await firebaseSignOut(auth);
      await clearToken();
    } catch (error) {
      throw toUserFacingError(error);
    }
  },

  async sendPasswordResetEmail(email: string): Promise<void> {
    try {
      await firebaseSendPasswordResetEmail(auth, email);
    } catch (error) {
      throw toUserFacingError(error);
    }
  },

  async getProfile(uid: string): Promise<UserProfile | null> {
    try {
      const profileSnapshot = await getDoc(doc(db, "users", uid));

      if (!profileSnapshot.exists()) {
        return null;
      }

      return normalizeUserProfile(uid, profileSnapshot.data(), auth.currentUser?.displayName ?? undefined);
    } catch (error) {
      console.error("[AuthService] getProfile error:", error);
      return null;
    }
  },

  async updateProfile(uid: string, data: UpdateProfileData): Promise<void> {
    try {
      await updateDoc(doc(db, "users", uid), {
        ...data,
        updatedAt: serverTimestamp(),
      });

      const user = auth.currentUser;
      if (user && (data.displayName || data.photoURL)) {
        await firebaseUpdateProfile(user, {
          displayName: data.displayName,
          photoURL: data.photoURL,
        });
      }
    } catch (error) {
      throw toUserFacingError(error);
    }
  },

  async getAddresses(uid: string): Promise<Address[]> {
    try {
      const profile = await this.getProfile(uid);
      return profile?.addresses ?? [];
    } catch (error) {
      console.error("[AuthService] getAddresses error:", error);
      return [];
    }
  },

  async addAddress(uid: string, addressData: AddAddressData): Promise<Address> {
    try {
      const profile = await this.getProfile(uid);
      const addresses = profile?.addresses ?? [];
      const id = `addr_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;

      let addressesToSave = addresses;
      if (addressData.isDefault || addresses.length === 0) {
        addressesToSave = addresses.map((address) => ({ ...address, isDefault: false }));
      }

      const newAddress: Address = {
        id,
        ...addressData,
        isDefault: addressData.isDefault ?? addresses.length === 0,
      };

      await updateDoc(doc(db, "users", uid), {
        addresses: [...addressesToSave, newAddress],
        updatedAt: serverTimestamp(),
      });

      return newAddress;
    } catch (error) {
      throw toUserFacingError(error);
    }
  },

  async updateAddress(uid: string, addressData: UpdateAddressData): Promise<void> {
    try {
      const profile = await this.getProfile(uid);
      const addresses = profile?.addresses ?? [];
      const index = addresses.findIndex((address) => address.id === addressData.id);

      if (index === -1) {
        throw createUserFacingError("unknown", "Dirección no encontrada");
      }

      let updatedAddresses = [...addresses];

      if (addressData.isDefault) {
        updatedAddresses = updatedAddresses.map((address) => ({
          ...address,
          ...addressData,
          isDefault: address.id === addressData.id,
        }));
      } else {
        updatedAddresses[index] = { ...addresses[index], ...addressData };
      }

      await updateDoc(doc(db, "users", uid), {
        addresses: updatedAddresses,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      throw toUserFacingError(error);
    }
  },

  async deleteAddress(uid: string, addressId: string): Promise<void> {
    try {
      const profile = await this.getProfile(uid);
      const addresses = profile?.addresses ?? [];
      const filteredAddresses = addresses.filter((address) => address.id !== addressId);
      const deletedAddress = addresses.find((address) => address.id === addressId);

      if (deletedAddress?.isDefault && filteredAddresses.length > 0) {
        filteredAddresses[0] = {
          ...filteredAddresses[0],
          isDefault: true,
        };
      }

      await updateDoc(doc(db, "users", uid), {
        addresses: filteredAddresses,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      throw toUserFacingError(error);
    }
  },

  async setDefaultAddress(uid: string, addressId: string): Promise<void> {
    try {
      const profile = await this.getProfile(uid);
      const addresses = profile?.addresses ?? [];

      await updateDoc(doc(db, "users", uid), {
        addresses: addresses.map((address) => ({
          ...address,
          isDefault: address.id === addressId,
        })),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      throw toUserFacingError(error);
    }
  },

  async updateNotificationPreferences(
    uid: string,
    preferences: Partial<NotificationPreferences>
  ): Promise<void> {
    try {
      await updateDoc(doc(db, "users", uid), {
        notificationPreferences: {
          ...createDefaultNotificationPreferences(),
          ...preferences,
        },
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      throw toUserFacingError(error);
    }
  },
};

export default authService;
