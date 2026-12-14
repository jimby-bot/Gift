// Remembers where she is, so a refresh does not restart the gift.
// To start over (for testing), add ?reset to the end of the link.
import { useEffect, useState } from 'react'

const KEY = 'gift:'

try {
  if (new URLSearchParams(window.location.search).has('reset')) {
    Object.keys(localStorage).filter((k) => k.startsWith(KEY)).forEach((k) => localStorage.removeItem(k))
    window.history.replaceState(null, '', window.location.pathname)
  }
} catch {}

export function useSaved(name, initial) {
  const [value, setValue] = useState(() => {
    try {
      const saved = localStorage.getItem(KEY + name)
      return saved === null ? initial : JSON.parse(saved)
    } catch { return initial }
  })
  useEffect(() => {
    try { localStorage.setItem(KEY + name, JSON.stringify(value)) } catch {}
  }, [name, value])
  return [value, setValue]
}
