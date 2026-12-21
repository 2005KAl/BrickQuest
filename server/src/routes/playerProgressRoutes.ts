import { Router } from 'express'
import {
  completeLevel,
  getProgress,
} from '../controllers/playerProgressController.js'
import { asyncHandler } from '../middleware/asyncHandler.js'
import { requirePlayerIdentity } from '../middleware/playerIdentity.js'
import { requireDatabaseConnection } from '../middleware/requireDatabase.js'

export const playerProgressRoutes = Router()

playerProgressRoutes.use(requirePlayerIdentity, requireDatabaseConnection)
playerProgressRoutes.get('/me', asyncHandler(getProgress))
playerProgressRoutes.post(
  '/levels/:levelNumber/complete',
  asyncHandler(completeLevel),
)
