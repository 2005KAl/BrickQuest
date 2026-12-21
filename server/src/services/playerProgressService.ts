import { Types } from 'mongoose'
import { HttpError } from '../errors/HttpError.js'
import { GameSession } from '../models/GameSession.js'
import { PlayerProgress } from '../models/PlayerProgress.js'

export function getPlayerProgress(playerId: Types.ObjectId) {
  return PlayerProgress.findOneAndUpdate(
    { player: playerId },
    { $setOnInsert: { player: playerId } },
    { new: true, upsert: true, setDefaultsOnInsert: true },
  )
}

export async function recordCompletedLevel(
  playerId: Types.ObjectId,
  levelNumber: number,
  sessionId: string,
) {
  const session = await GameSession.findOne({
    player: playerId,
    sessionId,
    levelNumber,
  })
  if (!session || session.status !== 'completed') {
    throw new HttpError(
      409,
      'A completed session for this level is required.',
      'LEVEL_NOT_COMPLETED',
    )
  }

  return PlayerProgress.findOneAndUpdate(
    { player: playerId },
    {
      $setOnInsert: { player: playerId },
      $addToSet: { completedLevels: levelNumber },
      $max: { highestUnlockedLevel: Math.min(12, levelNumber + 1) },
    },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
  )
}
