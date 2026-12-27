import { Router } from 'express'
import {
  listHighestScores,
  listGlobalLeaderboard,
  listLevelScores,
  listScores,
  saveScore,
} from '../controllers/scoreController.js'
import { asyncHandler } from '../middleware/asyncHandler.js'
import { requirePlayerIdentity } from '../middleware/playerIdentity.js'
import { requireDatabaseConnection } from '../middleware/requireDatabase.js'

export const scoreRoutes = Router()

scoreRoutes.use(requirePlayerIdentity, requireDatabaseConnection)
scoreRoutes.post('/', asyncHandler(saveScore))
scoreRoutes.get('/leaderboard', asyncHandler(listGlobalLeaderboard))
scoreRoutes.get('/highest', asyncHandler(listHighestScores))
scoreRoutes.get('/level/:levelNumber', asyncHandler(listLevelScores))
scoreRoutes.get('/', asyncHandler(listScores))
