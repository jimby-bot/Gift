import { useTheme } from '../context/ThemeContext'
import { Moon, Sun } from './icons'

export default function ThemeToggle({ className = '', inverse = false }) {
  const { isDark, toggleTheme } = useTheme()

  const base = inverse
    ? 'border border-white/20 bg-white/10 text-white hover:bg-white/20'
    : 'border border-line bg-surface text-ink-2 hover:bg-surface-2 hover:text-ink'

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition ${base} ${className}`}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Light mode' : 'Dark mode'}
    >
      {isDark ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
    </button>
  )
}
