import { Types } from 'mongoose'
import { HttpError } from '../errors/HttpError.js'
import { GameSession } from '../models/GameSession.js'
import { Score } from '../models/Score.js'

export async function saveFinishedSessionScore(
  playerId: Types.ObjectId,
  sessionId: string,
) {
  const session = await GameSession.findOne({ player: playerId, sessionId })
  if (!session) {
    throw new HttpError(404, 'Game session was not found.', 'SESSION_NOT_FOUND')
  }
  if (session.status === 'active') {
    throw new HttpError(
      409,
      'A score can only be saved for a finished session.',
      'SESSION_ACTIVE',
    )
  }

  return Score.findOneAndUpdate(
    { sessionId },
    {
      $setOnInsert: {
        player: playerId,
        sessionId,
        levelNumber: session.levelNumber,
        score: session.score,
        comboCount: session.comboCount,
        comboMultiplier: session.maxComboMultiplier,
      },
    },
    { new: true, upsert: true, runValidators: true },
  )
}

export function getPlayerScores(
  playerId: Types.ObjectId,
  limit: number,
  levelNumber?: number,
) {
  return Score.find({
    player: playerId,
    ...(levelNumber === undefined ? {} : { levelNumber }),
  })
    .sort({ achievedAt: -1 })
    .limit(limit)
}

export function getHighestScores(
  playerId: Types.ObjectId,
  limit: number,
  levelNumber?: number,
) {
  return Score.find({
    player: playerId,
    ...(levelNumber === undefined ? {} : { levelNumber }),
  })
    .sort({ score: -1, achievedAt: -1 })
    .limit(limit)
}
