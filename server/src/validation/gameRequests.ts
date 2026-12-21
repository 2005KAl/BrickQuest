import { HttpError } from '../errors/HttpError.js'

export function requestBody(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new HttpError(400, 'A JSON object body is required.', 'INVALID_BODY')
  }
  return value as Record<string, unknown>
}

export function integerInRange(
  value: unknown,
  name: string,
  minimum: number,
  maximum: number,
): number {
  if (
    typeof value !== 'number' ||
    !Number.isInteger(value) ||
    value < minimum ||
    value > maximum
  ) {
    throw new HttpError(
      400,
      `${name} must be an integer between ${minimum} and ${maximum}.`,
      'INVALID_FIELD',
    )
  }
  return value
}

export function requiredText(
  value: unknown,
  name: string,
  maximumLength: number,
): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new HttpError(400, `${name} is required.`, 'INVALID_FIELD')
  }
  const text = value.trim()
  if (text.length > maximumLength) {
    throw new HttpError(
      400,
      `${name} must be at most ${maximumLength} characters.`,
      'INVALID_FIELD',
    )
  }
  return text
}

export function optionalInteger(
  body: Record<string, unknown>,
  name: string,
  minimum: number,
  maximum: number,
): number | undefined {
  if (body[name] === undefined) {
    return undefined
  }
  return integerInRange(body[name], name, minimum, maximum)
}

export function pathInteger(
  value: string | string[] | undefined,
  name: string,
  minimum: number,
  maximum: number,
): number {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    throw new HttpError(400, `${name} must be an integer.`, 'INVALID_FIELD')
  }
  return integerInRange(Number(value), name, minimum, maximum)
}
