import { type StateCreator, create } from 'zustand';
import { secureStorage } from '../storage/secure-storage';
import type { StorageKey } from '../storage/storage-keys';

export interface PersistConfig<T> {
  key: StorageKey;
  partialize?: (state: T) => Partial<T>;
  merge?: (persisted: Partial<T>, current: T) => T;
}

export interface PersistedStoreSlice {
  _hydrated: boolean;
  hydrate: () => Promise<void>;
  clearPersisted: () => Promise<void>;
}

type WithPersistence<T> = T & PersistedStoreSlice;

/**
 * Creates a Zustand store with SecureStore persistence.
 *
 * Does NOT auto-hydrate since SecureStore is async-only.
 * Call `hydrate()` explicitly at app startup (e.g. in a splash screen).
 *
 * State changes are automatically persisted to SecureStore after hydration.
 * Use `partialize` to persist only a subset of the state.
 *
 * @example
 * ```ts
 * const useMyStore = createPersistedStore<MyState>(
 *   (set) => ({
 *     count: 0,
 *     increment: () => set((s) => ({ count: s.count + 1 })),
 *   }),
 *   {
 *     key: 'my_store_data',
 *     partialize: (state) => ({ count: state.count }),
 *   }
 * );
 *
 * // At app startup:
 * await useMyStore.getState().hydrate();
 * ```
 */
export function createPersistedStore<T extends object>(
  storeCreator: StateCreator<WithPersistence<T>, [], [], WithPersistence<T>>,
  config: PersistConfig<T>,
) {
  const { key, partialize, merge } = config;

  const defaultMerge = (persisted: Partial<T>, current: T): T => ({
    ...current,
    ...persisted,
  });

  const mergeStrategy = merge ?? defaultMerge;

  const store = create<WithPersistence<T>>((set, get, api) => {
    const baseState = storeCreator(set, get, api);

    return {
      ...baseState,
      _hydrated: false,

      hydrate: async () => {
        try {
          const persisted = await secureStorage.get<Partial<T>>(key);

          if (persisted) {
            const current = get() as unknown as T;
            const merged = mergeStrategy(persisted, current);
            set({ ...merged, _hydrated: true } as Partial<WithPersistence<T>>);
          } else {
            set({ _hydrated: true } as Partial<WithPersistence<T>>);
          }
        } catch {
          set({ _hydrated: true } as Partial<WithPersistence<T>>);
        }
      },

      clearPersisted: async () => {
        await secureStorage.remove(key);
      },
    };
  });

  // Auto-persist state changes after hydration
  store.subscribe((state) => {
    if (!state._hydrated) return;

    const full = state as unknown as T;
    const toPersist = partialize ? partialize(full) : full;

    void secureStorage.set(key, toPersist);
  });

  return store;
}
