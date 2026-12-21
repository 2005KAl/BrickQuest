import express from 'express'
import type { RequestHandler } from 'express'
import { healthRoutes } from './routes/healthRoutes.js'
import { gameSessionRoutes } from './routes/gameSessionRoutes.js'
import { playerProgressRoutes } from './routes/playerProgressRoutes.js'
import { playerRoutes } from './routes/playerRoutes.js'
import { scoreRoutes } from './routes/scoreRoutes.js'
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js'

export function createApp(playerIdentityMiddleware?: RequestHandler) {
  const application = express()

  application.use(express.json({ limit: '16kb' }))
  application.use('/api', healthRoutes)
  if (playerIdentityMiddleware) {
    application.use('/api', playerIdentityMiddleware)
  }
  application.use('/api/players', playerRoutes)
  application.use('/api/sessions', gameSessionRoutes)
  application.use('/api/scores', scoreRoutes)
  application.use('/api/progress', playerProgressRoutes)
  application.use(notFoundHandler)
  application.use(errorHandler)

  return application
}

export const app = createApp()
