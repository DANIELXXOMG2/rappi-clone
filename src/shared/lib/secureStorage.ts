/**
 * Secure Storage - Web-compatible abstraction
 * rappi-clone
 *
 * Uses expo-secure-store on native, localStorage on web.
 */

import * as SecureStore from "expo-secure-store";

// Check if we're on web
const isWeb = typeof window !== "undefined" && typeof window.localStorage !== "undefined";

// ============================================================================
// WEB LOCALSTORAGE FALLBACK
// ============================================================================

const webStorage = {
  async getItem(key: string): Promise<string | null> {
    if (isWeb) {
      return window.localStorage.getItem(key);
    }
    return null;
  },

  async setItem(key: string, value: string): Promise<void> {
    if (isWeb) {
      window.localStorage.setItem(key, value);
    }
  },

  async deleteItem(key: string): Promise<void> {
    if (isWeb) {
      window.localStorage.removeItem(key);
    }
  },
};

// ============================================================================
// SECURE STORAGE API (unified interface)
// ============================================================================

export const secureStorage = {
  /**
   * Get a value from secure storage
   */
  async getItem(key: string): Promise<string | null> {
    try {
      if (isWeb) {
        return webStorage.getItem(key);
      }
      return await SecureStore.getItemAsync(key);
    } catch (error) {
      console.warn(`[SecureStorage] Failed to get item ${key}:`, error);
      return null;
    }
  },

  /**
   * Set a value in secure storage
   */
  async setItem(key: string, value: string): Promise<void> {
    try {
      if (isWeb) {
        return webStorage.setItem(key, value);
      }
      return await SecureStore.setItemAsync(key, value);
    } catch (error) {
      console.warn(`[SecureStorage] Failed to set item ${key}:`, error);
    }
  },

  /**
   * Delete a value from secure storage
   */
  async deleteItem(key: string): Promise<void> {
    try {
      if (isWeb) {
        return webStorage.deleteItem(key);
      }
      return await SecureStore.deleteItemAsync(key);
    } catch (error) {
      console.warn(`[SecureStorage] Failed to delete item ${key}:`, error);
    }
  },
};

export const secureStoragePersistence = {
  getItem: (key: string) => secureStorage.getItem(key),
  setItem: (key: string, value: string) => secureStorage.setItem(key, value),
  removeItem: (key: string) => secureStorage.deleteItem(key),
};

export default secureStorage;
