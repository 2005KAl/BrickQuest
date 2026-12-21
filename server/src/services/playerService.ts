import { Player } from '../models/Player.js'
import type { PlayerIdentity } from '../middleware/playerIdentity.js'
import { HttpError } from '../errors/HttpError.js'

export async function findOrCreatePlayer(identity: PlayerIdentity) {
  const externalAuthId = identity.subject.trim()
  if (!externalAuthId) {
    throw new HttpError(401, 'Authentication is required.', 'UNAUTHORIZED')
  }

  const values = {
    ...(identity.email ? { email: identity.email.trim().toLowerCase() } : {}),
    ...(identity.name ? { playerName: identity.name.trim() } : {}),
  }
  const setOnInsert: { externalAuthId: string; playerName?: string } = {
    externalAuthId,
  }
  if (!identity.name) {
    setOnInsert.playerName = 'Player'
  }

  const player = await Player.findOneAndUpdate(
    { externalAuthId },
    {
      $set: values,
      $setOnInsert: setOnInsert,
    },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
  )

  return player
}

export function publicPlayer(player: {
  id: string
  playerName: string
  createdAt: Date
  updatedAt: Date
}) {
  return {
    id: player.id,
    playerName: player.playerName,
    createdAt: player.createdAt,
    updatedAt: player.updatedAt,
  }
}
