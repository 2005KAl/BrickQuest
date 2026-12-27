const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, '') || '/api'

export class ApiClientError extends Error {
  public readonly status: number
  public readonly code: string

  constructor(
    message: string,
    status: number,
    code: string,
  ) {
    super(message)
    this.name = 'ApiClientError'
    this.status = status
    this.code = code
  }
}

export function getApiFailureMessage(error: unknown) {
  if (error instanceof ApiClientError) {
    if (error.code === 'AUTH_NOT_CONFIGURED') {
      return 'Account sync is waiting for the approved authentication integration.'
    }
    if (error.code === 'DATABASE_UNAVAILABLE') {
      return 'Cloud storage is unavailable right now.'
    }
  }
  return 'Could not sync with the server. Your local game remains available.'
}

export interface PlayerProgressSnapshot {
  highestUnlockedLevel: number
  completedLevels: number[]
  totalScore: number
  totalGamesPlayed: number
}

export interface ApiPlayer {
  id: string
  username?: string
  email?: string
  playerName: string
  createdAt: string
  updatedAt: string
}

export interface RegisterPlayerInput {
  username: string
  email: string
  password: string
}

export interface LoginPlayerInput {
  email: string
  password: string
}

export interface ApiGameSession {
  sessionId: string
  levelNumber: number
  score: number
  movesPlayed: number
  livesRemaining: number
  status: 'active' | 'completed' | 'game_over'
  startedAt: string
  endedAt?: string
}

export interface ApiScore {
  sessionId: string
  levelNumber: number
  score: number
  comboCount: number
  comboMultiplier: number
  achievedAt: string
}

export interface ApiLeaderboardEntry extends ApiScore {
  player: string
  playerName: string
}

export interface CompleteGameSessionInput {
  status: 'completed' | 'game_over'
  score: number
  movesPlayed: number
  livesRemaining: number
  comboCount: number
  comboMultiplier: number
  maxComboMultiplier: number
}

interface ApiErrorPayload {
  error?: {
    code?: string
    message?: string
  }
}

async function request<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const headers = new Headers(init.headers)
  headers.set('Accept', 'application/json')
  if (init.body !== undefined) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
    credentials: 'include',
  })
  const responseText = await response.text()
  let payload: unknown
  try {
    payload = JSON.parse(responseText)
  } catch {
    throw new ApiClientError(
      'The API returned an invalid response.',
      response.status,
      'INVALID_API_RESPONSE',
    )
  }

  if (!response.ok) {
    const apiError = payload as ApiErrorPayload
    throw new ApiClientError(
      apiError.error?.message ?? 'The API request failed.',
      response.status,
      apiError.error?.code ?? 'API_REQUEST_FAILED',
    )
  }

  return payload as T
}

export async function registerPlayer(input: RegisterPlayerInput) {
  const result = await request<{ player: ApiPlayer }>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(input),
  })
  return result.player
}

export async function loginPlayer(input: LoginPlayerInput) {
  const result = await request<{ player: ApiPlayer }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(input),
  })
  return result.player
}

export async function logoutPlayer() {
  await request<{ loggedOut: boolean }>('/auth/logout', { method: 'POST' })
}

export async function fetchCurrentPlayer(signal?: AbortSignal) {
  const result = await request<{ player: ApiPlayer }>('/auth/me', { signal })
  return result.player
}

export async function fetchPlayerProgress(signal?: AbortSignal) {
  const result = await request<{ progress: PlayerProgressSnapshot }>(
    '/progress/me',
    { signal },
  )
  return result.progress
}

export async function startGameSession(levelNumber: number, signal?: AbortSignal) {
  const result = await request<{ session: ApiGameSession }>('/sessions', {
    method: 'POST',
    body: JSON.stringify({ levelNumber }),
    signal,
  })
  return result.session
}

export async function completeGameSession(
  sessionId: string,
  input: CompleteGameSessionInput,
) {
  const result = await request<{ session: ApiGameSession }>(
    `/sessions/${encodeURIComponent(sessionId)}/complete`,
    { method: 'POST', body: JSON.stringify(input) },
  )
  return result.session
}

export async function fetchScoreHistory(limit = 5, signal?: AbortSignal) {
  const result = await request<{ scores: ApiScore[] }>(
    `/scores?limit=${encodeURIComponent(String(limit))}`,
    { signal },
  )
  return result.scores
}

export async function fetchGlobalLeaderboard(limit = 10, signal?: AbortSignal) {
  const result = await request<{ leaderboard: ApiLeaderboardEntry[] }>(
    `/scores/leaderboard?limit=${encodeURIComponent(String(limit))}`,
    { signal },
  )
  return result.leaderboard
}
