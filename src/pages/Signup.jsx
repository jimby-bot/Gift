import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../components/Toast'
import Button from '../components/Button'
import Input from '../components/Input'
import ThemeToggle from '../components/ThemeToggle'
import { Barcode, ArrowLeft, Info } from '../components/icons'
import Logoshs from '../Logoshs.png'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const DEPARTMENTS = [
  'Mathematics',
  'Science',
  'English',
  'Filipino',
  'Araling Panlipunan',
  'Edukasyon sa Pagpapakatao (ESP)',
  'MAPEH',
  'TLE',
  'ICT',
  'Administration',
]

export default function Signup() {
  const { signup } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()

  const [form, setForm] = useState({
    fullName: '',
    employeeId: '',
    department: '',
    email: '',
    password: '',
    confirmPassword: '',
  })
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((f) => ({ ...f, [name]: value }))
    setFieldErrors((fe) => (fe[name] ? { ...fe, [name]: undefined } : fe))
  }

  const validate = () => {
    const errors = {}
    if (!form.fullName.trim()) errors.fullName = 'Full name is required.'
    if (!form.employeeId.trim()) errors.employeeId = 'Employee ID is required.'
    if (!form.department) errors.department = 'Please select your department or subject.'
    if (!form.email.trim()) errors.email = 'Email is required.'
    else if (!EMAIL_RE.test(form.email.trim())) errors.email = 'Enter a valid email address.'
    if (!form.password) {
      errors.password = 'Password is required.'
    } else if (
      form.password.length < 8 ||
      !/[A-Za-z]/.test(form.password) ||
      !/\d/.test(form.password)
    ) {
      errors.password = 'Use at least 8 characters, including letters and numbers.'
    }
    if (form.confirmPassword !== form.password) {
      errors.confirmPassword = 'Passwords do not match.'
    }
    return errors
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    const errors = validate()
    setFieldErrors(errors)
    if (Object.keys(errors).some((key) => errors[key])) return

    setSubmitting(true)
    try {
      const user = await signup(form)
      toast({
        title: 'Account created!',
        message: `Welcome to Solano IMS, ${user.fullName.split(' ')[0]}.`,
      })
      navigate('/teacher/home', { replace: true })
    } catch (err) {
      // Duplicate email from the data layer is reported on the email field.
      setFieldErrors((fe) => ({ ...fe, email: err.message }))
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
        <div className="w-full max-w-xl">
          <div className="mb-6 text-center">
           <span className="mx-auto flex h-15 w-15 items-center justify-center rounded-xl bg-primary-200 text-white shadow-sm">
           <img src={Logoshs} className="h-15 w-15" alt="Solano High School Logo" />
            </span>
            <h1 className="mt-4 text-2xl font-bold text-ink">Create your teacher account</h1>
            <p className="mt-1 text-sm text-ink-3">
              Sign up to request supplies from the school stock room.
            </p>
          </div>

          <div className="rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-8">
      
            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <Input
                label="Full Name"
                name="fullName"
                autoComplete="name"
                placeholder="e.g. Ana Reyes"
                value={form.fullName}
                onChange={handleChange}
                error={fieldErrors.fullName}
              />

              <div className="grid gap-5 sm:grid-cols-2">
                <Input
                  label="Employee ID"
                  name="employeeId"
                  placeholder="e.g. TCH-2026-101"
                  value={form.employeeId}
                  onChange={handleChange}
                  error={fieldErrors.employeeId}
                />
                <Input
                  as="select"
                  label="Department / Subject"
                  name="department"
                  value={form.department}
                  onChange={handleChange}
                  error={fieldErrors.department}
                >
                  <option value="" disabled>
                    Select department…
                  </option>
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </Input>
              </div>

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

              <div className="grid gap-5 sm:grid-cols-2">
                <Input
                  label="Password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Create a password"
                  value={form.password}
                  onChange={handleChange}
                  error={fieldErrors.password}
                  hint="At least 8 characters, with letters and numbers."
                />
                <Input
                  label="Confirm Password"
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Re-enter your password"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  error={fieldErrors.confirmPassword}
                />
              </div>

              <Button type="submit" fullWidth size="lg" loading={submitting}>
                {submitting ? 'Creating account…' : 'Sign Up'}
              </Button>
            </form>
          </div>

          <p className="mt-6 text-center text-sm text-ink-2">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-brand-strong hover:underline">
              Log in
            </Link>
          </p>
        </div>
      </main>
    </div>
  )
}
