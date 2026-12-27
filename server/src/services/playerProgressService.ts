import { getDatabase } from '../config/database.js'
import { HttpError } from '../errors/HttpError.js'
import { findGameSession } from '../models/GameSession.js'
import {
  addCompletedLevel,
  getPlayerProgressRecord,
} from '../models/PlayerProgress.js'

export function getPlayerProgress(playerId: string) {
  return getDatabase()
    .transaction(() => getPlayerProgressRecord(playerId))()
}

export function recordCompletedLevel(
  playerId: string,
  levelNumber: number,
  sessionId: string,
) {
  return getDatabase()
    .transaction(() => {
      const session = findGameSession(playerId, sessionId)
      if (!session || session.levelNumber !== levelNumber) {
        throw new HttpError(
          409,
          'A completed session for this level is required.',
          'LEVEL_NOT_COMPLETED',
        )
      }
      if (session.status !== 'completed') {
        throw new HttpError(
          409,
          'A completed session for this level is required.',
          'LEVEL_NOT_COMPLETED',
        )
      }
      return addCompletedLevel(playerId, levelNumber)
    })()
}
