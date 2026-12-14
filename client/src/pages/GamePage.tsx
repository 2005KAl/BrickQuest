import { useCallback, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AppShell } from '../components/AppShell'
import { GameStat } from '../components/GameStat'
import { PhaserGame } from '../components/PhaserGame'
import { GAME_NAME } from '../config/game'
import { LEVELS } from '../game/levels'
import { STARTING_LIVES } from '../game/scenes/ArcadeScene'
import { useGameStore } from '../store/gameStore'

interface GamePageProps {
  onBack: () => void
}

export default function GamePage({ onBack }: GamePageProps) {
  const [score, setScore] = useState(0)
  const [lives, setLives] = useState(STARTING_LIVES)
  const [moves, setMoves] = useState(0)
  const [restartToken, setRestartToken] = useState(0)
  const [levelComplete, setLevelComplete] = useState(false)
  const [gameOver, setGameOver] = useState(false)
  const isPaused = useGameStore((state) => state.isPaused)
  const togglePause = useGameStore((state) => state.togglePause)
  const reducedMotion = useGameStore((state) => state.reducedMotion)
  const currentLevel = useGameStore((state) => state.currentLevel)
  const completeLevel = useGameStore((state) => state.completeLevel)
  const handleLevelWon = useCallback(
    (level: number) => {
      completeLevel(level)
      setLevelComplete(true)
    },
    [completeLevel],
  )
  const handleGameOver = useCallback((finalScore: number) => {
    setScore(finalScore)
    setLives(0)
    setGameOver(true)
  }, [])
  const handleRestart = useCallback(() => {
    setScore(0)
    setLives(STARTING_LIVES)
    setMoves(0)
    setLevelComplete(false)
    setGameOver(false)
    setRestartToken((token) => token + 1)
  }, [])

  return (
    <AppShell>
      <motion.div
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: reducedMotion ? 0 : 12 }}
        initial={reducedMotion ? false : { opacity: 0, y: 12 }}
        transition={{ duration: reducedMotion ? 0 : 0.35, ease: 'easeOut' }}
      >
        <header className="flex min-h-20 items-center justify-between gap-4 border-b border-white/[0.07]">
          <button
            className="inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-slate-300 transition hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-200"
            onClick={onBack}
            type="button"
          >
            <BackIcon />
            <span className="hidden sm:inline">Back to home</span>
            <span className="sm:hidden">Home</span>
          </button>

          <div className="min-w-0 text-center">
            <p className="truncate text-sm font-bold text-white sm:text-base">
              {GAME_NAME}
            </p>
            <p className="mt-0.5 text-[9px] font-bold uppercase tracking-[0.2em] text-cyan-300 sm:text-[10px]">
              Level {currentLevel}
            </p>
          </div>

          <button
            aria-label={isPaused ? 'Resume game' : 'Pause game'}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-sm font-semibold text-white transition hover:border-cyan-200/30 hover:bg-cyan-200/[0.07] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-200 sm:px-4"
            onClick={togglePause}
            type="button"
          >
            {isPaused ? <ResumeIcon /> : <PauseIcon />}
            <span className="hidden sm:inline">{isPaused ? 'Resume' : 'Pause'}</span>
          </button>
        </header>

        <div className="mx-auto max-w-5xl py-8 sm:py-12">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-slate-500">
                Level {currentLevel}
              </p>
              <h1 className="mt-2 text-2xl font-black tracking-tight text-white sm:text-3xl">
                Aim. Launch. Clear the bricks.
              </h1>
            </div>
            <div className="grid w-full grid-cols-3 gap-2 sm:w-auto sm:min-w-[24rem] sm:gap-3">
              <GameStat
                accent="cyan"
                label="Score"
                value={score.toLocaleString()}
              />
              <GameStat
                accent="lime"
                label="Lives"
                value={String(lives)}
              />
              <GameStat
                accent="violet"
                label="Moves"
                value={String(moves)}
              />
            </div>
          </div>

          <section
            aria-label="Brick breaker game board"
            className="overflow-hidden rounded-[1.5rem] border border-white/10 bg-slate-950/70 p-2 shadow-[0_30px_90px_-40px_rgba(34,211,238,0.2)] sm:rounded-[2rem] sm:p-3"
          >
            <div className="relative overflow-hidden rounded-[1.15rem] bg-[#0b1020] sm:rounded-[1.5rem]">
              <PhaserGame
                level={currentLevel}
                restartToken={restartToken}
                onLevelWon={handleLevelWon}
                onScoreChange={setScore}
                onLivesChange={setLives}
                onMovesChange={setMoves}
                onGameOver={handleGameOver}
                paused={isPaused}
              />
              <AnimatePresence>
                {isPaused && (
                  <motion.div
                    animate={{ opacity: 1 }}
                    className="absolute inset-0 z-10 grid place-items-center bg-slate-950/65 backdrop-blur-sm"
                    exit={{ opacity: 0 }}
                    initial={{ opacity: 0 }}
                    transition={{ duration: reducedMotion ? 0 : 0.2 }}
                  >
                    <div className="rounded-2xl border border-white/10 bg-slate-900/90 px-8 py-6 text-center shadow-2xl">
                      <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-cyan-300">
                        Take your time
                      </p>
                      <p className="mt-2 text-2xl font-black text-white">
                        Paused
                      </p>
                      <p className="mt-2 text-sm text-slate-400">
                        Resume when you’re ready.
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
              <AnimatePresence>
                {gameOver && (
                  <motion.div
                    animate={{ opacity: 1 }}
                    className="absolute inset-0 z-30 grid place-items-center overflow-y-auto bg-slate-950/80 p-5 backdrop-blur-sm"
                    exit={{ opacity: 0 }}
                    initial={{ opacity: 0 }}
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="game-over-title"
                  >
                    <div className="w-full max-w-sm rounded-3xl border border-rose-200/20 bg-slate-900 p-6 text-center shadow-2xl sm:p-7">
                      <p className="text-sm font-black uppercase tracking-[0.2em] text-rose-200">
                        Out of lives
                      </p>
                      <h2
                        className="mt-3 text-3xl font-black text-white"
                        id="game-over-title"
                      >
                        Game Over
                      </h2>
                      <div className="mt-5 grid grid-cols-2 gap-3 text-left">
                        <GameStat
                          accent="violet"
                          label="Level"
                          value={String(currentLevel)}
                        />
                        <GameStat
                          accent="cyan"
                          label="Final score"
                          value={score.toLocaleString()}
                        />
                      </div>
                      <button
                        className="mt-6 min-h-12 w-full rounded-xl bg-gradient-to-r from-amber-300 to-orange-400 px-5 font-extrabold text-orange-950 transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-200"
                        onClick={handleRestart}
                        type="button"
                      >
                        Restart Level
                      </button>
                      <button
                        className="mt-3 min-h-12 w-full rounded-xl border border-white/10 bg-white/[0.05] px-5 font-bold text-white transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-200"
                        onClick={onBack}
                        type="button"
                      >
                        Home
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
              <AnimatePresence>
                {levelComplete && (
                  <motion.div
                    animate={{ opacity: 1 }}
                    className="absolute inset-0 z-20 grid place-items-center bg-slate-950/70 p-5 backdrop-blur-sm"
                    exit={{ opacity: 0 }}
                    initial={{ opacity: 0 }}
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="level-complete-title"
                  >
                    <div className="w-full max-w-sm rounded-3xl border border-amber-200/20 bg-slate-900 p-7 text-center shadow-2xl">
                      <p className="text-sm font-black uppercase tracking-[0.2em] text-amber-200">
                        Bricks cleared
                      </p>
                      <h2
                        className="mt-3 text-3xl font-black text-white"
                        id="level-complete-title"
                      >
                        Level complete!
                      </h2>
                      <p className="mt-2 text-sm text-slate-400">
                        {currentLevel < LEVELS.length
                          ? `Level ${currentLevel + 1} is now unlocked.`
                          : 'You cleared every available level!'}
                      </p>
                      <button
                        className="mt-6 min-h-12 w-full rounded-xl bg-gradient-to-r from-amber-300 to-orange-400 px-5 font-extrabold text-orange-950 transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-200"
                        onClick={onBack}
                        type="button"
                      >
                        Choose a level
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </section>

          <div className="mt-4 flex flex-col gap-3 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
            <p>Move to aim. Click or tap to launch.</p>
            <button
              className="self-start font-semibold text-slate-300 underline decoration-white/20 underline-offset-4 transition hover:text-white sm:self-auto"
              onClick={onBack}
              type="button"
            >
              Return to the main menu
            </button>
          </div>
        </div>
      </motion.div>
    </AppShell>
  )
}

function BackIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-4 w-4"
      fill="none"
      viewBox="0 0 20 20"
    >
      <path
        d="M12.5 4.5 7 10l5.5 5.5M7.5 10H17"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.7"
      />
    </svg>
  )
}

function PauseIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-4 w-4"
      fill="currentColor"
      viewBox="0 0 16 16"
    >
      <path d="M4 3.25A1.25 1.25 0 0 1 5.25 2h.5A1.25 1.25 0 0 1 7 3.25v9.5A1.25 1.25 0 0 1 5.75 14h-.5A1.25 1.25 0 0 1 4 12.75v-9.5Zm5 0A1.25 1.25 0 0 1 10.25 2h.5A1.25 1.25 0 0 1 12 3.25v9.5A1.25 1.25 0 0 1 10.75 14h-.5A1.25 1.25 0 0 1 9 12.75v-9.5Z" />
    </svg>
  )
}

function ResumeIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-4 w-4"
      fill="currentColor"
      viewBox="0 0 16 16"
    >
      <path d="M4.5 2.9c0-.7.8-1.1 1.4-.7l7 4.7a1.3 1.3 0 0 1 0 2.2l-7 4.7c-.6.4-1.4 0-1.4-.7V2.9Z" />
    </svg>
  )
}
