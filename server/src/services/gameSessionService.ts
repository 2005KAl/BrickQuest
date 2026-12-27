import { getDatabase } from '../config/database.js'
import { HttpError } from '../errors/HttpError.js'
import {
  createGameSession,
  findGameSession,
  finishActiveGameSession,
  listGameSessions,
  updateActiveGameSession,
} from '../models/GameSession.js'
import {
  getPlayerProgressRecord,
  updatePlayerProgressTotals,
} from '../models/PlayerProgress.js'
import { insertScoreForSession } from '../models/Score.js'

export type SessionStatus = 'completed' | 'game_over'

export interface SessionUpdate {
  score?: number
  movesPlayed?: number
  livesRemaining?: number
  maxComboMultiplier?: number
}

export interface SessionResult extends SessionUpdate {
  status: SessionStatus
  comboCount: number
  comboMultiplier: number
  score: number
  movesPlayed: number
  livesRemaining: number
  maxComboMultiplier: number
}

export function startGameSession(playerId: string, levelNumber: number) {
  return getDatabase()
    .transaction(() => {
      const progress = getPlayerProgressRecord(playerId)
      if (levelNumber > progress.highestUnlockedLevel) {
        throw new HttpError(403, 'That level is not unlocked.', 'LEVEL_LOCKED')
      }
      return createGameSession(playerId, levelNumber)
    })()
}

export function updateGameSession(
  playerId: string,
  sessionId: string,
  update: SessionUpdate,
) {
  return getDatabase()
    .transaction(() => {
      const session = updateActiveGameSession(playerId, sessionId, update)
      if (session?.status === 'active') {
        return session
      }
      if (!session) {
        throw new HttpError(
          404,
          'Game session was not found.',
          'SESSION_NOT_FOUND',
        )
      }
      throw new HttpError(
        409,
        'Game session is already finished.',
        'SESSION_FINISHED',
      )
    })()
}

export function finishGameSession(
  playerId: string,
  sessionId: string,
  result: SessionResult,
) {
  return getDatabase()
    .transaction(() => {
      const existing = findGameSession(playerId, sessionId)
      if (!existing) {
        throw new HttpError(
          404,
          'Game session was not found.',
          'SESSION_NOT_FOUND',
        )
      }

      const finishedSession =
        existing.status === 'active'
          ? finishActiveGameSession(playerId, sessionId, result)
          : existing
      if (!finishedSession) {
        throw new Error('SQLite failed to finish the active game session.')
      }

      const matchesResult =
        finishedSession.status === result.status &&
        finishedSession.score === result.score &&
        finishedSession.movesPlayed === result.movesPlayed &&
        finishedSession.livesRemaining === result.livesRemaining &&
        finishedSession.comboCount === result.comboCount &&
        finishedSession.comboMultiplier === result.comboMultiplier &&
        finishedSession.maxComboMultiplier === result.maxComboMultiplier
      if (!matchesResult) {
        throw new HttpError(
          409,
          'Game session is already finished with different results.',
          'SESSION_FINISHED',
        )
      }

      insertScoreForSession({
        playerId,
        sessionId,
        levelNumber: finishedSession.levelNumber,
        score: finishedSession.score,
        comboCount: finishedSession.comboCount,
        comboMultiplier: finishedSession.maxComboMultiplier,
      })
      recalculatePlayerProgress(playerId)
      return finishedSession
    })()
}

export function recalculatePlayerProgress(playerId: string) {
  const database = getDatabase()
  const totals = database
    .prepare(
      `SELECT COALESCE(SUM(score), 0) AS total_score,
              COUNT(*) AS total_games_played
       FROM game_sessions
       WHERE player_id = ? AND status IN ('completed', 'game_over')`,
    )
    .get(playerId) as { total_score: number; total_games_played: number }
  const completedRows = database
    .prepare(
      `SELECT DISTINCT level_number FROM game_sessions
       WHERE player_id = ? AND status = 'completed'
       ORDER BY level_number`,
    )
    .all(playerId) as Array<{ level_number: number }>
  const completedLevels = completedRows.map(({ level_number }) => level_number)
  const highestUnlockedLevel = Math.min(
    12,
    Math.max(1, ...completedLevels.map((level) => level + 1)),
  )

  return updatePlayerProgressTotals(playerId, {
    totalScore: totals.total_score,
    totalGamesPlayed: totals.total_games_played,
    completedLevels,
    highestUnlockedLevel,
  })
}

export function getGameSession(playerId: string, sessionId: string) {
  const session = findGameSession(playerId, sessionId)
  if (!session) {
    throw new HttpError(404, 'Game session was not found.', 'SESSION_NOT_FOUND')
  }
  return session
}

export function getGameSessions(playerId: string, limit: number) {
  return listGameSessions(playerId, limit)
}
