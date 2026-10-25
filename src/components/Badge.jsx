const VARIANTS = {
  gray: 'bg-surface-3 text-ink-2 ring-line',
  primary: 'bg-brand-soft text-brand-strong ring-brand-soft-line',
  success: 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 ring-emerald-200 dark:ring-emerald-500/30',
  warning: 'bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 ring-amber-200 dark:ring-amber-500/30',
  danger: 'bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-300 ring-red-200 dark:ring-red-500/30',
  info: 'bg-sky-50 dark:bg-sky-500/10 text-sky-700 dark:text-sky-300 ring-sky-200 dark:ring-sky-500/30',
  accent:
    'bg-accent-500/10 text-accent-600 dark:text-accent-400 ring-accent-500/20 dark:ring-accent-500/30',
}

const SIZES = {
  sm: 'px-2 py-0.5 text-[11px]',
  md: 'px-2.5 py-1 text-xs',
}

export default function Badge({ variant = 'gray', size = 'md', className = '', children }) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full font-semibold ring-1 ring-inset ${
        VARIANTS[variant] ?? VARIANTS.gray
      } ${SIZES[size]} ${className}`}
    >
      {children}
    </span>
  )
}

export const REQUEST_STATUS_VARIANT = {
  pending: 'warning',
  approved: 'info',
  released: 'success',
  rejected: 'danger',
  cancelled: 'gray',
}

export const REQUEST_STATUS_LABEL = {
  pending: 'Pending',
  approved: 'Approved',
  released: 'Released',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
}
