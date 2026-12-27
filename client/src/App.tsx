import { lazy, Suspense, useEffect, type ReactNode } from 'react'
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { GAME_NAME } from './config/game'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { ProfilePage } from './pages/ProfilePage'
import { RegisterPage } from './pages/RegisterPage'
import { useAuthStore } from './store/authStore'
import { useGameStore } from './store/gameStore'

const GamePage = lazy(() => import('./pages/GamePage'))

function App() {
  useEffect(() => {
    document.title = GAME_NAME
  }, [])

  return (
    <BrowserRouter>
      <SessionGate />
    </BrowserRouter>
  )
}

function SessionGate() {
  const isLoading = useAuthStore((state) => state.isLoading)
  const sessionError = useAuthStore((state) => state.sessionError)
  const restoreSession = useAuthStore((state) => state.restoreSession)

  useEffect(() => {
    void restoreSession()
  }, [restoreSession])

  if (isLoading) {
    return <AppLoadingScreen message="Checking your player session…" />
  }

  if (sessionError) {
    return (
      <SessionRecoveryScreen
        message={sessionError}
        onRetry={() => void restoreSession()}
      />
    )
  }

  return (
    <Routes>
      <Route
        element={
          <ProtectedRoute>
            <HomeRoute />
          </ProtectedRoute>
        }
        path="/"
      />
      <Route
        element={
          <ProtectedRoute>
            <HomeRoute />
          </ProtectedRoute>
        }
        path="/levels"
      />
      <Route
        element={
          <ProtectedRoute>
            <GameRoute />
          </ProtectedRoute>
        }
        path="/game"
      />
      <Route
        element={
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
        }
        path="/profile"
      />
      <Route
        element={
          <PublicOnlyRoute>
            <LoginPage />
          </PublicOnlyRoute>
        }
        path="/login"
      />
      <Route
        element={
          <PublicOnlyRoute>
            <RegisterPage />
          </PublicOnlyRoute>
        }
        path="/register"
      />
      <Route element={<Navigate replace to="/" />} path="*" />
    </Routes>
  )
}

function SessionRecoveryScreen({
  message,
  onRetry,
}: {
  message: string
  onRetry: () => void
}) {
  return (
    <AppShell>
      <div className="grid min-h-screen place-items-center py-10">
        <section
          aria-labelledby="session-recovery-title"
          className="w-full max-w-md rounded-3xl border border-amber-200/15 bg-slate-950/80 p-7 text-center shadow-2xl sm:p-9"
        >
          <p className="text-xs font-black uppercase tracking-[0.25em] text-amber-200">
            Session check paused
          </p>
          <h1
            className="mt-3 text-2xl font-black text-white"
            id="session-recovery-title"
          >
            Your account is safe
          </h1>
          <p
            aria-live="polite"
            className="mt-3 text-sm leading-6 text-slate-300"
            role="status"
          >
            {message}
          </p>
          <button
            className="mt-6 min-h-12 w-full rounded-xl bg-gradient-to-r from-amber-300 to-orange-400 px-5 font-extrabold text-orange-950 transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-200"
            onClick={onRetry}
            type="button"
          >
            Retry session check
          </button>
        </section>
      </div>
    </AppShell>
  )
}

function ProtectedRoute({ children }: { children: ReactNode }) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate replace state={{ from: location }} to="/login" />
  }
  return children
}

function PublicOnlyRoute({ children }: { children: ReactNode }) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  return isAuthenticated ? <Navigate replace to="/" /> : children
}

function HomeRoute() {
  const startGame = useGameStore((state) => state.startGame)
  const navigate = useNavigate()

  return (
    <HomePage
      onPlay={(level) => {
        startGame(level)
        navigate('/game')
      }}
    />
  )
}

function GameRoute() {
  const screen = useGameStore((state) => state.screen)
  const currentLevel = useGameStore((state) => state.currentLevel)
  const startGame = useGameStore((state) => state.startGame)
  const returnHome = useGameStore((state) => state.returnHome)
  const navigate = useNavigate()

  useEffect(() => {
    if (screen !== 'game') {
      startGame(currentLevel)
    }
  }, [currentLevel, screen, startGame])

  if (screen !== 'game') {
    return <AppLoadingScreen message="Opening the arcade…" />
  }

  return (
    <Suspense fallback={<AppLoadingScreen message="Loading the game…" />}>
      <GamePage
        onBack={() => {
          returnHome()
          navigate('/')
        }}
      />
    </Suspense>
  )
}

function AppLoadingScreen({ message }: { message: string }) {
  return (
    <AppShell>
      <div
        aria-live="polite"
        className="grid min-h-screen place-items-center text-sm font-semibold text-slate-400"
        role="status"
      >
        <span className="inline-flex items-center gap-3">
          <span
            aria-hidden="true"
            className="h-4 w-4 animate-spin rounded-full border-2 border-cyan-100/20 border-t-cyan-100"
          />
          {message}
        </span>
      </div>
    </AppShell>
  )
}

export default App
