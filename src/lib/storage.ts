import AsyncStorage from '@react-native-async-storage/async-storage';

export const STORAGE_KEYS = {
  pendingActions: 'choorluk.pendingActions',
  // Previous demo keys, cleared once when the API session boots.
  legacyAuth: 'choorluk.auth',
  legacyOrders: 'choorluk.orders',
} as const;

const memory = new Map<string, string>();

export const storage = {
  async getItem(key: string): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(key);
    } catch {
      return memory.get(key) ?? null;
    }
  },
  async setItem(key: string, value: string): Promise<void> {
    memory.set(key, value);
    try {
      await AsyncStorage.setItem(key, value);
    } catch {
      // In-memory fallback is enough for the pending action queue.
    }
  },
  async removeItem(key: string): Promise<void> {
    memory.delete(key);
    try {
      await AsyncStorage.removeItem(key);
    } catch {
      // no-op
    }
  },
};

export const clearLegacySession = async (): Promise<void> => {
  await storage.removeItem(STORAGE_KEYS.legacyAuth);
  await storage.removeItem(STORAGE_KEYS.legacyOrders);
};
