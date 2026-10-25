import { useEffect } from 'react'

// Renders children into a hidden #print-root and fires the browser print
// dialog while it is the only visible content on the page. Unmounts via
// onDone after printing so the app returns to normal.
export default function PrintGate({ active, onDone, children }) {
  useEffect(() => {
    if (!active) return undefined
    const timer = setTimeout(() => {
      window.print()
      onDone?.()
    }, 150)
    return () => clearTimeout(timer)
  }, [active, onDone])

  if (!active) return null
  return <div id="print-root">{children}</div>
}
