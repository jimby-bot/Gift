const PREFIX = 'shs_ims'

export const storageKeys = {
  users: `${PREFIX}_users`,
  items: `${PREFIX}_items`,
  requests: `${PREFIX}_requests`,
  transactions: `${PREFIX}_transactions`,
  session: `${PREFIX}_session`,
}

// Bump when the shape of stored collections changes. On mismatch, all demo
// data (including the session) is wiped and re-seeded on next use.
export const SCHEMA_VERSION = '5'

const VERSION_KEY = `${PREFIX}_schema_version`

export function checkSchemaVersion() {
  if (localStorage.getItem(VERSION_KEY) === SCHEMA_VERSION) return
  Object.values(storageKeys).forEach((key) => {
    localStorage.removeItem(key)
    sessionStorage.removeItem(key)
  })
  localStorage.setItem(VERSION_KEY, SCHEMA_VERSION)
}

// Returns the parsed collection, or null when it has never been written.
export function readCollection(key) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function writeCollection(key, value) {
  localStorage.setItem(key, JSON.stringify(value))
}

// Simulates network latency so the UI behaves the same once a real API is
// swapped in behind these service functions.
export function delay(ms = 350) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export function generateId(prefix) {
  const random = Math.random().toString(36).slice(2, 7)
  return `${prefix}-${Date.now().toString(36).toUpperCase()}${random.toUpperCase()}`
}

export function nextSequentialId(prefix, existingIds = []) {
  const numbers = existingIds
    .map((id) => Number(String(id).split('-').pop()))
    .filter((n) => Number.isFinite(n))
  const next = (numbers.length ? Math.max(...numbers) : 0) + 1
  return `${prefix}-${String(next).padStart(4, '0')}`
}
