import { randomBytes } from 'node:crypto'
import { getDatabase } from '../config/database.js'

interface PlayerProgressRow {
  id: string
  player_id: string
  highest_unlocked_level: number
  total_score: number
  total_games_played: number
  created_at: string
  updated_at: string
}

export interface PlayerProgressRecord {
  _id: string
  id: string
  __v: 0
  player: string
  highestUnlockedLevel: number
  completedLevels: number[]
  totalScore: number
  totalGamesPlayed: number
  createdAt: Date
  updatedAt: Date
}

export function getPlayerProgressRecord(
  playerId: string,
): PlayerProgressRecord {
  const database = getDatabase()
  const now = new Date().toISOString()
  database
    .prepare(
      `INSERT INTO player_progress (id, player_id, created_at, updated_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(player_id) DO NOTHING`,
    )
    .run(randomBytes(12).toString('hex'), playerId, now, now)

  const row = database
    .prepare(
      `SELECT id, player_id, highest_unlocked_level, total_score,
              total_games_played, created_at, updated_at
       FROM player_progress WHERE player_id = ?`,
    )
    .get(playerId) as PlayerProgressRow | undefined
  if (!row) {
    throw new Error('SQLite player progress was not created.')
  }

  const completedLevels = database
    .prepare(
      `SELECT level_number FROM player_progress_completed_levels
       WHERE player_id = ? ORDER BY level_number`,
    )
    .all(playerId) as Array<{ level_number: number }>
  return {
    _id: row.id,
    id: row.id,
    __v: 0,
    player: row.player_id,
    highestUnlockedLevel: row.highest_unlocked_level,
    completedLevels: completedLevels.map(({ level_number }) => level_number),
    totalScore: row.total_score,
    totalGamesPlayed: row.total_games_played,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  }
}

export function addCompletedLevel(
  playerId: string,
  levelNumber: number,
): PlayerProgressRecord {
  const database = getDatabase()
  getPlayerProgressRecord(playerId)
  const now = new Date().toISOString()
  database
    .prepare(
      `INSERT INTO player_progress_completed_levels
        (player_id, level_number, completed_at)
       VALUES (?, ?, ?)
       ON CONFLICT(player_id, level_number) DO NOTHING`,
    )
    .run(playerId, levelNumber, now)
  database
    .prepare(
      `UPDATE player_progress
       SET highest_unlocked_level = MAX(highest_unlocked_level, ?),
           updated_at = ?
       WHERE player_id = ?`,
    )
    .run(Math.min(12, levelNumber + 1), now, playerId)
  return getPlayerProgressRecord(playerId)
}

export function updatePlayerProgressTotals(
  playerId: string,
  totals: {
    totalScore: number
    totalGamesPlayed: number
    completedLevels: number[]
    highestUnlockedLevel: number
  },
): PlayerProgressRecord {
  const database = getDatabase()
  getPlayerProgressRecord(playerId)
  const now = new Date().toISOString()
  database
    .prepare(
      `UPDATE player_progress
       SET total_score = ?, total_games_played = ?,
           highest_unlocked_level = ?, updated_at = ?
       WHERE player_id = ?`,
    )
    .run(
      totals.totalScore,
      totals.totalGamesPlayed,
      totals.highestUnlockedLevel,
      now,
      playerId,
    )
  database
    .prepare(
      'DELETE FROM player_progress_completed_levels WHERE player_id = ?',
    )
    .run(playerId)
  const insertLevel = database.prepare(
    `INSERT INTO player_progress_completed_levels
      (player_id, level_number, completed_at) VALUES (?, ?, ?)`,
  )
  for (const levelNumber of totals.completedLevels) {
    insertLevel.run(playerId, levelNumber, now)
  }
  return getPlayerProgressRecord(playerId)
}
