import type { Request, Response } from 'express'
import { getPlayerIdentity } from '../middleware/playerIdentity.js'
import {
  getGlobalLeaderboard,
  getHighestScores,
  getPlayerScores,
  saveFinishedSessionScore,
} from '../services/scoreService.js'
import { findOrCreatePlayer } from '../services/playerService.js'
import { HttpError } from '../errors/HttpError.js'
import {
  integerInRange,
  pathInteger,
  requestBody,
  requiredText,
} from '../validation/gameRequests.js'

function getLimit(value: unknown) {
  if (value === undefined) {
    return 20
  }
  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    throw new HttpError(400, 'limit must be an integer.', 'INVALID_FIELD')
  }
  return integerInRange(Number(value), 'limit', 1, 100)
}

function getOptionalLevel(value: unknown) {
  if (value === undefined) {
    return undefined
  }
  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    throw new HttpError(
      400,
      'levelNumber must be an integer.',
      'INVALID_FIELD',
    )
  }
  return integerInRange(Number(value), 'levelNumber', 1, 12)
}

export async function saveScore(
  request: Request,
  response: Response,
): Promise<void> {
  const body = requestBody(request.body)
  const sessionId = requiredText(body.sessionId, 'sessionId', 36)
  const player = await findOrCreatePlayer(getPlayerIdentity(request))
  const score = await saveFinishedSessionScore(player._id, sessionId)
  response.status(200).json({ score })
}

export async function listScores(
  request: Request,
  response: Response,
): Promise<void> {
  const player = await findOrCreatePlayer(getPlayerIdentity(request))
  const scores = await getPlayerScores(
    player._id,
    getLimit(request.query.limit),
    getOptionalLevel(request.query.levelNumber),
  )
  response.status(200).json({ scores })
}

export async function listHighestScores(
  request: Request,
  response: Response,
): Promise<void> {
  const player = await findOrCreatePlayer(getPlayerIdentity(request))
  const scores = await getHighestScores(
    player._id,
    getLimit(request.query.limit),
    getOptionalLevel(request.query.levelNumber),
  )
  response.status(200).json({ scores })
}

export async function listLevelScores(
  request: Request,
  response: Response,
): Promise<void> {
  const level = pathInteger(
    request.params.levelNumber,
    'levelNumber',
    1,
    12,
  )
  const player = await findOrCreatePlayer(getPlayerIdentity(request))
  const scores = await getPlayerScores(
    player._id,
    getLimit(request.query.limit),
    level,
  )
  response.status(200).json({ scores })
}

export async function listGlobalLeaderboard(
  request: Request,
  response: Response,
): Promise<void> {
  const scores = getGlobalLeaderboard(
    getLimit(request.query.limit),
    getOptionalLevel(request.query.levelNumber),
  )
  response.status(200).json({ leaderboard: scores })
}
