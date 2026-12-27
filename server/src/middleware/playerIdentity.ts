import type { NextFunction, Request, Response } from 'express'
import { HttpError } from '../errors/HttpError.js'
import { findPlayerById } from '../models/Player.js'
import { verifyPlayerToken } from '../services/authTokenService.js'
import { config } from '../config/env.js'

export interface PlayerIdentity {
  subject: string
  email?: string
  name?: string
}

function isPlayerIdentity(value: unknown): value is PlayerIdentity {
  if (typeof value !== 'object' || value === null || !('subject' in value)) {
    return false
  }

  return (
    typeof value.subject === 'string' &&
    value.subject.trim().length > 0 &&
    (!('email' in value) || typeof value.email === 'string') &&
    (!('name' in value) || typeof value.name === 'string')
  )
}

export function getPlayerIdentity(request: Request): PlayerIdentity {
  const identity = request.playerIdentity
  if (!isPlayerIdentity(identity)) {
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

  if (!isPlayerIdentity(request.playerIdentity)) {
    next(new HttpError(401, 'Authentication is required.', 'UNAUTHORIZED'))
    return
  }

  next()
}

function getCookie(request: Request, name: string): string | undefined {
  const cookieHeader = request.headers.cookie
  if (!cookieHeader) {
    return undefined
  }

  for (const cookie of cookieHeader.split(';')) {
    const separator = cookie.indexOf('=')
    if (separator < 0 || cookie.slice(0, separator).trim() !== name) {
      continue
    }
    return cookie.slice(separator + 1).trim()
  }

  return undefined
}

export function createPlayerIdentityMiddleware(): (
  request: Request,
  response: Response,
  next: NextFunction,
) => Promise<void> {
  return async (request, _response, next) => {
    const token = getCookie(request, config.authCookieName)
    if (!token) {
      next(new HttpError(401, 'Authentication is required.', 'UNAUTHORIZED'))
      return
    }

    let subject: string
    try {
      subject = await verifyPlayerToken(token)
    } catch {
      next(new HttpError(401, 'Authentication is required.', 'UNAUTHORIZED'))
      return
    }

    const player = findPlayerById(subject)
    if (!player) {
      next(new HttpError(401, 'Authentication is required.', 'UNAUTHORIZED'))
      return
    }

    request.playerIdentity = {
      subject: player.id,
      ...(player.email ? { email: player.email } : {}),
      name: player.playerName,
    }
    next()
  }
}
