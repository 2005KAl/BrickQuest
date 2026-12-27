import type { PlayerIdentity } from '../middleware/playerIdentity.js'
import { HttpError } from '../errors/HttpError.js'
import {
  findOrCreateExternalPlayer,
  findPlayerById,
  updatePlayerName,
  type PlayerRecord,
} from '../models/Player.js'

export async function findOrCreatePlayer(
  identity: PlayerIdentity,
): Promise<PlayerRecord> {
  const externalAuthId = identity.subject.trim()
  if (!externalAuthId) {
    throw new HttpError(401, 'Authentication is required.', 'UNAUTHORIZED')
  }

  if (/^[a-f\d]{24}$/i.test(externalAuthId)) {
    const account = findPlayerById(externalAuthId)
    if (account) {
      if (identity.name && account.playerName !== identity.name.trim()) {
        const updated = updatePlayerName(account.id, identity.name.trim())
        if (!updated) {
          throw new Error('SQLite player update did not return the player.')
        }
        return updated
      }
      return account
    }
  }

  return findOrCreateExternalPlayer({
    externalAuthId,
    ...(identity.email ? { email: identity.email.trim().toLowerCase() } : {}),
    ...(identity.name ? { playerName: identity.name.trim() } : {}),
  })
}

export function publicPlayer(player: {
  id: string
  playerName: string
  username?: string
  email?: string
  createdAt: Date
  updatedAt: Date
}) {
  return {
    id: player.id,
    playerName: player.playerName,
    ...(player.username ? { username: player.username } : {}),
    ...(player.email ? { email: player.email } : {}),
    createdAt: player.createdAt,
    updatedAt: player.updatedAt,
  }
}
