import type { Request, Response } from 'express'
import { getPlayerIdentity } from '../middleware/playerIdentity.js'
import {
  getPlayerProgress,
  recordCompletedLevel,
} from '../services/playerProgressService.js'
import { findOrCreatePlayer } from '../services/playerService.js'
import { requestBody, requiredText } from '../validation/gameRequests.js'
import { pathInteger } from '../validation/gameRequests.js'

export async function getProgress(
  request: Request,
  response: Response,
): Promise<void> {
  const player = await findOrCreatePlayer(getPlayerIdentity(request))
  const progress = await getPlayerProgress(player._id)
  response.status(200).json({ progress })
}

export async function completeLevel(
  request: Request,
  response: Response,
): Promise<void> {
  const levelNumber = pathInteger(
    request.params.levelNumber,
    'levelNumber',
    1,
    12,
  )
  const body = requestBody(request.body)
  const sessionId = requiredText(body.sessionId, 'sessionId', 36)
  const player = await findOrCreatePlayer(getPlayerIdentity(request))
  const progress = await recordCompletedLevel(
    player._id,
    levelNumber,
    sessionId,
  )
  response.status(200).json({ progress })
}
