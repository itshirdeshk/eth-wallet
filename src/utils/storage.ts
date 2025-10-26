const MEMORY_STORAGE = new Map<string, string>();

const isBrowser = typeof window !== "undefined" && !!window.localStorage;

function getStore() {
  if (isBrowser) {
    return window.localStorage;
  }

  return {
    getItem(key: string) {
      return MEMORY_STORAGE.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      MEMORY_STORAGE.set(key, value);
    },
    removeItem(key: string) {
      MEMORY_STORAGE.delete(key);
    },
  } satisfies Pick<Storage, "getItem" | "setItem" | "removeItem">;
}

const store = getStore();

export function readStorageJSON<T>(key: string, fallback: T): T {
  try {
    const raw = store.getItem(key);
    if (!raw) {
      return fallback;
    }

    return JSON.parse(raw) as T;
  } catch (error) {
    console.error("Failed to read storage key", key, error);
    return fallback;
  }
}

export function writeStorageJSON<T>(key: string, value: T) {
  try {
    store.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error("Failed to write storage key", key, error);
  }
}

export function removeStorageKey(key: string) {
  try {
    store.removeItem(key);
  } catch (error) {
    console.error("Failed to remove storage key", key, error);
  }
}
