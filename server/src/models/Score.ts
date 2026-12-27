import { randomBytes } from 'node:crypto'
import { getDatabase } from '../config/database.js'

interface ScoreRow {
  id: string
  player_id: string
  session_id: string
  level_number: number
  score: number
  combo_count: number
  combo_multiplier: number
  achieved_at: string
  created_at: string
  updated_at: string
  player_name?: string
}

export interface ScoreRecord {
  _id: string
  id: string
  __v: 0
  player: string
  sessionId: string
  levelNumber: number
  score: number
  comboCount: number
  comboMultiplier: number
  achievedAt: Date
  createdAt: Date
  updatedAt: Date
  playerName?: string
}

function mapScore(row: ScoreRow): ScoreRecord {
  return {
    _id: row.id,
    id: row.id,
    __v: 0,
    player: row.player_id,
    sessionId: row.session_id,
    levelNumber: row.level_number,
    score: row.score,
    comboCount: row.combo_count,
    comboMultiplier: row.combo_multiplier,
    achievedAt: new Date(row.achieved_at),
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
    ...(row.player_name ? { playerName: row.player_name } : {}),
  }
}

const scoreSelect = `
  SELECT id, player_id, session_id, level_number, score, combo_count,
         combo_multiplier, achieved_at, created_at, updated_at
  FROM scores
`

export function insertScoreForSession(input: {
  playerId: string
  sessionId: string
  levelNumber: number
  score: number
  comboCount: number
  comboMultiplier: number
}): ScoreRecord {
  const now = new Date().toISOString()
  getDatabase()
    .prepare(
      `INSERT INTO scores
        (id, player_id, session_id, level_number, score, combo_count,
         combo_multiplier, achieved_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(session_id) DO NOTHING`,
    )
    .run(
      randomBytes(12).toString('hex'),
      input.playerId,
      input.sessionId,
      input.levelNumber,
      input.score,
      input.comboCount,
      input.comboMultiplier,
      now,
      now,
      now,
    )
  const row = getDatabase()
    .prepare(`${scoreSelect} WHERE session_id = ?`)
    .get(input.sessionId) as ScoreRow | undefined
  if (!row) {
    throw new Error('SQLite score insert did not return the saved score.')
  }
  return mapScore(row)
}

export function findScoreBySessionId(sessionId: string): ScoreRecord | null {
  const row = getDatabase()
    .prepare(`${scoreSelect} WHERE session_id = ?`)
    .get(sessionId) as ScoreRow | undefined
  return row ? mapScore(row) : null
}

export function listPlayerScores(
  playerId: string,
  limit: number,
  levelNumber?: number,
): ScoreRecord[] {
  const rows = getDatabase()
    .prepare(
      `${scoreSelect}
       WHERE player_id = ? AND (? IS NULL OR level_number = ?)
       ORDER BY achieved_at DESC LIMIT ?`,
    )
    .all(playerId, levelNumber ?? null, levelNumber ?? null, limit) as ScoreRow[]
  return rows.map(mapScore)
}

export function listHighestPlayerScores(
  playerId: string,
  limit: number,
  levelNumber?: number,
): ScoreRecord[] {
  const rows = getDatabase()
    .prepare(
      `${scoreSelect}
       WHERE player_id = ? AND (? IS NULL OR level_number = ?)
       ORDER BY score DESC, achieved_at DESC LIMIT ?`,
    )
    .all(playerId, levelNumber ?? null, levelNumber ?? null, limit) as ScoreRow[]
  return rows.map(mapScore)
}

export function listGlobalLeaderboard(
  limit: number,
  levelNumber?: number,
): ScoreRecord[] {
  const rows = getDatabase()
    .prepare(
      `SELECT scores.id, scores.player_id, scores.session_id, scores.level_number,
              scores.score, scores.combo_count, scores.combo_multiplier,
              scores.achieved_at, scores.created_at, scores.updated_at,
              players.player_name
       FROM scores
       JOIN players ON players.id = scores.player_id
       WHERE (? IS NULL OR scores.level_number = ?)
       ORDER BY scores.score DESC, scores.achieved_at ASC, players.player_name COLLATE NOCASE ASC
       LIMIT ?`,
    )
    .all(levelNumber ?? null, levelNumber ?? null, limit) as ScoreRow[]
  return rows.map(mapScore)
}
