import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { after, before, test } from 'node:test'
import { app } from '../app.js'
import {
  closeDatabase,
  connectDatabase,
  getDatabase,
  getDatabaseStatus,
} from '../config/database.js'
import { config, resolveDataDirectory } from '../config/env.js'

interface PlayerResponse {
  id: string
  playerName: string
  username?: string
  email?: string
}

interface SessionResponse {
  sessionId: string
  status: string
}

interface ProgressResponse {
  highestUnlockedLevel: number
  completedLevels: number[]
  totalScore: number
  totalGamesPlayed: number
}

let dataDirectory = ''
const server = createServer(app)
let baseUrl = ''

before(async () => {
  dataDirectory = mkdtempSync(join(tmpdir(), 'brickquest-sqlite-test-'))
  await connectDatabase(dataDirectory)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const address = server.address()
  assert(address && typeof address !== 'string')
  baseUrl = `http://127.0.0.1:${address.port}`
})

after(async () => {
  server.close()
  await once(server, 'close')
  closeDatabase()
  rmSync(dataDirectory, { recursive: true, force: true })
})

async function request(
  path: string,
  method = 'GET',
  body?: unknown,
  cookie?: string,
): Promise<Response> {
  return fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      Origin: config.clientOrigin,
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(cookie ? { Cookie: cookie } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
}

async function responseJson<T>(response: Response): Promise<T> {
  return response.json() as Promise<T>
}

async function register(username: string, email: string) {
  const response = await request('/api/auth/register', 'POST', {
    username,
    email,
    password: 'BrickQuest-Valid-2026!',
  })
  assert.equal(response.status, 201)
  const result = await responseJson<{ player: PlayerResponse }>(response)
  assert.equal(result.player.username, username)
  assert.equal(result.player.email, email)
  assert.equal(JSON.stringify(result).includes('passwordHash'), false)
  return result.player
}

async function login(email: string): Promise<string> {
  const response = await request('/api/auth/login', 'POST', {
    email,
    password: 'BrickQuest-Valid-2026!',
  })
  assert.equal(response.status, 200)
  const setCookie = response.headers.get('set-cookie')
  if (setCookie === null) {
    throw new Error('Login response did not include a Set-Cookie header.')
  }
  return setCookie.split(';', 1)[0]
}

async function finishLevelOne(cookie: string, score: number) {
  const start = await request('/api/sessions', 'POST', { levelNumber: 1 }, cookie)
  assert.equal(start.status, 201)
  const { session } = await responseJson<{ session: SessionResponse }>(start)

  const complete = await request(
    `/api/sessions/${session.sessionId}/complete`,
    'POST',
    {
      status: 'completed',
      score,
      movesPlayed: 7,
      livesRemaining: 2,
      comboCount: 4,
      comboMultiplier: 4,
      maxComboMultiplier: 5,
    },
    cookie,
  )
  assert.equal(complete.status, 200)
  return session.sessionId
}

test('production DATA_DIR accepts the Render Free test path and rejects unsafe paths', () => {
  const workingDirectory = resolve('/deployment')
  const temporaryDirectory = resolve('/tmp')
  const persistentDirectory = resolve('/persistent/brickquest')

  assert.equal(
    resolveDataDirectory(
      persistentDirectory,
      'production',
      workingDirectory,
      temporaryDirectory,
    ),
    persistentDirectory,
  )
  assert.equal(
    resolveDataDirectory(
      resolve(temporaryDirectory, 'brickquest'),
      'production',
      workingDirectory,
      temporaryDirectory,
    ),
    resolve(temporaryDirectory, 'brickquest'),
  )
  assert.throws(
    () =>
      resolveDataDirectory(
        resolve(temporaryDirectory, 'other-data'),
        'production',
        workingDirectory,
        temporaryDirectory,
      ),
    /explicit Render Free test path/,
  )
  assert.throws(
    () =>
      resolveDataDirectory(
        resolve(workingDirectory, 'data'),
        'production',
        workingDirectory,
        temporaryDirectory,
      ),
    /explicit Render Free test path/,
  )
  assert.throws(
    () =>
      resolveDataDirectory(
        'relative-data',
        'production',
        workingDirectory,
        temporaryDirectory,
      ),
    /absolute path/,
  )
  assert.throws(
    () =>
      resolveDataDirectory(
        undefined,
        'production',
        workingDirectory,
        temporaryDirectory,
      ),
    /absolute path/,
  )
})

test('auth, game persistence, leaderboard, and database restart persistence', async () => {
  const suffix = `${Date.now()}${Math.floor(Math.random() * 10000)}`
  const firstEmail = `first-${suffix}@example.test`
  const firstPlayer = await register(`first_${suffix}`, firstEmail)
  const firstCookie = await login(firstEmail)

  const me = await request('/api/auth/me', 'GET', undefined, firstCookie)
  assert.equal(me.status, 200)
  const profile = await request('/api/players/me', 'GET', undefined, firstCookie)
  assert.equal(profile.status, 200)
  const profileBody = await responseJson<{ progress: ProgressResponse }>(profile)
  assert.equal(profileBody.progress.highestUnlockedLevel, 1)

  const renamed = await request(
    '/api/players/me',
    'PUT',
    { playerName: 'First Champion' },
    firstCookie,
  )
  assert.equal(renamed.status, 200)

  const firstSessionId = await finishLevelOne(firstCookie, 240)
  const save = await request(
    '/api/scores',
    'POST',
    { sessionId: firstSessionId },
    firstCookie,
  )
  assert.equal(save.status, 200)
  const saveBody = await responseJson<{ score: { sessionId: string } }>(save)
  assert.equal(saveBody.score.sessionId, firstSessionId)

  const completed = await request(
    '/api/progress/levels/1/complete',
    'POST',
    { sessionId: firstSessionId },
    firstCookie,
  )
  assert.equal(completed.status, 200)
  const progressBody =
    await responseJson<{ progress: ProgressResponse }>(completed)
  assert.deepEqual(progressBody.progress.completedLevels, [1])
  assert.equal(progressBody.progress.highestUnlockedLevel, 2)
  assert.equal(progressBody.progress.totalScore, 240)

  const secondEmail = `second-${suffix}@example.test`
  const secondPlayer = await register(`second_${suffix}`, secondEmail)
  const secondCookie = await login(secondEmail)
  await finishLevelOne(secondCookie, 350)

  const leaderboard = await request(
    '/api/scores/leaderboard?limit=10',
    'GET',
    undefined,
    firstCookie,
  )
  assert.equal(leaderboard.status, 200)
  const leaderboardBody =
    await responseJson<{
      leaderboard: Array<{ player: string; score: number; playerName: string }>
    }>(leaderboard)
  assert.equal(leaderboardBody.leaderboard.length, 2)
  assert.equal(leaderboardBody.leaderboard[0].player, secondPlayer.id)
  assert.equal(leaderboardBody.leaderboard[0].score, 350)
  assert.equal(leaderboardBody.leaderboard[1].playerName, 'First Champion')

  const healthConnected = await request('/api/health')
  assert.equal(healthConnected.status, 200)
  assert.deepEqual(await responseJson(healthConnected), {
    status: 'ok',
    database: 'connected',
  })
  const migration = getDatabase()
    .prepare('SELECT version FROM schema_migrations ORDER BY version DESC LIMIT 1')
    .get() as { version: number } | undefined
  assert.equal(migration?.version, 1)
  const tableNames = getDatabase()
    .prepare(
      `SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`,
    )
    .all() as Array<{ name: string }>
  assert.deepEqual(
    new Set(tableNames.map(({ name }) => name)),
    new Set([
      'schema_migrations',
      'players',
      'game_sessions',
      'scores',
      'player_progress',
      'player_progress_completed_levels',
    ]),
  )

  closeDatabase()
  assert.equal(getDatabaseStatus(), 'disconnected')
  const invalidDirectory = join(dataDirectory, 'not-a-directory')
  writeFileSync(invalidDirectory, 'test')
  await assert.rejects(connectDatabase(invalidDirectory))
  assert.equal(getDatabaseStatus(), 'disconnected')
  const healthDisconnected = await request('/api/health')
  assert.equal(healthDisconnected.status, 200)
  assert.deepEqual(await responseJson(healthDisconnected), {
    status: 'ok',
    database: 'disconnected',
  })
  await connectDatabase(dataDirectory)
  assert.equal(getDatabaseStatus(), 'connected')

  const restored = await request('/api/auth/me', 'GET', undefined, firstCookie)
  assert.equal(restored.status, 200)
  const restoredProfile = await responseJson<{ player: PlayerResponse }>(restored)
  assert.equal(restoredProfile.player.id, firstPlayer.id)

  const restoredScores = await request(
    '/api/scores',
    'GET',
    undefined,
    firstCookie,
  )
  assert.equal(restoredScores.status, 200)
  const scoreList =
    await responseJson<{ scores: Array<{ score: number }> }>(restoredScores)
  assert.equal(scoreList.scores.length, 1)
  assert.equal(scoreList.scores[0].score, 240)

  const restoredProgress = await request(
    '/api/progress/me',
    'GET',
    undefined,
    firstCookie,
  )
  assert.equal(restoredProgress.status, 200)
  const restoredProgressBody =
    await responseJson<{ progress: ProgressResponse }>(restoredProgress)
  assert.deepEqual(restoredProgressBody.progress.completedLevels, [1])
  assert.equal(restoredProgressBody.progress.totalGamesPlayed, 1)

  const logout = await request(
    '/api/auth/logout',
    'POST',
    undefined,
    firstCookie,
  )
  assert.equal(logout.status, 200)
  assert.deepEqual(await responseJson(logout), { loggedOut: true })
  const afterLogout = await request('/api/auth/me', 'GET', undefined)
  assert.equal(afterLogout.status, 401)
})
