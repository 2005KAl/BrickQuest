import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import type { RequestHandler } from 'express'
import {
  getCurrentPlayer,
  login,
  logout,
  register,
} from '../controllers/authController.js'
import { asyncHandler } from '../middleware/asyncHandler.js'
import { requirePlayerIdentity } from '../middleware/playerIdentity.js'
import { requireDatabaseConnection } from '../middleware/requireDatabase.js'

const createAuthRateLimiter = (limit: number) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_request, response) => {
      response.status(429).json({
        error: {
          code: 'RATE_LIMITED',
          message: 'Too many authentication attempts. Try again later.',
        },
      })
    },
  })

export function createAuthRoutes(
  identityMiddleware: RequestHandler,
): Router {
  const router = Router()
  const registerLimiter = createAuthRateLimiter(10)
  const loginLimiter = createAuthRateLimiter(10)

  router.post(
    '/register',
    registerLimiter,
    requireDatabaseConnection,
    asyncHandler(register),
  )
  router.post(
    '/login',
    loginLimiter,
    requireDatabaseConnection,
    asyncHandler(login),
  )
  router.post('/logout', logout)
  router.get(
    '/me',
    identityMiddleware,
    requirePlayerIdentity,
    asyncHandler(getCurrentPlayer),
  )

  return router
}
