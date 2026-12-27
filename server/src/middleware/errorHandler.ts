import type { ErrorRequestHandler, RequestHandler } from 'express'
import { HttpError } from '../errors/HttpError.js'

export const notFoundHandler: RequestHandler = (_request, _response, next) => {
  next(new HttpError(404, 'API endpoint was not found.', 'NOT_FOUND'))
}

export const errorHandler: ErrorRequestHandler = (
  error: unknown,
  request,
  response,
  _next,
) => {
  let statusCode = 500
  let code = 'INTERNAL_ERROR'
  let message = 'An unexpected server error occurred.'

  if (error instanceof HttpError) {
    statusCode = error.statusCode
    code = error.code
    message = error.message
  } else if (typeof error === 'object' && error !== null && 'code' in error) {
    const errorCode = error.code
    if (
      typeof errorCode === 'string' &&
      (errorCode === 'SQLITE_CONSTRAINT_UNIQUE' ||
        errorCode === 'SQLITE_CONSTRAINT_PRIMARYKEY')
    ) {
      statusCode = 409
      code = 'DUPLICATE_RECORD'
      message = 'A record with the same unique value already exists.'
    } else if (
      typeof errorCode === 'string' &&
      errorCode.startsWith('SQLITE_CONSTRAINT_')
    ) {
      statusCode = 400
      code = 'VALIDATION_ERROR'
      message = 'Request data failed validation.'
    } else if (
      typeof errorCode === 'string' &&
      ['SQLITE_BUSY', 'SQLITE_LOCKED', 'SQLITE_CANTOPEN', 'SQLITE_IOERR'].includes(
        errorCode,
      )
    ) {
      statusCode = 503
      code = 'DATABASE_UNAVAILABLE'
      message = 'Database is temporarily unavailable.'
    }
  } else if (
    typeof error === 'object' &&
    error !== null &&
    'type' in error &&
    error.type === 'entity.parse.failed'
  ) {
    statusCode = 400
    code = 'INVALID_JSON'
    message = 'Request body must contain valid JSON.'
  }

  if (statusCode >= 500) {
    console.error(`API request failed: ${request.method} ${request.path}`)
  }
  response.status(statusCode).json({ error: { code, message } })
}
