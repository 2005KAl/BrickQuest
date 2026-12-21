import { Types } from 'mongoose'
import { HttpError } from '../errors/HttpError.js'
import { GameSession } from '../models/GameSession.js'
import { PlayerProgress } from '../models/PlayerProgress.js'
import { Score } from '../models/Score.js'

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

export async function startGameSession(
  playerId: Types.ObjectId,
  levelNumber: number,
) {
  const progress = await PlayerProgress.findOne({ player: playerId })
    .select('highestUnlockedLevel')
    .lean()
  const highestUnlockedLevel = progress?.highestUnlockedLevel ?? 1

  if (levelNumber > highestUnlockedLevel) {
    throw new HttpError(403, 'That level is not unlocked.', 'LEVEL_LOCKED')
  }

  return GameSession.create({ player: playerId, levelNumber })
}

export async function updateGameSession(
  playerId: Types.ObjectId,
  sessionId: string,
  update: SessionUpdate,
) {
  const session = await GameSession.findOneAndUpdate(
    { player: playerId, sessionId, status: 'active' },
    { $set: update },
    { new: true, runValidators: true },
  )

  if (session) {
    return session
  }

  const existing = await GameSession.exists({ player: playerId, sessionId })
  if (!existing) {
    throw new HttpError(404, 'Game session was not found.', 'SESSION_NOT_FOUND')
  }
  throw new HttpError(409, 'Game session is already finished.', 'SESSION_FINISHED')
}

export async function finishGameSession(
  playerId: Types.ObjectId,
  sessionId: string,
  result: SessionResult,
) {
  const existing = await GameSession.findOne({ player: playerId, sessionId })
  if (!existing) {
    throw new HttpError(404, 'Game session was not found.', 'SESSION_NOT_FOUND')
  }

  let finishedSession = existing
  if (existing.status === 'active') {
    const updated = await GameSession.findOneAndUpdate(
      { player: playerId, sessionId, status: 'active' },
      {
        $set: {
          ...result,
          endedAt: new Date(),
        },
      },
      { new: true, runValidators: true },
    )
    finishedSession =
      updated ??
      (await GameSession.findOne({ player: playerId, sessionId })) ??
      existing
  }

  const alreadyFinishedWithSameResult =
    finishedSession.status === result.status &&
    finishedSession.score === result.score &&
    finishedSession.movesPlayed === result.movesPlayed &&
    finishedSession.livesRemaining === result.livesRemaining &&
    finishedSession.comboCount === result.comboCount &&
    finishedSession.comboMultiplier === result.comboMultiplier &&
    finishedSession.maxComboMultiplier === result.maxComboMultiplier
  if (!alreadyFinishedWithSameResult) {
    throw new HttpError(
      409,
      'Game session is already finished with different results.',
      'SESSION_FINISHED',
    )
  }

  await Score.findOneAndUpdate(
    { sessionId },
    {
      $setOnInsert: {
        player: playerId,
        sessionId,
        levelNumber: finishedSession.levelNumber,
        score: finishedSession.score,
        comboCount: finishedSession.comboCount,
        comboMultiplier: finishedSession.maxComboMultiplier,
      },
    },
    { new: true, upsert: true, runValidators: true },
  )
  await recalculatePlayerProgress(playerId)

  return finishedSession
}

export async function recalculatePlayerProgress(playerId: Types.ObjectId) {
  const [totals] = await GameSession.aggregate<{
    totalScore: number
    totalGamesPlayed: number
    completedLevels: number[]
  }>([
    {
      $match: {
        player: playerId,
        status: { $in: ['completed', 'game_over'] },
      },
    },
    {
      $group: {
        _id: null,
        totalScore: { $sum: '$score' },
        totalGamesPlayed: { $sum: 1 },
        completedLevels: {
          $addToSet: {
            $cond: [
              { $eq: ['$status', 'completed'] },
              '$levelNumber',
              null,
            ],
          },
        },
      },
    },
  ])
    .exec()

  const completedLevels =
    totals?.completedLevels.filter((level): level is number => level !== null) ??
    []
  const highestUnlockedLevel = Math.min(
    12,
    Math.max(1, ...completedLevels.map((level) => level + 1)),
  )

  return PlayerProgress.findOneAndUpdate(
    { player: playerId },
    {
      $set: {
        totalScore: totals?.totalScore ?? 0,
        totalGamesPlayed: totals?.totalGamesPlayed ?? 0,
        completedLevels,
        highestUnlockedLevel,
      },
      $setOnInsert: { player: playerId },
    },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
  )
}

export async function getGameSession(
  playerId: Types.ObjectId,
  sessionId: string,
) {
  const session = await GameSession.findOne({ player: playerId, sessionId })
  if (!session) {
    throw new HttpError(404, 'Game session was not found.', 'SESSION_NOT_FOUND')
  }
  return session
}

export function getGameSessions(playerId: Types.ObjectId, limit: number) {
  return GameSession.find({ player: playerId })
    .sort({ startedAt: -1 })
    .limit(limit)
}
