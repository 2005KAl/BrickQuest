import { randomBytes } from 'node:crypto'
import { getDatabase } from '../config/database.js'

interface PlayerRow {
  id: string
  username: string | null
  player_name: string
  email: string | null
  external_auth_id: string | null
  password_hash: string | null
  created_at: string
  updated_at: string
}

export interface PlayerRecord {
  _id: string
  id: string
  playerName: string
  username?: string
  email?: string
  externalAuthId?: string
  passwordHash?: string
  createdAt: Date
  updatedAt: Date
}

function mapPlayer(
  row: PlayerRow | undefined,
  includePasswordHash = false,
): PlayerRecord | null {
  if (!row) {
    return null
  }
  return {
    _id: row.id,
    id: row.id,
    playerName: row.player_name,
    ...(row.username ? { username: row.username } : {}),
    ...(row.email ? { email: row.email } : {}),
    ...(row.external_auth_id ? { externalAuthId: row.external_auth_id } : {}),
    ...(includePasswordHash && row.password_hash
      ? { passwordHash: row.password_hash }
      : {}),
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  }
}

const playerSelect = `
  SELECT id, username, player_name, email, external_auth_id,
         password_hash, created_at, updated_at
  FROM players
`

export function findPlayerById(id: string): PlayerRecord | null {
  const row = getDatabase()
    .prepare(`${playerSelect} WHERE id = ?`)
    .get(id) as PlayerRow | undefined
  return mapPlayer(row)
}

export function findPlayerByEmail(
  email: string,
  includePasswordHash = false,
): PlayerRecord | null {
  const row = getDatabase()
    .prepare(`${playerSelect} WHERE email = ? COLLATE NOCASE`)
    .get(email) as PlayerRow | undefined
  return mapPlayer(row, includePasswordHash)
}

export function playerExists(email: string, username: string): boolean {
  return Boolean(
    getDatabase()
      .prepare(
        'SELECT 1 FROM players WHERE email = ? COLLATE NOCASE OR username = ? COLLATE NOCASE',
      )
      .get(email, username),
  )
}

export function createPlayer(input: {
  username: string
  email: string
  playerName: string
  passwordHash: string
}): PlayerRecord {
  const id = randomBytes(12).toString('hex')
  const now = new Date().toISOString()
  getDatabase()
    .prepare(
      `INSERT INTO players
        (id, username, player_name, email, password_hash, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      id,
      input.username,
      input.playerName,
      input.email,
      input.passwordHash,
      now,
      now,
    )
  const player = findPlayerById(id)
  if (!player) {
    throw new Error('SQLite player insert did not return the new player.')
  }
  return player
}

export function updatePlayerName(
  id: string,
  playerName: string,
): PlayerRecord | null {
  getDatabase()
    .prepare('UPDATE players SET player_name = ?, updated_at = ? WHERE id = ?')
    .run(playerName, new Date().toISOString(), id)
  return findPlayerById(id)
}

export function findOrCreateExternalPlayer(input: {
  externalAuthId: string
  email?: string
  playerName?: string
}): PlayerRecord {
  const database = getDatabase()
  const id = randomBytes(12).toString('hex')
  const now = new Date().toISOString()
  database
    .prepare(
      `INSERT INTO players
        (id, player_name, email, external_auth_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(external_auth_id) DO UPDATE SET
         email = COALESCE(excluded.email, players.email),
         player_name = CASE
           WHEN ? IS NULL THEN players.player_name
           ELSE excluded.player_name
         END,
         updated_at = excluded.updated_at`,
    )
    .run(
      id,
      input.playerName ?? 'Player',
      input.email ?? null,
      input.externalAuthId,
      now,
      now,
      input.playerName ?? null,
    )

  const row = database
    .prepare(`${playerSelect} WHERE external_auth_id = ?`)
    .get(input.externalAuthId) as PlayerRow | undefined
  const player = mapPlayer(row)
  if (!player) {
    throw new Error('SQLite external player upsert did not return a player.')
  }
  return player
}
