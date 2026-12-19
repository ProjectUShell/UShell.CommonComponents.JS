/**
 * Defensive access to window.localStorage.
 * Storage access can throw (privacy mode, disabled storage, quota exceeded, sandboxed iframes) and
 * stored values can be corrupt (manual edits, older formats). These helpers never throw.
 */

function getStorage(): Storage | null {
  try {
    if (typeof window === 'undefined') return null
    return window.localStorage ?? null
  } catch {
    return null
  }
}

/** Returns the raw string stored under key, or null when it is missing or storage is not accessible. */
export function safeGetItem(key: string): string | null {
  try {
    const storage = getStorage()
    return storage ? storage.getItem(key) : null
  } catch {
    return null
  }
}

/** Stores the value; returns false when storage is not accessible or full. */
export function safeSetItem(key: string, value: string): boolean {
  try {
    const storage = getStorage()
    if (!storage) return false
    storage.setItem(key, value)
    return true
  } catch {
    return false
  }
}

/** Removes the key; returns false when storage is not accessible. */
export function safeRemoveItem(key: string): boolean {
  try {
    const storage = getStorage()
    if (!storage) return false
    storage.removeItem(key)
    return true
  } catch {
    return false
  }
}

/** Parses JSON without throwing; returns fallback for null/empty/invalid input. */
export function safeJsonParse<T>(json: string | null | undefined, fallback: T): T {
  if (json === null || json === undefined || json === '') return fallback
  try {
    const result = JSON.parse(json)
    return result === null || result === undefined ? fallback : (result as T)
  } catch {
    return fallback
  }
}

/** Reads and parses a JSON value from localStorage; returns fallback when missing, invalid or inaccessible. */
export function loadJson<T>(key: string, fallback: T): T {
  return safeJsonParse<T>(safeGetItem(key), fallback)
}

/** Serializes and stores a JSON value; returns false on failure (never throws). */
export function saveJson(key: string, value: unknown): boolean {
  let json: string
  try {
    json = JSON.stringify(value)
  } catch {
    return false
  }
  return safeSetItem(key, json)
}
