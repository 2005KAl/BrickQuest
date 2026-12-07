import { AnimatePresence } from 'framer-motion'
import { lazy, Suspense, useEffect } from 'react'
import { HomePage } from './pages/HomePage'
import { AppShell } from './components/AppShell'
import { GAME_NAME } from './config/game'
import { useGameStore } from './store/gameStore'

const GamePage = lazy(() => import('./pages/GamePage'))

function App() {
  const screen = useGameStore((state) => state.screen)
  const startGame = useGameStore((state) => state.startGame)
  const returnHome = useGameStore((state) => state.returnHome)

  useEffect(() => {
    document.title = GAME_NAME
  }, [])

  return (
    <AnimatePresence mode="wait" initial={false}>
      {screen === 'home' ? (
        <HomePage key="home" onPlay={startGame} />
      ) : (
        <Suspense fallback={<GameLoadingScreen />}>
          <GamePage key="game" onBack={returnHome} />
        </Suspense>
      )}
    </AnimatePresence>
  )
}

function GameLoadingScreen() {
  return (
    <AppShell>
      <div
        aria-live="polite"
        className="grid min-h-screen place-items-center text-sm font-semibold text-slate-400"
        role="status"
      >
        Opening the arcade...
      </div>
    </AppShell>
  )
}

export default App
