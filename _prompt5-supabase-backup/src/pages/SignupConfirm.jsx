import { Link, useLocation, Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Mail, ArrowLeft } from '../components/icons'

export default function SignupConfirm() {
  const { isAuthenticated } = useAuth()
  const location = useLocation()
  const email = location.state?.email

  if (isAuthenticated) {
    return <Navigate to="/teacher/home" replace />
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <div className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-primary-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to school website
        </Link>
      </div>

      <main className="flex flex-1 items-center justify-center px-4 pb-16">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-100 text-primary-800">
            <Mail className="h-6 w-6" />
          </span>
          <h1 className="mt-4 text-2xl font-bold text-slate-900">Confirm your email</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            We sent a confirmation link
            {email ? (
              <>
                {' '}to <span className="font-semibold text-slate-700">{email}</span>
              </>
            ) : (
              ' to your email address'
            )}
            . Open it to activate your teacher account, then sign in.
          </p>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            Can&rsquo;t find it? Check your spam folder, or contact the school administrator.
          </p>

          <Link
            to="/login"
            className="mt-6 inline-flex w-full items-center justify-center rounded-lg bg-primary-800 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-900"
          >
            Back to log in
          </Link>
        </div>
      </main>
    </div>
  )
}
