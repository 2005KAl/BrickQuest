import { HttpError } from '../errors/HttpError.js'
import { requestBody, requiredText } from './gameRequests.js'

export interface RegistrationInput {
  username: string
  email: string
  password: string
}

export interface LoginInput {
  email: string
  password: string
}

function parseEmail(value: unknown): string {
  const email = requiredText(value, 'email', 254).toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpError(400, 'email must be a valid email address.', 'INVALID_FIELD')
  }
  return email
}

function parsePassword(value: unknown, registration: boolean): string {
  if (
    typeof value !== 'string' ||
    value.trim().length === 0 ||
    Buffer.byteLength(value, 'utf8') > 72
  ) {
    throw new HttpError(
      400,
      'password must contain between 1 and 72 UTF-8 bytes.',
      'INVALID_FIELD',
    )
  }

  if (registration) {
    const characterTypes = [
      /[a-z]/.test(value),
      /[A-Z]/.test(value),
      /\d/.test(value),
      /[^a-zA-Z\d]/.test(value),
    ].filter(Boolean).length
    if ([...value].length < 12 || characterTypes < 3) {
      throw new HttpError(
        400,
        'password must be at least 12 characters and use at least three character types.',
        'WEAK_PASSWORD',
      )
    }
  }

  return value
}

export function parseRegistrationInput(value: unknown): RegistrationInput {
  const body = requestBody(value)
  const username = requiredText(body.username, 'username', 30)
  if (!/^[a-zA-Z0-9_]{3,30}$/.test(username)) {
    throw new HttpError(
      400,
      'username must be 3 to 30 letters, numbers, or underscores.',
      'INVALID_FIELD',
    )
  }

  return {
    username: username.toLowerCase(),
    email: parseEmail(body.email),
    password: parsePassword(body.password, true),
  }
}

export function parseLoginInput(value: unknown): LoginInput {
  const body = requestBody(value)
  return {
    email: parseEmail(body.email),
    password: parsePassword(body.password, false),
  }
}
