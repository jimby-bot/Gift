import { forwardRef, useId, useState } from 'react'
import { Eye, EyeOff } from './icons'

const Input = function Input({
  label,
  error,
  hint,
  type = 'text',
  as = 'input',
  className = '',
  children,
  ...rest
}, ref) {
  const autoId = useId()
  const id = rest.id ?? autoId
  const [showPassword, setShowPassword] = useState(false)

  const isPassword = type === 'password'
  const inputType = isPassword && showPassword ? 'text' : type
  const Control = as

  const controlClasses = [
    'w-full rounded-lg border bg-surface px-3.5 py-2.5 text-sm text-ink shadow-sm transition placeholder:text-ink-4 focus:outline-none focus:ring-2',
    error
      ? 'border-red-300 dark:border-red-500/40 focus:border-red-400 dark:focus:border-red-500/60 focus:ring-red-100 dark:focus:ring-red-500/25'
      : 'border-line-strong focus:border-primary-500 focus:ring-brand-soft-line',
    isPassword ? 'pr-11' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink-2">
          {label}
        </label>
      )}
      <div className="relative">
        <Control
          id={id}
          type={inputType}
          className={controlClasses}
          aria-invalid={error ? true : undefined}
          {...rest}
        >
          {as === 'select' ? children : undefined}
        </Control>
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((s) => !s)}
            className="absolute inset-y-0 right-0 flex items-center px-3 text-ink-4 transition hover:text-ink-2"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
          </button>
        )}
      </div>
      {hint && !error && <p className="mt-1.5 text-xs text-ink-3">{hint}</p>}
      {error && <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">{error}</p>}
    </div>
  )
}

const InputWithRef = forwardRef(Input)
export default InputWithRef
