import express from 'express'
import cors from 'cors'
import type { RequestHandler } from 'express'
import { config } from './config/env.js'
import { createPlayerIdentityMiddleware } from './middleware/playerIdentity.js'
import { requireTrustedOrigin } from './middleware/requireTrustedOrigin.js'
import { createAuthRoutes } from './routes/authRoutes.js'
import { healthRoutes } from './routes/healthRoutes.js'
import { gameSessionRoutes } from './routes/gameSessionRoutes.js'
import { playerProgressRoutes } from './routes/playerProgressRoutes.js'
import { playerRoutes } from './routes/playerRoutes.js'
import { scoreRoutes } from './routes/scoreRoutes.js'
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js'

export function createApp(playerIdentityMiddleware?: RequestHandler) {
  const application = express()
  const identityMiddleware =
    playerIdentityMiddleware ?? createPlayerIdentityMiddleware()

  application.use(
    cors({
      origin: config.clientOrigin,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    }),
  )
  application.use(requireTrustedOrigin)
  application.use(express.json({ limit: '16kb' }))
  application.use('/api', healthRoutes)
  application.use('/api/auth', createAuthRoutes(identityMiddleware))
  application.use('/api/players', identityMiddleware, playerRoutes)
  application.use('/api/sessions', identityMiddleware, gameSessionRoutes)
  application.use('/api/scores', identityMiddleware, scoreRoutes)
  application.use('/api/progress', identityMiddleware, playerProgressRoutes)
  application.use(notFoundHandler)
  application.use(errorHandler)

  return application
}

export const app = createApp()
