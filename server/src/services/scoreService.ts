import { getDatabase } from '../config/database.js'
import { HttpError } from '../errors/HttpError.js'
import { findGameSession } from '../models/GameSession.js'
import {
  insertScoreForSession,
  listGlobalLeaderboard,
  listHighestPlayerScores,
  listPlayerScores,
} from '../models/Score.js'

export function saveFinishedSessionScore(
  playerId: string,
  sessionId: string,
) {
  return getDatabase()
    .transaction(() => {
      const session = findGameSession(playerId, sessionId)
      if (!session) {
        throw new HttpError(
          404,
          'Game session was not found.',
          'SESSION_NOT_FOUND',
        )
      }
      if (session.status === 'active') {
        throw new HttpError(
          409,
          'A score can only be saved for a finished session.',
          'SESSION_ACTIVE',
        )
      }

      return insertScoreForSession({
        playerId,
        sessionId,
        levelNumber: session.levelNumber,
        score: session.score,
        comboCount: session.comboCount,
        comboMultiplier: session.maxComboMultiplier,
      })
    })()
}

export function getPlayerScores(
  playerId: string,
  limit: number,
  levelNumber?: number,
) {
  return listPlayerScores(playerId, limit, levelNumber)
}

export function getHighestScores(
  playerId: string,
  limit: number,
  levelNumber?: number,
) {
  return listHighestPlayerScores(playerId, limit, levelNumber)
}

export function getGlobalLeaderboard(limit: number, levelNumber?: number) {
  return listGlobalLeaderboard(limit, levelNumber)
}
