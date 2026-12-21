import type { Request, Response } from 'express'
import { getPlayerIdentity } from '../middleware/playerIdentity.js'
import { getPlayerProgress } from '../services/playerProgressService.js'
import { findOrCreatePlayer, publicPlayer } from '../services/playerService.js'
import { requestBody, requiredText } from '../validation/gameRequests.js'

export async function getMyPlayer(
  request: Request,
  response: Response,
): Promise<void> {
  const player = await findOrCreatePlayer(getPlayerIdentity(request))
  const progress = await getPlayerProgress(player._id)
  response.status(200).json({
    player: publicPlayer(player),
    progress,
  })
}

export async function updateMyPlayer(
  request: Request,
  response: Response,
): Promise<void> {
  const body = requestBody(request.body)
  const playerName = requiredText(body.playerName, 'playerName', 60)
  const player = await findOrCreatePlayer({
    ...getPlayerIdentity(request),
    name: playerName,
  })
  response.status(200).json({ player: publicPlayer(player) })
}
