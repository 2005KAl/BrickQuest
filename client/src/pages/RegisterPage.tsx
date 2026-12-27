import { useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AuthField } from '../components/AuthField'
import { AuthLayout } from '../components/AuthLayout'
import {
  getAuthFailureMessage,
  validateRegistration,
  type RegistrationFieldErrors,
  type RegistrationFormValues,
} from '../services/authValidation'
import { useAuthStore } from '../store/authStore'

export function RegisterPage() {
  const [values, setValues] = useState<RegistrationFormValues>({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
  })
  const [fieldErrors, setFieldErrors] = useState<RegistrationFieldErrors>({})
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const register = useAuthStore((state) => state.register)
  const navigate = useNavigate()
  const location = useLocation()

  const updateField = (
    field: keyof RegistrationFormValues,
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    setValues((current) => ({ ...current, [field]: event.target.value }))
    setFieldErrors((current) => ({ ...current, [field]: undefined }))
    setFormError('')
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError('')
    const errors = validateRegistration(values)
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) {
      return
    }

    setIsSubmitting(true)
    try {
      await register({
        username: values.username.trim(),
        email: values.email.trim().toLowerCase(),
        password: values.password,
      })
      navigate('/', {
        replace: true,
        state: {
          authNotice: `Welcome to the arcade, ${values.username.trim()}! Your account is ready.`,
        },
      })
    } catch (error) {
      setFormError(getAuthFailureMessage(error))
    } finally {
      setIsSubmitting(false)
    }
  }

  const locationNotice = (location.state as { notice?: string } | null)?.notice

  return (
    <AuthLayout
      description="Create a player account to save your progress and high scores."
      eyebrow="Start your quest"
      title="Join the arcade"
    >
      {locationNotice && (
        <p
          aria-live="polite"
          className="mb-4 rounded-xl border border-cyan-200/20 bg-cyan-200/[0.07] px-4 py-3 text-sm text-cyan-100"
          role="status"
        >
          {locationNotice}
        </p>
      )}
      <form className="space-y-4" noValidate onSubmit={handleSubmit}>
        <AuthField
          autoComplete="username"
          error={fieldErrors.username}
          id="register-username"
          label="Username"
          onChange={(event) => updateField('username', event)}
          placeholder="Arcade name"
          value={values.username}
        />
        <AuthField
          autoComplete="email"
          error={fieldErrors.email}
          id="register-email"
          label="Email"
          onChange={(event) => updateField('email', event)}
          placeholder="you@example.com"
          type="email"
          value={values.email}
        />
        <AuthField
          autoComplete="new-password"
          error={fieldErrors.password}
          id="register-password"
          label="Password"
          onChange={(event) => updateField('password', event)}
          placeholder="At least 12 characters"
          type="password"
          value={values.password}
        />
        <AuthField
          autoComplete="new-password"
          error={fieldErrors.confirmPassword}
          id="register-confirm-password"
          label="Confirm password"
          onChange={(event) => updateField('confirmPassword', event)}
          placeholder="Enter your password again"
          type="password"
          value={values.confirmPassword}
        />
        <p className="text-xs leading-5 text-slate-500">
          Use 12 or more characters, at least three character types, and no
          more than 72 UTF-8 bytes.
        </p>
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
          {isSubmitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-400">
        Already have an account?{' '}
        <Link
          className="font-bold text-cyan-200 underline decoration-cyan-200/30 underline-offset-4 hover:text-white"
          to="/login"
        >
          Log in
        </Link>
      </p>
    </AuthLayout>
  )
}
