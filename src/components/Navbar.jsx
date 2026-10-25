import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Button from './Button'
import Avatar from './Avatar'
import ThemeToggle from './ThemeToggle'
import { LogOut, Menu, X } from './icons'
import Logoshs from '../Logoshs.png'

const PUBLIC_LINKS = [
  { label: 'Home', href: '#home' },
  { label: 'About', href: '#about' },
  { label: 'Features', href: '#features' },
  { label: 'How It Works', href: '#how-it-works' },
]

export function BrandMark({ light = false }) {
  return (
    <Link to="/" className="flex shrink-0 items-center gap-2.5">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-200 text-white shadow-sm">
        <img src={Logoshs} className="h-10 w-10" alt="Solano High School Logo" />
      </span>
      <span className="leading-tight">
        <span className={`block text-sm font-bold ${light ? 'text-white' : 'text-brand-strong'}`}>
          Solano IMS
        </span>
        <span className={`block text-[11px] font-medium ${light ? 'text-primary-200' : 'text-ink-3'}`}>
          Solano High School
        </span>
      </span>
    </Link>
  )
}

function PublicNavbar() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const dashboardPath = user?.role === 'admin' ? '/admin/dashboard' : '/teacher/home'

  return (
    <header
      className={`sticky top-0 z-40 border-b bg-surface/90 backdrop-blur transition-shadow ${
        scrolled ? 'border-line shadow-sm' : 'border-transparent'
      }`}
    >
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <BrandMark />

        <div className="hidden items-center gap-1 md:flex">
          {PUBLIC_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-lg px-3 py-2 text-sm font-medium text-ink-2 transition hover:bg-surface-3 hover:text-brand-strong-hover"
            >
              {link.label}
            </a>
          ))}
        </div>

        <div className="hidden items-center gap-2.5 md:flex">
          <ThemeToggle />
          {user ? (
            <Button variant="primary" onClick={() => navigate(dashboardPath)}>
              Go to Dashboard
            </Button>
          ) : (
            <>
              <Button variant="ghost" to="/login">
                Log In
              </Button>
              <Button variant="primary" to="/signup">
                Sign Up
              </Button>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <button
            type="button"
            className="rounded-lg p-2 text-ink-2 transition hover:bg-surface-3"
            onClick={() => setOpen((o) => !o)}
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      {open && (
        <div className="border-t border-line bg-surface px-4 pb-4 pt-2 md:hidden">
          {PUBLIC_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className="block rounded-lg px-3 py-2.5 text-sm font-medium text-ink-2 transition hover:bg-surface-3 hover:text-brand-strong-hover"
            >
              {link.label}
            </a>
          ))}
          <div className="mt-3 flex flex-col gap-2 border-t border-line-soft pt-3">
            {user ? (
              <Button variant="primary" fullWidth onClick={() => { setOpen(false); navigate(dashboardPath) }}>
                Go to Dashboard
              </Button>
            ) : (
              <>
                <Button variant="outline" fullWidth to="/login">
                  Log In
                </Button>
                <Button variant="primary" fullWidth to="/signup">
                  Sign Up
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  )
}

function DashboardNavbar({ title, onMenuClick, onLogout }) {
  const { user } = useAuth()

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          className="rounded-lg p-2 text-ink-3 transition hover:bg-surface-3 lg:hidden"
          onClick={onMenuClick}
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <h1 className="truncate text-base font-semibold text-ink sm:text-lg">{title}</h1>

        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <ThemeToggle />
          <div className="hidden text-right sm:block">
            <p className="text-sm font-semibold leading-4 text-ink">{user?.fullName}</p>
            <p className="mt-0.5 text-xs capitalize text-ink-3">{user?.role}</p>
          </div>
          <Link to={user?.role === 'admin' ? '/admin/settings' : '/teacher/settings'} className="shrink-0" aria-label="Account settings">
            <Avatar src={user?.avatar} name={user?.fullName} size="sm" />
          </Link>
          <Button variant="ghost" size="sm" icon={LogOut} onClick={onLogout}>
            <span className="hidden sm:inline">Log Out</span>
          </Button>
        </div>
      </div>
    </header>
  )
}

export default function Navbar({ variant = 'public', title, onMenuClick, onLogout }) {
  if (variant === 'dashboard') {
    return <DashboardNavbar title={title} onMenuClick={onMenuClick} onLogout={onLogout} />
  }
  return <PublicNavbar />
}
