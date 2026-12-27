import type { NextFunction, Request, Response } from 'express'
import { config } from '../config/env.js'
import { HttpError } from '../errors/HttpError.js'

const safeMethods = new Set(['GET', 'HEAD', 'OPTIONS'])

export function requireTrustedOrigin(
  request: Request,
  _response: Response,
  next: NextFunction,
): void {
  if (safeMethods.has(request.method)) {
    next()
    return
  }

  if (request.get('origin') !== config.clientOrigin) {
    next(
      new HttpError(
        403,
        'Request origin is not allowed.',
        'ORIGIN_NOT_ALLOWED',
      ),
    )
    return
  }

  next()
}
