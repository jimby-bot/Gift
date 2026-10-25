import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../components/Toast'
import Button from '../components/Button'
import Input from '../components/Input'
import ThemeToggle from '../components/ThemeToggle'
import { ArrowLeft, Shield, XCircle, AlertTriangle } from '../components/icons'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function AdminLogin() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()

  const [form, setForm] = useState({ email: '', password: '', remember: true })
  const [fieldErrors, setFieldErrors] = useState({})
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setForm((f) => ({ ...f, [name]: type === 'checkbox' ? checked : value }))
    setFieldErrors((fe) => (fe[name] ? { ...fe, [name]: undefined } : fe))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    const errors = {}
    if (!form.email.trim()) errors.email = 'Email is required.'
    else if (!EMAIL_RE.test(form.email.trim())) errors.email = 'Enter a valid email address.'
    if (!form.password) errors.password = 'Password is required.'
    setFieldErrors(errors)
    if (Object.keys(errors).some((key) => errors[key])) return

    setSubmitting(true)
    try {
      const user = await login({ ...form, role: 'admin' })
      toast({ title: 'Administrator access granted', message: `Welcome, ${user.fullName}.` })
      navigate('/admin/dashboard', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-primary-950">
      <div className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-primary-700/40 blur-3xl" />
      <div className="pointer-events-none absolute -right-16 bottom-0 h-80 w-80 rounded-full bg-accent-500/20 blur-3xl" />

      <div className="relative mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-5 sm:px-6">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-primary-200 transition hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to school website
        </Link>
        <ThemeToggle inverse />
      </div>

      <main className="relative flex flex-1 items-center justify-center px-4 pb-16">
        <div className="w-full max-w-md">
          <div className="mb-6 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-white ring-1 ring-white/20">
              <Shield className="h-7 w-7" />
            </span>
            <h1 className="mt-4 text-2xl font-bold text-white">Administrator Access</h1>
            <p className="mt-1 text-sm text-primary-200">
              Solano High School — Inventory Management System
            </p>
          </div>

          <div className="rounded-2xl bg-surface p-6 shadow-2xl sm:p-8">
            <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 px-3.5 py-3 text-xs leading-5 text-amber-800 dark:text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              Restricted area. This portal is for authorized school administrators only. All
              sign-ins are recorded for security.
            </div>

            {error && (
              <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/10 px-3.5 py-3 text-sm text-red-700 dark:text-red-300">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <Input
                label="Administrator Email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="admin@solanohs.edu"
                value={form.email}
                onChange={handleChange}
                error={fieldErrors.email}
              />
              <Input
                label="Password"
                name="password"
                type="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                value={form.password}
                onChange={handleChange}
                error={fieldErrors.password}
              />

              <label className="flex w-fit cursor-pointer items-center gap-2 text-sm text-ink-2">
                <input
                  type="checkbox"
                  name="remember"
                  checked={form.remember}
                  onChange={handleChange}
                  className="h-4 w-4 rounded border-line-strong accent-primary-800"
                />
                Keep me signed in
              </label>

              <Button type="submit" fullWidth size="lg" loading={submitting}>
                {submitting ? 'Verifying…' : 'Sign In to Dashboard'}
              </Button>
            </form>
          </div>

          <p className="mt-6 text-center text-sm text-primary-200">
            Teacher?{' '}
            <Link to="/login" className="font-semibold text-white hover:underline">
              Return to the teacher login
            </Link>
          </p>
        </div>
      </main>
    </div>
  )
}
