import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AuthField } from '../components/AuthField'
import { AuthLayout } from '../components/AuthLayout'
import { getAuthFailureMessage, isValidEmail } from '../services/authValidation'
import { useAuthStore } from '../store/authStore'

interface LoginLocationState {
  from?: { pathname?: string }
  notice?: string
}

export function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [emailError, setEmailError] = useState('')
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const login = useAuthStore((state) => state.login)
  const location = useLocation()
  const navigate = useNavigate()
  const locationState = location.state as LoginLocationState | null

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError('')

    if (!email.trim()) {
      setEmailError('Enter your email address.')
      return
    }
    if (!isValidEmail(email)) {
      setEmailError('Enter a valid email address.')
      return
    }
    if (!password.trim()) {
      setFormError('Enter your password.')
      return
    }

    setEmailError('')
    setIsSubmitting(true)
    try {
      await login({ email: email.trim().toLowerCase(), password })
      const requestedPath = locationState?.from?.pathname
      navigate(
        requestedPath?.startsWith('/') ? requestedPath : '/',
        { replace: true },
      )
    } catch (error) {
      setFormError(getAuthFailureMessage(error))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthLayout
      description="Sign in to pick up where your last run left off."
      eyebrow="Welcome back"
      title="Enter the arcade"
    >
      {locationState?.notice && (
        <p
          aria-live="polite"
          className="mb-4 rounded-xl border border-cyan-200/20 bg-cyan-200/[0.07] px-4 py-3 text-sm text-cyan-100"
          role="status"
        >
          {locationState.notice}
        </p>
      )}
      <form className="space-y-5" noValidate onSubmit={handleSubmit}>
        <AuthField
          autoComplete="email"
          error={emailError}
          id="login-email"
          label="Email"
          onChange={(event) => {
            setEmail(event.target.value)
            setEmailError('')
          }}
          placeholder="you@example.com"
          type="email"
          value={email}
        />
        <AuthField
          autoComplete="current-password"
          id="login-password"
          label="Password"
          onChange={(event) => {
            setPassword(event.target.value)
            setFormError('')
          }}
          placeholder="Your password"
          type="password"
          value={password}
        />
        {formError && (
          <p
            aria-live="assertive"
            className="rounded-xl border border-rose-200/20 bg-rose-300/[0.07] px-4 py-3 text-sm text-rose-100"
            role="alert"
          >
            {formError}
          </p>
        )}
        <button
          className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-300 to-orange-400 px-5 font-extrabold text-orange-950 shadow-lg shadow-orange-950/20 transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-200 disabled:cursor-wait disabled:opacity-70"
          disabled={isSubmitting}
          type="submit"
        >
          {isSubmitting && (
            <span
              aria-hidden="true"
              className="h-4 w-4 animate-spin rounded-full border-2 border-orange-950/30 border-t-orange-950"
            />
          )}
          {isSubmitting ? 'Signing in…' : 'Log in'}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-400">
        New to the arcade?{' '}
        <Link
          className="font-bold text-cyan-200 underline decoration-cyan-200/30 underline-offset-4 hover:text-white"
          to="/register"
        >
          Create an account
        </Link>
      </p>
    </AuthLayout>
  )
}
