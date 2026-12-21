import type { NextFunction, Request, Response } from 'express'
import { getDatabaseStatus } from '../config/database.js'
import { HttpError } from '../errors/HttpError.js'

export function requireDatabaseConnection(
  _request: Request,
  _response: Response,
  next: NextFunction,
) {
  if (getDatabaseStatus() !== 'connected') {
    next(
      new HttpError(
        503,
        'Database persistence is temporarily unavailable.',
        'DATABASE_UNAVAILABLE',
      ),
    )
    return
  }
  next()
}
