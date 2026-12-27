import bcrypt from 'bcryptjs'
import type { Request, Response } from 'express'
import { config } from '../config/env.js'
import { HttpError } from '../errors/HttpError.js'
import { getPlayerIdentity } from '../middleware/playerIdentity.js'
import {
  createPlayer,
  findPlayerByEmail,
  findPlayerById,
  playerExists,
} from '../models/Player.js'
import { createPlayerToken } from '../services/authTokenService.js'
import { publicPlayer } from '../services/playerService.js'
import {
  parseLoginInput,
  parseRegistrationInput,
} from '../validation/authRequests.js'

const BCRYPT_ROUNDS = 12

const cookieOptions = {
  httpOnly: true,
  secure: config.nodeEnv === 'production',
  sameSite: 'lax' as const,
  path: '/api',
}

export async function register(
  request: Request,
  response: Response,
): Promise<void> {
  const input = parseRegistrationInput(request.body)
  if (playerExists(input.email, input.username)) {
    throw new HttpError(
      409,
      'An account with that email or username already exists.',
      'ACCOUNT_EXISTS',
    )
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS)
  const player = createPlayer({
    username: input.username,
    email: input.email,
    playerName: input.username,
    passwordHash,
  })

  response.status(201).json({ player: publicPlayer(player) })
}

export async function login(
  request: Request,
  response: Response,
): Promise<void> {
  const input = parseLoginInput(request.body)
  const player = findPlayerByEmail(input.email, true)

  if (
    !player?.passwordHash ||
    !(await bcrypt.compare(input.password, player.passwordHash))
  ) {
    throw new HttpError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS')
  }

  const token = await createPlayerToken(player.id)
  response.cookie(config.authCookieName, token, {
    ...cookieOptions,
    maxAge: config.jwtExpiresInSeconds * 1000,
  })
  response.status(200).json({ player: publicPlayer(player) })
}

export function logout(_request: Request, response: Response): void {
  response.clearCookie(config.authCookieName, cookieOptions)
  response.status(200).json({ loggedOut: true })
}

export async function getCurrentPlayer(
  request: Request,
  response: Response,
): Promise<void> {
  const identity = getPlayerIdentity(request)
  const player = findPlayerById(identity.subject)
  if (!player) {
    throw new HttpError(401, 'Authentication is required.', 'UNAUTHORIZED')
  }

  response.status(200).json({ player: publicPlayer(player) })
}
