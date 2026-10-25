import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../components/Toast'
import Button from '../components/Button'
import Input from '../components/Input'
import ThemeToggle from '../components/ThemeToggle'
import { ArrowLeft, XCircle } from '../components/icons'
import Logoshs from '../Logoshs.png'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const toast = useToast()

  const from = location.state?.from?.pathname || '/teacher/home'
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
      const user = await login({ ...form, role: 'teacher' })
      toast({ title: 'Welcome back!', message: `Signed in as ${user.fullName}.` })
      navigate(from, { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-surface-2">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-5 sm:px-6">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-ink-3 transition hover:text-brand-strong-hover"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to school website
        </Link>
        <ThemeToggle />
      </div>

      <main className="flex flex-1 items-center justify-center px-4 pb-16">
        <div className="w-full max-w-md">
          <div className="mb-6 text-center">
           <span className="mx-auto flex h-15 w-15 items-center justify-center rounded-xl bg-primary-200 text-white shadow-sm">
        <img src={Logoshs} className="h-15 w-15" alt="Solano High School Logo" />
      </span>
            <h1 className="mt-4 text-2xl font-bold text-ink">Teacher Log In</h1>
            <p className="mt-1 text-sm text-ink-3">
              Access the supply request portal of Solano High School.
            </p>
          </div>

          <div className="rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-8">
            {error && (
              <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/10 px-3.5 py-3 text-sm text-red-700 dark:text-red-300">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <Input
                label="Email Address"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@solanohs.edu"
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
                Remember me
              </label>

              <Button type="submit" fullWidth size="lg" loading={submitting}>
                {submitting ? 'Signing in…' : 'Log In'}
              </Button>
            </form>
          </div>

          <p className="mt-6 text-center text-sm text-ink-2">
            Don&rsquo;t have an account?{' '}
            <Link to="/signup" className="font-semibold text-brand-strong hover:underline">
              Sign up
            </Link>
          </p>
          
          <p className="mt-5 text-center text-sm">
            <Link
              to="/admin/login"
              className="inline-flex items-center gap-1.5 font-medium text-ink-3 transition hover:text-brand-strong-hover"
            >
              Administrator? Use the Admin Login portal
              <ArrowLeft className="h-3.5 w-3.5 rotate-180" />
            </Link>
          </p>
        </div>
      </main>
    </div>
  )
}
