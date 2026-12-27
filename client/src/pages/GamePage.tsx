import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AccountMenu } from '../components/AccountMenu'
import { AppShell } from '../components/AppShell'
import { GameStat } from '../components/GameStat'
import { PhaserGame } from '../components/PhaserGame'
import { GAME_NAME } from '../config/game'
import { LEVELS } from '../game/levels'
import {
  STARTING_LIVES_COUNT,
  type ActivePowerUp,
  type ComboState,
  type GameNotification,
} from '../game/scenes/ArcadeScene'
import {
  completeGameSession,
  fetchScoreHistory,
  getApiFailureMessage,
  startGameSession,
  type ApiScore,
  type CompleteGameSessionInput,
} from '../services/api/client'
import { useGameStore } from '../store/gameStore'

interface GamePageProps {
  onBack: () => void
}

interface SessionRequest {
  key: string
  controller: AbortController
}

function abortSessionRequestAfterCleanup(
  generation: number,
  generationRef: { current: number },
  requestRef: { current: SessionRequest | null },
  request: SessionRequest,
) {
  queueMicrotask(() => {
    if (
      generationRef.current === generation ||
      requestRef.current?.key !== request.key
    ) {
      request.controller.abort()
      if (requestRef.current === request) {
        requestRef.current = null
      }
    }
  })
}

export default function GamePage({ onBack }: GamePageProps) {
  const [score, setScore] = useState(0)
  const [livesRemaining, setLivesRemaining] = useState(STARTING_LIVES_COUNT)
  const [movesPlayed, setMovesPlayed] = useState(0)
  const [syncNotice, setSyncNotice] = useState('')
  const [scoreHistory, setScoreHistory] = useState<ApiScore[]>([])
  const [scoreHistoryLoading, setScoreHistoryLoading] = useState(false)
  const [restartToken, setRestartToken] = useState(0)
  const [levelComplete, setLevelComplete] = useState(false)
  const [gameOver, setGameOver] = useState(false)
  const [combo, setCombo] = useState<ComboState>({ count: 0, multiplier: 1 })
  const [activePowerUps, setActivePowerUps] = useState<ActivePowerUp[]>([])
  const [notification, setNotification] = useState<GameNotification | null>(
    null,
  )
  const telemetryRef = useRef({
    score: 0,
    livesRemaining: STARTING_LIVES_COUNT,
    movesPlayed: 0,
    combo: { count: 0, multiplier: 1 },
    maxComboMultiplier: 1,
  })
  const sessionIdRef = useRef<string | null>(null)
  const sessionRequestRef = useRef<SessionRequest | null>(null)
  const sessionRequestGenerationRef = useRef(0)
  const pendingCompletionRef = useRef<CompleteGameSessionInput | null>(null)
  const isPaused = useGameStore((state) => state.isPaused)
  const togglePause = useGameStore((state) => state.togglePause)
  const reducedMotion = useGameStore((state) => state.reducedMotion)
  const currentLevel = useGameStore((state) => state.currentLevel)
  const completeLevel = useGameStore((state) => state.completeLevel)
  const saveSessionResult = useCallback(
    (sessionId: string, result: CompleteGameSessionInput) => {
      void completeGameSession(sessionId, result)
        .then(() => fetchScoreHistory())
        .then((scores) => setScoreHistory(scores))
        .catch((error: unknown) => {
          setSyncNotice(getApiFailureMessage(error))
        })
    },
    [],
  )
  const finishSession = useCallback(
    (status: CompleteGameSessionInput['status']) => {
      const { score: finalScore, livesRemaining: lives, movesPlayed: moves, combo, maxComboMultiplier } =
        telemetryRef.current
      const result: CompleteGameSessionInput = {
        status,
        score: finalScore,
        movesPlayed: moves,
        livesRemaining: lives,
        comboCount: combo.count,
        comboMultiplier: combo.multiplier,
        maxComboMultiplier,
      }
      const sessionId = sessionIdRef.current
      if (sessionId) {
        saveSessionResult(sessionId, result)
      } else {
        pendingCompletionRef.current = result
      }
    },
    [saveSessionResult],
  )
  const handleScoreChange = useCallback((nextScore: number) => {
    telemetryRef.current.score = nextScore
    setScore(nextScore)
  }, [])
  const handleMovesChange = useCallback((nextMoves: number) => {
    telemetryRef.current.movesPlayed = nextMoves
    setMovesPlayed(nextMoves)
  }, [])
  const handleLivesChange = useCallback((nextLives: number) => {
    telemetryRef.current.livesRemaining = nextLives
    setLivesRemaining(nextLives)
  }, [])
  const handleLevelWon = useCallback(
    (level: number) => {
      completeLevel(level)
      setLevelComplete(true)
      finishSession('completed')
    },
    [completeLevel, finishSession],
  )
  const handleGameOver = useCallback((finalScore: number) => {
    telemetryRef.current.score = finalScore
    setScore(finalScore)
    setGameOver(true)
    finishSession('game_over')
  }, [finishSession])
  const handleComboChange = useCallback((nextCombo: ComboState) => {
    telemetryRef.current.combo = nextCombo
    telemetryRef.current.maxComboMultiplier = Math.max(
      telemetryRef.current.maxComboMultiplier,
      nextCombo.multiplier,
    )
    setCombo(nextCombo)
  }, [])
  const handleActivePowerUpsChange = useCallback(
    (powerUps: ActivePowerUp[]) => {
      setActivePowerUps(powerUps)
    },
    [],
  )
  const handleNotification = useCallback(
    (nextNotification: GameNotification) => {
      setNotification(nextNotification)
    },
    [],
  )
  const handleRestart = useCallback(() => {
    telemetryRef.current = {
      score: 0,
      livesRemaining: STARTING_LIVES_COUNT,
      movesPlayed: 0,
      combo: { count: 0, multiplier: 1 },
      maxComboMultiplier: 1,
    }
    sessionIdRef.current = null
    pendingCompletionRef.current = null
    setScore(0)
    setLivesRemaining(STARTING_LIVES_COUNT)
    setMovesPlayed(0)
    setCombo({ count: 0, multiplier: 1 })
    setActivePowerUps([])
    setNotification(null)
    setSyncNotice('')
    setLevelComplete(false)
    setGameOver(false)
    setRestartToken((token) => token + 1)
  }, [])

  useEffect(() => {
    const requestKey = `${currentLevel}:${restartToken}`
    const generation = ++sessionRequestGenerationRef.current
    const previousRequest = sessionRequestRef.current
    const request =
      previousRequest?.key === requestKey
        ? previousRequest
        : { key: requestKey, controller: new AbortController() }

    if (request !== previousRequest) {
      sessionRequestRef.current = request
      sessionIdRef.current = null
      pendingCompletionRef.current = null
      startGameSession(currentLevel, request.controller.signal)
        .then((session) => {
          if (request.controller.signal.aborted) {
            return
          }
          sessionIdRef.current = session.sessionId
          const pending = pendingCompletionRef.current
          if (pending) {
            saveSessionResult(session.sessionId, pending)
            pendingCompletionRef.current = null
          }
          setScoreHistoryLoading(true)
          return fetchScoreHistory(5, request.controller.signal)
            .then((scores) => {
              if (!request.controller.signal.aborted) {
                setScoreHistory(scores)
              }
            })
            .catch((error: unknown) => {
              if (!request.controller.signal.aborted) {
                setSyncNotice(getApiFailureMessage(error))
              }
            })
            .finally(() => {
              if (!request.controller.signal.aborted) {
                setScoreHistoryLoading(false)
              }
            })
        })
        .catch((error: unknown) => {
          if (!request.controller.signal.aborted) {
            setSyncNotice(getApiFailureMessage(error))
          }
        })
    }

    return () => {
      abortSessionRequestAfterCleanup(
        generation,
        sessionRequestGenerationRef,
        sessionRequestRef,
        request,
      )
    }
  }, [currentLevel, restartToken, saveSessionResult])

  useEffect(() => {
    if (!notification) {
      return
    }

    const timeout = window.setTimeout(() => setNotification(null), 2200)
    return () => window.clearTimeout(timeout)
  }, [notification])

  return (
    <AppShell>
      <motion.div
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: reducedMotion ? 0 : 12 }}
        initial={reducedMotion ? false : { opacity: 0, y: 12 }}
        transition={{ duration: reducedMotion ? 0 : 0.35, ease: 'easeOut' }}
      >
        <header className="flex min-h-20 flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] py-3">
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

          <div className="flex items-center gap-2">
            <AccountMenu />
            <button
              aria-label={isPaused ? 'Resume game' : 'Pause game'}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-xs font-semibold text-white transition hover:border-cyan-200/30 hover:bg-cyan-200/[0.07] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-200 sm:min-h-11 sm:px-4 sm:text-sm"
              onClick={togglePause}
              type="button"
            >
              {isPaused ? <ResumeIcon /> : <PauseIcon />}
              <span className="hidden sm:inline">{isPaused ? 'Resume' : 'Pause'}</span>
            </button>
          </div>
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
            <div className="grid w-full grid-cols-2 gap-2 sm:w-auto sm:min-w-[44rem] sm:grid-cols-5 sm:gap-3">
              <GameStat
                accent="cyan"
                label="Score"
                value={score.toLocaleString()}
              />
              <div
                aria-label={`Lives: ${livesRemaining}`}
                className="rounded-2xl border border-white/[0.08] bg-white/[0.025] px-3 py-3.5 sm:px-5 sm:py-4"
              >
                <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-slate-500 sm:text-[10px]">
                  Lives
                </p>
                <p className="mt-1 flex items-center gap-1 text-xl font-black tabular-nums tracking-wide text-rose-200 sm:text-2xl">
                  <span aria-hidden="true" className="tracking-[0.08em]">
                    {'♥'.repeat(livesRemaining)}
                  </span>
                  <span>{livesRemaining}</span>
                </p>
              </div>
              <GameStat
                accent="lime"
                label="Moves"
                value={String(movesPlayed)}
              />
              <GameStat
                accent="violet"
                label="Combo"
                value={String(combo.count)}
              />
              <GameStat
                accent="cyan"
                label="Multiplier"
                value={`${combo.multiplier}x`}
              />
            </div>
          </div>

          {syncNotice && (
            <p
              aria-live="polite"
              className="mb-4 rounded-xl border border-amber-200/15 bg-amber-200/[0.05] px-4 py-2 text-xs text-amber-100/80"
              role="status"
            >
              {syncNotice} The game continues with local progress.
            </p>
          )}

          {scoreHistoryLoading && (
            <p aria-live="polite" className="sr-only">
              Loading recent scores.
            </p>
          )}
          {scoreHistory.length > 0 && (
            <section
              aria-label="Recent scores"
              className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400"
            >
              <span className="font-bold uppercase tracking-wider text-slate-500">
                Recent scores
              </span>
              {scoreHistory.map((entry) => (
                <span key={entry.sessionId}>
                  Level {entry.levelNumber}: {entry.score.toLocaleString()}
                </span>
              ))}
            </section>
          )}

          <AnimatePresence initial={false}>
            {activePowerUps.length > 0 && (
              <motion.div
                animate={{ opacity: 1, y: 0 }}
                aria-label="Active power-ups"
                className="mb-3 flex flex-wrap gap-2"
                exit={{ opacity: 0, y: reducedMotion ? 0 : -4 }}
                initial={reducedMotion ? false : { opacity: 0, y: -4 }}
                transition={{ duration: reducedMotion ? 0 : 0.18 }}
              >
                {activePowerUps.map((powerUp) => (
                  <span
                    className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs font-bold text-white"
                    key={powerUp.type}
                  >
                    <span
                      aria-hidden="true"
                      className={`h-2 w-2 rounded-full ${
                        powerUp.type === 'multi-ball'
                          ? 'bg-sky-400'
                          : powerUp.type === 'score-booster'
                            ? 'bg-pink-400'
                            : powerUp.type === 'extra-life'
                              ? 'bg-lime-400'
                              : 'bg-violet-400'
                      }`}
                    />
                    {getPowerUpName(powerUp.type)}
                    {powerUp.remainingMs !== null
                      ? ` · ${Math.ceil(powerUp.remainingMs / 1000)}s`
                      : powerUp.ballCount
                        ? ` · ${powerUp.ballCount} balls`
                        : ''}
                  </span>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          <section
            aria-label="Brick breaker game board"
            className="overflow-hidden rounded-[1.5rem] border border-white/10 bg-slate-950/70 p-2 shadow-[0_30px_90px_-40px_rgba(34,211,238,0.2)] sm:rounded-[2rem] sm:p-3"
          >
            <div className="relative overflow-hidden rounded-[1.15rem] bg-[#0b1020] sm:rounded-[1.5rem]">
              <PhaserGame
                level={currentLevel}
                restartToken={restartToken}
                reducedMotion={reducedMotion}
                onLevelWon={handleLevelWon}
                onScoreChange={handleScoreChange}
                onMovesChange={handleMovesChange}
                onLivesChange={handleLivesChange}
                onComboChange={handleComboChange}
                onActivePowerUpsChange={handleActivePowerUpsChange}
                onNotification={handleNotification}
                onGameOver={handleGameOver}
                paused={isPaused}
              />
              <AnimatePresence>
                {notification && (
                  <motion.div
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    aria-live="polite"
                    className={`pointer-events-none absolute left-1/2 top-4 z-20 -translate-x-1/2 rounded-full border px-4 py-2 text-center text-xs font-black shadow-xl sm:text-sm ${
                      notification.kind === 'combo'
                        ? 'border-amber-200/30 bg-amber-300 text-amber-950'
                        : notification.kind === 'bonus'
                          ? 'border-lime-200/30 bg-lime-300 text-lime-950'
                          : 'border-cyan-200/30 bg-cyan-200 text-cyan-950'
                    }`}
                    exit={{ opacity: 0, y: reducedMotion ? 0 : -8 }}
                    initial={
                      reducedMotion
                        ? false
                        : { opacity: 0, y: -8, scale: 0.95 }
                    }
                    key={notification.id}
                    role="status"
                    transition={{ duration: reducedMotion ? 0 : 0.2 }}
                  >
                    {notification.message}
                  </motion.div>
                )}
              </AnimatePresence>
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
                      <div className="mt-5 grid grid-cols-3 gap-3 text-left">
                        <GameStat
                          accent="violet"
                          label="Level"
                          value={String(currentLevel)}
                        />
                        <GameStat
                          accent="lime"
                          label="Moves"
                          value={String(movesPlayed)}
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

function getPowerUpName(type: ActivePowerUp['type']) {
  switch (type) {
    case 'multi-ball':
      return 'Multi-Ball'
    case 'score-booster':
      return 'Score Booster'
    case 'slow-motion':
      return 'Slow Motion'
    case 'extra-life':
      return 'Extra Life'
  }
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
