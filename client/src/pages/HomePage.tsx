import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { AccountMenu } from '../components/AccountMenu'
import { AppShell } from '../components/AppShell'
import { GAME_NAME } from '../config/game'
import { LEVELS } from '../game/levels'
import {
  fetchGlobalLeaderboard,
  fetchPlayerProgress,
  getApiFailureMessage,
  type ApiLeaderboardEntry,
} from '../services/api/client'
import { useGameStore } from '../store/gameStore'

interface HomePageProps {
  onPlay: (level: number) => void
}

const getMapColumn = (index: number) => {
  const positionInRow = index % 6
  return positionInRow < 3 ? positionInRow + 1 : 6 - positionInRow
}

export function HomePage({ onPlay }: HomePageProps) {
  const [settingsOpen, setSettingsOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const [authNotice] = useState(
    () =>
      (location.state as { authNotice?: string } | null)?.authNotice ?? '',
  )
  const [progressSync, setProgressSync] = useState<
    'loading' | 'synced' | 'offline'
  >('loading')
  const [progressSyncMessage, setProgressSyncMessage] = useState('')
  const [leaderboard, setLeaderboard] = useState<ApiLeaderboardEntry[]>([])
  const [leaderboardState, setLeaderboardState] = useState<
    'loading' | 'loaded' | 'offline'
  >('loading')
  const [leaderboardError, setLeaderboardError] = useState('')
  const reducedMotion = useGameStore((state) => state.reducedMotion)
  const toggleReducedMotion = useGameStore(
    (state) => state.toggleReducedMotion,
  )
  const highestUnlockedLevel = useGameStore(
    (state) => state.highestUnlockedLevel,
  )
  const completedLevels = useGameStore((state) => state.completedLevels)
  const syncProgress = useGameStore((state) => state.syncProgress)
  useEffect(() => {
    if ((location.state as { authNotice?: string } | null)?.authNotice) {
      navigate(location.pathname, { replace: true, state: null })
    }
  }, [location.pathname, location.state, navigate])

  useEffect(() => {
    const controller = new AbortController()
    fetchPlayerProgress(controller.signal)
      .then((progress) => {
        syncProgress(progress)
        setProgressSync('synced')
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) {
          return
        }
        setProgressSyncMessage(getApiFailureMessage(error))
        setProgressSync('offline')
      })
    return () => controller.abort()
  }, [syncProgress])
  useEffect(() => {
    const controller = new AbortController()
    fetchGlobalLeaderboard(10, controller.signal)
      .then((entries) => {
        setLeaderboard(entries)
        setLeaderboardState('loaded')
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) {
          return
        }
        setLeaderboardError(getApiFailureMessage(error))
        setLeaderboardState('offline')
      })
    return () => controller.abort()
  }, [])
  const mapPath = LEVELS.map((_, index) => {
    const column = getMapColumn(index)
    const row = Math.floor(index / 3)
    return `${(column - 0.5) * 100} ${row * 100 + 50}`
  }).join(' L ')
  const mapHeight = Math.ceil(LEVELS.length / 3) * 100

  return (
    <AppShell>
      <motion.div
        animate={{ opacity: 1, y: 0 }}
        initial={reducedMotion ? false : { opacity: 0, y: 12 }}
        transition={{ duration: reducedMotion ? 0 : 0.35, ease: 'easeOut' }}
      >
        <header className="flex min-h-20 flex-wrap items-center justify-between gap-3 border-b border-white/10 py-3">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-amber-300 to-orange-400 text-lg font-black text-orange-950 shadow-lg shadow-orange-500/20">
              BQ
            </span>
            <h1 className="text-lg font-black tracking-tight text-white sm:text-2xl">
              {GAME_NAME}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <AccountMenu />
            <button
              aria-haspopup="dialog"
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-3 text-xs font-bold text-white transition hover:border-amber-200/50 hover:bg-amber-200/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200 sm:min-h-11 sm:px-4 sm:text-sm"
              onClick={() => setSettingsOpen(true)}
              type="button"
            >
              <SettingsIcon />
              Settings
            </button>
          </div>
        </header>

        <section className="mx-auto max-w-3xl pb-12 pt-8 sm:pb-16 sm:pt-12">
          <div className="text-center">
            {authNotice && (
              <p
                aria-live="polite"
                className="mb-5 inline-flex rounded-full border border-emerald-200/20 bg-emerald-200/[0.07] px-4 py-2 text-sm font-semibold text-emerald-100"
                role="status"
              >
                {authNotice}
              </p>
            )}
            <p className="text-xs font-black uppercase tracking-[0.3em] text-amber-200">
              Your adventure
            </p>
            <h2 className="mt-2 text-3xl font-black tracking-tight text-white sm:text-4xl">
              Choose a level
            </h2>
            <p className="mt-2 text-sm font-semibold text-slate-400">
              {completedLevels.length} of {LEVELS.length} levels cleared
            </p>
            {progressSync === 'loading' && (
              <p aria-live="polite" className="mt-2 text-xs text-slate-500">
                Syncing saved progress…
              </p>
            )}
            {progressSync === 'offline' && (
              <p
                aria-live="polite"
                className="mt-2 text-xs text-amber-200/80"
                role="status"
              >
                {progressSyncMessage} Progress remains saved on this device.
              </p>
            )}
            {progressSync === 'synced' && (
              <p aria-live="polite" className="sr-only">
                Saved progress synced.
              </p>
            )}
          </div>

          <div className="relative mx-auto mt-8 max-w-xl overflow-hidden rounded-[2rem] border border-white/10 bg-slate-950/45 px-4 py-6 shadow-[0_25px_80px_-35px_rgba(251,146,60,0.3)] sm:mt-10 sm:px-8 sm:py-9">
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full"
              preserveAspectRatio="none"
              viewBox={`0 0 300 ${mapHeight}`}
            >
              <path
                d={`M ${mapPath}`}
                fill="none"
                stroke="rgba(251,191,36,0.28)"
                strokeDasharray="4 7"
                strokeLinecap="round"
                strokeWidth="3"
              />
            </svg>
            <ol
              aria-label="Level progression"
              className="relative grid grid-cols-3 gap-x-3 gap-y-5 sm:gap-x-6 sm:gap-y-7"
            >
              {LEVELS.map((level) => {
                const unlocked = level <= highestUnlockedLevel
                const completed = completedLevels.includes(level)

                return (
                  <li
                    className="flex justify-center"
                    key={level}
                    style={{ gridColumn: getMapColumn(level - 1) }}
                  >
                    <motion.button
                      aria-label={`Level ${level}${completed ? ', completed' : unlocked ? ', unlocked' : ', locked'}`}
                      className={`group flex min-h-[78px] w-[86px] flex-col items-center justify-center rounded-[1.4rem] border-2 text-white shadow-lg transition focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:min-h-[90px] sm:w-[98px] ${
                        completed
                          ? 'border-emerald-200 bg-gradient-to-b from-emerald-400 to-teal-600 shadow-emerald-950/40'
                          : unlocked
                            ? 'border-amber-100 bg-gradient-to-b from-amber-300 to-orange-500 shadow-orange-950/50 hover:-translate-y-1 hover:brightness-110'
                            : 'cursor-not-allowed border-slate-700 bg-slate-800/90 text-slate-500 shadow-none'
                      }`}
                      disabled={!unlocked}
                      onClick={() => onPlay(level)}
                      type="button"
                      whileTap={unlocked && !reducedMotion ? { scale: 0.94 } : undefined}
                    >
                      {completed ? (
                        <CheckIcon />
                      ) : unlocked ? (
                        <StarIcon />
                      ) : (
                        <LockIcon />
                      )}
                      <span className="mt-1 text-xs font-black tracking-wide sm:text-sm">
                        Level {level}
                      </span>
                    </motion.button>
                  </li>
                )
              })}
            </ol>
          </div>
        </section>
      </motion.div>

      <section
        aria-labelledby="leaderboard-title"
        className="mx-auto mb-12 max-w-3xl rounded-[2rem] border border-white/10 bg-slate-950/55 p-5 shadow-2xl sm:mb-16 sm:p-8"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.25em] text-cyan-200">
              All players
            </p>
            <h2
              className="mt-2 text-2xl font-black tracking-tight text-white"
              id="leaderboard-title"
            >
              Global leaderboard
            </h2>
          </div>
          <p className="text-xs font-semibold text-slate-500">
            Top 10 scores across every level
          </p>
        </div>
        {leaderboardState === 'loading' && (
          <p aria-live="polite" className="mt-5 text-sm text-slate-400" role="status">
            Loading leaderboard…
          </p>
        )}
        {leaderboardState === 'offline' && (
          <p
            aria-live="polite"
            className="mt-5 rounded-xl border border-amber-200/15 bg-amber-200/[0.05] px-4 py-3 text-sm text-amber-100"
            role="status"
          >
            {leaderboardError}
          </p>
        )}
        {leaderboardState === 'loaded' && leaderboard.length === 0 && (
          <p className="mt-5 text-sm text-slate-400">
            No scores yet. Complete a game to claim the first spot.
          </p>
        )}
        {leaderboardState === 'loaded' && leaderboard.length > 0 && (
          <ol aria-label="Global high scores" className="mt-5 space-y-2">
            {leaderboard.map((entry, index) => (
              <li
                className="grid grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-3 sm:grid-cols-[2.5rem_minmax(0,1fr)_6rem_8rem] sm:px-4"
                key={entry.sessionId}
              >
                <span className="text-center text-sm font-black tabular-nums text-amber-200">
                  {index + 1}
                </span>
                <span className="min-w-0 truncate font-bold text-white">
                  {entry.playerName}
                </span>
                <span className="hidden text-center text-xs font-semibold text-slate-400 sm:block">
                  Level {entry.levelNumber}
                </span>
                <span className="text-right font-black tabular-nums text-cyan-100">
                  {entry.score.toLocaleString()}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <AnimatePresence>
        {settingsOpen && (
          <motion.div
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-20 grid place-items-center bg-slate-950/75 p-5 backdrop-blur-sm"
            exit={{ opacity: 0 }}
            initial={{ opacity: 0 }}
            onClick={(event) => {
              if (event.target === event.currentTarget) setSettingsOpen(false)
            }}
          >
            <motion.section
              animate={{ opacity: 1, scale: 1, y: 0 }}
              aria-labelledby="settings-title"
              aria-modal="true"
              className="w-full max-w-md rounded-3xl border border-white/10 bg-slate-900 p-6 shadow-2xl sm:p-8"
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              role="dialog"
            >
              <div className="flex items-center justify-between">
                <h2
                  className="text-2xl font-black text-white"
                  id="settings-title"
                >
                  Settings
                </h2>
                <button
                  aria-label="Close settings"
                  className="grid h-10 w-10 place-items-center rounded-xl text-slate-400 transition hover:bg-white/10 hover:text-white"
                  onClick={() => setSettingsOpen(false)}
                  type="button"
                >
                  <CloseIcon />
                </button>
              </div>
              <div className="mt-6 flex items-center justify-between gap-5 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                <div>
                  <h3 className="font-bold text-white">Reduced motion</h3>
                  <p className="mt-1 text-sm text-slate-400">
                    Minimize interface animations.
                  </p>
                </div>
                <button
                  aria-checked={reducedMotion}
                  aria-label="Reduced motion"
                  className={`relative h-7 w-12 shrink-0 rounded-full transition focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-200 ${
                    reducedMotion ? 'bg-amber-300' : 'bg-slate-700'
                  }`}
                  onClick={toggleReducedMotion}
                  role="switch"
                  type="button"
                >
                  <span
                    className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                      reducedMotion ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>
    </AppShell>
  )
}

function SettingsIcon() {
  return (
    <svg aria-hidden="true" className="h-4 w-4" fill="none" viewBox="0 0 20 20">
      <path
        d="M10 6.7a3.3 3.3 0 1 0 0 6.6 3.3 3.3 0 0 0 0-6.6Zm0-4v1.5m0 11.6v1.5m7.3-7.3h-1.5M4.2 10H2.7m12.5-5.2-1.1 1.1m-8.2 8.2-1.1 1.1m11.5 0-1.1-1.1m-8.2-8.2L5.9 4.8"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.6"
      />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg aria-hidden="true" className="h-6 w-6" fill="none" viewBox="0 0 24 24">
      <path
        d="m5 12 4.5 4.5L19 7"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.5"
      />
    </svg>
  )
}

function StarIcon() {
  return (
    <svg aria-hidden="true" className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24">
      <path d="m12 2.8 2.8 5.7 6.3.9-4.55 4.43 1.08 6.27L12 17.14l-5.63 2.96 1.08-6.27L2.9 9.4l6.3-.91L12 2.8Z" />
    </svg>
  )
}

function LockIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 20 20">
      <rect
        height="9"
        rx="1.8"
        stroke="currentColor"
        strokeWidth="1.6"
        width="12"
        x="4"
        y="9"
      />
      <path
        d="M6.5 9V6.5a3.5 3.5 0 1 1 7 0V9"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.6"
      />
    </svg>
  )
}

function CloseIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 20 20">
      <path
        d="m5 5 10 10M15 5 5 15"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.8"
      />
    </svg>
  )
}
