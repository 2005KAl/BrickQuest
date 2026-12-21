import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { LEVELS } from '../game/levels'

type AppScreen = 'home' | 'game'

interface GameStore {
  screen: AppScreen
  isPaused: boolean
  reducedMotion: boolean
  currentLevel: number
  highestUnlockedLevel: number
  completedLevels: number[]
  syncProgress: (progress: {
    highestUnlockedLevel: number
    completedLevels: number[]
  }) => void
  startGame: (level: number) => void
  completeLevel: (level: number) => void
  returnHome: () => void
  togglePause: () => void
  toggleReducedMotion: () => void
}

export const useGameStore = create<GameStore>()(
  persist(
    (set) => ({
      screen: 'home',
      isPaused: false,
      reducedMotion: false,
      currentLevel: 1,
      highestUnlockedLevel: 1,
      completedLevels: [],
      syncProgress: (progress) =>
        set((state) => {
          const remoteCompleted = progress.completedLevels.filter(
            (level) =>
              Number.isInteger(level) && level >= 1 && level <= LEVELS.length,
          )
          const completedLevels = Array.from(
            new Set([...state.completedLevels, ...remoteCompleted]),
          )
          const remoteHighest =
            Number.isInteger(progress.highestUnlockedLevel) &&
            progress.highestUnlockedLevel >= 1 &&
            progress.highestUnlockedLevel <= LEVELS.length
              ? progress.highestUnlockedLevel
              : 1
          const completedHighest = Math.min(
            LEVELS.length,
            Math.max(1, ...completedLevels.map((level) => level + 1)),
          )
          return {
            completedLevels,
            highestUnlockedLevel: Math.max(
              state.highestUnlockedLevel,
              remoteHighest,
              completedHighest,
            ),
          }
        }),
      startGame: (level) =>
        set((state) =>
          Number.isInteger(level) &&
          level >= 1 &&
          level <= state.highestUnlockedLevel &&
          LEVELS.includes(level)
            ? { screen: 'game', currentLevel: level, isPaused: false }
            : state,
        ),
      completeLevel: (level) =>
        set((state) => {
          if (
            state.screen !== 'game' ||
            state.currentLevel !== level ||
            state.completedLevels.includes(level)
          ) {
            return state
          }

          return {
            completedLevels: [...state.completedLevels, level],
            highestUnlockedLevel: Math.min(
              LEVELS.length,
              Math.max(state.highestUnlockedLevel, level + 1),
            ),
          }
        }),
      returnHome: () => set({ screen: 'home', isPaused: false }),
      togglePause: () => set((state) => ({ isPaused: !state.isPaused })),
      toggleReducedMotion: () =>
        set((state) => ({ reducedMotion: !state.reducedMotion })),
    }),
    {
      name: 'brick-breaker-quest-progress',
      partialize: (state) => ({
        currentLevel: state.currentLevel,
        highestUnlockedLevel: state.highestUnlockedLevel,
        completedLevels: state.completedLevels,
      }),
    },
  ),
)
