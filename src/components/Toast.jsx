import { createContext, useCallback, useContext, useRef, useState } from 'react'
import { AlertTriangle, CheckCircle, Info, X, XCircle } from './icons'

const ToastContext = createContext(null)

const TOAST_STYLES = {
  success: { icon: CheckCircle, iconClass: 'text-emerald-500 dark:text-emerald-400' },
  error: { icon: XCircle, iconClass: 'text-red-500 dark:text-red-400' },
  warning: { icon: AlertTriangle, iconClass: 'text-amber-500' },
  info: { icon: Info, iconClass: 'text-primary-500' },
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const counterRef = useRef(0)

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((t) => t.id !== id))
  }, [])

  const toast = useCallback(
    ({ type = 'success', title, message, duration = 4000 }) => {
      counterRef.current += 1
      const id = counterRef.current
      setToasts((current) => [...current, { id, type, title, message }])
      setTimeout(() => dismiss(id), duration)
    },
    [dismiss]
  )

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-4 top-4 z-[100] flex flex-col items-end gap-2 sm:inset-x-auto sm:right-6 sm:top-6"
        aria-live="polite"
      >
        {toasts.map((t) => {
          const { icon: Icon, iconClass } = TOAST_STYLES[t.type] ?? TOAST_STYLES.info
          return (
            <div
              key={t.id}
              role="status"
              className="toast-enter pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border border-line bg-surface p-4 shadow-lg"
            >
              <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${iconClass}`} />
              <div className="min-w-0 flex-1">
                {t.title && <p className="text-sm font-semibold text-ink">{t.title}</p>}
                {t.message && <p className="mt-0.5 text-sm text-ink-2">{t.message}</p>}
              </div>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                className="rounded-md p-1 text-ink-4 transition hover:bg-surface-3 hover:text-ink-2"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider')
  }
  return context
}
