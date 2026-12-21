import { Router } from 'express'
import { getMyPlayer, updateMyPlayer } from '../controllers/playerController.js'
import { asyncHandler } from '../middleware/asyncHandler.js'
import { requirePlayerIdentity } from '../middleware/playerIdentity.js'
import { requireDatabaseConnection } from '../middleware/requireDatabase.js'

export const playerRoutes = Router()

playerRoutes.use(requirePlayerIdentity, requireDatabaseConnection)
playerRoutes.get('/me', asyncHandler(getMyPlayer))
playerRoutes.put('/me', asyncHandler(updateMyPlayer))
