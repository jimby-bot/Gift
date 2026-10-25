import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { BrandMark } from './Navbar'
import Avatar from './Avatar'
import ThemeToggle from './ThemeToggle'
import { LogOut } from './icons'

export default function Sidebar({ links, open, onClose, onLogout }) {
  const { user } = useAuth()

  return (
    <>
      {/* Mobile overlay */}
      <div
        className={`fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm transition-opacity lg:hidden ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-line bg-surface transition-transform duration-200 lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-line-soft px-4">
          <BrandMark />
          <ThemeToggle />
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-brand-soft text-brand-strong'
                    : 'text-ink-2 hover:bg-surface-3 hover:text-ink'
                }`
              }
            >
              <Icon className="h-5 w-5 shrink-0" />
              {label}
            </NavLink>
          ))}

          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="mt-2 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-red-600 dark:text-red-400 transition hover:bg-red-50 dark:hover:bg-red-500/10 hover:text-red-700 dark:hover:text-red-300"
            >
              <LogOut className="h-5 w-5 shrink-0" />
              Logout
            </button>
          )}
        </nav>

        <div className="shrink-0 border-t border-line-soft p-3">
          <div className="flex items-center gap-3 rounded-xl bg-surface-2 p-2.5">
            <Avatar src={user?.avatar} name={user?.fullName} size="sm" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-ink">{user?.fullName}</p>
              <p className="truncate text-xs text-ink-3">
                {user?.role === 'admin' ? 'School Administrator' : user?.department || 'Teacher'}
              </p>
            </div>
          </div>
        </div>
      </aside>
    </>
  )
}
