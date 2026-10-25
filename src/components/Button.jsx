import { Link } from 'react-router-dom'

const VARIANTS = {
  primary:
    'bg-primary-800 text-white shadow-sm hover:bg-primary-900 active:bg-primary-900 dark:bg-primary-600 dark:hover:bg-primary-500 dark:active:bg-primary-500',
  accent:
    'bg-accent-500 text-white shadow-sm hover:bg-accent-600 active:bg-accent-600',
  secondary:
    'bg-brand-soft text-brand-strong hover:bg-brand-soft-line dark:hover:bg-primary-500/25',
  outline:
    'border border-line-strong bg-surface text-ink-2 hover:border-primary-400 hover:bg-brand-soft hover:text-brand-strong dark:hover:border-primary-500/60',
  'outline-inverse': 'border border-white/40 text-white hover:bg-white/10',
  ghost: 'text-ink-2 hover:bg-surface-3 hover:text-ink',
  danger: 'bg-red-600 text-white shadow-sm hover:bg-red-700 dark:hover:bg-red-500',
}

const SIZES = {
  sm: 'px-3 py-2 text-xs',
  md: 'px-4 py-2.5 text-sm',
  lg: 'px-6 py-3 text-base',
}

function Spinner() {
  return (
    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 0 1 8-8v4a4 4 0 0 0-4 4H4z" />
    </svg>
  )
}

export default function Button({
  variant = 'primary',
  size = 'md',
  type = 'button',
  to,
  loading = false,
  fullWidth = false,
  icon: Icon,
  className = '',
  disabled,
  children,
  ...rest
}) {
  const classes = [
    'inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:pointer-events-none disabled:opacity-60',
    VARIANTS[variant] ?? VARIANTS.primary,
    SIZES[size] ?? SIZES.md,
    fullWidth ? 'w-full' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  const content = (
    <>
      {loading ? <Spinner /> : Icon ? <Icon className="h-4 w-4 shrink-0" /> : null}
      {children}
    </>
  )

  if (to) {
    return (
      <Link to={to} className={classes} {...rest}>
        {content}
      </Link>
    )
  }

  return (
    <button type={type} disabled={disabled || loading} className={classes} {...rest}>
      {content}
    </button>
  )
}
