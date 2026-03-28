import { STORAGE_KEYS, type StorageKey } from './storage-keys';

type SecureStoreModule = {
  getItemAsync: (key: string) => Promise<string | null>;
  setItemAsync: (key: string, value: string) => Promise<void>;
  deleteItemAsync: (key: string) => Promise<void>;
};

let _secureStore: SecureStoreModule | null = null;

async function getSecureStore(): Promise<SecureStoreModule> {
  if (_secureStore) return _secureStore;

  try {
    const mod = await import('expo-secure-store');
    _secureStore = mod as SecureStoreModule;
    return _secureStore;
  } catch {
    throw new Error(
      'expo-secure-store is not installed. Install it with: npx expo install expo-secure-store',
    );
  }
}

function isJsonString(value: string): boolean {
  const firstChar = value[0];
  if (firstChar !== '{' && firstChar !== '[' && firstChar !== '"') return false;

  try {
    JSON.parse(value);
    return true;
  } catch {
    return false;
  }
}

export const secureStorage = {
  async get<T = string>(key: StorageKey): Promise<T | null> {
    const store = await getSecureStore();
    const raw = await store.getItemAsync(key);

    if (raw === null) return null;

    if (isJsonString(raw)) {
      return JSON.parse(raw) as T;
    }

    return raw as T;
  },

  async set<T = string>(key: StorageKey, value: T): Promise<void> {
    const store = await getSecureStore();
    const serialized = typeof value === 'string' ? value : JSON.stringify(value);
    await store.setItemAsync(key, serialized);
  },

  async remove(key: StorageKey): Promise<void> {
    const store = await getSecureStore();
    await store.deleteItemAsync(key);
  },

  async clearAll(keys?: StorageKey[]): Promise<void> {
    const store = await getSecureStore();
    const keysToClear = keys ?? Object.values(STORAGE_KEYS);

    await Promise.all(keysToClear.map((key) => store.deleteItemAsync(key)));
  },

  async has(key: StorageKey): Promise<boolean> {
    const store = await getSecureStore();
    const value = await store.getItemAsync(key);
    return value !== null;
  },
};
