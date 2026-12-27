import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import Database from 'better-sqlite3'
import type { Database as DatabaseType } from 'better-sqlite3'
import { config } from './env.js'

interface Migration {
  version: number
  up: (database: DatabaseType) => void
}

const migrations: Migration[] = [
  {
    version: 1,
    up(database) {
      database.exec(`
        CREATE TABLE players (
          id TEXT PRIMARY KEY NOT NULL,
          username TEXT COLLATE NOCASE UNIQUE,
          player_name TEXT NOT NULL CHECK (length(trim(player_name)) BETWEEN 1 AND 60),
          email TEXT COLLATE NOCASE UNIQUE,
          external_auth_id TEXT UNIQUE,
          password_hash TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          CHECK (email IS NOT NULL OR external_auth_id IS NOT NULL),
          CHECK (username IS NULL OR length(username) BETWEEN 3 AND 30),
          CHECK (email IS NULL OR length(email) <= 254),
          CHECK (external_auth_id IS NULL OR length(external_auth_id) <= 200)
        );

        CREATE TABLE game_sessions (
          id TEXT PRIMARY KEY NOT NULL,
          session_id TEXT NOT NULL UNIQUE,
          player_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
          level_number INTEGER NOT NULL CHECK (level_number BETWEEN 1 AND 12),
          score INTEGER NOT NULL DEFAULT 0 CHECK (score >= 0),
          moves_played INTEGER NOT NULL DEFAULT 0 CHECK (moves_played >= 0),
          lives_remaining INTEGER NOT NULL DEFAULT 3 CHECK (lives_remaining >= 0),
          combo_count INTEGER NOT NULL DEFAULT 0 CHECK (combo_count >= 0),
          combo_multiplier INTEGER NOT NULL DEFAULT 1 CHECK (combo_multiplier BETWEEN 1 AND 5),
          status TEXT NOT NULL DEFAULT 'active'
            CHECK (status IN ('active', 'completed', 'game_over')),
          max_combo_multiplier INTEGER NOT NULL DEFAULT 1
            CHECK (max_combo_multiplier BETWEEN 1 AND 5),
          started_at TEXT NOT NULL,
          ended_at TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          UNIQUE (session_id, player_id)
        );

        CREATE TABLE scores (
          id TEXT PRIMARY KEY NOT NULL,
          player_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
          session_id TEXT NOT NULL UNIQUE,
          level_number INTEGER NOT NULL CHECK (level_number BETWEEN 1 AND 12),
          score INTEGER NOT NULL CHECK (score >= 0),
          combo_count INTEGER NOT NULL DEFAULT 0 CHECK (combo_count >= 0),
          combo_multiplier INTEGER NOT NULL DEFAULT 1 CHECK (combo_multiplier BETWEEN 1 AND 5),
          achieved_at TEXT NOT NULL,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          FOREIGN KEY (session_id, player_id)
            REFERENCES game_sessions(session_id, player_id) ON DELETE CASCADE
        );

        CREATE TABLE player_progress (
          id TEXT PRIMARY KEY NOT NULL,
          player_id TEXT NOT NULL UNIQUE REFERENCES players(id) ON DELETE CASCADE,
          highest_unlocked_level INTEGER NOT NULL DEFAULT 1
            CHECK (highest_unlocked_level BETWEEN 1 AND 12),
          total_score INTEGER NOT NULL DEFAULT 0 CHECK (total_score >= 0),
          total_games_played INTEGER NOT NULL DEFAULT 0 CHECK (total_games_played >= 0),
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE TABLE player_progress_completed_levels (
          player_id TEXT NOT NULL REFERENCES player_progress(player_id) ON DELETE CASCADE,
          level_number INTEGER NOT NULL CHECK (level_number BETWEEN 1 AND 12),
          completed_at TEXT NOT NULL,
          PRIMARY KEY (player_id, level_number)
        );

        CREATE INDEX game_sessions_player_started
          ON game_sessions(player_id, started_at DESC);
        CREATE INDEX game_sessions_player_status_started
          ON game_sessions(player_id, status, started_at DESC);
        CREATE INDEX scores_player_achieved
          ON scores(player_id, achieved_at DESC);
        CREATE INDEX scores_level_score
          ON scores(level_number, score DESC, achieved_at ASC);
        CREATE INDEX scores_global_leaderboard
          ON scores(score DESC, achieved_at ASC);
        CREATE INDEX progress_completed_level
          ON player_progress_completed_levels(level_number, player_id);
      `)
    },
  },
]

let connection: DatabaseType | undefined
let connectionStatus: 'connected' | 'connecting' | 'disconnected' =
  'disconnected'
let openedPath: string | undefined

function runMigrations(database: DatabaseType): void {
  database.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY NOT NULL,
      applied_at TEXT NOT NULL
    )
  `)

  const appliedVersions = new Set(
    (database
      .prepare('SELECT version FROM schema_migrations')
      .all() as Array<{ version: number }>).map(({ version }) => version),
  )
  const latestApplied = Math.max(0, ...appliedVersions)
  const latestAvailable = Math.max(0, ...migrations.map(({ version }) => version))
  if (latestApplied > latestAvailable) {
    throw new Error('The SQLite database schema is newer than this server.')
  }

  for (const migration of migrations) {
    if (appliedVersions.has(migration.version)) {
      continue
    }

    database.transaction(() => {
      migration.up(database)
      database
        .prepare('INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)')
        .run(migration.version, new Date().toISOString())
    })()
  }
}

export async function connectDatabase(
  dataDirectory: string = config.dataDirectory,
): Promise<void> {
  const databasePath = resolve(dataDirectory, 'brickquest.sqlite')
  if (connection && openedPath === databasePath) {
    connectionStatus = 'connected'
    return
  }

  closeDatabase()
  connectionStatus = 'connecting'
  let database: DatabaseType | undefined
  try {
    mkdirSync(resolve(dataDirectory), { recursive: true })
    database = new Database(databasePath)
    database.pragma('foreign_keys = ON')
    database.pragma('busy_timeout = 5000')
    database.pragma('journal_mode = WAL')
    database.pragma('synchronous = NORMAL')
    runMigrations(database)
    database.prepare('SELECT 1').get()

    connection = database
    openedPath = databasePath
    connectionStatus = 'connected'
  } catch (error) {
    database?.close()
    connectionStatus = 'disconnected'
    throw error
  }
}

export function getDatabase(): DatabaseType {
  if (!connection || connectionStatus !== 'connected') {
    throw new Error('SQLite database is not initialized.')
  }
  return connection
}

export function closeDatabase(): void {
  connection?.close()
  connection = undefined
  openedPath = undefined
  connectionStatus = 'disconnected'
}

export function getDatabaseStatus() {
  return connectionStatus
}
