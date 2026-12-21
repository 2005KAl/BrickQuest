import { Router } from 'express'
import {
  completeSession,
  getSession,
  listSessions,
  patchSession,
  startSession,
} from '../controllers/gameSessionController.js'
import { asyncHandler } from '../middleware/asyncHandler.js'
import { requirePlayerIdentity } from '../middleware/playerIdentity.js'
import { requireDatabaseConnection } from '../middleware/requireDatabase.js'

export const gameSessionRoutes = Router()

gameSessionRoutes.use(requirePlayerIdentity, requireDatabaseConnection)
gameSessionRoutes.post('/', asyncHandler(startSession))
gameSessionRoutes.get('/', asyncHandler(listSessions))
gameSessionRoutes.get('/:sessionId', asyncHandler(getSession))
gameSessionRoutes.patch('/:sessionId', asyncHandler(patchSession))
gameSessionRoutes.post('/:sessionId/complete', asyncHandler(completeSession))
