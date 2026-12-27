import { randomBytes, randomUUID } from 'node:crypto'
import { getDatabase } from '../config/database.js'

export const GAME_SESSION_STATUSES = [
  'active',
  'completed',
  'game_over',
] as const

export type GameSessionStatus = (typeof GAME_SESSION_STATUSES)[number]

interface GameSessionRow {
  id: string
  session_id: string
  player_id: string
  level_number: number
  score: number
  moves_played: number
  lives_remaining: number
  combo_count: number
  combo_multiplier: number
  status: GameSessionStatus
  max_combo_multiplier: number
  started_at: string
  ended_at: string | null
  created_at: string
  updated_at: string
}

export interface GameSessionRecord {
  _id: string
  id: string
  __v: 0
  sessionId: string
  player: string
  levelNumber: number
  score: number
  movesPlayed: number
  livesRemaining: number
  comboCount: number
  comboMultiplier: number
  status: GameSessionStatus
  maxComboMultiplier: number
  startedAt: Date
  endedAt?: Date
  createdAt: Date
  updatedAt: Date
}

function mapSession(row: GameSessionRow | undefined): GameSessionRecord | null {
  if (!row) {
    return null
  }
  return {
    _id: row.id,
    id: row.id,
    __v: 0,
    sessionId: row.session_id,
    player: row.player_id,
    levelNumber: row.level_number,
    score: row.score,
    movesPlayed: row.moves_played,
    livesRemaining: row.lives_remaining,
    comboCount: row.combo_count,
    comboMultiplier: row.combo_multiplier,
    status: row.status,
    maxComboMultiplier: row.max_combo_multiplier,
    startedAt: new Date(row.started_at),
    ...(row.ended_at ? { endedAt: new Date(row.ended_at) } : {}),
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  }
}

const sessionSelect = `
  SELECT id, session_id, player_id, level_number, score, moves_played,
         lives_remaining, combo_count, combo_multiplier, status,
         max_combo_multiplier, started_at, ended_at, created_at, updated_at
  FROM game_sessions
`

export function createGameSession(
  playerId: string,
  levelNumber: number,
): GameSessionRecord {
  const id = randomBytes(12).toString('hex')
  const sessionId = randomUUID()
  const now = new Date().toISOString()
  getDatabase()
    .prepare(
      `INSERT INTO game_sessions
        (id, session_id, player_id, level_number, started_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(id, sessionId, playerId, levelNumber, now, now, now)
  const session = findGameSession(playerId, sessionId)
  if (!session) {
    throw new Error('SQLite game session insert did not return the new session.')
  }
  return session
}

export function findGameSession(
  playerId: string,
  sessionId: string,
): GameSessionRecord | null {
  const row = getDatabase()
    .prepare(`${sessionSelect} WHERE player_id = ? AND session_id = ?`)
    .get(playerId, sessionId) as GameSessionRow | undefined
  return mapSession(row)
}

export function updateActiveGameSession(
  playerId: string,
  sessionId: string,
  update: {
    score?: number
    movesPlayed?: number
    livesRemaining?: number
    maxComboMultiplier?: number
  },
): GameSessionRecord | null {
  const columns = {
    score: 'score',
    movesPlayed: 'moves_played',
    livesRemaining: 'lives_remaining',
    maxComboMultiplier: 'max_combo_multiplier',
  } as const
  const entries = Object.entries(update).filter(
    ([, value]) => value !== undefined,
  ) as Array<[keyof typeof columns, number]>
  const values: Array<string | number> = entries.map(([, value]) => value)
  const assignments = entries.map(([key]) => `${columns[key]} = ?`)
  const now = new Date().toISOString()
  assignments.push('updated_at = ?')
  values.push(now)

  getDatabase()
    .prepare(
      `UPDATE game_sessions SET ${assignments.join(', ')}
       WHERE player_id = ? AND session_id = ? AND status = 'active'`,
    )
    .run(...values, playerId, sessionId)
  return findGameSession(playerId, sessionId)
}

export function finishActiveGameSession(
  playerId: string,
  sessionId: string,
  result: {
    status: 'completed' | 'game_over'
    score: number
    movesPlayed: number
    livesRemaining: number
    comboCount: number
    comboMultiplier: number
    maxComboMultiplier: number
  },
): GameSessionRecord | null {
  const now = new Date().toISOString()
  getDatabase()
    .prepare(
      `UPDATE game_sessions
       SET status = ?, score = ?, moves_played = ?, lives_remaining = ?,
           combo_count = ?, combo_multiplier = ?, max_combo_multiplier = ?,
           ended_at = ?, updated_at = ?
       WHERE player_id = ? AND session_id = ? AND status = 'active'`,
    )
    .run(
      result.status,
      result.score,
      result.movesPlayed,
      result.livesRemaining,
      result.comboCount,
      result.comboMultiplier,
      result.maxComboMultiplier,
      now,
      now,
      playerId,
      sessionId,
    )
  return findGameSession(playerId, sessionId)
}

export function listGameSessions(
  playerId: string,
  limit: number,
): GameSessionRecord[] {
  const rows = getDatabase()
    .prepare(
      `${sessionSelect} WHERE player_id = ? ORDER BY started_at DESC LIMIT ?`,
    )
    .all(playerId, limit) as GameSessionRow[]
  return rows.map((row) => mapSession(row)!)
}
