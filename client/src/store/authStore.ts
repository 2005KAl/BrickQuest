import { create } from 'zustand'
import { ApiClientError } from '../services/api/client'
import {
  fetchCurrentPlayer,
  loginPlayer,
  logoutPlayer,
  registerPlayer,
  type ApiPlayer,
  type LoginPlayerInput,
  type RegisterPlayerInput,
} from '../services/api/client'

interface AuthStore {
  player: ApiPlayer | null
  isAuthenticated: boolean
  isLoading: boolean
  sessionError: string | null
  restoreSession: () => Promise<void>
  login: (input: LoginPlayerInput) => Promise<ApiPlayer>
  register: (input: RegisterPlayerInput) => Promise<ApiPlayer>
  logout: () => Promise<void>
}

let restoreRequest: Promise<void> | null = null
let hasRestoredSession = false

export const useAuthStore = create<AuthStore>((set) => ({
  player: null,
  isAuthenticated: false,
  isLoading: true,
  sessionError: null,
  restoreSession: () => {
    if (hasRestoredSession) {
      return Promise.resolve()
    }
    if (restoreRequest) {
      return restoreRequest
    }

    set({ isLoading: true })
    let sessionResolved = false
    restoreRequest = fetchCurrentPlayer()
      .then((player) => {
        sessionResolved = true
        set({
          player,
          isAuthenticated: true,
          sessionError: null,
        })
      })
      .catch((error: unknown) => {
        if (error instanceof ApiClientError && error.status === 401) {
          sessionResolved = true
          set({
            player: null,
            isAuthenticated: false,
            sessionError: null,
          })
          return
        }

        set({
          sessionError:
            'We could not verify your session. Check your connection and retry; your session has not been cleared.',
        })
      })
      .finally(() => {
        if (sessionResolved) {
          hasRestoredSession = true
        }
        restoreRequest = null
        set({ isLoading: false })
      })

    return restoreRequest
  },
  login: async (input) => {
    await loginPlayer(input)
    const player = await fetchCurrentPlayer()
    hasRestoredSession = true
    set({ player, isAuthenticated: true, sessionError: null })
    return player
  },
  register: async (input) => {
    await registerPlayer(input)
    await loginPlayer({ email: input.email, password: input.password })
    const player = await fetchCurrentPlayer()
    hasRestoredSession = true
    set({ player, isAuthenticated: true, sessionError: null })
    return player
  },
  logout: async () => {
    await logoutPlayer()
    hasRestoredSession = true
    set({ player: null, isAuthenticated: false, sessionError: null })
  },
}))
