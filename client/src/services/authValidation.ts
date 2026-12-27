import { ApiClientError } from './api/client'

export interface RegistrationFormValues {
  username: string
  email: string
  password: string
  confirmPassword: string
}

export type RegistrationFieldErrors = Partial<
  Record<keyof RegistrationFormValues, string>
>

export function isValidEmail(email: string): boolean {
  const normalizedEmail = email.trim()
  return (
    normalizedEmail.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
  )
}

export function getPasswordValidationError(password: string): string | null {
  const characterTypes = [
    /[a-z]/.test(password),
    /[A-Z]/.test(password),
    /\d/.test(password),
    /[^a-zA-Z\d]/.test(password),
  ].filter(Boolean).length

  if (new TextEncoder().encode(password).length > 72) {
    return 'Password must be no more than 72 UTF-8 bytes.'
  }
  if ([...password].length < 12 || characterTypes < 3) {
    return 'Use at least 12 characters and at least three character types.'
  }
  return null
}

export function validateRegistration(
  values: RegistrationFormValues,
): RegistrationFieldErrors {
  const errors: RegistrationFieldErrors = {}
  const username = values.username.trim()

  if (!username) {
    errors.username = 'Enter a username.'
  } else if (!/^[a-zA-Z0-9_]{3,30}$/.test(username)) {
    errors.username = 'Use 3–30 letters, numbers, or underscores.'
  }

  if (!values.email.trim()) {
    errors.email = 'Enter your email address.'
  } else if (!isValidEmail(values.email)) {
    errors.email = 'Enter a valid email address.'
  }

  if (!values.password) {
    errors.password = 'Enter a password.'
  } else {
    const passwordError = getPasswordValidationError(values.password)
    if (passwordError) {
      errors.password = passwordError
    }
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = 'Confirm your password.'
  } else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = 'Passwords do not match.'
  }

  return errors
}

export function getAuthFailureMessage(error: unknown): string {
  if (!(error instanceof ApiClientError)) {
    return 'Unable to reach the server. Check your connection and try again.'
  }

  switch (error.code) {
    case 'ACCOUNT_EXISTS':
      return 'That email or username is already registered. Try signing in or choose another.'
    case 'INVALID_CREDENTIALS':
      return 'Email or password is incorrect.'
    case 'RATE_LIMITED':
      return 'Too many attempts. Wait a little and try again.'
    case 'ORIGIN_NOT_ALLOWED':
      return 'This request came from an untrusted site. Reload the app and try again.'
    default:
      return error.message
  }
}
