import type { NextFunction, Request, Response } from 'express'
import { HttpError } from '../errors/HttpError.js'

export interface PlayerIdentity {
  subject: string
  email?: string
  name?: string
}

export function getPlayerIdentity(request: Request): PlayerIdentity {
  const identity = request.playerIdentity
  if (!identity?.subject.trim()) {
    throw new HttpError(401, 'Authentication is required.', 'UNAUTHORIZED')
  }
  return identity
}

declare global {
  namespace Express {
    interface Request {
      playerIdentity?: PlayerIdentity | null
    }
  }
}

export function requirePlayerIdentity(
  request: Request,
  _response: Response,
  next: NextFunction,
) {
  if (request.playerIdentity === undefined) {
    next(
      new HttpError(
        503,
        'Player authentication is not configured.',
        'AUTH_NOT_CONFIGURED',
      ),
    )
    return
  }

  if (!request.playerIdentity?.subject.trim()) {
    next(new HttpError(401, 'Authentication is required.', 'UNAUTHORIZED'))
    return
  }

  next()
}
