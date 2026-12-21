import type { Request, Response } from 'express'
import { HttpError } from '../errors/HttpError.js'
import { getPlayerIdentity } from '../middleware/playerIdentity.js'
import {
  finishGameSession,
  getGameSession,
  getGameSessions,
  startGameSession,
  updateGameSession,
  type SessionResult,
  type SessionUpdate,
} from '../services/gameSessionService.js'
import { findOrCreatePlayer } from '../services/playerService.js'
import {
  integerInRange,
  optionalInteger,
  requestBody,
} from '../validation/gameRequests.js'

function getSessionId(request: Request) {
  const sessionId = request.params.sessionId
  if (typeof sessionId !== 'string' || !/^[0-9a-f-]{36}$/i.test(sessionId)) {
    throw new HttpError(400, 'sessionId must be a UUID.', 'INVALID_FIELD')
  }
  return sessionId
}

function getLimit(value: unknown) {
  if (value === undefined) {
    return 20
  }
  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    throw new HttpError(400, 'limit must be an integer.', 'INVALID_FIELD')
  }
  return integerInRange(Number(value), 'limit', 1, 100)
}

export async function startSession(
  request: Request,
  response: Response,
): Promise<void> {
  const body = requestBody(request.body)
  const levelNumber = integerInRange(body.levelNumber, 'levelNumber', 1, 12)
  const player = await findOrCreatePlayer(getPlayerIdentity(request))
  const session = await startGameSession(player._id, levelNumber)
  response.status(201).json({ session })
}

export async function patchSession(
  request: Request,
  response: Response,
): Promise<void> {
  const body = requestBody(request.body)
  const update: SessionUpdate = {
    score: optionalInteger(body, 'score', 0, Number.MAX_SAFE_INTEGER),
    movesPlayed: optionalInteger(body, 'movesPlayed', 0, Number.MAX_SAFE_INTEGER),
    livesRemaining: optionalInteger(body, 'livesRemaining', 0, 100),
    maxComboMultiplier: optionalInteger(body, 'maxComboMultiplier', 1, 5),
  }
  if (Object.values(update).every((value) => value === undefined)) {
    throw new HttpError(400, 'At least one session field is required.', 'EMPTY_UPDATE')
  }
  const player = await findOrCreatePlayer(getPlayerIdentity(request))
  const session = await updateGameSession(
    player._id,
    getSessionId(request),
    update,
  )
  response.status(200).json({ session })
}

export async function completeSession(
  request: Request,
  response: Response,
): Promise<void> {
  const body = requestBody(request.body)
  if (body.status !== 'completed' && body.status !== 'game_over') {
    throw new HttpError(
      400,
      'status must be completed or game_over.',
      'INVALID_FIELD',
    )
  }
  const result: SessionResult = {
    status: body.status,
    score: integerInRange(body.score, 'score', 0, Number.MAX_SAFE_INTEGER),
    movesPlayed: integerInRange(
      body.movesPlayed,
      'movesPlayed',
      0,
      Number.MAX_SAFE_INTEGER,
    ),
    livesRemaining: integerInRange(body.livesRemaining, 'livesRemaining', 0, 100),
    comboCount: integerInRange(body.comboCount ?? 0, 'comboCount', 0, 100_000),
    comboMultiplier: integerInRange(
      body.comboMultiplier ?? 1,
      'comboMultiplier',
      1,
      5,
    ),
    maxComboMultiplier: integerInRange(
      body.maxComboMultiplier ?? body.comboMultiplier ?? 1,
      'maxComboMultiplier',
      1,
      5,
    ),
  }
  const player = await findOrCreatePlayer(getPlayerIdentity(request))
  const session = await finishGameSession(
    player._id,
    getSessionId(request),
    result,
  )
  response.status(200).json({ session })
}

export async function getSession(
  request: Request,
  response: Response,
): Promise<void> {
  const player = await findOrCreatePlayer(getPlayerIdentity(request))
  const session = await getGameSession(player._id, getSessionId(request))
  response.status(200).json({ session })
}

export async function listSessions(
  request: Request,
  response: Response,
): Promise<void> {
  const player = await findOrCreatePlayer(getPlayerIdentity(request))
  const sessions = await getGameSessions(
    player._id,
    getLimit(request.query.limit),
  )
  response.status(200).json({ sessions })
}
